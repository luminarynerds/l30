"""Fine listing, creation, waiving, and full payment endpoints."""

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

from ....schemas.fine import (
    FineCreate, FineListResponse, FinePayment, FineResponse, FineWaive,
)
from .common import _track_payment, generate_receipt_number, create_fine_audit_log

logger = logging.getLogger(__name__)

router = APIRouter()

@router.get("/fines", response_model=FineListResponse)
async def list_fines(
    patron_id: Optional[int] = Query(None, description="Filter by patron ID"),
    status: Optional[FineStatus] = Query(None, description="Filter by fine status"),
    unpaid_only: bool = Query(False, description="Show only unpaid fines"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List all fines with filters."""
    query = select(Fine, User).join(User, Fine.user_id == User.id)
    count_query = select(func.count(Fine.id))
    total_unpaid_query = select(func.sum(Fine.amount - Fine.amount_paid)).where(
        Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
    )

    if patron_id:
        query = query.where(Fine.user_id == patron_id)
        count_query = count_query.where(Fine.user_id == patron_id)
        total_unpaid_query = total_unpaid_query.where(Fine.user_id == patron_id)

    if status:
        query = query.where(Fine.status == status)
        count_query = count_query.where(Fine.status == status)
    elif unpaid_only:
        query = query.where(Fine.status.in_([FineStatus.unpaid, FineStatus.partial]))
        count_query = count_query.where(
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
        )

    total_result = await db.execute(count_query)
    total_count = total_result.scalar() or 0

    unpaid_result = await db.execute(total_unpaid_query)
    total_unpaid = unpaid_result.scalar() or Decimal("0.00")

    result = await db.execute(
        query.order_by(Fine.created_at.desc()).offset(offset).limit(limit)
    )
    rows = result.all()

    fines = [
        FineResponse(
            id=fine.id,
            user_id=fine.user_id,
            checkout_id=fine.checkout_id,
            fine_type=fine.fine_type,
            status=fine.status,
            amount=fine.amount,
            amount_paid=fine.amount_paid,
            balance=fine.amount - fine.amount_paid,
            description=fine.description,
            notes=fine.notes,
            created_at=fine.created_at,
            paid_at=fine.paid_at,
            waived_at=fine.waived_at,
            waived_by_id=fine.waived_by_id,
            patron_name=f"{user.first_name} {user.last_name}",
            patron_email=user.email,
            patron_library_card=user.library_card,
        )
        for fine, user in rows
    ]

    return FineListResponse(
        fines=fines, total_count=total_count, total_unpaid=total_unpaid
    )


@router.post("/fines", response_model=FineResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
async def create_fine(
    request: Request,
    fine_data: FineCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a new fine for a patron.

    SECURITY: Rate limited to 30 requests/minute to prevent abuse.
    """
    patron = await get_or_404(db, User, fine_data.user_id, "Patron not found")

    if fine_data.checkout_id:
        checkout_result = await db.execute(
            select(Checkout).where(Checkout.id == fine_data.checkout_id)
        )
        if not checkout_result.scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Checkout not found")

    fine = Fine(
        user_id=fine_data.user_id,
        checkout_id=fine_data.checkout_id,
        fine_type=fine_data.fine_type,
        amount=fine_data.amount,
        description=fine_data.description,
        notes=fine_data.notes,
        status=FineStatus.unpaid,
    )
    db.add(fine)
    try:
        await db.commit()
        await db.refresh(fine)
    except Exception:
        await db.rollback()
        logger.exception("Failed to create fine")
        raise InternalServerError(code=ErrorCode.DATABASE_ERROR)

    # Send fine assessment notification
    try:
        from app.services.notifications.email_sender import EmailSenderService
        from app.services.notifications.types import NotificationType as NType
        email_service = EmailSenderService()
        await email_service.send_templated(
            notification_type=NType.FINE_ASSESSMENT_NOTICE,
            recipient_email=patron.email,
            context_data={
                "patron_name": patron.first_name,
                "fine_type": fine.fine_type.value if hasattr(fine.fine_type, 'value') else str(fine.fine_type),
                "fine_amount": float(fine.amount),
                "item_title": fine.description or "Library item",
                "fine_reason": fine.notes or fine.description or "See your account for details",
            },
            user_id=patron.id,
            db=db,
        )
    except Exception as e:
        logger.warning(f"Failed to send fine assessment notification: {e}")

    return FineResponse(
        id=fine.id,
        user_id=fine.user_id,
        checkout_id=fine.checkout_id,
        fine_type=fine.fine_type,
        status=fine.status,
        amount=fine.amount,
        amount_paid=fine.amount_paid,
        balance=fine.amount - fine.amount_paid,
        description=fine.description,
        notes=fine.notes,
        created_at=fine.created_at,
        paid_at=fine.paid_at,
        waived_at=fine.waived_at,
        waived_by_id=fine.waived_by_id,
        patron_name=f"{patron.first_name} {patron.last_name}",
        patron_email=patron.email,
        patron_library_card=patron.library_card,
    )


@router.post("/fines/{fine_id}/waive", response_model=FineResponse, status_code=status.HTTP_200_OK)
@limiter.limit("30/minute")
async def waive_fine(
    request: Request,
    fine_id: int,
    waive_data: FineWaive,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """CRITICAL ENDPOINT: Waive a fine with full audit trail.

    Staff members can waive outstanding or partially paid fines with a mandatory reason.
    This creates an audit trail for compliance and accountability.

    Args:
        request: HTTP request for audit logging (IP, user agent)
        fine_id: ID of the fine to waive
        waive_data: Waive reason and details
        staff_user: Authenticated staff member performing the action
        db: Database session

    Returns:
        FineResponse with updated fine status (status=waived, balance=0)

    Raises:
        404: Fine not found
        400: Fine is already paid or waived
        500: Database or audit log failure

    Security:
        - Rate limited to 30 requests/minute to prevent abuse
        - Requires staff role (enforced by require_staff dependency)
        - Concurrent access protected with FOR UPDATE row lock

    Validation:
        - Fine must exist
        - Fine must be unpaid or partially paid (not already waived/paid)
        - Waive reason is required and validated by schema

    Audit Trail:
        - Records action as FEE_WAIVED in AuditLog
        - Captures staff member ID, patron ID, waive reason
        - Includes IP address and user agent for security review
        - Timestamp set by database server for consistency
    """
    # Lock fine to prevent concurrent waive/payment race conditions
    # This ensures only one operation can modify this fine at a time
    result = await db.execute(
        select(Fine).where(Fine.id == fine_id).with_for_update()
    )
    fine = result.scalar_one_or_none()

    if not fine:
        logger.warning(f"Waive fine attempt on non-existent fine {fine_id} by staff {staff_user.id}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Fine {fine_id} not found"
        )

    # Validate fine status - can only waive unpaid or partial fines
    if fine.status == FineStatus.paid:
        logger.warning(
            f"Waive attempt on already-paid fine {fine_id} "
            f"(amount={fine.amount}, paid={fine.amount_paid}) by staff {staff_user.id}"
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot waive fine {fine_id}: fine is already paid in full"
        )

    if fine.status == FineStatus.waived:
        logger.warning(f"Duplicate waive attempt on already-waived fine {fine_id} by staff {staff_user.id}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot waive fine {fine_id}: fine is already waived"
        )

    # Get patron info for audit and response
    patron_result = await db.execute(select(User).where(User.id == fine.user_id))
    patron = patron_result.scalar_one_or_none()

    # Capture state before update for audit log
    amount_waived = fine.amount - fine.amount_paid
    prev_status = fine.status

    # Update fine status
    fine.status = FineStatus.waived
    fine.waived_at = datetime.now(timezone.utc)
    fine.waived_by_id = staff_user.id
    fine.notes = (fine.notes or "") + f"\n[{fine.waived_at.strftime('%Y-%m-%d %H:%M:%S')}] Waived: {waive_data.reason}"

    try:
        # Commit the fine update
        await db.commit()
        await db.refresh(fine)
        _track_payment("waiver", amount_waived, staff_user.id)

        # Create audit log entry (after successful commit)
        audit_details = {
            "fine_id": fine.id,
            "fine_type": fine.fine_type.value,
            "amount_waived": str(amount_waived),
            "previous_status": prev_status.value,
            "new_status": FineStatus.waived.value,
            "waive_reason": waive_data.reason,
            "patron_id": patron.id if patron else None,
            "patron_name": f"{patron.first_name} {patron.last_name}" if patron else "Unknown",
        }
        await create_fine_audit_log(
            db=db,
            action=AuditAction.FEE_WAIVED,
            staff_user=staff_user,
            patron_user=patron or User(id=fine.user_id),
            fine=fine,
            details=audit_details,
            request=request,
        )

        logger.info(
            f"Fine {fine_id} waived by staff {staff_user.id}: "
            f"amount_waived=${amount_waived}, reason={waive_data.reason}"
        )

        # Check for waiver-shopping pattern (fraud detection)
        if patron:
            try:
                from ...services.fraud_detection_service import check_waiver_frequency
                await check_waiver_frequency(patron.id, db, staff_id=staff_user.id)
                await db.commit()
            except Exception as wf_err:
                logger.debug(f"Waiver frequency check failed (non-critical): {wf_err}")

    except HTTPException:
        # Re-raise audit log failures
        raise
    except Exception as e:
        await db.rollback()
        logger.error(
            f"Error waiving fine {fine_id}: {str(e)}",
            exc_info=True
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to waive fine due to database error"
        )

    return FineResponse(
        id=fine.id,
        user_id=fine.user_id,
        checkout_id=fine.checkout_id,
        fine_type=fine.fine_type,
        status=fine.status,
        amount=fine.amount,
        amount_paid=fine.amount_paid,
        balance=Decimal("0.00"),  # After waive, balance is zero
        description=fine.description,
        notes=fine.notes,
        created_at=fine.created_at,
        paid_at=fine.paid_at,
        waived_at=fine.waived_at,
        waived_by_id=fine.waived_by_id,
        patron_name=f"{patron.first_name} {patron.last_name}" if patron else None,
        patron_email=patron.email if patron else None,
        patron_library_card=patron.library_card if patron else None,
    )


@router.post("/fines/{fine_id}/pay", response_model=FineResponse, status_code=status.HTTP_200_OK)
@limiter.limit("30/minute")
async def record_payment(
    request: Request,
    fine_id: int,
    payment_data: FinePayment,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """CRITICAL ENDPOINT: Record a payment toward a fine (full or partial).

    This endpoint records a general fine payment. It can be used for:
    - Full payment: payment_data.amount equals remaining balance
    - Partial payment: payment_data.amount is less than remaining balance

    For structured partial payments with receipt tracking, use /fines/{fine_id}/partial-payment instead.

    Args:
        request: HTTP request for audit logging (IP, user agent)
        fine_id: ID of the fine being paid
        payment_data: Payment amount and optional notes
        staff_user: Authenticated staff member processing the payment
        db: Database session

    Returns:
        FineResponse with updated fine status (status=paid or partial, updated balance)

    Raises:
        404: Fine not found
        400: Fine is already paid/waived, or payment exceeds balance
        500: Database or audit log failure

    Security:
        - Rate limited to 30 requests/minute to prevent abuse
        - Requires staff role (enforced by require_staff dependency)
        - Concurrent access protected with FOR UPDATE row lock
        - Prevents payment amounts exceeding remaining balance

    Validation:
        - Fine must exist and not already paid or waived
        - Payment amount must be positive (validated by schema)
        - Payment amount cannot exceed remaining balance
        - Cannot pay already-paid or waived fines

    State Transitions:
        - unpaid + partial payment -> partial (status changes, amount_paid increases)
        - unpaid + full payment -> paid (status changes, paid_at timestamp set)
        - partial + payment -> paid or partial (based on whether balance remains)

    Audit Trail:
        - Records action as FEE_PAID in AuditLog
        - Captures staff member ID, patron ID, payment amount
        - Tracks status transition and new balance
        - Includes IP address and user agent for security review
    """
    # Lock fine to prevent concurrent payment race conditions
    # This ensures only one payment operation can modify this fine at a time
    result = await db.execute(
        select(Fine).where(Fine.id == fine_id).with_for_update()
    )
    fine = result.scalar_one_or_none()

    if not fine:
        logger.warning(f"Payment attempt on non-existent fine {fine_id} by staff {staff_user.id}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Fine {fine_id} not found"
        )

    # Validate fine status - cannot pay already-resolved fines
    if fine.status == FineStatus.paid:
        logger.warning(
            f"Payment attempt on already-paid fine {fine_id} by staff {staff_user.id}"
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot pay fine {fine_id}: fine is already paid in full"
        )

    if fine.status == FineStatus.waived:
        logger.warning(
            f"Payment attempt on already-waived fine {fine_id} by staff {staff_user.id}"
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot pay fine {fine_id}: fine is waived"
        )

    # Get patron info for audit and response
    patron_result = await db.execute(select(User).where(User.id == fine.user_id))
    patron = patron_result.scalar_one_or_none()

    # Validate payment amount
    remaining_balance = fine.amount - fine.amount_paid
    if payment_data.amount > remaining_balance:
        logger.warning(
            f"Payment overage on fine {fine_id}: payment=${payment_data.amount} "
            f"exceeds balance=${remaining_balance} by staff {staff_user.id}"
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Payment of ${payment_data.amount} exceeds remaining balance of "
                f"${remaining_balance}"
            ),
        )

    # Capture state before update for audit log
    prev_status = fine.status
    prev_amount_paid = fine.amount_paid
    new_amount_paid = fine.amount_paid + payment_data.amount
    new_remaining_balance = fine.amount - new_amount_paid

    # Generate receipt number for payment tracking
    receipt_number = generate_receipt_number()

    # Create payment history record with receipt for audit trail
    payment_record = FinePaymentHistory(
        fine_id=fine.id,
        user_id=fine.user_id,
        amount=payment_data.amount,
        payment_method=PaymentMethod.cash,  # Default payment method
        notes=payment_data.notes,
        receipt_number=receipt_number,
        processed_by_id=staff_user.id,
    )
    db.add(payment_record)

    # Update fine with payment
    fine.amount_paid = new_amount_paid

    # Determine new status
    if new_remaining_balance == 0:
        fine.status = FineStatus.paid
        fine.paid_at = datetime.now(timezone.utc)
    else:
        fine.status = FineStatus.partial

    # Add payment note with timestamp and receipt reference
    timestamp = datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S')
    payment_note = f"\n[{timestamp}] Payment: ${payment_data.amount}. Receipt: {receipt_number}"
    if payment_data.notes:
        payment_note += f" - {payment_data.notes}"
    fine.notes = (fine.notes or "") + payment_note

    try:
        # Commit the payment and history record
        await db.commit()
        await db.refresh(fine)
        await db.refresh(payment_record)
        _track_payment("fine_payment", payment_data.amount, staff_user.id)

        # Create audit log entry (after successful commit)
        audit_details = {
            "fine_id": fine.id,
            "fine_type": fine.fine_type.value,
            "payment_amount": str(payment_data.amount),
            "payment_method": PaymentMethod.cash.value,
            "receipt_number": receipt_number,
            "previous_amount_paid": str(prev_amount_paid),
            "new_amount_paid": str(new_amount_paid),
            "remaining_balance": str(new_remaining_balance),
            "previous_status": prev_status.value,
            "new_status": fine.status.value,
            "is_full_payment": new_remaining_balance == 0,
            "patron_id": patron.id if patron else None,
            "patron_name": f"{patron.first_name} {patron.last_name}" if patron else "Unknown",
        }
        if payment_data.notes:
            audit_details["notes"] = payment_data.notes

        await create_fine_audit_log(
            db=db,
            action=AuditAction.FEE_PAID,
            staff_user=staff_user,
            patron_user=patron or User(id=fine.user_id),
            fine=fine,
            details=audit_details,
            request=request,
        )

        log_msg = (
            f"Fine {fine_id} payment recorded by staff {staff_user.id}: "
            f"${payment_data.amount} paid, "
            f"status {prev_status.value}->{fine.status.value}, "
            f"balance ${new_remaining_balance}"
        )
        logger.info(log_msg)

    except HTTPException:
        # Re-raise audit log failures
        raise
    except Exception as e:
        await db.rollback()
        logger.error(
            f"Error recording payment on fine {fine_id}: {str(e)}",
            exc_info=True
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to record payment due to database error"
        )

    return FineResponse(
        id=fine.id,
        user_id=fine.user_id,
        checkout_id=fine.checkout_id,
        fine_type=fine.fine_type,
        status=fine.status,
        amount=fine.amount,
        amount_paid=fine.amount_paid,
        balance=fine.amount - fine.amount_paid,
        description=fine.description,
        notes=fine.notes,
        created_at=fine.created_at,
        paid_at=fine.paid_at,
        waived_at=fine.waived_at,
        waived_by_id=fine.waived_by_id,
        patron_name=f"{patron.first_name} {patron.last_name}" if patron else None,
        patron_email=patron.email if patron else None,
        patron_library_card=patron.library_card if patron else None,
    )


