# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Pydantic schemas for editorial features (staff-curated content)."""
from datetime import datetime
from typing import Optional, Any
from pydantic import BaseModel, Field

from app.schemas._base import StrictInputSchema


# ============================================================================
# Feature Types
# ============================================================================

class EditorialFeatureTypeCreate(StrictInputSchema):
    slug: str = Field(..., min_length=1, max_length=50)
    label: str = Field(..., min_length=1, max_length=100)
    icon: Optional[str] = None
    description: Optional[str] = None
    is_active: bool = True
    sort_order: int = 0


class EditorialFeatureTypeUpdate(StrictInputSchema):
    slug: Optional[str] = Field(None, min_length=1, max_length=50)
    label: Optional[str] = Field(None, min_length=1, max_length=100)
    icon: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None


class EditorialFeatureTypeResponse(BaseModel):
    id: int
    slug: str
    label: str
    icon: Optional[str] = None
    description: Optional[str] = None
    is_active: bool = True
    sort_order: int = 0

    model_config = {"from_attributes": True}


# ============================================================================
# Editorial Features
# ============================================================================

class LinkedAuthorBrief(BaseModel):
    id: int
    pen_name: str
    profile_image_url: Optional[str] = None

    model_config = {"from_attributes": True}


class CreatedByBrief(StrictInputSchema):
    id: int
    display_name: Optional[str] = None

    model_config = {"from_attributes": True}


class EditorialFeatureCreate(StrictInputSchema):
    title: str = Field(..., min_length=1, max_length=300)
    subtitle: Optional[str] = Field(None, max_length=500)
    body: str = Field(..., min_length=1)
    feature_type_id: int
    cover_image_url: Optional[str] = Field(None, max_length=500)
    linked_author_id: Optional[int] = None
    linked_ebook_ids: list[int] = []
    metislib_content_ids: list[str] = []
    is_published: bool = False
    expires_at: Optional[datetime] = None


class EditorialFeatureUpdate(StrictInputSchema):
    title: Optional[str] = Field(None, min_length=1, max_length=300)
    subtitle: Optional[str] = Field(None, max_length=500)
    body: Optional[str] = Field(None, min_length=1)
    feature_type_id: Optional[int] = None
    cover_image_url: Optional[str] = Field(None, max_length=500)
    linked_author_id: Optional[int] = None
    linked_ebook_ids: Optional[list[int]] = None
    metislib_content_ids: Optional[list[str]] = None
    is_published: Optional[bool] = None
    expires_at: Optional[datetime] = None


class EditorialFeatureResponse(BaseModel):
    id: int
    title: str
    subtitle: Optional[str] = None
    body: str
    feature_type: EditorialFeatureTypeResponse
    cover_image_url: Optional[str] = None
    linked_author: Optional[LinkedAuthorBrief] = None
    linked_ebook_ids: list[Any] = []
    metislib_content_ids: list[Any] = []
    is_published: bool = False
    published_at: Optional[datetime] = None
    display_priority: int = 0
    expires_at: Optional[datetime] = None
    created_by: Optional[CreatedByBrief] = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    model_config = {"from_attributes": True}


# ============================================================================
# Reorder
# ============================================================================

class ReorderItem(BaseModel):
    id: int
    display_priority: int


class ReorderRequest(StrictInputSchema):
    items: list[ReorderItem]
