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



@router.get("/fines/summary")
async def get_fines_summary(
    start_date: str = Query(..., description="Start date (YYYY-MM-DD)"),
    end_date: str = Query(..., description="End date (YYYY-MM-DD)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get fines summary for the staff analytics dashboard."""
    check_staff_access(current_user)

    start = _parse_date(start_date)
    end = _parse_date(end_date)
    start_dt = _to_datetime(start)
    end_dt = _to_datetime(end + timedelta(days=1))
    period_days = (end - start).days or 1

    prev_start_dt = _to_datetime(start - timedelta(days=period_days))
    prev_end_dt = start_dt

    # Outstanding fines total
    outstanding_result = await db.execute(
        select(func.sum(Fine.amount - Fine.amount_paid)).where(
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial]),
        )
    )
    total_outstanding = _safe_float(outstanding_result.scalar())

    # Collected in period (payments made)
    collected_result = await db.execute(
        select(func.sum(FinePaymentHistory.amount)).where(
            FinePaymentHistory.created_at >= start_dt,
            FinePaymentHistory.created_at < end_dt,
        )
    )
    total_collected = _safe_float(collected_result.scalar())

    # Previous period collected for comparison
    prev_collected_result = await db.execute(
        select(func.sum(FinePaymentHistory.amount)).where(
            FinePaymentHistory.created_at >= prev_start_dt,
            FinePaymentHistory.created_at < prev_end_dt,
        )
    )
    prev_collected = _safe_float(prev_collected_result.scalar())

    # Waived in period
    waived_result = await db.execute(
        select(func.sum(Fine.amount)).where(
            Fine.status == FineStatus.waived,
            Fine.waived_at >= start_dt,
            Fine.waived_at < end_dt,
        )
    )
    total_waived = _safe_float(waived_result.scalar())

    # Patrons with outstanding fines
    patrons_with_fines_result = await db.execute(
        select(func.count(distinct(Fine.user_id))).where(
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial]),
        )
    )
    patrons_with_fines = patrons_with_fines_result.scalar() or 0

    # Collection change percentage
    if prev_collected == 0:
        collection_change = 100.0 if total_collected > 0 else 0.0
    else:
        collection_change = round(((total_collected - prev_collected) / prev_collected) * 100, 1)

    # Trend data: group payments and new fines by week
    # Collected by week
    collected_by_week = await db.execute(
        select(
            func.date(FinePaymentHistory.created_at).label("day"),
            func.sum(FinePaymentHistory.amount).label("amount"),
        )
        .where(
            FinePaymentHistory.created_at >= start_dt,
            FinePaymentHistory.created_at < end_dt,
        )
        .group_by(func.date(FinePaymentHistory.created_at))
    )
    collected_map = {row[0]: _safe_float(row[1]) for row in collected_by_week.all()}

    # Assessed (new fines) by day
    assessed_by_day = await db.execute(
        select(
            func.date(Fine.created_at).label("day"),
            func.sum(Fine.amount).label("amount"),
        )
        .where(
            Fine.created_at >= start_dt,
            Fine.created_at < end_dt,
        )
        .group_by(func.date(Fine.created_at))
    )
    assessed_map = {row[0]: _safe_float(row[1]) for row in assessed_by_day.all()}

    # Build weekly trend points
    trends = []
    current_date = start
    week_collected = 0.0
    week_assessed = 0.0
    week_start = start

    while current_date <= end:
        week_collected += collected_map.get(current_date, 0.0)
        week_assessed += assessed_map.get(current_date, 0.0)

        # Every 7 days or at the end, emit a data point
        if (current_date - week_start).days >= 6 or current_date == end:
            trends.append({
                "date": week_start.isoformat(),
                "collected": round(week_collected, 2),
                "assessed": round(week_assessed, 2),
            })
            week_collected = 0.0
            week_assessed = 0.0
            week_start = current_date + timedelta(days=1)

        current_date += timedelta(days=1)

    return {
        "totalOutstanding": round(total_outstanding, 2),
        "totalCollected": round(total_collected, 2),
        "totalWaived": round(total_waived, 2),
        "patronsWithFines": patrons_with_fines,
        "collectionChange": collection_change,
        "trends": trends,
    }


