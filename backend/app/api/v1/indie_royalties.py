"""
Indie Author Royalties API Endpoints

Provides endpoints for:
- Author earnings dashboard
- Earnings breakdown by ebook
- Admin royalty transaction management
"""

import logging
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User, UserRole
from ...services.indie_royalty_service import RoyaltyCalculationService
from ..v1.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie", tags=["indie-royalties"])


# ============================================================================
# Author Earnings Endpoints
# ============================================================================

@router.get("/author/earnings", response_model=dict)
async def get_author_earnings(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get earnings summary for the current author.
    Includes available balance, paid balance, and transaction history.
    """
    # Check if user is an indie author
    from ...models.indie_author import IndieAuthor
    from sqlalchemy import select

    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()

    if not author:
        raise HTTPException(
            status_code=404,
            detail="You are not registered as an indie author"
        )

    earnings_data = await RoyaltyCalculationService.get_author_earnings_summary(
        author.id, db
    )

    return earnings_data


@router.get("/author/earnings/by-ebook", response_model=List[dict])
async def get_earnings_by_ebook(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get earnings breakdown by ebook for the current author.
    Shows which books are earning the most.
    """
    from ...models.indie_author import IndieAuthor
    from sqlalchemy import select

    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()

    if not author:
        raise HTTPException(
            status_code=404,
            detail="You are not registered as an indie author"
        )

    earnings_by_ebook = await RoyaltyCalculationService.get_earnings_by_ebook(
        author.id, db
    )

    return earnings_by_ebook


@router.get("/author/earnings/transactions", response_model=List[dict])
async def get_author_transactions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    limit: int = 50,
    offset: int = 0
):
    """
    Get transaction history for the current author.
    Paginated list of all royalty transactions.
    """
    from ...models.indie_author import IndieAuthor, RoyaltyTransaction
    from sqlalchemy import select

    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = result.scalar_one_or_none()

    if not author:
        raise HTTPException(
            status_code=404,
            detail="You are not registered as an indie author"
        )

    transactions = await RoyaltyCalculationService.get_author_transactions(
        author.id, db, limit=limit, offset=offset
    )

    return [
        {
            "id": t.id,
            "ebook_id": t.ebook_id,
            "amount": float(t.amount),
            "status": t.status.value,
            "transaction_date": t.transaction_date.isoformat() if t.transaction_date else None,
            "paid_date": t.paid_date.isoformat() if t.paid_date else None,
            "notes": t.notes
        }
        for t in transactions
    ]


# ============================================================================
# Admin Royalty Management Endpoints
# ============================================================================

@router.get("/admin/royalties/pending", response_model=dict)
async def get_pending_royalties(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    limit: int = 100
):
    """
    Get all pending royalty transactions (admin only).
    Used for batch payout processing.
    """
    # Check admin permission
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR, UserRole.STAFF]:
        raise HTTPException(status_code=403, detail="Admin access required")

    pending_txns = await RoyaltyCalculationService.get_pending_royalties(db, limit=limit)
    pending_count = await RoyaltyCalculationService.get_pending_royalties_count(db)

    # Calculate total pending amount
    total_pending = sum(t.amount for t in pending_txns)

    return {
        "pending_count": pending_count,
        "total_pending_amount": float(total_pending),
        "transactions": [
            {
                "id": t.id,
                "author_id": t.author_id,
                "ebook_id": t.ebook_id,
                "borrow_id": t.borrow_id,
                "amount": float(t.amount),
                "status": t.status.value,
                "transaction_date": t.transaction_date.isoformat() if t.transaction_date else None
            }
            for t in pending_txns
        ]
    }


@router.post("/admin/royalties/confirm", response_model=dict)
async def confirm_pending_royalties(
    transaction_ids: List[int],
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Confirm pending royalties for batch payout processing (admin only).
    Changes status from PENDING to EARNED.
    """
    # Check admin permission
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR, UserRole.STAFF]:
        raise HTTPException(status_code=403, detail="Admin access required")

    confirmed_count = await RoyaltyCalculationService.confirm_pending_royalties(
        db, transaction_ids
    )

    return {
        "confirmed_count": confirmed_count,
        "message": f"Confirmed {confirmed_count} royalty transactions for payout"
    }


@router.post("/admin/royalties/statistics", response_model=dict)
async def get_royalty_statistics(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get overall royalty program statistics (admin only).
    """
    # Check admin permission
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR, UserRole.STAFF]:
        raise HTTPException(status_code=403, detail="Admin access required")

    from ...models.indie_author import RoyaltyTransaction, RoyaltyTransactionStatus, AuthorBalance
    from sqlalchemy import select, func

    # Count pending, earned, and paid transactions
    for status in [RoyaltyTransactionStatus.PENDING, RoyaltyTransactionStatus.EARNED, RoyaltyTransactionStatus.PAID]:
        result = await db.execute(
            select(
                func.count(RoyaltyTransaction.id),
                func.sum(RoyaltyTransaction.amount)
            ).where(RoyaltyTransaction.status == status)
        )
        row = result.one()
        status_counts = {
            "pending": (0, 0.0),
            "earned": (0, 0.0),
            "paid": (0, 0.0)
        }
        status_counts[status.value] = (row[0] or 0, float(row[1]) if row[1] else 0.0)

    # Get author balance stats
    result = await db.execute(
        select(
            func.count(AuthorBalance.id),
            func.sum(AuthorBalance.available_balance),
            func.sum(AuthorBalance.paid_balance),
            func.sum(AuthorBalance.total_transactions),
            func.sum(AuthorBalance.total_checkouts)
        )
    )
    row = result.one()

    total_available = float(row[1]) if row[1] else 0.0
    total_paid = float(row[2]) if row[2] else 0.0

    return {
        "total_authors_with_earnings": row[0] or 0,
        "total_available_balance": total_available,
        "total_paid_lifetime": total_paid,
        "budget_remaining": 1000.0 - total_paid,  # $1000 initial budget
        "total_transactions": row[3] or 0,
        "total_checkouts": row[4] or 0,
        "pending_royalties": status_counts.get("pending", (0, 0.0)),
        "earned_royalties": status_counts.get("earned", (0, 0.0)),
        "paid_royalties": status_counts.get("paid", (0, 0.0))
    }
