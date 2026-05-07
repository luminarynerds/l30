# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Timezone-aware datetime helpers used across backend services.

This module intentionally normalizes all date math to UTC so API responses,
database comparisons, and cache timestamps use one consistent timeline.

Side effects:
    * ``ensure_utc`` logs a warning when a naive datetime is received because
      callers should ideally pass timezone-aware values.
    * ``iso_to_datetime`` logs an error and returns ``None`` for invalid input
      instead of raising. This keeps parser failures non-fatal in API flows.
"""

import logging
from datetime import UTC, datetime, timedelta

logger = logging.getLogger(__name__)

# Standard timezone for all system operations.
UTC = UTC


def utc_now() -> datetime:
    """
    Get current datetime in UTC timezone

    Returns:
        Current datetime with UTC timezone
    """
    return datetime.now(UTC)


def ensure_utc(dt: datetime | None) -> datetime | None:
    """
    Ensure a datetime object is in UTC timezone

    Args:
        dt: DateTime object to convert (can be naive or timezone-aware)

    Returns:
        DateTime in UTC timezone or None if input is None
    """
    if dt is None:
        return None

    if dt.tzinfo is None:
        # Naive datetime - assume it's already UTC and add timezone info
        logger.warning("Converting naive datetime to UTC: %s", dt)
        return dt.replace(tzinfo=UTC)
    elif dt.tzinfo != UTC:
        # Convert to UTC
        return dt.astimezone(UTC)
    else:
        # Already UTC
        return dt


def datetime_to_iso(dt: datetime | None) -> str | None:
    """
    Convert datetime to ISO format string with timezone

    Args:
        dt: DateTime object to convert

    Returns:
        ISO format string with timezone or None if input is None
    """
    if dt is None:
        return None

    # Ensure UTC timezone
    utc_dt = ensure_utc(dt)
    return utc_dt.isoformat()


def iso_to_datetime(iso_string: str | None) -> datetime | None:
    """
    Convert ISO format string to UTC datetime

    Args:
        iso_string: ISO format datetime string

    Returns:
        DateTime in UTC timezone or None if input is None/invalid
    """
    if not iso_string:
        return None

    try:
        # Parse ISO string
        if iso_string.endswith("Z"):
            # Replace Z with explicit UTC timezone
            iso_string = iso_string[:-1] + "+00:00"

        dt = datetime.fromisoformat(iso_string)
        return ensure_utc(dt)
    except (ValueError, TypeError) as e:
        logger.error("Failed to parse ISO datetime string %s: %s", iso_string, e)
        return None


def utc_timestamp() -> int:
    """
    Get current UTC timestamp as integer seconds

    Returns:
        UTC timestamp in seconds
    """
    return int(utc_now().timestamp())


def utc_from_timestamp(timestamp: int | float) -> datetime:
    """
    Create UTC datetime from timestamp

    Args:
        timestamp: Unix timestamp in seconds

    Returns:
        DateTime in UTC timezone
    """
    return datetime.fromtimestamp(timestamp, tz=UTC)


def time_ago_utc(
    hours: int = 0, days: int = 0, minutes: int = 0, seconds: int = 0
) -> datetime:
    """
    Get UTC datetime from specified time ago

    Args:
        hours: Hours ago
        days: Days ago
        minutes: Minutes ago
        seconds: Seconds ago

    Returns:
        UTC datetime from specified time ago
    """
    delta = timedelta(days=days, hours=hours, minutes=minutes, seconds=seconds)
    return utc_now() - delta


def time_from_now_utc(
    hours: int = 0, days: int = 0, minutes: int = 0, seconds: int = 0
) -> datetime:
    """
    Get UTC datetime from specified time in the future

    Args:
        hours: Hours from now
        days: Days from now
        minutes: Minutes from now
        seconds: Seconds from now

    Returns:
        UTC datetime from specified time in the future
    """
    delta = timedelta(days=days, hours=hours, minutes=minutes, seconds=seconds)
    return utc_now() + delta


def is_timezone_aware(dt: datetime) -> bool:
    """
    Check if datetime object is timezone-aware

    Args:
        dt: DateTime object to check

    Returns:
        True if timezone-aware, False if naive
    """
    return dt.tzinfo is not None and dt.tzinfo.utcoffset(dt) is not None


def datetime_age_hours(dt: datetime | None) -> float:
    """
    Calculate age of datetime in hours from now

    Args:
        dt: DateTime to calculate age for. ``None`` means unknown age.

    Returns:
        Age in hours (can be negative for future dates)
    """
    if dt is None:
        return float("inf")

    utc_dt = ensure_utc(dt)
    age_delta = utc_now() - utc_dt
    return age_delta.total_seconds() / 3600


def datetime_age_days(dt: datetime | None) -> float:
    """
    Calculate age of datetime in days from now

    Args:
        dt: DateTime to calculate age for. ``None`` means unknown age.

    Returns:
        Age in days (can be negative for future dates)
    """
    return datetime_age_hours(dt) / 24


def is_recent(dt: datetime | None, hours: int = 24) -> bool:
    """
    Check if datetime is within the specified recent timeframe

    Args:
        dt: DateTime to check
        hours: Hours to consider as "recent"

    Returns:
        True if datetime is within the recent timeframe
    """
    if dt is None:
        return False

    age_hours = datetime_age_hours(dt)
    return 0 <= age_hours <= hours


def is_stale(dt: datetime | None, hours: int = 24) -> bool:
    """
    Check if datetime is older than the specified threshold

    Args:
        dt: DateTime to check. ``None`` is treated as stale.
        hours: Hours threshold for considering "stale"

    Returns:
        True if datetime is older than threshold
    """
    if dt is None:
        return True

    age_hours = datetime_age_hours(dt)
    return age_hours > hours


def format_time_ago(dt: datetime | None) -> str:
    """
    Format datetime as human-readable "time ago" string

    Args:
        dt: DateTime to format. ``None`` returns ``"Never"``.

    Returns:
        Human-readable time ago string
    """
    if dt is None:
        return "Never"

    age_hours = datetime_age_hours(dt)

    if age_hours < 0:
        return "In the future"
    elif age_hours < 1:
        minutes = int(age_hours * 60)
        return f"{minutes} minutes ago" if minutes != 1 else "1 minute ago"
    elif age_hours < 24:
        hours = int(age_hours)
        return f"{hours} hours ago" if hours != 1 else "1 hour ago"
    else:
        days = int(age_hours / 24)
        return f"{days} days ago" if days != 1 else "1 day ago"


def validate_datetime_range(
    start_dt: datetime | None, end_dt: datetime | None
) -> tuple[datetime | None, datetime | None]:
    """
    Validate and normalize a datetime range to UTC

    Args:
        start_dt: Range start datetime
        end_dt: Range end datetime

    Returns:
        Tuple of (start_utc, end_utc) with validated UTC datetimes

    Raises:
        ValueError: If end_dt is before start_dt
    """
    start_utc = ensure_utc(start_dt) if start_dt else None
    end_utc = ensure_utc(end_dt) if end_dt else None

    if start_utc and end_utc and end_utc < start_utc:
        raise ValueError(
            f"End datetime {end_utc} cannot be before start datetime {start_utc}"
        )

    return start_utc, end_utc


def get_time_window_utc(
    hours_back: int = 24, hours_forward: int = 0
) -> tuple[datetime, datetime]:
    """
    Get a time window range in UTC

    Args:
        hours_back: Hours to go back from now
        hours_forward: Hours to go forward from now

    Returns:
        Tuple of (start_utc, end_utc)
    """
    now = utc_now()
    start_utc = now - timedelta(hours=hours_back)
    end_utc = now + timedelta(hours=hours_forward)

    return start_utc, end_utc


# Database query helpers
def utc_filter_recent(column, hours: int = 24):
    """
    Create SQLAlchemy filter for recent records

    Args:
        column: SQLAlchemy DateTime column
        hours: Hours to look back

    Returns:
        SQLAlchemy filter expression
    """
    cutoff = time_ago_utc(hours=hours)
    return column >= cutoff


def utc_filter_older_than(column, hours: int = 24):
    """
    Create SQLAlchemy filter for records older than threshold

    Args:
        column: SQLAlchemy DateTime column
        hours: Hours threshold

    Returns:
        SQLAlchemy filter expression
    """
    cutoff = time_ago_utc(hours=hours)
    return column < cutoff


def utc_filter_between(column, start_hours_ago: int, end_hours_ago: int = 0):
    """
    Create SQLAlchemy filter for records between time ranges

    Args:
        column: SQLAlchemy DateTime column
        start_hours_ago: Hours ago for range start
        end_hours_ago: Hours ago for range end (0 = now)

    Returns:
        SQLAlchemy filter expression
    """
    start_time = time_ago_utc(hours=start_hours_ago)
    end_time = time_ago_utc(hours=end_hours_ago)

    from sqlalchemy import and_

    return and_(column >= start_time, column <= end_time)
