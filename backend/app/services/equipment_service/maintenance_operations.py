"""
Equipment Lending Service.

Handles equipment checkout, return, agreements, maintenance, and reservations
with equipment-specific rules (shorter loan periods, higher fines).
"""

import logging
from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Optional, Tuple

from fastapi import HTTPException, status
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.equipment import (
    DEFAULT_EQUIPMENT_AGREEMENT,
    AgreementStatus,
    Equipment,
    EquipmentAlert,
    EquipmentAgreement,
    EquipmentCheckout,
    EquipmentCondition,
    EquipmentConditionLog,
    EquipmentMaintenance,
    EquipmentReservation,
    EquipmentStatus,
    EquipmentType,
    MaintenanceStatus,
    MaintenanceType,
    ReservationStatus,
    get_agreement_template,
)
from app.models.fine import Fine, FineStatus, FineType
from app.models.user import User
from app.core.datetime_utils import ensure_utc, utc_now

logger = logging.getLogger(__name__)





async def schedule_maintenance(
    db: AsyncSession,
    equipment_id: int,
    maintenance_type: MaintenanceType,
    scheduled_date: Optional[date] = None,
    description: Optional[str] = None,
    staff_id: Optional[int] = None,
) -> EquipmentMaintenance:
    """Schedule maintenance for equipment."""
    equipment = await get_equipment(db, equipment_id)
    if not equipment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Equipment not found"
        )

    maintenance = EquipmentMaintenance(
        equipment_id=equipment_id,
        maintenance_type=maintenance_type,
        status=MaintenanceStatus.SCHEDULED,
        description=description,
        scheduled_date=scheduled_date or date.today(),
        condition_before=equipment.condition,
        performed_by_id=staff_id,
    )
    db.add(maintenance)

    await db.commit()
    await db.refresh(maintenance)
    return maintenance


async def start_maintenance(
    db: AsyncSession,
    maintenance_id: int,
    staff_id: int,
) -> EquipmentMaintenance:
    """Start a scheduled maintenance."""
    result = await db.execute(
        select(EquipmentMaintenance).where(
            EquipmentMaintenance.id == maintenance_id
        ).with_for_update()
    )
    maintenance = result.scalar_one_or_none()

    if not maintenance:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Maintenance record not found"
        )

    if maintenance.status != MaintenanceStatus.SCHEDULED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot start maintenance with status: {maintenance.status}"
        )

    # Update equipment status
    equipment = await get_equipment(db, maintenance.equipment_id)
    if equipment and equipment.status == EquipmentStatus.AVAILABLE:
        equipment.status = EquipmentStatus.IN_MAINTENANCE

    maintenance.status = MaintenanceStatus.IN_PROGRESS
    maintenance.started_at = utc_now()
    maintenance.performed_by_id = staff_id

    await db.commit()
    await db.refresh(maintenance)
    return maintenance


async def complete_maintenance(
    db: AsyncSession,
    maintenance_id: int,
    staff_id: int,
    work_performed: str,
    condition_after: EquipmentCondition,
    issues_found: Optional[str] = None,
    parts_cost: Decimal = Decimal("0.00"),
    labor_cost: Decimal = Decimal("0.00"),
    external_vendor: Optional[str] = None,
    vendor_invoice: Optional[str] = None,
    requires_followup: bool = False,
    followup_notes: Optional[str] = None,
    followup_date: Optional[date] = None,
) -> EquipmentMaintenance:
    """Complete a maintenance task."""
    result = await db.execute(
        select(EquipmentMaintenance).where(
            EquipmentMaintenance.id == maintenance_id
        ).with_for_update()
    )
    maintenance = result.scalar_one_or_none()

    if not maintenance:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Maintenance record not found"
        )

    if maintenance.status not in [MaintenanceStatus.SCHEDULED, MaintenanceStatus.IN_PROGRESS]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot complete maintenance with status: {maintenance.status}"
        )

    # Update maintenance
    maintenance.status = MaintenanceStatus.COMPLETED
    maintenance.completed_at = utc_now()
    maintenance.work_performed = work_performed
    maintenance.condition_after = condition_after
    maintenance.issues_found = issues_found
    maintenance.parts_cost = parts_cost
    maintenance.labor_cost = labor_cost
    maintenance.external_vendor = external_vendor
    maintenance.vendor_invoice = vendor_invoice
    maintenance.requires_followup = requires_followup
    maintenance.followup_notes = followup_notes
    maintenance.followup_date = followup_date
    maintenance.performed_by_id = staff_id

    # Update equipment
    equipment = await get_equipment(db, maintenance.equipment_id)
    if equipment:
        # Record condition change
        if equipment.condition != condition_after:
            condition_log = EquipmentConditionLog(
                equipment_id=equipment.id,
                previous_condition=equipment.condition,
                new_condition=condition_after,
                change_reason="Maintenance completed",
                maintenance_id=maintenance_id,
                recorded_by_id=staff_id,
            )
            db.add(condition_log)
            equipment.condition = condition_after

        # Update maintenance dates
        equipment.last_maintenance_date = date.today()
        if equipment.maintenance_schedule_days:
            equipment.next_maintenance_date = date.today() + timedelta(
                days=equipment.maintenance_schedule_days
            )

        # Check for next reservation before setting available
        next_reservation = await _get_next_reservation(db, equipment.id)
        if next_reservation:
            equipment.status = EquipmentStatus.RESERVED
            next_reservation.status = ReservationStatus.READY_FOR_PICKUP
            next_reservation.notified_at = utc_now()
            next_reservation.pickup_deadline = utc_now() + timedelta(days=2)
        else:
            equipment.status = EquipmentStatus.AVAILABLE

    await db.commit()
    await db.refresh(maintenance)
    return maintenance


async def get_maintenance_history(
    db: AsyncSession,
    equipment_id: int,
    page: int = 1,
    per_page: int = 20,
) -> Tuple[list[EquipmentMaintenance], int]:
    """Get maintenance history for equipment."""
    query = select(EquipmentMaintenance).where(
        EquipmentMaintenance.equipment_id == equipment_id
    )

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar() or 0

    # Paginate
    offset = (page - 1) * per_page
    query = query.order_by(EquipmentMaintenance.created_at.desc()).offset(offset).limit(per_page)

    result = await db.execute(query)
    items = result.scalars().all()

    return list(items), total


async def get_due_maintenance(
    db: AsyncSession,
) -> list[Equipment]:
    """Get equipment that needs maintenance."""
    today = date.today()
    result = await db.execute(
        select(Equipment).where(
            Equipment.status != EquipmentStatus.RETIRED,
            Equipment.next_maintenance_date <= today,
        ).order_by(Equipment.next_maintenance_date)
    )
    return list(result.scalars().all())


