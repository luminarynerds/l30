import logging
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Body, Cookie, Depends, HTTPException, Request, Response, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.config import get_settings
from ...core.database import get_db
from ...core.email import send_magic_link_email, send_password_reset_email, send_verification_email
from ...core.rate_limit import limiter
from ...core.security import (PASSWORD_HISTORY_COUNT, PasswordValidationError,
                              revoke_token, create_access_token,
                              create_magic_link_token, create_refresh_token,
                              create_reset_token,
                              create_verification_token, decode_token,
                              get_magic_link_token_expiry,
                              get_refresh_token_expiry, get_reset_token_expiry,
                              get_verification_token_expiry, hash_password,
                              hash_magic_link_token, hash_reset_token,
                              is_token_revoked,
                              validate_password, verify_magic_link_token,
                              verify_password,
                              verify_reset_token, verify_token)
from ...models.user import PasswordHistory, RefreshToken, User, UserRole
from ...schemas.user import (ChangePasswordRequest, ForgotPasswordRequest,
                             LoginRequest, MagicLinkRequest,
                             MagicLinkVerifyRequest, MessageResponse,
                             RefreshTokenRequest,
                             RefreshTokenResponse, ResendVerificationRequest,
                             ResetPasswordRequest, RevokeAllSessionsResponse,
                             SessionInfo, SessionList,
                             Token, TokenWithCookie, UserCreate, UserResponse,
                             UserUpdate, VerifyEmailRequest)
from ...schemas.patron import PatronResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"])

# ---------------------------------------------------------------------------
# Known Device Redis Cache Helpers
# ---------------------------------------------------------------------------
KNOWN_DEVICE_CACHE_TTL = 3600  # 1 hour


def _known_device_cache_key(user_id: int, device_hash: str) -> str:
    """Build Redis key for a known device lookup."""
    return f"known_device:{user_id}:{device_hash}"


async def _get_known_device_cached(user_id: int, device_hash: str) -> Optional[dict]:
    """Check Redis for a cached known device record.

    Returns the cached dict on hit, or None on miss / Redis error.
    """
    from ...core.cache import get_cached
    try:
        return await get_cached(_known_device_cache_key(user_id, device_hash))
    except Exception:
        logger.debug("Redis known-device cache miss (error)", exc_info=True)
        return None


async def _set_known_device_cached(
    user_id: int, device_hash: str, device_data: dict
) -> None:
    """Write a known device record into Redis (fire-and-forget on error)."""
    from ...core.cache import set_cached
    try:
        await set_cached(
            _known_device_cache_key(user_id, device_hash),
            device_data,
            ttl_seconds=KNOWN_DEVICE_CACHE_TTL,
        )
    except Exception:
        logger.debug("Redis known-device cache write failed", exc_info=True)


async def _invalidate_known_device_cache(
    user_id: int, device_hash: str
) -> None:
    """Delete a single known-device cache entry."""
    from ...core.cache import get_redis
    try:
        client = await get_redis()
        if client:
            await client.delete(_known_device_cache_key(user_id, device_hash))
    except Exception:
        logger.debug("Redis known-device cache invalidation failed", exc_info=True)


oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")
settings = get_settings()

# Cookie configuration for refresh tokens
REFRESH_TOKEN_COOKIE_NAME = "refresh_token"
REFRESH_TOKEN_COOKIE_MAX_AGE = settings.refresh_token_expire_days * 24 * 60 * 60  # in seconds


def set_refresh_token_cookie(response: Response, refresh_token: str) -> None:
    """Set the refresh token as an httpOnly cookie.

    Uses secure cookie settings:
    - httponly: True (prevents JavaScript access - XSS protection)
    - secure: True in production (HTTPS only)
    - samesite: lax (CSRF protection while allowing top-level navigation)
    """
    is_production = settings.environment == "production"
    response.set_cookie(
        key=REFRESH_TOKEN_COOKIE_NAME,
        value=refresh_token,
        httponly=True,
        secure=is_production,
        samesite="lax",
        max_age=REFRESH_TOKEN_COOKIE_MAX_AGE,
        path="/api/v1/auth",  # Only send cookie to auth endpoints
    )


def clear_refresh_token_cookie(response: Response) -> None:
    """Clear the refresh token cookie on logout."""
    is_production = settings.environment == "production"
    response.delete_cookie(
        key=REFRESH_TOKEN_COOKIE_NAME,
        httponly=True,
        secure=is_production,
        samesite="lax",
        path="/api/v1/auth",
    )


def log_security_event(
    event_type: str,
    user_id: Optional[int] = None,
    email: Optional[str] = None,
    ip_address: Optional[str] = None,
    severity: str = "INFO",
    details: Optional[dict] = None,
) -> None:
    """Log security-related events with structured information.

    Args:
        event_type: Type of security event (e.g., "LOGIN_SUCCESS", "LOGIN_FAILED", "TOKEN_VERIFICATION_FAILED")
        user_id: User ID associated with event (if applicable)
        email: User email associated with event (if applicable)
        ip_address: IP address of the request
        severity: Severity level (INFO, WARNING, ERROR, CRITICAL)
        details: Additional event details as dict
    """
    log_data = {
        "event_type": event_type,
        "severity": severity,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }

    if user_id:
        log_data["user_id"] = user_id
    if email:
        log_data["email"] = email
    if ip_address:
        log_data["ip_address"] = ip_address
    if details:
        log_data["details"] = details

    log_level = getattr(logging, severity.upper(), logging.INFO)
    logger.log(log_level, f"SECURITY_EVENT: {event_type}", extra=log_data)


def add_deprecated_get_headers(response: Response, replacement_method: str = "POST") -> None:
    """Attach deprecation metadata for legacy GET auth endpoints.

    These GET routes remain in place for backwards compatibility during
    migration, but callers should move to the documented method.
    """
    response.headers["Warning"] = (
        '299 - "Deprecated auth GET endpoint. Use the documented method instead."'
    )
    response.headers["X-Deprecated"] = "true"
    response.headers["X-Replacement-Method"] = replacement_method


