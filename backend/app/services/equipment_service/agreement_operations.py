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





async def get_or_create_agreement(
    db: AsyncSession,
    user_id: int,
    equipment_types: Optional[list[EquipmentType]] = None,
) -> EquipmentAgreement:
    """Get existing pending/signed agreement or create new one."""
    # Check for existing valid agreement
    result = await db.execute(
        select(EquipmentAgreement).where(
            EquipmentAgreement.user_id == user_id,
            EquipmentAgreement.status.in_([AgreementStatus.PENDING, AgreementStatus.SIGNED]),
        ).order_by(EquipmentAgreement.created_at.desc())
    )
    existing = result.scalar_one_or_none()

    if existing and existing.status == AgreementStatus.SIGNED:
        # Check if still valid (ensure_utc handles naive datetimes from SQLite)
        if existing.valid_until and utc_now() > ensure_utc(existing.valid_until):
            existing.status = AgreementStatus.EXPIRED
            await db.commit()
        else:
            return existing

    if existing and existing.status == AgreementStatus.PENDING:
        return existing

    # Create new agreement
    types_covered = None
    if equipment_types:
        types_covered = ",".join([t.value for t in equipment_types])

    # Use type-specific template when a single equipment type is specified
    primary_type = equipment_types[0] if equipment_types and len(equipment_types) == 1 else None
    agreement_text = get_agreement_template(primary_type)

    agreement = EquipmentAgreement(
        user_id=user_id,
        agreement_text=agreement_text,
        status=AgreementStatus.PENDING,
        equipment_types_covered=types_covered,
    )
    db.add(agreement)
    await db.commit()
    await db.refresh(agreement)
    return agreement


async def sign_agreement(
    db: AsyncSession,
    agreement_id: int,
    user_id: int,
    signature: str,
    ip_address: Optional[str] = None,
) -> EquipmentAgreement:
    """Sign an equipment agreement."""
    result = await db.execute(
        select(EquipmentAgreement).where(
            EquipmentAgreement.id == agreement_id,
            EquipmentAgreement.user_id == user_id,
        ).with_for_update()
    )
    agreement = result.scalar_one_or_none()

    if not agreement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Agreement not found"
        )

    if agreement.status == AgreementStatus.SIGNED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Agreement already signed"
        )

    if agreement.status != AgreementStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot sign agreement with status: {agreement.status}"
        )

    agreement.signature = signature
    agreement.signed_at = utc_now()
    agreement.ip_address = ip_address
    agreement.status = AgreementStatus.SIGNED
    agreement.valid_from = utc_now()
    agreement.valid_until = utc_now() + timedelta(days=365)  # Valid for 1 year

    await db.commit()
    await db.refresh(agreement)
    return agreement


async def check_patron_agreement(
    db: AsyncSession,
    user_id: int,
    equipment_type: Optional[EquipmentType] = None,
) -> Tuple[bool, Optional[EquipmentAgreement]]:
    """Check if patron has a valid signed agreement."""
    query = select(EquipmentAgreement).where(
        EquipmentAgreement.user_id == user_id,
        EquipmentAgreement.status == AgreementStatus.SIGNED,
    )

    result = await db.execute(query)
    agreements = result.scalars().all()

    for agreement in agreements:
        # Check validity (ensure_utc handles naive datetimes from SQLite)
        if agreement.valid_until and utc_now() > ensure_utc(agreement.valid_until):
            agreement.status = AgreementStatus.EXPIRED
            continue

        # Check equipment type coverage
        if equipment_type and agreement.equipment_types_covered:
            covered_types = agreement.equipment_types_covered.split(",")
            if equipment_type.value not in covered_types:
                continue

        return True, agreement

    await db.commit()
    return False, None


async def revoke_agreement(
    db: AsyncSession,
    agreement_id: int,
    revoked_by_id: int,
    reason: str,
) -> EquipmentAgreement:
    """Revoke an equipment agreement."""
    result = await db.execute(
        select(EquipmentAgreement).where(EquipmentAgreement.id == agreement_id)
    )
    agreement = result.scalar_one_or_none()

    if not agreement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Agreement not found"
        )

    agreement.status = AgreementStatus.REVOKED
    agreement.revoked_at = utc_now()
    agreement.revoked_by_id = revoked_by_id
    agreement.revocation_reason = reason

    await db.commit()
    await db.refresh(agreement)
    return agreement


