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

@router.get("/resources", response_model=StaffResourceListResponse)
@limiter.limit("60/minute")
async def list_all_resources(
    request: Request,
    resource_type: ResourceType | None = Query(None),
    status: ResourceStatus | None = Query(None),
    is_active: bool | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
) -> StaffResourceListResponse:
    """List all resources (including inactive)."""
    resources, total = await MakerspaceResourceService.get_all(
        db,
        resource_type=resource_type,
        status=status,
        is_active=is_active,
        page=page,
        per_page=per_page
    )

    return StaffResourceListResponse(
        items=[MakerspaceResourceResponse.model_validate(r) for r in resources],
        total=total,
        page=page,
        per_page=per_page
    )


@router.post("/resources", response_model=MakerspaceResourceResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
async def create_resource(
    request: Request,
    resource_data: MakerspaceResourceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Create a new resource."""
    resource = await MakerspaceResourceService.create(
        db,
        data=resource_data.model_dump(),
        created_by_id=current_user.id
    )
    logger.info(f"Resource created: {resource.name} by user {current_user.id}")
    return MakerspaceResourceResponse.model_validate(resource)


@router.put("/resources/{resource_id}", response_model=MakerspaceResourceResponse)
@limiter.limit("30/minute")
async def update_resource(
    request: Request,
    resource_id: int,
    resource_data: MakerspaceResourceUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Update a resource."""
    resource = await MakerspaceResourceService.get_by_id(db, resource_id)
    if not resource:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

    resource = await MakerspaceResourceService.update(
        db,
        resource,
        data=resource_data.model_dump(exclude_unset=True)
    )
    logger.info(f"Resource updated: {resource.name} by user {current_user.id}")
    return MakerspaceResourceResponse.model_validate(resource)


@router.get("/resources/{resource_id}/status", response_model=MakerspaceResourceResponse)
@limiter.limit("30/minute")
@router.patch("/resources/{resource_id}/status", response_model=MakerspaceResourceResponse)
@limiter.limit("30/minute")
async def update_resource_status(
    request: Request,
    resource_id: int,
    status: ResourceStatus = Query(...),
    notes: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Update resource status."""
    resource = await MakerspaceResourceService.get_by_id(db, resource_id)
    if not resource:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

    resource = await MakerspaceResourceService.update_status(db, resource, status, notes)
    logger.info(f"Resource {resource.name} status changed to {status} by user {current_user.id}")
    return MakerspaceResourceResponse.model_validate(resource)