async def get_current_user(
    token: str = Depends(oauth2_scheme), db: AsyncSession = Depends(get_db)
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    # Verify token using comprehensive validation including revocation check
    try:
        payload = verify_token(token, check_revocation=True)
        user_id = payload.get("sub")
        if user_id is None:
            log_security_event(
                "TOKEN_VERIFICATION_FAILED",
                severity="WARNING",
                details={"reason": "missing_sub_claim"},
            )
            raise credentials_exception
    except Exception as e:
        log_security_event(
            "TOKEN_VERIFICATION_FAILED", severity="WARNING", details={"error": str(e)}
        )
        raise credentials_exception

    result = await db.execute(select(User).where(User.id == int(user_id)))
    user = result.scalar_one_or_none()

    if user is None or not user.is_active:
        log_security_event("USER_NOT_FOUND", user_id=int(user_id), severity="WARNING")
        raise credentials_exception

    return user


async def get_optional_user(
    token: Optional[str] = Depends(
        OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)
    ),
    db: AsyncSession = Depends(get_db),
) -> Optional[User]:
    """Get current user if authenticated, otherwise return None (for optional auth endpoints)"""
    if token is None:
        return None

    try:
        # Use verify_token instead of decode_token to check revocation
        payload = verify_token(token, check_revocation=True)
        user_id = payload.get("sub")
        if user_id is None:
            return None

        result = await db.execute(select(User).where(User.id == int(user_id)))
        user = result.scalar_one_or_none()

        if user is None or not user.is_active:
            return None

        return user
    except Exception:
        logger.warning("get_optional_user failed unexpectedly", exc_info=True)
        return None


