"""
Staff - Circulation Operations API Endpoints

Provides endpoints for:
- Staff checkout/checkin
- Checkout listing
- Override renewal
"""
from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.authorization import get_checkout_duration
from ...core.database import get_db
from ...models.catalog import CatalogItem, ItemStatus
from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ...models.user import User, UserRole
from ...schemas.circulation import CheckoutResponse
from .auth import get_current_user

router = APIRouter(prefix="/staff", tags=["staff-circulation"])

LOAN_PERIOD_DAYS = 21
HOLD_EXPIRY_DAYS = 7


async def require_staff_role(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that requires the user to have staff or admin role."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN]:
        raise HTTPException(
            status_code=403, detail="Staff or admin role required"
        )
    return current_user


class StaffCheckout(BaseModel):
    patron_id: int
    barcode: str


class StaffCheckin(BaseModel):
    barcode: str


class CheckoutListResponse(BaseModel):
    checkouts: list[CheckoutResponse]
    total_count: int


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
    """Staff can renew a checkout even if there are holds on the item."""
    result = await db.execute(select(Checkout).where(Checkout.id == checkout_id))
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        raise HTTPException(
            status_code=400, detail="Only active checkouts can be renewed"
        )

    patron_result = await db.execute(select(User).where(User.id == checkout.user_id))
    patron = patron_result.scalar_one_or_none()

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
