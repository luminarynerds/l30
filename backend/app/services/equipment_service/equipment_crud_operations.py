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





async def create_equipment(
    db: AsyncSession,
    data: dict,
    created_by_id: int,
) -> Equipment:
    """Create new equipment item."""
    equipment = Equipment(
        **data,
        created_by_id=created_by_id,
        status=EquipmentStatus.AVAILABLE,
        condition=EquipmentCondition.GOOD,
    )

    # Calculate next maintenance date if schedule is set
    if equipment.maintenance_schedule_days:
        equipment.next_maintenance_date = date.today() + timedelta(
            days=equipment.maintenance_schedule_days
        )

    db.add(equipment)
    await db.commit()
    await db.refresh(equipment)
    return equipment


async def get_equipment(
    db: AsyncSession,
    equipment_id: int,
) -> Optional[Equipment]:
    """Get equipment by ID."""
    result = await db.execute(
        select(Equipment).where(Equipment.id == equipment_id)
    )
    return result.scalar_one_or_none()


async def get_equipment_by_barcode(
    db: AsyncSession,
    barcode: str,
) -> Optional[Equipment]:
    """Get equipment by barcode."""
    result = await db.execute(
        select(Equipment).where(Equipment.barcode == barcode)
    )
    return result.scalar_one_or_none()


async def list_equipment(
    db: AsyncSession,
    page: int = 1,
    per_page: int = 20,
    equipment_type: Optional[EquipmentType] = None,
    status: Optional[EquipmentStatus] = None,
    condition: Optional[EquipmentCondition] = None,
    location: Optional[str] = None,
    search: Optional[str] = None,
    available_only: bool = False,
) -> Tuple[list[Equipment], int]:
    """List equipment with filtering and pagination."""
    query = select(Equipment).where(Equipment.status != EquipmentStatus.RETIRED)

    if equipment_type:
        query = query.where(Equipment.equipment_type == equipment_type)
    if status:
        query = query.where(Equipment.status == status)
    if condition:
        query = query.where(Equipment.condition == condition)
    if location:
        query = query.where(Equipment.location.ilike(f"%{location}%"))
    if search:
        query = query.where(
            or_(
                Equipment.name.ilike(f"%{search}%"),
                Equipment.barcode.ilike(f"%{search}%"),
                Equipment.serial_number.ilike(f"%{search}%"),
                Equipment.manufacturer.ilike(f"%{search}%"),
                Equipment.model.ilike(f"%{search}%"),
            )
        )
    if available_only:
        query = query.where(Equipment.status == EquipmentStatus.AVAILABLE)

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar() or 0

    # Paginate
    offset = (page - 1) * per_page
    query = query.order_by(Equipment.name).offset(offset).limit(per_page)

    result = await db.execute(query)
    items = result.scalars().all()

    return list(items), total


async def update_equipment(
    db: AsyncSession,
    equipment_id: int,
    data: dict,
) -> Optional[Equipment]:
    """Update equipment item."""
    equipment = await get_equipment(db, equipment_id)
    if not equipment:
        return None

    for key, value in data.items():
        if value is not None and hasattr(equipment, key):
            setattr(equipment, key, value)

    await db.commit()
    await db.refresh(equipment)
    return equipment


async def retire_equipment(
    db: AsyncSession,
    equipment_id: int,
    notes: Optional[str] = None,
) -> Optional[Equipment]:
    """Retire equipment from circulation."""
    equipment = await get_equipment(db, equipment_id)
    if not equipment:
        return None

    if equipment.status == EquipmentStatus.CHECKED_OUT:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot retire equipment that is currently checked out"
        )

    equipment.status = EquipmentStatus.RETIRED
    equipment.retired_at = utc_now()
    if notes:
        equipment.notes = (equipment.notes or "") + f"\nRetired: {notes}"

    await db.commit()
    await db.refresh(equipment)
    return equipment


