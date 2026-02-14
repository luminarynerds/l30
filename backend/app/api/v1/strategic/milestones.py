"""Strategic planning - Milestones endpoints."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status, UploadFile, File
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.pagination import build_paginated_response, calculate_offset
from app.core.shortcuts import get_or_404
from app.models.strategic import (GoalStatus, PlanStatus, StrategicAttachment,
                                 StrategicComment, StrategicGoal,
                                 StrategicGoalTemplate, StrategicMilestone,
                                 StrategicNotification, StrategicPlan)
from app.models.user import User
from app.schemas.strategic import (
    MilestoneCreate, MilestoneResponse, MilestoneUpdate, PaginatedMilestoneResponse
)
from app.services.strategic_service import (
    create_plan as create_plan_svc,
    update_plan as update_plan_svc,
    create_goal as create_goal_svc,
    update_goal as update_goal_svc,
    create_milestone as create_milestone_svc,
    update_goal_progress,
    update_goal_status,
)
from app.core.datetime_utils import utc_now
from ..auth import get_current_user, get_current_user_optional
from .common import require_staff, require_admin

router = APIRouter()

async def list_milestones(
    plan_id: int,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    include_private: bool = False,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """List milestones for a plan with pagination."""
    query = select(StrategicMilestone).where(StrategicMilestone.plan_id == plan_id)
    count_query = select(func.count(StrategicMilestone.id)).where(StrategicMilestone.plan_id == plan_id)

    # Only staff/admin can see private milestones
    if (
        not include_private
        or not current_user
        or current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]
    ):
        query = query.where(StrategicMilestone.is_public == True)
        count_query = count_query.where(StrategicMilestone.is_public == True)

    # Get total count
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Apply pagination
    offset = (page - 1) * per_page
    query = query.order_by(
        StrategicMilestone.display_order, StrategicMilestone.achieved_date.desc()
    ).offset(offset).limit(per_page)
    result = await db.execute(query)
    milestones = result.scalars().all()

    return PaginatedMilestoneResponse(
        items=[MilestoneResponse.model_validate(m) for m in milestones],
        total=total,
        page=page,
        per_page=per_page,
        total_pages=(total + per_page - 1) // per_page if total > 0 else 0,
    )


@router.post("/plans/{plan_id}/milestones", response_model=MilestoneResponse)
async def create_milestone(
    plan_id: int,
    milestone_data: MilestoneCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a milestone (staff/admin)."""
    require_staff(current_user)

    # Verify plan exists
    result = await db.execute(select(StrategicPlan).where(StrategicPlan.id == plan_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found")

    milestone = StrategicMilestone(
        plan_id=plan_id, created_by_id=current_user.id, **milestone_data.model_dump()
    )
    db.add(milestone)
    await db.commit()
    await db.refresh(milestone)
    return milestone


@router.put("/milestones/{milestone_id}", response_model=MilestoneResponse)
async def update_milestone(
    milestone_id: int,
    milestone_data: MilestoneUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a milestone (staff/admin)."""
    require_staff(current_user)

    milestone = await get_or_404(db, StrategicMilestone, milestone_id, "Milestone not found")

    update_data = milestone_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(milestone, field, value)

    milestone.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(milestone)
    return milestone


@router.get("/milestones/{milestone_id}")
@router.delete("/milestones/{milestone_id}")
async def delete_milestone(
    milestone_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a milestone (admin only)."""
    require_admin(current_user)

    milestone = await get_or_404(db, StrategicMilestone, milestone_id, "Milestone not found")

    await db.delete(milestone)
    await db.commit()
    return {"message": "Milestone deleted"}
