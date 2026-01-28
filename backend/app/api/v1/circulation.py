import logging
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from math import ceil
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select, and_, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

logger = logging.getLogger(__name__)

from ...core.authorization import (check_fine_block, get_checkout_duration,
                                   get_checkout_limit, get_max_renewals,
                                   get_user_role_settings)
from ...core.cache import invalidate_catalog_cache
from ...core.database import get_db
from ...models.catalog import CatalogItem, ItemStatus
from ...models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ...models.fine import Fine, FineStatus, FineType
from ...models.lifecycle import LifecycleEventType
from ...models.permission import RoleSettings
from ...models.user import User, UserRole
from ...schemas.circulation import (CheckoutCreate, CheckoutResponse,
                                    HoldCreate, HoldResponse)
from ...schemas.fine import FineResponse, FineSummary
from .auth import get_current_user
from .lifecycle import create_lifecycle_event


def require_admin_for_jobs(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that requires admin role for background job endpoints."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(
            status_code=403,
            detail="Admin role required for background job endpoints",
        )
    return current_user

router = APIRouter(prefix="/circulation", tags=["circulation"])

LOAN_PERIOD_DAYS = 21
HOLD_EXPIRY_DAYS = 7
OVERDUE_FINE_PER_DAY = Decimal("0.25")
OVERDUE_GRACE_HOURS = 0  # Set to non-zero to allow grace period


def utc_now() -> datetime:
    """Get current UTC time as timezone-aware datetime."""
    return datetime.now(timezone.utc)


