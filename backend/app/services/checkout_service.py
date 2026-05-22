# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Service layer for checkout and renewal operations."""

import logging
from dataclasses import dataclass
from datetime import timedelta, datetime
from typing import Optional

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

# From circulation_config - uses time_config
from ..core.circulation_config import LOAN_PERIOD_DAYS
from ..models.catalog import CatalogItem, ItemStatus
from ..models.inventory import ItemCopy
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
from .circulation_policy import get_loan_period_days
from .fine_service import check_and_create_overdue_fine
from .collection_alert_service import check_checkout_alerts
from . import operations_audit_service as ops_audit
from ..core.errors import APIError
from ..core.exceptions import ConflictError
from ..core.error_codes import ErrorCode
from ..core.cache import get_redis, _acquire_lock, _release_lock
from app.core.datetime_utils import utc_now
from app.services.reports.cache_invalidator import invalidate_circulation_reports

logger = logging.getLogger(__name__)

# Distributed lock timeout for item copy checkout (seconds)
_CHECKOUT_LOCK_TIMEOUT = 10


@dataclass
class PendingHoldNotification:
    """Hold-ready notification deferred until after commit."""

    to_email: str
    first_name: str
    book_title: str
    book_author: Optional[str]
    pickup_location: Optional[str]
    expires_at: str


@dataclass
class ReturnResult:
    """Result of a return_checkout call."""

    item: Optional[CatalogItem]
    pending_notification: Optional[PendingHoldNotification] = None


@dataclass
class CheckoutResult:
    """Result of a create_checkout call, with deferred cleanup."""

    checkout: "Checkout"
    _redis_client: Optional[object] = None
    _lock_key: Optional[str] = None
    _lock_token: Optional[str] = None

    async def release_lock(self) -> None:
        """Release the distributed checkout lock. Call after commit."""
        if self._redis_client and self._lock_key and self._lock_token:
            try:
                await _release_lock(self._redis_client, self._lock_key, self._lock_token)
            except Exception:
                logger.warning(
                    "Failed to release checkout lock for key=%s", self._lock_key
                )


async def send_pending_hold_notification(
    notification: Optional[PendingHoldNotification],
) -> None:
    """Send a deferred hold-ready notification. Safe to call with None."""
    if notification is None:
        return
    try:
        from ..core.email import send_hold_ready_notification

        await send_hold_ready_notification(
            to_email=notification.to_email,
            first_name=notification.first_name,
            book_title=notification.book_title,
            book_author=notification.book_author,
            pickup_location=notification.pickup_location,
            expires_at=notification.expires_at,
        )
    except Exception as e:
        logger.error("Failed to send hold notification: %s", e)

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
        raise APIError(
            status_code=400,
            user_message=f"You have reached your limit of {max_checkouts} borrowed items. Return something before borrowing more.",
            staff_detail=f"Checkout limit reached: patron has {current_count}/{max_checkouts} active checkouts (user_id={user.id}).",
            next_steps=[
                "Return one or more items at any branch or book drop.",
                "Go to My Account > Checkouts to see what you have out.",
                "Ask a staff member if you think this limit is incorrect.",
            ],
        )


