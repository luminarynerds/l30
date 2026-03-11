"""
Indie Author Stripe Connect API Endpoints

Provides endpoints for:
- Initiating Stripe Connect OAuth flow
- Handling OAuth callbacks
- Checking Stripe account status
- Processing batch royalty payouts
- Disconnecting Stripe accounts
"""

import logging
from typing import Literal, Optional

from pydantic import BaseModel

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User, UserRole
from ...models.indie_author import IndieAuthor
from ...services.stripe_connect_service import StripeConnectService
from ...services.fiscal_sponsor import get_fiscal_sponsor_config
from .auth import get_current_user
from ._core.indie_common import get_author_by_user
from sqlalchemy import select

logger = logging.getLogger(__name__)


class FiscalSponsorUpdate(BaseModel):
    mode: Literal["library", "friends", "shared"]
    name: Optional[str] = None
    stripe_account_id: Optional[str] = None
    stripe_client_id: Optional[str] = None
    contact_email: Optional[str] = None
    ein: Optional[str] = None


router = APIRouter(prefix="/indie", tags=["indie-stripe-connect"])


# ============================================================================
# OAuth Flow Endpoints
# ============================================================================

@router.post("/stripe/connect", response_model=dict)
async def initiate_stripe_connect(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Initiate Stripe Connect OAuth flow.
    Returns the authorization URL the author should visit.
    """
    # Check if user is an indie author
    author = await get_author_by_user(db, current_user.id, "You are not registered as an indie author")

    # If already connected, return current status
    if author.stripe_account_id:
        raise HTTPException(
            status_code=400,
            detail="You already have a Stripe account connected. Disconnect first to connect a different account."
        )

    # Generate state token and get OAuth URL
    sponsor = await get_fiscal_sponsor_config(db)
    state = await StripeConnectService.create_oauth_state(author.id, db)
    oauth_url = StripeConnectService.generate_oauth_url(state, sponsor.stripe_client_id)

    return {
        "authorization_url": oauth_url,
        "message": "Visit this URL to authorize your Stripe account"
    }


@router.get("/stripe/callback")
async def stripe_oauth_callback(
    code: str = Query(...),
    state: str = Query(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Stripe OAuth callback handler.
    Called by Stripe after the author authorizes.
    """
    # Get author
    author = await get_author_by_user(db, current_user.id, "Author not found")

    # Complete OAuth flow
    success, message = await StripeConnectService.complete_oauth_flow(
        code=code,
        state=state,
        author_id=author.id,
        db=db
    )

    # SECURITY: URL-encode the message to prevent parameter injection / XSS
    from urllib.parse import quote
    safe_message = quote(str(message), safe="")

    if success:
        return RedirectResponse(
            url=f"/author/earnings?stripe_connected=true&message={safe_message}",
            status_code=302
        )
    else:
        return RedirectResponse(
            url=f"/author/earnings?stripe_error=true&message={safe_message}",
            status_code=302
        )


# ============================================================================
# Account Status Endpoints
# ============================================================================

@router.get("/stripe/account/status", response_model=dict)
async def get_stripe_account_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get current status of author's Stripe account.
    Shows verification status, whether payouts are enabled, etc.
    """
    author = await get_author_by_user(db, current_user.id, "Author not found")

    if not author.stripe_account_id:
        return {
            "connected": False,
            "message": "No Stripe account connected yet"
        }

    status = await StripeConnectService.get_account_status(author.id, db)
    return status or {
        "connected": False,
        "error": "Unable to retrieve account status"
    }


# ============================================================================
# Payout Management Endpoints
# ============================================================================

@router.post("/stripe/disconnect", response_model=dict)
async def disconnect_stripe_account(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Disconnect author's Stripe account.
    Author can reconnect a different account anytime.
    """
    author = await get_author_by_user(db, current_user.id, "Author not found")

    success, message = await StripeConnectService.disconnect_stripe_account(author.id, db)

    if success:
        return {"success": True, "message": message}
    else:
        raise HTTPException(status_code=400, detail=message)


# ============================================================================
# Admin Payout Processing Endpoints
# ============================================================================

@router.post("/admin/stripe/batch-payout", response_model=dict)
async def batch_process_payouts(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    min_threshold: float = 25.0
):
    """
    Batch process royalty payouts to all authors with earned royalties.
    Admin only - requires STAFF role or higher.

    Args:
        min_threshold: Minimum balance required for payout (default $25)

    Returns:
        Summary of all transfers processed
    """
    # Check admin permission
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR, UserRole.STAFF]:
        raise HTTPException(status_code=403, detail="Admin access required")

    logger.info(f"Admin {current_user.id} initiated batch payout processing")

    result = await StripeConnectService.batch_transfer_royalties(
        db=db,
        min_payout_threshold=min_threshold
    )

    return result


