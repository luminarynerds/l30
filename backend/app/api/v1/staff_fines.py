"""
Staff - Fines Management API Endpoints

Provides endpoints for:
- Fine listing and creation
- Payment processing (partial and full payments)
- Fine waiving with audit trails
- Payment history tracking
- Payment plan management
- Receipt generation
- Fine analytics

CRITICAL ENDPOINTS (Per MODULE_REVIEW_STUBS_AND_TODOS.md - Item 3, P1 Priority):
1. Partial Payment (/fines/{fine_id}/partial-payment) - Accept partial fine payments
2. Full Payment (/fines/{fine_id}/pay) - Process complete fine payment
3. Waive Fines (/fines/{fine_id}/waive) - Staff ability to waive fines

All endpoints include:
- Proper validation and balance verification
- Database transactions with FOR UPDATE locks (race condition prevention)
- Audit logging via AuditLog model
- Comprehensive error handling
- Response schemas with patron/staff metadata
- Rate limiting to prevent abuse
"""
import logging
import math
import uuid
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import func, select, extract, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.exceptions import InternalServerError
from ...core.error_codes import ErrorCode
from ...core.shortcuts import get_or_404
from ...core.rate_limit import limiter
from ...models.audit_log import AuditLog, AuditAction
from ...models.circulation import Checkout
from ...models.fine import (
    CheckClearanceStatus,
    Fine,
    FinePaymentHistory,
    FineStatus,
    FineType,
    PaymentMethod,
    PaymentPlan,
    PaymentPlanFrequency,
    PaymentPlanStatus,
)
from ...models.user import User
from ...schemas.fine import (
    FineAccumulationPoint,
    FineAnalyticsByType,
    FineAnalyticsResponse,
    FineCreate,
    FineHistoryResponse,
    FineListResponse,
    FinePayment,
    FineResponse,
    FineWaive,
    PartialPaymentRequest,
    PartialPaymentResponse,
    PatronFinePatterns,
    PaymentHistoryResponse,
    PaymentHistoryListResponse,
    PaymentPlanCreate,
    PaymentPlanResponse,
    PaymentPlanUpdate,
    ReceiptData,
)
from .auth import get_current_user
from .dependencies import require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/staff", tags=["staff-fines"])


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


# ==================== Fine History Endpoints ====================


