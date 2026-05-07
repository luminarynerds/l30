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
from app.core.datetime_utils import utc_now

logger = logging.getLogger(__name__)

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

    if now is None:
        now = utc_now()

    effective_expiration = get_effective_expiration(hold)
    if effective_expiration is None:
        return False

    return _ensure_utc(effective_expiration) < _ensure_utc(now)


async def check_and_expire_hold(hold: Hold, db: AsyncSession) -> bool:
    """Check if a single hold is expired and process it if so.

    Handles expired ready holds by transitioning them to expired status
    and advancing the hold queue.

    Uses SELECT FOR UPDATE to prevent race conditions when called from
    multiple concurrent requests.

    Args:
        hold: Hold object to check
        db: Database session

    Returns:
        True if the hold was expired and processed, False otherwise
    """
    now = datetime.now(timezone.utc)

    # Use is_hold_expired to handle NULL expires_at with notified_at fallback
    if not is_hold_expired(hold, now):
        return False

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

    if next_hold:
        next_hold.status = HoldStatus.ready
        next_hold.notified_at = now
        next_hold.expires_at = now + timedelta(days=HOLD_EXPIRY_DAYS)
    elif item and item.status == ItemStatus.on_hold:
        item.status = ItemStatus.available

    return True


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


async def promote_next_hold(
    item_id: int, db: AsyncSession, hold_expiry_days: int = HOLD_EXPIRY_DAYS
) -> bool:
    """Promote the next pending hold to ready status.

    Args:
        item_id: ID of item to promote hold for
        db: Database session
        hold_expiry_days: Number of days hold remains ready

    Returns:
        True if a hold was promoted, False if no pending holds remain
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
        return True

    # No more holds - make item available
    item_result = await db.execute(
        select(CatalogItem)
        .where(CatalogItem.id == item_id)
        .with_for_update()
    )
    item = item_result.scalar_one_or_none()
    if item:
        item.status = ItemStatus.available

    return False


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
