# ──────────────────────────────────────────────────────────────────────────────
# Validation-Sync Report
# Frontend files that consume this schema's constraints:
#   - frontend/src/pages/StaffReviewResponsesPage.tsx  (content min_length/maxLength)
# ──────────────────────────────────────────────────────────────────────────────
"""Pydantic schemas for review responses."""

from datetime import datetime
from pydantic import BaseModel, Field


class ReviewResponseBase(BaseModel):
    """Base schema for review responses."""
    content: str = Field(..., min_length=10, max_length=2000,
                        description="Response content from author or staff")


class EventReviewResponseCreate(ReviewResponseBase):
    """Schema for creating an event review response."""
    pass


class EventReviewResponseUpdate(BaseModel):
    """Schema for updating an event review response."""
    content: str = Field(..., min_length=10, max_length=2000)


class EventReviewResponseResponse(ReviewResponseBase):
    """Schema for event review response output."""
    id: int
    review_id: int
    author_id: int
    author_name: str | None
    author_email: str | None
    is_staff_response: bool
    moderation_status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class StrainReviewResponseCreate(ReviewResponseBase):
    """Schema for creating a strain review response."""
    pass


class StrainReviewResponseUpdate(BaseModel):
    """Schema for updating a strain review response."""
    content: str = Field(..., min_length=10, max_length=2000)


class StrainReviewResponseResponse(ReviewResponseBase):
    """Schema for strain review response output."""
    id: int
    review_id: int
    author_id: int
    author_name: str | None
    author_email: str | None
    is_staff_response: bool
    moderation_status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class IndieEbookReviewResponseCreate(ReviewResponseBase):
    """Schema for creating an indie ebook review response."""
    pass


class IndieEbookReviewResponseUpdate(BaseModel):
    """Schema for updating an indie ebook review response."""
    content: str = Field(..., min_length=10, max_length=2000)


class IndieEbookReviewResponseResponse(ReviewResponseBase):
    """Schema for indie ebook review response output."""
    id: int
    borrow_id: int
    author_id: int
    author_name: str | None
    author_email: str | None
    is_staff_response: bool
    moderation_status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ReviewResponseApprovalRequest(BaseModel):
    """Schema for approving/rejecting a review response."""
    approved: bool
    reason: str | None = Field(None, max_length=500)
