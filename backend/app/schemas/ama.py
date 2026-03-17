"""Pydantic schemas for Author AMA endpoints."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


# --- AMA Session Schemas ---

class AmaSessionCreate(BaseModel):
    """Staff creates an AMA linked to an event."""
    event_id: int
    indie_author_id: Optional[int] = None
    guest_author_name: Optional[str] = Field(None, max_length=255)
    guest_author_bio: Optional[str] = None
    guest_author_photo_url: Optional[str] = Field(None, max_length=500)
    grace_period_hours: int = Field(48, ge=1, le=168)


class AmaSessionUpdate(BaseModel):
    """Staff updates AMA details."""
    guest_author_name: Optional[str] = Field(None, max_length=255)
    guest_author_bio: Optional[str] = None
    guest_author_photo_url: Optional[str] = Field(None, max_length=500)
    grace_period_hours: Optional[int] = Field(None, ge=1, le=168)


class AmaStatusUpdate(BaseModel):
    """Staff transitions AMA status."""
    status: str = Field(..., pattern="^(live|grace_period|archived)$")


class AuthorSummary(BaseModel):
    """Author info for display."""
    id: Optional[int] = None
    name: str
    bio: Optional[str] = None
    photo_url: Optional[str] = None
    is_guest: bool = False


class AmaQuestionResponse(BaseModel):
    """A single Q&A entry."""
    id: int
    question_text: str
    asked_by_name: Optional[str] = None
    moderation_status: str
    answer_text: Optional[str] = None
    answered_at: Optional[datetime] = None
    upvote_count: int = 0
    is_featured: bool = False
    display_order: Optional[int] = None
    user_has_upvoted: bool = False
    created_at: datetime

    class Config:
        from_attributes = True


class AmaSessionResponse(BaseModel):
    """Full AMA session detail."""
    id: int
    event_id: int
    event_title: str
    event_start_time: Optional[datetime] = None
    event_end_time: Optional[datetime] = None
    event_image_url: Optional[str] = None
    status: str
    author: AuthorSummary
    grace_period_hours: int
    grace_period_ends_at: Optional[datetime] = None
    total_questions: int = 0
    total_answered: int = 0
    created_at: datetime

    class Config:
        from_attributes = True


class AmaSessionListItem(BaseModel):
    """AMA in a list view (less detail)."""
    id: int
    event_id: int
    event_title: str
    event_start_time: Optional[datetime] = None
    event_end_time: Optional[datetime] = None
    event_image_url: Optional[str] = None
    status: str
    author: AuthorSummary
    total_questions: int = 0
    total_answered: int = 0
    created_at: datetime

    class Config:
        from_attributes = True


class AmaSessionListResponse(BaseModel):
    """Paginated list of AMAs."""
    items: list[AmaSessionListItem] = []
    total: int = 0


class AmaDetailResponse(BaseModel):
    """Full AMA with questions."""
    session: AmaSessionResponse
    questions: list[AmaQuestionResponse] = []


# --- Question Schemas ---

class QuestionSubmit(BaseModel):
    """Patron submits a question."""
    question_text: str = Field(..., min_length=10, max_length=2000)


class QuestionModerate(BaseModel):
    """Staff moderates a question."""
    action: str = Field(..., pattern="^(approved|rejected)$")
    reason: Optional[str] = Field(None, max_length=500)


class QuestionAnswer(BaseModel):
    """Author answers a question."""
    answer_text: str = Field(..., min_length=1, max_length=10000)


class QuestionReorder(BaseModel):
    """Staff reorders a question."""
    display_order: int = Field(..., ge=0)
