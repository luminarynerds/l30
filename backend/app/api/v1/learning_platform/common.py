from datetime import date, datetime, timedelta
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import and_, func, desc, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.dependencies import get_current_user, get_db
from app.core.authorization import require_role
from app.models.user import User, UserRole
from app.models.learning import Course, Enrollment
from app.models.learning_platform_enhanced import *
from app.services.learning_platform_service import LearningPlatformService



# ============================================================================
# SCHEMAS
# ============================================================================

# Phase 1 Schemas
class MilestoneResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: Optional[str]
    milestone_type: str
    xp_reward: int
    progress_percentage: Optional[int] = 0
    is_completed: Optional[bool] = False
    icon_url: Optional[str]


class ObjectiveCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    target_completion_date: Optional[date] = None
    course_ids: List[int] = []
    skill_ids: List[int] = []


class ObjectiveUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    progress_percentage: Optional[int] = Field(None, ge=0, le=100)
    target_completion_date: Optional[date] = None


class ObjectiveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: Optional[str]
    status: str
    progress_percentage: int
    target_completion_date: Optional[date]
    created_at: datetime
    completed_at: Optional[datetime]


# Phase 2 Schemas
class StreakResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    current_streak: int
    longest_streak: int
    last_activity_date: Optional[date]
    freeze_count: int
    total_active_days: int


class SessionCreate(BaseModel):
    course_id: Optional[int] = None
    focus_mode_enabled: bool = False


class SessionEnd(BaseModel):
    lesson_ids: List[int] = []
    xp_earned: int = 0
    lessons_completed: int = 0
    quizzes_taken: int = 0


class CheckpointSubmit(BaseModel):
    submission_data: dict
    score: Optional[float] = None


# Phase 3 Schemas
class AssessmentCreate(BaseModel):
    course_id: Optional[int] = None
    title: str = Field(..., min_length=1)
    description: Optional[str] = None
    assessment_type: str
    time_limit_minutes: Optional[int] = None
    passing_score: float = 70.0
    max_attempts: int = 3


class QuestionCreate(BaseModel):
    question_text: str
    question_type: str
    options: Optional[List[dict]] = None
    correct_answer: Optional[dict] = None
    points: float = 1.0
    explanation: Optional[str] = None


class AssessmentAttemptStart(BaseModel):
    assessment_id: int


class AssessmentAttemptSubmit(BaseModel):
    answers: List[dict]  # [{question_id, answer}]


class BadgeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: Optional[str]
    badge_type: str
    rarity: str
    icon_url: Optional[str]
    earned_at: Optional[datetime] = None


# Phase 4 Schemas
class RecommendationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    course_id: int
    recommendation_source: str
    relevance_score: float
    reason: Optional[str]
    is_viewed: bool


class InterestCreate(BaseModel):
    topic: str
    interest_level: str = "medium"


# Phase 5 Schemas
class AnalyticsSummary(BaseModel):
    total_users: int
    total_enrollments: int
    total_completions: int
    average_completion_rate: float
    total_time_minutes: int


class UserReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    report_date: date
    report_type: str
    total_time_minutes: int
    lessons_completed: int
    courses_completed: int
    xp_earned: int
    badges_earned: int
    current_streak: int


# Response schemas for endpoints that were missing them
class MilestoneDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    milestone: MilestoneResponse
    user_progress: Optional[dict] = None
    requirements: Optional[dict] = None


class SessionStartResponse(BaseModel):
    session_id: int
    started_at: datetime


class SessionEndResponse(BaseModel):
    duration_minutes: int
    xp_earned: int
    streak_updated: bool = True


class StudySessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    session_date: date
    started_at: datetime
    ended_at: Optional[datetime] = None
    duration_minutes: int = 0
    course_id: Optional[int] = None
    lessons_completed: int = 0
    quizzes_taken: int = 0
    xp_earned: int = 0
    focus_mode_enabled: bool = False


class AssessmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: Optional[str] = None
    assessment_type: str
    course_id: Optional[int] = None
    time_limit_minutes: Optional[int] = None
    passing_score: float = 70.0
    max_attempts: int = 3
    is_published: bool = False
    xp_reward: int = 0


