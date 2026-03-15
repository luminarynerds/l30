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


