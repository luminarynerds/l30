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
    created_at: datetime

    class Config:
        from_attributes = True


class EventReviewSummary(BaseModel):
    """Summary of reviews for an event."""

    event_id: int
    average_rating: float | None
    total_reviews: int
    rating_distribution: dict[int, int]  # {1: count, 2: count, ...}