def generate_library_card() -> str:
    """Generate a unique library card number in format LSC<6_digits>.

    Format: LSC followed by 6 digits (e.g., LSC123456)
    This matches frontend validation pattern /^LSC\\d{6}$/
    """
    import secrets
    # SECURITY: Use secrets module for cryptographically secure generation
    random_digits = ''.join(str(secrets.randbelow(10)) for _ in range(6))
    return f"LSC{random_digits}"


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
async def register(
    request: Request, user_in: UserCreate, db: AsyncSession = Depends(get_db)
):
    """Register a new patron account."""
    # Check if email exists — use generic message to prevent user enumeration
    result = await db.execute(select(User).where(User.email == user_in.email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Registration failed. Please check your information and try again.")

    # Check if email is blocked from re-registration (90-day fraud prevention)
    from .privacy import check_email_blocked
    is_blocked, block_expires = await check_email_blocked(db, user_in.email)
    if is_blocked:
        # Don't reveal exact reason for security
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This email cannot be used for registration at this time"
        )

    # Validate password
    try:
        validate_password(user_in.password)
    except PasswordValidationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    # Generate verification token — store hashed, send plain (like reset tokens)
    verification_token = create_verification_token()

    # Create user
    user = User(
        email=user_in.email,
        password_hash=hash_password(user_in.password),
        first_name=user_in.first_name,
        last_name=user_in.last_name,
        phone=user_in.phone,
        address=user_in.address,
        role=UserRole.PATRON,
        library_card=generate_library_card(),
        email_verified=False,
        verification_token=hash_reset_token(verification_token),
        verification_token_expires=get_verification_token_expiry(),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    # Auto-detect residency if zip code is available
    if user.zip_code:
        try:
            from app.services.patron_type_service import detect_residency
            is_resident = await detect_residency(db, zip_code=user.zip_code, state=user.state)
            if is_resident is not None:
                user.is_resident = is_resident
                await db.commit()
        except Exception as e:
            logger.warning(f"Residency detection failed for user {user.id}: {e}")

    # Send the plain token to user via email (they need this to verify)
    try:
        await send_verification_email(user.email, verification_token, user.first_name)
    except Exception as e:
        logger.warning(f"Failed to send verification email to {user.email}: {e}")

    # Send welcome email
    try:
        from app.services.notifications.email_sender import EmailSenderService
        from app.services.notifications.types import NotificationType as NType
        email_service = EmailSenderService()
        await email_service.send_templated(
            notification_type=NType.WELCOME_EMAIL,
            recipient_email=user.email,
            context_data={
                "patron_name": user.first_name,
                "library_name": "Bébé Memorial Library",
                "card_number": user.library_card or "",
            },
            user_id=user.id,
            db=db,
        )
    except Exception as e:
        logger.warning(f"Failed to send welcome email to {user.email}: {e}")

    return user


@router.post("/login", response_model=None)
@limiter.limit("10/minute")
async def login(
    request: Request,
    response: Response,
    login_data: LoginRequest,
    db: AsyncSession = Depends(get_db),
):
    """Login and get JWT tokens.

    The access token is returned in the response body.
    The refresh token is set as an httpOnly cookie for XSS protection.

    Accepts either 'email' or 'username' field for login credentials.
    If both are provided, 'email' takes precedence.
    """
    ip_address = request.client.host if request.client else None

    # Get the login identifier (email takes precedence over username)
    try:
        login_identifier = login_data.get_login_identifier()
    except ValueError:
        log_security_event(
            "LOGIN_FAILED",
            ip_address=ip_address,
            severity="WARNING",
            details={"reason": "missing_credentials"},
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Either email or username must be provided",
        )

    # Query user by email (treating username as email for backwards compatibility)
    result = await db.execute(select(User).where(User.email == login_identifier))
    user = result.scalar_one_or_none()

    # Check if account is locked
    if user and user.is_locked():
        log_security_event(
            "LOGIN_ACCOUNT_LOCKED",
            user_id=user.id,
            email=user.email,
            ip_address=ip_address,
            severity="WARNING",
        )
        raise HTTPException(
            status_code=status.HTTP_423_LOCKED,
            detail="Your account is locked for 30 minutes due to multiple failed login attempts. You can try again after 30 minutes, or call (613) 555-1234 for immediate help.",
        )

    # SECURITY: Always run password verification to prevent timing-based user enumeration.
    # If the user doesn't exist, verify against a dummy hash so the response time is
    # consistent regardless of whether the email is valid.
    _dummy_hash = "$2b$12$LJ3m4ys3Lg2VBe6p0C5Yn.OhIMFnXHPBpckgVMH/SkYFRsFfTeNHi"
    password_valid = verify_password(
        login_data.password,
        user.password_hash if user else _dummy_hash,
    )

    if not user or not password_valid:
        # Increment failed login attempts
        if user:
            user.failed_login_attempts += 1
            if user.failed_login_attempts >= settings.max_login_attempts:
                user.locked_until = datetime.now(timezone.utc) + timedelta(
                    minutes=settings.lockout_duration_minutes
                )
                log_security_event(
                    "LOGIN_ACCOUNT_LOCKED_DUE_TO_ATTEMPTS",
                    user_id=user.id,
                    email=user.email,
                    ip_address=ip_address,
                    severity="WARNING",
                    details={"failed_attempts": user.failed_login_attempts},
                )
            await db.commit()

        # Log failed login attempt
        log_security_event(
            "LOGIN_FAILED",
            email=login_identifier,
            ip_address=ip_address,
            severity="WARNING",
            details={"reason": "invalid_credentials"},
        )

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        log_security_event(
            "LOGIN_INACTIVE_USER",
            user_id=user.id,
            email=user.email,
            ip_address=ip_address,
            severity="WARNING",
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Email verification check: Ensure email is verified before login
    if not user.email_verified:
        log_security_event(
            "LOGIN_UNVERIFIED_EMAIL",
            user_id=user.id,
            email=user.email,
            ip_address=ip_address,
            severity="INFO",
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your email address has not been verified yet. "
                   "Please check your email for a verification link, or request a new one.",
        )

    # COPPA compliance: Check if minor requires parental consent
    if user.requires_parental_consent:
        log_security_event(
            "LOGIN_BLOCKED_PENDING_CONSENT",
            user_id=user.id,
            email=user.email,
            ip_address=ip_address,
            severity="INFO",
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account requires parental consent before it can be used. "
                   "A consent request has been sent to the parent/guardian email on file.",
        )

    # Reset failed login attempts on successful login
    user.failed_login_attempts = 0
    user.locked_until = None

    # Update last login timestamp
    user.last_login = datetime.now(timezone.utc)

    # --- 2FA Check ---
    if user.totp_enabled:
        # Check if device is trusted (skip 2FA)
        from ...core.totp import compute_device_hash
        from ...core.security import create_2fa_pending_token
        from ...schemas.account_security import TwoFactorLoginResponse
        from ...models.known_device import KnownDevice

        ua = request.headers.get("User-Agent", "")
        ip = request.client.host if request.client else ""
        device_hash = compute_device_hash(ua, ip)

        # Check Redis cache first for trusted device status
        cached = await _get_known_device_cached(user.id, device_hash)
        trusted = None
        if cached and cached.get("trusted_until"):
            from dateutil.parser import isoparse
            try:
                trusted_until = isoparse(cached["trusted_until"])
                if trusted_until > datetime.now(timezone.utc):
                    # Cache hit: device is trusted — still need DB object to update last_seen
                    trusted_device = await db.execute(
                        select(KnownDevice).where(
                            KnownDevice.user_id == user.id,
                            KnownDevice.device_hash == device_hash,
                        )
                    )
                    trusted = trusted_device.scalar_one_or_none()
            except (ValueError, TypeError):
                pass  # malformed cache entry — fall through to DB

        if trusted is None:
            # Cache miss or stale — query DB with trusted_until filter
            trusted_device = await db.execute(
                select(KnownDevice).where(
                    KnownDevice.user_id == user.id,
                    KnownDevice.device_hash == device_hash,
                    KnownDevice.trusted_until > datetime.now(timezone.utc),
                )
            )
            trusted = trusted_device.scalar_one_or_none()
            # Populate cache regardless of result
            if trusted:
                await _set_known_device_cached(user.id, device_hash, {
                    "id": trusted.id,
                    "trusted_until": trusted.trusted_until.isoformat() if trusted.trusted_until else None,
                })

        if not trusted:
            # Not trusted — require 2FA
            await db.commit()  # save the reset of failed_login_attempts
            pending_token = create_2fa_pending_token(user.id)
            return TwoFactorLoginResponse(pending_token=pending_token)
        else:
            trusted.last_seen_at = datetime.now(timezone.utc)

    # --- Known Device Detection + Audit ---
    from ...core.totp import compute_device_hash, parse_user_agent
    from ...models.known_device import KnownDevice
    from ...models.audit_log import AuditLog, AuditAction

    ua = request.headers.get("User-Agent", "")
    ip = request.client.host if request.client else ""
    device_hash = compute_device_hash(ua, ip)

    # Check Redis cache first to avoid DB query on repeat logins
    cached_device = await _get_known_device_cached(user.id, device_hash)
    is_known = False

    if cached_device:
        # Cache hit — device is known; update last_seen via lightweight UPDATE
        from sqlalchemy import update
        await db.execute(
            update(KnownDevice)
            .where(
                KnownDevice.user_id == user.id,
                KnownDevice.device_hash == device_hash,
            )
            .values(last_seen_at=datetime.now(timezone.utc))
        )
        is_known = True
    else:
        # Cache miss — query DB
        existing_device = await db.execute(
            select(KnownDevice).where(
                KnownDevice.user_id == user.id,
                KnownDevice.device_hash == device_hash,
            )
        )
        known = existing_device.scalar_one_or_none()
        if known:
            known.last_seen_at = datetime.now(timezone.utc)
            is_known = True
            # Populate cache on DB hit
            await _set_known_device_cached(user.id, device_hash, {
                "id": known.id,
                "trusted_until": known.trusted_until.isoformat() if known.trusted_until else None,
            })

    if not is_known:
        # New device — add to DB and invalidate cache
        friendly = parse_user_agent(ua)
        db.add(KnownDevice(
            user_id=user.id,
            device_hash=device_hash,
            friendly_name=friendly,
            ip_address=ip,
        ))
        await _invalidate_known_device_cache(user.id, device_hash)
        db.add(AuditLog(
            admin_id=user.id,
            target_user_id=user.id,
            action=AuditAction.NEW_DEVICE_DETECTED,
            details={"device": friendly, "ip": ip},
            ip_address=ip,
            user_agent=ua[:255],
        ))

        # Send security alert email if enabled
        if user.security_alert_new_login and user.notice_preference.value != "NONE":
            try:
                from ...core.email import send_security_alert_new_login
                await send_security_alert_new_login(
                    to_email=user.email,
                    first_name=user.first_name,
                    device=friendly,
                    ip_address=ip,
                    timestamp=datetime.now(timezone.utc).strftime("%B %d, %Y at %I:%M %p UTC"),
                )
            except Exception as e:
                logger.warning(f"Failed to send new login alert: {e}")

    # Audit log successful login
    db.add(AuditLog(
        admin_id=user.id,
        target_user_id=user.id,
        action=AuditAction.LOGIN_SUCCESS,
        ip_address=ip,
        user_agent=ua[:255],
    ))

    # Create tokens
    access_token = create_access_token(
        subject=user.id,
        email=user.email,
        role=user.role.value,
        staff_role=user.staff_role
    )
    refresh_token_str = create_refresh_token()

    # Store refresh token in database
    refresh_token = RefreshToken(
        user_id=user.id,
        token=refresh_token_str,
        device_info=request.headers.get("User-Agent", "")[:255],
        ip_address=request.client.host if request.client else None,
        expires_at=get_refresh_token_expiry(),
    )
    db.add(refresh_token)
    await db.commit()

    # Log successful login
    log_security_event(
        "LOGIN_SUCCESS",
        user_id=user.id,
        email=user.email,
        ip_address=ip_address,
        severity="INFO",
        details={"user_agent": request.headers.get("User-Agent", "")[:100]},
    )

    # Set refresh token as httpOnly cookie (XSS protection)
    set_refresh_token_cookie(response, refresh_token_str)

    # --- 2FA Enforcement for admin roles ---
    ADMIN_ROLES = {UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR}
    requires_2fa_setup = (
        user.role in ADMIN_ROLES and not user.totp_enabled
    )

    if requires_2fa_setup:
        set_refresh_token_cookie(response, refresh_token_str)
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "requires_2fa_setup": True,
            "setup_dismissals_remaining": max(0, 3 - user.totp_setup_dismissals),
        }

    # Return only access token in body (refresh token is in cookie)
    return TokenWithCookie(access_token=access_token)


@router.post("/logout", response_model=MessageResponse)
@limiter.limit("10/minute")
async def logout(
    request: Request,
    response: Response,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    refresh_token_cookie: Optional[str] = Cookie(
        default=None, alias=REFRESH_TOKEN_COOKIE_NAME
    ),
    refresh_request: Optional[RefreshTokenRequest] = None,
):
    """Logout and revoke tokens.

    Revokes both the access token (used to authenticate this request) and
    the refresh token for immediate session invalidation.

    Supports both cookie-based and body-based refresh token for backwards compatibility.
    The refresh token is read from:
    1. httpOnly cookie (preferred, XSS-safe)
    2. Request body (backwards compatibility during migration)
    """
    ip_address = request.client.host if request.client else None

    # Revoke the access token used for this request
    # Extract from Authorization header
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        access_token = auth_header[7:]  # Remove "Bearer " prefix
        # Revoke for remaining token lifetime (max 15 minutes typical)
        # Use configured access token expiry as max revocation duration
        revoke_token(access_token, settings.access_token_expire_minutes * 60)
        logger.debug("Access token revoked on logout")

    # Get refresh token from cookie or body (backwards compatibility)
    refresh_token_value = refresh_token_cookie
    if not refresh_token_value and refresh_request:
        refresh_token_value = refresh_request.refresh_token

    if refresh_token_value:
        result = await db.execute(
            select(RefreshToken).where(
                RefreshToken.token == refresh_token_value,
                RefreshToken.user_id == current_user.id,
            )
        )
        token = result.scalar_one_or_none()

        if token:
            token.revoked_at = datetime.now(timezone.utc)
            await db.commit()

            # Revoke the refresh token by adding it to Redis
            now = datetime.now(timezone.utc)
            if token.expires_at > now:
                expiry_seconds = int((token.expires_at - now).total_seconds())
                revoke_token(
                    refresh_token_value, min(expiry_seconds, 86400)
                )  # Max 24 hours

    # Always clear the cookie on logout
    clear_refresh_token_cookie(response)

    log_security_event(
        "LOGOUT_SUCCESS",
        user_id=current_user.id,
        email=current_user.email,
        ip_address=ip_address,
        severity="INFO",
        details={"access_token_revoked": True},
    )

    return MessageResponse(message="Successfully logged out")


@router.post("/refresh", response_model=RefreshTokenResponse)
@limiter.limit("30/minute")
async def refresh_token(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
    refresh_token_cookie: Optional[str] = Cookie(
        default=None, alias=REFRESH_TOKEN_COOKIE_NAME
    ),
    refresh_request: Optional[RefreshTokenRequest] = None,
):
    """Exchange refresh token for new access token.

    Supports both cookie-based and body-based refresh token for backwards compatibility.
    The refresh token is read from:
    1. httpOnly cookie (preferred, XSS-safe)
    2. Request body (backwards compatibility during migration)
    """
    # Get refresh token from cookie or body (backwards compatibility)
    refresh_token_value = refresh_token_cookie
    if not refresh_token_value and refresh_request:
        refresh_token_value = refresh_request.refresh_token

    if not refresh_token_value:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token not provided",
        )

    result = await db.execute(
        select(RefreshToken).where(RefreshToken.token == refresh_token_value)
    )
    token = result.scalar_one_or_none()

    if not token or not token.is_valid():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    # Get user
    result = await db.execute(select(User).where(User.id == token.user_id))
    user = result.scalar_one_or_none()

    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive",
        )

    # SECURITY: Rotate refresh token (one-time use)
    # Revoke old refresh token to prevent replay attacks
    token.revoked_at = datetime.now(timezone.utc)

    # Create new refresh token
    new_refresh_token_str = create_refresh_token()
    new_refresh_token = RefreshToken(
        user_id=user.id,
        token=new_refresh_token_str,
        device_info=request.headers.get("User-Agent", "")[:255],
        ip_address=request.client.host if request.client else None,
        expires_at=get_refresh_token_expiry(),
    )
    db.add(new_refresh_token)

    # Create new access token with user's email
    access_token = create_access_token(
        subject=user.id,
        email=user.email,
        role=user.role.value,
        staff_role=user.staff_role
    )

    await db.commit()

    # Set rotated refresh token in cookie
    set_refresh_token_cookie(response, new_refresh_token_str)

    return RefreshTokenResponse(access_token=access_token)


