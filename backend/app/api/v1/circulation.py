from datetime import datetime, timedelta
from decimal import Decimal
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.authorization import (get_checkout_duration, get_checkout_limit,
                                   get_max_renewals, get_user_role_settings)
from ...core.database import get_db
from ...models.catalog import CatalogItem, ItemStatus
from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ...models.fine import Fine, FineStatus, FineType
from ...models.lifecycle import LifecycleEventType
from ...models.permission import RoleSettings
from ...models.user import User
from ...schemas.circulation import (CheckoutCreate, CheckoutResponse,
                                    HoldCreate, HoldResponse)
from ...schemas.fine import FineResponse, FineSummary
from .auth import get_current_user
from .lifecycle import create_lifecycle_event

router = APIRouter(prefix="/circulation", tags=["circulation"])

LOAN_PERIOD_DAYS = 21
HOLD_EXPIRY_DAYS = 7
OVERDUE_FINE_PER_DAY = Decimal("0.25")


# ============ Hold Expiration Processing ============


async def process_expired_holds(db: AsyncSession) -> int:
    """
    Process all expired holds: transition to expired status and advance queues.

    Returns the number of holds that were expired.
    """
    now = datetime.now()

    # Find all ready holds that have expired
    expired_holds_result = await db.execute(
        select(Hold).where(
            Hold.status == HoldStatus.ready,
            Hold.expires_at.isnot(None),
            Hold.expires_at < now,
        )
    )
    expired_holds = expired_holds_result.scalars().all()

    expired_count = 0
    for hold in expired_holds:
        # Mark as expired
        hold.status = HoldStatus.expired
        expired_count += 1

        # Get the item
        item_result = await db.execute(
            select(CatalogItem).where(CatalogItem.id == hold.item_id)
        )
        item = item_result.scalar_one_or_none()

        # Update positions for remaining holds
        remaining_holds = await db.execute(
            select(Hold)
            .where(
                Hold.item_id == hold.item_id,
                Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
                Hold.position > hold.position,
            )
            .order_by(Hold.position)
        )
        for remaining_hold in remaining_holds.scalars().all():
            remaining_hold.position -= 1

        # Advance next hold in queue to ready
        next_hold_result = await db.execute(
            select(Hold)
            .where(Hold.item_id == hold.item_id, Hold.status == HoldStatus.pending)
            .order_by(Hold.position)
        )
        next_hold = next_hold_result.scalar_one_or_none()

        if next_hold:
            next_hold.status = HoldStatus.ready
            next_hold.notified_at = now
            next_hold.expires_at = now + timedelta(days=HOLD_EXPIRY_DAYS)
        elif item and item.status == ItemStatus.on_hold:
            # No more holds, make item available
            item.status = ItemStatus.available

    return expired_count


async def check_and_expire_hold(hold: Hold, db: AsyncSession) -> bool:
    """
    Check if a single hold is expired and process it if so.

    Returns True if the hold was expired.
    """
    if hold.status != HoldStatus.ready:
        return False

    if hold.expires_at is None:
        return False

    now = datetime.now()
    if hold.expires_at >= now:
        return False

    # Process this expired hold
    hold.status = HoldStatus.expired

    # Get the item
    item_result = await db.execute(
        select(CatalogItem).where(CatalogItem.id == hold.item_id)
    )
    item = item_result.scalar_one_or_none()

    # Update positions for remaining holds
    remaining_holds = await db.execute(
        select(Hold)
        .where(
            Hold.item_id == hold.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
            Hold.position > hold.position,
        )
        .order_by(Hold.position)
    )
    for remaining_hold in remaining_holds.scalars().all():
        remaining_hold.position -= 1

    # Advance next hold in queue
    next_hold_result = await db.execute(
        select(Hold)
        .where(Hold.item_id == hold.item_id, Hold.status == HoldStatus.pending)
        .order_by(Hold.position)
    )
    next_hold = next_hold_result.scalar_one_or_none()

    if next_hold:
        next_hold.status = HoldStatus.ready
        next_hold.notified_at = now
        next_hold.expires_at = now + timedelta(days=HOLD_EXPIRY_DAYS)
    elif item and item.status == ItemStatus.on_hold:
        item.status = ItemStatus.available

    return True


async def get_user_loan_period(user, db):
    """Get loan period in days for a user based on their role."""
    settings = await get_user_role_settings(user, db)
    return settings.checkout_duration_days if settings else LOAN_PERIOD_DAYS


