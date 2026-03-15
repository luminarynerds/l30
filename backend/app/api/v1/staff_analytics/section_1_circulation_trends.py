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



@router.get("/circulation/trends")
async def get_circulation_trends(
    start_date: str = Query(..., description="Start date (YYYY-MM-DD)"),
    end_date: str = Query(..., description="End date (YYYY-MM-DD)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get circulation trend data for the staff analytics dashboard."""
    check_staff_access(current_user)

    start = _parse_date(start_date)
    end = _parse_date(end_date)
    start_dt = _to_datetime(start)
    end_dt = _to_datetime(end + timedelta(days=1))
    period_days = (end - start).days or 1

    # Previous period for comparison
    prev_start_dt = _to_datetime(start - timedelta(days=period_days))
    prev_end_dt = start_dt

    # Current period checkouts
    checkout_count_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.checked_out_at >= start_dt,
            Checkout.checked_out_at < end_dt,
        )
    )
    total_checkouts = checkout_count_result.scalar() or 0

    # Current period returns
    return_count_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.returned_at >= start_dt,
            Checkout.returned_at < end_dt,
            Checkout.returned_at.isnot(None),
        )
    )
    total_returns = return_count_result.scalar() or 0

    # Previous period checkouts for comparison
    prev_checkout_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.checked_out_at >= prev_start_dt,
            Checkout.checked_out_at < prev_end_dt,
        )
    )
    prev_checkouts = prev_checkout_result.scalar() or 0

    # Previous period returns for comparison
    prev_return_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.returned_at >= prev_start_dt,
            Checkout.returned_at < prev_end_dt,
            Checkout.returned_at.isnot(None),
        )
    )
    prev_returns = prev_return_result.scalar() or 0

    # Current overdue count
    overdue_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.status == CheckoutStatus.overdue,
        )
    )
    overdue_count = overdue_result.scalar() or 0

    # Previous period overdue (approximate: overdue at the start of current period)
    prev_overdue_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.due_date < start_dt,
            Checkout.returned_at.is_(None),
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )
    prev_overdue = prev_overdue_result.scalar() or 0

    # Calculate change percentages
    def pct_change(current: int, previous: int) -> float:
        if previous == 0:
            return 100.0 if current > 0 else 0.0
        return round(((current - previous) / previous) * 100, 1)

    checkout_change = pct_change(total_checkouts, prev_checkouts)
    return_change = pct_change(total_returns, prev_returns)
    overdue_change = pct_change(overdue_count, prev_overdue)

    # Daily trend data
    checkout_by_day = await db.execute(
        select(
            func.date(Checkout.checked_out_at).label("day"),
            func.count(Checkout.id).label("count"),
        )
        .where(Checkout.checked_out_at >= start_dt, Checkout.checked_out_at < end_dt)
        .group_by(func.date(Checkout.checked_out_at))
    )
    checkout_map = {row[0]: row[1] for row in checkout_by_day.all()}

    return_by_day = await db.execute(
        select(
            func.date(Checkout.returned_at).label("day"),
            func.count(Checkout.id).label("count"),
        )
        .where(
            Checkout.returned_at >= start_dt,
            Checkout.returned_at < end_dt,
            Checkout.returned_at.isnot(None),
        )
        .group_by(func.date(Checkout.returned_at))
    )
    return_map = {row[0]: row[1] for row in return_by_day.all()}

    trends = []
    current_date = start
    while current_date <= end:
        trends.append({
            "date": current_date.isoformat(),
            "checkouts": checkout_map.get(current_date, 0),
            "returns": return_map.get(current_date, 0),
        })
        current_date += timedelta(days=1)

    # Day of week aggregation
    day_names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    dow_checkouts = {i: 0 for i in range(7)}
    dow_returns = {i: 0 for i in range(7)}
    dow_counts = {i: 0 for i in range(7)}

    for t in trends:
        d = _parse_date(t["date"])
        dow = d.weekday()
        dow_checkouts[dow] += t["checkouts"]
        dow_returns[dow] += t["returns"]
        dow_counts[dow] += 1

    by_day_of_week = []
    for i in range(7):
        count = dow_counts[i] or 1
        by_day_of_week.append({
            "day": day_names[i],
            "checkouts": round(dow_checkouts[i] / count),
            "returns": round(dow_returns[i] / count),
        })

    daily_average = total_checkouts / period_days if period_days > 0 else 0

    return {
        "totalCheckouts": total_checkouts,
        "totalReturns": total_returns,
        "dailyAverage": round(daily_average, 1),
        "overdueCount": overdue_count,
        "checkoutChange": checkout_change,
        "returnChange": return_change,
        "overdueChange": overdue_change,
        "trends": trends,
        "byDayOfWeek": by_day_of_week,
    }