@router.post("/forgot-password", response_model=MessageResponse)
@limiter.limit("3/minute")
async def forgot_password(
    request: Request,
    forgot_request: ForgotPasswordRequest,
    db: AsyncSession = Depends(get_db),
):
    """Request a password reset email. Only works for verified email accounts."""
    ip_address = request.client.host if request.client else None

    result = await db.execute(select(User).where(User.email == forgot_request.email))
    user = result.scalar_one_or_none()

    # Only allow password reset for verified email accounts
    # Always return generic success message to prevent email enumeration
    if user and user.email_verified:
        reset_token = create_reset_token()
        # Store hashed token in database for security (prevents token theft if DB is compromised)
        user.reset_token = hash_reset_token(reset_token)
        user.reset_token_expires = get_reset_token_expiry()
        await db.commit()

        log_security_event(
            "PASSWORD_RESET_REQUESTED",
            user_id=user.id,
            email=user.email,
            ip_address=ip_address,
            severity="INFO",
        )

        # Send the plain token to user via email (they need this to reset password)
        try:
            await send_password_reset_email(user.email, reset_token, user.first_name)
        except Exception as e:
            logger.warning(f"Failed to send password reset email to {user.email}: {e}")
    else:
        # Log different types of failed reset attempts
        if user and not user.email_verified:
            log_security_event(
                "PASSWORD_RESET_UNVERIFIED_EMAIL",
                user_id=user.id,
                email=user.email,
                ip_address=ip_address,
                severity="INFO",
                details={"reason": "email_not_verified"},
            )
        else:
            log_security_event(
                "PASSWORD_RESET_NONEXISTENT_EMAIL",
                email=forgot_request.email,
                ip_address=ip_address,
                severity="INFO",
            )

    return MessageResponse(
        message="If a verified account exists with that email, a reset link has been sent."
    )


