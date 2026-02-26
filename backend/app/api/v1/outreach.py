"""
Outreach Program Tracking API endpoints.
Manages school/organization partnerships, visits, deposits,
institutional cards, and bulk checkouts.
"""

from datetime import date, datetime, timedelta
import hashlib
import secrets
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, and_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...core.logging import get_logger
from ...models.outreach import (
    OutreachPartner, OutreachPartnerContact, OutreachDeposit, DepositApplication,
    OutreachVisit, InstitutionalCard, InstitutionalCheckout,
    BulkCheckout, BulkCheckoutItem, OutreachStatistics,
    PartnerStatus, PartnerType, DepositStatus, VisitStatus,
    InstitutionalCardStatus, BulkCheckoutStatus
)
from ...models.user import User, UserRole
from ...models.inventory import ItemCopy
from ...models.catalog import CatalogItem
from ...models.circulation import Checkout, CheckoutStatus
from ...schemas.outreach import (
    OutreachPartnerCreate, OutreachPartnerUpdate, OutreachPartnerResponse,
    OutreachPartnerListResponse, OutreachPartnerSummary,
    OutreachPartnerContactCreate, OutreachPartnerContactResponse,
    OutreachDepositCreate, OutreachDepositRefund, OutreachDepositResponse,
    OutreachDepositListResponse, DepositApplicationCreate, DepositApplicationResponse,
    OutreachVisitCreate, OutreachVisitUpdate, OutreachVisitComplete,
    OutreachVisitCancel, OutreachVisitResponse, OutreachVisitListResponse,
    InstitutionalCardCreate, InstitutionalCardUpdate, InstitutionalCardResponse,
    InstitutionalCardListResponse, InstitutionalCheckoutCreate, InstitutionalCheckoutResponse,
    BulkCheckoutCreate, BulkCheckoutUpdate, BulkCheckoutResponse,
    BulkCheckoutListResponse, BulkCheckoutItemAdd, BulkCheckoutItemReturn,
    BulkCheckoutItemResponse,
    OutreachStatisticsResponse, OutreachDashboardResponse,
    OutreachReportRequest, OutreachReportResponse
)
from .auth import get_current_user

logger = get_logger(__name__)

router = APIRouter(prefix="/outreach", tags=["outreach"])


# =============================================================================
# Authorization Helpers
# =============================================================================

def require_staff(user: User = Depends(get_current_user)) -> User:
    """Require staff access."""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Staff access required")
    return user


# =============================================================================
# Outreach Partner Endpoints
# =============================================================================