def ensure_utc(dt: datetime) -> datetime:
    """Ensure datetime is UTC-aware. Assumes naive datetimes are UTC."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


# ============ Hold Expiration Processing ============


async def check_and_expire_hold(hold: Hold, db: AsyncSession) -> bool:
    """
    Check if a single hold is expired and process it if so.

    Returns True if the hold was expired.
    """
    if hold.status != HoldStatus.ready:
        return False

    if hold.expires_at is None:
        return False

    now = datetime.now(timezone.utc)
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
    """Raise exception if user has reached checkout limit.

    Uses SELECT FOR UPDATE on user's active checkouts to prevent TOCTOU race
    where concurrent checkouts could exceed the limit.
    """
    max_checkouts = await get_checkout_limit(user, db)

    # Lock the user's active checkouts to prevent race condition
    # where two concurrent checkouts could both pass the limit check
    result = await db.execute(
        select(Checkout.id)
        .where(
            Checkout.user_id == user.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
        .with_for_update()
    )
    checkouts = result.scalars().all()
    current_count = len(checkouts)

    if current_count >= max_checkouts:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"You have {current_count} items checked out, which is your maximum of {max_checkouts}. To borrow more items, return at least 1 item first. You can return items at any library branch or book drop.",
        )


async def check_hold_limit(user, db):
    """Raise exception if user has reached hold limit.

    Uses SELECT FOR UPDATE on user's active holds to prevent TOCTOU race
    where concurrent hold placements could exceed the limit.
    """
    settings = await get_user_role_settings(user, db)
    max_holds = settings.max_holds if settings else 5

    # Lock the user's active holds to prevent race condition
    # where two concurrent hold placements could both pass the limit check
    # Note: We select the holds first with FOR UPDATE, then count them in Python
    # because PostgreSQL doesn't allow FOR UPDATE with aggregate functions
    result = await db.execute(
        select(Hold.id)
        .where(
            Hold.user_id == user.id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .with_for_update()
    )
    holds = result.scalars().all()
    current_count = len(holds)

    if current_count >= max_holds:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"You have {current_count} items on hold, which is your maximum of {max_holds}. To place a new hold, cancel at least 1 existing hold first. Go to My Account > Holds to manage your holds.",
        )


async def check_and_create_overdue_fine(
    checkout: Checkout, db: AsyncSession, user: User | None = None
) -> Fine | None:
    """Check if checkout is overdue and create/update a fine or add reading minutes.

    Handles partial days by rounding up (any part of a day counts as a full day).
    Updates existing fines if the overdue period has increased.
    """
    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        return None

    now = utc_now()
    due_date = ensure_utc(checkout.due_date)

    if due_date >= now:
        return None

    # Calculate overdue time with optional grace period
    overdue_delta = now - due_date
    overdue_hours = overdue_delta.total_seconds() / 3600

    # Apply grace period if configured
    if overdue_hours <= OVERDUE_GRACE_HOURS:
        return None

    # Round up partial days (any part of a day after grace period counts as full day)
    overdue_days = ceil((overdue_hours - OVERDUE_GRACE_HOURS) / 24)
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
        # Only add minutes for NEW overdue days (prevents duplicate additions)
        already_processed = checkout.last_overdue_days_processed or 0
        new_days = overdue_days - already_processed

        if new_days > 0:
            minutes_to_add = new_days * settings.minutes_per_day_overdue
            # Use atomic increment with cap to prevent lost updates from concurrent operations
            # This uses a SQL expression that atomically updates the value
            await db.execute(
                update(User)
                .where(User.id == user.id)
                .values(
                    reading_minutes_owed=func.least(
                        User.reading_minutes_owed + minutes_to_add,
                        settings.max_reading_minutes_owed
                    )
                )
            )
            # Track that we've processed these days
            checkout.last_overdue_days_processed = overdue_days

        checkout.status = CheckoutStatus.overdue
        return None  # No monetary fine created

    # Check if user is fine-exempt
    if settings and settings.fine_exempt:
        return None

    # Check if fine already exists for this checkout
    existing_fine_result = await db.execute(
        select(Fine).where(
            Fine.checkout_id == checkout.id, Fine.fine_type == FineType.overdue
        )
    )
    existing_fine = existing_fine_result.scalar_one_or_none()

    new_amount = OVERDUE_FINE_PER_DAY * overdue_days
    checkout.status = CheckoutStatus.overdue

    if existing_fine:
        # Update existing fine if overdue period has increased
        # Handle partial payments: only update if new amount exceeds current total
        # and fine is not fully paid
        if new_amount > existing_fine.amount and existing_fine.status in [
            FineStatus.unpaid,
            FineStatus.partial,
        ]:
            existing_fine.amount = new_amount
            existing_fine.description = f"Overdue by {overdue_days} day(s)"
            # Update status based on payment state
            if existing_fine.amount_paid > 0:
                existing_fine.status = FineStatus.partial
        return existing_fine

    fine = Fine(
        user_id=checkout.user_id,
        checkout_id=checkout.id,
        amount=new_amount,
        fine_type=FineType.overdue,
        status=FineStatus.unpaid,
        description=f"Overdue by {overdue_days} day(s)",
    )
    db.add(fine)
    return fine


async def process_expired_holds(db: AsyncSession, item_id: int | None = None) -> int:
    """Process expired holds - cancel them and advance the queue.

    Uses SELECT FOR UPDATE with skip_locked to prevent duplicate processing
    when multiple workers run concurrently.

    Args:
        db: Database session
        item_id: Optional item ID to process holds for. If None, processes all expired holds.

    Returns:
        Number of expired holds processed.
    """
    now = utc_now()

    # Find expired ready holds
    # Use skip_locked to prevent duplicate processing by concurrent workers
    query = (
        select(Hold)
        .where(
            Hold.status == HoldStatus.ready,
            Hold.expires_at.isnot(None),
            Hold.expires_at < now,
        )
        .with_for_update(skip_locked=True)
    )
    if item_id:
        query = query.where(Hold.item_id == item_id)

    result = await db.execute(query)
    expired_holds = result.scalars().all()

    processed_count = 0
    for expired_hold in expired_holds:
        expired_hold.status = HoldStatus.expired

        # Reposition remaining holds for this item with lock
        remaining_result = await db.execute(
            select(Hold)
            .where(
                Hold.item_id == expired_hold.item_id,
                Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
                Hold.position > expired_hold.position,
            )
            .order_by(Hold.position)
            .with_for_update()
        )
        for remaining_hold in remaining_result.scalars().all():
            remaining_hold.position -= 1

        # Promote next pending hold to ready with lock
        next_hold_result = await db.execute(
            select(Hold)
            .where(
                Hold.item_id == expired_hold.item_id,
                Hold.status == HoldStatus.pending,
            )
            .order_by(Hold.position)
            .limit(1)
            .with_for_update()
        )
        next_hold = next_hold_result.scalar_one_or_none()

        if next_hold:
            next_hold.status = HoldStatus.ready
            next_hold.notified_at = utc_now()
            hold_expiry_days = HOLD_EXPIRY_DAYS  # Could fetch user-specific expiry
            next_hold.expires_at = utc_now() + timedelta(days=hold_expiry_days)
        else:
            # No more holds - make item available (with lock)
            item_result = await db.execute(
                select(CatalogItem)
                .where(CatalogItem.id == expired_hold.item_id)
                .with_for_update()
            )
            item = item_result.scalar_one_or_none()
            if item and item.status == ItemStatus.on_hold:
                item.status = ItemStatus.available

        processed_count += 1

    return processed_count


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

    # Invalidate catalog cache since item statuses may have changed
    if expired_count > 0:
        await invalidate_catalog_cache()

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

    # Check fine balance
    can_proceed, balance = await check_fine_block(current_user, db)
    if not can_proceed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Outstanding fines (${balance:.2f}) exceed limit. Please pay fines before checking out.",
        )

    # Use FOR UPDATE to lock the row and prevent race conditions
    result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.id == checkout_in.item_id)
        .with_for_update()
    )
    item = result.scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # Process any expired holds on this item first
    await process_expired_holds(db, item_id=item.id)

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
    due_date = utc_now() + timedelta(days=loan_period)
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

    # Invalidate catalog cache since item status changed
    await invalidate_catalog_cache()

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


@router.post("/checkin", response_model=CheckoutResponse)
async def checkin_item(
    checkout_id: int = Query(..., description="ID of the checkout to return"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return a checked out item using checkout ID.

    This is an alternative endpoint to POST /return/{checkout_id} for checkins.
    """
    # Use FOR UPDATE to lock checkout and prevent concurrent modifications
    result = await db.execute(
        select(Checkout)
        .where(Checkout.id == checkout_id, Checkout.user_id == current_user.id)
        .with_for_update()
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        raise HTTPException(status_code=400, detail="This checkout is not active")

    # Lock the item to prevent concurrent status changes
    item_result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.id == checkout.item_id)
        .with_for_update()
    )
    item = item_result.scalar_one_or_none()

    await check_and_create_overdue_fine(checkout, db)

    checkout.status = CheckoutStatus.returned
    checkout.returned_at = utc_now()

    # Process any expired holds first
    await process_expired_holds(db, item_id=checkout.item_id)

    # Lock the hold record to prevent multiple concurrent returns from
    # promoting the same hold (race condition on hold promotion)
    hold_result = await db.execute(
        select(Hold)
        .where(Hold.item_id == checkout.item_id, Hold.status == HoldStatus.pending)
        .order_by(Hold.position)
        .with_for_update()
    )
    next_hold = hold_result.scalar_one_or_none()

    if next_hold:
        item.status = ItemStatus.on_hold
        next_hold.status = HoldStatus.ready
        next_hold.notified_at = utc_now()
        hold_expiry = await get_user_hold_expiry(current_user, db)
        next_hold.expires_at = utc_now() + timedelta(days=hold_expiry)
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


