# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
# ──────────────────────────────────────────────────────────────────────────────
# Validation-Sync Report
# Frontend files that consume this schema's constraints:
#   - frontend/src/components/EventReviewForm.tsx       (currently disabled; review form)
#   - frontend/src/pages/StaffReviewResponsesPage.tsx   (event review display/moderation)
# ──────────────────────────────────────────────────────────────────────────────
"""Schemas for Event Review endpoints."""

from datetime import datetime

from pydantic import BaseModel, Field, EmailStr, field_validator

from ._base import StrictInputSchema


class EventReviewCreate(StrictInputSchema):
    """Schema for creating a new event review."""

    patron_email: EmailStr = Field(..., description="Email used when registering for the event")
    rating: int = Field(..., ge=1, le=5, description="Rating from 1 to 5 stars")
    comment: str | None = Field(None, min_length=10, max_length=2000, description="Review comment (10-2000 chars if provided)")

    @field_validator("comment", mode="before")
    @classmethod
    def validate_comment(cls, v: str | None) -> str | None:
        """Ensure comment is not just whitespace if provided."""
        if v and not v.strip():
            raise ValueError("Comment cannot be empty or whitespace only")
        return v


class EventReviewResponse(BaseModel):
    """Schema for event review response.

    patron_email is Optional so it can be redacted (set to None)
    when returned from public endpoints.
    """

    id: int
    event_id: int
    patron_email: str | None = None
    rating: int
    comment: str | None
    moderation_status: str
    created_at: datetime | None = None
    class Config:
        from_attributes = True


class EventReviewDetailResponse(BaseModel):
    """Detailed schema for event review with moderation info."""

    id: int
    event_id: int
    patron_email: str
    rating: int
    comment: str | None
    moderation_status: str
    moderated_by: str | None
    moderated_at: datetime | None
    moderation_reason: str | None
    is_removed: int
    removal_reason: str | None
    removed_by: str | None
    removed_at: datetime | None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    class Config:
        from_attributes = True


class ReviewModerationAction(StrictInputSchema):
    """Schema for moderation action on a review."""

    action: str = Field(..., description="Action to take: 'approve', 'reject', or 'remove'")
    reason: str | None = Field(None, max_length=1000, description="Reason for the action")


class ReviewModerationQueue(BaseModel):
    """Schema for moderation queue response."""

    id: int
    event_id: int
    event_title: str
    patron_email: str
    rating: int
    comment: str | None
    created_at: datetime | None = None
    moderation_status: str

    class Config:
        from_attributes = True


class EventReviewSummary(BaseModel):
    """Summary of reviews for an event."""

    event_id: int
    average_rating: float | None
    total_reviews: int
    rating_distribution: dict[int, int]  # {1: count, 2: count, ...}


# ============================================================================
# Content Flagging Schemas
# ============================================================================

class ContentFlagAnalysisDetail(BaseModel):
    """Detailed analysis result for a single flag category."""

    id: int
    flag_category: str
    category_score: int
    evidence: dict | None

    class Config:
        from_attributes = True


class ContentFlagListResponse(BaseModel):
    """Minimal response for flagged content list."""

    id: int
    review_id: int
    review_type: str
    flag_type: str
    confidence_score: int
    status: str
    created_at: datetime | None = None
    updated_at: datetime | None = None
    class Config:
        from_attributes = True


class ContentFlagReviewContent(BaseModel):
    """Review content details associated with a content flag."""

    review_id: int
    review_type: str
    comment: str | None
    rating: int | None
    patron_email: str | None
    moderation_status: str | None
    is_removed: int | None
    event_id: int | None = None
    event_title: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None

    class Config:
        from_attributes = True


class ContentFlagResponse(BaseModel):
    """Complete response for a single flag with all details."""

    id: int
    review_id: int
    review_type: str
    flag_type: str
    confidence_score: int
    analysis_details: dict | None
    status: str
    resolved_by: str | None
    resolved_at: datetime | None
    resolution_notes: str | None
    is_correct_flag: bool | None
    staff_feedback: str | None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    review_content: ContentFlagReviewContent | None = None

    class Config:
        from_attributes = True


class ContentFlagFeedbackRequest(StrictInputSchema):
    """Request to submit staff feedback on a flag."""

    status: str = Field(
        ...,
        description="Status: 'resolved', 'false_positive', or 'false_negative'"
    )
    is_correct_flag: bool | None = Field(
        None,
        description="Whether the flag was correct"
    )
    resolution_notes: str | None = Field(
        None,
        max_length=1000,
        description="Notes on how the flag was resolved"
    )
    staff_feedback: str | None = Field(
        None,
        max_length=2000,
        description="Feedback for AI model improvement"
    )


class ContentFlagStatisticsResponse(BaseModel):
    """Statistics on content flagging."""

    total_flags: int
    avg_confidence: float
    high_confidence_flags: int
    false_positives: int
    false_negatives: int
    false_positive_rate: float

    class Config:
        from_attributes = True


class EventReviewEditRequest(StrictInputSchema):
    """Request for staff editing event review content."""

    comment: str = Field(..., max_length=2000, description="Updated review comment")
    reason: str | None = Field(None, max_length=1000, description="Reason for edit")
