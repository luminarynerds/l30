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

@router.get("/reservations", response_model=StaffReservationListResponse)
@limiter.limit("60/minute")
async def list_reservations(
    request: Request,
    user_id: int | None = Query(None),
    resource_id: int | None = Query(None),
    status: ReservationStatus | None = Query(None),
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
) -> StaffReservationListResponse:
    """List all reservations with filtering."""
    reservations, total = await ReservationService.get_reservations(
        db,
        user_id=user_id,
        resource_id=resource_id,
        status=status,
        start_date=start_date,
        end_date=end_date,
        page=page,
        per_page=per_page
    )

    items = []
    for r in reservations:
        r_data = ReservationResponse.model_validate(r).model_dump()
        r_data["user_name"] = r.user.full_name if r.user else None
        r_data["user_email"] = r.user.email if r.user else None
        r_data["resource_name"] = r.resource.name if r.resource else None
        r_data["resource_type"] = r.resource.resource_type if r.resource else None
        items.append(ReservationWithDetails(**r_data))

    return StaffReservationListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page
    )


@router.get("/reservations/{reservation_id}/approve", response_model=ReservationResponse)
@limiter.limit("30/minute")
@router.post("/reservations/{reservation_id}/approve", response_model=ReservationResponse)
@limiter.limit("30/minute")
async def approve_reservation(
    request: Request,
    reservation_id: int,
    notes: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Approve a pending reservation."""
    reservation = await ReservationService.get_by_id(db, reservation_id)
    if not reservation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reservation not found")

    try:
        reservation = await ReservationService.approve(
            db, reservation, current_user.id, notes
        )
        logger.info(f"Reservation {reservation_id} approved by user {current_user.id}")
        return ReservationResponse.model_validate(reservation)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/reservations/{reservation_id}/check-in", response_model=ReservationResponse)
@limiter.limit("30/minute")
@router.post("/reservations/{reservation_id}/check-in", response_model=ReservationResponse)
@limiter.limit("30/minute")
async def check_in_reservation(
    request: Request,
    reservation_id: int,
    check_in_data: ReservationCheckIn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Check in a patron for their reservation."""
    reservation = await ReservationService.get_by_id(db, reservation_id)
    if not reservation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reservation not found")

    try:
        reservation = await ReservationService.check_in(
            db, reservation, check_in_data.notes
        )
        logger.info(f"Reservation {reservation_id} checked in by user {current_user.id}")
        return ReservationResponse.model_validate(reservation)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/reservations/{reservation_id}/check-out", response_model=ReservationResponse)
@limiter.limit("30/minute")
@router.post("/reservations/{reservation_id}/check-out", response_model=ReservationResponse)
@limiter.limit("30/minute")
async def check_out_reservation(
    request: Request,
    reservation_id: int,
    check_out_data: ReservationCheckOut,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Check out a patron from their reservation."""
    reservation = await ReservationService.get_by_id(db, reservation_id)
    if not reservation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reservation not found")

    consumables = None
    if check_out_data.consumable_usage:
        consumables = [c.model_dump() for c in check_out_data.consumable_usage]

    try:
        reservation = await ReservationService.check_out(
            db, reservation, check_out_data.notes, consumables
        )
        logger.info(f"Reservation {reservation_id} checked out by user {current_user.id}")
        return ReservationResponse.model_validate(reservation)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/reservations/{reservation_id}/no-show")
@limiter.limit("30/minute")
@router.post("/reservations/{reservation_id}/no-show")
@limiter.limit("30/minute")
async def mark_no_show(
    request: Request,
    reservation_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Mark a reservation as no-show."""
    reservation = await ReservationService.get_by_id(db, reservation_id)
    if not reservation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reservation not found")

    try:
        await ReservationService.mark_no_show(db, reservation)
        logger.info(f"Reservation {reservation_id} marked as no-show by user {current_user.id}")
        return {"message": "Reservation marked as no-show"}
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


