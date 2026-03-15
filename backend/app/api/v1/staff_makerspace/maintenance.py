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

@router.get("/maintenance", response_model=StaffMaintenanceListResponse)
@limiter.limit("60/minute")
async def list_maintenance(
    request: Request,
    resource_id: int | None = Query(None),
    maintenance_type: MaintenanceType | None = Query(None),
    status: MaintenanceStatus | None = Query(None),
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
) -> StaffMaintenanceListResponse:
    """List maintenance records."""
    records, total = await MaintenanceService.get_maintenance_records(
        db,
        resource_id=resource_id,
        maintenance_type=maintenance_type,
        status=status,
        start_date=start_date,
        end_date=end_date,
        page=page,
        per_page=per_page
    )

    items = []
    for m in records:
        m_data = MaintenanceResponse.model_validate(m).model_dump()
        m_data["resource_name"] = m.resource.name if m.resource else None
        items.append(StaffMaintenanceListItem(**m_data))

    return StaffMaintenanceListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page
    )


@router.get("/maintenance/overdue", response_model=list[MaintenanceWithDetails])
@limiter.limit("60/minute")
async def get_overdue_maintenance(
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Get all overdue maintenance tasks."""
    records = await MaintenanceService.get_overdue(db)

    results = []
    for m in records:
        m_dict = MaintenanceResponse.model_validate(m).model_dump()
        m_dict["resource_name"] = m.resource.name if m.resource else None
        results.append(MaintenanceWithDetails(**m_dict))

    return results


@router.get("/maintenance/upcoming", response_model=list[MaintenanceWithDetails])
@limiter.limit("60/minute")
async def get_upcoming_maintenance(
    request: Request,
    days: int = Query(7, ge=1, le=30),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Get maintenance tasks scheduled within N days."""
    records = await MaintenanceService.get_upcoming(db, days)

    results = []
    for m in records:
        m_dict = MaintenanceResponse.model_validate(m).model_dump()
        m_dict["resource_name"] = m.resource.name if m.resource else None
        results.append(MaintenanceWithDetails(**m_dict))

    return results


@router.post("/maintenance", response_model=MaintenanceResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
async def schedule_maintenance(
    request: Request,
    maintenance_data: MaintenanceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Schedule a maintenance task."""
    maintenance = await MaintenanceService.schedule(
        db,
        scheduled_by_id=current_user.id,
        data=maintenance_data.model_dump()
    )
    logger.info(f"Maintenance scheduled for resource {maintenance.resource_id} by user {current_user.id}")
    return MaintenanceResponse.model_validate(maintenance)


@router.post("/maintenance/{maintenance_id}/start", response_model=MaintenanceResponse)
@limiter.limit("30/minute")
async def start_maintenance(
    request: Request,
    maintenance_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Start a maintenance task."""
    maintenance = await MaintenanceService.get_by_id(db, maintenance_id)
    if not maintenance:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Maintenance record not found")

    try:
        maintenance = await MaintenanceService.start(db, maintenance, current_user.id)
        logger.info(f"Maintenance {maintenance_id} started by user {current_user.id}")
        return MaintenanceResponse.model_validate(maintenance)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/maintenance/{maintenance_id}/complete", response_model=MaintenanceResponse)
@limiter.limit("30/minute")
async def complete_maintenance(
    request: Request,
    maintenance_id: int,
    completion: MaintenanceComplete,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Complete a maintenance task."""
    maintenance = await MaintenanceService.get_by_id(db, maintenance_id)
    if not maintenance:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Maintenance record not found")

    try:
        maintenance = await MaintenanceService.complete(
            db,
            maintenance,
            findings=completion.findings,
            parts_replaced=completion.parts_replaced,
            parts_cost=completion.parts_cost,
            labor_hours=completion.labor_hours,
            next_maintenance_date=completion.next_maintenance_date,
            notes=completion.notes
        )
        logger.info(f"Maintenance {maintenance_id} completed by user {current_user.id}")
        return MaintenanceResponse.model_validate(maintenance)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