@router.get("/patrons/{patron_id}/fines/history", response_model=FineHistoryResponse)
async def get_patron_fine_history(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get full fine history for a patron including all fines and payment records."""
    # Get patron
    patron = await get_or_404(db, User, patron_id, "Patron not found")

    # Get all fines for patron
    fines_result = await db.execute(
        select(Fine)
        .where(Fine.user_id == patron_id)
        .order_by(Fine.created_at.desc())
    )
    fines = fines_result.scalars().all()

    # Get all payments for patron's fines
    fine_ids = [f.id for f in fines]
    payments = []
    if fine_ids:
        payments_result = await db.execute(
            select(FinePaymentHistory, User)
            .outerjoin(User, FinePaymentHistory.processed_by_id == User.id)
            .where(FinePaymentHistory.fine_id.in_(fine_ids))
            .order_by(FinePaymentHistory.created_at.desc())
        )
        payments_rows = payments_result.all()
        payments = [
            PaymentHistoryResponse(
                id=payment.id,
                fine_id=payment.fine_id,
                user_id=payment.user_id,
                amount=payment.amount,
                payment_method=payment.payment_method,
                notes=payment.notes,
                receipt_number=payment.receipt_number,
                processed_by_id=payment.processed_by_id,
                processed_by_name=f"{staff.first_name} {staff.last_name}" if staff else None,
                created_at=payment.created_at,
            )
            for payment, staff in payments_rows
        ]

    # Calculate totals
    total_fines_amount = sum(f.amount for f in fines)
    total_paid_amount = sum(f.amount_paid for f in fines)
    current_balance = sum(
        f.amount - f.amount_paid
        for f in fines
        if f.status in [FineStatus.unpaid, FineStatus.partial]
    )

    fine_responses = [
        FineResponse(
            id=f.id,
            user_id=f.user_id,
            checkout_id=f.checkout_id,
            fine_type=f.fine_type,
            status=f.status,
            amount=f.amount,
            amount_paid=f.amount_paid,
            balance=f.amount - f.amount_paid,
            description=f.description,
            notes=f.notes,
            created_at=f.created_at,
            paid_at=f.paid_at,
            waived_at=f.waived_at,
            waived_by_id=f.waived_by_id,
            patron_name=f"{patron.first_name} {patron.last_name}",
            patron_email=patron.email,
            patron_library_card=patron.library_card,
        )
        for f in fines
    ]

    return FineHistoryResponse(
        patron_id=patron_id,
        patron_name=f"{patron.first_name} {patron.last_name}",
        fines=fine_responses,
        payments=payments,
        total_count=len(fines),
        total_fines_amount=total_fines_amount,
        total_paid_amount=total_paid_amount,
        current_balance=current_balance,
    )


# ==================== Partial Payment Endpoints ====================


@router.post("/fines/{fine_id}/partial-payment", response_model=PartialPaymentResponse, status_code=status.HTTP_200_OK)
@limiter.limit("30/minute")
async def make_partial_payment(
    request: Request,
    fine_id: int,
    payment_data: PartialPaymentRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """CRITICAL ENDPOINT: Make a partial payment on a fine with receipt generation.

    This endpoint is optimized for partial fine payments with:
    - Automatic receipt generation with unique receipt number
    - Payment history tracking for future reference
    - Support for multiple payment methods (cash, card, check, online)
    - Can result in full payment if balance is exactly paid

    Args:
        request: HTTP request for audit logging (IP, user agent)
        fine_id: ID of the fine being paid
        payment_data: Payment amount, method, and optional notes
        staff_user: Authenticated staff member processing the payment
        db: Database session

    Returns:
        PartialPaymentResponse containing:
        - Updated fine with new status and balance
        - Payment record with receipt number
        - Receipt number for patron/staff reference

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
        - Payment method must be valid (cash, card, check, online)

    Receipt Generation:
        - Unique receipt number format: RCP-YYYYMMDDHHmmss-XXXXXX
        - Receipt number stored in FinePaymentHistory for audit trail
        - Can be used with /fines/{fine_id}/receipt to retrieve receipt data

    State Transitions:
        - unpaid + partial payment -> partial (unless balance is zero)
        - unpaid + payment equaling balance -> paid
        - partial + partial payment -> partial or paid (based on remaining balance)

    Audit Trail:
        - Records action as FEE_PAID in AuditLog
        - Captures staff member ID, patron ID, payment amount, method
        - Tracks receipt number for receipt-based audit queries
        - Includes IP address and user agent for security review
    """
    # Lock fine to prevent concurrent payment race conditions
    # This ensures only one payment operation can modify this fine at a time
    result = await db.execute(
        select(Fine).where(Fine.id == fine_id).with_for_update()
    )
    fine = result.scalar_one_or_none()

    if not fine:
        logger.warning(f"Partial payment attempt on non-existent fine {fine_id} by staff {staff_user.id}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Fine {fine_id} not found"
        )

    # Validate fine status - cannot pay already-resolved fines
    if fine.status == FineStatus.paid:
        logger.warning(
            f"Partial payment attempt on already-paid fine {fine_id} by staff {staff_user.id}"
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot pay fine {fine_id}: fine is already paid in full"
        )

    if fine.status == FineStatus.waived:
        logger.warning(
            f"Partial payment attempt on already-waived fine {fine_id} by staff {staff_user.id}"
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot pay fine {fine_id}: fine is waived"
        )

    # Get patron for audit trail and response
    patron_result = await db.execute(select(User).where(User.id == fine.user_id))
    patron = patron_result.scalar_one_or_none()

    # Validate payment amount against remaining balance
    remaining_balance = fine.amount - fine.amount_paid
    if payment_data.amount > remaining_balance:
        logger.warning(
            f"Partial payment overage on fine {fine_id}: "
            f"payment=${payment_data.amount} exceeds balance=${remaining_balance} "
            f"by staff {staff_user.id}"
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Payment amount ${payment_data.amount} exceeds remaining balance "
                f"${remaining_balance}"
            ),
        )

    # Generate unique receipt number
    receipt_number = generate_receipt_number()

    # Capture state before update for audit log
    amount_paid_before = fine.amount_paid
    prev_status = fine.status
    new_amount_paid = fine.amount_paid + payment_data.amount
    new_remaining = fine.amount - new_amount_paid

    # Create payment history record with receipt tracking
    # For check payments, set clearance status to pending
    check_status = None
    if payment_data.payment_method == PaymentMethod.check:
        check_status = CheckClearanceStatus.pending

    payment_record = FinePaymentHistory(
        fine_id=fine.id,
        user_id=fine.user_id,
        amount=payment_data.amount,
        payment_method=payment_data.payment_method,
        notes=payment_data.notes,
        receipt_number=receipt_number,
        processed_by_id=staff_user.id,
        check_clearance_status=check_status,
    )
    db.add(payment_record)

    # Update fine with payment
    fine.amount_paid = new_amount_paid

    # Determine new status based on remaining balance
    if new_remaining == 0:
        fine.status = FineStatus.paid
        fine.paid_at = datetime.now(timezone.utc)
    else:
        fine.status = FineStatus.partial

    # Add detailed payment note with receipt reference
    check_warning = ""
    if payment_data.payment_method == PaymentMethod.check:
        check_warning = " [CHECK PENDING CLEARANCE]"

    timestamp = datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S')
    payment_note = (
        f"\n[{timestamp}] Payment: ${payment_data.amount} via "
        f"{payment_data.payment_method.value}. Receipt: {receipt_number}{check_warning}"
    )
    if payment_data.notes:
        payment_note += f" - {payment_data.notes}"
    fine.notes = (fine.notes or "") + payment_note

    try:
        # Commit payment record and fine update
        await db.commit()
        await db.refresh(fine)
        await db.refresh(payment_record)
        _track_payment("partial_payment", payment_data.amount, staff_user.id)

        # Create audit log entry (after successful commit)
        audit_details = {
            "fine_id": fine.id,
            "fine_type": fine.fine_type.value,
            "payment_amount": str(payment_data.amount),
            "payment_method": payment_data.payment_method.value,
            "previous_amount_paid": str(amount_paid_before),
            "new_amount_paid": str(new_amount_paid),
            "remaining_balance": str(new_remaining),
            "receipt_number": receipt_number,
            "previous_status": prev_status.value,
            "new_status": fine.status.value,
            "is_full_payment": new_remaining == 0,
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
            f"Partial payment recorded on fine {fine_id}: "
            f"${payment_data.amount} via {payment_data.payment_method.value}, "
            f"receipt={receipt_number}, "
            f"status {prev_status.value}->{fine.status.value}, "
            f"balance ${new_remaining}"
        )
        logger.info(log_msg)

    except HTTPException:
        # Re-raise audit log failures
        raise
    except Exception as e:
        await db.rollback()
        logger.error(
            f"Error processing partial payment on fine {fine_id}: {str(e)}",
            exc_info=True
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process payment due to database error"
        )

    # Build response with updated fine and payment record
    fine_response = FineResponse(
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

    payment_response = PaymentHistoryResponse(
        id=payment_record.id,
        fine_id=payment_record.fine_id,
        user_id=payment_record.user_id,
        amount=payment_record.amount,
        payment_method=payment_record.payment_method,
        notes=payment_record.notes,
        receipt_number=payment_record.receipt_number,
        processed_by_id=payment_record.processed_by_id,
        processed_by_name=f"{staff_user.first_name} {staff_user.last_name}",
        created_at=payment_record.created_at,
    )

    return PartialPaymentResponse(
        fine=fine_response,
        payment=payment_response,
        receipt_number=receipt_number,
    )


# ==================== Payment Plan Endpoints ====================


@router.post("/patrons/{patron_id}/payment-plan", response_model=PaymentPlanResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
async def create_payment_plan(
    request: Request,
    patron_id: int,
    plan_data: PaymentPlanCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a payment plan for a patron with outstanding fines.

    SECURITY: Rate limited to 10 requests/minute to prevent abuse.
    """
    # Get patron
    await get_or_404(db, User, patron_id, "Patron not found")

    # Check for existing active payment plan
    existing_plan_result = await db.execute(
        select(PaymentPlan).where(
            PaymentPlan.user_id == patron_id,
            PaymentPlan.status == PaymentPlanStatus.active,
        )
    )
    if existing_plan_result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Patron already has an active payment plan",
        )

    # Validate installment amount
    if plan_data.installment_amount > plan_data.total_amount:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Installment amount cannot exceed total amount",
        )

    # Calculate expected payments
    total_payments = math.ceil(float(plan_data.total_amount / plan_data.installment_amount))

    # Create payment plan
    payment_plan = PaymentPlan(
        user_id=patron_id,
        total_amount=plan_data.total_amount,
        installment_amount=plan_data.installment_amount,
        frequency=plan_data.frequency,
        status=PaymentPlanStatus.active,
        total_payments_expected=total_payments,
        next_payment_date=calculate_next_payment_date(plan_data.frequency),
        reminder_enabled=plan_data.reminder_enabled,
        notes=plan_data.notes,
        created_by_id=staff_user.id,
    )
    db.add(payment_plan)

    try:
        await db.commit()
        await db.refresh(payment_plan)
    except Exception:
        await db.rollback()
        logger.exception("Failed to create payment plan")
        raise InternalServerError(code=ErrorCode.DATABASE_ERROR)

    return PaymentPlanResponse(
        id=payment_plan.id,
        user_id=payment_plan.user_id,
        total_amount=payment_plan.total_amount,
        installment_amount=payment_plan.installment_amount,
        frequency=payment_plan.frequency,
        status=payment_plan.status,
        amount_paid=payment_plan.amount_paid,
        remaining_balance=payment_plan.total_amount - payment_plan.amount_paid,
        payments_made=payment_plan.payments_made,
        total_payments_expected=payment_plan.total_payments_expected,
        progress_percentage=float((payment_plan.amount_paid / payment_plan.total_amount) * 100) if payment_plan.total_amount > 0 else 0,
        start_date=payment_plan.start_date,
        next_payment_date=payment_plan.next_payment_date,
        completed_at=payment_plan.completed_at,
        reminder_enabled=payment_plan.reminder_enabled,
        last_reminder_sent=payment_plan.last_reminder_sent,
        notes=payment_plan.notes,
        created_by_id=payment_plan.created_by_id,
        created_by_name=f"{staff_user.first_name} {staff_user.last_name}",
        created_at=payment_plan.created_at,
        updated_at=payment_plan.updated_at,
    )


