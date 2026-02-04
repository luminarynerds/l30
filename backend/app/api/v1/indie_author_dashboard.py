"""
Indie Author Dashboard API Endpoints

Provides endpoints for:
- Author earnings dashboard
- Payout settings and preferences
- Payout history
- Monthly/weekly earnings reports
"""

import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User
from ...models.indie_author import (
    IndieAuthor, AuthorPayoutSettings, AuthorPayoutHistory,
    PayoutFrequency
)
from ...services.indie_royalty_service import RoyaltyCalculationService
from ...services.stripe_connect_service import StripeConnectService
from ..v1.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/author", tags=["indie-author-dashboard"])


# ============================================================================
# Comprehensive Dashboard Endpoint
# ============================================================================

@router.get("/dashboard", response_model=dict)
async def get_author_dashboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get comprehensive author dashboard with all earnings and settings data.
    Single endpoint for frontend dashboard UI.
    """
    # Get author
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()

    if not author:
        raise HTTPException(status_code=404, detail="Author not found")

    # Get settings
    settings_result = await db.execute(
        select(AuthorPayoutSettings).where(
            AuthorPayoutSettings.author_id == author.id
        )
    )
    settings = settings_result.scalar_one_or_none()

    if not settings:
        settings = AuthorPayoutSettings(author_id=author.id)
        db.add(settings)
        await db.commit()

    # Get earnings summary
    earnings = await RoyaltyCalculationService.get_author_earnings_summary(
        author.id, db
    )

    # Get Stripe account status
    stripe_status = await StripeConnectService.get_account_status(author.id, db)

    # Get recent payouts
    payout_result = await db.execute(
        select(AuthorPayoutHistory).where(
            AuthorPayoutHistory.author_id == author.id
        ).order_by(AuthorPayoutHistory.processed_at.desc()).limit(5)
    )
    recent_payouts = payout_result.scalars().all()

    # Get earnings by ebook
    ebooks = await RoyaltyCalculationService.get_earnings_by_ebook(author.id, db)

    return {
        "author": {
            "id": author.id,
            "pen_name": author.pen_name,
            "profile_image_url": author.profile_image_url,
            "verified": author.verification_status.value,
            "trust_level": author.trust_level,
            "approved_books": author.approved_books,
            "total_borrows": author.total_borrows
        },
        "earnings": earnings,
        "stripe": stripe_status,
        "settings": {
            "payout_frequency": settings.payout_frequency.value,
            "minimum_payout_amount": settings.minimum_payout_amount,
            "notify_on_payout": settings.notify_on_payout,
            "notify_on_checkout": settings.notify_on_checkout,
            "notify_earnings_summary": settings.notify_earnings_summary,
            "notification_email": settings.notification_email or current_user.email
        },
        "recent_payouts": [
            {
                "id": p.id,
                "amount": float(p.amount),
                "status": p.status,
                "stripe_transfer_id": p.stripe_transfer_id,
                "processed_at": p.processed_at.isoformat() if p.processed_at else None,
                "requested_at": p.requested_at.isoformat() if p.requested_at else None
            }
            for p in recent_payouts
        ],
        "top_earning_books": ebooks[:10]
    }


# ============================================================================
# Settings Management Endpoints
# ============================================================================

@router.get("/settings", response_model=dict)
async def get_payout_settings(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get author's payout settings and preferences."""
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()

    if not author:
        raise HTTPException(status_code=404, detail="Author not found")

    settings_result = await db.execute(
        select(AuthorPayoutSettings).where(
            AuthorPayoutSettings.author_id == author.id
        )
    )
    settings = settings_result.scalar_one_or_none()

    if not settings:
        settings = AuthorPayoutSettings(author_id=author.id)
        db.add(settings)
        await db.commit()
        await db.refresh(settings)

    return {
        "payout_frequency": settings.payout_frequency.value,
        "minimum_payout_amount": settings.minimum_payout_amount,
        "notify_on_payout": settings.notify_on_payout,
        "notify_on_checkout": settings.notify_on_checkout,
        "notify_earnings_summary": settings.notify_earnings_summary,
        "notification_email": settings.notification_email or current_user.email,
        "available_frequencies": [f.value for f in PayoutFrequency]
    }


