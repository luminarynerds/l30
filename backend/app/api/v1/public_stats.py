"""
Public Library Statistics API.

Provides unauthenticated, aggregate-only statistics for the public-facing
library stats page. All data is anonymized and cached.
"""

import logging
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.catalog import CatalogItem
from ...models.circulation import Checkout, CheckoutStatus
from ...models.user import User, UserRole, PatronStatus

router = APIRouter(prefix="/public/stats", tags=["public-stats"])
logger = logging.getLogger(__name__)


@router.get("/overview")
async def get_public_overview(db: AsyncSession = Depends(get_db)):
    """Aggregate library statistics safe for public display.

    No authentication required. Returns only anonymized counts.
    """
    total_items = await db.scalar(
        select(func.count()).select_from(CatalogItem)
    ) or 0

    total_cardholders = await db.scalar(
        select(func.count()).select_from(User).where(
            User.role == UserRole.PATRON,
            User.is_active.is_(True),
            User.patron_status == PatronStatus.ACTIVE,
        )
    ) or 0

    today_start = datetime.combine(date.today(), datetime.min.time())
    today_end = datetime.combine(date.today(), datetime.max.time())

    checkouts_today = await db.scalar(
        select(func.count()).select_from(Checkout).where(
            Checkout.checked_out_at.between(today_start, today_end),
        )
    ) or 0

    month_start = date.today().replace(day=1)
    checkouts_month = await db.scalar(
        select(func.count()).select_from(Checkout).where(
            Checkout.checked_out_at >= datetime.combine(month_start, datetime.min.time()),
        )
    ) or 0

    year_start = date.today().replace(month=1, day=1)
    checkouts_year = await db.scalar(
        select(func.count()).select_from(Checkout).where(
            Checkout.checked_out_at >= datetime.combine(year_start, datetime.min.time()),
        )
    ) or 0

    active_checkouts = await db.scalar(
        select(func.count()).select_from(Checkout).where(
            Checkout.status == CheckoutStatus.CHECKED_OUT,
        )
    ) or 0

    return {
        "total_items_in_collection": total_items,
        "total_cardholders": total_cardholders,
        "checkouts_today": checkouts_today,
        "checkouts_this_month": checkouts_month,
        "checkouts_this_year": checkouts_year,
        "active_checkouts": active_checkouts,
    }


@router.get("/monthly-trends")
async def get_public_monthly_trends(
    months: int = Query(12, ge=1, le=24, description="Number of months"),
    db: AsyncSession = Depends(get_db),
):
    """Monthly checkout trends for public display. No auth required."""
    trends = []
    today = date.today()

    for i in range(months - 1, -1, -1):
        # Walk backwards month by month
        target = today.replace(day=1) - timedelta(days=i * 30)
        month_start = target.replace(day=1)
        if month_start.month == 12:
            next_month = month_start.replace(year=month_start.year + 1, month=1)
        else:
            next_month = month_start.replace(month=month_start.month + 1)

        count = await db.scalar(
            select(func.count()).select_from(Checkout).where(
                Checkout.checked_out_at >= datetime.combine(month_start, datetime.min.time()),
                Checkout.checked_out_at < datetime.combine(next_month, datetime.min.time()),
            )
        ) or 0

        trends.append({
            "month": month_start.strftime("%Y-%m"),
            "checkouts": count,
        })

    return {"trends": trends}


@router.get("/popular-items")
async def get_public_popular_items(
    limit: int = Query(10, ge=1, le=25),
    days: int = Query(30, ge=1, le=365),
    db: AsyncSession = Depends(get_db),
):
    """Most popular items by checkout count. No auth required.

    Returns title and author only - no patron data.
    """
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)

    stmt = (
        select(
            CatalogItem.id,
            CatalogItem.title,
            CatalogItem.author,
            func.count(Checkout.id).label("checkout_count"),
        )
        .join(Checkout, Checkout.catalog_item_id == CatalogItem.id)
        .where(Checkout.checked_out_at >= cutoff)
        .group_by(CatalogItem.id, CatalogItem.title, CatalogItem.author)
        .order_by(func.count(Checkout.id).desc())
        .limit(limit)
    )

    result = await db.execute(stmt)
    rows = result.all()

    return {
        "items": [
            {
                "id": row.id,
                "title": row.title,
                "author": row.author,
                "checkout_count": row.checkout_count,
            }
            for row in rows
        ],
        "period_days": days,
    }
