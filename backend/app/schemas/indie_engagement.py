"""Pydantic schemas for patron engagement: follows, favorites, reading lists."""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


# ============================================================================
# Follows
# ============================================================================

class FollowResponse(BaseModel):
    author_id: int
    pen_name: str
    profile_image_url: Optional[str] = None
    followed_at: datetime

    model_config = {"from_attributes": True}


class FollowedAuthorsResponse(BaseModel):
    authors: list[FollowResponse]
    total: int


# ============================================================================
# Favorites
# ============================================================================

class FavoriteResponse(BaseModel):
    ebook_id: int
    title: str
    cover_image_url: Optional[str] = None
    author_pen_name: Optional[str] = None
    favorited_at: datetime

    model_config = {"from_attributes": True}


class FavoritesListResponse(BaseModel):
    favorites: list[FavoriteResponse]
    total: int
    page: int = 1
    limit: int = 20


# ============================================================================
# Reading Lists
# ============================================================================

class ReadingListCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None


class ReadingListUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    is_public: Optional[bool] = None


class ReadingListItemResponse(BaseModel):
    ebook_id: int
    title: str
    cover_image_url: Optional[str] = None
    author_pen_name: Optional[str] = None
    source_type: str = "indie"
    sort_order: int = 0
    added_at: datetime

    model_config = {"from_attributes": True}


class ReadingListResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    is_public: bool = False
    share_token: Optional[str] = None
    item_count: int = 0
    created_at: datetime | None = None
    updated_at: datetime | None = None
    model_config = {"from_attributes": True}


class ReadingListDetailResponse(ReadingListResponse):
    items: list[ReadingListItemResponse] = []
    patron_display_name: Optional[str] = None


class AddToListRequest(BaseModel):
    ebook_id: int
    liberlibrary_content_id: Optional[str] = None
    source_type: str = "indie"


class ReorderItem(BaseModel):
    ebook_id: int
    sort_order: int


class ReorderRequest(BaseModel):
    items: list[ReorderItem]
