"""Service layer for checkout and renewal operations."""

import logging
from datetime import timedelta, datetime
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

# From circulation_config - uses time_config
from ..core.circulation_config import LOAN_PERIOD_DAYS
from ..models.catalog import CatalogItem, ItemStatus
from ..models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ..models.lifecycle import LifecycleEventType
from ..models.user import User
from ..core.authorization import (
    get_checkout_duration,
    get_checkout_limit,
    get_max_renewals,
    get_user_role_settings,
)
from .hold_service import process_expired_holds
from .fine_service import check_and_create_overdue_fine
from .collection_alert_service import check_last_copy_alert, check_low_inventory_alerts
from . import operations_audit_service as ops_audit
from ..core.exceptions import ResourceNotFoundError, BusinessLogicError, ConflictError
from ..core.error_codes import ErrorCode
from ..core.cache import get_redis, _acquire_lock, _release_lock
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)

# Distributed lock timeout for item copy checkout (seconds)
_CHECKOUT_LOCK_TIMEOUT = 10

# Configuration constants (From circulation_config -> time_config.circulation)
# LOAN_PERIOD_DAYS imported from circulation_config


async def get_user_loan_period(user: User, db: AsyncSession) -> int:
    """Get loan period in days for a user based on their role.

    Args:
        user: User object
        db: Database session

    Returns:
        Number of days for loan period
    """
    settings = await get_user_role_settings(user, db)
    return settings.checkout_duration_days if settings else LOAN_PERIOD_DAYS