@router.post("/partners", response_model=OutreachPartnerResponse, status_code=status.HTTP_201_CREATED)
async def create_partner(
    partner_data: OutreachPartnerCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Create a new outreach partner (school, organization, etc.)."""
    partner = OutreachPartner(
        **partner_data.model_dump(exclude={"school_level"}),
        school_level=partner_data.school_level.value if partner_data.school_level else None,
        created_by_id=current_user.id
    )
    db.add(partner)
    await db.commit()
    await db.refresh(partner)

    logger.info(f"Created outreach partner: {partner.name}", extra={"partner_id": partner.id})
    return partner


@router.get("/partners", response_model=OutreachPartnerListResponse)
async def list_partners(
    status: Optional[PartnerStatus] = None,
    partner_type: Optional[PartnerType] = None,
    search: Optional[str] = None,
    limit: int = Query(default=50, le=200),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """List outreach partners with optional filtering."""
    query = select(OutreachPartner)

    if status:
        query = query.where(OutreachPartner.status == status.value)
    if partner_type:
        query = query.where(OutreachPartner.partner_type == partner_type.value)
    if search:
        search_pattern = f"%{search}%"
        query = query.where(
            or_(
                OutreachPartner.name.ilike(search_pattern),
                OutreachPartner.city.ilike(search_pattern),
                OutreachPartner.primary_contact_name.ilike(search_pattern)
            )
        )

    # Get total count
    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar() or 0

    # Get paginated results
    query = query.order_by(OutreachPartner.name).offset(offset).limit(limit)
    result = await db.execute(query)
    partners = result.scalars().all()

    return OutreachPartnerListResponse(
        partners=[OutreachPartnerResponse.model_validate(p) for p in partners],
        total=total,
        limit=limit,
        offset=offset
    )


@router.get("/partners/{partner_id}", response_model=OutreachPartnerResponse)
async def get_partner(
    partner_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Get details of a specific outreach partner."""
    query = select(OutreachPartner).where(OutreachPartner.id == partner_id)
    result = await db.execute(query)
    partner = result.scalar_one_or_none()

    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")

    # Get related counts
    response = OutreachPartnerResponse.model_validate(partner)

    # Count active bulk checkouts
    bc_query = select(func.count()).select_from(BulkCheckout).where(
        BulkCheckout.partner_id == partner_id,
        BulkCheckout.status == BulkCheckoutStatus.ACTIVE.value
    )
    response.active_bulk_checkouts = (await db.execute(bc_query)).scalar() or 0

    # Count active institutional cards
    ic_query = select(func.count()).select_from(InstitutionalCard).where(
        InstitutionalCard.partner_id == partner_id,
        InstitutionalCard.status == InstitutionalCardStatus.ACTIVE.value
    )
    response.active_institutional_cards = (await db.execute(ic_query)).scalar() or 0

    # Count total visits
    visit_query = select(func.count()).select_from(OutreachVisit).where(
        OutreachVisit.partner_id == partner_id
    )
    response.total_visits = (await db.execute(visit_query)).scalar() or 0

    # Sum pending deposits
    deposit_query = select(func.sum(OutreachDeposit.amount - OutreachDeposit.amount_applied - OutreachDeposit.amount_refunded)).where(
        OutreachDeposit.partner_id == partner_id,
        OutreachDeposit.status == DepositStatus.HELD.value
    )
    response.pending_deposits = (await db.execute(deposit_query)).scalar() or 0.0

    return response


@router.patch("/partners/{partner_id}", response_model=OutreachPartnerResponse)
async def update_partner(
    partner_id: int,
    update_data: OutreachPartnerUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Update an outreach partner."""
    query = select(OutreachPartner).where(OutreachPartner.id == partner_id)
    result = await db.execute(query)
    partner = result.scalar_one_or_none()

    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")

    update_dict = update_data.model_dump(exclude_unset=True, exclude={"school_level"})
    if update_data.school_level is not None:
        update_dict["school_level"] = update_data.school_level.value

    for field, value in update_dict.items():
        setattr(partner, field, value)

    await db.commit()
    await db.refresh(partner)

    logger.info(f"Updated outreach partner: {partner.name}", extra={"partner_id": partner_id})
    return partner


@router.delete("/partners/{partner_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_partner(
    partner_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Delete an outreach partner (soft delete by setting status to terminated)."""
    query = select(OutreachPartner).where(OutreachPartner.id == partner_id)
    result = await db.execute(query)
    partner = result.scalar_one_or_none()

    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")

    partner.status = PartnerStatus.TERMINATED.value
    await db.commit()

    logger.info(f"Terminated outreach partner: {partner.name}", extra={"partner_id": partner_id})


# Partner Contacts
@router.post("/partners/{partner_id}/contacts", response_model=OutreachPartnerContactResponse, status_code=status.HTTP_201_CREATED)
async def add_partner_contact(
    partner_id: int,
    contact_data: OutreachPartnerContactCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Add a contact to an outreach partner."""
    # Verify partner exists
    partner_query = select(OutreachPartner).where(OutreachPartner.id == partner_id)
    partner = (await db.execute(partner_query)).scalar_one_or_none()
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")

    contact = OutreachPartnerContact(
        partner_id=partner_id,
        **contact_data.model_dump()
    )
    db.add(contact)
    await db.commit()
    await db.refresh(contact)

    return contact


@router.get("/partners/{partner_id}/contacts", response_model=list[OutreachPartnerContactResponse])
async def list_partner_contacts(
    partner_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """List all contacts for a partner."""
    query = select(OutreachPartnerContact).where(
        OutreachPartnerContact.partner_id == partner_id
    ).order_by(OutreachPartnerContact.is_primary.desc(), OutreachPartnerContact.name)

    result = await db.execute(query)
    return result.scalars().all()


# =============================================================================
# Deposit Management Endpoints
# =============================================================================

@router.post("/deposits", response_model=OutreachDepositResponse, status_code=status.HTTP_201_CREATED)
async def collect_deposit(
    deposit_data: OutreachDepositCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Collect a new deposit from a partner."""
    # Verify partner exists
    partner_query = select(OutreachPartner).where(OutreachPartner.id == deposit_data.partner_id)
    partner = (await db.execute(partner_query)).scalar_one_or_none()
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")

    # Generate receipt number
    receipt_number = f"DEP-{datetime.now().strftime('%Y%m%d')}-{secrets.token_hex(4).upper()}"

    deposit = OutreachDeposit(
        **deposit_data.model_dump(),
        receipt_number=receipt_number,
        collected_by_id=current_user.id,
        status=DepositStatus.HELD.value
    )
    db.add(deposit)
    await db.commit()
    await db.refresh(deposit)

    logger.info(f"Collected deposit ${deposit.amount} from partner {partner.name}",
                extra={"deposit_id": deposit.id, "partner_id": deposit_data.partner_id})

    # Build response with partner name
    response = OutreachDepositResponse.model_validate(deposit)
    response.partner_name = partner.name
    response.amount_remaining = deposit.amount - deposit.amount_applied - deposit.amount_refunded
    return response


@router.get("/deposits", response_model=OutreachDepositListResponse)
async def list_deposits(
    partner_id: Optional[int] = None,
    status: Optional[DepositStatus] = None,
    limit: int = Query(default=50, le=200),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """List deposits with optional filtering."""
    query = select(OutreachDeposit).options(
        selectinload(OutreachDeposit.partner)
    )

    if partner_id:
        query = query.where(OutreachDeposit.partner_id == partner_id)
    if status:
        query = query.where(OutreachDeposit.status == status.value)

    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar() or 0

    query = query.order_by(OutreachDeposit.collected_date.desc()).offset(offset).limit(limit)
    result = await db.execute(query)
    deposits = result.scalars().all()

    deposit_responses = []
    for d in deposits:
        response = OutreachDepositResponse.model_validate(d)
        response.partner_name = d.partner.name if d.partner else None
        response.amount_remaining = d.amount - d.amount_applied - d.amount_refunded
        deposit_responses.append(response)

    return OutreachDepositListResponse(
        deposits=deposit_responses,
        total=total,
        limit=limit,
        offset=offset
    )


@router.post("/deposits/{deposit_id}/refund", response_model=OutreachDepositResponse)
async def refund_deposit(
    deposit_id: int,
    refund_data: OutreachDepositRefund,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Refund all or part of a deposit."""
    query = select(OutreachDeposit).options(
        selectinload(OutreachDeposit.partner)
    ).where(OutreachDeposit.id == deposit_id)
    result = await db.execute(query)
    deposit = result.scalar_one_or_none()

    if not deposit:
        raise HTTPException(status_code=404, detail="Deposit not found")

    available = deposit.amount - deposit.amount_applied - deposit.amount_refunded
    if refund_data.refund_amount > available:
        raise HTTPException(
            status_code=400,
            detail=f"Refund amount exceeds available balance of ${available:.2f}"
        )

    deposit.amount_refunded += refund_data.refund_amount
    deposit.refund_reason = refund_data.refund_reason
    deposit.refund_date = date.today()
    deposit.refunded_by_id = current_user.id

    # Update status
    remaining = deposit.amount - deposit.amount_applied - deposit.amount_refunded
    if remaining <= 0:
        deposit.status = DepositStatus.REFUNDED.value

    await db.commit()
    await db.refresh(deposit)

    logger.info(f"Refunded ${refund_data.refund_amount} from deposit {deposit_id}",
                extra={"deposit_id": deposit_id})

    response = OutreachDepositResponse.model_validate(deposit)
    response.partner_name = deposit.partner.name if deposit.partner else None
    response.amount_remaining = remaining
    return response


@router.post("/deposits/{deposit_id}/apply", response_model=DepositApplicationResponse)
async def apply_deposit(
    deposit_id: int,
    application_data: DepositApplicationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Apply deposit funds to fines or fees."""
    query = select(OutreachDeposit).where(OutreachDeposit.id == deposit_id)
    result = await db.execute(query)
    deposit = result.scalar_one_or_none()

    if not deposit:
        raise HTTPException(status_code=404, detail="Deposit not found")

    available = deposit.amount - deposit.amount_applied - deposit.amount_refunded
    if application_data.amount > available:
        raise HTTPException(
            status_code=400,
            detail=f"Application amount exceeds available balance of ${available:.2f}"
        )

    application = DepositApplication(
        deposit_id=deposit_id,
        amount=application_data.amount,
        reason=application_data.reason,
        fine_id=application_data.fine_id,
        bulk_checkout_id=application_data.bulk_checkout_id,
        applied_by_id=current_user.id,
        notes=application_data.notes
    )
    db.add(application)

    deposit.amount_applied += application_data.amount
    remaining = deposit.amount - deposit.amount_applied - deposit.amount_refunded
    if remaining <= 0:
        deposit.status = DepositStatus.FULLY_APPLIED.value
    else:
        deposit.status = DepositStatus.PARTIALLY_APPLIED.value

    await db.commit()
    await db.refresh(application)

    logger.info(f"Applied ${application_data.amount} from deposit {deposit_id}",
                extra={"deposit_id": deposit_id, "application_id": application.id})

    return application


# =============================================================================
# Outreach Visit Endpoints
# =============================================================================

@router.post("/visits", response_model=OutreachVisitResponse, status_code=status.HTTP_201_CREATED)
async def schedule_visit(
    visit_data: OutreachVisitCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Schedule a new outreach visit."""
    # Verify partner exists
    partner_query = select(OutreachPartner).where(OutreachPartner.id == visit_data.partner_id)
    partner = (await db.execute(partner_query)).scalar_one_or_none()
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")

    visit = OutreachVisit(
        **visit_data.model_dump(),
        status=VisitStatus.SCHEDULED.value,
        created_by_id=current_user.id
    )
    db.add(visit)
    await db.commit()
    await db.refresh(visit)

    logger.info(f"Scheduled outreach visit: {visit.title}",
                extra={"visit_id": visit.id, "partner_id": visit_data.partner_id})

    response = OutreachVisitResponse.model_validate(visit)
    response.partner_name = partner.name
    return response


@router.get("/visits", response_model=OutreachVisitListResponse)
async def list_visits(
    partner_id: Optional[int] = None,
    status: Optional[VisitStatus] = None,
    visit_type: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    lead_staff_id: Optional[int] = None,
    limit: int = Query(default=50, le=200),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """List outreach visits with filtering options."""
    query = select(OutreachVisit).options(
        selectinload(OutreachVisit.partner),
        selectinload(OutreachVisit.lead_staff)
    )

    if partner_id:
        query = query.where(OutreachVisit.partner_id == partner_id)
    if status:
        query = query.where(OutreachVisit.status == status.value)
    if visit_type:
        query = query.where(OutreachVisit.visit_type == visit_type)
    if start_date:
        query = query.where(OutreachVisit.scheduled_date >= start_date)
    if end_date:
        query = query.where(OutreachVisit.scheduled_date <= end_date)
    if lead_staff_id:
        query = query.where(OutreachVisit.lead_staff_id == lead_staff_id)

    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar() or 0

    query = query.order_by(OutreachVisit.scheduled_date.desc()).offset(offset).limit(limit)
    result = await db.execute(query)
    visits = result.scalars().all()

    visit_responses = []
    for v in visits:
        response = OutreachVisitResponse.model_validate(v)
        response.partner_name = v.partner.name if v.partner else None
        response.lead_staff_name = v.lead_staff.display_name if v.lead_staff else None
        visit_responses.append(response)

    return OutreachVisitListResponse(
        visits=visit_responses,
        total=total,
        limit=limit,
        offset=offset
    )


@router.get("/visits/{visit_id}", response_model=OutreachVisitResponse)
async def get_visit(
    visit_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Get details of a specific outreach visit."""
    query = select(OutreachVisit).options(
        selectinload(OutreachVisit.partner),
        selectinload(OutreachVisit.lead_staff)
    ).where(OutreachVisit.id == visit_id)

    result = await db.execute(query)
    visit = result.scalar_one_or_none()

    if not visit:
        raise HTTPException(status_code=404, detail="Visit not found")

    response = OutreachVisitResponse.model_validate(visit)
    response.partner_name = visit.partner.name if visit.partner else None
    response.lead_staff_name = visit.lead_staff.display_name if visit.lead_staff else None
    return response


@router.patch("/visits/{visit_id}", response_model=OutreachVisitResponse)
async def update_visit(
    visit_id: int,
    update_data: OutreachVisitUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Update an outreach visit."""
    query = select(OutreachVisit).options(
        selectinload(OutreachVisit.partner)
    ).where(OutreachVisit.id == visit_id)
    result = await db.execute(query)
    visit = result.scalar_one_or_none()

    if not visit:
        raise HTTPException(status_code=404, detail="Visit not found")

    update_dict = update_data.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        if field == "status" and value:
            setattr(visit, field, value.value)
        else:
            setattr(visit, field, value)

    await db.commit()
    await db.refresh(visit)

    response = OutreachVisitResponse.model_validate(visit)
    response.partner_name = visit.partner.name if visit.partner else None
    return response


@router.get("/visits/{visit_id}/complete", response_model=OutreachVisitResponse)
@router.post("/visits/{visit_id}/complete", response_model=OutreachVisitResponse)
async def complete_visit(
    visit_id: int,
    completion_data: OutreachVisitComplete,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Mark a visit as completed with outcome data."""
    query = select(OutreachVisit).options(
        selectinload(OutreachVisit.partner)
    ).where(OutreachVisit.id == visit_id)
    result = await db.execute(query)
    visit = result.scalar_one_or_none()

    if not visit:
        raise HTTPException(status_code=404, detail="Visit not found")

    if visit.status == VisitStatus.COMPLETED.value:
        raise HTTPException(status_code=400, detail="Visit is already completed")

    # Update with completion data
    for field, value in completion_data.model_dump(exclude_unset=True).items():
        setattr(visit, field, value)

    visit.status = VisitStatus.COMPLETED.value
    if not visit.actual_end_time:
        visit.actual_end_time = datetime.now()

    await db.commit()
    await db.refresh(visit)

    logger.info(f"Completed outreach visit: {visit.title}",
                extra={"visit_id": visit_id, "attendees": visit.actual_attendees})

    response = OutreachVisitResponse.model_validate(visit)
    response.partner_name = visit.partner.name if visit.partner else None
    return response


@router.get("/visits/{visit_id}/cancel", response_model=OutreachVisitResponse)
@router.post("/visits/{visit_id}/cancel", response_model=OutreachVisitResponse)
async def cancel_visit(
    visit_id: int,
    cancel_data: OutreachVisitCancel,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Cancel an outreach visit."""
    query = select(OutreachVisit).options(
        selectinload(OutreachVisit.partner)
    ).where(OutreachVisit.id == visit_id)
    result = await db.execute(query)
    visit = result.scalar_one_or_none()

    if not visit:
        raise HTTPException(status_code=404, detail="Visit not found")

    if visit.status in [VisitStatus.COMPLETED.value, VisitStatus.CANCELLED.value]:
        raise HTTPException(status_code=400, detail="Visit cannot be cancelled")

    visit.status = VisitStatus.CANCELLED.value
    visit.cancellation_reason = cancel_data.cancellation_reason
    visit.cancelled_by_id = current_user.id
    visit.cancelled_at = datetime.now()

    # Create rescheduled visit if requested
    if cancel_data.reschedule_date:
        visit.status = VisitStatus.RESCHEDULED.value
        new_visit = OutreachVisit(
            partner_id=visit.partner_id,
            visit_type=visit.visit_type,
            title=visit.title,
            description=visit.description,
            scheduled_date=cancel_data.reschedule_date,
            scheduled_start_time=visit.scheduled_start_time,
            scheduled_end_time=visit.scheduled_end_time,
            location_name=visit.location_name,
            location_room=visit.location_room,
            location_address=visit.location_address,
            expected_attendees=visit.expected_attendees,
            age_group=visit.age_group,
            lead_staff_id=visit.lead_staff_id,
            materials_needed=visit.materials_needed,
            parent_visit_id=visit.id,
            created_by_id=current_user.id,
            status=VisitStatus.SCHEDULED.value
        )
        db.add(new_visit)
        visit.next_visit_date = cancel_data.reschedule_date

    await db.commit()
    await db.refresh(visit)

    logger.info(f"Cancelled outreach visit: {visit.title}",
                extra={"visit_id": visit_id, "rescheduled": cancel_data.reschedule_date is not None})

    response = OutreachVisitResponse.model_validate(visit)
    response.partner_name = visit.partner.name if visit.partner else None
    return response


# =============================================================================
# Institutional Card Endpoints
# =============================================================================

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


# =============================================================================
# Bulk Checkout Endpoints
# =============================================================================

@router.post("/bulk-checkouts", response_model=BulkCheckoutResponse, status_code=status.HTTP_201_CREATED)
async def create_bulk_checkout(
    checkout_data: BulkCheckoutCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Create a new bulk/classroom checkout."""
    # Verify partner exists
    partner_query = select(OutreachPartner).where(OutreachPartner.id == checkout_data.partner_id)
    partner = (await db.execute(partner_query)).scalar_one_or_none()
    if not partner:
        raise HTTPException(status_code=404, detail="Partner not found")

    bulk_checkout = BulkCheckout(
        **checkout_data.model_dump(),
        status=BulkCheckoutStatus.ACTIVE.value,
        processed_by_id=current_user.id
    )
    db.add(bulk_checkout)
    await db.commit()
    await db.refresh(bulk_checkout)

    logger.info(f"Created bulk checkout: {bulk_checkout.checkout_name}",
                extra={"bulk_checkout_id": bulk_checkout.id, "partner_id": checkout_data.partner_id})

    response = BulkCheckoutResponse.model_validate(bulk_checkout)
    response.partner_name = partner.name
    response.items_outstanding = bulk_checkout.total_items - bulk_checkout.items_returned - bulk_checkout.items_lost
    return response


@router.get("/bulk-checkouts", response_model=BulkCheckoutListResponse)
async def list_bulk_checkouts(
    partner_id: Optional[int] = None,
    status: Optional[BulkCheckoutStatus] = None,
    overdue_only: bool = False,
    limit: int = Query(default=50, le=200),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """List bulk checkouts with filtering."""
    query = select(BulkCheckout).options(
        selectinload(BulkCheckout.partner),
        selectinload(BulkCheckout.items)
    )

    if partner_id:
        query = query.where(BulkCheckout.partner_id == partner_id)
    if status:
        query = query.where(BulkCheckout.status == status.value)
    if overdue_only:
        query = query.where(
            BulkCheckout.due_date < date.today(),
            BulkCheckout.status == BulkCheckoutStatus.ACTIVE.value
        )

    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar() or 0

    query = query.order_by(BulkCheckout.due_date.desc()).offset(offset).limit(limit)
    result = await db.execute(query)
    checkouts = result.scalars().all()

    checkout_responses = []
    for c in checkouts:
        response = BulkCheckoutResponse.model_validate(c)
        response.partner_name = c.partner.name if c.partner else None
        response.items_outstanding = c.total_items - c.items_returned - c.items_lost
        response.items = [BulkCheckoutItemResponse.model_validate(i) for i in c.items]
        checkout_responses.append(response)

    return BulkCheckoutListResponse(
        checkouts=checkout_responses,
        total=total,
        limit=limit,
        offset=offset
    )


@router.get("/bulk-checkouts/{checkout_id}", response_model=BulkCheckoutResponse)
async def get_bulk_checkout(
    checkout_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Get details of a bulk checkout."""
    query = select(BulkCheckout).options(
        selectinload(BulkCheckout.partner),
        selectinload(BulkCheckout.items)
    ).where(BulkCheckout.id == checkout_id)

    result = await db.execute(query)
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Bulk checkout not found")

    response = BulkCheckoutResponse.model_validate(checkout)
    response.partner_name = checkout.partner.name if checkout.partner else None
    response.items_outstanding = checkout.total_items - checkout.items_returned - checkout.items_lost
    response.items = [BulkCheckoutItemResponse.model_validate(i) for i in checkout.items]
    return response


@router.post("/bulk-checkouts/{checkout_id}/items", response_model=list[BulkCheckoutItemResponse])
async def add_items_to_bulk_checkout(
    checkout_id: int,
    items_data: BulkCheckoutItemAdd,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Add items to a bulk checkout by barcode."""
    # Get the bulk checkout
    checkout_query = select(BulkCheckout).where(BulkCheckout.id == checkout_id)
    checkout = (await db.execute(checkout_query)).scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Bulk checkout not found")

    if checkout.status != BulkCheckoutStatus.ACTIVE.value:
        raise HTTPException(status_code=400, detail="Cannot add items to a non-active checkout")

    added_items = []
    errors = []

    entries = items_data.get_entries()

    for entry in entries:
        # Find the item
        item_query = select(ItemCopy).options(
            selectinload(ItemCopy.catalog_item)
        ).where(ItemCopy.barcode == entry.barcode)
        item_copy = (await db.execute(item_query)).scalar_one_or_none()

        if not item_copy:
            errors.append(f"Item not found: {entry.barcode}")
            continue

        # Create bulk checkout item with condition assessment
        item = BulkCheckoutItem(
            bulk_checkout_id=checkout_id,
            item_copy_id=item_copy.id,
            barcode=entry.barcode,
            title=item_copy.catalog_item.title if item_copy.catalog_item else None,
            call_number=item_copy.catalog_item.call_number if item_copy.catalog_item else None,
            condition_out=entry.condition_out,
            replacement_cost=float(item_copy.replacement_cost) if item_copy.replacement_cost else None,
            status="checked_out"
        )
        db.add(item)
        added_items.append(item)

    # Update total count
    checkout.total_items += len(added_items)

    await db.commit()

    # Refresh all items
    for item in added_items:
        await db.refresh(item)

    if errors:
        logger.warning(f"Some items could not be added to bulk checkout {checkout_id}: {errors}")

    logger.info(f"Added {len(added_items)} items to bulk checkout {checkout_id}",
                extra={"checkout_id": checkout_id, "items_added": len(added_items)})

    return [BulkCheckoutItemResponse.model_validate(i) for i in added_items]


@router.post("/bulk-checkouts/{checkout_id}/return", response_model=BulkCheckoutItemResponse)
async def return_bulk_checkout_item(
    checkout_id: int,
    return_data: BulkCheckoutItemReturn,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Return a single item from a bulk checkout."""
    # Find the item
    item_query = select(BulkCheckoutItem).where(
        BulkCheckoutItem.bulk_checkout_id == checkout_id,
        BulkCheckoutItem.barcode == return_data.barcode
    )
    item = (await db.execute(item_query)).scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=404, detail="Item not found in this bulk checkout")

    if item.status != "checked_out":
        raise HTTPException(status_code=400, detail="Item is not currently checked out")

    # Update item
    item.status = "returned"
    item.returned_at = datetime.now()
    item.condition_in = return_data.condition
    item.damage_notes = return_data.damage_notes

    # Update bulk checkout counts
    checkout_query = select(BulkCheckout).where(BulkCheckout.id == checkout_id)
    checkout = (await db.execute(checkout_query)).scalar_one_or_none()

    if checkout:
        checkout.items_returned += 1
        if return_data.damage_notes:
            checkout.items_damaged += 1

        # Check if all items are returned
        if checkout.items_returned + checkout.items_lost >= checkout.total_items:
            checkout.status = BulkCheckoutStatus.RETURNED.value
            checkout.returned_date = date.today()
        elif checkout.items_returned > 0:
            checkout.status = BulkCheckoutStatus.PARTIALLY_RETURNED.value

    await db.commit()
    await db.refresh(item)

    logger.info(f"Returned item {return_data.barcode} from bulk checkout {checkout_id}",
                extra={"checkout_id": checkout_id, "barcode": return_data.barcode})

    response = BulkCheckoutItemResponse.model_validate(item)
    # Flag condition change when both condition_out and condition_in are recorded and differ
    if item.condition_out and item.condition_in and item.condition_out != item.condition_in:
        response.condition_changed = True
    return response


@router.post("/bulk-checkouts/{checkout_id}/return-all", response_model=BulkCheckoutResponse)
async def return_all_bulk_checkout_items(
    checkout_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Return all outstanding items from a bulk checkout."""
    # Get checkout with items
    checkout_query = select(BulkCheckout).options(
        selectinload(BulkCheckout.partner),
        selectinload(BulkCheckout.items)
    ).where(BulkCheckout.id == checkout_id)

    checkout = (await db.execute(checkout_query)).scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Bulk checkout not found")

    # Return all checked out items
    items_returned = 0
    for item in checkout.items:
        if item.status == "checked_out":
            item.status = "returned"
            item.returned_at = datetime.now()
            items_returned += 1

    checkout.items_returned = items_returned + (checkout.items_returned or 0)
    checkout.status = BulkCheckoutStatus.RETURNED.value
    checkout.returned_date = date.today()

    await db.commit()
    await db.refresh(checkout)

    logger.info(f"Returned all items from bulk checkout {checkout_id}",
                extra={"checkout_id": checkout_id, "items_returned": items_returned})

    response = BulkCheckoutResponse.model_validate(checkout)
    response.partner_name = checkout.partner.name if checkout.partner else None
    response.items_outstanding = 0
    return response


# =============================================================================
# Outreach Statistics & Dashboard Endpoints
# =============================================================================

@router.get("/dashboard", response_model=OutreachDashboardResponse)
async def get_outreach_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Get outreach program dashboard with summary statistics."""
    today = date.today()
    month_start = today.replace(day=1)

    # Active partners count
    active_partners_query = select(func.count()).select_from(OutreachPartner).where(
        OutreachPartner.status == PartnerStatus.ACTIVE.value
    )
    active_partners = (await db.execute(active_partners_query)).scalar() or 0

    # Pending visits (scheduled for future)
    pending_visits_query = select(func.count()).select_from(OutreachVisit).where(
        OutreachVisit.status.in_([VisitStatus.SCHEDULED.value, VisitStatus.CONFIRMED.value]),
        OutreachVisit.scheduled_date >= today
    )
    pending_visits = (await db.execute(pending_visits_query)).scalar() or 0

    # Overdue bulk checkouts
    overdue_query = select(func.count()).select_from(BulkCheckout).where(
        BulkCheckout.status == BulkCheckoutStatus.ACTIVE.value,
        BulkCheckout.due_date < today
    )
    overdue_bulk_checkouts = (await db.execute(overdue_query)).scalar() or 0

    # Deposits held
    deposits_query = select(func.sum(
        OutreachDeposit.amount - OutreachDeposit.amount_applied - OutreachDeposit.amount_refunded
    )).where(OutreachDeposit.status == DepositStatus.HELD.value)
    deposits_held = (await db.execute(deposits_query)).scalar() or 0.0

    # Recent completed visits (last 5)
    recent_visits_query = select(OutreachVisit).options(
        selectinload(OutreachVisit.partner)
    ).where(
        OutreachVisit.status == VisitStatus.COMPLETED.value
    ).order_by(OutreachVisit.scheduled_date.desc()).limit(5)
    recent_visits_result = await db.execute(recent_visits_query)
    recent_visits = recent_visits_result.scalars().all()

    # Upcoming visits (next 5)
    upcoming_visits_query = select(OutreachVisit).options(
        selectinload(OutreachVisit.partner)
    ).where(
        OutreachVisit.status.in_([VisitStatus.SCHEDULED.value, VisitStatus.CONFIRMED.value]),
        OutreachVisit.scheduled_date >= today
    ).order_by(OutreachVisit.scheduled_date.asc()).limit(5)
    upcoming_visits_result = await db.execute(upcoming_visits_query)
    upcoming_visits = upcoming_visits_result.scalars().all()

    # This month statistics
    visits_this_month_query = select(func.count()).select_from(OutreachVisit).where(
        OutreachVisit.scheduled_date >= month_start,
        OutreachVisit.status == VisitStatus.COMPLETED.value
    )
    visits_this_month = (await db.execute(visits_this_month_query)).scalar() or 0

    attendees_query = select(func.sum(OutreachVisit.actual_attendees)).where(
        OutreachVisit.scheduled_date >= month_start,
        OutreachVisit.status == VisitStatus.COMPLETED.value
    )
    attendees_this_month = (await db.execute(attendees_query)).scalar() or 0

    items_query = select(func.sum(BulkCheckout.total_items)).where(
        BulkCheckout.checkout_date >= month_start
    )
    items_circulated_this_month = (await db.execute(items_query)).scalar() or 0

    cards_query = select(func.sum(OutreachVisit.new_cards_issued)).where(
        OutreachVisit.scheduled_date >= month_start,
        OutreachVisit.status == VisitStatus.COMPLETED.value
    )
    new_cards_this_month = (await db.execute(cards_query)).scalar() or 0

    # Top partners by bulk checkouts (top 5)
    top_checkout_partners_query = (
        select(
            OutreachPartner,
            func.count(BulkCheckout.id).label("checkout_count")
        )
        .join(BulkCheckout, BulkCheckout.partner_id == OutreachPartner.id)
        .where(OutreachPartner.status == PartnerStatus.ACTIVE.value)
        .group_by(OutreachPartner.id)
        .order_by(func.count(BulkCheckout.id).desc())
        .limit(5)
    )
    top_checkout_result = await db.execute(top_checkout_partners_query)
    top_partners_checkouts = [
        OutreachPartnerSummary.model_validate(row[0])
        for row in top_checkout_result.all()
    ]

    # Top partners by visits (top 5)
    top_visit_partners_query = (
        select(
            OutreachPartner,
            func.count(OutreachVisit.id).label("visit_count")
        )
        .join(OutreachVisit, OutreachVisit.partner_id == OutreachPartner.id)
        .where(
            OutreachPartner.status == PartnerStatus.ACTIVE.value,
            OutreachVisit.status == VisitStatus.COMPLETED.value
        )
        .group_by(OutreachPartner.id)
        .order_by(func.count(OutreachVisit.id).desc())
        .limit(5)
    )
    top_visit_result = await db.execute(top_visit_partners_query)
    top_partners_visits = [
        OutreachPartnerSummary.model_validate(row[0])
        for row in top_visit_result.all()
    ]

    # Format visit responses
    recent_visit_responses = []
    for v in recent_visits:
        resp = OutreachVisitResponse.model_validate(v)
        resp.partner_name = v.partner.name if v.partner else None
        recent_visit_responses.append(resp)

    upcoming_visit_responses = []
    for v in upcoming_visits:
        resp = OutreachVisitResponse.model_validate(v)
        resp.partner_name = v.partner.name if v.partner else None
        upcoming_visit_responses.append(resp)

    return OutreachDashboardResponse(
        active_partners=active_partners,
        pending_visits=pending_visits,
        overdue_bulk_checkouts=overdue_bulk_checkouts,
        deposits_held=deposits_held,
        recent_visits=recent_visit_responses,
        upcoming_visits=upcoming_visit_responses,
        visits_this_month=visits_this_month,
        attendees_this_month=attendees_this_month,
        items_circulated_this_month=items_circulated_this_month,
        new_cards_this_month=new_cards_this_month,
        top_partners_by_checkouts=top_partners_checkouts,
        top_partners_by_visits=top_partners_visits
    )


@router.get("/statistics", response_model=OutreachStatisticsResponse)
async def get_outreach_statistics(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Get detailed outreach statistics including visits, cards issued, and checkouts."""
    today = date.today()
    month_start = today.replace(day=1)

    # Partner counts
    total_partners_query = select(func.count()).select_from(OutreachPartner)
    total_partners = (await db.execute(total_partners_query)).scalar() or 0

    active_partners_query = select(func.count()).select_from(OutreachPartner).where(
        OutreachPartner.status == PartnerStatus.ACTIVE.value
    )
    active_partners = (await db.execute(active_partners_query)).scalar() or 0

    new_partners_query = select(func.count()).select_from(OutreachPartner).where(
        OutreachPartner.partnership_start_date >= month_start,
        OutreachPartner.partnership_start_date <= today
    )
    new_partners = (await db.execute(new_partners_query)).scalar() or 0

    # Partners by type
    partners_by_type_query = (
        select(OutreachPartner.partner_type, func.count().label("count"))
        .group_by(OutreachPartner.partner_type)
    )
    partners_by_type_result = await db.execute(partners_by_type_query)
    partners_by_type = {row[0]: row[1] for row in partners_by_type_result.all()}

    # Visit statistics for current month
    total_visits_query = select(func.count()).select_from(OutreachVisit).where(
        OutreachVisit.scheduled_date >= month_start,
        OutreachVisit.scheduled_date <= today
    )
    total_visits = (await db.execute(total_visits_query)).scalar() or 0

    visits_completed_query = select(func.count()).select_from(OutreachVisit).where(
        OutreachVisit.scheduled_date >= month_start,
        OutreachVisit.scheduled_date <= today,
        OutreachVisit.status == VisitStatus.COMPLETED.value
    )
    visits_completed = (await db.execute(visits_completed_query)).scalar() or 0

    visits_cancelled_query = select(func.count()).select_from(OutreachVisit).where(
        OutreachVisit.scheduled_date >= month_start,
        OutreachVisit.scheduled_date <= today,
        OutreachVisit.status == VisitStatus.CANCELLED.value
    )
    visits_cancelled = (await db.execute(visits_cancelled_query)).scalar() or 0

    total_attendees_query = select(func.sum(OutreachVisit.actual_attendees)).where(
        OutreachVisit.scheduled_date >= month_start,
        OutreachVisit.scheduled_date <= today,
        OutreachVisit.status == VisitStatus.COMPLETED.value
    )
    total_attendees = (await db.execute(total_attendees_query)).scalar() or 0

    # Visits by type
    visits_by_type_query = (
        select(OutreachVisit.visit_type, func.count().label("count"))
        .where(
            OutreachVisit.scheduled_date >= month_start,
            OutreachVisit.scheduled_date <= today
        )
        .group_by(OutreachVisit.visit_type)
    )
    visits_by_type_result = await db.execute(visits_by_type_query)
    visits_by_type = {row[0]: row[1] for row in visits_by_type_result.all()}

    # Bulk checkout statistics
    bulk_created_query = select(func.count()).select_from(BulkCheckout).where(
        BulkCheckout.checkout_date >= month_start,
        BulkCheckout.checkout_date <= today
    )
    bulk_checkouts_created = (await db.execute(bulk_created_query)).scalar() or 0

    bulk_returned_query = select(func.count()).select_from(BulkCheckout).where(
        BulkCheckout.returned_date >= month_start,
        BulkCheckout.returned_date <= today
    )
    bulk_checkouts_returned = (await db.execute(bulk_returned_query)).scalar() or 0

    bulk_items_out_query = select(func.sum(BulkCheckout.total_items)).where(
        BulkCheckout.checkout_date >= month_start,
        BulkCheckout.checkout_date <= today
    )
    bulk_items_checked_out = (await db.execute(bulk_items_out_query)).scalar() or 0

    bulk_items_ret_query = select(func.sum(BulkCheckout.items_returned)).where(
        BulkCheckout.returned_date >= month_start,
        BulkCheckout.returned_date <= today
    )
    bulk_items_returned = (await db.execute(bulk_items_ret_query)).scalar() or 0

    bulk_items_lost_query = select(func.sum(BulkCheckout.items_lost)).where(
        BulkCheckout.checkout_date >= month_start,
        BulkCheckout.checkout_date <= today
    )
    bulk_items_lost = (await db.execute(bulk_items_lost_query)).scalar() or 0

    # Institutional card statistics
    cards_active_query = select(func.count()).select_from(InstitutionalCard).where(
        InstitutionalCard.status == InstitutionalCardStatus.ACTIVE.value
    )
    institutional_cards_active = (await db.execute(cards_active_query)).scalar() or 0

    cards_issued_query = select(func.count()).select_from(InstitutionalCard).where(
        InstitutionalCard.issued_date >= month_start,
        InstitutionalCard.issued_date <= today
    )
    institutional_cards_issued = (await db.execute(cards_issued_query)).scalar() or 0

    inst_checkouts_query = select(func.count()).select_from(InstitutionalCheckout).where(
        func.date(InstitutionalCheckout.checked_out_at) >= month_start,
        func.date(InstitutionalCheckout.checked_out_at) <= today
    )
    institutional_checkouts = (await db.execute(inst_checkouts_query)).scalar() or 0

    # Deposit statistics
    deposits_collected_query = select(func.sum(OutreachDeposit.amount)).where(
        OutreachDeposit.collected_date >= month_start,
        OutreachDeposit.collected_date <= today
    )
    deposits_collected = (await db.execute(deposits_collected_query)).scalar() or 0.0

    deposits_refunded_query = select(func.sum(OutreachDeposit.amount_refunded)).where(
        OutreachDeposit.refund_date >= month_start,
        OutreachDeposit.refund_date <= today
    )
    deposits_refunded = (await db.execute(deposits_refunded_query)).scalar() or 0.0

    deposits_applied_query = select(func.sum(OutreachDeposit.amount_applied)).where(
        OutreachDeposit.collected_date >= month_start,
        OutreachDeposit.collected_date <= today
    )
    deposits_applied = (await db.execute(deposits_applied_query)).scalar() or 0.0

    # Impact metrics
    new_cards_query = select(func.sum(OutreachVisit.new_cards_issued)).where(
        OutreachVisit.scheduled_date >= month_start,
        OutreachVisit.scheduled_date <= today,
        OutreachVisit.status == VisitStatus.COMPLETED.value
    )
    new_cards_from_outreach = (await db.execute(new_cards_query)).scalar() or 0

    logger.info("Retrieved detailed outreach statistics",
                extra={"period_start": str(month_start), "period_end": str(today)})

    return OutreachStatisticsResponse(
        id=0,
        period_start=month_start,
        period_end=today,
        branch_id=None,
        total_partners=total_partners,
        active_partners=active_partners,
        new_partners=new_partners,
        partners_by_type=partners_by_type,
        total_visits=total_visits,
        visits_completed=visits_completed,
        visits_cancelled=visits_cancelled,
        total_attendees=total_attendees,
        visits_by_type=visits_by_type,
        bulk_checkouts_created=bulk_checkouts_created,
        bulk_checkouts_returned=bulk_checkouts_returned,
        bulk_items_checked_out=bulk_items_checked_out,
        bulk_items_returned=bulk_items_returned,
        bulk_items_lost=bulk_items_lost,
        institutional_cards_active=institutional_cards_active,
        institutional_cards_issued=institutional_cards_issued,
        institutional_checkouts=institutional_checkouts,
        deposits_collected=deposits_collected,
        deposits_refunded=deposits_refunded,
        deposits_applied_to_fines=deposits_applied,
        new_cards_from_outreach=new_cards_from_outreach,
        reading_program_signups=0,
        generated_at=datetime.now()
    )


@router.post("/reports", response_model=OutreachReportResponse)
async def create_outreach_report(
    report_request: OutreachReportRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Generate a custom date-range outreach report with partner counts, visit totals,
    cards issued, and items circulated."""
    start_date = report_request.start_date
    end_date = report_request.end_date

    if start_date > end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="start_date must be before or equal to end_date"
        )

    # Partner counts
    total_partners_query = select(func.count()).select_from(OutreachPartner)
    if report_request.partner_types:
        total_partners_query = total_partners_query.where(
            OutreachPartner.partner_type.in_([pt.value for pt in report_request.partner_types])
        )
    total_partners = (await db.execute(total_partners_query)).scalar() or 0

    active_partners_query = select(func.count()).select_from(OutreachPartner).where(
        OutreachPartner.status == PartnerStatus.ACTIVE.value
    )
    if report_request.partner_types:
        active_partners_query = active_partners_query.where(
            OutreachPartner.partner_type.in_([pt.value for pt in report_request.partner_types])
        )
    active_partners = (await db.execute(active_partners_query)).scalar() or 0

    new_partners_query = select(func.count()).select_from(OutreachPartner).where(
        OutreachPartner.partnership_start_date >= start_date,
        OutreachPartner.partnership_start_date <= end_date
    )
    new_partners = (await db.execute(new_partners_query)).scalar() or 0

    # Partners by type
    partners_by_type_query = (
        select(OutreachPartner.partner_type, func.count().label("count"))
        .where(OutreachPartner.status == PartnerStatus.ACTIVE.value)
        .group_by(OutreachPartner.partner_type)
    )
    partners_by_type_result = await db.execute(partners_by_type_query)
    partners_by_type = {row[0]: row[1] for row in partners_by_type_result.all()}

    # Visit statistics
    visit_filters = [
        OutreachVisit.scheduled_date >= start_date,
        OutreachVisit.scheduled_date <= end_date,
    ]
    if report_request.partner_ids:
        visit_filters.append(OutreachVisit.partner_id.in_(report_request.partner_ids))
    if report_request.visit_types:
        visit_filters.append(
            OutreachVisit.visit_type.in_([vt.value for vt in report_request.visit_types])
        )

    total_visits_query = select(func.count()).select_from(OutreachVisit).where(*visit_filters)
    total_visits = (await db.execute(total_visits_query)).scalar() or 0

    completed_filters = visit_filters + [OutreachVisit.status == VisitStatus.COMPLETED.value]
    visits_completed_query = select(func.count()).select_from(OutreachVisit).where(*completed_filters)
    visits_completed = (await db.execute(visits_completed_query)).scalar() or 0

    cancelled_filters = visit_filters + [OutreachVisit.status == VisitStatus.CANCELLED.value]
    visits_cancelled_query = select(func.count()).select_from(OutreachVisit).where(*cancelled_filters)
    visits_cancelled = (await db.execute(visits_cancelled_query)).scalar() or 0

    total_attendees_query = select(func.sum(OutreachVisit.actual_attendees)).where(
        *completed_filters
    )
    total_attendees = (await db.execute(total_attendees_query)).scalar() or 0

    # Visits by type
    visits_by_type_query = (
        select(OutreachVisit.visit_type, func.count().label("count"))
        .where(*visit_filters)
        .group_by(OutreachVisit.visit_type)
    )
    visits_by_type_result = await db.execute(visits_by_type_query)
    visits_by_type = {row[0]: row[1] for row in visits_by_type_result.all()}

    # Bulk checkout statistics
    bulk_filters = [
        BulkCheckout.checkout_date >= start_date,
        BulkCheckout.checkout_date <= end_date,
    ]
    if report_request.partner_ids:
        bulk_filters.append(BulkCheckout.partner_id.in_(report_request.partner_ids))

    bulk_created_query = select(func.count()).select_from(BulkCheckout).where(*bulk_filters)
    bulk_checkouts_created = (await db.execute(bulk_created_query)).scalar() or 0

    bulk_returned_query = select(func.count()).select_from(BulkCheckout).where(
        BulkCheckout.returned_date >= start_date,
        BulkCheckout.returned_date <= end_date
    )
    bulk_checkouts_returned = (await db.execute(bulk_returned_query)).scalar() or 0

    bulk_items_out_query = select(func.sum(BulkCheckout.total_items)).where(*bulk_filters)
    bulk_items_checked_out = (await db.execute(bulk_items_out_query)).scalar() or 0

    bulk_items_ret_query = select(func.sum(BulkCheckout.items_returned)).where(
        BulkCheckout.returned_date >= start_date,
        BulkCheckout.returned_date <= end_date
    )
    bulk_items_returned = (await db.execute(bulk_items_ret_query)).scalar() or 0

    bulk_items_lost_query = select(func.sum(BulkCheckout.items_lost)).where(*bulk_filters)
    bulk_items_lost = (await db.execute(bulk_items_lost_query)).scalar() or 0

    # Institutional card statistics
    cards_active_query = select(func.count()).select_from(InstitutionalCard).where(
        InstitutionalCard.status == InstitutionalCardStatus.ACTIVE.value
    )
    institutional_cards_active = (await db.execute(cards_active_query)).scalar() or 0

    cards_issued_query = select(func.count()).select_from(InstitutionalCard).where(
        InstitutionalCard.issued_date >= start_date,
        InstitutionalCard.issued_date <= end_date
    )
    institutional_cards_issued = (await db.execute(cards_issued_query)).scalar() or 0

    inst_checkouts_query = select(func.count()).select_from(InstitutionalCheckout).where(
        func.date(InstitutionalCheckout.checked_out_at) >= start_date,
        func.date(InstitutionalCheckout.checked_out_at) <= end_date
    )
    institutional_checkouts = (await db.execute(inst_checkouts_query)).scalar() or 0

    # Deposit statistics
    deposits_collected_query = select(func.sum(OutreachDeposit.amount)).where(
        OutreachDeposit.collected_date >= start_date,
        OutreachDeposit.collected_date <= end_date
    )
    deposits_collected = (await db.execute(deposits_collected_query)).scalar() or 0.0

    deposits_refunded_query = select(func.sum(OutreachDeposit.amount_refunded)).where(
        OutreachDeposit.refund_date >= start_date,
        OutreachDeposit.refund_date <= end_date
    )
    deposits_refunded = (await db.execute(deposits_refunded_query)).scalar() or 0.0

    deposits_applied_query = select(func.sum(OutreachDeposit.amount_applied)).where(
        OutreachDeposit.collected_date >= start_date,
        OutreachDeposit.collected_date <= end_date
    )
    deposits_applied = (await db.execute(deposits_applied_query)).scalar() or 0.0

    # Impact metrics - cards issued from outreach visits
    new_cards_query = select(func.sum(OutreachVisit.new_cards_issued)).where(
        *completed_filters
    )
    new_cards_from_outreach = (await db.execute(new_cards_query)).scalar() or 0

    statistics = OutreachStatisticsResponse(
        id=0,
        period_start=start_date,
        period_end=end_date,
        branch_id=report_request.branch_id,
        total_partners=total_partners,
        active_partners=active_partners,
        new_partners=new_partners,
        partners_by_type=partners_by_type,
        total_visits=total_visits,
        visits_completed=visits_completed,
        visits_cancelled=visits_cancelled,
        total_attendees=total_attendees,
        visits_by_type=visits_by_type,
        bulk_checkouts_created=bulk_checkouts_created,
        bulk_checkouts_returned=bulk_checkouts_returned,
        bulk_items_checked_out=bulk_items_checked_out,
        bulk_items_returned=bulk_items_returned,
        bulk_items_lost=bulk_items_lost,
        institutional_cards_active=institutional_cards_active,
        institutional_cards_issued=institutional_cards_issued,
        institutional_checkouts=institutional_checkouts,
        deposits_collected=deposits_collected,
        deposits_refunded=deposits_refunded,
        deposits_applied_to_fines=deposits_applied,
        new_cards_from_outreach=new_cards_from_outreach,
        reading_program_signups=0,
        generated_at=datetime.now()
    )

    # Optional detailed breakdowns
    partner_details = None
    visit_details = None
    bulk_checkout_details = None

    if report_request.include_details:
        # Partner details
        partners_query = select(OutreachPartner).where(
            OutreachPartner.status == PartnerStatus.ACTIVE.value
        )
        if report_request.partner_ids:
            partners_query = partners_query.where(
                OutreachPartner.id.in_(report_request.partner_ids)
            )
        if report_request.partner_types:
            partners_query = partners_query.where(
                OutreachPartner.partner_type.in_(
                    [pt.value for pt in report_request.partner_types]
                )
            )
        partners_result = await db.execute(partners_query)
        partner_details = [
            OutreachPartnerResponse.model_validate(p)
            for p in partners_result.scalars().all()
        ]

        # Visit details
        visits_detail_query = select(OutreachVisit).options(
            selectinload(OutreachVisit.partner)
        ).where(*visit_filters)
        visits_result = await db.execute(visits_detail_query)
        visit_details = []
        for v in visits_result.scalars().all():
            resp = OutreachVisitResponse.model_validate(v)
            resp.partner_name = v.partner.name if v.partner else None
            visit_details.append(resp)

        # Bulk checkout details
        bulk_detail_query = select(BulkCheckout).options(
            selectinload(BulkCheckout.partner)
        ).where(*bulk_filters)
        bulk_result = await db.execute(bulk_detail_query)
        bulk_checkout_details = []
        for bc in bulk_result.scalars().all():
            resp = BulkCheckoutResponse.model_validate(bc)
            resp.partner_name = bc.partner.name if bc.partner else None
            bulk_checkout_details.append(resp)

    logger.info(f"Generated custom outreach report for {start_date} to {end_date}",
                extra={"start_date": str(start_date), "end_date": str(end_date),
                       "user_id": current_user.id})

    return OutreachReportResponse(
        report_period=f"{start_date} to {end_date}",
        generated_at=datetime.now(),
        statistics=statistics,
        partner_details=partner_details,
        visit_details=visit_details,
        bulk_checkout_details=bulk_checkout_details
    )


@router.get("/reports/generate", response_model=OutreachReportResponse)
@router.post("/reports/generate", response_model=OutreachReportResponse)
async def generate_outreach_report(
    report_request: OutreachReportRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Generate a comprehensive outreach report for a date range."""
    start_date = report_request.start_date
    end_date = report_request.end_date

    # Build statistics
    # Partner counts
    total_partners_query = select(func.count()).select_from(OutreachPartner)
    total_partners = (await db.execute(total_partners_query)).scalar() or 0

    active_partners_query = select(func.count()).select_from(OutreachPartner).where(
        OutreachPartner.status == PartnerStatus.ACTIVE.value
    )
    active_partners = (await db.execute(active_partners_query)).scalar() or 0

    new_partners_query = select(func.count()).select_from(OutreachPartner).where(
        func.date(OutreachPartner.created_at) >= start_date,
        func.date(OutreachPartner.created_at) <= end_date
    )
    new_partners = (await db.execute(new_partners_query)).scalar() or 0

    # Visit statistics
    visit_base_query = select(OutreachVisit).where(
        OutreachVisit.scheduled_date >= start_date,
        OutreachVisit.scheduled_date <= end_date
    )

    if report_request.partner_ids:
        visit_base_query = visit_base_query.where(OutreachVisit.partner_id.in_(report_request.partner_ids))

    total_visits_query = select(func.count()).select_from(visit_base_query.subquery())
    total_visits = (await db.execute(total_visits_query)).scalar() or 0

    completed_visits_query = select(func.count()).select_from(OutreachVisit).where(
        OutreachVisit.scheduled_date >= start_date,
        OutreachVisit.scheduled_date <= end_date,
        OutreachVisit.status == VisitStatus.COMPLETED.value
    )
    visits_completed = (await db.execute(completed_visits_query)).scalar() or 0

    cancelled_visits_query = select(func.count()).select_from(OutreachVisit).where(
        OutreachVisit.scheduled_date >= start_date,
        OutreachVisit.scheduled_date <= end_date,
        OutreachVisit.status == VisitStatus.CANCELLED.value
    )
    visits_cancelled = (await db.execute(cancelled_visits_query)).scalar() or 0

    attendees_query = select(func.sum(OutreachVisit.actual_attendees)).where(
        OutreachVisit.scheduled_date >= start_date,
        OutreachVisit.scheduled_date <= end_date,
        OutreachVisit.status == VisitStatus.COMPLETED.value
    )
    total_attendees = (await db.execute(attendees_query)).scalar() or 0

    # Bulk checkout statistics
    bulk_created_query = select(func.count()).select_from(BulkCheckout).where(
        BulkCheckout.checkout_date >= start_date,
        BulkCheckout.checkout_date <= end_date
    )
    bulk_checkouts_created = (await db.execute(bulk_created_query)).scalar() or 0

    bulk_returned_query = select(func.count()).select_from(BulkCheckout).where(
        BulkCheckout.returned_date >= start_date,
        BulkCheckout.returned_date <= end_date
    )
    bulk_checkouts_returned = (await db.execute(bulk_returned_query)).scalar() or 0

    bulk_items_out_query = select(func.sum(BulkCheckout.total_items)).where(
        BulkCheckout.checkout_date >= start_date,
        BulkCheckout.checkout_date <= end_date
    )
    bulk_items_checked_out = (await db.execute(bulk_items_out_query)).scalar() or 0

    bulk_items_ret_query = select(func.sum(BulkCheckout.items_returned)).where(
        BulkCheckout.returned_date >= start_date,
        BulkCheckout.returned_date <= end_date
    )
    bulk_items_returned = (await db.execute(bulk_items_ret_query)).scalar() or 0

    bulk_items_lost_query = select(func.sum(BulkCheckout.items_lost)).where(
        BulkCheckout.checkout_date >= start_date,
        BulkCheckout.checkout_date <= end_date
    )
    bulk_items_lost = (await db.execute(bulk_items_lost_query)).scalar() or 0

    # Institutional card statistics
    cards_active_query = select(func.count()).select_from(InstitutionalCard).where(
        InstitutionalCard.status == InstitutionalCardStatus.ACTIVE.value
    )
    institutional_cards_active = (await db.execute(cards_active_query)).scalar() or 0

    cards_issued_query = select(func.count()).select_from(InstitutionalCard).where(
        InstitutionalCard.issued_date >= start_date,
        InstitutionalCard.issued_date <= end_date
    )
    institutional_cards_issued = (await db.execute(cards_issued_query)).scalar() or 0

    inst_checkouts_query = select(func.count()).select_from(InstitutionalCheckout).where(
        func.date(InstitutionalCheckout.checked_out_at) >= start_date,
        func.date(InstitutionalCheckout.checked_out_at) <= end_date
    )
    institutional_checkouts = (await db.execute(inst_checkouts_query)).scalar() or 0

    # Deposit statistics
    deposits_collected_query = select(func.sum(OutreachDeposit.amount)).where(
        OutreachDeposit.collected_date >= start_date,
        OutreachDeposit.collected_date <= end_date
    )
    deposits_collected = (await db.execute(deposits_collected_query)).scalar() or 0.0

    deposits_refunded_query = select(func.sum(OutreachDeposit.amount_refunded)).where(
        OutreachDeposit.refund_date >= start_date,
        OutreachDeposit.refund_date <= end_date
    )
    deposits_refunded = (await db.execute(deposits_refunded_query)).scalar() or 0.0

    # Impact metrics
    new_cards_query = select(func.sum(OutreachVisit.new_cards_issued)).where(
        OutreachVisit.scheduled_date >= start_date,
        OutreachVisit.scheduled_date <= end_date,
        OutreachVisit.status == VisitStatus.COMPLETED.value
    )
    new_cards_from_outreach = (await db.execute(new_cards_query)).scalar() or 0

    statistics = OutreachStatisticsResponse(
        id=0,
        period_start=start_date,
        period_end=end_date,
        branch_id=report_request.branch_id,
        total_partners=total_partners,
        active_partners=active_partners,
        new_partners=new_partners,
        partners_by_type={},
        total_visits=total_visits,
        visits_completed=visits_completed,
        visits_cancelled=visits_cancelled,
        total_attendees=total_attendees,
        visits_by_type={},
        bulk_checkouts_created=bulk_checkouts_created,
        bulk_checkouts_returned=bulk_checkouts_returned,
        bulk_items_checked_out=bulk_items_checked_out,
        bulk_items_returned=bulk_items_returned,
        bulk_items_lost=bulk_items_lost,
        institutional_cards_active=institutional_cards_active,
        institutional_cards_issued=institutional_cards_issued,
        institutional_checkouts=institutional_checkouts,
        deposits_collected=deposits_collected,
        deposits_refunded=deposits_refunded,
        deposits_applied_to_fines=0.0,
        new_cards_from_outreach=new_cards_from_outreach,
        reading_program_signups=0,
        generated_at=datetime.now()
    )

    logger.info(f"Generated outreach report for {start_date} to {end_date}",
                extra={"start_date": str(start_date), "end_date": str(end_date)})

    return OutreachReportResponse(
        report_period=f"{start_date} to {end_date}",
        generated_at=datetime.now(),
        statistics=statistics,
        partner_details=None,
        visit_details=None,
        bulk_checkout_details=None
    )


@router.get("/statistics/monthly", response_model=list[OutreachStatisticsResponse])
async def get_monthly_statistics(
    months: int = Query(default=12, le=36),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff)
):
    """Get monthly outreach statistics for the specified number of months."""
    query = select(OutreachStatistics).order_by(
        OutreachStatistics.period_start.desc()
    ).limit(months)

    result = await db.execute(query)
    return result.scalars().all()


@router.get("/bulk-checkouts/{checkout_id}/items")
async def get_bulk_checkouts__checkout_id__items(
    checkout_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /bulk-checkouts/{checkout_id}/items information."""
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="Not implemented")



@router.get("/bulk-checkouts/{checkout_id}/return")
async def get_bulk_checkouts__checkout_id__return_status(
    checkout_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check status for /bulk-checkouts/{checkout_id}/return action."""
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="Not implemented")



@router.get("/bulk-checkouts/{checkout_id}/return-all")
async def get_bulk_checkouts__checkout_id__return_all_status(
    checkout_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check status for /bulk-checkouts/{checkout_id}/return-all action."""
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="Not implemented")



@router.get("/deposits/{deposit_id}/apply")
async def get_deposits__deposit_id__apply(
    deposit_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /deposits/{deposit_id}/apply information."""
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="Not implemented")



@router.get("/deposits/{deposit_id}/refund")
async def get_deposits__deposit_id__refund(
    deposit_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /deposits/{deposit_id}/refund information."""
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="Not implemented")



@router.get("/institutional-cards/{card_id}/checkout")
async def get_institutional_cards__card_id__checkout(
    card_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /institutional-cards/{card_id}/checkout information."""
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="Not implemented")

