"""Check clearance (bounced/cleared) endpoints."""

import logging
import math
import uuid
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, select, extract as sql_extract, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.exceptions import InternalServerError
from ....core.error_codes import ErrorCode
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.audit_log import AuditLog, AuditAction
from ....models.circulation import Checkout
from ....models.fine import (
    CheckClearanceStatus, Fine, FinePaymentHistory, FineStatus, FineType,
    PaymentMethod, PaymentPlan, PaymentPlanFrequency, PaymentPlanStatus,
)
from ....models.user import User
from ..auth import get_current_user
from ..dependencies import require_staff

from .common import create_fine_audit_log

logger = logging.getLogger(__name__)

router = APIRouter()

@router.post("/payments/{payment_id}/check-bounced", status_code=status.HTTP_200_OK)
@limiter.limit("30/minute")
async def mark_check_bounced(
    request: Request,
    payment_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Mark a check payment as bounced. Reverses the payment and re-suspends the patron."""
    from ...services.suspension_service import handle_bounced_check

    try:
        payment = await handle_bounced_check(payment_id, db, staff_user.id)

        # Audit log
        audit_log = AuditLog(
            admin_id=staff_user.id,
            target_user_id=payment.user_id,
            action=AuditAction.CHECK_BOUNCED,
            details={
                "payment_id": payment_id,
                "fine_id": payment.fine_id,
                "amount": str(payment.amount),
                "receipt_number": payment.receipt_number,
            },
            ip_address=request.client.host if request.client else None,
            user_agent=request.headers.get("user-agent"),
        )
        db.add(audit_log)
        await db.commit()

        return {
            "message": "Check marked as bounced. Payment reversed and patron re-suspended.",
            "payment_id": payment_id,
            "amount_reversed": str(payment.amount),
        }
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/payments/{payment_id}/check-cleared", status_code=status.HTTP_200_OK)
@limiter.limit("30/minute")
async def mark_check_cleared(
    request: Request,
    payment_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Mark a check payment as cleared. May auto-lift patron suspension if balance is resolved."""
    from ...services.suspension_service import handle_check_cleared

    try:
        payment = await handle_check_cleared(payment_id, db, staff_user.id)

        # Audit log
        audit_log = AuditLog(
            admin_id=staff_user.id,
            target_user_id=payment.user_id,
            action=AuditAction.CHECK_CLEARED,
            details={
                "payment_id": payment_id,
                "fine_id": payment.fine_id,
                "amount": str(payment.amount),
                "receipt_number": payment.receipt_number,
            },
            ip_address=request.client.host if request.client else None,
            user_agent=request.headers.get("user-agent"),
        )
        db.add(audit_log)
        await db.commit()

        return {
            "message": "Check marked as cleared.",
            "payment_id": payment_id,
        }
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/payments/pending-checks", status_code=status.HTTP_200_OK)
async def list_pending_checks(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List all check payments awaiting clearance."""
    result = await db.execute(
        select(FinePaymentHistory, User)
        .outerjoin(User, FinePaymentHistory.user_id == User.id)
        .where(
            FinePaymentHistory.payment_method == PaymentMethod.check,
            FinePaymentHistory.check_clearance_status == CheckClearanceStatus.pending,
        )
        .order_by(FinePaymentHistory.created_at.asc())
    )
    rows = result.all()

    return {
        "pending_checks": [
            {
                "payment_id": payment.id,
                "fine_id": payment.fine_id,
                "patron_id": payment.user_id,
                "patron_name": f"{user.first_name} {user.last_name}" if user else None,
                "amount": str(payment.amount),
                "receipt_number": payment.receipt_number,
                "created_at": payment.created_at.isoformat() if payment.created_at else None,
            }
            for payment, user in rows
        ],
        "total": len(rows),
    }