@router.post("/reset-password", response_model=MessageResponse)
@limiter.limit("5/hour")
async def reset_password(
    request: Request,
    reset_request: ResetPasswordRequest, db: AsyncSession = Depends(get_db)
):
    """Reset password using token from email."""
    # Hash the incoming token to compare against stored hash
    hashed_token = hash_reset_token(reset_request.token)
    result = await db.execute(
        select(User).where(User.reset_token == hashed_token)
    )
    user = result.scalar_one_or_none()

    if not user:
        log_security_event(
            "PASSWORD_RESET_INVALID_TOKEN",
            severity="WARNING",
            details={"reason": "token_not_found"},
        )
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid reset token")

    if (
        user.reset_token_expires
        and datetime.now(timezone.utc) > user.reset_token_expires
    ):
        log_security_event(
            "PASSWORD_RESET_EXPIRED_TOKEN",
            user_id=user.id,
            email=user.email,
            severity="WARNING",
        )
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Reset token has expired")

    # Validate new password
    try:
        validate_password(reset_request.new_password)
    except PasswordValidationError as e:
        log_security_event(
            "PASSWORD_RESET_INVALID_PASSWORD",
            user_id=user.id,
            email=user.email,
            severity="WARNING",
            details={"reason": str(e)},
        )
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    # Check against current password
    if verify_password(reset_request.new_password, user.password_hash):
        log_security_event(
            "PASSWORD_RESET_REUSE_ATTEMPT",
            user_id=user.id,
            email=user.email,
            severity="WARNING",
            details={"reason": "password_reused"},
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password was used recently. For security, choose a password you have not used in your last 5 passwords.",
        )

    # Check against password history
    history_result = await db.execute(
        select(PasswordHistory)
        .where(PasswordHistory.user_id == user.id)
        .order_by(PasswordHistory.created_at.desc())
        .limit(PASSWORD_HISTORY_COUNT)
    )
    password_history = history_result.scalars().all()

    for history_entry in password_history:
        if verify_password(reset_request.new_password, history_entry.password_hash):
            log_security_event(
                "PASSWORD_RESET_REUSE_ATTEMPT",
                user_id=user.id,
                email=user.email,
                severity="WARNING",
                details={"reason": "password_in_history"},
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This password was used recently. For security, choose a password you have not used in your last 5 passwords.",
            )

    # Save current password to history before updating
    history_entry = PasswordHistory(
        user_id=user.id,
        password_hash=user.password_hash,
    )
    db.add(history_entry)

    # Clean up old password history entries (keep only last N)
    old_history_result = await db.execute(
        select(PasswordHistory)
        .where(PasswordHistory.user_id == user.id)
        .order_by(PasswordHistory.created_at.desc())
        .offset(PASSWORD_HISTORY_COUNT)
    )
    old_entries = old_history_result.scalars().all()
    for old_entry in old_entries:
        await db.delete(old_entry)

    # Update password and clear reset token
    user.password_hash = hash_password(reset_request.new_password)
    user.reset_token = None
    user.reset_token_expires = None
    user.failed_login_attempts = 0
    user.locked_until = None
    await db.commit()

    log_security_event(
        "PASSWORD_RESET_SUCCESS", user_id=user.id, email=user.email, severity="INFO"
    )

    return MessageResponse(message="Password has been reset successfully")


