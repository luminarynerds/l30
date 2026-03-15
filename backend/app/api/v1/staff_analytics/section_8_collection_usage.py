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



@router.get("/collection/usage")
async def get_collection_usage(
    start_date: str = Query(..., description="Start date (YYYY-MM-DD)"),
    end_date: str = Query(..., description="End date (YYYY-MM-DD)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get collection usage data for the staff analytics dashboard."""
    check_staff_access(current_user)

    start_dt = _to_datetime(_parse_date(start_date))
    end_dt = _to_datetime(_parse_date(end_date) + timedelta(days=1))

    # Total titles and copies
    totals_result = await db.execute(
        select(
            func.count(CatalogItem.id).label("total_titles"),
        )
    )
    total_titles = totals_result.scalar() or 0

    # Total copies (count of items, since each CatalogItem row is effectively a title)
    # Use total_checkouts to estimate copies, or just use title count
    total_copies = total_titles  # Simplified; in reality would count ItemCopy

    # Total checkouts in period
    checkout_count_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.checked_out_at >= start_dt,
            Checkout.checked_out_at < end_dt,
        )
    )
    total_checkouts = checkout_count_result.scalar() or 0

    # Turnover rate
    turnover_rate = (total_checkouts / total_copies) if total_copies > 0 else 0.0

    # Items never circulated (no checkout records in database)
    items_with_checkouts = (
        select(distinct(Checkout.item_id).label("item_id"))
        .where(Checkout.item_id.isnot(None))
        .scalar_subquery()
    )
    never_circ_result = await db.execute(
        select(func.count(CatalogItem.id)).where(
            ~CatalogItem.id.in_(items_with_checkouts)
        )
    )
    never_circulated = never_circ_result.scalar() or 0

    # By category
    category_result = await db.execute(
        select(
            CatalogItem.item_type,
            func.count(CatalogItem.id).label("titles"),
            func.sum(
                case(
                    (
                        and_(
                            Checkout.checked_out_at >= start_dt,
                            Checkout.checked_out_at < end_dt,
                        ),
                        1,
                    ),
                    else_=0,
                )
            ).label("checkouts"),
        )
        .outerjoin(Checkout, Checkout.item_id == CatalogItem.id)
        .group_by(CatalogItem.item_type)
        .order_by(func.count(CatalogItem.id).desc())
    )
    categories = category_result.all()

    by_category = []
    for row in categories:
        cat_type = row[0] if isinstance(row[0], str) else (row[0] if row[0] else "other")
        titles = row[1] or 0
        checkouts = row[2] or 0
        copies = titles  # Simplified
        cat_turnover = (checkouts / copies) if copies > 0 else 0.0
        pct = (titles / total_titles * 100) if total_titles > 0 else 0.0

        by_category.append({
            "category": cat_type,
            "titles": titles,
            "copies": copies,
            "checkouts": checkouts,
            "turnoverRate": round(cat_turnover, 2),
            "percentOfCollection": round(pct, 1),
        })

    return {
        "totalTitles": total_titles,
        "totalCopies": total_copies,
        "turnoverRate": round(turnover_rate, 2),
        "neverCirculated": never_circulated,
        "byCategory": by_category,
    }
