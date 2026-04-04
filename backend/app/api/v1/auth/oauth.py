import logging
import secrets
from datetime import datetime, timedelta, timezone

from authlib.integrations.httpx_client import AsyncOAuth2Client
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....core.rate_limit import limiter
from ....core.security import create_access_token, create_refresh_token, get_refresh_token_expiry
from ....models.oauth_account import OAuthAccount
from ....models.user import RefreshToken, User, UserRole
from ....schemas.user import OAuthLoginResponse
from .helpers import (
    generate_temp_card,
    get_current_user,
    log_security_event,
    set_refresh_token_cookie,
)

logger = logging.getLogger(__name__)
settings = get_settings()

router = APIRouter(prefix="/oauth", tags=["oauth"])

# Provider configurations
PROVIDERS = {
    "google": {
        "authorize_url": "https://accounts.google.com/o/oauth2/v2/auth",
        "token_url": "https://oauth2.googleapis.com/token",
        "userinfo_url": "https://openidconnect.googleapis.com/v1/userinfo",
        "scope": "openid email profile",
    },
}


def _get_provider_config(provider: str) -> dict:
    if provider not in PROVIDERS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported provider: {provider}",
        )
    return PROVIDERS[provider]


def _get_client_credentials(provider: str) -> tuple[str, str]:
    if provider == "google":
        if not settings.google_client_id or not settings.google_client_secret:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Google sign-in is not configured.",
            )
        return settings.google_client_id, settings.google_client_secret
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Unsupported provider: {provider}")


def _get_redirect_uri(provider: str) -> str:
    base = settings.oauth_redirect_base_url or settings.frontend_url
    return f"{base}/api/v1/auth/oauth/{provider}/callback"


async def _store_state(state: str) -> None:
    """Store CSRF state token in Redis with 10 min TTL."""
    from ....core.cache import get_redis
    client = await get_redis()
    if client:
        await client.setex(f"oauth_state:{state}", 600, "1")


async def _validate_state(state: str) -> bool:
    """Validate and consume CSRF state token (single-use)."""
    from ....core.cache import get_redis
    client = await get_redis()
    if not client:
        return False
    result = await client.getdel(f"oauth_state:{state}")
    return result is not None


async def _issue_tokens(user: User, db: AsyncSession, response: Response, ip_address: str | None = None) -> dict:
    """Issue JWT access token and refresh token cookie, same as normal login."""
    access_token = create_access_token(data={"sub": str(user.id)})
    refresh_token_value = create_refresh_token()

    refresh_token = RefreshToken(
        user_id=user.id,
        token=refresh_token_value,
        ip_address=ip_address,
        expires_at=get_refresh_token_expiry(),
    )
    db.add(refresh_token)

    user.last_login = datetime.now(timezone.utc)
    await db.commit()

    set_refresh_token_cookie(response, refresh_token_value)

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user_id": user.id,
        "is_new_account": False,
    }


@router.get("/{provider}/login", response_model=OAuthLoginResponse)
@limiter.limit("10/minute")
async def oauth_login(provider: str, request: Request):
    """Get the authorization URL for the given provider."""
    config = _get_provider_config(provider)
    client_id, client_secret = _get_client_credentials(provider)

    state = secrets.token_urlsafe(32)
    await _store_state(state)

    client = AsyncOAuth2Client(
        client_id=client_id,
        client_secret=client_secret,
        redirect_uri=_get_redirect_uri(provider),
        scope=config["scope"],
    )

    authorization_url, _ = client.create_authorization_url(
        config["authorize_url"],
        state=state,
    )

    return OAuthLoginResponse(authorization_url=authorization_url)


