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

@router.get("/resources", response_model=PaginatedMakerspaceResourceSummaryResponse)
@limiter.limit("60/minute")
async def list_resources(
    request: Request,
    resource_type: ResourceType | None = Query(None),
    status: ResourceStatus | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
):
    """List all available makerspace resources."""
    resources, total = await MakerspaceResourceService.get_all(
        db,
        resource_type=resource_type,
        status=status,
        is_active=True,
        page=page,
        per_page=per_page
    )

    total_pages = (total + per_page - 1) // per_page if per_page > 0 else 0
    return PaginatedMakerspaceResourceSummaryResponse(
        data=[MakerspaceResourceSummary.model_validate(r) for r in resources],
        pagination=PaginationInfo(
            page=page,
            per_page=per_page,
            total=total,
            total_pages=total_pages,
            has_next=page < total_pages,
            has_previous=page > 1
        )
    )


@router.get("/resources/{resource_id}", response_model=MakerspaceResourceResponse)
@limiter.limit("120/minute")
async def get_resource(
    request: Request,
    resource_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get details of a specific resource."""
    resource = await MakerspaceResourceService.get_by_id(db, resource_id)
    if not resource:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

    if not resource.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

    return MakerspaceResourceResponse.model_validate(resource)


@router.get("/resources/{resource_id}/availability", response_model=AvailabilityResponse)
@limiter.limit("120/minute")
async def get_resource_availability(
    request: Request,
    resource_id: int,
    target_date: date = Query(..., description="Date to check availability"),
    slot_duration_minutes: int = Query(60, ge=15, le=480),
    db: AsyncSession = Depends(get_db),
):
    """Get available time slots for a resource on a given date."""
    resource = await MakerspaceResourceService.get_by_id(db, resource_id)
    if not resource or not resource.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

    slots = await MakerspaceResourceService.get_availability(
        db, resource_id, target_date, slot_duration_minutes
    )

    return AvailabilityResponse(
        resource_id=resource_id,
        date=target_date,
        slots=[TimeSlot(**s) for s in slots]
    )


@router.get("/resource-types", response_model=list[dict])
@limiter.limit("60/minute")
async def list_resource_types(request: Request):
    """Get all available resource types."""
    return [
        {"value": t.value, "label": t.name.replace("_", " ").title()}
        for t in ResourceType
    ]