async def get_user_hold_expiry(user, db):
    """Get hold expiry in days for a user based on their role."""
    settings = await get_user_role_settings(user, db)
    return settings.hold_duration_days if settings else HOLD_EXPIRY_DAYS


async def check_checkout_limit(user, db):
    """Raise exception if user has reached checkout limit."""
    max_checkouts = await get_checkout_limit(user, db)

    result = await db.execute(
        select(func.count())
        .select_from(Checkout)
        .where(
            Checkout.user_id == user.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )
    current_count = result.scalar() or 0

    if current_count >= max_checkouts:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Checkout limit reached ({current_count}/{max_checkouts}). Return some items first.",
        )


async def check_hold_limit(user, db):
    """Raise exception if user has reached hold limit."""
    settings = await get_user_role_settings(user, db)
    max_holds = settings.max_holds if settings else 5

    result = await db.execute(
        select(func.count())
        .select_from(Hold)
        .where(
            Hold.user_id == user.id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
    )
    current_count = result.scalar() or 0

    if current_count >= max_holds:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Hold limit reached ({current_count}/{max_holds}). Cancel some holds first.",
        )


async def check_and_create_overdue_fine(
    checkout: Checkout, db: AsyncSession, user: User | None = None
) -> Fine | None:
    """Check if checkout is overdue and create a fine or add reading minutes."""
    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        return None

    now = (
        datetime.now(checkout.due_date.tzinfo)
        if checkout.due_date.tzinfo
        else datetime.now()
    )

    if checkout.due_date >= now:
        return None

    overdue_days = (now - checkout.due_date).days
    if overdue_days <= 0:
        return None

    # Get user if not provided
    if user is None:
        user_result = await db.execute(select(User).where(User.id == checkout.user_id))
        user = user_result.scalar_one_or_none()

    if not user:
        return None

    # Check if user's role uses reading minutes instead of fines
    settings_result = await db.execute(
        select(RoleSettings).where(RoleSettings.role == user.role)
    )
    settings = settings_result.scalar_one_or_none()

    if settings and settings.use_reading_minutes:
        # Add reading minutes instead of monetary fine
        minutes_to_add = overdue_days * settings.minutes_per_day_overdue
        # Cap at max
        new_total = user.reading_minutes_owed + minutes_to_add
        user.reading_minutes_owed = min(new_total, settings.max_reading_minutes_owed)
        checkout.status = CheckoutStatus.overdue
        return None  # No monetary fine created

    # Check if user is fine-exempt
    if settings and settings.fine_exempt:
        return None

    # Check if fine already exists for this checkout
    existing_fine = await db.execute(
        select(Fine).where(
            Fine.checkout_id == checkout.id, Fine.fine_type == FineType.overdue
        )
    )
    if existing_fine.scalar_one_or_none():
        return None

    amount = OVERDUE_FINE_PER_DAY * overdue_days
    checkout.status = CheckoutStatus.overdue

    fine = Fine(
        user_id=checkout.user_id,
        checkout_id=checkout.id,
        amount=amount,
        fine_type=FineType.overdue,
        status=FineStatus.unpaid,
        description=f"Overdue by {overdue_days} day(s)",
    )
    db.add(fine)
    return fine


