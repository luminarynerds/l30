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





async def checkout_equipment(
    db: AsyncSession,
    equipment_id: int,
    patron_id: int,
    staff_id: Optional[int] = None,
    notes: Optional[str] = None,
    deposit_collected: bool = False,
) -> EquipmentCheckout:
    """Check out equipment to a patron."""
    # Lock equipment
    result = await db.execute(
        select(Equipment).where(Equipment.id == equipment_id).with_for_update()
    )
    equipment = result.scalar_one_or_none()

    if not equipment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Equipment not found"
        )

    # Check equipment availability
    if equipment.status != EquipmentStatus.AVAILABLE:
        # Check if there's a confirmed reservation for this patron
        reservation = await _get_active_reservation(db, equipment_id, patron_id)
        if not reservation or reservation.status != ReservationStatus.READY_FOR_PICKUP:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Equipment not available (status: {equipment.status})"
            )

    # Check patron exists and is active
    patron_result = await db.execute(select(User).where(User.id == patron_id))
    patron = patron_result.scalar_one_or_none()

    if not patron or not patron.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Patron not found or account is inactive"
        )

    # Check if agreement is required
    if equipment.requires_agreement:
        has_agreement, agreement = await check_patron_agreement(
            db, patron_id, equipment.equipment_type
        )
        if not has_agreement:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Equipment requires signed agreement before checkout. Please sign the equipment lending agreement first."
            )
    else:
        agreement = None

    # Check for existing active checkout
    existing = await db.execute(
        select(EquipmentCheckout).where(
            EquipmentCheckout.equipment_id == equipment_id,
            EquipmentCheckout.status == "active",
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Equipment is already checked out"
        )

    # Check patron's equipment checkout limit (default 3)
    active_count_result = await db.execute(
        select(func.count()).select_from(EquipmentCheckout).where(
            EquipmentCheckout.user_id == patron_id,
            EquipmentCheckout.status.in_(["active", "overdue"]),
        )
    )
    active_count = active_count_result.scalar() or 0
    max_equipment_checkouts = 3  # Could be made configurable

    if active_count >= max_equipment_checkouts:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Equipment checkout limit reached ({active_count}/{max_equipment_checkouts})"
        )

    # Check if deposit is required but not collected
    if equipment.deposit_required and not deposit_collected:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Deposit of ${equipment.deposit_amount} is required for this equipment. Please collect deposit before checkout."
        )

    # Create checkout with deposit tracking
    due_date = utc_now() + timedelta(days=equipment.max_checkout_days)
    checkout = EquipmentCheckout(
        equipment_id=equipment_id,
        user_id=patron_id,
        status="active",
        due_date=due_date,
        condition_at_checkout=equipment.condition,
        checkout_notes=notes,
        checked_out_by_id=staff_id,
        agreement_id=agreement.id if agreement else None,
        # Deposit tracking
        deposit_amount=equipment.deposit_amount if equipment.deposit_required else Decimal("0.00"),
        deposit_collected=deposit_collected and equipment.deposit_required,
        deposit_collected_at=utc_now() if (deposit_collected and equipment.deposit_required) else None,
    )
    db.add(checkout)

    # Update equipment status
    equipment.status = EquipmentStatus.CHECKED_OUT
    equipment.total_checkouts += 1

    # Update reservation if applicable
    reservation = await _get_active_reservation(db, equipment_id, patron_id)
    if reservation:
        reservation.status = ReservationStatus.CHECKED_OUT

    await db.commit()
    await db.refresh(checkout)
    return checkout


