"""
Circulation Configuration

Centralized configuration for circulation-related constants and settings.
These constants are used by both patron and staff circulation operations.
"""
from decimal import Decimal
from datetime import datetime, timezone


# Loan period configuration
LOAN_PERIOD_DAYS = 21
"""Default loan period in days for checkouts."""

# Hold configuration
HOLD_EXPIRY_DAYS = 7
"""Default number of days a hold remains ready before expiring."""

# Fine configuration
OVERDUE_FINE_PER_DAY = Decimal("0.25")
"""Daily fine amount for overdue items."""

OVERDUE_GRACE_HOURS = 48
"""Grace period in hours before overdue fines start accruing. 48-hour grace period for patron-friendly policy."""


def utc_now() -> datetime:
    """Get current UTC time as timezone-aware datetime.

    Returns:
        Timezone-aware datetime object representing current UTC time.
    """
    return datetime.now(timezone.utc)


def ensure_utc(dt: datetime) -> datetime:
    """Ensure datetime is UTC-aware. Assumes naive datetimes are UTC.

    Args:
        dt: Datetime object to convert

    Returns:
        UTC-aware datetime object
    """
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)