@router.post("/holds/process-expired")
async def process_expired_holds_endpoint(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Process all expired holds - staff/admin only.

    This endpoint transitions expired holds to 'expired' status and
    advances the hold queue for each affected item.
    """
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

    expired_count = await process_expired_holds(db)
    await db.commit()

    return {
        "ok": True,
        "message": f"Processed {expired_count} expired hold(s)",
        "expired_count": expired_count,
    }


@router.post("/checkout", response_model=CheckoutResponse)
async def checkout_item(
    checkout_in: CheckoutCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Checkout an item from the library."""
    # Check user checkout limit based on role settings
    await check_checkout_limit(current_user, db)

    # Use FOR UPDATE to lock the row and prevent race conditions
    result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.id == checkout_in.item_id)
        .with_for_update()
    )
    item = result.scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    if item.status != ItemStatus.available:
        raise HTTPException(
            status_code=400,
            detail=f"Item is not available for checkout (status: {item.status})",
        )

    # Check for existing active checkout (with lock to prevent race)
    existing = await db.execute(
        select(Checkout)
        .where(
            Checkout.item_id == checkout_in.item_id,
            Checkout.status == CheckoutStatus.active,
        )
        .with_for_update()
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=400, detail="This item is already checked out"
        )

    # Check if user already has this specific item
    user_existing = await db.execute(
        select(Checkout).where(
            Checkout.user_id == current_user.id,
            Checkout.item_id == checkout_in.item_id,
            Checkout.status == CheckoutStatus.active,
        )
    )
    if user_existing.scalar_one_or_none():
        raise HTTPException(
            status_code=400, detail="You already have this item checked out"
        )

    # Get loan period from role settings
    loan_period = await get_user_loan_period(current_user, db)
    due_date = datetime.now() + timedelta(days=loan_period)
    checkout = Checkout(
        user_id=current_user.id,
        item_id=checkout_in.item_id,
        due_date=due_date,
        status=CheckoutStatus.active,
    )
    db.add(checkout)
    item.status = ItemStatus.checked_out

    await db.flush()

    # Create lifecycle event if checkout has item_copy_id
    # Note: Currently circulation uses item_id (catalog items), not item_copy_id
    # Lifecycle events will only be created when system migrates to item_copy_id
    if checkout.item_copy_id:
        await create_lifecycle_event(
            db=db,
            item_copy_id=checkout.item_copy_id,
            event_type=LifecycleEventType.CHECKED_OUT,
            description=f"Checked out to patron",
            metadata={"due_date": due_date.isoformat(), "patron_id": current_user.id},
            performed_by_id=current_user.id,
            related_checkout_id=checkout.id,
        )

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


