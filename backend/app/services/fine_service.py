"""Service layer for fine management and processing."""

import logging
from decimal import Decimal
from math import ceil
from datetime import datetime, timezone

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.circulation import Checkout, CheckoutStatus
from ..models.fine import Fine, FineStatus, FineType
from ..models.permission import RoleSettings
from ..models.user import User

logger = logging.getLogger(__name__)

# Configuration constants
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


async def check_and_create_overdue_fine(
    checkout: Checkout, db: AsyncSession, user: User | None = None
) -> Fine | None:
    """Check if checkout is overdue and create/update a fine or add reading minutes.

    Handles partial days by rounding up (any part of a day counts as a full day).
    Updates existing fines if the overdue period has increased.

    Args:
        checkout: The checkout to check for overdue status
        db: Database session
        user: Optional user object (fetched if not provided)

    Returns:
        Fine object if created/updated, None if no fine (reading minutes or exempt)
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


async def get_user_fines_summary(
    user_id: int, db: AsyncSession
) -> dict:
    """Get summary statistics for user's fines.

    Args:
        user_id: User ID to get fines summary for
        db: Database session

    Returns:
        Dict with total_outstanding, total_paid, outstanding_count, paid_count
    """
    # Calculate outstanding (unpaid balance)
    outstanding_result = await db.execute(
        select(
            func.coalesce(func.sum(Fine.amount - Fine.amount_paid), 0),
            func.count(Fine.id),
        ).where(Fine.user_id == user_id, Fine.status == FineStatus.unpaid)
    )
    outstanding_row = outstanding_result.one()

    # Calculate paid
    paid_result = await db.execute(
        select(func.coalesce(func.sum(Fine.amount_paid), 0), func.count(Fine.id)).where(
            Fine.user_id == user_id, Fine.status == FineStatus.paid
        )
    )
    paid_row = paid_result.one()

    return {
        "total_outstanding": Decimal(str(outstanding_row[0])),
        "total_paid": Decimal(str(paid_row[0])),
        "outstanding_count": outstanding_row[1],
        "paid_count": paid_row[1],
    }
