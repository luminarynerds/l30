"""Pydantic schemas for book challenges and intellectual freedom resources."""

from datetime import datetime
from typing import List

from pydantic import BaseModel, Field


# ============================================================================
# Book Challenge Schemas
# ============================================================================

class BookChallengeBase(BaseModel):
    """Base schema for book challenges."""
    title: str = Field(..., min_length=1, max_length=500)
    author: str | None = Field(None, max_length=255)
    isbn: str | None = Field(None, max_length=20)
    catalog_item_id: int | None = None
    primary_reason: str = Field(..., description="Primary reason for the challenge")
    additional_reasons: str | None = None
    challenger_complaint: str | None = None


class BookChallengeCreate(BookChallengeBase):
    """Schema for creating a new book challenge."""
    challenger_name: str | None = Field(None, max_length=255)
    challenger_is_patron: bool = True
    challenger_contact: str | None = Field(None, max_length=255)


class BookChallengeUpdate(BaseModel):
    """Schema for updating a book challenge."""
    status: str | None = None
    outcome: str | None = None
    resolution_summary: str | None = None
    committee_notes: str | None = None
    assigned_staff_id: int | None = None
    date_resolved: datetime | None = None

    # Public story fields
    is_public: bool | None = None
    public_title: str | None = Field(None, max_length=255)
    public_summary: str | None = None
    lessons_learned: str | None = None


class BookChallengeResponse(BookChallengeBase):
    """Schema for book challenge responses."""
    id: int
    status: str
    outcome: str
    date_received: datetime
    date_resolved: datetime | None = None
    resolution_summary: str | None = None
    assigned_staff_id: int | None = None
    resolved_by_id: int | None = None
    is_public: bool
    created_at: datetime
    updated_at: datetime | None = None

    class Config:
        from_attributes = True


class BookChallengePublicResponse(BaseModel):
    """Sanitized public response for intellectual freedom page."""
    id: int
    public_title: str | None = None
    title: str  # Fallback if no public_title
    author: str | None = None
    primary_reason: str
    outcome: str
    public_summary: str | None = None
    lessons_learned: str | None = None
    date_received: datetime
    date_resolved: datetime | None = None

    class Config:
        from_attributes = True


class BookChallengeDetailResponse(BookChallengeResponse):
    """Detailed response including notes (for staff)."""
    challenger_name: str | None = None
    challenger_is_patron: bool | None = None
    challenger_contact: str | None = None
    committee_notes: str | None = None
    public_title: str | None = None
    public_summary: str | None = None
    lessons_learned: str | None = None
    notes: List["BookChallengeNoteResponse"] = []

    class Config:
        from_attributes = True


# ============================================================================
# Book Challenge Note Schemas
# ============================================================================

class BookChallengeNoteCreate(BaseModel):
    """Schema for creating a challenge note."""
    note: str = Field(..., min_length=1)
    is_internal: bool = True


class BookChallengeNoteResponse(BaseModel):
    """Schema for challenge note responses."""
    id: int
    challenge_id: int
    note: str
    is_internal: bool
    created_by_id: int | None = None
    created_at: datetime

    class Config:
        from_attributes = True


# ============================================================================
# Intellectual Freedom Resource Schemas
# ============================================================================

class IntellectualFreedomResourceBase(BaseModel):
    """Base schema for intellectual freedom resources."""
    title: str = Field(..., min_length=1, max_length=255)
    description: str | None = None
    content: str | None = None
    url: str | None = Field(None, max_length=500)
    resource_type: str = Field(..., description="Type: article, video, external_link, policy")
    display_order: int = 0
    is_active: bool = True


class IntellectualFreedomResourceCreate(IntellectualFreedomResourceBase):
    """Schema for creating a resource."""
    pass


class IntellectualFreedomResourceUpdate(BaseModel):
    """Schema for updating a resource."""
    title: str | None = Field(None, min_length=1, max_length=255)
    description: str | None = None
    content: str | None = None
    url: str | None = Field(None, max_length=500)
    resource_type: str | None = None
    display_order: int | None = None
    is_active: bool | None = None


class IntellectualFreedomResourceResponse(IntellectualFreedomResourceBase):
    """Schema for resource responses."""
    id: int
    created_at: datetime
    updated_at: datetime | None = None

    class Config:
        from_attributes = True


# ============================================================================
# Statistics Schemas
# ============================================================================

class BookChallengeStats(BaseModel):
    """Statistics about book challenges."""
    total_challenges: int
    pending_challenges: int
    resolved_this_year: int
    outcomes: dict[str, int]  # outcome -> count
    reasons: dict[str, int]  # reason -> count


# ============================================================================
# Paginated Response
# ============================================================================

class PaginatedBookChallenges(BaseModel):
    """Paginated list of book challenges."""
    items: List[BookChallengeResponse]
    total: int
    page: int
    per_page: int
    pages: int


# Fix forward reference
BookChallengeDetailResponse.model_rebuild()
