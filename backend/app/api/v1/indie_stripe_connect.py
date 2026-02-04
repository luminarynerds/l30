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
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User, UserRole
from ...models.indie_author import IndieAuthor
from ...services.stripe_connect_service import StripeConnectService
from ..v1.auth import get_current_user
from sqlalchemy import select

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie", tags=["indie-stripe-connect"])


# ============================================================================
# OAuth Flow Endpoints
# ============================================================================

@router.get("/stripe/connect", response_model=dict)
async def initiate_stripe_connect(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Initiate Stripe Connect OAuth flow.
    Returns the authorization URL the author should visit.
    """
    # Check if user is an indie author
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()

    if not author:
        raise HTTPException(
            status_code=404,
            detail="You are not registered as an indie author"
        )

    # If already connected, return current status
    if author.stripe_account_id:
        raise HTTPException(
            status_code=400,
            detail="You already have a Stripe account connected. Disconnect first to connect a different account."
        )

    # Generate state token and get OAuth URL
    state = await StripeConnectService.create_oauth_state(author.id, db)
    oauth_url = StripeConnectService.generate_oauth_url(state)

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
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()

    if not author:
        raise HTTPException(status_code=404, detail="Author not found")

    # Complete OAuth flow
    success, message = await StripeConnectService.complete_oauth_flow(
        code=code,
        state=state,
        author_id=author.id,
        db=db
    )

    if success:
        # Redirect to success page (or frontend)
        return RedirectResponse(
            url=f"/author/earnings?stripe_connected=true&message={message}",
            status_code=302
        )
    else:
        # Redirect to error page
        return RedirectResponse(
            url=f"/author/earnings?stripe_error=true&message={message}",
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
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()

    if not author:
        raise HTTPException(status_code=404, detail="Author not found")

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
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()

    if not author:
        raise HTTPException(status_code=404, detail="Author not found")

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
