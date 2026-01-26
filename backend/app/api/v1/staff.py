from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, EmailStr
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.authorization import get_checkout_duration, get_user_role_settings
from ...core.database import get_db
from ...models.catalog import CatalogItem, ItemStatus
from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ...models.fine import Fine, FineStatus, FineType
from ...models.user import User, UserRole
from ...schemas.circulation import CheckoutResponse, HoldResponse
from ...schemas.fine import (FineCreate, FineListResponse, FinePayment,
                             FineResponse, FineWaive)
from ...schemas.user import UserResponse, UserUpdate
from .auth import get_current_user

router = APIRouter(prefix="/staff", tags=["staff"])

LOAN_PERIOD_DAYS = 21
HOLD_EXPIRY_DAYS = 7


# =============================================================================
# Staff Authentication Dependency
# =============================================================================


async def require_staff_role(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that requires the user to have staff or admin role."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Staff or admin role required"
        )
    return current_user


# =============================================================================
# Pydantic Schemas for Staff Operations
# =============================================================================


class StaffCheckout(BaseModel):
    patron_id: int
    barcode: str


class StaffCheckin(BaseModel):
    barcode: str


class PatronBlock(BaseModel):
    blocked: bool
    reason: str | None = None


class PatronDetailResponse(UserResponse):
    checkouts: List[CheckoutResponse] = []
    holds: List[HoldResponse] = []
    fines: List[FineResponse] = []
    total_fines_owed: Decimal = Decimal("0.00")


class PatronListResponse(BaseModel):
    patrons: List[UserResponse]
    total_count: int


class CheckoutListResponse(BaseModel):
    checkouts: List[CheckoutResponse]
    total_count: int


class CirculationReport(BaseModel):
    date: date
    checkouts_today: int
    returns_today: int
    overdue_count: int
    active_holds: int
    new_patrons_today: int


class PopularItem(BaseModel):
    item_id: int
    title: str
    author: str | None
    checkout_count: int


class PopularItemsReport(BaseModel):
    items: List[PopularItem]
    period_days: int


# =============================================================================
# Patron Management Endpoints
# =============================================================================


@router.get("/patrons", response_model=PatronListResponse)
async def list_patrons(
    search: Optional[str] = Query(
        None, description="Search by name, email, or card number"
    ),
    is_active: Optional[bool] = Query(None, description="Filter by active status"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Search and list all patrons."""
    query = select(User).where(User.role == UserRole.PATRON)
    count_query = select(func.count(User.id)).where(User.role == UserRole.PATRON)

    if search:
        search_filter = or_(
            User.first_name.ilike(f"%{search}%"),
            User.last_name.ilike(f"%{search}%"),
            User.email.ilike(f"%{search}%"),
            User.library_card.ilike(f"%{search}%"),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    if is_active is not None:
        query = query.where(User.is_active == is_active)
        count_query = count_query.where(User.is_active == is_active)

    total_result = await db.execute(count_query)
    total_count = total_result.scalar() or 0

    result = await db.execute(
        query.order_by(User.last_name, User.first_name).offset(offset).limit(limit)
    )
    patrons = result.scalars().all()

    return PatronListResponse(
        patrons=[UserResponse.model_validate(p) for p in patrons],
        total_count=total_count,
    )


@router.get("/patrons/{patron_id}", response_model=PatronDetailResponse)
async def get_patron_detail(
    patron_id: int,
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Get detailed patron info including checkouts, holds, and fines."""
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=404, detail="Patron not found")

    checkouts_result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(
            Checkout.user_id == patron_id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
        .order_by(Checkout.due_date)
    )
    checkouts = [
        CheckoutResponse(
            id=c.id,
            user_id=c.user_id,
            item_id=c.item_id,
            status=c.status,
            checked_out_at=c.checked_out_at,
            due_date=c.due_date,
            returned_at=c.returned_at,
            renewal_count=c.renewal_count,
            item_title=item.title,
            item_author=item.author,
        )
        for c, item in checkouts_result.all()
    ]

    holds_result = await db.execute(
        select(Hold, CatalogItem)
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(
            Hold.user_id == patron_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .order_by(Hold.created_at)
    )
    holds = [
        HoldResponse(
            id=h.id,
            user_id=h.user_id,
            item_id=h.item_id,
            status=h.status,
            position=h.position,
            created_at=h.created_at,
            notified_at=h.notified_at,
            expires_at=h.expires_at,
            item_title=item.title,
            item_author=item.author,
        )
        for h, item in holds_result.all()
    ]

    fines_result = await db.execute(
        select(Fine)
        .where(
            Fine.user_id == patron_id,
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial]),
        )
        .order_by(Fine.created_at.desc())
    )
    fines_list = fines_result.scalars().all()
    fines = [
        FineResponse(
            id=f.id,
            user_id=f.user_id,
            checkout_id=f.checkout_id,
            fine_type=f.fine_type,
            status=f.status,
            amount=f.amount,
            amount_paid=f.amount_paid,
            balance=f.amount - f.amount_paid,
            description=f.description,
            notes=f.notes,
            created_at=f.created_at,
            paid_at=f.paid_at,
            waived_at=f.waived_at,
            waived_by_id=f.waived_by_id,
        )
        for f in fines_list
    ]

    total_owed = sum(f.balance for f in fines)

    return PatronDetailResponse(
        id=patron.id,
        email=patron.email,
        first_name=patron.first_name,
        last_name=patron.last_name,
        role=patron.role,
        is_active=patron.is_active,
        library_card=patron.library_card,
        phone=patron.phone,
        address=patron.address,
        created_at=patron.created_at,
        checkouts=checkouts,
        holds=holds,
        fines=fines,
        total_fines_owed=total_owed,
    )