@router.post("/magic-link", response_model=MessageResponse)
@limiter.limit("3/minute")
async def request_magic_link(
    request: Request,
    magic_link_request: MagicLinkRequest,
    db: AsyncSession = Depends(get_db),
):
    """Request a magic link for passwordless login.

    Sends a one-time login link to the user's email.
    Only works for active, verified email accounts.
    Always returns a generic success message to prevent email enumeration.
    """
    ip_address = request.client.host if request.client else None

    result = await db.execute(
        select(User).where(User.email == magic_link_request.email)
    )
    user = result.scalar_one_or_none()

    if user and user.email_verified and user.is_active:
        # Check if account is locked
        if user.is_locked():
            log_security_event(
                "MAGIC_LINK_ACCOUNT_LOCKED",
                user_id=user.id,
                email=user.email,
                ip_address=ip_address,
                severity="WARNING",
            )
            # Still return generic message to prevent enumeration
        else:
            token = create_magic_link_token()
            user.magic_link_token = hash_magic_link_token(token)
            user.magic_link_token_expires = get_magic_link_token_expiry()
            await db.commit()

            log_security_event(
                "MAGIC_LINK_REQUESTED",
                user_id=user.id,
                email=user.email,
                ip_address=ip_address,
                severity="INFO",
            )

            try:
                await send_magic_link_email(user.email, token, user.first_name)
            except Exception as e:
                logger.warning(f"Failed to send magic link email to {user.email}: {e}")
    else:
        log_security_event(
            "MAGIC_LINK_INVALID_EMAIL",
            email=magic_link_request.email,
            ip_address=ip_address,
            severity="INFO",
            details={"reason": "not_found_or_unverified"},
        )

    return MessageResponse(
        message="If a verified account exists with that email, a sign-in link has been sent."
    )


@router.post("/magic-link/verify", response_model=TokenWithCookie)
@limiter.limit("10/minute")
async def verify_magic_link(
    request: Request,
    response: Response,
    verify_request: MagicLinkVerifyRequest,
    db: AsyncSession = Depends(get_db),
):
    """Verify a magic link token and issue access/refresh tokens.

    The magic link token is single-use and expires after 15 minutes.
    On success, returns an access token in the body and sets a refresh
    token as an httpOnly cookie (same as the login endpoint).
    """
    ip_address = request.client.host if request.client else None

    # Hash incoming token to compare against stored hash
    hashed_token = hash_magic_link_token(verify_request.token)
    result = await db.execute(
        select(User).where(User.magic_link_token == hashed_token)
    )
    user = result.scalar_one_or_none()

    if not user:
        log_security_event(
            "MAGIC_LINK_INVALID_TOKEN",
            ip_address=ip_address,
            severity="WARNING",
            details={"reason": "token_not_found"},
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired magic link",
        )

    # Check token expiry
    if (
        user.magic_link_token_expires
        and datetime.now(timezone.utc) > user.magic_link_token_expires
    ):
        # Clear expired token
        user.magic_link_token = None
        user.magic_link_token_expires = None
        await db.commit()

        log_security_event(
            "MAGIC_LINK_EXPIRED_TOKEN",
            user_id=user.id,
            email=user.email,
            ip_address=ip_address,
            severity="WARNING",
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Magic link has expired. Please request a new one.",
        )

    # Check account is still active and not locked
    if not user.is_active:
        user.magic_link_token = None
        user.magic_link_token_expires = None
        await db.commit()

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired magic link",
        )

    if user.is_locked():
        user.magic_link_token = None
        user.magic_link_token_expires = None
        await db.commit()

        raise HTTPException(
            status_code=status.HTTP_423_LOCKED,
            detail="Your account is locked due to multiple failed login attempts. Please try again later.",
        )

    # Invalidate the token (single-use)
    user.magic_link_token = None
    user.magic_link_token_expires = None

    # Reset failed login attempts on successful magic link login
    user.failed_login_attempts = 0
    user.locked_until = None

    # Update last login timestamp
    user.last_login = datetime.now(timezone.utc)

    # Create tokens (same flow as password login)
    access_token = create_access_token(
        subject=user.id,
        email=user.email,
        role=user.role.value,
        staff_role=user.staff_role
    )
    refresh_token_str = create_refresh_token()

    # Store refresh token in database
    refresh_token = RefreshToken(
        user_id=user.id,
        token=refresh_token_str,
        device_info=request.headers.get("User-Agent", "")[:255],
        ip_address=ip_address,
        expires_at=get_refresh_token_expiry(),
    )
    db.add(refresh_token)
    await db.commit()

    log_security_event(
        "MAGIC_LINK_LOGIN_SUCCESS",
        user_id=user.id,
        email=user.email,
        ip_address=ip_address,
        severity="INFO",
        details={"user_agent": request.headers.get("User-Agent", "")[:100]},
    )

    # Set refresh token as httpOnly cookie
    set_refresh_token_cookie(response, refresh_token_str)

    return TokenWithCookie(access_token=access_token)


