# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""RRULE expansion for recurring events.

This utility expands an Event with a `recurrence_rule` (RFC 5545 RRULE string)
into a list of virtual instance dicts within a requested window. The expanded
instances are NOT persisted — they are computed on demand. The caller is
responsible for capping the window to a sensible upper bound to prevent
runaway expansion of unbounded rules.

NOTE: This utility is intentionally NOT yet wired into the GET /events list
endpoint. That integration is deferred to a follow-up PR so this PR stays
focused on schema + persistence.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import TYPE_CHECKING, Any

from dateutil.rrule import rrulestr

if TYPE_CHECKING:  # pragma: no cover
    from ..models.event import Event


def _ensure_aware(dt: datetime) -> datetime:
    """Coerce naive datetimes to UTC so rrule + window comparisons line up."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def expand_event_instances(
    event: "Event", window_end: datetime
) -> list[dict[str, Any]]:
    """Expand a recurring event into virtual instances up to `window_end`.

    Args:
      event: An Event ORM object. Must have `start_time` set. If `recurrence_rule`
        is empty / None, returns an empty list (no instances to expand —
        the original event is presumed to be returned by the caller separately).
      window_end: Inclusive upper bound for expansion. If the RRULE includes
        an UNTIL clause, we expand up to the smaller of UNTIL and window_end.

    Returns:
      List of dicts shaped like {
        "id": None,                   # virtual — not persisted
        "parent_event_id": event.id,  # so callers can detect virtuality
        "start_time": <expanded datetime>,
        "end_time": <expanded datetime or None>,
        "title": event.title,
        "description": event.description,
        "location": event.location,
        ...
      }
      The first occurrence (i.e. event.start_time itself) IS included as the
      first instance when it falls within the window — callers that want to
      avoid double-rendering should de-dupe by start_time.

    Notes on safety:
      - Unbounded RRULEs (no UNTIL, no COUNT) are explicitly bounded by
        window_end here. Caller should still cap the window to a sane value
        (e.g. 12 months out) to avoid huge list returns.
      - DST transitions are handled by dateutil/rrule when the dtstart is
        timezone-aware. Pass timezone-aware start_times for predictable
        wall-clock recurrence across DST.
    """
    if not event.recurrence_rule:
        return []

    dtstart = _ensure_aware(event.start_time)
    window_end_aware = _ensure_aware(window_end)

    rule = rrulestr(event.recurrence_rule, dtstart=dtstart)

    # rrule.between(after, before, inc=True) returns instances within [after, before].
    # dateutil's rrule generator truncates microseconds, so when dtstart has
    # microsecond precision (as DB-stored datetimes typically do) the first
    # generated occurrence is < dtstart and would be dropped by `between`.
    # Use a 1-second lookback as the actual "tiny lookback" promised by the
    # original comment so dtstart's occurrence is reliably captured.
    occurrences = rule.between(
        dtstart - timedelta(seconds=1), window_end_aware, inc=True
    )

    # Compute end_time offset once if both present.
    duration = None
    if event.end_time is not None:
        duration = _ensure_aware(event.end_time) - dtstart

    out: list[dict[str, Any]] = []
    for occ in occurrences:
        if occ > window_end_aware:
            break  # belt-and-suspenders; rrule.between should already exclude
        end_time = occ + duration if duration is not None else None
        out.append(
            {
                "id": None,
                "parent_event_id": event.id,
                "start_time": occ,
                "end_time": end_time,
                "title": event.title,
                "description": event.description,
                "location": event.location,
                "is_virtual": event.is_virtual,
                "virtual_link": event.virtual_link,
                "category": event.category,
                "audience": event.audience,
            }
        )
    return out
