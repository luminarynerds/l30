"""Staff patron operations module."""
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from difflib import SequenceMatcher
from enum import Enum
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.catalog import CatalogItem
from ....models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ....models.fine import Fine, FineStatus
from ....models.gamification import UserStats, UserAchievement, Achievement
from ....models.patron_communication import PatronNote
from ....models.user import User, UserRole
from ....schemas.circulation import CheckoutResponse, HoldResponse
from ....schemas.fine import FineResponse
from ....schemas.user import UserResponse, UserUpdate
from ...dependencies import require_staff

from .patron_operations_common import (
    _normalized_contact_search, _build_patron_search_filter,
    PatronContextCardResponse, PatronContextCheckoutItem,
    PatronContextFineItem, PatronContextHoldItem,
    PatronContextCardSummary, StolenCardReportRequest,
    StolenCardReportResponse, FraudDetectionAlert,
    FraudAlertListResponse,
)

router = APIRouter()

# =============================================================================


@router.get("/statistics", response_model=PatronStatisticsResponse)
async def get_patron_statistics(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get aggregated patron statistics for the dashboard.

    Returns:
    - Total patron counts (active vs blocked)
    - New patrons this week/month
    - Total outstanding fines
    - Total overdue items count
    - At-risk patron counts and lists
    """
    now = datetime.now(timezone.utc)
    week_ago = now - timedelta(days=7)
    month_ago = now - timedelta(days=30)
    ninety_days_ago = now - timedelta(days=90)

    # Total patrons count
    total_result = await db.execute(
        select(func.count(User.id)).where(User.role == UserRole.PATRON)
    )
    total_patrons = total_result.scalar() or 0

    # Active patrons count
    active_result = await db.execute(
        select(func.count(User.id)).where(
            User.role == UserRole.PATRON,
            User.is_active == True
        )
    )
    active_patrons = active_result.scalar() or 0

    # Blocked patrons count
    blocked_patrons = total_patrons - active_patrons

    # New patrons this week
    new_week_result = await db.execute(
        select(func.count(User.id)).where(
            User.role == UserRole.PATRON,
            User.created_at >= week_ago
        )
    )
    new_this_week = new_week_result.scalar() or 0

    # New patrons this month
    new_month_result = await db.execute(
        select(func.count(User.id)).where(
            User.role == UserRole.PATRON,
            User.created_at >= month_ago
        )
    )
    new_this_month = new_month_result.scalar() or 0

    # Total outstanding fines
    fines_result = await db.execute(
        select(func.coalesce(func.sum(Fine.amount - Fine.amount_paid), Decimal("0.00"))).where(
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
        )
    )
    total_fines_outstanding = fines_result.scalar() or Decimal("0.00")

    # Total overdue items count
    overdue_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.status == CheckoutStatus.overdue,
            Checkout.returned_at.is_(None)
        )
    )
    total_overdue_items = overdue_result.scalar() or 0

    # At-risk: Patrons with 3+ overdue items
    overdue_subquery = (
        select(
            Checkout.user_id,
            func.count(Checkout.id).label("overdue_count")
        )
        .where(
            Checkout.status == CheckoutStatus.overdue,
            Checkout.returned_at.is_(None)
        )
        .group_by(Checkout.user_id)
        .having(func.count(Checkout.id) >= 3)
        .subquery()
    )

    many_overdue_result = await db.execute(
        select(User, overdue_subquery.c.overdue_count)
        .join(overdue_subquery, User.id == overdue_subquery.c.user_id)
        .where(User.role == UserRole.PATRON)
        .order_by(overdue_subquery.c.overdue_count.desc())
        .limit(10)
    )
    patrons_with_many_overdue_rows = many_overdue_result.all()

    many_overdue_count_result = await db.execute(
        select(func.count()).select_from(overdue_subquery)
    )
    patrons_with_many_overdue_count = many_overdue_count_result.scalar() or 0

    # At-risk: Patrons with fines over $25
    high_fines_subquery = (
        select(
            Fine.user_id,
            func.sum(Fine.amount - Fine.amount_paid).label("fines_balance")
        )
        .where(Fine.status.in_([FineStatus.unpaid, FineStatus.partial]))
        .group_by(Fine.user_id)
        .having(func.sum(Fine.amount - Fine.amount_paid) > Decimal("25.00"))
        .subquery()
    )

    high_fines_result = await db.execute(
        select(User, high_fines_subquery.c.fines_balance)
        .join(high_fines_subquery, User.id == high_fines_subquery.c.user_id)
        .where(User.role == UserRole.PATRON)
        .order_by(high_fines_subquery.c.fines_balance.desc())
        .limit(10)
    )
    patrons_with_high_fines_rows = high_fines_result.all()

    high_fines_count_result = await db.execute(
        select(func.count()).select_from(high_fines_subquery)
    )
    patrons_with_high_fines_count = high_fines_count_result.scalar() or 0

    # At-risk: Inactive patrons (no activity in 90+ days)
    last_checkout_subquery = (
        select(
            Checkout.user_id,
            func.max(Checkout.checked_out_at).label("last_checkout")
        )
        .group_by(Checkout.user_id)
        .subquery()
    )

    last_hold_subquery = (
        select(
            Hold.user_id,
            func.max(Hold.created_at).label("last_hold")
        )
        .group_by(Hold.user_id)
        .subquery()
    )

    # Get all patrons with their last activity
    inactive_result = await db.execute(
        select(
            User,
            func.greatest(
                func.coalesce(last_checkout_subquery.c.last_checkout, User.created_at),
                func.coalesce(last_hold_subquery.c.last_hold, User.created_at)
            ).label("last_activity")
        )
        .outerjoin(last_checkout_subquery, User.id == last_checkout_subquery.c.user_id)
        .outerjoin(last_hold_subquery, User.id == last_hold_subquery.c.user_id)
        .where(
            User.role == UserRole.PATRON,
            User.is_active == True,
            func.greatest(
                func.coalesce(last_checkout_subquery.c.last_checkout, User.created_at),
                func.coalesce(last_hold_subquery.c.last_hold, User.created_at)
            ) < ninety_days_ago
        )
        .order_by(
            func.greatest(
                func.coalesce(last_checkout_subquery.c.last_checkout, User.created_at),
                func.coalesce(last_hold_subquery.c.last_hold, User.created_at)
            ).asc()
        )
        .limit(10)
    )
    inactive_patrons_rows = inactive_result.all()

    inactive_count_result = await db.execute(
        select(func.count(User.id))
        .outerjoin(last_checkout_subquery, User.id == last_checkout_subquery.c.user_id)
        .outerjoin(last_hold_subquery, User.id == last_hold_subquery.c.user_id)
        .where(
            User.role == UserRole.PATRON,
            User.is_active == True,
            func.greatest(
                func.coalesce(last_checkout_subquery.c.last_checkout, User.created_at),
                func.coalesce(last_hold_subquery.c.last_hold, User.created_at)
            ) < ninety_days_ago
        )
    )
    inactive_patrons_count = inactive_count_result.scalar() or 0

    # Build response
    return PatronStatisticsResponse(
        total_patrons=total_patrons,
        active_patrons=active_patrons,
        blocked_patrons=blocked_patrons,
        new_this_week=new_this_week,
        new_this_month=new_this_month,
        total_fines_outstanding=total_fines_outstanding,
        total_overdue_items=total_overdue_items,
        at_risk_counts=AtRiskCounts(
            patrons_with_many_overdue=patrons_with_many_overdue_count,
            patrons_with_high_fines=patrons_with_high_fines_count,
            inactive_patrons=inactive_patrons_count,
        ),
        patrons_with_many_overdue=[
            AtRiskPatron(
                id=patron.id,
                first_name=patron.first_name,
                last_name=patron.last_name,
                email=patron.email,
                library_card=patron.library_card,
                overdue_count=overdue_count,
            )
            for patron, overdue_count in patrons_with_many_overdue_rows
        ],
        patrons_with_high_fines=[
            AtRiskPatron(
                id=patron.id,
                first_name=patron.first_name,
                last_name=patron.last_name,
                email=patron.email,
                library_card=patron.library_card,
                fines_balance=fines_balance or Decimal("0.00"),
            )
            for patron, fines_balance in patrons_with_high_fines_rows
        ],
        inactive_patrons=[
            AtRiskPatron(
                id=patron.id,
                first_name=patron.first_name,
                last_name=patron.last_name,
                email=patron.email,
                library_card=patron.library_card,
                last_activity_date=last_activity,
            )
            for patron, last_activity in inactive_patrons_rows
        ],
    )


