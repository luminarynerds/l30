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

@router.get("/reports/utilization", response_model=list[dict])
@limiter.limit("30/minute")
async def get_utilization_report(
    request: Request,
    start_date: date = Query(...),
    end_date: date = Query(...),
    resource_id: int | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Get resource utilization report."""
    return await MakerspaceReportsService.get_resource_utilization(
        db, start_date, end_date, resource_id
    )


@router.get("/reports/revenue", response_model=StaffRevenueReportResponse)
@limiter.limit("30/minute")
async def get_revenue_report(
    request: Request,
    start_date: date = Query(...),
    end_date: date = Query(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
) -> StaffRevenueReportResponse:
    """Get revenue report."""
    report_data = await MakerspaceReportsService.get_revenue_report(db, start_date, end_date)
    return StaffRevenueReportResponse(**report_data)


@router.get("/reports/popular-equipment", response_model=list[dict])
@limiter.limit("30/minute")
async def get_popular_equipment_report(
    request: Request,
    start_date: date = Query(...),
    end_date: date = Query(...),
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
):
    """Get popular equipment report."""
    return await MakerspaceReportsService.get_popular_equipment(
        db, start_date, end_date, limit
    )


@router.get("/reports/incidents", response_model=StaffIncidentSummaryReportResponse)
@limiter.limit("30/minute")
async def get_incident_report(
    request: Request,
    start_date: date = Query(...),
    end_date: date = Query(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff_role),
) -> StaffIncidentSummaryReportResponse:
    """Get incident summary report."""
    report_data = await MakerspaceReportsService.get_incident_summary(db, start_date, end_date)
    return StaffIncidentSummaryReportResponse(**report_data)