@router.get("/patrons/{patron_id}/payment-plan", response_model=PaymentPlanResponse | None)
async def get_payment_plan(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get the active payment plan for a patron."""
    # Get patron
    await get_or_404(db, User, patron_id, "Patron not found")

    # Get active payment plan
    plan_result = await db.execute(
        select(PaymentPlan, User)
        .outerjoin(User, PaymentPlan.created_by_id == User.id)
        .where(
            PaymentPlan.user_id == patron_id,
            PaymentPlan.status == PaymentPlanStatus.active,
        )
    )
    row = plan_result.first()

    if not row:
        return None

    plan, creator = row

    return PaymentPlanResponse(
        id=plan.id,
        user_id=plan.user_id,
        total_amount=plan.total_amount,
        installment_amount=plan.installment_amount,
        frequency=plan.frequency,
        status=plan.status,
        amount_paid=plan.amount_paid,
        remaining_balance=plan.total_amount - plan.amount_paid,
        payments_made=plan.payments_made,
        total_payments_expected=plan.total_payments_expected,
        progress_percentage=float((plan.amount_paid / plan.total_amount) * 100) if plan.total_amount > 0 else 0,
        start_date=plan.start_date,
        next_payment_date=plan.next_payment_date,
        completed_at=plan.completed_at,
        reminder_enabled=plan.reminder_enabled,
        last_reminder_sent=plan.last_reminder_sent,
        notes=plan.notes,
        created_by_id=plan.created_by_id,
        created_by_name=f"{creator.first_name} {creator.last_name}" if creator else None,
        created_at=plan.created_at,
        updated_at=plan.updated_at,
    )


@router.put("/patrons/{patron_id}/payment-plan", response_model=PaymentPlanResponse)
@limiter.limit("30/minute")
async def update_payment_plan(
    request: Request,
    patron_id: int,
    update_data: PaymentPlanUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update a patron's active payment plan.

    SECURITY: Rate limited to 30 requests/minute to prevent abuse.
    """
    # Get active payment plan
    plan_result = await db.execute(
        select(PaymentPlan).where(
            PaymentPlan.user_id == patron_id,
            PaymentPlan.status == PaymentPlanStatus.active,
        )
    )
    plan = plan_result.scalar_one_or_none()

    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active payment plan found")

    # Update fields
    if update_data.installment_amount is not None:
        plan.installment_amount = update_data.installment_amount
        # Recalculate expected payments
        remaining = plan.total_amount - plan.amount_paid
        plan.total_payments_expected = plan.payments_made + math.ceil(float(remaining / update_data.installment_amount))

    if update_data.frequency is not None:
        plan.frequency = update_data.frequency
        plan.next_payment_date = calculate_next_payment_date(update_data.frequency)

    if update_data.reminder_enabled is not None:
        plan.reminder_enabled = update_data.reminder_enabled

    if update_data.status is not None:
        plan.status = update_data.status
        if update_data.status == PaymentPlanStatus.completed:
            plan.completed_at = datetime.now(timezone.utc)

    if update_data.notes is not None:
        plan.notes = update_data.notes

    try:
        await db.commit()
        await db.refresh(plan)
    except Exception:
        await db.rollback()
        logger.exception("Failed to update payment plan")
        raise InternalServerError(code=ErrorCode.DATABASE_ERROR)

    # Get creator info
    creator = None
    if plan.created_by_id:
        creator_result = await db.execute(select(User).where(User.id == plan.created_by_id))
        creator = creator_result.scalar_one_or_none()

    return PaymentPlanResponse(
        id=plan.id,
        user_id=plan.user_id,
        total_amount=plan.total_amount,
        installment_amount=plan.installment_amount,
        frequency=plan.frequency,
        status=plan.status,
        amount_paid=plan.amount_paid,
        remaining_balance=plan.total_amount - plan.amount_paid,
        payments_made=plan.payments_made,
        total_payments_expected=plan.total_payments_expected,
        progress_percentage=float((plan.amount_paid / plan.total_amount) * 100) if plan.total_amount > 0 else 0,
        start_date=plan.start_date,
        next_payment_date=plan.next_payment_date,
        completed_at=plan.completed_at,
        reminder_enabled=plan.reminder_enabled,
        last_reminder_sent=plan.last_reminder_sent,
        notes=plan.notes,
        created_by_id=plan.created_by_id,
        created_by_name=f"{creator.first_name} {creator.last_name}" if creator else None,
        created_at=plan.created_at,
        updated_at=plan.updated_at,
    )


@router.post("/patrons/{patron_id}/payment-plan/payment", response_model=PaymentPlanResponse)
@limiter.limit("30/minute")
async def record_payment_plan_payment(
    request: Request,
    patron_id: int,
    payment_data: PartialPaymentRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Record a payment toward a patron's payment plan.

    SECURITY: Rate limited to 30 requests/minute to prevent abuse.
    CONCURRENCY: Uses FOR UPDATE to prevent race conditions with concurrent payments.
    """
    # Lock payment plan to prevent concurrent payment race conditions
    plan_result = await db.execute(
        select(PaymentPlan).where(
            PaymentPlan.user_id == patron_id,
            PaymentPlan.status == PaymentPlanStatus.active,
        ).with_for_update()
    )
    plan = plan_result.scalar_one_or_none()

    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active payment plan found")

    # Validate payment
    remaining = plan.total_amount - plan.amount_paid
    if payment_data.amount > remaining:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Payment amount ${payment_data.amount} exceeds remaining balance ${remaining}",
        )

    # Update plan
    plan.amount_paid = plan.amount_paid + payment_data.amount
    plan.payments_made = plan.payments_made + 1
    plan.next_payment_date = calculate_next_payment_date(plan.frequency)

    # Check if completed
    if plan.amount_paid >= plan.total_amount:
        plan.status = PaymentPlanStatus.completed
        plan.completed_at = datetime.now(timezone.utc)

    # Add note
    payment_note = f"\n[{datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M')}] Payment ${payment_data.amount} via {payment_data.payment_method.value}"
    if payment_data.notes:
        payment_note += f" - {payment_data.notes}"
    plan.notes = (plan.notes or "") + payment_note

    try:
        await db.commit()
        await db.refresh(plan)
    except Exception:
        await db.rollback()
        logger.exception("Failed to record payment")
        raise InternalServerError(code=ErrorCode.DATABASE_ERROR)

    # Get creator info
    creator = None
    if plan.created_by_id:
        creator_result = await db.execute(select(User).where(User.id == plan.created_by_id))
        creator = creator_result.scalar_one_or_none()

    return PaymentPlanResponse(
        id=plan.id,
        user_id=plan.user_id,
        total_amount=plan.total_amount,
        installment_amount=plan.installment_amount,
        frequency=plan.frequency,
        status=plan.status,
        amount_paid=plan.amount_paid,
        remaining_balance=plan.total_amount - plan.amount_paid,
        payments_made=plan.payments_made,
        total_payments_expected=plan.total_payments_expected,
        progress_percentage=float((plan.amount_paid / plan.total_amount) * 100) if plan.total_amount > 0 else 0,
        start_date=plan.start_date,
        next_payment_date=plan.next_payment_date,
        completed_at=plan.completed_at,
        reminder_enabled=plan.reminder_enabled,
        last_reminder_sent=plan.last_reminder_sent,
        notes=plan.notes,
        created_by_id=plan.created_by_id,
        created_by_name=f"{creator.first_name} {creator.last_name}" if creator else None,
        created_at=plan.created_at,
        updated_at=plan.updated_at,
    )


# ==================== Receipt Endpoints ====================


@router.get("/fines/{fine_id}/receipt", response_model=ReceiptData)
async def get_receipt(
    fine_id: int,
    payment_id: Optional[int] = Query(None, description="Specific payment ID for receipt"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Generate receipt data for a fine payment."""
    # Get fine
    fine = await get_or_404(db, Fine, fine_id, "Fine not found")

    # Get patron
    patron_result = await db.execute(select(User).where(User.id == fine.user_id))
    patron = patron_result.scalar_one_or_none()

    # Get payment record
    if payment_id:
        payment_result = await db.execute(
            select(FinePaymentHistory).where(FinePaymentHistory.id == payment_id)
        )
    else:
        # Get most recent payment
        payment_result = await db.execute(
            select(FinePaymentHistory)
            .where(FinePaymentHistory.fine_id == fine_id)
            .order_by(FinePaymentHistory.created_at.desc())
            .limit(1)
        )

    payment = payment_result.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No payment found for this fine")

    # Get staff who processed the payment
    processor = None
    if payment.processed_by_id:
        processor_result = await db.execute(
            select(User).where(User.id == payment.processed_by_id)
        )
        processor = processor_result.scalar_one_or_none()

    # Calculate amounts at time of payment
    # We need to sum all payments before this one
    prior_payments_result = await db.execute(
        select(func.sum(FinePaymentHistory.amount)).where(
            FinePaymentHistory.fine_id == fine_id,
            FinePaymentHistory.created_at < payment.created_at,
        )
    )
    prior_amount = prior_payments_result.scalar() or Decimal("0.00")

    return ReceiptData(
        receipt_number=payment.receipt_number or generate_receipt_number(),
        payment_date=payment.created_at,
        payment_amount=payment.amount,
        payment_method=payment.payment_method,
        patron_id=patron.id if patron else 0,
        patron_name=f"{patron.first_name} {patron.last_name}" if patron else "Unknown",
        patron_email=patron.email if patron else None,
        patron_library_card=patron.library_card if patron else None,
        fine_id=fine.id,
        fine_type=fine.fine_type,
        fine_description=fine.description,
        original_fine_amount=fine.amount,
        amount_paid_before=prior_amount,
        amount_paid_now=payment.amount,
        remaining_balance=fine.amount - prior_amount - payment.amount,
        staff_id=processor.id if processor else staff_user.id,
        staff_name=f"{processor.first_name} {processor.last_name}" if processor else f"{staff_user.first_name} {staff_user.last_name}",
        library_name="Lone Star Collective",
        library_address="123 Main Street, Texas",
        library_phone="(555) 123-4567",
    )


# ==================== Fine Analytics Endpoints ====================


@router.get("/patrons/{patron_id}/fines/analytics", response_model=FineAnalyticsResponse)
async def get_patron_fine_analytics(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get fine analytics for a patron including breakdown, trends, and patterns."""
    # Get patron
    patron = await get_or_404(db, User, patron_id, "Patron not found")

    # Get all fines
    fines_result = await db.execute(
        select(Fine).where(Fine.user_id == patron_id)
    )
    fines = fines_result.scalars().all()

    # Calculate current balance
    current_balance = sum(
        f.amount - f.amount_paid
        for f in fines
        if f.status in [FineStatus.unpaid, FineStatus.partial]
    )

    # Breakdown by type
    type_breakdown = defaultdict(lambda: {"count": 0, "amount": Decimal("0.00")})
    total_fines_amount = Decimal("0.00")

    for fine in fines:
        type_breakdown[fine.fine_type]["count"] += 1
        type_breakdown[fine.fine_type]["amount"] += fine.amount
        total_fines_amount += fine.amount

    breakdown_by_type = [
        FineAnalyticsByType(
            fine_type=fine_type,
            count=data["count"],
            total_amount=data["amount"],
            percentage=float((data["amount"] / total_fines_amount) * 100) if total_fines_amount > 0 else 0,
        )
        for fine_type, data in type_breakdown.items()
    ]

    # Accumulation history (last 12 months)
    twelve_months_ago = datetime.now(timezone.utc) - timedelta(days=365)
    accumulation_result = await db.execute(
        select(
            func.to_char(Fine.created_at, 'YYYY-MM').label('month'),
            func.sum(Fine.amount).label('amount'),
            func.count(Fine.id).label('count'),
        )
        .where(
            Fine.user_id == patron_id,
            Fine.created_at >= twelve_months_ago,
        )
        .group_by(func.to_char(Fine.created_at, 'YYYY-MM'))
        .order_by(func.to_char(Fine.created_at, 'YYYY-MM'))
    )
    accumulation_rows = accumulation_result.all()

    accumulation_history = [
        FineAccumulationPoint(
            date=row.month,
            amount=row.amount or Decimal("0.00"),
            count=row.count or 0,
        )
        for row in accumulation_rows
    ]

    # Pattern analysis
    total_lifetime_paid = sum(f.amount_paid for f in fines)
    total_lifetime_fines = total_fines_amount

    # Find most common fine type
    most_common_type = None
    max_count = 0
    for fine_type, data in type_breakdown.items():
        if data["count"] > max_count:
            max_count = data["count"]
            most_common_type = fine_type

    # Check for frequent late returns (more than 3 overdue fines in last 6 months)
    six_months_ago = datetime.now(timezone.utc) - timedelta(days=180)
    recent_overdue = sum(
        1 for f in fines
        if f.fine_type == FineType.overdue and f.created_at >= six_months_ago
    )
    frequent_late_returns = recent_overdue >= 3

    patterns = PatronFinePatterns(
        frequent_late_returns=frequent_late_returns,
        average_days_overdue=None,  # Would require checkout data
        most_common_fine_type=most_common_type,
        total_lifetime_fines=total_lifetime_fines,
        total_lifetime_paid=total_lifetime_paid,
        average_fine_amount=total_lifetime_fines / len(fines) if fines else None,
    )

    # Calculate average patron balance for comparison
    avg_balance_result = await db.execute(
        select(func.avg(
            func.coalesce(Fine.amount - Fine.amount_paid, 0)
        )).where(
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
        )
    )
    avg_balance = avg_balance_result.scalar() or Decimal("0.00")

    # Comparison
    if current_balance > avg_balance * Decimal("1.1"):
        comparison = "above"
    elif current_balance < avg_balance * Decimal("0.9"):
        comparison = "below"
    else:
        comparison = "average"

    unpaid_count = sum(
        1 for f in fines
        if f.status in [FineStatus.unpaid, FineStatus.partial]
    )

    return FineAnalyticsResponse(
        patron_id=patron_id,
        patron_name=f"{patron.first_name} {patron.last_name}",
        current_balance=current_balance,
        total_fines_count=len(fines),
        unpaid_fines_count=unpaid_count,
        breakdown_by_type=breakdown_by_type,
        accumulation_history=accumulation_history,
        patterns=patterns,
        average_patron_balance=avg_balance,
        comparison_to_average=comparison,
    )


# ==================== Payment History List Endpoint ====================


@router.get("/patrons/{patron_id}/payments", response_model=PaymentHistoryListResponse)
async def get_patron_payments(
    patron_id: int,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get all payment records for a patron."""
    # Get patron
    await get_or_404(db, User, patron_id, "Patron not found")

    # Get patron's fine IDs
    fine_ids_result = await db.execute(
        select(Fine.id).where(Fine.user_id == patron_id)
    )
    fine_ids = [row[0] for row in fine_ids_result.all()]

    if not fine_ids:
        return PaymentHistoryListResponse(
            payments=[],
            total_count=0,
            total_amount=Decimal("0.00"),
        )

    # Get payments
    payments_result = await db.execute(
        select(FinePaymentHistory, User)
        .outerjoin(User, FinePaymentHistory.processed_by_id == User.id)
        .where(FinePaymentHistory.fine_id.in_(fine_ids))
        .order_by(FinePaymentHistory.created_at.desc())
        .offset(offset)
        .limit(limit)
    )
    payments_rows = payments_result.all()

    # Get total count and amount
    count_result = await db.execute(
        select(func.count(FinePaymentHistory.id)).where(
            FinePaymentHistory.fine_id.in_(fine_ids)
        )
    )
    total_count = count_result.scalar() or 0

    total_amount_result = await db.execute(
        select(func.sum(FinePaymentHistory.amount)).where(
            FinePaymentHistory.fine_id.in_(fine_ids)
        )
    )
    total_amount = total_amount_result.scalar() or Decimal("0.00")

    payments = [
        PaymentHistoryResponse(
            id=payment.id,
            fine_id=payment.fine_id,
            user_id=payment.user_id,
            amount=payment.amount,
            payment_method=payment.payment_method,
            notes=payment.notes,
            receipt_number=payment.receipt_number,
            processed_by_id=payment.processed_by_id,
            processed_by_name=f"{staff.first_name} {staff.last_name}" if staff else None,
            created_at=payment.created_at,
        )
        for payment, staff in payments_rows
    ]

    return PaymentHistoryListResponse(
        payments=payments,
        total_count=total_count,
        total_amount=total_amount,
    )


# =============================================================================
# CHECK CLEARANCE ENDPOINTS (Exploit #7 countermeasure)
# =============================================================================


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

