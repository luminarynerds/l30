"""
Indie Admin Financials API

Revenue and payout management:
- Revenue overview and stats
- Payout queue and processing
- Stripe Connect batch payouts
- Transaction history
"""

import logging
from typing import Optional, List
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from ...core.database import get_db
from ...models.user import User, UserRole
from ...models.indie_author import (
    IndieAuthor, RoyaltyTransaction, RoyaltyTransactionStatus,
    AuthorBalance, AuthorPayoutHistory,
)
from .auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/admin/financials", tags=["indie-admin-financials"])


class FinancialStatsResponse(BaseModel):
    total_revenue: float
    total_paid_out: float
    pending_payouts: float
    platform_earnings: float
    authors_with_balance: int
    stripe_connected_authors: int


class PayoutQueueItem(BaseModel):
    author_id: int
    pen_name: str
    available_balance: float
    stripe_connected: bool
    last_payout: Optional[datetime] = None


class PayoutQueueResponse(BaseModel):
    queue: List[PayoutQueueItem]
    total: int


class TransactionItem(BaseModel):
    id: int
    author_id: int
    pen_name: str
    amount: float
    transaction_type: str
    status: str
    created_at: datetime


class TransactionListResponse(BaseModel):
    transactions: List[TransactionItem]
    total: int
    page: int
    page_size: int


def _require_admin(user: User):
    if user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Admin access required")


@router.get("/stats", response_model=FinancialStatsResponse)
async def get_financial_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _require_admin(current_user)

    total_revenue = (await db.execute(
        select(func.coalesce(func.sum(RoyaltyTransaction.amount), 0))
    )).scalar() or 0

    total_paid = (await db.execute(
        select(func.coalesce(func.sum(AuthorPayoutHistory.amount), 0))
    )).scalar() or 0

    pending = (await db.execute(
        select(func.coalesce(func.sum(AuthorBalance.available_balance), 0))
    )).scalar() or 0

    authors_with_bal = (await db.execute(
        select(func.count(AuthorBalance.id)).where(AuthorBalance.available_balance > 0)
    )).scalar() or 0

    stripe_connected = (await db.execute(
        select(func.count(IndieAuthor.id)).where(IndieAuthor.stripe_account_id.isnot(None))
    )).scalar() or 0

    return FinancialStatsResponse(
        total_revenue=float(total_revenue),
        total_paid_out=float(total_paid),
        pending_payouts=float(pending),
        platform_earnings=float(total_revenue) * 0.30,
        authors_with_balance=authors_with_bal,
        stripe_connected_authors=stripe_connected,
    )


@router.get("/payout-queue", response_model=PayoutQueueResponse)
async def get_payout_queue(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _require_admin(current_user)

    result = await db.execute(
        select(AuthorBalance).where(AuthorBalance.available_balance > 0)
    )
    balances = result.scalars().all()

    queue = []
    for b in balances:
        author = await db.get(IndieAuthor, b.author_id)
        if not author:
            continue
        last_payout_result = await db.execute(
            select(AuthorPayoutHistory)
            .where(AuthorPayoutHistory.author_id == b.author_id)
            .order_by(AuthorPayoutHistory.created_at.desc())
            .limit(1)
        )
        last = last_payout_result.scalar()
        queue.append(PayoutQueueItem(
            author_id=b.author_id,
            pen_name=author.pen_name,
            available_balance=float(b.available_balance),
            stripe_connected=author.stripe_account_id is not None,
            last_payout=last.created_at if last else None,
        ))

    queue.sort(key=lambda x: x.available_balance, reverse=True)
    return PayoutQueueResponse(queue=queue, total=len(queue))


@router.get("/transactions", response_model=TransactionListResponse)
async def list_transactions(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _require_admin(current_user)

    total = (await db.execute(select(func.count(RoyaltyTransaction.id)))).scalar() or 0
    offset = (page - 1) * page_size
    result = await db.execute(
        select(RoyaltyTransaction)
        .order_by(RoyaltyTransaction.created_at.desc())
        .offset(offset).limit(page_size)
    )
    txns = result.scalars().all()

    items = []
    for t in txns:
        author = await db.get(IndieAuthor, t.author_id)
        items.append(TransactionItem(
            id=t.id, author_id=t.author_id,
            pen_name=author.pen_name if author else "Unknown",
            amount=float(t.amount),
            transaction_type=t.transaction_type if hasattr(t, 'transaction_type') else "royalty",
            status=t.status.value if hasattr(t.status, 'value') else str(t.status),
            created_at=t.created_at,
        ))

    return TransactionListResponse(transactions=items, total=total, page=page, page_size=page_size)
