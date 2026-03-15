"""Equipment checkout, return, and renewal endpoints."""

import math
from datetime import date
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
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
    EquipmentCheckoutCreate, EquipmentCheckoutListResponse,
    EquipmentCheckoutResponse, EquipmentCheckoutReturn,
)

router = APIRouter()

@router.post("/checkout", response_model=EquipmentCheckoutResponse, status_code=status.HTTP_201_CREATED)
async def checkout_equipment(
    checkout_in: EquipmentCheckoutCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check out equipment. Patrons checkout for themselves, staff can checkout for patrons."""
    # Determine patron ID
    patron_id = current_user.id
    staff_id = None

    if checkout_in.patron_id and is_staff_or_admin(current_user):
        patron_id = checkout_in.patron_id
        staff_id = current_user.id
    elif checkout_in.patron_id and checkout_in.patron_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot checkout equipment for another patron"
        )

    checkout = await equipment_service.checkout_equipment(
        db=db,
        equipment_id=checkout_in.equipment_id,
        patron_id=patron_id,
        staff_id=staff_id,
        notes=checkout_in.checkout_notes,
        deposit_collected=checkout_in.deposit_collected,
    )

    # Get equipment details for response
    equipment = await equipment_service.get_equipment(db, checkout.equipment_id)

    return EquipmentCheckoutResponse(
        id=checkout.id,
        equipment_id=checkout.equipment_id,
        user_id=checkout.user_id,
        status=checkout.status,
        checked_out_at=checkout.checked_out_at,
        due_date=checkout.due_date,
        returned_at=checkout.returned_at,
        renewal_count=checkout.renewal_count,
        condition_at_checkout=checkout.condition_at_checkout,
        condition_at_return=checkout.condition_at_return,
        checkout_notes=checkout.checkout_notes,
        return_notes=checkout.return_notes,
        fine_amount=checkout.fine_amount,
        fine_paid=checkout.fine_paid,
        deposit_amount=checkout.deposit_amount,
        deposit_collected=checkout.deposit_collected,
        deposit_refunded=checkout.deposit_refunded,
        deposit_refund_amount=checkout.deposit_refund_amount,
        deposit_deduction_reason=checkout.deposit_deduction_reason,
        equipment_name=equipment.name if equipment else None,
        equipment_type=equipment.equipment_type if equipment else None,
        equipment_barcode=equipment.barcode if equipment else None,
        return_instructions=equipment.return_instructions if equipment else None,
        included_accessories=equipment.included_accessories if equipment else None,
    )


@router.get("/return/{checkout_id}", response_model=EquipmentCheckoutResponse)
@router.post("/return/{checkout_id}", response_model=EquipmentCheckoutResponse)
async def return_equipment(
    checkout_id: int,
    return_in: EquipmentCheckoutReturn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Return checked out equipment. Staff only - requires condition inspection."""
    checkout = await equipment_service.return_equipment(
        db=db,
        checkout_id=checkout_id,
        condition_at_return=return_in.condition_at_return,
        staff_id=current_user.id,
        notes=return_in.return_notes,
        refund_deposit=return_in.refund_deposit,
        deposit_deduction_amount=return_in.deposit_deduction_amount,
        deposit_deduction_reason=return_in.deposit_deduction_reason,
    )

    equipment = await equipment_service.get_equipment(db, checkout.equipment_id)

    return EquipmentCheckoutResponse(
        id=checkout.id,
        equipment_id=checkout.equipment_id,
        user_id=checkout.user_id,
        status=checkout.status,
        checked_out_at=checkout.checked_out_at,
        due_date=checkout.due_date,
        returned_at=checkout.returned_at,
        renewal_count=checkout.renewal_count,
        condition_at_checkout=checkout.condition_at_checkout,
        condition_at_return=checkout.condition_at_return,
        checkout_notes=checkout.checkout_notes,
        return_notes=checkout.return_notes,
        fine_amount=checkout.fine_amount,
        fine_paid=checkout.fine_paid,
        deposit_amount=checkout.deposit_amount,
        deposit_collected=checkout.deposit_collected,
        deposit_refunded=checkout.deposit_refunded,
        deposit_refund_amount=checkout.deposit_refund_amount,
        deposit_deduction_reason=checkout.deposit_deduction_reason,
        equipment_name=equipment.name if equipment else None,
        equipment_type=equipment.equipment_type if equipment else None,
        equipment_barcode=equipment.barcode if equipment else None,
        return_instructions=equipment.return_instructions if equipment else None,
        included_accessories=equipment.included_accessories if equipment else None,
    )


@router.get("/return/barcode/{barcode}", response_model=EquipmentCheckoutResponse)
@router.post("/return/barcode/{barcode}", response_model=EquipmentCheckoutResponse)
async def return_equipment_by_barcode(
    barcode: str,
    return_in: EquipmentCheckoutReturn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Return equipment by scanning barcode. Staff only."""
    checkout = await equipment_service.return_equipment_by_barcode(
        db=db,
        barcode=barcode,
        condition_at_return=return_in.condition_at_return,
        staff_id=current_user.id,
        notes=return_in.return_notes,
        refund_deposit=return_in.refund_deposit,
        deposit_deduction_amount=return_in.deposit_deduction_amount,
        deposit_deduction_reason=return_in.deposit_deduction_reason,
    )

    equipment = await equipment_service.get_equipment(db, checkout.equipment_id)

    return EquipmentCheckoutResponse(
        id=checkout.id,
        equipment_id=checkout.equipment_id,
        user_id=checkout.user_id,
        status=checkout.status,
        checked_out_at=checkout.checked_out_at,
        due_date=checkout.due_date,
        returned_at=checkout.returned_at,
        renewal_count=checkout.renewal_count,
        condition_at_checkout=checkout.condition_at_checkout,
        condition_at_return=checkout.condition_at_return,
        checkout_notes=checkout.checkout_notes,
        return_notes=checkout.return_notes,
        fine_amount=checkout.fine_amount,
        fine_paid=checkout.fine_paid,
        deposit_amount=checkout.deposit_amount,
        deposit_collected=checkout.deposit_collected,
        deposit_refunded=checkout.deposit_refunded,
        deposit_refund_amount=checkout.deposit_refund_amount,
        deposit_deduction_reason=checkout.deposit_deduction_reason,
        equipment_name=equipment.name if equipment else None,
        equipment_type=equipment.equipment_type if equipment else None,
        equipment_barcode=equipment.barcode if equipment else None,
        return_instructions=equipment.return_instructions if equipment else None,
        included_accessories=equipment.included_accessories if equipment else None,
    )


@router.get("/renew/{checkout_id}", response_model=EquipmentCheckoutResponse)
@router.post("/renew/{checkout_id}", response_model=EquipmentCheckoutResponse)
async def renew_equipment_checkout(
    checkout_id: int,
    notes: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Renew equipment checkout."""
    checkout = await equipment_service.renew_equipment_checkout(
        db=db,
        checkout_id=checkout_id,
        patron_id=current_user.id,
        notes=notes,
    )

    equipment = await equipment_service.get_equipment(db, checkout.equipment_id)

    return EquipmentCheckoutResponse(
        id=checkout.id,
        equipment_id=checkout.equipment_id,
        user_id=checkout.user_id,
        status=checkout.status,
        checked_out_at=checkout.checked_out_at,
        due_date=checkout.due_date,
        returned_at=checkout.returned_at,
        renewal_count=checkout.renewal_count,
        condition_at_checkout=checkout.condition_at_checkout,
        condition_at_return=checkout.condition_at_return,
        checkout_notes=checkout.checkout_notes,
        return_notes=checkout.return_notes,
        fine_amount=checkout.fine_amount,
        fine_paid=checkout.fine_paid,
        deposit_amount=checkout.deposit_amount,
        deposit_collected=checkout.deposit_collected,
        deposit_refunded=checkout.deposit_refunded,
        deposit_refund_amount=checkout.deposit_refund_amount,
        deposit_deduction_reason=checkout.deposit_deduction_reason,
        equipment_name=equipment.name if equipment else None,
        equipment_type=equipment.equipment_type if equipment else None,
        equipment_barcode=equipment.barcode if equipment else None,
        return_instructions=equipment.return_instructions if equipment else None,
        included_accessories=equipment.included_accessories if equipment else None,
    )


@router.get("/checkouts/my", response_model=EquipmentCheckoutListResponse)
async def get_my_equipment_checkouts(
    include_history: bool = Query(False),
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get current user's equipment checkouts."""
    checkouts, total = await equipment_service.get_patron_equipment_checkouts(
        db=db,
        patron_id=current_user.id,
        include_history=include_history,
        page=page,
        per_page=per_page,
    )

    items = []
    for checkout in checkouts:
        equipment = await equipment_service.get_equipment(db, checkout.equipment_id)
        items.append(EquipmentCheckoutResponse(
            id=checkout.id,
            equipment_id=checkout.equipment_id,
            user_id=checkout.user_id,
            status=checkout.status,
            checked_out_at=checkout.checked_out_at,
            due_date=checkout.due_date,
            returned_at=checkout.returned_at,
            renewal_count=checkout.renewal_count,
            condition_at_checkout=checkout.condition_at_checkout,
            condition_at_return=checkout.condition_at_return,
            checkout_notes=checkout.checkout_notes,
            return_notes=checkout.return_notes,
            fine_amount=checkout.fine_amount,
            fine_paid=checkout.fine_paid,
            deposit_amount=checkout.deposit_amount,
            deposit_collected=checkout.deposit_collected,
            deposit_refunded=checkout.deposit_refunded,
            deposit_refund_amount=checkout.deposit_refund_amount,
            deposit_deduction_reason=checkout.deposit_deduction_reason,
            equipment_name=equipment.name if equipment else None,
            equipment_type=equipment.equipment_type if equipment else None,
            equipment_barcode=equipment.barcode if equipment else None,
            return_instructions=equipment.return_instructions if equipment else None,
            included_accessories=equipment.included_accessories if equipment else None,
        ))

    return EquipmentCheckoutListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=math.ceil(total / per_page) if total > 0 else 0,
    )


@router.get("/checkouts/patron/{patron_id}", response_model=EquipmentCheckoutListResponse)
async def get_patron_equipment_checkouts(
    patron_id: int,
    include_history: bool = Query(False),
    page: int = Query(1, ge=1),
    per_page: int = Query(PaginationDefaults.DEFAULT_PAGE_SIZE, ge=1, le=PaginationDefaults.MAX_PAGE_SIZE),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get patron's equipment checkouts. Staff only."""
    checkouts, total = await equipment_service.get_patron_equipment_checkouts(
        db=db,
        patron_id=patron_id,
        include_history=include_history,
        page=page,
        per_page=per_page,
    )

    items = []
    for checkout in checkouts:
        equipment = await equipment_service.get_equipment(db, checkout.equipment_id)
        patron = await db.get(User, checkout.user_id)
        items.append(EquipmentCheckoutResponse(
            id=checkout.id,
            equipment_id=checkout.equipment_id,
            user_id=checkout.user_id,
            status=checkout.status,
            checked_out_at=checkout.checked_out_at,
            due_date=checkout.due_date,
            returned_at=checkout.returned_at,
            renewal_count=checkout.renewal_count,
            condition_at_checkout=checkout.condition_at_checkout,
            condition_at_return=checkout.condition_at_return,
            checkout_notes=checkout.checkout_notes,
            return_notes=checkout.return_notes,
            fine_amount=checkout.fine_amount,
            fine_paid=checkout.fine_paid,
            deposit_amount=checkout.deposit_amount,
            deposit_collected=checkout.deposit_collected,
            deposit_refunded=checkout.deposit_refunded,
            deposit_refund_amount=checkout.deposit_refund_amount,
            deposit_deduction_reason=checkout.deposit_deduction_reason,
            equipment_name=equipment.name if equipment else None,
            equipment_type=equipment.equipment_type if equipment else None,
            equipment_barcode=equipment.barcode if equipment else None,
            return_instructions=equipment.return_instructions if equipment else None,
            included_accessories=equipment.included_accessories if equipment else None,
            patron_name=patron.full_name if patron else None,
            patron_email=patron.email if patron else None,
        ))

    return EquipmentCheckoutListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=math.ceil(total / per_page) if total > 0 else 0,
    )


