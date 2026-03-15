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


