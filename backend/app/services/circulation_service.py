# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Circulation Service

Contains business logic for circulation operations including:
- Checkout and return processing
- Hold management and queue processing
- Fine calculation and overdue handling
- Reading minutes accrual for fine-exempt users
"""
import logging
from datetime import timedelta
from decimal import Decimal
from math import ceil
from typing import Optional

from sqlalchemy import select, update, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..core.authorization import get_user_role_settings
from ..core.circulation_config import (
    HOLD_EXPIRY_DAYS,
    LOAN_PERIOD_DAYS,
    OVERDUE_FINE_PER_DAY,
    OVERDUE_GRACE_HOURS,
    utc_now,
    ensure_utc,
)
from ..models.catalog import CatalogItem, ItemStatus
from ..models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ..models.fine import Fine, FineStatus, FineType
from ..models.permission import RoleSettings
from ..models.user import User

logger = logging.getLogger(__name__)


class CirculationService:
    """Service class for circulation business logic."""

    def __init__(self, db: AsyncSession):
        """Initialize the circulation service.

        Args:
            db: Database session for operations
        """
        self.db = db

    async def get_user_loan_period(self, user: User) -> int:
        """Get loan period in days for a user based on their role.

        Args:
            user: User to get loan period for

        Returns:
            Loan period in days
        """
        settings = await get_user_role_settings(user, self.db)
        return settings.checkout_duration_days if settings else LOAN_PERIOD_DAYS

    async def get_user_hold_expiry(self, user: User) -> int:
        """Get hold expiry in days for a user based on their role.

        Args:
            user: User to get hold expiry for

        Returns:
            Hold expiry in days
        """
        settings = await get_user_role_settings(user, self.db)
        return settings.hold_duration_days if settings else HOLD_EXPIRY_DAYS

    async def check_and_create_overdue_fine(
        self, checkout: Checkout, user: Optional[User] = None
    ) -> Optional[Fine]:
        """Check if checkout is overdue and create/update a fine or add reading minutes.

        Handles partial days by rounding up (any part of a day counts as a full day).
        Updates existing fines if the overdue period has increased.

        Args:
            checkout: Checkout to check for overdue status
            user: Optional user object. If not provided, will be fetched from database.

        Returns:
            Fine object if created/updated, None otherwise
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
            user_result = await self.db.execute(
                select(User).where(User.id == checkout.user_id)
            )
            user = user_result.scalar_one_or_none()

        if not user:
            return None

        # Check if user's role uses reading minutes instead of fines
        settings_result = await self.db.execute(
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
                await self.db.execute(
                    update(User)
                    .where(User.id == user.id)
                    .values(
                        reading_minutes_owed=func.least(
                            User.reading_minutes_owed + minutes_to_add,
                            settings.max_reading_minutes_owed,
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
        existing_fine_result = await self.db.execute(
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
        self.db.add(fine)
        return fine

    async def process_expired_holds(
        self, item_id: Optional[int] = None
    ) -> int:
        """Process expired holds - cancel them and advance the queue.

        Uses SELECT FOR UPDATE with skip_locked to prevent duplicate processing
        when multiple workers run concurrently.

        Args:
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

        result = await self.db.execute(query)
        expired_holds = result.scalars().all()

        processed_count = 0
        for expired_hold in expired_holds:
            expired_hold.status = HoldStatus.expired

            # Bulk update positions for remaining holds
            # PostgreSQL acquires row-level locks during UPDATE, providing
            # equivalent concurrency safety to SELECT FOR UPDATE + individual decrements
            await self.db.execute(
                update(Hold)
                .where(
                    Hold.item_id == expired_hold.item_id,
                    Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
                    Hold.position > expired_hold.position,
                )
                .values(position=Hold.position - 1)
            )

            # Promote next pending hold to ready with lock
            next_hold_result = await self.db.execute(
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
                # Could fetch user-specific expiry, using default for now
                next_hold.expires_at = utc_now() + timedelta(days=HOLD_EXPIRY_DAYS)
            else:
                # No more holds - make item available (with lock)
                item_result = await self.db.execute(
                    select(CatalogItem)
                    .where(CatalogItem.id == expired_hold.item_id)
                    .with_for_update()
                )
                item = item_result.scalar_one_or_none()
                if item and item.status == ItemStatus.on_hold:
                    item.status = ItemStatus.available

            processed_count += 1

        return processed_count

    async def check_and_expire_hold(self, hold: Hold) -> bool:
        """Check if a single hold is expired and process it if so.

        Args:
            hold: Hold to check

        Returns:
            True if the hold was expired, False otherwise
        """
        if hold.status != HoldStatus.ready:
            return False

        if hold.expires_at is None:
            return False

        now = utc_now()
        if hold.expires_at >= now:
            return False

        # Process this expired hold
        hold.status = HoldStatus.expired

        # Get the item
        item_result = await self.db.execute(
            select(CatalogItem).where(CatalogItem.id == hold.item_id)
        )
        item = item_result.scalar_one_or_none()

        # Bulk update positions for remaining holds (single UPDATE instead of row-by-row)
        await self.db.execute(
            update(Hold)
            .where(
                Hold.item_id == hold.item_id,
                Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
                Hold.position > hold.position,
            )
            .values(position=Hold.position - 1)
        )

        # Advance next hold in queue
        next_hold_result = await self.db.execute(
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

    async def advance_hold_queue(
        self, item_id: int, user_for_expiry: Optional[User] = None
    ) -> Optional[Hold]:
        """Advance the hold queue for an item after return/cancellation.

        Promotes the next pending hold to ready status and updates item status.

        Args:
            item_id: ID of the item to advance queue for
            user_for_expiry: Optional user to calculate hold expiry (uses default if not provided)

        Returns:
            The next hold that was promoted, or None if no holds
        """
        # Lock next pending hold to prevent concurrent promotion
        next_hold_result = await self.db.execute(
            select(Hold)
            .where(Hold.item_id == item_id, Hold.status == HoldStatus.pending)
            .order_by(Hold.position)
            .with_for_update()
        )
        next_hold = next_hold_result.scalar_one_or_none()

        if next_hold:
            next_hold.status = HoldStatus.ready
            next_hold.notified_at = utc_now()

            # Calculate hold expiry
            if user_for_expiry:
                hold_expiry = await self.get_user_hold_expiry(user_for_expiry)
            else:
                hold_expiry = HOLD_EXPIRY_DAYS

            next_hold.expires_at = utc_now() + timedelta(days=hold_expiry)
            return next_hold

        return None

    async def process_overdue_fines_batch(self) -> dict:
        """Process all overdue checkouts and create/update fines.

        This is intended to be called by a scheduled job.

        Returns:
            Dictionary with processing statistics
        """
        now = utc_now()
        result = await self.db.execute(
            select(Checkout)
            .options(selectinload(Checkout.user))
            .where(
                Checkout.status.in_([CheckoutStatus.active, CheckoutStatus.overdue]),
                Checkout.due_date < now,
            )
            .limit(1000)  # Process in batches to prevent OOM
        )
        overdue_checkouts = result.scalars().all()

        # Pre-fetch all existing overdue fines for these checkouts in one query
        checkout_ids = [c.id for c in overdue_checkouts]
        existing_fines_map = {}
        if checkout_ids:
            fines_result = await self.db.execute(
                select(Fine).where(
                    Fine.checkout_id.in_(checkout_ids),
                    Fine.fine_type == FineType.overdue,
                )
            )
            for fine in fines_result.scalars().all():
                existing_fines_map[fine.checkout_id] = fine

        fines_created = 0
        fines_updated = 0
        reading_minutes_added = 0

        for checkout in overdue_checkouts:
            user = checkout.user
            if not user:
                continue

            # Track reading minutes before
            old_minutes = user.reading_minutes_owed

            # Use pre-fetched fine instead of N+1 query
            existing_fine = existing_fines_map.get(checkout.id)
            old_fine_amount = existing_fine.amount if existing_fine else None

            # Process the checkout
            fine = await self.check_and_create_overdue_fine(checkout, user)

            # Track what changed
            if fine:
                if old_fine_amount is None:
                    fines_created += 1
                elif fine.amount > old_fine_amount:
                    fines_updated += 1

            if user.reading_minutes_owed > old_minutes:
                reading_minutes_added += user.reading_minutes_owed - old_minutes

        return {
            "checkouts_processed": len(overdue_checkouts),
            "fines_created": fines_created,
            "fines_updated": fines_updated,
            "reading_minutes_added": reading_minutes_added,
        }
