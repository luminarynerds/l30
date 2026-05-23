# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Service layer for hold management and queue processing."""

import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import and_, func, or_, select, text, update
from sqlalchemy.ext.asyncio import AsyncSession

# From circulation_config - uses time_config
from ..core.circulation_config import HOLD_EXPIRY_DAYS
from ..models.catalog import CatalogItem, ItemStatus
from ..models.circulation import Hold, HoldStatus
from ..models.user import User
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)


async def _build_pending_notification(next_hold: Hold, db: AsyncSession):
    """Build a PendingHoldNotification for a just-promoted hold.

    Lazy-imports the dataclass from checkout_service to avoid a circular
    module dependency (checkout_service imports from this module).

    Also stages an in-app PatronNotification row for the patron, transactionally
    with the hold promotion. The in-app row is created even when the patron has
    no email -- a patron without email is exactly who needs the in-app feed.

    Returns the email notification, or None if the patron has no email on file
    or the item lookup fails.
    """
    # Lazy import to avoid circular dependency at module load time.
    from .checkout_service import PendingHoldNotification

    user = await db.get(User, next_hold.user_id)
    if not user:
        return None
    item = await db.get(CatalogItem, next_hold.item_id)
    if not item:
        return None

    await record_hold_ready_in_app(next_hold, user, item, db)

    if not user.email:
        return None
    expires_at_formatted = (
        next_hold.expires_at.strftime("%B %d, %Y")
        if next_hold.expires_at
        else "7 days"
    )
    return PendingHoldNotification(
        to_email=user.email,
        first_name=user.first_name,
        book_title=item.title,
        book_author=item.author,
        pickup_location=item.location,
        expires_at=expires_at_formatted,
    )


async def record_hold_ready_in_app(
    hold: Hold, user: User, item: CatalogItem, db: AsyncSession
) -> None:
    """Stage an in-app HOLD_AVAILABLE notification for a just-promoted hold.

    Idempotent on ``source_event_id`` (``hold_ready:{hold.id}``). A hold row
    only ever transitions pending -> ready once, so keying on hold id alone is
    safe. Failures are logged and swallowed: an in-app feed row must never
    block a hold promotion.
    """
    try:
        from app.models.notification import PatronNotificationCategory
        from .patron_notification_service import record_in_app_notification
        from app.core.frontend_routes import routes

        title = item.title or "Your hold"
        await record_in_app_notification(
            db,
            patron_id=hold.user_id,
            category=PatronNotificationCategory.HOLD_AVAILABLE,
            title="Your hold is ready for pickup",
            message=f'"{title}" is ready. Please pick it up before it expires.',
            source_event_type="HoldReady",
            source_event_id=f"hold_ready:{hold.id}",
            related_hold_id=str(hold.id),
            related_item_title=item.title,
            action_url=routes.account_holds,
            action_label="View hold",
        )
    except Exception as e:
        logger.error(
            "Failed to stage in-app hold-ready notification",
            extra={"hold_id": hold.id, "user_id": hold.user_id, "error": str(e)},
        )

# Configuration constants (From circulation_config -> time_config.circulation)
# HOLD_EXPIRY_DAYS imported from circulation_config


def get_effective_expiration(hold: Hold) -> datetime | None:
    """Get the effective expiration time for a hold.

    Handles the case where expires_at may be NULL for legacy data by falling
    back to notified_at + HOLD_EXPIRY_DAYS.

    Args:
        hold: The hold to check

    Returns:
        The effective expiration datetime, or None if no expiration can be determined
    """
    if hold.expires_at is not None:
        return hold.expires_at

    # Fallback: use notified_at + HOLD_EXPIRY_DAYS for ready holds with NULL expires_at
    if hold.notified_at is not None:
        return hold.notified_at + timedelta(days=HOLD_EXPIRY_DAYS)

    return None