@router.post("/return/{checkout_id}", response_model=CheckoutResponse)
async def return_item(
    checkout_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return a checked out item."""
    result = await db.execute(
        select(Checkout).where(
            Checkout.id == checkout_id, Checkout.user_id == current_user.id
        )
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        raise HTTPException(status_code=400, detail="This checkout is not active")

    item_result = await db.execute(
        select(CatalogItem).where(CatalogItem.id == checkout.item_id)
    )
    item = item_result.scalar_one_or_none()

    await check_and_create_overdue_fine(checkout, db)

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

    # Create lifecycle event if checkout has item_copy_id
    if checkout.item_copy_id:
        await create_lifecycle_event(
            db=db,
            item_copy_id=checkout.item_copy_id,
            event_type=LifecycleEventType.RETURNED,
            description=f"Returned by patron",
            metadata={
                "patron_id": current_user.id,
                "was_overdue": checkout.status == CheckoutStatus.overdue,
            },
            performed_by_id=current_user.id,
            related_checkout_id=checkout.id,
        )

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


@router.get("/checkouts", response_model=List[CheckoutResponse])
async def get_user_checkouts(
    current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    """Get current user's active checkouts."""
    result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(
            Checkout.user_id == current_user.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
        .order_by(Checkout.due_date)
    )
    rows = result.all()

    for checkout, _ in rows:
        await check_and_create_overdue_fine(checkout, db)

    await db.commit()

    return [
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
        for checkout, item in rows
    ]


@router.get("/history", response_model=List[CheckoutResponse])
async def get_checkout_history(
    limit: int = 50,
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's checkout history (all past checkouts). Returns empty list if user has disabled history tracking."""
    # If user has disabled history tracking, return empty list
    if not current_user.track_reading_history:
        return []

    result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(Checkout.user_id == current_user.id)
        .order_by(Checkout.checked_out_at.desc())
        .limit(limit)
        .offset(offset)
    )
    rows = result.all()

    return [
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
        for checkout, item in rows
    ]


@router.get("/fines", response_model=List[FineResponse])
async def get_user_fines(
    include_paid: bool = True,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's fines (unpaid and optionally paid)."""
    # First check active checkouts for overdue fines
    active_checkouts = await db.execute(
        select(Checkout).where(
            Checkout.user_id == current_user.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )
    for checkout in active_checkouts.scalars().all():
        await check_and_create_overdue_fine(checkout, db)

    await db.commit()

    # Build query for fines
    query = (
        select(Fine, Checkout, CatalogItem)
        .outerjoin(Checkout, Fine.checkout_id == Checkout.id)
        .outerjoin(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(Fine.user_id == current_user.id)
    )

    if not include_paid:
        query = query.where(Fine.status == FineStatus.unpaid)

    query = query.order_by(Fine.created_at.desc())

    result = await db.execute(query)
    rows = result.all()

    return [
        FineResponse(
            id=fine.id,
            user_id=fine.user_id,
            checkout_id=fine.checkout_id,
            fine_type=fine.fine_type,
            status=fine.status,
            amount=fine.amount,
            amount_paid=fine.amount_paid,
            description=fine.description,
            notes=fine.notes,
            created_at=fine.created_at,
            updated_at=fine.updated_at,
            paid_at=fine.paid_at,
            waived_at=fine.waived_at,
            waived_by_id=fine.waived_by_id,
            balance=fine.balance,
            item_title=item.title if item else None,
            item_author=item.author if item else None,
        )
        for fine, checkout, item in rows
    ]


@router.get("/fines/summary", response_model=FineSummary)
async def get_fines_summary(
    current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    """Get summary of user's fines."""
    # Calculate outstanding (unpaid balance)
    outstanding_result = await db.execute(
        select(
            func.coalesce(func.sum(Fine.amount - Fine.amount_paid), 0),
            func.count(Fine.id),
        ).where(Fine.user_id == current_user.id, Fine.status == FineStatus.unpaid)
    )
    outstanding_row = outstanding_result.one()

    # Calculate paid
    paid_result = await db.execute(
        select(func.coalesce(func.sum(Fine.amount_paid), 0), func.count(Fine.id)).where(
            Fine.user_id == current_user.id, Fine.status == FineStatus.paid
        )
    )
    paid_row = paid_result.one()

    return FineSummary(
        total_outstanding=Decimal(str(outstanding_row[0])),
        total_paid=Decimal(str(paid_row[0])),
        outstanding_count=outstanding_row[1],
        paid_count=paid_row[1],
    )


@router.post("/holds", response_model=HoldResponse)
async def place_hold(
    hold_in: HoldCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Place a hold on an item."""
    # Check user hold limit based on role settings
    await check_hold_limit(current_user, db)

    result = await db.execute(
        select(CatalogItem).where(CatalogItem.id == hold_in.item_id)
    )
    item = result.scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    existing = await db.execute(
        select(Hold).where(
            Hold.user_id == current_user.id,
            Hold.item_id == hold_in.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=400, detail="You already have a hold on this item"
        )

    checkout_existing = await db.execute(
        select(Checkout).where(
            Checkout.user_id == current_user.id,
            Checkout.item_id == hold_in.item_id,
            Checkout.status == CheckoutStatus.active,
        )
    )
    if checkout_existing.scalar_one_or_none():
        raise HTTPException(
            status_code=400, detail="You already have this item checked out"
        )

    # Use FOR UPDATE to lock existing holds and prevent race condition on position
    # This ensures atomic position assignment when multiple holds are placed concurrently
    position_result = await db.execute(
        select(func.coalesce(func.max(Hold.position), 0))
        .where(
            Hold.item_id == hold_in.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .with_for_update()
    )
    max_position = position_result.scalar() or 0

    hold = Hold(
        user_id=current_user.id,
        item_id=hold_in.item_id,
        position=max_position + 1,
        status=HoldStatus.pending,
    )
    db.add(hold)

    if item.status == ItemStatus.available:
        item.status = ItemStatus.on_hold
        hold.status = HoldStatus.ready
        hold.notified_at = datetime.now()
        hold.expires_at = datetime.now() + timedelta(days=HOLD_EXPIRY_DAYS)

    await db.commit()
    await db.refresh(hold)

    return HoldResponse(
        id=hold.id,
        user_id=hold.user_id,
        item_id=hold.item_id,
        status=hold.status,
        position=hold.position,
        created_at=hold.created_at,
        notified_at=hold.notified_at,
        expires_at=hold.expires_at,
        item_title=item.title,
        item_author=item.author,
    )


@router.get("/holds", response_model=List[HoldResponse])
async def get_user_holds(
    current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    """Get current user's active holds."""
    result = await db.execute(
        select(Hold, CatalogItem)
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(
            Hold.user_id == current_user.id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .order_by(Hold.created_at)
    )
    rows = result.all()

    # Check for and process any expired holds inline
    modified = False
    for hold, item in rows:
        if await check_and_expire_hold(hold, db):
            modified = True

    if modified:
        await db.commit()
        # Re-fetch after processing expired holds
        result = await db.execute(
            select(Hold, CatalogItem)
            .join(CatalogItem, Hold.item_id == CatalogItem.id)
            .where(
                Hold.user_id == current_user.id,
                Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
            )
            .order_by(Hold.created_at)
        )
        rows = result.all()

    return [
        HoldResponse(
            id=hold.id,
            user_id=hold.user_id,
            item_id=hold.item_id,
            status=hold.status,
            position=hold.position,
            created_at=hold.created_at,
            notified_at=hold.notified_at,
            expires_at=hold.expires_at,
            item_title=item.title,
            item_author=item.author,
        )
        for hold, item in rows
    ]


@router.delete("/holds/{hold_id}")
async def cancel_hold(
    hold_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Cancel a hold."""
    result = await db.execute(
        select(Hold).where(Hold.id == hold_id, Hold.user_id == current_user.id)
    )
    hold = result.scalar_one_or_none()

    if not hold:
        raise HTTPException(status_code=404, detail="Hold not found")

    if hold.status not in [HoldStatus.pending, HoldStatus.ready]:
        raise HTTPException(status_code=400, detail="Hold cannot be cancelled")

    item_result = await db.execute(
        select(CatalogItem).where(CatalogItem.id == hold.item_id)
    )
    item = item_result.scalar_one_or_none()

    was_ready = hold.status == HoldStatus.ready
    hold.status = HoldStatus.cancelled

    remaining_holds = await db.execute(
        select(Hold)
        .where(
            Hold.item_id == hold.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
            Hold.position > hold.position,
        )
        .order_by(Hold.position)
    )
    for remaining_hold in remaining_holds.scalars().all():
        remaining_hold.position -= 1

    if was_ready:
        next_hold_result = await db.execute(
            select(Hold)
            .where(Hold.item_id == hold.item_id, Hold.status == HoldStatus.pending)
            .order_by(Hold.position)
        )
        next_hold = next_hold_result.scalar_one_or_none()

        if next_hold:
            next_hold.status = HoldStatus.ready
            next_hold.notified_at = datetime.now()
            next_hold.expires_at = datetime.now() + timedelta(days=HOLD_EXPIRY_DAYS)
        elif item:
            item.status = ItemStatus.available

    await db.commit()
    return {"ok": True, "message": "Hold cancelled successfully"}


@router.post("/renew/{checkout_id}", response_model=CheckoutResponse)
async def renew_checkout(
    checkout_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Renew a checkout, extending the due date."""
    result = await db.execute(
        select(Checkout).where(
            Checkout.id == checkout_id, Checkout.user_id == current_user.id
        )
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        raise HTTPException(
            status_code=400, detail="Only active checkouts can be renewed"
        )

    # Check renewal limit based on role settings
    max_renewals = await get_max_renewals(current_user, db)
    if checkout.renewal_count >= max_renewals:
        raise HTTPException(
            status_code=400,
            detail=f"Renewal limit reached ({checkout.renewal_count}/{max_renewals}). Cannot renew further.",
        )

    holds_result = await db.execute(
        select(Hold).where(
            Hold.item_id == checkout.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
    )
    if holds_result.scalar_one_or_none():
        raise HTTPException(
            status_code=400,
            detail="Cannot renew: this item has holds from other patrons",
        )

    item_result = await db.execute(
        select(CatalogItem).where(CatalogItem.id == checkout.item_id)
    )
    item = item_result.scalar_one_or_none()

    # Use role-based loan period for renewals
    loan_period = await get_user_loan_period(current_user, db)
    old_due_date = checkout.due_date
    checkout.due_date = checkout.due_date + timedelta(days=loan_period)
    checkout.renewal_count += 1

    if checkout.status == CheckoutStatus.overdue:
        checkout.status = CheckoutStatus.active

    # Create lifecycle event if checkout has item_copy_id
    if checkout.item_copy_id:
        await create_lifecycle_event(
            db=db,
            item_copy_id=checkout.item_copy_id,
            event_type=LifecycleEventType.RENEWED,
            description=f"Checkout renewed ({checkout.renewal_count}/{max_renewals})",
            metadata={
                "patron_id": current_user.id,
                "old_due_date": old_due_date.isoformat(),
                "new_due_date": checkout.due_date.isoformat(),
                "renewal_count": checkout.renewal_count,
            },
            performed_by_id=current_user.id,
            related_checkout_id=checkout.id,
        )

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
