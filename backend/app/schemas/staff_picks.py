# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Staff Picks Schemas
Pydantic schemas for staff picks API endpoints
"""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field

from app.schemas._base import StrictInputSchema


# ==================== Catalog Item Summary ====================

class CatalogItemSummary(BaseModel):
    """Minimal catalog item info for list display"""
    id: int
    title: str
    author: Optional[str] = None
    item_type: Optional[str] = None

    model_config = {"from_attributes": True}


# ==================== Staff Picks Item ====================

class StaffPicksItemCreate(StrictInputSchema):
    """Create a staff picks item"""
    catalog_item_id: int
    staff_notes: Optional[str] = Field(None, max_length=1000)
    display_order: int = 0
    mood_slug: Optional[str] = Field(None, max_length=50)


class StaffPicksItemUpdate(StrictInputSchema):
    """Update a staff picks item"""
    staff_notes: Optional[str] = Field(None, max_length=1000)
    display_order: Optional[int] = None
    mood_slug: Optional[str] = Field(None, max_length=50)


class StaffPicksItemResponse(BaseModel):
    """Response for a staff picks item"""
    id: int
    catalog_item_id: int
    catalog_item: CatalogItemSummary
    staff_notes: Optional[str] = None
    mood_slug: Optional[str] = None
    display_order: int
    added_at: datetime
    added_by_name: Optional[str] = None

    model_config = {"from_attributes": True}


# ==================== Staff Picks List ====================

class StaffPicksListCreate(StrictInputSchema):
    """Create a staff picks list"""
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    is_active: bool = True
    display_order: int = 0


class StaffPicksListUpdate(StrictInputSchema):
    """Update a staff picks list"""
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    is_active: Optional[bool] = None
    display_order: Optional[int] = None


class StaffPicksListResponse(BaseModel):
    """Response for a staff picks list"""
    id: int
    title: str
    description: Optional[str] = None
    is_active: bool
    display_order: int
    item_count: int = 0
    created_at: datetime | None = None
    updated_at: datetime | None = None
    created_by_name: Optional[str] = None

    model_config = {"from_attributes": True}


class StaffPicksListWithItems(StaffPicksListResponse):
    """Response for a staff picks list with its items"""
    items: List[StaffPicksItemResponse] = []

    model_config = {"from_attributes": True}


# ==================== Bulk Operations ====================

class ReorderItemsRequest(StrictInputSchema):
    """Request to reorder items in a list"""
    item_ids: List[int] = Field(..., description="Item IDs in the new order")
