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





async def get_active_alerts(
    db: AsyncSession,
    page: int = 1,
    per_page: int = 50,
    priority: Optional[str] = None,
    alert_type: Optional[str] = None,
) -> Tuple[list[EquipmentAlert], int]:
    """Get active equipment alerts."""
    query = select(EquipmentAlert).where(
        EquipmentAlert.status.in_(["active", "acknowledged"])
    )

    if priority:
        query = query.where(EquipmentAlert.priority == priority)
    if alert_type:
        query = query.where(EquipmentAlert.alert_type == alert_type)

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar() or 0

    # Paginate with priority ordering
    offset = (page - 1) * per_page
    query = query.order_by(
        # Urgent first
        EquipmentAlert.priority.desc(),
        EquipmentAlert.created_at.desc(),
    ).offset(offset).limit(per_page)

    result = await db.execute(query)
    items = result.scalars().all()

    return list(items), total


async def acknowledge_alert(
    db: AsyncSession,
    alert_id: int,
    staff_id: int,
    notes: Optional[str] = None,
) -> EquipmentAlert:
    """Acknowledge an alert."""
    result = await db.execute(
        select(EquipmentAlert).where(EquipmentAlert.id == alert_id)
    )
    alert = result.scalar_one_or_none()

    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )

    alert.status = "acknowledged"
    alert.acknowledged_by_id = staff_id
    alert.acknowledged_at = utc_now()
    if notes:
        alert.message = (alert.message or "") + f"\nAcknowledged: {notes}"

    await db.commit()
    await db.refresh(alert)
    return alert


async def resolve_alert(
    db: AsyncSession,
    alert_id: int,
    staff_id: int,
    resolution_notes: str,
) -> EquipmentAlert:
    """Resolve an alert."""
    result = await db.execute(
        select(EquipmentAlert).where(EquipmentAlert.id == alert_id)
    )
    alert = result.scalar_one_or_none()

    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert not found"
        )

    alert.status = "resolved"
    alert.resolved_by_id = staff_id
    alert.resolved_at = utc_now()
    alert.resolution_notes = resolution_notes

    await db.commit()
    await db.refresh(alert)
    return alert


async def create_overdue_alerts(
    db: AsyncSession,
) -> int:
    """Create alerts for overdue equipment (called by scheduled job)."""
    now = utc_now()
    alerts_created = 0

    # Find overdue checkouts
    overdue_result = await db.execute(
        select(EquipmentCheckout).where(
            EquipmentCheckout.status.in_(["active", "overdue"]),
            EquipmentCheckout.due_date < now,
        )
    )
    overdue_checkouts = overdue_result.scalars().all()

    for checkout in overdue_checkouts:
        # Update status
        checkout.status = "overdue"

        days_overdue = (now - checkout.due_date).days

        # Check for existing alert
        existing_result = await db.execute(
            select(EquipmentAlert).where(
                EquipmentAlert.checkout_id == checkout.id,
                EquipmentAlert.alert_type.in_(["overdue", "severely_overdue"]),
                EquipmentAlert.status.in_(["active", "acknowledged"]),
            )
        )
        existing_alert = existing_result.scalar_one_or_none()

        # Determine priority based on days overdue
        # Equipment overdue is more urgent than books
        if days_overdue >= 14:
            alert_type = "severely_overdue"
            priority = "urgent"
        elif days_overdue >= 7:
            alert_type = "overdue"
            priority = "high"
        elif days_overdue >= 3:
            alert_type = "overdue"
            priority = "medium"
        else:
            alert_type = "overdue"
            priority = "medium"

        equipment = await get_equipment(db, checkout.equipment_id)
        equipment_name = equipment.name if equipment else "Unknown equipment"

        if existing_alert:
            # Update existing alert
            existing_alert.days_overdue = days_overdue
            existing_alert.alert_type = alert_type
            existing_alert.priority = priority
            existing_alert.escalation_level = min(days_overdue // 7, 3)
            existing_alert.last_escalated_at = now
        else:
            # Create new alert
            alert = EquipmentAlert(
                alert_type=alert_type,
                priority=priority,
                status="active",
                equipment_id=checkout.equipment_id,
                checkout_id=checkout.id,
                user_id=checkout.user_id,
                title=f"Overdue equipment: {equipment_name}",
                message=f"Equipment {days_overdue} day(s) overdue. Patron should be contacted.",
                days_overdue=days_overdue,
            )
            db.add(alert)
            alerts_created += 1

    await db.commit()
    return alerts_created


