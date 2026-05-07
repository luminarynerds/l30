# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Learning Platform API - Comprehensive Endpoints

Provides 20+ endpoints for:
- Phase 1: Progress tracking (milestones, objectives)
- Phase 2: Engagement (streaks, sessions, checkpoints)
- Phase 3: Assessments & badges
- Phase 4: Recommendations & personalization
- Phase 5: Analytics & reporting
"""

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
from app.models.learning_platform_enhanced import (
    # Phase 1
    Milestone, UserMilestone, LearningObjective, LearningMilestoneType, ObjectiveStatus,
    # Phase 2
    LearningStreak, StudySession, ProgressCheckpoint, UserCheckpoint,
    # Phase 3
    Assessment, AssessmentQuestion, AssessmentAttempt, Badge, UserBadge,
    AssessmentType, BadgeType, BadgeRarity,
    # Phase 4
    CourseRecommendation, LearningPathRecommendation, UserInterest,
    RecommendationSource, InterestLevel,
    # Phase 5
    PlatformMetric, CourseAnalytics, UserLearningReport, EngagementEvent,
    MetricType, EventType
)
from app.services.learning_platform_service import LearningPlatformService

router = APIRouter(prefix="/learning-platform", tags=["Learning Platform"])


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


# ============================================================================
# PHASE 1: PROGRESS TRACKING ENDPOINTS
# ============================================================================

@router.get("/milestones", response_model=List[MilestoneResponse])
async def get_available_milestones(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    include_hidden: bool = False
):
    """Get all available milestones with user progress"""
    service = LearningPlatformService(db)
    return await service.get_user_milestones(current_user.id, include_hidden)


@router.get("/milestones/{milestone_id}", response_model=MilestoneDetailResponse)
async def get_milestone_detail(
    milestone_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get detailed milestone information"""
    result = await db.execute(
        select(Milestone).where(Milestone.id == milestone_id)
    )
    milestone = result.scalar_one_or_none()
    if not milestone:
        raise HTTPException(status_code=404, detail="Milestone not found")

    um_result = await db.execute(
        select(UserMilestone).where(
            and_(
                UserMilestone.user_id == current_user.id,
                UserMilestone.milestone_id == milestone_id
            )
        )
    )
    user_milestone = um_result.scalar_one_or_none()

    return {
        "milestone": milestone,
        "user_progress": user_milestone,
        "requirements": milestone.criteria
    }


