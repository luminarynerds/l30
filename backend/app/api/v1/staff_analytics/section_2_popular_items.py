"""
Staff Analytics API Endpoints

Provides endpoints for the Staff Analytics Dashboard page (/staff/analytics).
Includes circulation trends, popular items, fine analytics, patron statistics,
and collection usage analytics.

All endpoints require STAFF+ role authentication.
"""

import logging
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import and_, case, distinct, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.catalog import CatalogItem
from ....models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ....models.fine import Fine, FinePaymentHistory, FineStatus, PaymentMethod
from ....models.user import PatronStatus, User, UserRole
from ..auth import get_current_user
from ..dependencies import check_staff_access

logger = logging.getLogger(__name__)


router = APIRouter()

from .common import *



@router.get("/popular-items")
async def get_popular_items(
    start_date: str = Query(..., description="Start date (YYYY-MM-DD)"),
    end_date: str = Query(..., description="End date (YYYY-MM-DD)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get popular items data for the staff analytics dashboard."""
    check_staff_access(current_user)

    start_dt = _to_datetime(_parse_date(start_date))
    end_dt = _to_datetime(_parse_date(end_date) + timedelta(days=1))
    period_days = (_parse_date(end_date) - _parse_date(start_date)).days or 1

    # Previous period for growth calculation
    prev_start_dt = _to_datetime(_parse_date(start_date) - timedelta(days=period_days))
    prev_end_dt = start_dt

    # Top checkouts
    top_checkouts_result = await db.execute(
        select(
            CatalogItem.id,
            CatalogItem.title,
            CatalogItem.author,
            CatalogItem.item_type,
            func.count(Checkout.id).label("checkout_count"),
        )
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(Checkout.checked_out_at >= start_dt, Checkout.checked_out_at < end_dt)
        .group_by(CatalogItem.id, CatalogItem.title, CatalogItem.author, CatalogItem.item_type)
        .order_by(func.count(Checkout.id).desc())
        .limit(10)
    )
    top_checkouts = [
        {
            "itemId": row[0],
            "title": row[1] or "Unknown",
            "author": row[2] or "Unknown",
            "count": row[4],
            "category": (row[3] or "other"),
        }
        for row in top_checkouts_result.all()
    ]

    # Top holds
    top_holds_result = await db.execute(
        select(
            CatalogItem.id,
            CatalogItem.title,
            CatalogItem.author,
            CatalogItem.item_type,
            func.count(Hold.id).label("hold_count"),
        )
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(Hold.created_at >= start_dt, Hold.created_at < end_dt)
        .group_by(CatalogItem.id, CatalogItem.title, CatalogItem.author, CatalogItem.item_type)
        .order_by(func.count(Hold.id).desc())
        .limit(10)
    )
    top_holds = [
        {
            "itemId": row[0],
            "title": row[1] or "Unknown",
            "author": row[2] or "Unknown",
            "count": row[4],
            "category": (row[3] or "other"),
        }
        for row in top_holds_result.all()
    ]

    # Trending items (biggest growth vs previous period)
    current_counts_result = await db.execute(
        select(
            CatalogItem.id,
            CatalogItem.title,
            CatalogItem.author,
            CatalogItem.item_type,
            func.count(Checkout.id).label("current_count"),
        )
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(Checkout.checked_out_at >= start_dt, Checkout.checked_out_at < end_dt)
        .group_by(CatalogItem.id, CatalogItem.title, CatalogItem.author, CatalogItem.item_type)
        .having(func.count(Checkout.id) >= 2)
        .order_by(func.count(Checkout.id).desc())
        .limit(50)
    )
    current_items = current_counts_result.all()

    trending = []
    if current_items:
        item_ids = [row[0] for row in current_items]
        prev_counts_result = await db.execute(
            select(
                Checkout.item_id,
                func.count(Checkout.id).label("prev_count"),
            )
            .where(
                Checkout.item_id.in_(item_ids),
                Checkout.checked_out_at >= prev_start_dt,
                Checkout.checked_out_at < prev_end_dt,
            )
            .group_by(Checkout.item_id)
        )
        prev_map = {row[0]: row[1] for row in prev_counts_result.all()}

        for row in current_items:
            item_id, title, author, item_type, current_count = row
            prev_count = prev_map.get(item_id, 0)
            if prev_count == 0:
                growth = 100.0
            else:
                growth = ((current_count - prev_count) / prev_count) * 100
            if growth > 0:
                trending.append({
                    "itemId": item_id,
                    "title": title or "Unknown",
                    "author": author or "Unknown",
                    "count": current_count,
                    "category": (item_type or "other"),
                    "growthPercent": round(growth, 1),
                })

        trending.sort(key=lambda x: x["growthPercent"], reverse=True)
        trending = trending[:10]

    # By category
    category_result = await db.execute(
        select(
            CatalogItem.item_type,
            func.count(Checkout.id).label("count"),
        )
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(Checkout.checked_out_at >= start_dt, Checkout.checked_out_at < end_dt)
        .group_by(CatalogItem.item_type)
        .order_by(func.count(Checkout.id).desc())
    )
    by_category = [
        {"category": (row[0] or "other"), "count": row[1]}
        for row in category_result.all()
    ]

    return {
        "topCheckouts": top_checkouts,
        "topHolds": top_holds,
        "trending": trending,
        "byCategory": by_category,
    }


