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





async def _get_active_reservation(
    db: AsyncSession,
    equipment_id: int,
    patron_id: int,
) -> Optional[EquipmentReservation]:
    """Get active reservation for patron and equipment."""
    result = await db.execute(
        select(EquipmentReservation).where(
            EquipmentReservation.equipment_id == equipment_id,
            EquipmentReservation.user_id == patron_id,
            EquipmentReservation.status.in_([
                ReservationStatus.CONFIRMED,
                ReservationStatus.READY_FOR_PICKUP,
            ]),
        )
    )
    return result.scalar_one_or_none()


async def _get_next_reservation(
    db: AsyncSession,
    equipment_id: int,
) -> Optional[EquipmentReservation]:
    """Get next pending/confirmed reservation for equipment."""
    result = await db.execute(
        select(EquipmentReservation).where(
            EquipmentReservation.equipment_id == equipment_id,
            EquipmentReservation.status.in_([
                ReservationStatus.PENDING,
                ReservationStatus.CONFIRMED,
            ]),
        ).order_by(EquipmentReservation.position)
    )
    return result.scalar_one_or_none()


async def _has_pending_reservations(
    db: AsyncSession,
    equipment_id: int,
) -> bool:
    """Check if equipment has pending reservations."""
    result = await db.execute(
        select(func.count()).select_from(EquipmentReservation).where(
            EquipmentReservation.equipment_id == equipment_id,
            EquipmentReservation.status.in_([
                ReservationStatus.PENDING,
                ReservationStatus.CONFIRMED,
                ReservationStatus.READY_FOR_PICKUP,
            ]),
        )
    )
    count = result.scalar() or 0
    return count > 0


async def _promote_reservations(
    db: AsyncSession,
    equipment_id: int,
) -> None:
    """Promote reservation positions after cancellation."""
    result = await db.execute(
        select(EquipmentReservation).where(
            EquipmentReservation.equipment_id == equipment_id,
            EquipmentReservation.status.in_([
                ReservationStatus.PENDING,
                ReservationStatus.CONFIRMED,
            ]),
        ).order_by(EquipmentReservation.position)
    )
    reservations = result.scalars().all()

    for i, reservation in enumerate(reservations, 1):
        reservation.position = i


async def _resolve_overdue_alerts(
    db: AsyncSession,
    checkout_id: int,
) -> None:
    """Resolve overdue alerts for a returned checkout."""
    result = await db.execute(
        select(EquipmentAlert).where(
            EquipmentAlert.checkout_id == checkout_id,
            EquipmentAlert.alert_type.in_(["overdue", "severely_overdue"]),
            EquipmentAlert.status.in_(["active", "acknowledged"]),
        )
    )
    alerts = result.scalars().all()

    for alert in alerts:
        alert.status = "resolved"
        alert.resolved_at = utc_now()
        alert.resolution_notes = "Equipment returned"
