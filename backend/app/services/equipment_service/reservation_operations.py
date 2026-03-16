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





async def create_reservation(
    db: AsyncSession,
    equipment_id: int,
    patron_id: int,
    start_date: date,
    end_date: date,
    purpose: Optional[str] = None,
    notes: Optional[str] = None,
) -> EquipmentReservation:
    """Create equipment reservation."""
    # Validate equipment exists
    equipment = await get_equipment(db, equipment_id)
    if not equipment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Equipment not found"
        )

    # Check patron exists
    patron_result = await db.execute(select(User).where(User.id == patron_id))
    patron = patron_result.scalar_one_or_none()
    if not patron or not patron.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Patron not found or inactive"
        )

    # Check agreement if required
    if equipment.requires_agreement:
        has_agreement, _ = await check_patron_agreement(
            db, patron_id, equipment.equipment_type
        )
        if not has_agreement:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Equipment requires signed agreement before reservation"
            )

    # Check for conflicting reservations
    conflicts = await db.execute(
        select(EquipmentReservation).where(
            EquipmentReservation.equipment_id == equipment_id,
            EquipmentReservation.status.in_([
                ReservationStatus.PENDING,
                ReservationStatus.CONFIRMED,
                ReservationStatus.READY_FOR_PICKUP,
            ]),
            or_(
                and_(
                    EquipmentReservation.start_date <= start_date,
                    EquipmentReservation.end_date >= start_date,
                ),
                and_(
                    EquipmentReservation.start_date <= end_date,
                    EquipmentReservation.end_date >= end_date,
                ),
                and_(
                    EquipmentReservation.start_date >= start_date,
                    EquipmentReservation.end_date <= end_date,
                ),
            ),
        )
    )
    conflicting = conflicts.scalars().all()

    # Check for existing active reservation by this patron
    existing = await db.execute(
        select(EquipmentReservation).where(
            EquipmentReservation.equipment_id == equipment_id,
            EquipmentReservation.user_id == patron_id,
            EquipmentReservation.status.in_([
                ReservationStatus.PENDING,
                ReservationStatus.CONFIRMED,
                ReservationStatus.READY_FOR_PICKUP,
            ]),
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You already have an active reservation for this equipment"
        )

    # Calculate position (queue)
    position = len(conflicting) + 1

    # Create reservation
    reservation = EquipmentReservation(
        equipment_id=equipment_id,
        user_id=patron_id,
        start_date=start_date,
        end_date=end_date,
        position=position,
        purpose=purpose,
        notes=notes,
        status=ReservationStatus.PENDING if conflicting else ReservationStatus.CONFIRMED,
    )
    db.add(reservation)

    await db.commit()
    await db.refresh(reservation)
    return reservation


async def cancel_reservation(
    db: AsyncSession,
    reservation_id: int,
    user_id: int,
    is_staff: bool = False,
    reason: Optional[str] = None,
) -> EquipmentReservation:
    """Cancel an equipment reservation."""
    result = await db.execute(
        select(EquipmentReservation).where(
            EquipmentReservation.id == reservation_id
        ).with_for_update()
    )
    reservation = result.scalar_one_or_none()

    if not reservation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reservation not found"
        )

    # Only allow patron to cancel their own or staff to cancel any
    if not is_staff and reservation.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot cancel another patron's reservation"
        )

    if reservation.status in [ReservationStatus.COMPLETED, ReservationStatus.CANCELLED]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel reservation with status: {reservation.status}"
        )

    reservation.status = ReservationStatus.CANCELLED
    reservation.cancelled_at = utc_now()
    reservation.cancelled_by_id = user_id
    reservation.cancellation_reason = reason

    # Promote next in queue
    await _promote_reservations(db, reservation.equipment_id)

    await db.commit()
    await db.refresh(reservation)
    return reservation


async def get_equipment_reservations(
    db: AsyncSession,
    equipment_id: int,
    include_past: bool = False,
) -> list[EquipmentReservation]:
    """Get reservations for equipment."""
    query = select(EquipmentReservation).where(
        EquipmentReservation.equipment_id == equipment_id
    )

    if not include_past:
        query = query.where(
            EquipmentReservation.status.in_([
                ReservationStatus.PENDING,
                ReservationStatus.CONFIRMED,
                ReservationStatus.READY_FOR_PICKUP,
            ])
        )

    query = query.order_by(EquipmentReservation.position)
    result = await db.execute(query)
    return list(result.scalars().all())


async def get_patron_reservations(
    db: AsyncSession,
    patron_id: int,
    page: int = 1,
    per_page: int = 20,
) -> Tuple[list[EquipmentReservation], int]:
    """Get patron's equipment reservations."""
    query = select(EquipmentReservation).where(
        EquipmentReservation.user_id == patron_id,
        EquipmentReservation.status.in_([
            ReservationStatus.PENDING,
            ReservationStatus.CONFIRMED,
            ReservationStatus.READY_FOR_PICKUP,
        ]),
    )

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar() or 0

    # Paginate
    offset = (page - 1) * per_page
    query = query.order_by(EquipmentReservation.start_date).offset(offset).limit(per_page)

    result = await db.execute(query)
    items = result.scalars().all()

    return list(items), total