@router.get("/{provider}/callback")
@limiter.limit("10/minute")
async def oauth_callback(
    provider: str,
    request: Request,
    response: Response,
    code: str = Query(...),
    state: str = Query(...),
    db: AsyncSession = Depends(get_db),
):
    """Handle OAuth callback from provider."""
    ip_address = request.client.host if request.client else None

    # Validate CSRF state
    if not await _validate_state(state):
        log_security_event(
            "OAUTH_LOGIN_FAILED",
            ip_address=ip_address,
            severity="WARNING",
            details={"provider": provider, "reason": "invalid_state"},
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired sign-in request. Please try again.",
        )

    config = _get_provider_config(provider)
    client_id, client_secret = _get_client_credentials(provider)

    # Exchange code for tokens
    client = AsyncOAuth2Client(
        client_id=client_id,
        client_secret=client_secret,
        redirect_uri=_get_redirect_uri(provider),
    )

    try:
        token = await client.fetch_token(
            config["token_url"],
            code=code,
        )
    except Exception as e:
        logger.warning(f"OAuth token exchange failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="We couldn't connect to Google. You can try again or sign in with your email instead.",
        )

    # Get user info
    try:
        resp = await client.get(config["userinfo_url"])
        userinfo = resp.json()
    except Exception as e:
        logger.warning(f"OAuth userinfo fetch failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="We couldn't get your account details from Google. Please try again.",
        )

    provider_user_id = userinfo.get("sub")
    provider_email = userinfo.get("email")
    given_name = userinfo.get("given_name", "")
    family_name = userinfo.get("family_name", "")

    if not provider_user_id or not provider_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="We couldn't get your email from Google. Please make sure your Google account has an email address.",
        )

    # Path 1: Existing OAuth account
    result = await db.execute(
        select(OAuthAccount).where(
            OAuthAccount.provider == provider,
            OAuthAccount.provider_user_id == provider_user_id,
        )
    )
    oauth_account = result.scalar_one_or_none()

    if oauth_account:
        oauth_account.last_used_at = datetime.now(timezone.utc)
        oauth_account.provider_email = provider_email

        user_result = await db.execute(select(User).where(User.id == oauth_account.user_id))
        user = user_result.scalar_one_or_none()

        if not user or not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Account not found or inactive.",
            )

        log_security_event(
            "OAUTH_LOGIN",
            user_id=user.id,
            email=user.email,
            ip_address=ip_address,
            details={"provider": provider},
        )

        token_data = await _issue_tokens(user, db, response, ip_address)
        frontend_url = settings.frontend_url
        return Response(
            status_code=status.HTTP_302_FOUND,
            headers={
                "Location": f"{frontend_url}/auth/callback?access_token={token_data['access_token']}&is_new=false"
            },
        )

    # Path 2: No OAuth account but email matches existing user
    user_result = await db.execute(select(User).where(User.email == provider_email))
    existing_user = user_result.scalar_one_or_none()

    if existing_user:
        if not existing_user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Account not found or inactive.",
            )

        new_oauth = OAuthAccount(
            user_id=existing_user.id,
            provider=provider,
            provider_user_id=provider_user_id,
            provider_email=provider_email,
        )
        db.add(new_oauth)

        if not existing_user.email_verified:
            existing_user.email_verified = True

        log_security_event(
            "OAUTH_LINK",
            user_id=existing_user.id,
            email=existing_user.email,
            ip_address=ip_address,
            details={"provider": provider, "auto_linked": True},
        )

        token_data = await _issue_tokens(existing_user, db, response, ip_address)
        frontend_url = settings.frontend_url
        return Response(
            status_code=status.HTTP_302_FOUND,
            headers={
                "Location": f"{frontend_url}/auth/callback?access_token={token_data['access_token']}&is_new=false"
            },
        )

    # Path 3: New user
    new_user = User(
        email=provider_email,
        password_hash=None,
        first_name=given_name or "Library",
        last_name=family_name or "Patron",
        role=UserRole.PATRON,
        library_card=generate_temp_card(),
        card_type="temporary",
        card_trial_expires_at=datetime.now(timezone.utc) + timedelta(days=settings.temporary_card_trial_days),
        email_verified=True,
        is_active=True,
    )
    db.add(new_user)
    await db.flush()

    new_oauth = OAuthAccount(
        user_id=new_user.id,
        provider=provider,
        provider_user_id=provider_user_id,
        provider_email=provider_email,
    )
    db.add(new_oauth)

    log_security_event(
        "USER_CREATED",
        user_id=new_user.id,
        email=new_user.email,
        ip_address=ip_address,
        details={"provider": provider, "method": "oauth"},
    )
    log_security_event(
        "OAUTH_LOGIN",
        user_id=new_user.id,
        email=new_user.email,
        ip_address=ip_address,
        details={"provider": provider, "new_account": True},
    )

    token_data = await _issue_tokens(new_user, db, response, ip_address)
    frontend_url = settings.frontend_url
    return Response(
        status_code=status.HTTP_302_FOUND,
        headers={
            "Location": f"{frontend_url}/auth/callback?access_token={token_data['access_token']}&is_new=true"
        },
    )


@router.post("/{provider}/link")
async def oauth_link(
    provider: str,
    request: Request,
    current_user: User = Depends(get_current_user),
):
    """Get authorization URL to link a provider to the current user's account."""
    config = _get_provider_config(provider)
    client_id, client_secret = _get_client_credentials(provider)

    state = secrets.token_urlsafe(32)
    link_state = f"link:{current_user.id}:{state}"
    await _store_state(link_state)

    client = AsyncOAuth2Client(
        client_id=client_id,
        client_secret=client_secret,
        redirect_uri=_get_redirect_uri(provider),
        scope=config["scope"],
    )

    authorization_url, _ = client.create_authorization_url(
        config["authorize_url"],
        state=link_state,
    )

    return OAuthLoginResponse(authorization_url=authorization_url)


@router.post("/{provider}/unlink")
async def oauth_unlink(
    provider: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Unlink a provider from the current user's account."""
    ip_address = request.client.host if request.client else None

    if not current_user.password_hash:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You'll need to set a password before disconnecting Google, so you can still sign in.",
        )

    result = await db.execute(
        select(OAuthAccount).where(
            OAuthAccount.user_id == current_user.id,
            OAuthAccount.provider == provider,
        )
    )
    oauth_account = result.scalar_one_or_none()

    if not oauth_account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No Google account connected.",
        )

    await db.delete(oauth_account)
    await db.commit()

    log_security_event(
        "OAUTH_UNLINK",
        user_id=current_user.id,
        email=current_user.email,
        ip_address=ip_address,
        details={"provider": provider},
    )

    return {"message": "Google account disconnected successfully."}
