"""Service layer for hold management and queue processing."""

import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.catalog import CatalogItem, ItemStatus
from ..models.circulation import Hold, HoldStatus, Checkout, CheckoutStatus

logger = logging.getLogger(__name__)

# Configuration constants
HOLD_EXPIRY_DAYS = 7


def utc_now() -> datetime:
    """Get current UTC time as timezone-aware datetime."""
    return datetime.now(timezone.utc)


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
    if hold.status != HoldStatus.ready:
        return False

    if hold.expires_at is None:
        return False

    now = datetime.now(timezone.utc)
    if hold.expires_at >= now:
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

    # Update positions for remaining holds with lock to prevent race conditions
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

    Args:
        item_id: ID of the item
        db: Database session

    Returns:
        Next position number (1-based)
    """
    # Lock all existing holds for this item
    existing_holds_result = await db.execute(
        select(Hold)
        .where(
            Hold.item_id == item_id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .with_for_update()
    )
    existing_holds = existing_holds_result.scalars().all()
    max_position = max((h.position for h in existing_holds), default=0)
    return max_position + 1
