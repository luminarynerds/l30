# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Strategic planning - Goal CRUD and progress tracking endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.user import User
from app.schemas.strategic import (
    GoalCreate,
    GoalResponse,
    GoalUpdate,
    PaginatedGoalResponse,
    ProgressUpdateRequest,
    ReorderGoalsRequest,
)
from app.services import strategic_service as svc
from ..auth import get_current_user, get_current_user_optional
from .common import require_staff, require_admin

router = APIRouter(prefix="/strategic", tags=["strategic-goals"])


@router.post("/plans/{plan_id}/goals", response_model=GoalResponse)
async def create_goal(
    plan_id: int,
    goal_data: GoalCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Add a goal to a strategic plan (staff/admin)."""
    await require_staff(current_user)
    return await svc.create_goal(goal_data.model_dump(), plan_id, db)


@router.get("/plans/{plan_id}/goals", response_model=PaginatedGoalResponse)
async def list_goals(
    plan_id: int,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    goal_status: Optional[str] = None,
    category: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    """List goals for a plan with pagination."""
    data = await svc.list_goals(
        db, plan_id, page=page, per_page=per_page,
        goal_status=goal_status, category=category,
    )
    goals = data["goals"]
    total = data["total"]

    return PaginatedGoalResponse(
        items=[GoalResponse.model_validate(g) for g in goals],
        total=total,
        page=page,
        per_page=per_page,
        total_pages=(total + per_page - 1) // per_page if total > 0 else 0,
    )


@router.get("/goals/{goal_id}", response_model=GoalResponse)
async def get_goal(
    goal_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific strategic goal."""
    goal = await svc.get_goal_by_id(db, goal_id)
    return GoalResponse(
        id=goal.id,
        plan_id=goal.plan_id,
        title=goal.title,
        description=goal.description,
        category=goal.category,
        target_date=goal.target_date,
        progress=goal.progress,
        status=goal.status,
        metrics=goal.metrics or [],
        owner=goal.owner,
        priority=goal.priority,
        completed_date=goal.completed_date,
        updates=goal.updates or [],
        created_at=goal.created_at,
    )


@router.put("/goals/{goal_id}", response_model=GoalResponse)
async def update_goal(
    goal_id: int,
    goal_data: GoalUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a strategic goal (staff/admin)."""
    await require_staff(current_user)
    return await svc.update_goal(goal_id, goal_data.model_dump(exclude_unset=True), db)


@router.post("/goals/{goal_id}/progress", response_model=GoalResponse)
async def update_goal_progress_endpoint(
    goal_id: int,
    progress_data: ProgressUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Record a progress update for a goal (staff/admin)."""
    await require_staff(current_user)
    return await svc.record_goal_progress(
        goal_id,
        progress_data.progress,
        progress_data.note,
        progress_data.status,
        current_user.email,
        db,
    )


@router.get("/goals/{goal_id}/progress")
async def get_goal_progress(
    goal_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get progress information for a goal."""
    return await svc.get_goal_progress(goal_id, db)


@router.delete("/goals/{goal_id}")
async def delete_goal(
    goal_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a strategic goal (admin only)."""
    require_admin(current_user)
    await svc.delete_goal(goal_id, db)
    return {"message": "Goal deleted"}


@router.put("/plans/{plan_id}/goals/reorder")
async def reorder_goals(
    plan_id: int,
    reorder_data: ReorderGoalsRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Reorder goals within a plan (admin only)."""
    require_admin(current_user)
    await svc.reorder_goals(plan_id, reorder_data.goal_ids, db)
    return {"message": "Goals reordered successfully"}


# ============ Staff Department View ============


@router.get("/staff/my-goals")
async def get_staff_goals(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get goals relevant to the current staff member's department."""
    await require_staff(current_user)
    return await svc.get_staff_goals(db)
