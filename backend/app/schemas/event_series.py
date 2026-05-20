# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Schemas for the per-series enrollment page.

Series are modeled implicitly via Event.series_id (a String identifier) and
Event.series_name; there is no separate series table. The metadata returned
by GET /events/series/{series_id} is derived from the next upcoming event in
the series so it reflects the most current presenter/location/audience.
"""
from datetime import datetime

from pydantic import BaseModel, Field

from .event import PresenterEntry
from .event_registration import RegistrationCreate


class SeriesOccurrence(BaseModel):
    """One upcoming occurrence inside a series."""

    event_id: int
    start_time: datetime
    end_time: datetime | None = None
    location: str | None = None
    is_published: bool
    max_attendees: int | None = None
    spots_remaining: int | None = None
    registration_required: bool = False


class SeriesDetailResponse(BaseModel):
    """GET /events/series/{series_id} response."""

    series_id: str
    series_name: str
    description: str | None = None
    category: str | None = None
    audience: str | None = None
    min_age: int | None = None
    max_age: int | None = None
    presenters: list[PresenterEntry] | None = None
    recurrence_summary: str | None = Field(
        None,
        description="Human summary of recurrence, e.g. 'Meets weekly through Aug 31'.",
    )
    upcoming_count: int
    occurrences: list[SeriesOccurrence]


class SeriesRegistrationCreate(RegistrationCreate):
    """Patron details for series-wide registration.

    Inherits the public/Turnstile-gated shape used by per-event registration
    (patron_name + patron_email + optional phone/accommodation/photo-release
    fields + turnstile_token) so the UX is consistent with single-event
    registration. No user_id field: there is no patron-auth flow for event
    registration today (out of scope for this PR).
    """

    pass


class SeriesRegistrationOutcome(BaseModel):
    """Per-occurrence outcome inside a bulk series register."""

    event_id: int
    start_time: datetime
    status: str = Field(
        ...,
        description="One of: registered, already_registered, waitlisted, capacity_full, error",
    )
    registration_id: int | None = None
    waitlist_position: int | None = None
    error: str | None = None


class SeriesRegistrationResponse(BaseModel):
    """POST /events/series/{series_id}/register response.

    Idempotent: re-running on an already-registered email returns the same
    counts with every occurrence reported as already_registered.
    """

    series_id: str
    series_name: str
    total_upcoming: int
    registered_count: int
    already_registered_count: int
    waitlisted_count: int
    failed_count: int
    outcomes: list[SeriesRegistrationOutcome]
