"""Equipment maintenance endpoints."""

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

from ....schemas.equipment import (
    MaintenanceComplete, MaintenanceCreate, MaintenanceListResponse,
    MaintenanceResponse, MaintenanceUpdate,
)

router = APIRouter()

# ============================================================================


@router.post("/maintenance", response_model=MaintenanceResponse, status_code=status.HTTP_201_CREATED)
async def schedule_maintenance(
    maintenance_in: MaintenanceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Schedule equipment maintenance. Staff only."""
    maintenance = await equipment_service.schedule_maintenance(
        db=db,
        equipment_id=maintenance_in.equipment_id,
        maintenance_type=maintenance_in.maintenance_type,
        scheduled_date=maintenance_in.scheduled_date,
        description=maintenance_in.description,
        staff_id=current_user.id,
    )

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


@router.post("/maintenance/{maintenance_id}/start", response_model=MaintenanceResponse)
async def start_maintenance(
    maintenance_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Start scheduled maintenance. Staff only."""
    maintenance = await equipment_service.start_maintenance(
        db=db,
        maintenance_id=maintenance_id,
        staff_id=current_user.id,
    )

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


@router.post("/maintenance/{maintenance_id}/complete", response_model=MaintenanceResponse)
async def complete_maintenance(
    maintenance_id: int,
    complete_in: MaintenanceComplete,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Complete maintenance task. Staff only."""
    maintenance = await equipment_service.complete_maintenance(
        db=db,
        maintenance_id=maintenance_id,
        staff_id=current_user.id,
        work_performed=complete_in.work_performed,
        condition_after=complete_in.condition_after,
        issues_found=complete_in.issues_found,
        parts_cost=complete_in.parts_cost,
        labor_cost=complete_in.labor_cost,
        external_vendor=complete_in.external_vendor,
        vendor_invoice=complete_in.vendor_invoice,
        requires_followup=complete_in.requires_followup,
        followup_notes=complete_in.followup_notes,
        followup_date=complete_in.followup_date,
    )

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


@router.get("/{equipment_id}/maintenance", response_model=MaintenanceListResponse)
async def get_equipment_maintenance_history(
    equipment_id: int,
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get maintenance history for equipment. Staff only."""
    records, total = await equipment_service.get_maintenance_history(
        db=db,
        equipment_id=equipment_id,
        page=page,
        per_page=per_page,
    )

    equipment = await equipment_service.get_equipment(db, equipment_id)
    items = []

    for m in records:
        items.append(MaintenanceResponse(
            id=m.id,
            equipment_id=m.equipment_id,
            maintenance_type=m.maintenance_type,
            status=m.status,
            description=m.description,
            issues_found=m.issues_found,
            work_performed=m.work_performed,
            scheduled_date=m.scheduled_date,
            started_at=m.started_at,
            completed_at=m.completed_at,
            condition_before=m.condition_before,
            condition_after=m.condition_after,
            parts_cost=m.parts_cost,
            labor_cost=m.labor_cost,
            total_cost=m.total_cost,
            external_vendor=m.external_vendor,
            vendor_invoice=m.vendor_invoice,
            performed_by_id=m.performed_by_id,
            requires_followup=m.requires_followup,
            followup_notes=m.followup_notes,
            followup_date=m.followup_date,
            created_at=m.created_at,
            updated_at=m.updated_at,
            equipment_name=equipment.name if equipment else None,
            equipment_barcode=equipment.barcode if equipment else None,
        ))

    return MaintenanceListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=math.ceil(total / per_page) if total > 0 else 0,
    )


@router.get("/maintenance/due", response_model=list[EquipmentBriefResponse])
async def get_equipment_due_for_maintenance(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get equipment that needs maintenance. Staff only."""
    equipment_list = await equipment_service.get_due_maintenance(db)
    return [EquipmentBriefResponse.model_validate(e) for e in equipment_list]