def _ensure_utc(dt: datetime) -> datetime:
    """Ensure datetime is UTC-aware. Assumes naive datetimes are UTC."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def is_hold_expired(hold: Hold, now: datetime | None = None) -> bool:
    """Check if a hold is expired based on its effective expiration time.

    Args:
        hold: The hold to check
        now: Current time (defaults to utc_now())

    Returns:
        True if the hold is expired, False otherwise
    """
    if hold.status != HoldStatus.ready:
        return False

    current_time = now if now is not None else utc_now()

    effective_expiration = get_effective_expiration(hold)
    if effective_expiration is None:
        return False

    return _ensure_utc(effective_expiration) < _ensure_utc(current_time)


async def check_and_expire_hold_collecting_notifications(
    hold: Hold, db: AsyncSession
):
    """Like check_and_expire_hold but also returns a PendingHoldNotification.

    Returns:
        Tuple ``(expired: bool, notification: PendingHoldNotification | None)``.
        If a next hold was promoted to ready, ``notification`` is populated and
        the caller MUST send it after ``db.commit()``. Without this the
        promotion is silent and the patron never learns their hold is ready.
    """
    now = datetime.now(timezone.utc)

    # Use is_hold_expired to handle NULL expires_at with notified_at fallback
    if not is_hold_expired(hold, now):
        return False, None

    # Process this expired hold
    hold.status = HoldStatus.expired

    # Get the item with lock to prevent concurrent status changes
    item_result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.id == hold.item_id)
        .with_for_update()
    )
    item = item_result.scalar_one_or_none()

    # Bulk update positions for remaining holds
    # PostgreSQL acquires row-level locks during UPDATE, providing
    # equivalent concurrency safety to SELECT FOR UPDATE + individual decrements
    await db.execute(
        update(Hold)
        .where(
            Hold.item_id == hold.item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
            Hold.position > hold.position,
        )
        .values(position=Hold.position - 1)
    )

    # Advance next hold in queue with lock to prevent duplicate promotions
    next_hold_result = await db.execute(
        select(Hold)
        .where(Hold.item_id == hold.item_id, Hold.status == HoldStatus.pending)
        .order_by(Hold.position)
        .with_for_update()
    )
    next_hold = next_hold_result.scalar_one_or_none()

    notification = None
    if next_hold:
        next_hold.status = HoldStatus.ready
        next_hold.notified_at = now
        next_hold.expires_at = now + timedelta(days=HOLD_EXPIRY_DAYS)
        notification = await _build_pending_notification(next_hold, db)
    elif item and item.status == ItemStatus.on_hold:
        item.status = ItemStatus.available

    return True, notification


async def check_and_expire_hold(hold: Hold, db: AsyncSession) -> bool:
    """Check if a single hold is expired and process it if so.

    Back-compat wrapper around ``check_and_expire_hold_collecting_notifications``
    that discards the notification. Prefer the collecting variant in new code
    so the newly-promoted patron actually gets notified.

    Args:
        hold: Hold object to check
        db: Database session

    Returns:
        True if the hold was expired and processed, False otherwise
    """
    expired, _ = await check_and_expire_hold_collecting_notifications(hold, db)
    return expired


async def process_expired_holds_collecting_notifications(
    db: AsyncSession, item_id: int | None = None
):
    """Like process_expired_holds but also returns hold-ready notifications.

    Returns:
        Tuple ``(processed_count: int, notifications: list[PendingHoldNotification])``.
        ``notifications`` is one entry per newly-promoted hold. Callers MUST
        send these after ``db.commit()``. Without this the cron promotion path
        flips holds to ready silently and patrons only learn the hold was ready
        after it has already expired.
    """
    now = utc_now()
    notified_at_expiry_threshold = now - timedelta(days=HOLD_EXPIRY_DAYS)

    # Find expired ready holds
    # Use skip_locked to prevent duplicate processing by concurrent workers
    # Include holds where:
    #   1. expires_at is set and has passed, OR
    #   2. expires_at is NULL but notified_at + HOLD_EXPIRY_DAYS has passed
    #      (handles legacy data with missing expires_at)
    query = (
        select(Hold)
        .where(
            Hold.status == HoldStatus.ready,
            or_(
                # Case 1: Normal expiration (expires_at is set)
                and_(
                    Hold.expires_at.isnot(None),
                    Hold.expires_at < now,
                ),
                # Case 2: Legacy holds with NULL expires_at but valid notified_at
                and_(
                    Hold.expires_at.is_(None),
                    Hold.notified_at.isnot(None),
                    Hold.notified_at < notified_at_expiry_threshold,
                ),
            ),
        )
        .with_for_update(skip_locked=True)
    )
    if item_id:
        query = query.where(Hold.item_id == item_id)

    result = await db.execute(query)
    expired_holds = result.scalars().all()

    processed_count = 0
    notifications = []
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
            notification = await _build_pending_notification(next_hold, db)
            if notification is not None:
                notifications.append(notification)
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

    return processed_count, notifications


async def process_expired_holds(db: AsyncSession, item_id: int | None = None) -> int:
    """Process expired holds - cancel them and advance the queue.

    Back-compat wrapper around ``process_expired_holds_collecting_notifications``
    that discards the notification list. Prefer the collecting variant in new
    code so newly-promoted patrons actually get notified after commit.

    Args:
        db: Database session
        item_id: Optional item ID to process holds for. If None, processes all expired holds.

    Returns:
        Number of expired holds processed.
    """
    count, _ = await process_expired_holds_collecting_notifications(db, item_id=item_id)
    return count


async def promote_next_hold_collecting_notification(
    item_id: int, db: AsyncSession, hold_expiry_days: int = HOLD_EXPIRY_DAYS
):
    """Like promote_next_hold but also returns a PendingHoldNotification.

    Returns:
        Tuple ``(promoted: bool, notification: PendingHoldNotification | None)``.
        Caller MUST send ``notification`` after ``db.commit()``.
    """
    # Lock next pending hold
    next_hold_result = await db.execute(
        select(Hold)
        .where(Hold.item_id == item_id, Hold.status == HoldStatus.pending)
        .order_by(Hold.position)
        .with_for_update()
    )
    next_hold = next_hold_result.scalar_one_or_none()

    if next_hold:
        next_hold.status = HoldStatus.ready
        next_hold.notified_at = utc_now()
        next_hold.expires_at = utc_now() + timedelta(days=hold_expiry_days)
        notification = await _build_pending_notification(next_hold, db)
        return True, notification

    # No more holds - make item available
    item_result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.id == item_id)
        .with_for_update()
    )
    item = item_result.scalar_one_or_none()
    if item:
        item.status = ItemStatus.available

    return False, None


async def promote_next_hold(
    item_id: int, db: AsyncSession, hold_expiry_days: int = HOLD_EXPIRY_DAYS
) -> bool:
    """Promote the next pending hold to ready status.

    Back-compat wrapper around ``promote_next_hold_collecting_notification``
    that discards the notification. Prefer the collecting variant in new code.

    Args:
        item_id: ID of item to promote hold for
        db: Database session
        hold_expiry_days: Number of days hold remains ready

    Returns:
        True if a hold was promoted, False if no pending holds remain
    """
    promoted, _ = await promote_next_hold_collecting_notification(
        item_id, db, hold_expiry_days=hold_expiry_days
    )
    return promoted


async def get_next_hold_position(item_id: int, db: AsyncSession) -> int:
    """Get the next position for a new hold on an item.

    Uses a PostgreSQL advisory lock on the item_id to serialize position
    assignment, preventing two concurrent requests from getting the same
    position when the hold queue is empty (FOR UPDATE on an empty result
    set doesn't lock anything).

    Args:
        item_id: ID of the item
        db: Database session

    Returns:
        Next position number (1-based)
    """
    # Advisory lock serializes concurrent hold placement for the same item
    await db.execute(text("SELECT pg_advisory_xact_lock(:id)"), {"id": item_id})

    existing_holds_result = await db.execute(
        select(func.coalesce(func.max(Hold.position), 0))
        .where(
            Hold.item_id == item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
    )
    max_position = existing_holds_result.scalar() or 0
    return max_position + 1


async def fix_null_expires_at_holds(db: AsyncSession) -> int:
    """Fix ready holds with NULL expires_at by setting expiration based on notified_at.

    This is a one-time cleanup function to fix legacy data where holds were promoted
    to ready status but never had expires_at set. This can cause holds to block
    items indefinitely.

    For each ready hold with NULL expires_at:
    - If notified_at is set: expires_at = notified_at + HOLD_EXPIRY_DAYS
    - If notified_at is also NULL: expires_at = now + HOLD_EXPIRY_DAYS (fallback)

    Args:
        db: Database session

    Returns:
        Number of holds that were fixed
    """
    now = utc_now()

    # Find ready holds with NULL expires_at
    result = await db.execute(
        select(Hold)
        .where(
            Hold.status == HoldStatus.ready,
            Hold.expires_at.is_(None),
        )
        .with_for_update()
    )
    null_expires_holds = result.scalars().all()

    fixed_count = 0
    for hold in null_expires_holds:
        if hold.notified_at is not None:
            # Use notified_at as the base for expiration
            hold.expires_at = hold.notified_at + timedelta(days=HOLD_EXPIRY_DAYS)
        else:
            # Fallback: if notified_at is also NULL, set both to current time
            # This shouldn't happen in normal operation but handles edge cases
            hold.notified_at = now
            hold.expires_at = now + timedelta(days=HOLD_EXPIRY_DAYS)
            logger.warning(
                f"Hold {hold.id} had NULL notified_at and expires_at, "
                f"setting both to current time"
            )
        fixed_count += 1

    if fixed_count > 0:
        logger.info(f"Fixed {fixed_count} holds with NULL expires_at")

    return fixed_count
