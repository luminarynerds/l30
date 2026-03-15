"""Staff fines shared helpers, constants, and audit utilities."""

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


logger = logging.getLogger(__name__)

def _track_payment(payment_type: str, amount: Decimal, staff_id: int) -> None:
    """Track payment/waiver events for reconciliation (#26). Never raises."""
    try:
        from ...core.metrics import increment
        increment("payment_total", {"type": payment_type, "status": "success"})
        increment("payment_amount_cents_total", {"type": payment_type}, int(amount * 100))
    except Exception as e:
        logger.warning(
            "Failed to emit payment metrics for %s (amount: %s): %s",
            payment_type,
            amount,
            e,
            exc_info=False
        )
        # Don't raise - payment still recorded in DB, but metrics emission failed
    logger.info(
        f"Payment recorded: {payment_type}",
        extra={"payment_type": payment_type, "amount": str(amount), "staff_id": staff_id},
    )


def generate_receipt_number() -> str:
    """Generate a unique receipt number."""
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d%H%M%S")
    unique_id = uuid.uuid4().hex[:6].upper()
    return f"RCP-{timestamp}-{unique_id}"


def calculate_next_payment_date(frequency: PaymentPlanFrequency, from_date: datetime = None) -> datetime:
    """Calculate the next payment date based on frequency."""
    base_date = from_date or datetime.now(timezone.utc)
    if frequency == PaymentPlanFrequency.weekly:
        return base_date + timedelta(weeks=1)
    elif frequency == PaymentPlanFrequency.biweekly:
        return base_date + timedelta(weeks=2)
    else:  # monthly
        # Add approximately one month
        return base_date + timedelta(days=30)


async def create_fine_audit_log(
    db: AsyncSession,
    action: AuditAction,
    staff_user: User,
    patron_user: User,
    fine: Fine,
    details: Optional[dict] = None,
    request: Optional[Request] = None,
) -> AuditLog:
    """Create an audit log entry for fine operations.

    Logs staff actions on fines to maintain accountability and compliance.
    Captures who performed the action, on which patron, the details of the change,
    and network context.

    Args:
        db: Database session for persisting audit log
        action: The AuditAction enum indicating what operation was performed
        staff_user: The staff member who performed the action
        patron_user: The patron whose fine was affected
        fine: The fine object involved in the action
        details: Additional context-specific details (payment method, amount, reason, etc.)
        request: Optional HTTP request for IP address and user agent extraction

    Returns:
        The created AuditLog object

    Raises:
        HTTPException: If audit log creation fails (logged but doesn't block operation)
    """
    try:
        # Extract IP and user agent from request if available
        ip_address = None
        user_agent = None
        if request:
            ip_address = request.client.host if request.client else None
            user_agent = request.headers.get("user-agent", None)

        audit_log = AuditLog(
            admin_id=staff_user.id,
            target_user_id=patron_user.id,
            action=action,
            details=details or {},
            ip_address=ip_address,
            user_agent=user_agent,
        )
        db.add(audit_log)
        await db.flush()  # Ensure log is persisted even if main transaction rolls back
        logger.info(
            f"Audit log created for fine {fine.id}: action={action.value}, "
            f"staff={staff_user.id}, patron={patron_user.id}"
        )
        return audit_log
    except Exception as e:
        # Log the error but don't fail the main operation
        logger.error(
            f"Failed to create audit log for fine {fine.id}: {str(e)}",
            exc_info=True
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to record audit trail for this operation",
        )