async def create_checkout(
    user: User,
    item_id: int,
    db: AsyncSession,
    item_copy_id: Optional[int] = None,
) -> CheckoutResult:
    """Create a new checkout for a user.

    Validates checkout eligibility, locks item, and creates checkout record.
    When item_copy_id is provided, a Redis distributed lock is acquired on the
    item copy to prevent concurrent checkouts of the same physical copy.

    The caller MUST call ``result.release_lock()`` after committing the
    transaction so the lock is held until the data is durable.

    Args:
        user: User checking out the item
        item_id: ID of item to check out
        db: Database session
        item_copy_id: Optional ID of the specific item copy being checked out

    Returns:
        CheckoutResult with the new Checkout and deferred lock release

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
            raise APIError(
                status_code=404,
                user_message="We could not find that item in our system.",
                staff_detail=f"CatalogItem not found: item_id={item_id}.",
                next_steps=[
                    "Search the catalog to find the correct item.",
                    "Ask a staff member to look up the item by barcode.",
                ],
            )

        # Process any expired holds on this item first
        await process_expired_holds(db, item_id=item.id)

        if item.status != ItemStatus.available:
            raise APIError(
                status_code=400,
                user_message="This item is not available right now. It may be checked out or on hold for someone else.",
                staff_detail=f"Item not available: item_id={item_id}, status={item.status}.",
                next_steps=[
                    "Place a hold so you are next in line when it is returned.",
                    "Search the catalog to see if another copy is available.",
                    "Ask a staff member to check when it might be returned.",
                ],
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
            raise APIError(
                status_code=400,
                user_message="This item is currently checked out to another member.",
                staff_detail=f"Active checkout already exists for item_id={item_id}.",
                next_steps=[
                    "Place a hold to get it when it is returned.",
                    "Search the catalog to see if another copy is available.",
                ],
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
            raise APIError(
                status_code=400,
                user_message="You already have this item checked out.",
                staff_detail=f"Duplicate checkout attempt: user_id={user.id} already has item_id={item_id} active.",
                next_steps=[
                    "Check My Account > Checkouts to see your current items.",
                    "Return the item first if you want to reset the due date.",
                ],
            )

        # Resolve loan period via (collection x role x item_type x binding) policy matrix
        loan_period = await get_loan_period_days(user, item, db)
        due_date = utc_now() + timedelta(days=loan_period)

        checkout = Checkout(
            user_id=user.id,
            item_id=item_id,
            item_copy_id=item_copy_id,
            due_date=due_date,
            status=CheckoutStatus.active,
        )
        db.add(checkout)
        await db.flush()

        # Calculate real availability from copy counts
        total_copies = (await db.execute(
            select(func.count(ItemCopy.id)).where(ItemCopy.catalog_item_id == item_id)
        )).scalar() or 0
        active_loans = (await db.execute(
            select(func.count(Checkout.id))
            .join(ItemCopy, Checkout.item_copy_id == ItemCopy.id)
            .where(ItemCopy.catalog_item_id == item_id)
            .where(Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]))
        )).scalar() or 0
        if total_copies > 0 and active_loans >= total_copies:
            item.status = ItemStatus.checked_out
        # If copies remain available, leave status as-is

        # Use atomic SQL increment to avoid lost updates on the counter
        await db.execute(
            update(CatalogItem)
            .where(CatalogItem.id == item_id)
            .values(total_checkouts=func.coalesce(CatalogItem.total_checkouts, 0) + 1)
        )

        await db.flush()

        # Audit: record the checkout for long-term forensic analysis
        await ops_audit.log_checkout_created(
            db, patron=user, item=item, checkout=checkout,
        )

        # Check for collection alerts after checkout is created
        await check_checkout_alerts(db, item_id, item.location)

        # Invalidate circulation report cache so next report reflects this checkout
        await invalidate_circulation_reports()

        return CheckoutResult(
            checkout=checkout,
            _redis_client=redis_client,
            _lock_key=lock_key,
            _lock_token=lock_token,
        )
    except Exception:
        # Release lock immediately on failure — no commit will happen
        if redis_client is not None and lock_key is not None and lock_token is not None:
            try:
                await _release_lock(redis_client, lock_key, lock_token)
            except Exception:
                logger.warning(
                    "Failed to release checkout lock for item_copy_id=%s",
                    item_copy_id,
                )
        raise


async def return_checkout(
    checkout: Checkout,
    db: AsyncSession,
    user: User,
    create_lifecycle_event_func=None,
    *,
    staff: Optional[User] = None,
) -> ReturnResult:
    """Process return of a checked out item.

    Handles fine creation, hold promotion, and item status updates.
    Does NOT send notifications — returns a ReturnResult with any pending
    notification so the caller can send it after commit.

    Args:
        checkout: Checkout to return
        db: Database session
        user: The patron the loan belongs to (used for audit and
            patron-scoped follow-ups like reading-shelf logging and
            suspension lift). For patron self-return, this equals
            current_user; for staff-driven checkin, callers must pass
            the loan owner and supply `staff=` separately.
        staff: Optional staff member who performed the action. Recorded
            as the audit `staff_id`. None for patron self-return paths.
        create_lifecycle_event_func: Optional function to create lifecycle events

    Returns:
        ReturnResult with item and optional pending notification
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

    pending_notification: Optional[PendingHoldNotification] = None

    if next_hold:
        item.status = ItemStatus.on_hold
        next_hold.status = HoldStatus.ready
        next_hold.notified_at = utc_now()
        # Get waiting patron's role settings for hold expiry (not the returning user's)
        waiting_patron_result = await db.execute(select(User).where(User.id == next_hold.user_id))
        waiting_patron = waiting_patron_result.scalar_one_or_none()
        waiting_settings = await get_user_role_settings(waiting_patron, db) if waiting_patron else None
        hold_expiry = waiting_settings.hold_duration_days if waiting_settings else 7
        next_hold.expires_at = utc_now() + timedelta(days=hold_expiry)

        # Stage the in-app feed row transactionally with the hold promotion.
        # Created even when the patron has no email on file.
        if waiting_patron:
            from .hold_service import record_hold_ready_in_app

            await record_hold_ready_in_app(next_hold, waiting_patron, item, db)

        # Collect notification info to send AFTER commit
        if waiting_patron and waiting_patron.email:
            expires_at_formatted = (
                next_hold.expires_at.strftime("%B %d, %Y")
                if next_hold.expires_at
                else "7 days"
            )
            pending_notification = PendingHoldNotification(
                to_email=waiting_patron.email,
                first_name=waiting_patron.first_name,
                book_title=item.title,
                book_author=item.author,
                pickup_location=item.location,
                expires_at=expires_at_formatted,
            )
    else:
        # Calculate real availability from copy counts
        total_copies = (await db.execute(
            select(func.count(ItemCopy.id)).where(ItemCopy.catalog_item_id == item.id)
        )).scalar() or 0
        active_loans = (await db.execute(
            select(func.count(Checkout.id))
            .join(ItemCopy, Checkout.item_copy_id == ItemCopy.id)
            .where(ItemCopy.catalog_item_id == item.id)
            .where(Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]))
        )).scalar() or 0
        if total_copies == 0 or active_loans < total_copies:
            item.status = ItemStatus.available

    # Audit: record the return for long-term forensic analysis.
    # `staff` is only set when staff drives the checkin (e.g. patron drops
    # an item at the desk); for patron self-return paths it stays None so
    # the row reads "patron returned themselves" not "staff handled it".
    await ops_audit.log_checkout_returned(
        db,
        patron=user,
        item=item,
        checkout=checkout,
        was_overdue=was_overdue,
        staff=staff,
    )

    # Log activity for the patron's reading shelf feed
    from .reading_activity_service import ReadingActivityService
    await ReadingActivityService.log_book_returned(
        db, user_id=user.id, catalog_item_id=item.id, title=item.title,
    )

    # Check if returning items should lift a suspension
    from .suspension_service import check_and_lift_on_return
    await check_and_lift_on_return(user.id, db)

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

    # Invalidate circulation report cache so next report reflects this return
    await invalidate_circulation_reports()

    return ReturnResult(item=item, pending_notification=pending_notification)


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
        raise APIError(
            status_code=400,
            user_message="This item cannot be renewed because it is not currently checked out.",
            staff_detail=f"Renewal attempted on non-active checkout_id={checkout.id}, status={checkout.status}.",
            next_steps=[
                "Check My Account > Checkouts to see your current items.",
                "Contact a staff member if you think this is an error.",
            ],
        )

    # Check renewal limit based on role settings
    max_renewals = await get_max_renewals(user, db)
    if checkout.renewal_count >= max_renewals:
        raise APIError(
            status_code=400,
            user_message=f"You have already renewed this item the maximum number of times ({max_renewals}). It needs to be returned.",
            staff_detail=f"Max renewals reached: checkout_id={checkout.id}, renewal_count={checkout.renewal_count}/{max_renewals}, user_id={user.id}.",
            next_steps=[
                "Return the item at any branch or book drop.",
                "Check the catalog again after returning - it may be available to borrow again if no one else is waiting.",
                "Ask a staff member if you need more time for a specific reason.",
            ],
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
        raise APIError(
            status_code=400,
            user_message="This item cannot be renewed because someone else is waiting for it. Please return it by your due date.",
            staff_detail=f"Renewal blocked by active hold on item_id={checkout.item_id}, checkout_id={checkout.id}.",
            next_steps=[
                "Return the item at any branch or book drop by your due date.",
                "Search the catalog to see if a similar item is available.",
                "Ask a staff member if you need help finding an alternative.",
            ],
        )

    # Use policy-matrix loan period for renewals (per role x item_type x binding)
    item_for_policy = (await db.execute(
        select(CatalogItem).where(CatalogItem.id == checkout.item_id)
    )).scalar_one_or_none()
    if item_for_policy is None:
        loan_period = await get_user_loan_period(user, db)
    else:
        loan_period = await get_loan_period_days(user, item_for_policy, db)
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

    # Invalidate circulation report cache so next report reflects this renewal
    await invalidate_circulation_reports()
