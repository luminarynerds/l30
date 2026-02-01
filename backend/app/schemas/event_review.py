"""Schemas for Event Review endpoints."""

from datetime import datetime

from pydantic import BaseModel, Field


class EventReviewCreate(BaseModel):
    """Schema for creating a new event review."""

    patron_email: str = Field(..., description="Email used when registering for the event")
    rating: int = Field(..., ge=1, le=5, description="Rating from 1 to 5 stars")
    comment: str | None = Field(None, max_length=2000, description="Optional review comment")


class EventReviewResponse(BaseModel):
    """Schema for event review response."""

    id: int
    event_id: int
    patron_email: str
    rating: int
    comment: str | None
    moderation_status: str
    created_at: datetime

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
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ReviewModerationAction(BaseModel):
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
    created_at: datetime
    moderation_status: str

    class Config:
        from_attributes = True


class EventReviewSummary(BaseModel):
    """Summary of reviews for an event."""

    event_id: int
    average_rating: float | None
    total_reviews: int
    rating_distribution: dict[int, int]  # {1: count, 2: count, ...}
