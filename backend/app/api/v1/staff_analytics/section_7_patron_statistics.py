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



@router.get("/patrons/stats")
async def get_patron_stats(
    start_date: str = Query(..., description="Start date (YYYY-MM-DD)"),
    end_date: str = Query(..., description="End date (YYYY-MM-DD)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get patron statistics for the staff analytics dashboard."""
    check_staff_access(current_user)

    start = _parse_date(start_date)
    end = _parse_date(end_date)
    start_dt = _to_datetime(start)
    end_dt = _to_datetime(end + timedelta(days=1))
    period_days = (end - start).days or 1

    prev_start_dt = _to_datetime(start - timedelta(days=period_days))
    prev_end_dt = start_dt

    patron_roles = [UserRole.PATRON, UserRole.CHILD, UserRole.HOMEBOND]

    # Total patrons
    total_result = await db.execute(
        select(func.count(User.id)).where(
            User.role.in_(patron_roles),
            User.is_active.is_(True),
        )
    )
    total_patrons = total_result.scalar() or 0

    # New registrations in period
    new_reg_result = await db.execute(
        select(func.count(User.id)).where(
            User.role.in_(patron_roles),
            User.created_at >= start_dt,
            User.created_at < end_dt,
        )
    )
    new_registrations = new_reg_result.scalar() or 0

    # Previous period registrations
    prev_reg_result = await db.execute(
        select(func.count(User.id)).where(
            User.role.in_(patron_roles),
            User.created_at >= prev_start_dt,
            User.created_at < prev_end_dt,
        )
    )
    prev_registrations = prev_reg_result.scalar() or 0

    if prev_registrations == 0:
        registration_change = 100.0 if new_registrations > 0 else 0.0
    else:
        registration_change = round(
            ((new_registrations - prev_registrations) / prev_registrations) * 100, 1
        )

    # Active patrons (had a checkout in last 30 days)
    thirty_days_ago = _to_datetime(end - timedelta(days=30))
    active_result = await db.execute(
        select(func.count(distinct(Checkout.user_id))).where(
            Checkout.checked_out_at >= thirty_days_ago,
            Checkout.checked_out_at < end_dt,
        )
    )
    active_patrons = active_result.scalar() or 0

    # Blocked patrons
    blocked_result = await db.execute(
        select(func.count(User.id)).where(
            User.role.in_(patron_roles),
            User.patron_status == PatronStatus.BLOCKED,
        )
    )
    blocked_patrons = blocked_result.scalar() or 0

    # Registration trends (daily)
    reg_trends_result = await db.execute(
        select(
            func.date(User.created_at).label("day"),
            func.count(User.id).label("count"),
        )
        .where(
            User.role.in_(patron_roles),
            User.created_at >= start_dt,
            User.created_at < end_dt,
        )
        .group_by(func.date(User.created_at))
        .order_by(func.date(User.created_at))
    )
    reg_map = {row[0]: row[1] for row in reg_trends_result.all()}

    # Build weekly registration trend
    registration_trends = []
    current_date = start
    week_count = 0
    week_start = start

    while current_date <= end:
        week_count += reg_map.get(current_date, 0)

        if (current_date - week_start).days >= 6 or current_date == end:
            registration_trends.append({
                "date": week_start.isoformat(),
                "registrations": week_count,
            })
            week_count = 0
            week_start = current_date + timedelta(days=1)

        current_date += timedelta(days=1)

    # Activity distribution (checkouts per patron in period)
    activity_result = await db.execute(
        select(
            Checkout.user_id,
            func.count(Checkout.id).label("checkout_count"),
        )
        .where(
            Checkout.checked_out_at >= start_dt,
            Checkout.checked_out_at < end_dt,
        )
        .group_by(Checkout.user_id)
    )
    patron_activity = [row[1] for row in activity_result.all()]

    # Bucket into ranges
    ranges = [
        ("1-2 items", 1, 2),
        ("3-5 items", 3, 5),
        ("6-10 items", 6, 10),
        ("11-20 items", 11, 20),
        ("21+ items", 21, 99999),
    ]

    activity_distribution = []
    for label, low, high in ranges:
        count = sum(1 for c in patron_activity if low <= c <= high)
        activity_distribution.append({"range": label, "count": count})

    # Top active patrons
    top_patrons_result = await db.execute(
        select(
            Checkout.user_id,
            User.first_name,
            User.last_name,
            func.count(Checkout.id).label("checkout_count"),
        )
        .join(User, Checkout.user_id == User.id)
        .where(
            Checkout.checked_out_at >= start_dt,
            Checkout.checked_out_at < end_dt,
        )
        .group_by(Checkout.user_id, User.first_name, User.last_name)
        .order_by(func.count(Checkout.id).desc())
        .limit(10)
    )
    top_active_patrons = [
        {
            "patronId": row[0],
            "name": f"{row[1] or ''} {row[2] or ''}".strip() or "Unknown",
            "checkoutCount": row[3],
        }
        for row in top_patrons_result.all()
    ]

    return {
        "totalPatrons": total_patrons,
        "newRegistrations": new_registrations,
        "activePatrons": active_patrons,
        "blockedPatrons": blocked_patrons,
        "registrationChange": registration_change,
        "registrationTrends": registration_trends,
        "activityDistribution": activity_distribution,
        "topActivePatrons": top_active_patrons,
    }


