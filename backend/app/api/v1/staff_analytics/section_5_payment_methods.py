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



@router.get("/fines/payment-methods")
async def get_payment_methods(
    start_date: str = Query(..., description="Start date (YYYY-MM-DD)"),
    end_date: str = Query(..., description="End date (YYYY-MM-DD)"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get payment method breakdown for the staff analytics dashboard."""
    check_staff_access(current_user)

    start_dt = _to_datetime(_parse_date(start_date))
    end_dt = _to_datetime(_parse_date(end_date) + timedelta(days=1))

    result = await db.execute(
        select(
            FinePaymentHistory.payment_method,
            func.sum(FinePaymentHistory.amount).label("total"),
            func.count(FinePaymentHistory.id).label("count"),
        )
        .where(
            FinePaymentHistory.created_at >= start_dt,
            FinePaymentHistory.created_at < end_dt,
        )
        .group_by(FinePaymentHistory.payment_method)
        .order_by(func.sum(FinePaymentHistory.amount).desc())
    )
    rows = result.all()

    total_amount = sum(_safe_float(row[1]) for row in rows)

    methods = []
    for row in rows:
        method_name = row[0] if isinstance(row[0], str) else (row[0].value if row[0] else "other")
        amount = _safe_float(row[1])
        methods.append({
            "method": method_name.capitalize(),
            "amount": round(amount, 2),
            "count": row[2],
            "percentage": round((amount / total_amount * 100) if total_amount > 0 else 0, 1),
        })

    return {
        "methods": methods,
        "totalAmount": round(total_amount, 2),
    }


