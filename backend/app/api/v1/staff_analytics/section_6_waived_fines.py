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



@router.get("/fines/waived")
async def get_waived_fines(
    start_date: str = Query(..., description="Start date (YYYY-MM-DD)"),
    end_date: str = Query(..., description="End date (YYYY-MM-DD)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get waived fines summary for the staff analytics dashboard."""
    check_staff_access(current_user)

    start_dt = _to_datetime(_parse_date(start_date))
    end_dt = _to_datetime(_parse_date(end_date) + timedelta(days=1))

    # Totals
    waived_result = await db.execute(
        select(
            func.sum(Fine.amount).label("total"),
            func.count(Fine.id).label("count"),
        ).where(
            Fine.status == FineStatus.waived,
            Fine.waived_at >= start_dt,
            Fine.waived_at < end_dt,
        )
    )
    row = waived_result.one()
    total_waived = _safe_float(row[0])
    waived_count = row[1] or 0
    avg_amount = (total_waived / waived_count) if waived_count > 0 else 0.0

    # Top waiver reasons (from fine_type + notes)
    reasons_result = await db.execute(
        select(
            Fine.fine_type,
            func.count(Fine.id).label("count"),
            func.sum(Fine.amount).label("amount"),
        )
        .where(
            Fine.status == FineStatus.waived,
            Fine.waived_at >= start_dt,
            Fine.waived_at < end_dt,
        )
        .group_by(Fine.fine_type)
        .order_by(func.count(Fine.id).desc())
    )

    reason_labels = {
        "overdue": "Overdue fine waiver",
        "lost_item": "Lost item charge waiver",
        "damaged_item": "Damaged item charge waiver",
        "other": "Other fee waiver",
    }

    top_reasons = []
    for row in reasons_result.all():
        fine_type = row[0] if isinstance(row[0], str) else (row[0].value if row[0] else "other")
        top_reasons.append({
            "reason": reason_labels.get(fine_type, fine_type),
            "count": row[1],
            "amount": round(_safe_float(row[2]), 2),
        })

    return {
        "totalWaived": round(total_waived, 2),
        "count": waived_count,
        "averageAmount": round(avg_amount, 2),
        "topReasons": top_reasons,
    }


