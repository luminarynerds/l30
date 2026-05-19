# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Patron Activity Schemas

Pydantic schemas for patron activity timeline data.
"""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel

from ._base import StrictInputSchema

from ..models.patron_activity import PatronActivityType


class PatronActivityResponse(BaseModel):
    """Response schema for a single patron activity."""
    id: int
    patron_id: int
    staff_id: int | None
    staff_name: str | None = None
    activity_type: PatronActivityType
    description: str
    item_id: int | None
    item_title: str | None
    item_author: str | None
    fine_id: int | None
    fine_amount: str | None
    checkout_id: int | None
    hold_id: int | None
    metadata: str | None
    created_at: datetime | None = None
    class Config:
        from_attributes = True


class PatronActivityListResponse(BaseModel):
    """Response schema for paginated activity list."""
    activities: list[PatronActivityResponse]
    total: int
    page: int
    per_page: int
    has_more: bool


class PatronActivityFilter(StrictInputSchema):
    """Filter options for activity timeline queries."""
    activity_types: list[PatronActivityType] | None = None
    start_date: datetime | None = None
    end_date: datetime | None = None


class PatronPhotoUpload(StrictInputSchema):
    """Schema for patron photo upload."""
    photo_data: str  # Base64 encoded image data
    content_type: str = "image/jpeg"  # image/jpeg, image/png, etc.


class PatronPhotoResponse(BaseModel):
    """Response schema for photo upload."""
    photo_url: str
    message: str = "Photo uploaded successfully"
