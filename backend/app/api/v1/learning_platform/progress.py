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