@router.put("/patrons/{patron_id}", response_model=UserResponse)
async def update_patron(
    patron_id: int,
    patron_update: UserUpdate,
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Update patron information."""
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=404, detail="Patron not found")

    update_data = patron_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(patron, field, value)

    await db.commit()
    await db.refresh(patron)
    return patron


@router.post("/patrons/{patron_id}/block", response_model=UserResponse)
async def block_unblock_patron(
    patron_id: int,
    block_data: PatronBlock,
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Block or unblock a patron account."""
    result = await db.execute(select(User).where(User.id == patron_id))
    patron = result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=404, detail="Patron not found")

    patron.is_active = not block_data.blocked

    await db.commit()
    await db.refresh(patron)
    return patron


# =============================================================================
# Staff Circulation Endpoints
# =============================================================================


@router.post("/checkout", response_model=CheckoutResponse)
async def staff_checkout(
    checkout_data: StaffCheckout,
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Staff checkout an item FOR a patron."""
    patron_result = await db.execute(
        select(User).where(User.id == checkout_data.patron_id)
    )
    patron = patron_result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=404, detail="Patron not found")
    if not patron.is_active:
        raise HTTPException(status_code=400, detail="Patron account is blocked")

    item_result = await db.execute(
        select(CatalogItem).where(CatalogItem.barcode == checkout_data.barcode)
    )
    item = item_result.scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=404, detail="Item not found with that barcode")

    if item.status == ItemStatus.on_hold:
        hold_result = await db.execute(
            select(Hold).where(
                Hold.item_id == item.id,
                Hold.user_id == checkout_data.patron_id,
                Hold.status == HoldStatus.ready,
            )
        )
        ready_hold = hold_result.scalar_one_or_none()
        if ready_hold:
            ready_hold.status = HoldStatus.fulfilled
        else:
            raise HTTPException(
                status_code=400, detail="Item is on hold for another patron"
            )
    elif item.status != ItemStatus.available:
        raise HTTPException(
            status_code=400,
            detail=f"Item is not available for checkout (status: {item.status})",
        )

    existing = await db.execute(
        select(Checkout).where(
            Checkout.user_id == checkout_data.patron_id,
            Checkout.item_id == item.id,
            Checkout.status == CheckoutStatus.active,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=400, detail="Patron already has this item checked out"
        )

    # Use patron's role-based checkout duration
    loan_period = await get_checkout_duration(patron, db)
    due_date = datetime.now() + timedelta(days=loan_period)
    checkout = Checkout(
        user_id=checkout_data.patron_id,
        item_id=item.id,
        due_date=due_date,
        status=CheckoutStatus.active,
    )
    db.add(checkout)

    item.status = ItemStatus.checked_out

    await db.commit()
    await db.refresh(checkout)

    return CheckoutResponse(
        id=checkout.id,
        user_id=checkout.user_id,
        item_id=checkout.item_id,
        status=checkout.status,
        checked_out_at=checkout.checked_out_at,
        due_date=checkout.due_date,
        returned_at=checkout.returned_at,
        renewal_count=checkout.renewal_count,
        item_title=item.title,
        item_author=item.author,
    )


@router.post("/checkin/{checkout_id}", response_model=CheckoutResponse)
async def staff_checkin(
    checkout_id: int,
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Staff check-in any item."""
    result = await db.execute(select(Checkout).where(Checkout.id == checkout_id))
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        raise HTTPException(status_code=400, detail="This checkout is not active")

    item_result = await db.execute(
        select(CatalogItem).where(CatalogItem.id == checkout.item_id)
    )
    item = item_result.scalar_one_or_none()

    checkout.status = CheckoutStatus.returned
    checkout.returned_at = datetime.now()

    hold_result = await db.execute(
        select(Hold)
        .where(Hold.item_id == checkout.item_id, Hold.status == HoldStatus.pending)
        .order_by(Hold.position)
    )
    next_hold = hold_result.scalar_one_or_none()

    if next_hold:
        item.status = ItemStatus.on_hold
        next_hold.status = HoldStatus.ready
        next_hold.notified_at = datetime.now()
        next_hold.expires_at = datetime.now() + timedelta(days=HOLD_EXPIRY_DAYS)
    else:
        item.status = ItemStatus.available

    await db.commit()
    await db.refresh(checkout)

    return CheckoutResponse(
        id=checkout.id,
        user_id=checkout.user_id,
        item_id=checkout.item_id,
        status=checkout.status,
        checked_out_at=checkout.checked_out_at,
        due_date=checkout.due_date,
        returned_at=checkout.returned_at,
        renewal_count=checkout.renewal_count,
        item_title=item.title if item else None,
        item_author=item.author if item else None,
    )


@router.get("/checkouts", response_model=CheckoutListResponse)
async def list_all_checkouts(
    patron_id: Optional[int] = Query(None, description="Filter by patron ID"),
    status: Optional[CheckoutStatus] = Query(None, description="Filter by status"),
    overdue_only: bool = Query(False, description="Show only overdue checkouts"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Get all active checkouts with filters."""
    query = (
        select(Checkout, CatalogItem, User)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .join(User, Checkout.user_id == User.id)
    )
    count_query = select(func.count(Checkout.id))

    if status:
        query = query.where(Checkout.status == status)
        count_query = count_query.where(Checkout.status == status)
    else:
        query = query.where(
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue])
        )
        count_query = count_query.where(
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue])
        )

    if patron_id:
        query = query.where(Checkout.user_id == patron_id)
        count_query = count_query.where(Checkout.user_id == patron_id)

    if overdue_only:
        now = datetime.now()
        query = query.where(Checkout.due_date < now)
        count_query = count_query.where(Checkout.due_date < now)

    total_result = await db.execute(count_query)
    total_count = total_result.scalar() or 0

    result = await db.execute(
        query.order_by(Checkout.due_date).offset(offset).limit(limit)
    )
    rows = result.all()

    checkouts = [
        CheckoutResponse(
            id=checkout.id,
            user_id=checkout.user_id,
            item_id=checkout.item_id,
            status=checkout.status,
            checked_out_at=checkout.checked_out_at,
            due_date=checkout.due_date,
            returned_at=checkout.returned_at,
            renewal_count=checkout.renewal_count,
            item_title=item.title,
            item_author=item.author,
        )
        for checkout, item, user in rows
    ]

    return CheckoutListResponse(checkouts=checkouts, total_count=total_count)


@router.post("/override-renew/{checkout_id}", response_model=CheckoutResponse)
async def staff_override_renew(
    checkout_id: int,
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Staff can renew a checkout even if there are holds on the item.

    Note: This bypasses the hold check but still respects the patron's
    role-based loan period and increments the renewal count.
    """
    result = await db.execute(select(Checkout).where(Checkout.id == checkout_id))
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        raise HTTPException(
            status_code=400, detail="Only active checkouts can be renewed"
        )

    # Get the patron to determine their role-based loan period
    patron_result = await db.execute(select(User).where(User.id == checkout.user_id))
    patron = patron_result.scalar_one_or_none()

    # Use role-based loan period for the patron
    loan_period = await get_checkout_duration(patron, db) if patron else LOAN_PERIOD_DAYS

    item_result = await db.execute(
        select(CatalogItem).where(CatalogItem.id == checkout.item_id)
    )
    item = item_result.scalar_one_or_none()

    checkout.due_date = checkout.due_date + timedelta(days=loan_period)
    checkout.renewal_count += 1
    checkout.status = CheckoutStatus.active

    await db.commit()
    await db.refresh(checkout)

    return CheckoutResponse(
        id=checkout.id,
        user_id=checkout.user_id,
        item_id=checkout.item_id,
        status=checkout.status,
        checked_out_at=checkout.checked_out_at,
        due_date=checkout.due_date,
        returned_at=checkout.returned_at,
        renewal_count=checkout.renewal_count,
        item_title=item.title if item else None,
        item_author=item.author if item else None,
    )


@router.post("/checkin-barcode")
async def staff_checkin_barcode(
    checkin_data: StaffCheckin,
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Staff check-in item by barcode."""
    item_result = await db.execute(
        select(CatalogItem).where(CatalogItem.barcode == checkin_data.barcode)
    )
    item = item_result.scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=404, detail="Item not found with that barcode")

    checkout_result = await db.execute(
        select(Checkout).where(
            Checkout.item_id == item.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )
    checkout = checkout_result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(
            status_code=404, detail="No active checkout found for this item"
        )

    checkout.status = CheckoutStatus.returned
    checkout.returned_at = datetime.now()

    hold_result = await db.execute(
        select(Hold)
        .where(Hold.item_id == item.id, Hold.status == HoldStatus.pending)
        .order_by(Hold.position)
    )
    next_hold = hold_result.scalar_one_or_none()

    if next_hold:
        item.status = ItemStatus.on_hold
        next_hold.status = HoldStatus.ready
        next_hold.notified_at = datetime.now()
        next_hold.expires_at = datetime.now() + timedelta(days=7)
    else:
        item.status = ItemStatus.available

    await db.commit()
    await db.refresh(checkout)

    return {
        "message": "Item checked in successfully",
        "checkout": CheckoutResponse(
            id=checkout.id,
            user_id=checkout.user_id,
            item_id=checkout.item_id,
            status=checkout.status,
            checked_out_at=checkout.checked_out_at,
            due_date=checkout.due_date,
            returned_at=checkout.returned_at,
            renewal_count=checkout.renewal_count,
            item_title=item.title,
            item_author=item.author,
        ),
    }


# =============================================================================
# Fines Management Endpoints
# =============================================================================


@router.get("/fines", response_model=FineListResponse)
async def list_fines(
    patron_id: Optional[int] = Query(None, description="Filter by patron ID"),
    status: Optional[FineStatus] = Query(None, description="Filter by fine status"),
    unpaid_only: bool = Query(False, description="Show only unpaid fines"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """List all fines with filters."""
    query = select(Fine, User).join(User, Fine.user_id == User.id)
    count_query = select(func.count(Fine.id))
    total_unpaid_query = select(func.sum(Fine.amount - Fine.amount_paid)).where(
        Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
    )

    if patron_id:
        query = query.where(Fine.user_id == patron_id)
        count_query = count_query.where(Fine.user_id == patron_id)
        total_unpaid_query = total_unpaid_query.where(Fine.user_id == patron_id)

    if status:
        query = query.where(Fine.status == status)
        count_query = count_query.where(Fine.status == status)
    elif unpaid_only:
        query = query.where(Fine.status.in_([FineStatus.unpaid, FineStatus.partial]))
        count_query = count_query.where(
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
        )

    total_result = await db.execute(count_query)
    total_count = total_result.scalar() or 0

    unpaid_result = await db.execute(total_unpaid_query)
    total_unpaid = unpaid_result.scalar() or Decimal("0.00")

    result = await db.execute(
        query.order_by(Fine.created_at.desc()).offset(offset).limit(limit)
    )
    rows = result.all()

    fines = [
        FineResponse(
            id=fine.id,
            user_id=fine.user_id,
            checkout_id=fine.checkout_id,
            fine_type=fine.fine_type,
            status=fine.status,
            amount=fine.amount,
            amount_paid=fine.amount_paid,
            balance=fine.amount - fine.amount_paid,
            description=fine.description,
            notes=fine.notes,
            created_at=fine.created_at,
            paid_at=fine.paid_at,
            waived_at=fine.waived_at,
            waived_by_id=fine.waived_by_id,
            patron_name=f"{user.first_name} {user.last_name}",
            patron_email=user.email,
            patron_library_card=user.library_card,
        )
        for fine, user in rows
    ]

    return FineListResponse(
        fines=fines, total_count=total_count, total_unpaid=total_unpaid
    )


@router.post("/fines", response_model=FineResponse)
async def create_fine(
    fine_data: FineCreate,
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Create a new fine for a patron."""
    patron_result = await db.execute(select(User).where(User.id == fine_data.user_id))
    patron = patron_result.scalar_one_or_none()

    if not patron:
        raise HTTPException(status_code=404, detail="Patron not found")

    if fine_data.checkout_id:
        checkout_result = await db.execute(
            select(Checkout).where(Checkout.id == fine_data.checkout_id)
        )
        if not checkout_result.scalar_one_or_none():
            raise HTTPException(status_code=404, detail="Checkout not found")

    fine = Fine(
        user_id=fine_data.user_id,
        checkout_id=fine_data.checkout_id,
        fine_type=fine_data.fine_type,
        amount=fine_data.amount,
        description=fine_data.description,
        notes=fine_data.notes,
        status=FineStatus.unpaid,
    )
    db.add(fine)
    await db.commit()
    await db.refresh(fine)

    return FineResponse(
        id=fine.id,
        user_id=fine.user_id,
        checkout_id=fine.checkout_id,
        fine_type=fine.fine_type,
        status=fine.status,
        amount=fine.amount,
        amount_paid=fine.amount_paid,
        balance=fine.amount - fine.amount_paid,
        description=fine.description,
        notes=fine.notes,
        created_at=fine.created_at,
        paid_at=fine.paid_at,
        waived_at=fine.waived_at,
        waived_by_id=fine.waived_by_id,
        patron_name=f"{patron.first_name} {patron.last_name}",
        patron_email=patron.email,
        patron_library_card=patron.library_card,
    )


@router.post("/fines/{fine_id}/waive", response_model=FineResponse)
async def waive_fine(
    fine_id: int,
    waive_data: FineWaive,
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Waive a fine."""
    result = await db.execute(select(Fine).where(Fine.id == fine_id))
    fine = result.scalar_one_or_none()

    if not fine:
        raise HTTPException(status_code=404, detail="Fine not found")

    if fine.status in [FineStatus.paid, FineStatus.waived]:
        raise HTTPException(status_code=400, detail=f"Fine is already {fine.status}")

    patron_result = await db.execute(select(User).where(User.id == fine.user_id))
    patron = patron_result.scalar_one_or_none()

    fine.status = FineStatus.waived
    fine.waived_at = datetime.now()
    fine.waived_by_id = staff_user.id
    fine.notes = (fine.notes or "") + f"\nWaived: {waive_data.reason}"

    await db.commit()
    await db.refresh(fine)

    return FineResponse(
        id=fine.id,
        user_id=fine.user_id,
        checkout_id=fine.checkout_id,
        fine_type=fine.fine_type,
        status=fine.status,
        amount=fine.amount,
        amount_paid=fine.amount_paid,
        balance=Decimal("0.00"),
        description=fine.description,
        notes=fine.notes,
        created_at=fine.created_at,
        paid_at=fine.paid_at,
        waived_at=fine.waived_at,
        waived_by_id=fine.waived_by_id,
        patron_name=f"{patron.first_name} {patron.last_name}" if patron else None,
        patron_email=patron.email if patron else None,
        patron_library_card=patron.library_card if patron else None,
    )


@router.post("/fines/{fine_id}/pay", response_model=FineResponse)
async def record_payment(
    fine_id: int,
    payment_data: FinePayment,
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Record a payment toward a fine."""
    result = await db.execute(select(Fine).where(Fine.id == fine_id))
    fine = result.scalar_one_or_none()

    if not fine:
        raise HTTPException(status_code=404, detail="Fine not found")

    if fine.status in [FineStatus.paid, FineStatus.waived]:
        raise HTTPException(status_code=400, detail=f"Fine is already {fine.status}")

    patron_result = await db.execute(select(User).where(User.id == fine.user_id))
    patron = patron_result.scalar_one_or_none()

    new_amount_paid = fine.amount_paid + payment_data.amount
    remaining_balance = fine.amount - new_amount_paid

    if remaining_balance < 0:
        raise HTTPException(
            status_code=400,
            detail=f"Payment of {payment_data.amount} exceeds remaining balance of {fine.amount - fine.amount_paid}",
        )

    fine.amount_paid = new_amount_paid

    if remaining_balance == 0:
        fine.status = FineStatus.paid
        fine.paid_at = datetime.now()
    else:
        fine.status = FineStatus.partial

    if payment_data.notes:
        fine.notes = (fine.notes or "") + f"\nPayment: {payment_data.notes}"

    await db.commit()
    await db.refresh(fine)

    return FineResponse(
        id=fine.id,
        user_id=fine.user_id,
        checkout_id=fine.checkout_id,
        fine_type=fine.fine_type,
        status=fine.status,
        amount=fine.amount,
        amount_paid=fine.amount_paid,
        balance=fine.amount - fine.amount_paid,
        description=fine.description,
        notes=fine.notes,
        created_at=fine.created_at,
        paid_at=fine.paid_at,
        waived_at=fine.waived_at,
        waived_by_id=fine.waived_by_id,
        patron_name=f"{patron.first_name} {patron.last_name}" if patron else None,
        patron_email=patron.email if patron else None,
        patron_library_card=patron.library_card if patron else None,
    )


# =============================================================================
# Reporting Endpoints
# =============================================================================


@router.get("/reports/circulation", response_model=CirculationReport)
async def get_circulation_report(
    report_date: Optional[date] = Query(
        None, description="Date for report (defaults to today)"
    ),
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Get circulation statistics for a given day."""
    target_date = report_date or date.today()
    start_of_day = datetime.combine(target_date, datetime.min.time())
    end_of_day = datetime.combine(target_date, datetime.max.time())

    checkouts_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.checked_out_at >= start_of_day,
            Checkout.checked_out_at <= end_of_day,
        )
    )
    checkouts_today = checkouts_result.scalar() or 0

    returns_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.returned_at >= start_of_day, Checkout.returned_at <= end_of_day
        )
    )
    returns_today = returns_result.scalar() or 0

    now = datetime.now()
    overdue_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.status == CheckoutStatus.active, Checkout.due_date < now
        )
    )
    overdue_count = overdue_result.scalar() or 0

    holds_result = await db.execute(
        select(func.count(Hold.id)).where(
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready])
        )
    )
    active_holds = holds_result.scalar() or 0

    patrons_result = await db.execute(
        select(func.count(User.id)).where(
            User.role == UserRole.PATRON,
            User.created_at >= start_of_day,
            User.created_at <= end_of_day,
        )
    )
    new_patrons_today = patrons_result.scalar() or 0

    return CirculationReport(
        date=target_date,
        checkouts_today=checkouts_today,
        returns_today=returns_today,
        overdue_count=overdue_count,
        active_holds=active_holds,
        new_patrons_today=new_patrons_today,
    )


@router.get("/reports/popular", response_model=PopularItemsReport)
async def get_popular_items(
    days: int = Query(30, ge=1, le=365, description="Number of days to analyze"),
    limit: int = Query(10, ge=1, le=50, description="Number of items to return"),
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Get the most popular items based on checkout count."""
    cutoff_date = datetime.now() - timedelta(days=days)

    result = await db.execute(
        select(
            CatalogItem.id,
            CatalogItem.title,
            CatalogItem.author,
            func.count(Checkout.id).label("checkout_count"),
        )
        .join(Checkout, CatalogItem.id == Checkout.item_id)
        .where(Checkout.checked_out_at >= cutoff_date)
        .group_by(CatalogItem.id, CatalogItem.title, CatalogItem.author)
        .order_by(func.count(Checkout.id).desc())
        .limit(limit)
    )
    rows = result.all()

    items = [
        PopularItem(
            item_id=row.id,
            title=row.title,
            author=row.author,
            checkout_count=row.checkout_count,
        )
        for row in rows
    ]

    return PopularItemsReport(items=items, period_days=days)


# =============================================================================
# Staff Catalog Management Endpoints
# =============================================================================

from ...schemas.catalog import (CatalogItemCreate, CatalogItemResponse,
                                CatalogItemUpdate)


class CatalogSearchResponse(BaseModel):
    items: List[CatalogItemResponse]
    total: int
    page: int
    per_page: int
    pages: int


@router.get("/catalog", response_model=CatalogSearchResponse)
async def staff_search_catalog(
    q: Optional[str] = Query(None, description="Search query"),
    item_type: Optional[str] = Query(None, description="Filter by item type"),
    status: Optional[str] = Query(None, description="Filter by status"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Search catalog items with staff access."""
    query = select(CatalogItem)
    count_query = select(func.count(CatalogItem.id))

    if q:
        search = f"%{q}%"
        search_filter = or_(
            CatalogItem.title.ilike(search),
            CatalogItem.author.ilike(search),
            CatalogItem.isbn.ilike(search),
            CatalogItem.barcode.ilike(search),
            CatalogItem.subjects.ilike(search),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    if item_type:
        query = query.where(CatalogItem.item_type == item_type)
        count_query = count_query.where(CatalogItem.item_type == item_type)

    if status:
        query = query.where(CatalogItem.status == status)
        count_query = count_query.where(CatalogItem.status == status)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page).order_by(CatalogItem.title)

    result = await db.execute(query)
    items = result.scalars().all()

    return CatalogSearchResponse(
        items=[CatalogItemResponse.model_validate(item) for item in items],
        total=total,
        page=page,
        per_page=per_page,
        pages=(total + per_page - 1) // per_page if total > 0 else 0,
    )


@router.post("/catalog", response_model=CatalogItemResponse)
async def staff_create_catalog_item(
    item_in: CatalogItemCreate,
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Create a new catalog item (staff only)."""
    item = CatalogItem(**item_in.model_dump())
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.get("/catalog/{item_id}", response_model=CatalogItemResponse)
async def staff_get_catalog_item(
    item_id: int,
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Get a catalog item by ID (staff only)."""
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


@router.put("/catalog/{item_id}", response_model=CatalogItemResponse)
async def staff_update_catalog_item(
    item_id: int,
    item_in: CatalogItemUpdate,
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Update a catalog item (staff only)."""
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    update_data = item_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)

    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/catalog/{item_id}")
async def staff_delete_catalog_item(
    item_id: int,
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Delete a catalog item (staff only)."""
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # Check for active checkouts
    checkout_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.item_id == item_id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )
    active_checkouts = checkout_result.scalar() or 0
    if active_checkouts > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete item with {active_checkouts} active checkout(s)",
        )

    # Check for pending holds
    hold_result = await db.execute(
        select(func.count(Hold.id)).where(
            Hold.item_id == item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
    )
    active_holds = hold_result.scalar() or 0
    if active_holds > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete item with {active_holds} active hold(s)",
        )

    await db.delete(item)
    await db.commit()
    return {"ok": True, "message": "Item deleted successfully"}


# =============================================================================
# Dashboard Endpoints
# =============================================================================


class DashboardActivity(BaseModel):
    """Recent activity item"""

    type: str  # "checkout", "return", "hold", "fine"
    timestamp: datetime
    patron_name: str
    patron_email: str
    item_title: Optional[str] = None
    details: Optional[str] = None


class DashboardActivityResponse(BaseModel):
    """List of recent activities"""

    activities: List[DashboardActivity]


class DashboardStats(BaseModel):
    """Dashboard statistics"""

    active_checkouts: int
    overdue_count: int
    pending_holds: int
    ready_holds: int
    total_patrons: int
    active_patrons_30d: int
    outstanding_fines_total: Decimal
    patrons_with_fines: int
    checkouts_today: int
    returns_today: int


@router.get("/dashboard/activity", response_model=DashboardActivityResponse)
async def get_dashboard_activity(
    limit: int = Query(10, ge=1, le=50),
    staff_user: User = Depends(require_staff_role),
    db: AsyncSession = Depends(get_db),
):
    """Get recent activity for staff dashboard"""
    activities = []

    # Get recent checkouts
    checkouts_result = await db.execute(
        select(Checkout, CatalogItem, User)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .join(User, Checkout.user_id == User.id)
        .order_by(Checkout.checked_out_at.desc())
        .limit(limit)
    )
    for checkout, item, user in checkouts_result.all():
        activities.append(
            DashboardActivity(
                type="checkout",
                timestamp=checkout.checked_out_at,
                patron_name=f"{user.first_name} {user.last_name}",
                patron_email=user.email,
                item_title=item.title,
                details=f"Due {checkout.due_date.strftime('%Y-%m-%d')}",
            )
        )

    # Get recent returns
    returns_result = await db.execute(
        select(Checkout, CatalogItem, User)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .join(User, Checkout.user_id == User.id)
        .where(Checkout.returned_at.isnot(None))
        .order_by(Checkout.returned_at.desc())
        .limit(limit)
    )
    for checkout, item, user in returns_result.all():
        if checkout.returned_at:
            activities.append(
                DashboardActivity(
                    type="return",
                    timestamp=checkout.returned_at,
                    patron_name=f"{user.first_name} {user.last_name}",
                    patron_email=user.email,
                    item_title=item.title,
                    details="Returned",
                )
            )

    # Sort by timestamp and limit
    activities.sort(key=lambda x: x.timestamp, reverse=True)
    activities = activities[:limit]

    return DashboardActivityResponse(activities=activities)


@router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(
    staff_user: User = Depends(require_staff_role), db: AsyncSession = Depends(get_db)
):
    """Get statistics for staff dashboard"""

    # Active checkouts
    active_checkouts_result = await db.execute(
        select(func.count(Checkout.id)).where(Checkout.status == CheckoutStatus.active)
    )
    active_checkouts = active_checkouts_result.scalar() or 0

    # Overdue count
    overdue_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.status == CheckoutStatus.active, Checkout.due_date < datetime.now()
        )
    )
    overdue_count = overdue_result.scalar() or 0

    # Pending holds
    pending_holds_result = await db.execute(
        select(func.count(Hold.id)).where(Hold.status == HoldStatus.pending)
    )
    pending_holds = pending_holds_result.scalar() or 0

    # Ready holds
    ready_holds_result = await db.execute(
        select(func.count(Hold.id)).where(Hold.status == HoldStatus.ready)
    )
    ready_holds = ready_holds_result.scalar() or 0

    # Total patrons
    total_patrons_result = await db.execute(
        select(func.count(User.id)).where(User.role == UserRole.PATRON)
    )
    total_patrons = total_patrons_result.scalar() or 0

    # Active patrons in last 30 days (patrons with checkouts)
    thirty_days_ago = datetime.now() - timedelta(days=30)
    active_patrons_result = await db.execute(
        select(func.count(func.distinct(Checkout.user_id))).where(
            Checkout.checked_out_at >= thirty_days_ago
        )
    )
    active_patrons_30d = active_patrons_result.scalar() or 0

    # Outstanding fines total
    outstanding_fines_result = await db.execute(
        select(func.sum(Fine.amount - Fine.amount_paid)).where(
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
        )
    )
    outstanding_fines_total = outstanding_fines_result.scalar() or Decimal("0.00")

    # Patrons with fines
    patrons_with_fines_result = await db.execute(
        select(func.count(func.distinct(Fine.user_id))).where(
            Fine.status.in_([FineStatus.unpaid, FineStatus.partial])
        )
    )
    patrons_with_fines = patrons_with_fines_result.scalar() or 0

    # Checkouts today
    today_start = datetime.combine(date.today(), datetime.min.time())
    today_end = datetime.combine(date.today(), datetime.max.time())
    checkouts_today_result = await db.execute(
        select(func.count(Checkout.id)).where(
            Checkout.checked_out_at >= today_start, Checkout.checked_out_at <= today_end
        )
    )
    checkouts_today = checkouts_today_result.scalar() or 0

    # Returns today
    returns_today_result = await db.execute(
        select(func.count(Checkout.id)).where(
            and_(
                Checkout.returned_at.isnot(None),
                Checkout.returned_at >= today_start,
                Checkout.returned_at <= today_end,
            )
        )
    )
    returns_today = returns_today_result.scalar() or 0

    return DashboardStats(
        active_checkouts=active_checkouts,
        overdue_count=overdue_count,
        pending_holds=pending_holds,
        ready_holds=ready_holds,
        total_patrons=total_patrons,
        active_patrons_30d=active_patrons_30d,
        outstanding_fines_total=outstanding_fines_total,
        patrons_with_fines=patrons_with_fines,
        checkouts_today=checkouts_today,
        returns_today=returns_today,
    )
