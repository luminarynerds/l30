"""Equipment reports and analytics endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.pagination_config import PaginationDefaults
from ....core.shortcuts import get_or_404
from ....models.equipment import (
    Equipment, EquipmentAgreement, EquipmentAlert, EquipmentCheckout,
    EquipmentCondition, EquipmentStatus, EquipmentType,
    MaintenanceStatus, MaintenanceType,
)
from ....models.user import User
from ....services import equipment_service
from ..auth import get_current_user, get_optional_user
from ..dependencies import is_staff_or_admin, require_patron, require_staff

from ....services import equipment_reports_service as reports
from ....schemas.equipment import (
    EquipmentDemandAnalytics, EquipmentReportSummary,
    EquipmentUtilizationReport, PatronEquipmentHistory, PopularEquipmentReport,
)

router = APIRouter()

@router.get("/reports/summary", response_model=EquipmentReportSummary)
async def get_equipment_summary_report(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get equipment summary statistics. Staff only."""
    summary = await reports.get_equipment_summary(db)
    return EquipmentReportSummary(**summary)


@router.get("/reports/utilization", response_model=list[EquipmentUtilizationReport])
async def get_utilization_report(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    equipment_type: Optional[EquipmentType] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get equipment utilization report. Staff only."""
    data = await reports.get_utilization_report(
        db=db,
        start_date=start_date,
        end_date=end_date,
        equipment_type=equipment_type,
    )
    return [EquipmentUtilizationReport(**item) for item in data]


@router.get("/reports/popular", response_model=list[PopularEquipmentReport])
async def get_popular_equipment_report(
    limit: int = Query(20, ge=1, le=100),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get popular equipment report. Staff only."""
    data = await reports.get_popular_equipment(
        db=db,
        limit=limit,
        start_date=start_date,
        end_date=end_date,
    )
    return [PopularEquipmentReport(**item) for item in data]




@router.get("/reports/demand-analytics", response_model=list[EquipmentDemandAnalytics])
async def get_demand_analytics_report(
    lookback_days: int = Query(90, ge=7, le=365),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get demand analytics and suggested device expansion quantities. Staff only."""
    data = await reports.get_demand_analytics(db=db, lookback_days=lookback_days)
    return [EquipmentDemandAnalytics(**item) for item in data]

@router.get("/reports/condition-trends")
async def get_condition_trends_report(
    months: int = Query(6, ge=1, le=24),
    equipment_id: Optional[int] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get equipment condition trends. Staff only."""
    return await reports.get_condition_trends(
        db=db,
        months=months,
        equipment_id=equipment_id,
    )


@router.get("/reports/by-type")
async def get_equipment_by_type_report(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get equipment statistics by type. Staff only."""
    return await reports.get_equipment_by_type(db)


@router.get("/reports/overdue")
async def get_overdue_equipment_report(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get overdue equipment report. Staff only."""
    return await reports.get_overdue_equipment_report(db)


@router.get("/reports/maintenance")
async def get_maintenance_report(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get maintenance statistics report. Staff only."""
    return await reports.get_maintenance_report(
        db=db,
        start_date=start_date,
        end_date=end_date,
    )


@router.get("/reports/patron/{patron_id}", response_model=PatronEquipmentHistory)
async def get_patron_equipment_report(
    patron_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get patron equipment history. Staff only."""
    data = await reports.get_patron_equipment_history(db, patron_id)
    if not data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patron not found")
    return PatronEquipmentHistory(**data)


@router.get("/reports/dashboard")
async def get_equipment_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get equipment dashboard metrics. Staff only."""
    return await reports.get_dashboard_metrics(db)


@router.get("/maintenance/{maintenance_id}/complete", response_model=MaintenanceResponse)
async def get_maintenance__maintenance_id__complete(
    maintenance_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get maintenance record details."""
    maintenance = await equipment_service.get_maintenance(db, maintenance_id)
    if not maintenance:
        raise HTTPException(status_code=404, detail="Maintenance record not found")

    equipment = await equipment_service.get_equipment(db, maintenance.equipment_id)

    return MaintenanceResponse(
        id=maintenance.id,
        equipment_id=maintenance.equipment_id,
        maintenance_type=maintenance.maintenance_type,
        status=maintenance.status,
        description=maintenance.description,
        issues_found=maintenance.issues_found,
        work_performed=maintenance.work_performed,
        scheduled_date=maintenance.scheduled_date,
        started_at=maintenance.started_at,
        completed_at=maintenance.completed_at,
        condition_before=maintenance.condition_before,
        condition_after=maintenance.condition_after,
        parts_cost=maintenance.parts_cost,
        labor_cost=maintenance.labor_cost,
        total_cost=maintenance.total_cost,
        external_vendor=maintenance.external_vendor,
        vendor_invoice=maintenance.vendor_invoice,
        performed_by_id=maintenance.performed_by_id,
        requires_followup=maintenance.requires_followup,
        followup_notes=maintenance.followup_notes,
        followup_date=maintenance.followup_date,
        created_at=maintenance.created_at,
        updated_at=maintenance.updated_at,
        equipment_name=equipment.name if equipment else None,
        equipment_barcode=equipment.barcode if equipment else None,
    )



@router.get("/maintenance/{maintenance_id}/start", response_model=MaintenanceResponse)
async def get_maintenance__maintenance_id__start_status(
    maintenance_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get maintenance record details and check eligibility to start."""
    maintenance = await equipment_service.get_maintenance(db, maintenance_id)
    if not maintenance:
        raise HTTPException(status_code=404, detail="Maintenance record not found")

    equipment = await equipment_service.get_equipment(db, maintenance.equipment_id)

    return MaintenanceResponse(
        id=maintenance.id,
        equipment_id=maintenance.equipment_id,
        maintenance_type=maintenance.maintenance_type,
        status=maintenance.status,
        description=maintenance.description,
        issues_found=maintenance.issues_found,
        work_performed=maintenance.work_performed,
        scheduled_date=maintenance.scheduled_date,
        started_at=maintenance.started_at,
        completed_at=maintenance.completed_at,
        condition_before=maintenance.condition_before,
        condition_after=maintenance.condition_after,
        parts_cost=maintenance.parts_cost,
        labor_cost=maintenance.labor_cost,
        total_cost=maintenance.total_cost,
        external_vendor=maintenance.external_vendor,
        vendor_invoice=maintenance.vendor_invoice,
        performed_by_id=maintenance.performed_by_id,
        requires_followup=maintenance.requires_followup,
        followup_notes=maintenance.followup_notes,
        followup_date=maintenance.followup_date,
        created_at=maintenance.created_at,
        updated_at=maintenance.updated_at,
        equipment_name=equipment.name if equipment else None,
        equipment_barcode=equipment.barcode if equipment else None,
    )


