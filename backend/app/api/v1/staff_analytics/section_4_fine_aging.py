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



@router.get("/fines/aging")
async def get_fine_aging(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get outstanding fines grouped by age bracket."""
    check_staff_access(current_user)

    now = datetime.now(timezone.utc)

    # Get all unpaid/partial fines with their creation date
    fines_result = await db.execute(
        select(Fine.created_at, Fine.amount, Fine.amount_paid).where(
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial]),
        )
    )
    fines = fines_result.all()

    brackets = {
        "0-30 days": 0.0,
        "31-60 days": 0.0,
        "61-90 days": 0.0,
        "91-180 days": 0.0,
        "180+ days": 0.0,
    }

    total_outstanding = 0.0
    for created_at, amount, amount_paid in fines:
        balance = float(amount) - float(amount_paid or 0)
        if balance <= 0:
            continue
        total_outstanding += balance

        if created_at is None:
            brackets["180+ days"] += balance
            continue

        days_old = (now - created_at).days
        if days_old <= 30:
            brackets["0-30 days"] += balance
        elif days_old <= 60:
            brackets["31-60 days"] += balance
        elif days_old <= 90:
            brackets["61-90 days"] += balance
        elif days_old <= 180:
            brackets["91-180 days"] += balance
        else:
            brackets["180+ days"] += balance

    bracket_list = [
        {"bracket": k, "amount": round(v, 2), "count": 0}
        for k, v in brackets.items()
    ]

    # Get counts per bracket
    for created_at, amount, amount_paid in fines:
        balance = float(amount) - float(amount_paid or 0)
        if balance <= 0:
            continue
        if created_at is None:
            bracket_list[4]["count"] += 1
            continue
        days_old = (now - created_at).days
        if days_old <= 30:
            bracket_list[0]["count"] += 1
        elif days_old <= 60:
            bracket_list[1]["count"] += 1
        elif days_old <= 90:
            bracket_list[2]["count"] += 1
        elif days_old <= 180:
            bracket_list[3]["count"] += 1
        else:
            bracket_list[4]["count"] += 1

    return {
        "brackets": bracket_list,
        "totalOutstanding": round(total_outstanding, 2),
    }