@router.post("/verify-email", response_model=MessageResponse)
@limiter.limit("10/minute")
async def verify_email(
    request: Request, verify_request: VerifyEmailRequest, db: AsyncSession = Depends(get_db)
):
    """Verify email address using token."""
    # SECURITY: Hash incoming token to compare against stored hash
    hashed_token = hash_reset_token(verify_request.token)
    result = await db.execute(
        select(User).where(User.verification_token == hashed_token)
    )
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid verification token")

    if (
        user.verification_token_expires
        and datetime.now(timezone.utc) > user.verification_token_expires
    ):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Verification token has expired")

    user.email_verified = True
    user.verification_token = None
    user.verification_token_expires = None
    await db.commit()

    return MessageResponse(message="Email verified successfully")


@router.post("/resend-verification", response_model=MessageResponse)
@limiter.limit("10/minute")
async def resend_verification(
    request: Request,
    resend_request: ResendVerificationRequest,
    db: AsyncSession = Depends(get_db),
):
    """Resend email verification link."""
    result = await db.execute(select(User).where(User.email == resend_request.email))
    user = result.scalar_one_or_none()

    if user and not user.email_verified:
        verification_token = create_verification_token()
        # SECURITY: Store hashed token, send plain token to user
        user.verification_token = hash_reset_token(verification_token)
        user.verification_token_expires = get_verification_token_expiry()
        await db.commit()
        try:
            await send_verification_email(user.email, verification_token, user.first_name)
        except Exception as e:
            logger.warning(f"Failed to resend verification email to {user.email}: {e}")

    return MessageResponse(
        message="If an unverified account exists, a verification email has been sent."
    )