@router.post("/objectives", response_model=ObjectiveResponse)
async def create_learning_objective(
    objective: ObjectiveCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new learning objective"""
    service = LearningPlatformService(db)
    return await service.create_objective(current_user.id, objective.model_dump())


@router.get("/objectives", response_model=List[ObjectiveResponse])
async def get_learning_objectives(
    status: Optional[str] = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get user's learning objectives with pagination"""
    query = select(LearningObjective).where(
        LearningObjective.user_id == current_user.id
    )

    if status:
        query = query.where(LearningObjective.status == status)

    query = query.order_by(LearningObjective.created_at.desc()).limit(limit).offset(offset)
    result = await db.execute(query)
    return result.scalars().all()


@router.patch("/objectives/{objective_id}", response_model=ObjectiveResponse)
async def update_learning_objective(
    objective_id: int,
    update: ObjectiveUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update a learning objective"""
    result = await db.execute(
        select(LearningObjective).where(
            and_(
                LearningObjective.id == objective_id,
                LearningObjective.user_id == current_user.id
            )
        )
    )
    objective = result.scalar_one_or_none()

    if not objective:
        raise HTTPException(status_code=404, detail="Objective not found")

    service = LearningPlatformService(db)
    return await service.update_objective(objective_id, update.model_dump(exclude_unset=True))


# ============================================================================
# PHASE 2: ENGAGEMENT FEATURES ENDPOINTS
# ============================================================================

@router.get("/streak", response_model=StreakResponse)
async def get_learning_streak(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get user's learning streak"""
    service = LearningPlatformService(db)
    return await service.get_or_create_streak(current_user.id)


@router.post("/streak/freeze")
async def use_streak_freeze(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Use a streak freeze to protect against losing streak"""
    service = LearningPlatformService(db)
    result = await service.use_streak_freeze(current_user.id)
    if not result:
        raise HTTPException(
            status_code=400,
            detail="No freezes available or already used recently"
        )
    return {"message": "Streak freeze activated", "freezes_remaining": result}


@router.post("/sessions/start", response_model=SessionStartResponse)
async def start_study_session(
    session_data: SessionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Start a new study session"""
    service = LearningPlatformService(db)
    session = await service.start_study_session(
        current_user.id,
        course_id=session_data.course_id,
        focus_mode=session_data.focus_mode_enabled
    )
    return {"session_id": session.id, "started_at": session.started_at}


@router.post("/sessions/{session_id}/end", response_model=SessionEndResponse)
async def end_study_session(
    session_id: int,
    session_end: SessionEnd,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """End a study session"""
    service = LearningPlatformService(db)
    session = await service.end_study_session(
        session_id,
        current_user.id,
        session_end.model_dump()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    return {
        "duration_minutes": session.duration_minutes,
        "xp_earned": session.xp_earned,
        "streak_updated": True
    }


@router.get("/sessions/history", response_model=List[StudySessionResponse])
async def get_study_sessions(
    days: int = Query(30, ge=1, le=365),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get recent study sessions with pagination"""
    start_date = datetime.now() - timedelta(days=days)

    result = await db.execute(
        select(StudySession).where(
            and_(
                StudySession.user_id == current_user.id,
                StudySession.started_at >= start_date
            )
        ).order_by(StudySession.started_at.desc()).limit(limit).offset(offset)
    )
    return result.scalars().all()


@router.post("/checkpoints/{checkpoint_id}/submit")
async def submit_checkpoint(
    checkpoint_id: int,
    submission: CheckpointSubmit,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Submit work for a checkpoint"""
    service = LearningPlatformService(db)
    result = await service.submit_checkpoint(
        current_user.id,
        checkpoint_id,
        submission.submission_data,
        submission.score
    )
    return result


# ============================================================================
# PHASE 3: ASSESSMENTS & RECOGNITION ENDPOINTS
# ============================================================================

@router.post("/assessments", dependencies=[Depends(require_role(UserRole.STAFF))])
async def create_assessment(
    assessment: AssessmentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new assessment (staff only)"""
    service = LearningPlatformService(db)
    return await service.create_assessment(assessment.model_dump())


@router.get("/assessments", response_model=List[AssessmentResponse])
async def get_available_assessments(
    course_id: Optional[int] = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get available assessments with pagination"""
    query = select(Assessment).where(Assessment.is_published == True)

    if course_id:
        query = query.where(Assessment.course_id == course_id)

    query = query.limit(limit).offset(offset)
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/assessments/{assessment_id}/start")
async def start_assessment_attempt(
    assessment_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Start an assessment attempt"""
    service = LearningPlatformService(db)
    attempt = await service.start_assessment_attempt(current_user.id, assessment_id)
    if not attempt:
        raise HTTPException(
            status_code=400,
            detail="Cannot start assessment (max attempts reached or not available)"
        )

    result = await db.execute(
        select(Assessment).where(Assessment.id == assessment_id)
    )
    assessment = result.scalar_one_or_none()

    q_result = await db.execute(
        select(AssessmentQuestion).where(
            AssessmentQuestion.assessment_id == assessment_id
        ).order_by(AssessmentQuestion.sort_order)
    )
    questions = q_result.scalars().all()

    questions_data = []
    for q in questions:
        q_data = {
            "id": q.id,
            "question_text": q.question_text,
            "question_type": q.question_type,
            "options": q.options if q.question_type == "multiple_choice" else None,
            "points": q.points,
            "hint": q.hint
        }
        questions_data.append(q_data)

    return {
        "attempt_id": attempt.id,
        "time_limit_minutes": assessment.time_limit_minutes,
        "questions": questions_data
    }


@router.post("/assessments/attempts/{attempt_id}/submit")
async def submit_assessment_attempt(
    attempt_id: int,
    submission: AssessmentAttemptSubmit,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Submit an assessment attempt"""
    service = LearningPlatformService(db)
    result = await service.submit_assessment_attempt(
        attempt_id,
        current_user.id,
        submission.answers
    )
    if not result:
        raise HTTPException(status_code=404, detail="Attempt not found")

    return result


@router.get("/badges", response_model=List[BadgeResponse])
async def get_available_badges(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all available badges with earned status"""
    service = LearningPlatformService(db)
    return await service.get_user_badges(current_user.id)


@router.get("/badges/earned", response_model=List[BadgeResponse])
async def get_earned_badges(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get badges earned by user with pagination"""
    result = await db.execute(
        select(Badge, UserBadge).join(
            UserBadge, Badge.id == UserBadge.badge_id
        ).where(
            UserBadge.user_id == current_user.id
        ).order_by(UserBadge.earned_at.desc()).limit(limit).offset(offset)
    )

    return [
        {
            **badge.__dict__,
            "earned_at": user_badge.earned_at
        }
        for badge, user_badge in result.all()
    ]


@router.post("/badges/{badge_id}/showcase")
async def toggle_badge_showcase(
    badge_id: int,
    showcase: bool = True,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Toggle badge showcase on user profile"""
    result = await db.execute(
        select(UserBadge).where(
            and_(
                UserBadge.user_id == current_user.id,
                UserBadge.badge_id == badge_id
            )
        )
    )
    user_badge = result.scalar_one_or_none()

    if not user_badge:
        raise HTTPException(status_code=404, detail="Badge not earned")

    user_badge.is_showcased = showcase
    await db.commit()

    return {"message": "Badge showcase updated"}


# ============================================================================
# PHASE 4: RECOMMENDATIONS & PERSONALIZATION ENDPOINTS
# ============================================================================

@router.get("/recommendations/courses", response_model=List[RecommendationResponse])
async def get_course_recommendations(
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get personalized course recommendations"""
    service = LearningPlatformService(db)
    return await service.get_course_recommendations(current_user.id, limit)


@router.get("/recommendations/paths")
async def get_path_recommendations(
    limit: int = Query(5, ge=1, le=20),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get learning path recommendations"""
    service = LearningPlatformService(db)
    return await service.get_path_recommendations(current_user.id, limit)


@router.post("/recommendations/{recommendation_id}/dismiss")
async def dismiss_recommendation(
    recommendation_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Dismiss a recommendation"""
    result = await db.execute(
        select(CourseRecommendation).where(
            and_(
                CourseRecommendation.id == recommendation_id,
                CourseRecommendation.user_id == current_user.id
            )
        )
    )
    recommendation = result.scalar_one_or_none()

    if not recommendation:
        raise HTTPException(status_code=404, detail="Recommendation not found")

    recommendation.is_dismissed = True
    recommendation.dismissed_at = datetime.now()
    await db.commit()

    return {"message": "Recommendation dismissed"}


@router.post("/interests", dependencies=[Depends(get_current_user)])
async def add_user_interest(
    interest: InterestCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Add a user interest"""
    service = LearningPlatformService(db)
    return await service.add_user_interest(
        current_user.id,
        interest.topic,
        interest.interest_level
    )


@router.get("/interests")
async def get_user_interests(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get user's interests with pagination"""
    result = await db.execute(
        select(UserInterest).where(
            UserInterest.user_id == current_user.id
        ).order_by(UserInterest.interest_level.desc()).limit(limit).offset(offset)
    )
    return result.scalars().all()


# ============================================================================
# PHASE 5: ANALYTICS & REPORTING ENDPOINTS
# ============================================================================

@router.get("/analytics/summary", dependencies=[Depends(require_role(UserRole.STAFF))])
async def get_platform_analytics(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: AsyncSession = Depends(get_db)
):
    """Get platform-wide analytics (staff only)"""
    service = LearningPlatformService(db)
    return await service.get_platform_analytics(start_date, end_date)


@router.get("/analytics/courses/{course_id}", dependencies=[Depends(require_role(UserRole.STAFF))])
async def get_course_analytics(
    course_id: int,
    days: int = Query(30, ge=1, le=365),
    db: AsyncSession = Depends(get_db)
):
    """Get analytics for a specific course (staff only)"""
    end_dt = date.today()
    start_dt = end_dt - timedelta(days=days)

    result = await db.execute(
        select(CourseAnalytics).where(
            and_(
                CourseAnalytics.course_id == course_id,
                CourseAnalytics.analytics_date >= start_dt,
                CourseAnalytics.analytics_date <= end_dt
            )
        ).order_by(CourseAnalytics.analytics_date)
    )
    return result.scalars().all()


@router.get("/reports/my-learning", response_model=List[UserReportResponse])
async def get_my_learning_reports(
    report_type: str = Query("weekly", pattern="^(daily|weekly|monthly)$"),
    limit: int = Query(10, ge=1, le=52),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get user's learning reports"""
    result = await db.execute(
        select(UserLearningReport).where(
            and_(
                UserLearningReport.user_id == current_user.id,
                UserLearningReport.report_type == report_type
            )
        ).order_by(UserLearningReport.report_date.desc()).limit(limit)
    )
    return result.scalars().all()


@router.get("/reports/latest", response_model=UserReportResponse)
async def get_latest_report(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get user's latest learning report"""
    result = await db.execute(
        select(UserLearningReport).where(
            UserLearningReport.user_id == current_user.id
        ).order_by(UserLearningReport.report_date.desc()).limit(1)
    )
    report = result.scalar_one_or_none()

    if not report:
        raise HTTPException(status_code=404, detail="No reports available")

    return report


@router.post("/events/track")
async def track_engagement_event(
    event_type: str,
    event_data: Optional[dict] = None,
    course_id: Optional[int] = None,
    lesson_id: Optional[int] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Track an engagement event"""
    service = LearningPlatformService(db)
    await service.track_event(
        current_user.id,
        event_type,
        event_data or {},
        course_id,
        lesson_id
    )
    return {"message": "Event tracked"}


@router.get("/dashboard")
async def get_learning_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get comprehensive learning dashboard data"""
    service = LearningPlatformService(db)

    streak = await service.get_or_create_streak(current_user.id)

    obj_result = await db.execute(
        select(LearningObjective).where(
            and_(
                LearningObjective.user_id == current_user.id,
                LearningObjective.status == ObjectiveStatus.IN_PROGRESS
            )
        ).limit(5)
    )
    objectives = obj_result.scalars().all()

    badge_result = await db.execute(
        select(Badge, UserBadge).join(
            UserBadge, Badge.id == UserBadge.badge_id
        ).where(
            UserBadge.user_id == current_user.id
        ).order_by(UserBadge.earned_at.desc()).limit(3)
    )
    recent_badges = badge_result.all()

    recommendations = await service.get_course_recommendations(current_user.id, 5)

    session_result = await db.execute(
        select(StudySession).where(
            StudySession.user_id == current_user.id
        ).order_by(StudySession.started_at.desc()).limit(7)
    )
    recent_sessions = session_result.scalars().all()

    xp_result = await db.execute(
        select(func.sum(StudySession.xp_earned)).where(
            StudySession.user_id == current_user.id
        )
    )
    total_xp = xp_result.scalar() or 0

    return {
        "streak": streak,
        "total_xp": total_xp,
        "active_objectives": objectives,
        "recent_badges": [
            {**badge.__dict__, "earned_at": user_badge.earned_at}
            for badge, user_badge in recent_badges
        ],
        "recommendations": recommendations,
        "recent_activity": recent_sessions
    }
