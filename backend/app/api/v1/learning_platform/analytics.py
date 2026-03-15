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

router = APIRouter()

from .common import *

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