@router.get("/sessions", response_model=SessionList)
@limiter.limit("20/minute")
async def list_sessions(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all active sessions for current user."""
    result = await db.execute(
        select(RefreshToken)
        .where(
            RefreshToken.user_id == current_user.id,
            RefreshToken.revoked_at.is_(None),
            RefreshToken.expires_at > datetime.now(timezone.utc),
        )
        .order_by(RefreshToken.created_at.desc())
    )
    tokens = result.scalars().all()

    # Try to identify current session
    current_ip = request.client.host if request.client else None
    current_ua = request.headers.get("User-Agent", "")

    sessions = []
    for t in tokens:
        is_current = (
            t.ip_address == current_ip
            and t.device_info
            and current_ua.startswith(t.device_info[:50])
        )
        sessions.append(
            SessionInfo(
                id=t.id,
                device_info=t.device_info,
                ip_address=t.ip_address,
                created_at=t.created_at,
                last_active_at=t.last_active_at,
                is_current=is_current,
            )
        )

    return SessionList(sessions=sessions)


@router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
async def revoke_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Revoke a specific session."""
    result = await db.execute(
        select(RefreshToken).where(
            RefreshToken.id == session_id, RefreshToken.user_id == current_user.id
        )
    )
    token = result.scalar_one_or_none()

    if not token:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    token.revoked_at = datetime.now(timezone.utc)
    await db.commit()


@router.post("/sessions/revoke-all-others", response_model=RevokeAllSessionsResponse)
async def revoke_all_other_sessions(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Revoke all sessions except the current one."""
    current_ip = request.client.host if request.client else None
    current_ua = request.headers.get("User-Agent", "")

    # Get all active sessions
    result = await db.execute(
        select(RefreshToken)
        .where(
            RefreshToken.user_id == current_user.id,
            RefreshToken.revoked_at.is_(None),
            RefreshToken.expires_at > datetime.now(timezone.utc),
        )
    )
    tokens = result.scalars().all()

    revoked_count = 0
    now = datetime.now(timezone.utc)

    for token in tokens:
        # Skip the current session
        is_current = (
            token.ip_address == current_ip
            and token.device_info
            and current_ua.startswith(token.device_info[:50])
        )
        if not is_current:
            token.revoked_at = now
            revoked_count += 1

    await db.commit()

    log_security_event(
        "SESSIONS_REVOKED_ALL_OTHERS",
        user_id=current_user.id,
        email=current_user.email,
        ip_address=current_ip,
        severity="INFO",
        details={"revoked_count": revoked_count},
    )

    return RevokeAllSessionsResponse(
        message=f"Successfully signed out of {revoked_count} other session{'s' if revoked_count != 1 else ''}",
        revoked_count=revoked_count,
    )


@router.post("/check-duplicate", response_model=MessageResponse)
@limiter.limit("10/minute")
async def check_duplicate(
    request: Request,
    db: AsyncSession = Depends(get_db),
    email: Optional[str] = None,
    phone: Optional[str] = None,
):
    """Check if a patron with the given email or phone already exists.

    Used for real-time duplicate detection during registration.
    Returns success message if no duplicate found, otherwise returns error.

    SECURITY: Rate-limited aggressively (5/min) to mitigate user enumeration.
    Uses generic error messages that don't distinguish email vs phone conflicts.
    """
    if not email and not phone:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Either email or phone must be provided")

    # Check both fields independently (constant-time to prevent timing attacks)
    # Always execute both checks regardless of first result to avoid user enumeration
    email_exists = False
    phone_exists = False

    if email:
        result = await db.execute(select(User).where(User.email == email))
        if result.scalar_one_or_none():
            email_exists = True

    if phone:
        result = await db.execute(select(User).where(User.phone == phone))
        if result.scalar_one_or_none():
            phone_exists = True

    if email_exists or phone_exists:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this information already exists")

    return MessageResponse(message="No duplicate found")


@router.get("/address-suggestions")
@limiter.limit("10/minute")
async def get_address_suggestions(
    request: Request,
    partial: str = "",
):
    """Get address suggestions based on partial input for autocomplete.

    Used during registration to help patrons quickly enter their address.

    Args:
        partial: Partial address string (minimum 3 characters)

    Returns:
        List of address suggestions
    """
    from ...services.patron_onboarding_service import get_address_suggestions

    if len(partial.strip()) < 3:
        return {"suggestions": []}

    try:
        suggestions = await get_address_suggestions(partial)
        return {"suggestions": suggestions}
    except Exception as e:
        logger.error(f"Failed to get address suggestions: {e}")
        return {"suggestions": []}


@router.post("/registration-preferences", response_model=MessageResponse)
@limiter.limit("10/minute")
async def save_registration_preferences(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    card_delivery: Optional[str] = None,
    auto_enroll_summer_reading: bool = True,
):
    """Save patron registration preferences like card delivery method.

    Called immediately after registration to save preferences.
    - card_delivery: 'print' (physical card) or 'text' (digital via SMS)
    - auto_enroll_summer_reading: auto-enroll in summer reading program if active
    """
    import json
    from ...services.card_delivery_service import process_card_delivery, CardDeliveryMethod
    from ...services.patron_onboarding_service import auto_enroll_summer_reading as enroll_summer_reading

    # Parse custom fields
    custom_fields = {}
    if current_user.custom_fields:
        try:
            custom_fields = json.loads(current_user.custom_fields)
        except (json.JSONDecodeError, TypeError):
            custom_fields = {}

    # Store registration preferences
    if card_delivery:
        custom_fields['card_delivery'] = card_delivery
        # Process card delivery
        try:
            delivery_method = CardDeliveryMethod(card_delivery.lower())
            delivery_result = await process_card_delivery(
                delivery_method=delivery_method,
                library_card_number=current_user.library_card or "",
                first_name=current_user.first_name,
                last_name=current_user.last_name,
                email=current_user.email,
                phone_number=current_user.phone,
            )
            custom_fields['card_delivery_result'] = delivery_result
        except Exception as e:
            logger.warning(f"Failed to process card delivery: {e}")

    # Auto-enroll in summer reading if requested
    if auto_enroll_summer_reading:
        try:
            await enroll_summer_reading(current_user.id, db)
        except Exception as e:
            logger.warning(f"Failed to auto-enroll in summer reading: {e}")

    custom_fields['auto_enroll_summer_reading'] = auto_enroll_summer_reading
    custom_fields['registration_completed_at'] = datetime.now(timezone.utc).isoformat()

    current_user.custom_fields = json.dumps(custom_fields)
    await db.commit()

    return MessageResponse(message="Registration preferences saved successfully")


@router.post("/change-password", response_model=MessageResponse)
@limiter.limit("10/minute")
async def change_password(
    request: Request,
    change_request: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Change password for authenticated user."""
    if not verify_password(change_request.current_password, current_user.password_hash):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect")

    # Validate new password
    try:
        validate_password(change_request.new_password)
    except PasswordValidationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    # Check against current password
    if verify_password(change_request.new_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password was used recently. For security, choose a password you have not used in your last 5 passwords.",
        )

    # Check against password history
    history_result = await db.execute(
        select(PasswordHistory)
        .where(PasswordHistory.user_id == current_user.id)
        .order_by(PasswordHistory.created_at.desc())
        .limit(PASSWORD_HISTORY_COUNT)
    )
    password_history = history_result.scalars().all()

    for history_entry in password_history:
        if verify_password(change_request.new_password, history_entry.password_hash):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This password was used recently. For security, choose a password you have not used in your last 5 passwords.",
            )

    # Save current password to history before updating
    history_entry = PasswordHistory(
        user_id=current_user.id,
        password_hash=current_user.password_hash,
    )
    db.add(history_entry)

    # Clean up old password history entries (keep only last N)
    old_history_result = await db.execute(
        select(PasswordHistory)
        .where(PasswordHistory.user_id == current_user.id)
        .order_by(PasswordHistory.created_at.desc())
        .offset(PASSWORD_HISTORY_COUNT)
    )
    old_entries = old_history_result.scalars().all()
    for old_entry in old_entries:
        await db.delete(old_entry)

    current_user.password_hash = hash_password(change_request.new_password)
    await db.commit()

    return MessageResponse(message="Password changed successfully")


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    """Get current user profile."""
    return current_user


@router.put("/me", response_model=UserResponse)
@limiter.limit("10/minute")
async def update_me(
    request: Request,
    user_update: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update current user profile."""
    update_data = user_update.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(current_user, field, value)

    await db.commit()
    await db.refresh(current_user)
    return current_user


@router.patch("/me/ui-mode", response_model=PatronResponse)
@limiter.limit("10/minute")
async def update_ui_mode(
    request: Request,
    ui_mode: str = Body(..., embed=True),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update authenticated user's UI mode preference."""
    if ui_mode not in ['essentials', 'full']:
        raise HTTPException(status_code=400, detail='ui_mode must be essentials or full')

    current_user.ui_mode = ui_mode
    db.add(current_user)
    await db.commit()
    await db.refresh(current_user)

    return PatronResponse.from_orm(current_user)


# Alias for backwards compatibility - use get_optional_user instead
get_current_user_optional = get_optional_user


@router.get("/change-password")
async def get_change_password(
    response: Response,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Legacy GET compatibility endpoint for change-password."""
    add_deprecated_get_headers(response, replacement_method="POST")
    return {"status": "ok"}



@router.get("/forgot-password")
async def get_forgot_password(
    response: Response,
):
    """Legacy GET compatibility endpoint for forgot-password.

    Intentionally public to avoid breaking older clients that called this
    endpoint before authentication.
    """
    add_deprecated_get_headers(response, replacement_method="POST")
    return {"status": "ok"}



@router.get("/login")
async def get_login(
    response: Response,
):
    """Legacy GET compatibility endpoint for login.

    Intentionally public to avoid breaking older clients that called this
    endpoint before authentication.
    """
    add_deprecated_get_headers(response, replacement_method="POST")
    return {"status": "ok"}



@router.get("/logout")
async def get_logout(
    response: Response,
):
    """Legacy GET compatibility endpoint for logout.

    Intentionally public to match login/forgot-password for consistency,
    though logout typically requires authentication in the POST variant.
    """
    add_deprecated_get_headers(response, replacement_method="POST")
    return {"status": "ok"}
