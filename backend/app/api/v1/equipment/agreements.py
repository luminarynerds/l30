"""Equipment agreement (sign, revoke) endpoints."""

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
    AgreementCreate, AgreementListResponse, AgreementResponse,
    AgreementSign, AgreementStatusResponse,
)

router = APIRouter()

@router.get("/agreements/my", response_model=AgreementStatusResponse)
async def get_my_agreement_status(
    equipment_type: Optional[EquipmentType] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check if current user has a valid equipment agreement."""
    has_agreement, agreement = await equipment_service.check_patron_agreement(
        db=db,
        user_id=current_user.id,
        equipment_type=equipment_type,
    )

    return AgreementStatusResponse(
        has_valid_agreement=has_agreement,
        agreement_id=agreement.id if agreement else None,
        signed_at=agreement.signed_at if agreement else None,
        valid_until=agreement.valid_until if agreement else None,
        equipment_types_covered=(
            agreement.equipment_types_covered.split(",")
            if agreement and agreement.equipment_types_covered
            else None
        ),
    )


@router.get("/agreements", response_model=AgreementStatusResponse)
async def get_my_agreements(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get current user's equipment agreements."""
    agreements_result = await db.execute(
        select(EquipmentAgreement).where(EquipmentAgreement.user_id == current_user.id)
    )
    agreements = agreements_result.scalars().all()
    return AgreementStatusResponse(
        has_agreement=len(agreements) > 0,
        agreement_count=len(agreements),
        agreements=[agreement for agreement in agreements],
        last_agreement=agreements[0] if agreements else None,
    )


@router.post("/agreements", response_model=AgreementResponse, status_code=status.HTTP_201_CREATED)
async def create_agreement(
    agreement_in: AgreementCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create or get pending equipment agreement."""
    # Determine patron ID
    patron_id = current_user.id
    if agreement_in.patron_id and is_staff_or_admin(current_user):
        patron_id = agreement_in.patron_id

    agreement = await equipment_service.get_or_create_agreement(
        db=db,
        user_id=patron_id,
        equipment_types=agreement_in.equipment_types_covered,
    )

    patron = await db.get(User, agreement.user_id)

    return AgreementResponse(
        id=agreement.id,
        user_id=agreement.user_id,
        agreement_version=agreement.agreement_version,
        status=agreement.status,
        agreement_text=agreement.agreement_text,
        signature=agreement.signature,
        signed_at=agreement.signed_at,
        valid_from=agreement.valid_from,
        valid_until=agreement.valid_until,
        equipment_types_covered=agreement.equipment_types_covered,
        is_valid=agreement.is_valid,
        created_at=agreement.created_at,
        updated_at=agreement.updated_at,
        patron_name=patron.full_name if patron else None,
        patron_email=patron.email if patron else None,
    )


@router.get("/agreements/{agreement_id}/sign", response_model=AgreementResponse)
async def check_agreement_signable(
    agreement_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check if an agreement can be signed."""
    agreement = await get_or_404(db, EquipmentAgreement, agreement_id, "Agreement not found")

    patron = await db.get(User, agreement.user_id)

    return AgreementResponse(
        id=agreement.id,
        user_id=agreement.user_id,
        agreement_version=agreement.agreement_version,
        status=agreement.status,
        agreement_text=agreement.agreement_text,
        signature=agreement.signature,
        signed_at=agreement.signed_at,
        valid_from=agreement.valid_from,
        valid_until=agreement.valid_until,
        equipment_types_covered=agreement.equipment_types_covered,
        is_valid=agreement.is_valid,
        created_at=agreement.created_at,
        updated_at=agreement.updated_at,
        patron_name=patron.full_name if patron else None,
        patron_email=patron.email if patron else None,
    )


@router.post("/agreements/{agreement_id}/sign", response_model=AgreementResponse)
async def sign_agreement(
    agreement_id: int,
    sign_in: AgreementSign,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Sign equipment agreement."""
    # Get client IP for audit trail
    client_ip = request.client.host if request.client else None

    agreement = await equipment_service.sign_agreement(
        db=db,
        agreement_id=agreement_id,
        user_id=current_user.id,
        signature=sign_in.signature,
        ip_address=client_ip,
    )

    patron = await db.get(User, agreement.user_id)

    return AgreementResponse(
        id=agreement.id,
        user_id=agreement.user_id,
        agreement_version=agreement.agreement_version,
        status=agreement.status,
        agreement_text=agreement.agreement_text,
        signature=agreement.signature,
        signed_at=agreement.signed_at,
        valid_from=agreement.valid_from,
        valid_until=agreement.valid_until,
        equipment_types_covered=agreement.equipment_types_covered,
        is_valid=agreement.is_valid,
        created_at=agreement.created_at,
        updated_at=agreement.updated_at,
        patron_name=patron.full_name if patron else None,
        patron_email=patron.email if patron else None,
    )


@router.get("/agreements/{agreement_id}/revoke", response_model=AgreementResponse)
async def check_agreement_revocable(
    agreement_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Check if an agreement can be revoked."""
    agreement = await get_or_404(db, EquipmentAgreement, agreement_id, "Agreement not found")

    patron = await db.get(User, agreement.user_id)

    return AgreementResponse(
        id=agreement.id,
        user_id=agreement.user_id,
        agreement_version=agreement.agreement_version,
        status=agreement.status,
        agreement_text=agreement.agreement_text,
        signature=agreement.signature,
        signed_at=agreement.signed_at,
        valid_from=agreement.valid_from,
        valid_until=agreement.valid_until,
        equipment_types_covered=agreement.equipment_types_covered,
        is_valid=agreement.is_valid,
        created_at=agreement.created_at,
        updated_at=agreement.updated_at,
        patron_name=patron.full_name if patron else None,
        patron_email=patron.email if patron else None,
    )


@router.post("/agreements/{agreement_id}/revoke", response_model=AgreementResponse)
async def revoke_agreement(
    agreement_id: int,
    reason: str = Query(..., min_length=1),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Revoke equipment agreement. Staff only."""
    agreement = await equipment_service.revoke_agreement(
        db=db,
        agreement_id=agreement_id,
        revoked_by_id=current_user.id,
        reason=reason,
    )

    patron = await db.get(User, agreement.user_id)

    return AgreementResponse(
        id=agreement.id,
        user_id=agreement.user_id,
        agreement_version=agreement.agreement_version,
        status=agreement.status,
        agreement_text=agreement.agreement_text,
        signature=agreement.signature,
        signed_at=agreement.signed_at,
        valid_from=agreement.valid_from,
        valid_until=agreement.valid_until,
        equipment_types_covered=agreement.equipment_types_covered,
        is_valid=agreement.is_valid,
        created_at=agreement.created_at,
        updated_at=agreement.updated_at,
        patron_name=patron.full_name if patron else None,
        patron_email=patron.email if patron else None,
    )


@router.get("/agreements/patron/{patron_id}", response_model=AgreementStatusResponse)
async def get_patron_agreement_status(
    patron_id: int,
    equipment_type: Optional[EquipmentType] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Check patron's equipment agreement status. Staff only."""
    has_agreement, agreement = await equipment_service.check_patron_agreement(
        db=db,
        user_id=patron_id,
        equipment_type=equipment_type,
    )

    return AgreementStatusResponse(
        has_valid_agreement=has_agreement,
        agreement_id=agreement.id if agreement else None,
        signed_at=agreement.signed_at if agreement else None,
        valid_until=agreement.valid_until if agreement else None,
        equipment_types_covered=(
            agreement.equipment_types_covered.split(",")
            if agreement and agreement.equipment_types_covered
            else None
        ),
    )