@router.post("/settings", response_model=dict)
async def update_payout_settings(
    payout_frequency: Optional[str] = None,
    minimum_payout_amount: Optional[float] = None,
    notify_on_payout: Optional[bool] = None,
    notify_on_checkout: Optional[bool] = None,
    notify_earnings_summary: Optional[bool] = None,
    notification_email: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update author's payout settings and preferences."""
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()

    if not author:
        raise HTTPException(status_code=404, detail="Author not found")

    settings_result = await db.execute(
        select(AuthorPayoutSettings).where(
            AuthorPayoutSettings.author_id == author.id
        )
    )
    settings = settings_result.scalar_one_or_none()

    if not settings:
        settings = AuthorPayoutSettings(author_id=author.id)
        db.add(settings)

    # Update fields
    if payout_frequency:
        try:
            settings.payout_frequency = PayoutFrequency(payout_frequency)
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid payout frequency. Must be one of: {', '.join([f.value for f in PayoutFrequency])}"
            )

    if minimum_payout_amount is not None:
        if minimum_payout_amount < 1.0:
            raise HTTPException(status_code=400, detail="Minimum payout must be at least $1.00")
        settings.minimum_payout_amount = minimum_payout_amount

    if notify_on_payout is not None:
        settings.notify_on_payout = notify_on_payout

    if notify_on_checkout is not None:
        settings.notify_on_checkout = notify_on_checkout

    if notify_earnings_summary is not None:
        settings.notify_earnings_summary = notify_earnings_summary

    if notification_email is not None:
        settings.notification_email = notification_email

    await db.commit()
    await db.refresh(settings)

    return {
        "success": True,
        "message": "Settings updated successfully",
        "payout_frequency": settings.payout_frequency.value,
        "minimum_payout_amount": settings.minimum_payout_amount,
        "notify_on_payout": settings.notify_on_payout,
        "notify_on_checkout": settings.notify_on_checkout,
        "notify_earnings_summary": settings.notify_earnings_summary,
        "notification_email": settings.notification_email or current_user.email
    }


# ============================================================================
# Payout History Endpoints
# ============================================================================

@router.get("/payouts", response_model=dict)
async def get_payout_history(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    limit: int = 50,
    offset: int = 0
):
    """Get author's payout history with detailed transaction info."""
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()

    if not author:
        raise HTTPException(status_code=404, detail="Author not found")

    payout_result = await db.execute(
        select(AuthorPayoutHistory).where(
            AuthorPayoutHistory.author_id == author.id
        ).order_by(AuthorPayoutHistory.processed_at.desc()).limit(limit).offset(offset)
    )
    payouts = payout_result.scalars().all()

    return {
        "total": len(payouts),
        "limit": limit,
        "offset": offset,
        "payouts": [
            {
                "id": p.id,
                "amount": float(p.amount),
                "status": p.status,
                "stripe_transfer_id": p.stripe_transfer_id,
                "transaction_count": p.transaction_count,
                "requested_at": p.requested_at.isoformat() if p.requested_at else None,
                "processed_at": p.processed_at.isoformat() if p.processed_at else None,
                "error_message": p.error_message,
                "notes": p.notes
            }
            for p in payouts
        ]
    }


@router.get("/payouts/{payout_id}", response_model=dict)
async def get_payout_detail(
    payout_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get details of a specific payout transaction."""
    # Verify ownership
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()

    if not author:
        raise HTTPException(status_code=404, detail="Author not found")

    payout_result = await db.execute(
        select(AuthorPayoutHistory).where(
            AuthorPayoutHistory.id == payout_id,
            AuthorPayoutHistory.author_id == author.id
        )
    )
    payout = payout_result.scalar_one_or_none()

    if not payout:
        raise HTTPException(status_code=404, detail="Payout not found")

    return {
        "id": payout.id,
        "amount": float(payout.amount),
        "status": payout.status,
        "stripe_transfer_id": payout.stripe_transfer_id,
        "transaction_count": payout.transaction_count,
        "requested_at": payout.requested_at.isoformat() if payout.requested_at else None,
        "processed_at": payout.processed_at.isoformat() if payout.processed_at else None,
        "error_message": payout.error_message,
        "notes": payout.notes,
        "created_at": payout.created_at.isoformat() if payout.created_at else None
    }


# ============================================================================
# Statistics and Reporting Endpoints
# ============================================================================

@router.get("/earnings/monthly", response_model=dict)
async def get_monthly_earnings_report(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    year: int = 2026,
    month: int = 2
):
    """
    Get detailed monthly earnings report.
    Returns breakdown by ebook, checkout count, and trending data.
    """
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()

    if not author:
        raise HTTPException(status_code=404, detail="Author not found")

    # Get all transactions for the month
    from ...models.indie_author import RoyaltyTransaction
    from datetime import datetime, date
    from dateutil import rrule

    month_start = datetime(year, month, 1)
    if month == 12:
        month_end = datetime(year + 1, 1, 1)
    else:
        month_end = datetime(year, month + 1, 1)

    txn_result = await db.execute(
        select(RoyaltyTransaction).where(
            RoyaltyTransaction.author_id == author.id,
            RoyaltyTransaction.transaction_date >= month_start,
            RoyaltyTransaction.transaction_date < month_end
        )
    )
    transactions = txn_result.scalars().all()

    total_checkouts = len(transactions)
    total_earnings = sum(t.amount for t in transactions)

    return {
        "period": f"{year}-{month:02d}",
        "total_checkouts": total_checkouts,
        "total_earnings": float(total_earnings),
        "average_per_checkout": float(total_earnings / total_checkouts) if total_checkouts > 0 else 0.0,
        "transaction_count": total_checkouts,
        "ebook_breakdown": await RoyaltyCalculationService.get_earnings_by_ebook(author.id, db)
    }
