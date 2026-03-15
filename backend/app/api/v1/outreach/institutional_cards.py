"""Institutional card and checkout management endpoints."""

import hashlib
import logging
import secrets
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.logging import get_logger
from ....models.outreach import (
    OutreachPartner, InstitutionalCard, InstitutionalCheckout,
    InstitutionalCardStatus,
)
from ....models.user import User, UserRole
from ....models.inventory import ItemCopy
from ....models.catalog import CatalogItem
from ....models.circulation import Checkout, CheckoutStatus
from ....schemas.outreach import (
    InstitutionalCardCreate, InstitutionalCardUpdate, InstitutionalCardResponse,
    InstitutionalCardListResponse, InstitutionalCheckoutCreate, InstitutionalCheckoutResponse,
)
from ..auth import get_current_user
from .common import require_staff

logger = get_logger(__name__)

router = APIRouter()

@router.post("/institutional-cards", response_model=InstitutionalCardResponse, status_code=status.HTTP_201_CREATED)
async def create_institutional_card(
    card_data: InstitutionalCardCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Create a new institutional library card."""
    # Verify partner exists
    partner_query = select(OutreachPartner).where(OutreachPartner.id == card_data.partner_id)
    partner = (await db.execute(partner_query)).scalar_one_or_none()
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")

    # Generate unique card number
    card_number = f"INST-{secrets.token_hex(6).upper()}"

    # Hash PIN if provided
    pin_hash = None
    if card_data.requires_pin and card_data.pin:
        pin_hash = hashlib.sha256(card_data.pin.encode()).hexdigest()

    card = InstitutionalCard(
        partner_id=card_data.partner_id,
        card_number=card_number,
        card_name=card_data.card_name,
        authorized_users=card_data.authorized_users,
        requires_pin=card_data.requires_pin,
        pin_hash=pin_hash,
        checkout_limit=card_data.checkout_limit,
        hold_limit=card_data.hold_limit,
        loan_period_days=card_data.loan_period_days,
        renewal_limit=card_data.renewal_limit,
        exempt_from_fines=card_data.exempt_from_fines,
        fine_cap=card_data.fine_cap,
        deposit_required=card_data.deposit_required,
        deposit_amount=card_data.deposit_amount,
        issued_date=date.today(),
        expiry_date=card_data.expiry_date,
        notes=card_data.notes,
        issued_by_id=current_user.id,
        status=InstitutionalCardStatus.ACTIVE.value
    )
    db.add(card)
    await db.commit()
    await db.refresh(card)

    logger.info(f"Created institutional card: {card.card_number}",
                extra={"card_id": card.id, "partner_id": card_data.partner_id})

    response = InstitutionalCardResponse.model_validate(card)
    response.partner_name = partner.name
    return response


@router.get("/institutional-cards", response_model=InstitutionalCardListResponse)
async def list_institutional_cards(
    partner_id: Optional[int] = None,
    status: Optional[InstitutionalCardStatus] = None,
    limit: int = Query(default=50, le=200),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """List institutional cards with filtering."""
    query = select(InstitutionalCard).options(
        selectinload(InstitutionalCard.partner)
    )

    if partner_id:
        query = query.where(InstitutionalCard.partner_id == partner_id)
    if status:
        query = query.where(InstitutionalCard.status == status.value)

    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar() or 0

    query = query.order_by(InstitutionalCard.card_name).offset(offset).limit(limit)
    result = await db.execute(query)
    cards = result.scalars().all()

    card_responses = []
    for c in cards:
        response = InstitutionalCardResponse.model_validate(c)
        response.partner_name = c.partner.name if c.partner else None
        card_responses.append(response)

    return InstitutionalCardListResponse(
        cards=card_responses,
        total=total,
        limit=limit,
        offset=offset
    )


@router.get("/institutional-cards/{card_id}", response_model=InstitutionalCardResponse)
async def get_institutional_card(
    card_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Get details of an institutional card."""
    query = select(InstitutionalCard).options(
        selectinload(InstitutionalCard.partner)
    ).where(InstitutionalCard.id == card_id)

    result = await db.execute(query)
    card = result.scalar_one_or_none()

    if not card:
        raise HTTPException(status_code=404, detail="Institutional card not found")

    response = InstitutionalCardResponse.model_validate(card)
    response.partner_name = card.partner.name if card.partner else None
    return response


@router.patch("/institutional-cards/{card_id}", response_model=InstitutionalCardResponse)
async def update_institutional_card(
    card_id: int,
    update_data: InstitutionalCardUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Update an institutional card."""
    query = select(InstitutionalCard).options(
        selectinload(InstitutionalCard.partner)
    ).where(InstitutionalCard.id == card_id)
    result = await db.execute(query)
    card = result.scalar_one_or_none()

    if not card:
        raise HTTPException(status_code=404, detail="Institutional card not found")

    update_dict = update_data.model_dump(exclude_unset=True, exclude={"new_pin"})

    # Handle PIN update
    if update_data.new_pin:
        update_dict["pin_hash"] = hashlib.sha256(update_data.new_pin.encode()).hexdigest()

    # Handle status enum
    if "status" in update_dict and update_dict["status"]:
        update_dict["status"] = update_dict["status"].value

    for field, value in update_dict.items():
        setattr(card, field, value)

    await db.commit()
    await db.refresh(card)

    response = InstitutionalCardResponse.model_validate(card)
    response.partner_name = card.partner.name if card.partner else None
    return response


@router.post("/institutional-cards/{card_id}/checkout", response_model=InstitutionalCheckoutResponse)
async def institutional_checkout(
    card_id: int,
    checkout_data: InstitutionalCheckoutCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Check out an item using an institutional card."""
    # Get the card
    card_query = select(InstitutionalCard).where(InstitutionalCard.id == card_id)
    card = (await db.execute(card_query)).scalar_one_or_none()

    if not card:
        raise HTTPException(status_code=404, detail="Institutional card not found")

    if card.status != InstitutionalCardStatus.ACTIVE.value:
        raise HTTPException(status_code=400, detail="Card is not active")

    # Verify PIN if required
    if card.requires_pin:
        if not checkout_data.pin:
            raise HTTPException(status_code=400, detail="PIN is required")
        if hashlib.sha256(checkout_data.pin.encode()).hexdigest() != card.pin_hash:
            raise HTTPException(status_code=400, detail="Invalid PIN")

    # Check checkout limit
    if card.current_checkouts >= card.checkout_limit:
        raise HTTPException(status_code=400, detail="Checkout limit reached")

    # Find the item by barcode
    item_query = select(ItemCopy).options(
        selectinload(ItemCopy.catalog_item)
    ).where(ItemCopy.barcode == checkout_data.barcode)
    item_copy = (await db.execute(item_query)).scalar_one_or_none()

    if not item_copy:
        raise HTTPException(status_code=404, detail="Item not found")

    # Calculate due date
    due_date = datetime.now() + timedelta(days=card.loan_period_days)

    # Create institutional checkout record
    inst_checkout = InstitutionalCheckout(
        card_id=card_id,
        item_copy_id=item_copy.id,
        barcode=checkout_data.barcode,
        title=item_copy.catalog_item.title if item_copy.catalog_item else None,
        checked_out_by_name=checkout_data.checked_out_by_name,
        checked_out_by_id=current_user.id,
        due_date=due_date,
        status="active"
    )
    db.add(inst_checkout)

    # Update card statistics
    card.current_checkouts += 1
    card.total_checkouts += 1

    await db.commit()
    await db.refresh(inst_checkout)

    logger.info(f"Institutional checkout: {checkout_data.barcode} on card {card.card_number}",
                extra={"card_id": card_id, "barcode": checkout_data.barcode})

    response = InstitutionalCheckoutResponse.model_validate(inst_checkout)
    response.card_number = card.card_number
    return response


@router.get("/institutional-cards/{card_id}/checkouts", response_model=list[InstitutionalCheckoutResponse])
async def list_institutional_checkouts(
    card_id: int,
    status: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """List checkouts for an institutional card."""
    query = select(InstitutionalCheckout).where(InstitutionalCheckout.card_id == card_id)

    if status:
        query = query.where(InstitutionalCheckout.status == status)

    query = query.order_by(InstitutionalCheckout.checked_out_at.desc())
    result = await db.execute(query)

    return result.scalars().all()


