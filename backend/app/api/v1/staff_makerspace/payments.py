import logging
from datetime import date, datetime, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.pagination_config import PaginationDefaults
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.makerspace import (
    ResourceType, ResourceStatus, ReservationStatus, JobStatus,
    CertificationStatus, PaymentStatus, WaitlistStatus,
    MakerspaceResource, MakerspaceCertificationType, MakerspaceCertification,
    ConsumableItem, MakerspaceJob, SafetyIncident, MaintenanceStatus,
)
from ....models.user import User, UserRole
from ....schemas.makerspace import *
from ....services.makerspace_service import (
    MakerspaceResourceService, CertificationService,
    ReservationService, JobQueueService, MakerspacePaymentService,
)
from ..auth import get_current_user
from ..dependencies import require_staff

logger = logging.getLogger(__name__)

router = APIRouter()

# =============================================================================

@router.get("/payments", response_model=PaymentResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
@router.post("/payments", response_model=PaymentResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
async def create_payment(
    request: Request,
    payment_data: PaymentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Record a payment."""
    payment = await MakerspacePaymentService.create_payment(
        db,
        user_id=payment_data.user_id,
        amount=payment_data.amount,
        payment_method=payment_data.payment_method,
        processed_by_id=current_user.id,
        reservation_id=payment_data.reservation_id,
        job_id=payment_data.job_id,
        notes=payment_data.notes
    )
    logger.info(f"Payment {payment.receipt_number} recorded by user {current_user.id}")
    return PaymentResponse.model_validate(payment)


@router.get("/payments/{payment_id}/refund", response_model=PaymentResponse)
@limiter.limit("10/minute")
@router.post("/payments/{payment_id}/refund", response_model=PaymentResponse)
@limiter.limit("10/minute")
async def refund_payment(
    request: Request,
    payment_id: int,
    refund_data: PaymentRefund,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Process a refund."""
    from sqlalchemy import select
    from ...models.makerspace import MakerspacePayment

    payment = await get_or_404(db, MakerspacePayment, payment_id, "Payment not found")

    try:
        payment = await MakerspacePaymentService.refund(
            db, payment, refund_data.amount, refund_data.reason, current_user.id
        )
        logger.info(f"Refund of ${refund_data.amount} for payment {payment_id} by user {current_user.id}")
        return PaymentResponse.model_validate(payment)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


