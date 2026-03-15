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

@router.get("/incidents", response_model=StaffIncidentListResponse)
@limiter.limit("60/minute")
async def list_incidents(
    request: Request,
    resource_id: int | None = Query(None),
    severity: IncidentSeverity | None = Query(None),
    is_resolved: bool | None = Query(None),
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
) -> StaffIncidentListResponse:
    """List safety incidents."""
    incidents, total = await SafetyIncidentService.get_incidents(
        db,
        resource_id=resource_id,
        severity=severity,
        is_resolved=is_resolved,
        start_date=start_date,
        end_date=end_date,
        page=page,
        per_page=per_page
    )

    items = []
    for incident in incidents:
        i_data = SafetyIncidentResponse.model_validate(incident).model_dump()
        i_data["resource_name"] = incident.resource.name if incident.resource else None
        items.append(StaffIncidentListItem(**i_data))

    return StaffIncidentListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page
    )


@router.post("/incidents", response_model=SafetyIncidentResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
async def create_incident(
    request: Request,
    incident_data: SafetyIncidentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Report a safety incident."""
    incident = await SafetyIncidentService.create(
        db,
        reported_by_id=current_user.id,
        data=incident_data.model_dump()
    )
    logger.warning(f"Safety incident {incident.incident_number} reported by user {current_user.id}")
    return SafetyIncidentResponse.model_validate(incident)


@router.put("/incidents/{incident_id}", response_model=SafetyIncidentResponse)
@limiter.limit("30/minute")
async def update_incident(
    request: Request,
    incident_id: int,
    incident_data: SafetyIncidentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Update a safety incident."""
    incident = await SafetyIncidentService.get_by_id(db, incident_id)
    if not incident:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found")

    incident = await SafetyIncidentService.update(
        db, incident, data=incident_data.model_dump(exclude_unset=True)
    )
    return SafetyIncidentResponse.model_validate(incident)


@router.post("/incidents/{incident_id}/resolve")
@limiter.limit("30/minute")
async def resolve_incident(
    request: Request,
    incident_id: int,
    resolution: SafetyIncidentResolve,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Resolve a safety incident."""
    incident = await SafetyIncidentService.get_by_id(db, incident_id)
    if not incident:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found")

    await SafetyIncidentService.resolve(
        db, incident, current_user.id, resolution.resolution_notes
    )
    logger.info(f"Incident {incident.incident_number} resolved by user {current_user.id}")
    return {"message": "Incident resolved"}