@router.get("/admin/stripe/payout-status", response_model=dict)
async def get_payout_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get status of royalty program payout capabilities.
    Admin only.
    """
    # Check admin permission
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR, UserRole.STAFF]:
        raise HTTPException(status_code=403, detail="Admin access required")

    from ...models.indie_author import IndieAuthor, RoyaltyTransactionStatus, RoyaltyTransaction, AuthorBalance
    from sqlalchemy import select, func

    # Count authors with connected Stripe
    connected_result = await db.execute(
        select(func.count(IndieAuthor.id)).where(
            IndieAuthor.stripe_account_id.isnot(None),
            IndieAuthor.stripe_charges_enabled.is_(True)
        )
    )
    authors_ready = connected_result.scalar() or 0

    # Count pending and earned royalties
    pending_result = await db.execute(
        select(
            func.count(RoyaltyTransaction.id),
            func.sum(RoyaltyTransaction.amount)
        ).where(RoyaltyTransaction.status == RoyaltyTransactionStatus.PENDING)
    )
    pending_row = pending_result.one()

    earned_result = await db.execute(
        select(
            func.count(RoyaltyTransaction.id),
            func.sum(RoyaltyTransaction.amount)
        ).where(RoyaltyTransaction.status == RoyaltyTransactionStatus.EARNED)
    )
    earned_row = earned_result.one()

    # Get total ready for payout (by balance)
    balance_result = await db.execute(
        select(func.sum(AuthorBalance.available_balance))
    )
    total_available = float(balance_result.scalar() or 0.0)

    return {
        "authors_with_stripe_connected": authors_ready,
        "pending_transactions": {
            "count": pending_row[0] or 0,
            "total_amount": float(pending_row[1]) if pending_row[1] else 0.0
        },
        "earned_transactions": {
            "count": earned_row[0] or 0,
            "total_amount": float(earned_row[1]) if earned_row[1] else 0.0
        },
        "total_available_for_payout": total_available,
        "ready_to_process": True
    }


# ============================================================================
# Fiscal Sponsor Endpoints
# ============================================================================

@router.get("/fiscal-sponsor/info", response_model=dict)
async def get_fiscal_sponsor_info(
    db: AsyncSession = Depends(get_db)
):
    """
    Public endpoint: returns fiscal sponsor mode and display info.
    Does NOT expose Stripe credentials.
    """
    sponsor = await get_fiscal_sponsor_config(db)
    return {
        "mode": sponsor.mode,
        "sponsor_name": sponsor.sponsor_name,
        "contact_email": sponsor.contact_email,
    }


@router.put("/admin/fiscal-sponsor", response_model=dict)
async def update_fiscal_sponsor(
    data: FiscalSponsorUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Admin-only: Configure fiscal sponsor for indie author payouts.
    """
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Admin access required")

    from ...models.organization_features import OrganizationFeatures
    from sqlalchemy.orm.attributes import flag_modified

    result = await db.execute(select(OrganizationFeatures).limit(1))
    features = result.scalar_one_or_none()
    if not features:
        raise HTTPException(status_code=404, detail="Organization features not found")

    config = dict(features.configuration or {})
    sponsor_data = {"mode": data.mode}
    if data.name:
        sponsor_data["name"] = data.name
    if data.stripe_account_id:
        sponsor_data["stripe_account_id"] = data.stripe_account_id
    if data.stripe_client_id:
        sponsor_data["stripe_client_id"] = data.stripe_client_id
    if data.contact_email:
        sponsor_data["contact_email"] = data.contact_email
    if data.ein:
        sponsor_data["ein"] = data.ein

    config["fiscal_sponsor"] = sponsor_data
    features.configuration = config
    flag_modified(features, "configuration")
    features.updated_by_id = current_user.id

    await db.commit()

    return {"success": True, "mode": data.mode}


# ============================================================================
# Patron Type & Buy Now Status (Tasks 3, 7)
# ============================================================================

from fastapi.security import OAuth2PasswordBearer

_optional_oauth2 = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)


async def get_optional_current_user(
    token: Optional[str] = Depends(_optional_oauth2),
    db: AsyncSession = Depends(get_db),
) -> Optional[User]:
    """Like get_current_user but returns None for unauthenticated requests."""
    if not token:
        return None
    try:
        return await get_current_user(token=token, db=db)
    except (HTTPException, Exception):
        return None


@router.get("/patron-type", response_model=dict)
async def get_current_patron_type(
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Returns the current user's patron type for CTA rendering.
    Works for both authenticated and anonymous users.
    """
    from ...services.patron_type_service import get_patron_type

    has_card = False
    if current_user:
        from ...models.ebook_access_card import EbookAccessCard, EbookCardStatus
        result = await db.execute(
            select(EbookAccessCard).where(
                EbookAccessCard.user_id == current_user.id,
                EbookAccessCard.status == EbookCardStatus.ACTIVE,
            ).limit(1)
        )
        has_card = result.scalar_one_or_none() is not None

    patron_type = await get_patron_type(db, user=current_user, has_ebook_access_card=has_card)
    return {
        "patron_type": patron_type.value,
        "is_resident": getattr(current_user, "is_resident", None),
    }


@router.get("/ebook/{ebook_id}/buy-now-status", response_model=dict)
async def check_buy_now_status(
    ebook_id: int,
    db: AsyncSession = Depends(get_db),
):
    """
    Check if Buy It Now should be shown for an ebook.
    Public endpoint — no auth required.
    """
    from ...models.indie_author import IndieEbook
    from ...services.buy_now_service import should_show_buy_now, get_buy_now_config, get_active_holds_count

    ebook_result = await db.execute(
        select(IndieEbook).where(IndieEbook.id == ebook_id)
    )
    ebook = ebook_result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    config = await get_buy_now_config(db)
    active_holds = await get_active_holds_count(db, ebook_id)

    show = await should_show_buy_now(
        db=db,
        ebook_id=ebook_id,
        active_holds=active_holds,
        total_copies=ebook.total_copies or 1,
        config=config,
        force_override=ebook.buy_now_override,
    )

    return {
        "show_buy_now": show,
        "price": config.price,
        "active_holds": active_holds,
        "total_copies": ebook.total_copies or 1,
    }
