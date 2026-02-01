"""Schemas for Reading Log endpoints and Reading Programs."""

from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, Field

from ..models.reading import ReadingLogStatus, ReadingProgramType


class ReadingLogCreate(BaseModel):
    """Schema for submitting a new reading log."""

    minutes: int = Field(..., ge=5, le=120, description="Reading minutes (5-120)")
    book_title: Optional[str] = Field(None, max_length=500)
    book_author: Optional[str] = Field(None, max_length=255)
    notes: Optional[str] = Field(None, max_length=1000)
    reading_date: datetime


class ReadingLogResponse(BaseModel):
    """Schema for reading log response."""

    id: int
    user_id: int
    minutes: int
    book_title: Optional[str]
    book_author: Optional[str]
    notes: Optional[str]
    status: ReadingLogStatus
    reading_date: datetime
    created_at: datetime
    reviewed_at: Optional[datetime]
    rejection_reason: Optional[str]

    class Config:
        from_attributes = True


class ReadingLogReview(BaseModel):
    """Schema for staff reviewing a reading log."""

    approved: bool
    rejection_reason: Optional[str] = Field(None, max_length=500)


class ReadingBalanceResponse(BaseModel):
    """Schema for patron's reading balance."""

    minutes_owed: int
    minutes_logged: int
    minutes_pending: int
    balance: int  # minutes still owed after approved logs
    pending_logs: int  # count of pending logs


# ============================================================================
# Reading Programs & Challenges
# ============================================================================


class ReadingProgramCreate(BaseModel):
    """Schema for creating a reading program."""

    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    program_type: ReadingProgramType = ReadingProgramType.year_round
    age_group: Optional[str] = Field(None, max_length=50)
    target_age_min: Optional[int] = Field(None, ge=0, le=150)
    target_age_max: Optional[int] = Field(None, ge=0, le=150)
    start_date: date
    end_date: date
    reading_goal_type: Optional[str] = Field(
        None, max_length=20
    )  # "minutes", "books", "pages"
    reading_goal_value: Optional[int] = Field(None, ge=1)
    is_active: bool = True


class ReadingProgramResponse(BaseModel):
    """Schema for reading program response."""

    id: int
    name: str
    description: Optional[str]
    program_type: ReadingProgramType
    age_group: Optional[str]
    target_age_min: Optional[int]
    target_age_max: Optional[int]
    start_date: date
    end_date: date
    reading_goal_type: Optional[str]
    reading_goal_value: Optional[int]
    is_active: bool
    created_at: datetime
    created_by_id: Optional[int]

    # Stats (calculated)
    registration_count: Optional[int] = 0
    total_minutes_read: Optional[int] = 0
    total_books_read: Optional[int] = 0

    class Config:
        from_attributes = True


class ReadingRegistrationCreate(BaseModel):
    """Schema for registering in a reading program."""

    program_id: int
    goal_target: Optional[int] = Field(None, ge=1, description="Personal goal override")


class ReadingRegistrationResponse(BaseModel):
    """Schema for reading registration response."""

    id: int
    user_id: int
    program_id: int
    registered_at: datetime
    goal_target: Optional[int]

    # Progress (calculated)
    total_minutes: Optional[int] = 0
    total_books: Optional[int] = 0
    total_pages: Optional[int] = 0
    progress_percentage: Optional[float] = 0.0

    class Config:
        from_attributes = True


class ReadingLogEntryCreate(BaseModel):
    """Schema for creating a reading log entry."""

    registration_id: int
    books_read: int = Field(0, ge=0, le=100)
    minutes_read: int = Field(0, ge=0, le=120)  # Max 120 minutes per entry
    pages_read: int = Field(0, ge=0, le=10000)
    title: Optional[str] = Field(None, max_length=500)
    author: Optional[str] = Field(None, max_length=200)
    notes: Optional[str] = Field(None, max_length=2000)
    rating: Optional[int] = Field(None, ge=1, le=5)
    book_cover_url: Optional[str] = Field(None, max_length=500)


class ReadingLogEntryResponse(BaseModel):
    """Schema for reading log entry response."""

    id: int
    registration_id: int
    logged_at: datetime
    books_read: int
    minutes_read: int
    pages_read: int
    title: Optional[str]
    author: Optional[str]
    notes: Optional[str]
    rating: Optional[int]
    book_cover_url: Optional[str]

    class Config:
        from_attributes = True


class ReadingAchievementResponse(BaseModel):
    """Schema for reading achievement response."""

    id: int
    user_id: int
    program_id: int
    badge_id: str
    badge_name: str
    badge_description: Optional[str]
    unlocked_at: datetime

    class Config:
        from_attributes = True


class ProgramProgressResponse(BaseModel):
    """Schema for patron's progress in a program."""

    registration: ReadingRegistrationResponse
    program: ReadingProgramResponse
    log_entries: List[ReadingLogEntryResponse]
    achievements: List[ReadingAchievementResponse]

    # Summary stats
    total_minutes: int
    total_books: int
    total_pages: int
    days_participated: int
    completion_percentage: float


# ============================================================================
# Leaderboard Schemas
# ============================================================================


class LeaderboardEntry(BaseModel):
    """Schema for a single leaderboard entry."""

    rank: int
    user_id: int
    display_name: str  # Anonymized or display name
    total_books: int
    total_minutes: int
    total_pages: int
    achievement_count: int
    current_streak: int
    completion_percentage: float

    class Config:
        from_attributes = True


class LeaderboardResponse(BaseModel):
    """Schema for program leaderboard response."""

    program_id: int
    program_name: str
    leaderboard_type: str  # "books", "minutes", "pages", "achievements"
    entries: List[LeaderboardEntry]
    total_participants: int
    user_rank: Optional[int] = None  # Current user's rank if authenticated


class BadgeProgressResponse(BaseModel):
    """Schema for badge progress."""

    badge_id: str
    name: str
    description: str
    type: str
    threshold: int
    current: int
    progress_percentage: float
    earned: bool
    earned_at: Optional[datetime] = None


class NewAchievementResponse(BaseModel):
    """Schema for newly earned achievement notification."""

    achievement: ReadingAchievementResponse
    is_new: bool = True


class StreakInfoResponse(BaseModel):
    """Schema for streak information."""

    current_streak: int
    longest_streak: int
    last_log_date: Optional[date] = None
    streak_at_risk: bool = False  # True if user hasn't logged today


class LogEntryWithAchievementsResponse(BaseModel):
    """Schema for log entry creation response with achievements."""

    log_entry: ReadingLogEntryResponse
    new_achievements: List[ReadingAchievementResponse]
    achievements_earned: int