async def check_checkout_limit(user: User, db: AsyncSession) -> None:
    """Raise exception if user has reached checkout limit.

    Uses SELECT FOR UPDATE on user's active checkouts to prevent TOCTOU race
    where concurrent checkouts could exceed the limit.

    Args:
        user: User to check
        db: Database session

    Raises:
        BusinessLogicError: If user has reached checkout limit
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
        raise BusinessLogicError(
            code=ErrorCode.QUOTA_EXCEEDED,
            message=f"You have {current_count} items checked out, which is your maximum of {max_checkouts}. To borrow more items, return at least 1 item first. You can return items at any library branch or book drop.",
        )


async def create_checkout(
    user: User,
    item_id: int,
    db: AsyncSession,
    item_copy_id: Optional[int] = None,
) -> Checkout:
    """Create a new checkout for a user.

    Validates checkout eligibility, locks item, and creates checkout record.
    When item_copy_id is provided, a Redis distributed lock is acquired on the
    item copy to prevent concurrent checkouts of the same physical copy.

    Args:
        user: User checking out the item
        item_id: ID of item to check out
        db: Database session
        item_copy_id: Optional ID of the specific item copy being checked out

    Returns:
        New Checkout object

    Raises:
        ResourceNotFoundError: If item is not found
        ConflictError: If item is not available, already checked out, or
            the item copy lock cannot be acquired
        BusinessLogicError: If user has reached checkout limit
    """
    # Acquire distributed lock on item copy to prevent concurrent checkouts
    redis_client = None
    lock_key = None
    lock_token = None

    if item_copy_id is not None:
        redis_client = await get_redis()
        if redis_client is not None:
            lock_key = f"checkout:item_copy:{item_copy_id}"
            lock_token = await _acquire_lock(redis_client, lock_key, _CHECKOUT_LOCK_TIMEOUT)
            if lock_token is None:
                raise ConflictError(
                    code=ErrorCode.ITEM_CHECKED_OUT,
                    message="This item copy is currently being checked out by another request",
                )

    try:
        # Check user checkout limit based on role settings
        await check_checkout_limit(user, db)

        # Use FOR UPDATE to lock the row and prevent race conditions
        result = await db.execute(
            select(CatalogItem)
            .where(CatalogItem.id == item_id)
            .with_for_update()
        )
        item = result.scalar_one_or_none()

        if not item:
            raise ResourceNotFoundError(code=ErrorCode.CATALOG_ITEM_NOT_FOUND, message="Item not found")

        # Process any expired holds on this item first
        await process_expired_holds(db, item_id=item.id)

        if item.status != ItemStatus.available:
            raise ConflictError(
                code=ErrorCode.ITEM_NOT_AVAILABLE,
                message=f"Item is not available for checkout (status: {item.status})",
            )

        # Check for existing active checkout (with lock to prevent race)
        existing = await db.execute(
            select(Checkout)
            .where(
                Checkout.item_id == item_id,
                Checkout.status == CheckoutStatus.active,
            )
            .with_for_update()
        )
        if existing.scalar_one_or_none():
            raise ConflictError(
                code=ErrorCode.ITEM_CHECKED_OUT, message="This item is already checked out"
            )

        # Check for existing active checkout by item_copy_id if provided
        if item_copy_id is not None:
            existing_copy = await db.execute(
                select(Checkout)
                .where(
                    Checkout.item_copy_id == item_copy_id,
                    Checkout.status == CheckoutStatus.active,
                )
                .with_for_update()
            )
            if existing_copy.scalar_one_or_none():
                raise ConflictError(
                    code=ErrorCode.ITEM_CHECKED_OUT,
                    message="This item copy is already checked out",
                )

        # Check if user already has this specific item
        user_existing = await db.execute(
            select(Checkout).where(
                Checkout.user_id == user.id,
                Checkout.item_id == item_id,
                Checkout.status == CheckoutStatus.active,
            )
        )
        if user_existing.scalar_one_or_none():
            raise ConflictError(
                code=ErrorCode.CHECKOUT_EXISTS, message="You already have this item checked out"
            )

        # Get loan period from role settings
        loan_period = await get_user_loan_period(user, db)
        due_date = utc_now() + timedelta(days=loan_period)

        checkout = Checkout(
            user_id=user.id,
            item_id=item_id,
            item_copy_id=item_copy_id,
            due_date=due_date,
            status=CheckoutStatus.active,
        )
        db.add(checkout)
        item.status = ItemStatus.checked_out

        await db.flush()

        # Audit: record the checkout for long-term forensic analysis
        await ops_audit.log_checkout_created(
            db, patron=user, item=item, checkout=checkout,
        )

        # Check for collection alerts after checkout is created
        await check_last_copy_alert(db, item_id)
        await check_low_inventory_alerts(db, item_id, item.location)

        return checkout
    finally:
        # Always release the distributed lock after the transaction completes
        if redis_client is not None and lock_key is not None and lock_token is not None:
            try:
                await _release_lock(redis_client, lock_key, lock_token)
            except Exception:
                logger.warning(
                    "Failed to release checkout lock for item_copy_id=%s",
                    item_copy_id,
                )


async def return_checkout(
    checkout: Checkout,
    db: AsyncSession,
    user: User,
    create_lifecycle_event_func=None,
) -> CatalogItem | None:
    """Process return of a checked out item.

    Handles fine creation, hold promotion, and item status updates.

    Args:
        checkout: Checkout to return
        db: Database session
        user: User returning the item
        create_lifecycle_event_func: Optional function to create lifecycle events

    Returns:
        CatalogItem object if found, None otherwise
    """
    # Lock the item to prevent concurrent status changes
    item_result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.id == checkout.item_id)
        .with_for_update()
    )
    item = item_result.scalar_one_or_none()

    # Check for overdue and create fine if needed
    await check_and_create_overdue_fine(checkout, db)

    was_overdue = checkout.status == CheckoutStatus.overdue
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
        # Get user-specific hold expiry
        settings = await get_user_role_settings(user, db)
        hold_expiry = settings.hold_duration_days if settings else 7
        next_hold.expires_at = utc_now() + timedelta(days=hold_expiry)
    else:
        item.status = ItemStatus.available

    # Audit: record the return for long-term forensic analysis
    await ops_audit.log_checkout_returned(
        db, patron=user, item=item, checkout=checkout, was_overdue=was_overdue,
    )

    # Create lifecycle event if checkout has item_copy_id
    if checkout.item_copy_id and create_lifecycle_event_func:
        await create_lifecycle_event_func(
            db=db,
            item_copy_id=checkout.item_copy_id,
            event_type=LifecycleEventType.RETURNED,
            description="Returned by patron",
            metadata={
                "patron_id": user.id,
                "was_overdue": was_overdue,
            },
            performed_by_id=user.id,
            related_checkout_id=checkout.id,
        )

    return item


async def renew_checkout(
    checkout: Checkout,
    user: User,
    db: AsyncSession,
    create_lifecycle_event_func=None,
) -> None:
    """Renew a checkout, extending the due date.

    Validates renewal eligibility and updates due date.

    Args:
        checkout: Checkout to renew
        user: User renewing the checkout
        db: Database session
        create_lifecycle_event_func: Optional function to create lifecycle events

    Raises:
        BusinessLogicError: If checkout is not active or renewal limit exceeded
        ConflictError: If item has pending holds
    """
    if checkout.status not in [CheckoutStatus.active, CheckoutStatus.overdue]:
        raise BusinessLogicError(
            code=ErrorCode.INVALID_STATE, message="Only active checkouts can be renewed"
        )

    # Check renewal limit based on role settings
    max_renewals = await get_max_renewals(user, db)
    if checkout.renewal_count >= max_renewals:
        raise BusinessLogicError(
            code=ErrorCode.QUOTA_EXCEEDED,
            message=f"You have renewed this item {checkout.renewal_count} times, which is the maximum of {max_renewals} renewals allowed. To keep this item longer, return it and check it out again (if no one else is waiting for it).",
        )

    # Lock holds to prevent race condition where a hold is placed between check and renewal
    holds_result = await db.execute(
        select(Hold)
        .where(
            Hold.item_id == checkout.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .with_for_update()
    )
    if holds_result.scalar_one_or_none():
        raise ConflictError(
            code=ErrorCode.ITEM_ON_HOLD,
            message="This item cannot be renewed because another patron is waiting for it. Please return the item by the due date so the next person can borrow it.",
        )

    # Use role-based loan period for renewals
    loan_period = await get_user_loan_period(user, db)
    old_due_date = checkout.due_date

    # Calculate new due date from NOW (not old due date) to handle overdue renewals correctly
    now = utc_now()
    checkout.due_date = now + timedelta(days=loan_period)
    checkout.renewal_count += 1

    if checkout.status == CheckoutStatus.overdue:
        checkout.status = CheckoutStatus.active

    # Audit: record the renewal for long-term forensic analysis
    await ops_audit.log_checkout_renewed(
        db, patron=user, checkout=checkout,
        previous_due_date=old_due_date, new_due_date=checkout.due_date,
    )

    # Create lifecycle event if checkout has item_copy_id
    if checkout.item_copy_id and create_lifecycle_event_func:
        await create_lifecycle_event_func(
            db=db,
            item_copy_id=checkout.item_copy_id,
            event_type=LifecycleEventType.RENEWED,
            description=f"Checkout renewed ({checkout.renewal_count}/{max_renewals})",
            metadata={
                "patron_id": user.id,
                "old_due_date": old_due_date.isoformat(),
                "new_due_date": checkout.due_date.isoformat(),
                "renewal_count": checkout.renewal_count,
            },
            performed_by_id=user.id,
            related_checkout_id=checkout.id,
        )
