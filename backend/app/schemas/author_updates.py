# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Pydantic schemas for author updates (mini-blog) and reactions."""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field

from app.schemas._base import StrictInputSchema


# ============================================================================
# Update Types
# ============================================================================

class UpdateTypeCreate(StrictInputSchema):
    slug: str = Field(..., min_length=1, max_length=50)
    label: str = Field(..., min_length=1, max_length=100)
    icon: Optional[str] = None
    description: Optional[str] = None
    requires_linked_ebook: bool = False
    max_body_length: int = 500
    allow_image: bool = True
    is_active: bool = True
    sort_order: int = 0


class UpdateTypeEdit(StrictInputSchema):
    slug: Optional[str] = Field(None, min_length=1, max_length=50)
    label: Optional[str] = Field(None, min_length=1, max_length=100)
    icon: Optional[str] = None
    description: Optional[str] = None
    requires_linked_ebook: Optional[bool] = None
    max_body_length: Optional[int] = None
    allow_image: Optional[bool] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None


class UpdateTypeResponse(BaseModel):
    id: int
    slug: str
    label: str
    icon: Optional[str] = None
    description: Optional[str] = None
    requires_linked_ebook: bool = False
    max_body_length: int = 500
    allow_image: bool = True
    is_active: bool = True
    sort_order: int = 0

    model_config = {"from_attributes": True}


# ============================================================================
# Author Updates
# ============================================================================

class AuthorUpdateCreate(StrictInputSchema):
    update_type_id: int
    title: Optional[str] = Field(None, max_length=200)
    body: str = Field(..., min_length=1)
    image_url: Optional[str] = Field(None, max_length=500)
    linked_ebook_id: Optional[int] = None
    linked_event_id: Optional[int] = None


class AuthorUpdateEdit(StrictInputSchema):
    update_type_id: Optional[int] = None
    title: Optional[str] = Field(None, max_length=200)
    body: Optional[str] = Field(None, min_length=1)
    image_url: Optional[str] = Field(None, max_length=500)
    linked_ebook_id: Optional[int] = None
    linked_event_id: Optional[int] = None


class LinkedEbookBrief(BaseModel):
    id: int
    title: str
    cover_url: Optional[str] = None

    model_config = {"from_attributes": True}


class LinkedEventBrief(BaseModel):
    id: int
    title: str
    start_time: Optional[datetime] = None

    model_config = {"from_attributes": True}


class AuthorBrief(BaseModel):
    id: int
    pen_name: str
    profile_image_url: Optional[str] = None

    model_config = {"from_attributes": True}


class UpdateTypeBrief(StrictInputSchema):
    slug: str
    label: str
    icon: Optional[str] = None

    model_config = {"from_attributes": True}


class AuthorUpdateResponse(BaseModel):
    id: int
    author: AuthorBrief
    update_type: UpdateTypeBrief
    title: Optional[str] = None
    body: str
    image_url: Optional[str] = None
    linked_ebook: Optional[LinkedEbookBrief] = None
    linked_event: Optional[LinkedEventBrief] = None
    is_draft: bool = True
    staff_approved: bool = False
    rejection_note: Optional[str] = None
    published_at: Optional[datetime] = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    reaction_count: int = 0
    user_reacted: bool = False

    model_config = {"from_attributes": True}


class StaffRejectRequest(StrictInputSchema):
    note: str = Field(..., min_length=1, max_length=1000)