@router.post("/return/{checkout_id}", response_model=CheckoutResponse)
async def return_item(
    checkout_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return a checked out item."""
    # Use FOR UPDATE to lock checkout and prevent concurrent modifications
    result = await db.execute(
        select(Checkout)
        .where(Checkout.id == checkout_id, Checkout.user_id == current_user.id)
        .with_for_update()
    )
    checkout = result.scalar_one_or_none()

    if not checkout:
        raise HTTPException(status_code=404, detail="Checkout not found")

    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        raise HTTPException(status_code=400, detail="This checkout is not active")

    # Lock the item to prevent concurrent status changes
    item_result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.id == checkout.item_id)
        .with_for_update()
    )
    item = item_result.scalar_one_or_none()

    await check_and_create_overdue_fine(checkout, db)

    checkout.status = CheckoutStatus.returned
    checkout.returned_at = utc_now()

    # Process any expired holds first
    await process_expired_holds(db, item_id=checkout.item_id)

    # Lock the hold record to prevent multiple concurrent returns from
    # promoting the same hold (race condition on hold promotion)
    hold_result = await db.execute(
        select(Hold)
        .where(Hold.item_id == checkout.item_id, Hold.status == HoldStatus.pending)
        .order_by(Hold.position)
        .with_for_update()
    )
    next_hold = hold_result.scalar_one_or_none()

    if next_hold:
        item.status = ItemStatus.on_hold
        next_hold.status = HoldStatus.ready
        next_hold.notified_at = utc_now()
        hold_expiry = await get_user_hold_expiry(current_user, db)
        next_hold.expires_at = utc_now() + timedelta(days=hold_expiry)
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

    # Invalidate catalog cache since item status changed
    await invalidate_catalog_cache()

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


@router.get("/checkouts/active", response_model=List[CheckoutResponse])
async def get_active_checkouts(
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(50, ge=1, le=100, description="Items per page"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's active checkouts with pagination.

    This endpoint returns only active and overdue items.
    PERFORMANCE OPTIMIZATION: Added pagination to prevent unbounded result sets
    for patrons with large checkout histories.
    """
    offset = (page - 1) * per_page

    result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(
            Checkout.user_id == current_user.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
        .order_by(Checkout.due_date)
        .offset(offset)
        .limit(per_page)
    )
    rows = result.all()

    for checkout, _ in rows:
        await check_and_create_overdue_fine(checkout, db)

    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to commit overdue fine updates: {e}")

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


@router.get("/checkouts", response_model=List[CheckoutResponse])
async def get_user_checkouts(
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(50, ge=1, le=100, description="Items per page"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's active checkouts with pagination.

    PERFORMANCE OPTIMIZATION: Added pagination to prevent unbounded result sets
    for patrons with large checkout histories.
    """
    offset = (page - 1) * per_page

    result = await db.execute(
        select(Checkout, CatalogItem)
        .join(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(
            Checkout.user_id == current_user.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
        .order_by(Checkout.due_date)
        .offset(offset)
        .limit(per_page)
    )
    rows = result.all()

    for checkout, _ in rows:
        await check_and_create_overdue_fine(checkout, db)

    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to commit overdue fine updates: {e}")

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
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(50, ge=1, le=100, description="Items per page"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get current user's fines (unpaid and optionally paid) with pagination.

    PERFORMANCE OPTIMIZATION: Added pagination to prevent unbounded result sets
    for patrons with extensive fine histories.
    """
    # First check active checkouts for overdue fines
    active_checkouts = await db.execute(
        select(Checkout).where(
            Checkout.user_id == current_user.id,
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
        )
    )
    for checkout in active_checkouts.scalars().all():
        await check_and_create_overdue_fine(checkout, db)

    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to commit overdue fine updates: {e}")

    # Build query for fines
    offset = (page - 1) * per_page

    query = (
        select(Fine, Checkout, CatalogItem)
        .outerjoin(Checkout, Fine.checkout_id == Checkout.id)
        .outerjoin(CatalogItem, Checkout.item_id == CatalogItem.id)
        .where(Fine.user_id == current_user.id)
    )

    if not include_paid:
        query = query.where(Fine.status == FineStatus.unpaid)

    query = query.order_by(Fine.created_at.desc()).offset(offset).limit(per_page)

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


@router.get("/holds/active", response_model=List[HoldResponse])
async def get_active_holds(
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(50, ge=1, le=100, description="Items per page"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's active holds with pagination.

    Returns only pending and ready holds (actively waiting or ready for pickup).

    PERFORMANCE OPTIMIZATION: Added pagination to prevent unbounded result sets
    for patrons with large hold histories.
    """
    offset = (page - 1) * per_page

    result = await db.execute(
        select(Hold, CatalogItem)
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(
            Hold.user_id == current_user.id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .order_by(Hold.created_at)
        .offset(offset)
        .limit(per_page)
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
            .offset(offset)
            .limit(per_page)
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


@router.post("/holds", response_model=HoldResponse)
async def place_hold(
    hold_in: HoldCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Place a hold on an item."""
    # Check user hold limit based on role settings
    await check_hold_limit(current_user, db)

    # Check fine balance
    can_proceed, balance = await check_fine_block(current_user, db)
    if not can_proceed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Outstanding fines (${balance:.2f}) exceed limit. Please pay fines before placing holds.",
        )

    # Lock the item row to prevent race conditions on hold position
    result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.id == hold_in.item_id)
        .with_for_update()
    )
    item = result.scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # Process any expired holds on this item first
    await process_expired_holds(db, item_id=item.id)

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

    # Lock all existing holds for this item to prevent race condition on position assignment
    # We must lock the actual rows, not just query an aggregate (which doesn't lock rows)
    existing_holds_result = await db.execute(
        select(Hold)
        .where(
            Hold.item_id == hold_in.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .with_for_update()
    )
    existing_holds = existing_holds_result.scalars().all()
    max_position = max((h.position for h in existing_holds), default=0)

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
        hold.notified_at = utc_now()
        hold_expiry = await get_user_hold_expiry(current_user, db)
        hold.expires_at = utc_now() + timedelta(days=hold_expiry)

    await db.commit()
    await db.refresh(hold)

    # Invalidate catalog cache since item status may have changed
    await invalidate_catalog_cache()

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
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(50, ge=1, le=100, description="Items per page"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's active holds with pagination.

    PERFORMANCE OPTIMIZATION: Added pagination to prevent unbounded result sets
    for patrons with large hold histories.
    """
    offset = (page - 1) * per_page

    result = await db.execute(
        select(Hold, CatalogItem)
        .join(CatalogItem, Hold.item_id == CatalogItem.id)
        .where(
            Hold.user_id == current_user.id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .order_by(Hold.created_at)
        .offset(offset)
        .limit(per_page)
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
            .offset(offset)
            .limit(per_page)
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
    # Lock the hold to prevent concurrent modifications
    result = await db.execute(
        select(Hold)
        .where(Hold.id == hold_id, Hold.user_id == current_user.id)
        .with_for_update()
    )
    hold = result.scalar_one_or_none()

    if not hold:
        raise HTTPException(status_code=404, detail="Hold not found")

    if hold.status not in [HoldStatus.pending, HoldStatus.ready]:
        raise HTTPException(status_code=400, detail="Hold cannot be cancelled")

    # Lock the item to prevent concurrent status changes
    item_result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.id == hold.item_id)
        .with_for_update()
    )
    item = item_result.scalar_one_or_none()

    was_ready = hold.status == HoldStatus.ready
    hold.status = HoldStatus.cancelled

    # Lock all remaining holds for position updates to prevent race conditions
    remaining_holds = await db.execute(
        select(Hold)
        .where(
            Hold.item_id == hold.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
            Hold.position > hold.position,
        )
        .order_by(Hold.position)
        .with_for_update()
    )
    for remaining_hold in remaining_holds.scalars().all():
        remaining_hold.position -= 1

    if was_ready:
        # Lock next pending hold to prevent concurrent promotion
        next_hold_result = await db.execute(
            select(Hold)
            .where(Hold.item_id == hold.item_id, Hold.status == HoldStatus.pending)
            .order_by(Hold.position)
            .with_for_update()
        )
        next_hold = next_hold_result.scalar_one_or_none()

        if next_hold:
            next_hold.status = HoldStatus.ready
            next_hold.notified_at = utc_now()
            hold_expiry = await get_user_hold_expiry(current_user, db)
            next_hold.expires_at = utc_now() + timedelta(days=hold_expiry)
        elif item:
            item.status = ItemStatus.available

    await db.commit()

    # Invalidate catalog cache since item status may have changed
    if was_ready:
        await invalidate_catalog_cache()

    return {"ok": True, "message": "Hold cancelled successfully"}


@router.post("/renew/{checkout_id}", response_model=CheckoutResponse)
async def renew_checkout(
    checkout_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Renew a checkout, extending the due date."""
    # Lock the checkout to prevent concurrent modifications
    result = await db.execute(
        select(Checkout)
        .where(Checkout.id == checkout_id, Checkout.user_id == current_user.id)
        .with_for_update()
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
            detail=f"You have renewed this item {checkout.renewal_count} times, which is the maximum of {max_renewals} renewals allowed. To keep this item longer, return it and check it out again (if no one else is waiting for it).",
        )

    # Check fine balance
    can_proceed, balance = await check_fine_block(current_user, db)
    if not can_proceed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Outstanding fines (${balance:.2f}) exceed limit. Please pay fines before renewing.",
        )

    # Lock holds to prevent race condition where a hold is placed between check and renewal
    # This ensures the hold check is not stale when we proceed with renewal
    holds_result = await db.execute(
        select(Hold)
        .where(
            Hold.item_id == checkout.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .with_for_update()
    )
    if holds_result.scalar_one_or_none():
        raise HTTPException(
            status_code=400,
            detail="This item cannot be renewed because another patron is waiting for it. Please return the item by the due date so the next person can borrow it.",
        )

    item_result = await db.execute(
        select(CatalogItem).where(CatalogItem.id == checkout.item_id)
    )
    item = item_result.scalar_one_or_none()

    # Use role-based loan period for renewals
    loan_period = await get_user_loan_period(current_user, db)
    old_due_date = checkout.due_date

    # Calculate new due date from NOW (not old due date) to handle overdue renewals correctly
    # This prevents the scenario where an overdue item renewed still has a past due date
    now = utc_now()
    checkout.due_date = now + timedelta(days=loan_period)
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


# =============================================================================
# Background Job Endpoints (for cron/scheduler integration)
# =============================================================================


@router.post("/jobs/process-expired-holds")
async def job_process_expired_holds(
    admin_user: User = Depends(require_admin_for_jobs),
    db: AsyncSession = Depends(get_db),
):
    """Background job endpoint to process all expired holds system-wide.

    Requires admin authentication.

    This should be called periodically by a scheduler (e.g., cron, celery beat)
    to ensure expired holds are processed even when no user operations trigger them.

    Recommended frequency: every 15-60 minutes.

    Returns count of expired holds processed and items made available.
    """
    processed_count = await process_expired_holds(db)
    await db.commit()

    # Invalidate catalog cache since item statuses may have changed
    if processed_count > 0:
        await invalidate_catalog_cache()

    return {
        "ok": True,
        "message": f"Processed {processed_count} expired hold(s)",
        "expired_holds_processed": processed_count,
        "triggered_by": admin_user.email,
    }


@router.post("/jobs/process-overdue-fines")
async def job_process_overdue_fines(
    admin_user: User = Depends(require_admin_for_jobs),
    db: AsyncSession = Depends(get_db),
):
    """Background job endpoint to update fines for all overdue checkouts.

    Requires admin authentication.

    This should be called periodically by a scheduler to ensure fines
    are updated as items become more overdue, and reading minutes are
    added incrementally.

    Recommended frequency: once daily (e.g., at midnight).

    Returns count of checkouts processed and fines created/updated.
    """
    # Find all overdue checkouts with eager-loaded users to avoid N+1 queries
    now = utc_now()
    result = await db.execute(
        select(Checkout)
        .options(selectinload(Checkout.user))
        .where(
            Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
            Checkout.due_date < now,
        )
    )
    overdue_checkouts = result.scalars().all()

    fines_created = 0
    fines_updated = 0
    reading_minutes_added = 0

    for checkout in overdue_checkouts:
        # User is already loaded via selectinload
        user = checkout.user

        if not user:
            continue

        # Track reading minutes before
        old_minutes = user.reading_minutes_owed

        # Check for existing fine
        existing_fine_result = await db.execute(
            select(Fine).where(
                Fine.checkout_id == checkout.id,
                Fine.fine_type == FineType.overdue,
            )
        )
        existing_fine = existing_fine_result.scalar_one_or_none()
        old_fine_amount = existing_fine.amount if existing_fine else None

        # Process the checkout
        fine = await check_and_create_overdue_fine(checkout, db, user)

        # Track what changed
        if fine:
            if old_fine_amount is None:
                fines_created += 1
            elif fine.amount > old_fine_amount:
                fines_updated += 1

        if user.reading_minutes_owed > old_minutes:
            reading_minutes_added += user.reading_minutes_owed - old_minutes

    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to commit overdue fine batch processing: {e}")
        raise HTTPException(status_code=500, detail="Failed to process overdue fines")

    return {
        "ok": True,
        "message": f"Processed {len(overdue_checkouts)} overdue checkout(s)",
        "checkouts_processed": len(overdue_checkouts),
        "fines_created": fines_created,
        "fines_updated": fines_updated,
        "reading_minutes_added": reading_minutes_added,
        "triggered_by": admin_user.email,
    }
