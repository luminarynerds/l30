# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Public bookmobile schemas. Only the fields listed here ever leave the server."""

from datetime import date, time
from typing import Literal

from pydantic import BaseModel


class PublicStop(BaseModel):
    id: int
    name: str
    address_line1: str | None = None
    city: str | None = None
    state: str | None = None
    zip_code: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    location_notes: str | None = None


class PublicNextVisit(BaseModel):
    visit_date: date
    start_time: time
    end_time: time


class PublicStopWithNext(PublicStop):
    next_visit: PublicNextVisit | None = None


class PublicBookmobile(BaseModel):
    id: int
    name: str
    phone: str | None = None
    stops: list[PublicStopWithNext]


class BookmobileListResponse(BaseModel):
    bookmobiles: list[PublicBookmobile]


class PublicVisit(BaseModel):
    id: int
    visit_date: date
    start_time: time
    end_time: time
    status: Literal["scheduled", "cancelled"]
    cancellation_reason: str | None = None
    stop: PublicStop
    bookmobile_id: int
    bookmobile_name: str


class ScheduleResponse(BaseModel):
    start: date
    end: date
    visits: list[PublicVisit]
