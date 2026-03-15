import logging
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.pagination_config import PaginationDefaults
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.makerspace import (
    ResourceType, ResourceStatus, ReservationStatus, JobStatus,
    CertificationStatus, PaymentStatus, WaitlistStatus, WorkshopStatus,
    RegistrationStatus, MakerspaceWaitlist, MakerspaceWorkshop, WorkshopRegistration,
    MakerspaceResource, MakerspaceCertificationType, MakerspaceCertification, ConsumableItem,
    MakerspaceJob,
)
from ....models.user import User, UserRole
from ....schemas.common import PaginationInfo
from ....schemas.makerspace import (
    MakerspaceResourceResponse, MakerspaceResourceSummary,
    CertificationTypeResponse, CertificationResponse, CertificationWithDetails,
    QuizSubmission, QuizResult,
    ReservationCreate, ReservationResponse, ReservationWithDetails,
    AvailabilityResponse, TimeSlot,
    JobCreate, JobResponse, JobWithDetails,
    CostEstimate, CostCalculationRequest, ConsumableUsageCreate,
    PaginatedMakerspaceResourceSummaryResponse,
    PaginatedReservationWithDetailsResponse,
    PaginatedJobWithDetailsResponse,
    QueueJobItem, QueueStatusResponse,
    ResourceOperatingHours, DynamicAvailabilityResponse, DynamicTimeSlot,
    WaitlistCreate, WaitlistResponse, WaitlistWithDetails, WaitlistPositionResponse,
    WorkshopSummary, WorkshopResponse, WorkshopWithDetails,
    WorkshopRegistrationCreate, WorkshopRegistrationResponse, MyWorkshopRegistration,
    PaginatedWorkshopSummaryResponse,
    WorkshopStatus as WorkshopStatusSchema, WorkshopLevel,
)
from ....services.makerspace_service import (
    MakerspaceResourceService, CertificationService,
    ReservationService, JobQueueService, MakerspacePaymentService,
)
from ..auth import get_current_user, get_current_user_optional

logger = logging.getLogger(__name__)

router = APIRouter()

# =============================================================================

@router.get("/my/waitlist", response_model=list[WaitlistWithDetails])
@limiter.limit("60/minute")
async def get_my_waitlist_entries(
    request: Request,
    status_filter: WaitlistStatus | None = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get current user's waitlist entries."""
    from sqlalchemy import select
    from sqlalchemy.orm import selectinload

    query = select(MakerspaceWaitlist).options(
        selectinload(MakerspaceWaitlist.resource)
    ).where(MakerspaceWaitlist.user_id == current_user.id)

    if status_filter:
        query = query.where(MakerspaceWaitlist.status == status_filter)

    query = query.order_by(MakerspaceWaitlist.created_at.desc())

    result = await db.execute(query)
    entries = result.scalars().all()

    return [
        WaitlistWithDetails(
            **WaitlistResponse.model_validate(e).model_dump(),
            user_name=current_user.full_name,
            user_email=current_user.email,
            resource_name=e.resource.name if e.resource else None,
            resource_type=e.resource.resource_type.value if e.resource else None
        )
        for e in entries
    ]


@router.get("/waitlist", response_model=WaitlistResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
@router.post("/waitlist", response_model=WaitlistResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
async def join_waitlist(
    request: Request,
    waitlist_data: WaitlistCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Join the waitlist for a resource."""
    from sqlalchemy import select, func

    # Check resource exists
    resource = await MakerspaceResourceService.get_by_id(db, waitlist_data.resource_id)
    if not resource or not resource.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

    # Check if already on waitlist for this resource and date
    existing = await db.execute(
        select(MakerspaceWaitlist)
        .where(MakerspaceWaitlist.user_id == current_user.id)
        .where(MakerspaceWaitlist.resource_id == waitlist_data.resource_id)
        .where(MakerspaceWaitlist.preferred_date == waitlist_data.preferred_date)
        .where(MakerspaceWaitlist.status == WaitlistStatus.waiting)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Already on waitlist for this resource and date"
        )

    # Get current position count
    position_result = await db.execute(
        select(func.count(MakerspaceWaitlist.id))
        .where(MakerspaceWaitlist.resource_id == waitlist_data.resource_id)
        .where(MakerspaceWaitlist.preferred_date == waitlist_data.preferred_date)
        .where(MakerspaceWaitlist.status == WaitlistStatus.waiting)
    )
    position = position_result.scalar() + 1

    # Create waitlist entry
    entry = MakerspaceWaitlist(
        user_id=current_user.id,
        resource_id=waitlist_data.resource_id,
        preferred_date=waitlist_data.preferred_date,
        preferred_start_time=waitlist_data.preferred_start_time,
        preferred_end_time=waitlist_data.preferred_end_time,
        flexible_dates=waitlist_data.flexible_dates,
        notify_email=waitlist_data.notify_email,
        notify_sms=waitlist_data.notify_sms,
        contact_phone=waitlist_data.contact_phone,
        notes=waitlist_data.notes,
        position=position,
        status=WaitlistStatus.waiting
    )
    db.add(entry)
    await db.commit()
    await db.refresh(entry)

    # Send confirmation notification
    from ...services.makerspace_notification_service import MakerspaceNotificationService
    entry.user = current_user
    entry.resource = resource
    await MakerspaceNotificationService.notify_waitlist_joined(db, entry)

    logger.info(f"User {current_user.id} joined waitlist for resource {waitlist_data.resource_id}")
    return WaitlistResponse.model_validate(entry)


@router.get("/waitlist/{waitlist_id}/position", response_model=WaitlistPositionResponse)
@limiter.limit("120/minute")
async def get_waitlist_position(
    request: Request,
    waitlist_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get current position in waitlist."""
    from sqlalchemy import select, func

    entry = await get_or_404(db, MakerspaceWaitlist, waitlist_id, "Waitlist entry not found")

    if entry.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    # Get total waiting for this resource and date
    total_result = await db.execute(
        select(func.count(MakerspaceWaitlist.id))
        .where(MakerspaceWaitlist.resource_id == entry.resource_id)
        .where(MakerspaceWaitlist.preferred_date == entry.preferred_date)
        .where(MakerspaceWaitlist.status == WaitlistStatus.waiting)
    )
    total = total_result.scalar()

    return WaitlistPositionResponse(
        waitlist_id=entry.id,
        position=entry.position or 1,
        total_waiting=total,
        estimated_wait=f"~{entry.position or 1}-{(entry.position or 1) + 2} days" if entry.position else None
    )


@router.get("/waitlist/{waitlist_id}", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("10/minute")
@router.delete("/waitlist/{waitlist_id}", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("10/minute")
async def leave_waitlist(
    request: Request,
    waitlist_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Leave the waitlist."""
    from sqlalchemy import select

    entry = await get_or_404(db, MakerspaceWaitlist, waitlist_id, "Waitlist entry not found")

    if entry.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    if entry.status not in [WaitlistStatus.waiting, WaitlistStatus.notified]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot cancel this entry")

    entry.status = WaitlistStatus.cancelled
    await db.commit()

    logger.info(f"User {current_user.id} left waitlist entry {waitlist_id}")
    return None


