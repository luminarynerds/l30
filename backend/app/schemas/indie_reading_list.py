"""
Indie Reading List Schemas

Pydantic schemas for patron-created reading lists.
"""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict


# ============================================================================
# Reading List Schemas
# ============================================================================

class ReadingListCreate(BaseModel):
    """Schema for creating a new reading list."""
    title: str = Field(..., min_length=1, max_length=200, description="Title of the reading list")
    description: Optional[str] = Field(None, description="Optional description of the list")
    is_public: bool = Field(False, description="Whether the list is publicly visible (defaults to private)")


class ReadingListUpdate(BaseModel):
    """Schema for updating a reading list."""
    title: Optional[str] = Field(None, min_length=1, max_length=200, description="New title for the list")
    description: Optional[str] = Field(None, description="New description")
    is_public: Optional[bool] = Field(None, description="Update public visibility")


class ReadingListBase(BaseModel):
    """Base schema for reading list responses."""
    id: int
    user_id: int
    title: str
    description: Optional[str]
    is_public: bool
    created_at: datetime | None = None
    updated_at: Optional[datetime]

    model_config = ConfigDict(from_attributes=True)


class ReadingListResponse(ReadingListBase):
    """Response schema for reading list without items."""
    item_count: int = Field(0, description="Number of books in the list")
    privacy_status: str = Field(
        "private",
        description="Privacy status of the list: 'private' (only owner) or 'public' (anyone can view)"
    )


# ============================================================================
# Reading List Item Schemas
# ============================================================================

class ReadingListItemAdd(BaseModel):
    """Schema for adding a book to a reading list."""
    ebook_id: int = Field(..., description="ID of the ebook to add")
    notes: Optional[str] = Field(None, max_length=1000, description="Personal note about this book")
    personal_tags: List[str] = Field(default_factory=list, description="Personal tags for this book")
    display_order: int = Field(0, description="Order in the list")


class ReadingListItemUpdate(BaseModel):
    """Schema for updating a reading list item."""
    notes: Optional[str] = Field(None, max_length=1000, description="Update personal note")
    personal_tags: Optional[List[str]] = Field(None, description="Update personal tags")
    display_order: Optional[int] = Field(None, description="Update display order")


class EbookSummary(BaseModel):
    """Minimal ebook info for list items."""
    id: int
    title: str
    author_pen_name: str
    cover_url: Optional[str]
    genre: Optional[str]
    content_rating: str
    available_copies: int
    total_copies: int
    average_rating: Optional[float]

    model_config = ConfigDict(from_attributes=True)


class ReadingListItemResponse(BaseModel):
    """Response schema for a reading list item with ebook details."""
    id: int
    list_id: int
    ebook_id: int
    added_at: datetime
    notes: Optional[str]
    personal_tags: List[str] = Field(default_factory=list)
    display_order: int
    ebook: EbookSummary

    model_config = ConfigDict(from_attributes=True)


class ReadingListDetailResponse(ReadingListBase):
    """Detailed reading list response including all items."""
    items: List[ReadingListItemResponse] = Field(default_factory=list, description="Books in this list")


# ============================================================================
# Public Browse Schemas
# ============================================================================

class PublicReadingListResponse(BaseModel):
    """Public reading list for browsing."""
    id: int
    title: str
    description: Optional[str]
    creator_name: str = Field(..., description="Name of the user who created this list")
    created_at: datetime | None = None
    item_count: int

    model_config = ConfigDict(from_attributes=True)


class PublicListsResponse(BaseModel):
    """Paginated response for public reading lists."""
    lists: List[PublicReadingListResponse]
    total: int
    page: int
    per_page: int
    pages: int


# ============================================================================
# List with "in my lists" indicator
# ============================================================================

class EbookWithListInfo(BaseModel):
    """Ebook info with reading list membership."""
    id: int
    title: str
    author_pen_name: str
    cover_url: Optional[str]
    in_lists: List[int] = Field(default_factory=list, description="IDs of user's lists containing this book")
    in_lists_count: int = Field(0, description="Number of user's lists containing this book")

    model_config = ConfigDict(from_attributes=True)
