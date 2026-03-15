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