async def return_equipment(
    db: AsyncSession,
    checkout_id: int,
    condition_at_return: EquipmentCondition,
    staff_id: int,
    notes: Optional[str] = None,
    refund_deposit: bool = True,
    deposit_deduction_amount: Optional[Decimal] = None,
    deposit_deduction_reason: Optional[str] = None,
) -> EquipmentCheckout:
    """Return checked out equipment."""
    # Lock checkout
    result = await db.execute(
        select(EquipmentCheckout)
        .where(EquipmentCheckout.id == checkout_id)
        .with_for_update()
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Checkout not found"
        )

    if checkout.status not in ["active", "overdue"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot return checkout with status: {checkout.status}"
        )

    # Get equipment
    equipment = await get_equipment(db, checkout.equipment_id)
    if not equipment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Equipment not found"
        )

    # Calculate fine if overdue
    now = utc_now()
    if now > checkout.due_date:
        overdue_days = (now - checkout.due_date).days
        fine_amount = Decimal(overdue_days) * equipment.fine_per_day
        checkout.fine_amount = fine_amount

        # Create fine record
        fine = Fine(
            user_id=checkout.user_id,
            fine_type=FineType.overdue,
            status=FineStatus.unpaid,
            amount=fine_amount,
            description=f"Overdue equipment: {equipment.name} ({overdue_days} days)",
        )
        db.add(fine)

    # Record condition change if different
    if condition_at_return != checkout.condition_at_checkout:
        condition_log = EquipmentConditionLog(
            equipment_id=equipment.id,
            previous_condition=checkout.condition_at_checkout,
            new_condition=condition_at_return,
            change_reason="Return inspection",
            notes=notes,
            checkout_id=checkout_id,
            recorded_by_id=staff_id,
        )
        db.add(condition_log)
        equipment.condition = condition_at_return

    # Update checkout
    checkout.status = "returned"
    checkout.returned_at = now
    checkout.condition_at_return = condition_at_return
    checkout.return_notes = notes
    checkout.returned_to_id = staff_id

    # Process deposit refund if deposit was collected
    if checkout.deposit_collected and checkout.deposit_amount > Decimal("0"):
        if refund_deposit:
            # Calculate refund amount (full or partial)
            if deposit_deduction_amount and deposit_deduction_amount > Decimal("0"):
                refund_amount = max(Decimal("0"), checkout.deposit_amount - deposit_deduction_amount)
                checkout.deposit_deduction_reason = deposit_deduction_reason or "Deduction applied"
            else:
                refund_amount = checkout.deposit_amount

            checkout.deposit_refunded = True
            checkout.deposit_refunded_at = now
            checkout.deposit_refund_amount = refund_amount
        else:
            # No refund - full deposit kept (e.g., severe damage)
            checkout.deposit_refunded = False
            checkout.deposit_refund_amount = Decimal("0")
            checkout.deposit_deduction_reason = deposit_deduction_reason or "Deposit forfeited"

    # Process next reservation
    next_reservation = await _get_next_reservation(db, equipment.id)
    if next_reservation:
        equipment.status = EquipmentStatus.RESERVED
        next_reservation.status = ReservationStatus.READY_FOR_PICKUP
        next_reservation.notified_at = now
        next_reservation.pickup_deadline = now + timedelta(days=2)

        # Create alert for ready pickup
        alert = EquipmentAlert(
            alert_type="reservation_ready",
            priority="medium",
            status="active",
            equipment_id=equipment.id,
            reservation_id=next_reservation.id,
            user_id=next_reservation.user_id,
            title=f"Equipment ready for pickup: {equipment.name}",
            message=f"Your reserved equipment is ready. Please pick up by {next_reservation.pickup_deadline}",
        )
        db.add(alert)
    else:
        equipment.status = EquipmentStatus.AVAILABLE

    # Resolve any overdue alerts
    await _resolve_overdue_alerts(db, checkout_id)

    await db.commit()
    await db.refresh(checkout)
    return checkout


async def return_equipment_by_barcode(
    db: AsyncSession,
    barcode: str,
    condition_at_return: EquipmentCondition,
    staff_id: int,
    notes: Optional[str] = None,
    refund_deposit: bool = True,
    deposit_deduction_amount: Optional[Decimal] = None,
    deposit_deduction_reason: Optional[str] = None,
) -> EquipmentCheckout:
    """Return equipment by scanning barcode."""
    equipment = await get_equipment_by_barcode(db, barcode)
    if not equipment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Equipment not found"
        )

    # Find active checkout
    result = await db.execute(
        select(EquipmentCheckout).where(
            EquipmentCheckout.equipment_id == equipment.id,
            EquipmentCheckout.status.in_(["active", "overdue"]),
        )
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active checkout found for this equipment"
        )

    return await return_equipment(
        db, checkout.id, condition_at_return, staff_id, notes,
        refund_deposit, deposit_deduction_amount, deposit_deduction_reason
    )


async def renew_equipment_checkout(
    db: AsyncSession,
    checkout_id: int,
    patron_id: int,
    notes: Optional[str] = None,
) -> EquipmentCheckout:
    """Renew an equipment checkout."""
    result = await db.execute(
        select(EquipmentCheckout).where(
            EquipmentCheckout.id == checkout_id,
            EquipmentCheckout.user_id == patron_id,
        ).with_for_update()
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Checkout not found"
        )

    if checkout.status not in ["active", "overdue"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot renew this checkout"
        )

    # Get equipment
    equipment = await get_equipment(db, checkout.equipment_id)
    if not equipment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Equipment not found"
        )

    # Check renewal limit
    if checkout.renewal_count >= equipment.max_renewals:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Renewal limit reached ({checkout.renewal_count}/{equipment.max_renewals})"
        )

    # Check for pending reservations
    has_reservations = await _has_pending_reservations(db, equipment.id)
    if has_reservations:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot renew: equipment has pending reservations"
        )

    # Extend due date
    checkout.due_date = utc_now() + timedelta(days=equipment.max_checkout_days)
    checkout.renewal_count += 1
    checkout.last_renewed_at = utc_now()
    checkout.status = "active"

    if notes:
        checkout.checkout_notes = (checkout.checkout_notes or "") + f"\nRenewal: {notes}"

    await db.commit()
    await db.refresh(checkout)
    return checkout


async def get_patron_equipment_checkouts(
    db: AsyncSession,
    patron_id: int,
    include_history: bool = False,
    page: int = 1,
    per_page: int = 20,
) -> Tuple[list[EquipmentCheckout], int]:
    """Get patron's equipment checkouts."""
    query = select(EquipmentCheckout).where(EquipmentCheckout.user_id == patron_id)

    if not include_history:
        query = query.where(EquipmentCheckout.status.in_(["active", "overdue"]))

    # Count total
    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar() or 0

    # Paginate
    offset = (page - 1) * per_page
    query = query.order_by(EquipmentCheckout.checked_out_at.desc()).offset(offset).limit(per_page)

    result = await db.execute(query)
    items = result.scalars().all()

    return list(items), total


