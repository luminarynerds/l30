"""Strategic planning - Goal CRUD and progress tracking endpoints."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.shortcuts import get_or_404
from app.core.datetime_utils import utc_now
from app.models.strategic import GoalStatus, StrategicGoal, StrategicMilestone, StrategicPlan
from app.models.user import User
from app.schemas.strategic import (
    GoalCreate, GoalResponse, GoalUpdate, PaginatedGoalResponse,
    ProgressUpdateRequest, ReorderGoalsRequest,
)
from ..auth import get_current_user, get_current_user_optional
from .common import require_staff, require_admin

router = APIRouter(tags=["strategic-goals"])


@router.post("/plans/{plan_id}/goals", response_model=GoalResponse)
async def create_goal(
    plan_id: int,
    goal_data: GoalCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Add a goal to a strategic plan (staff/admin)."""
    require_staff(current_user)

    result = await db.execute(select(StrategicPlan).where(StrategicPlan.id == plan_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found")

    goal = StrategicGoal(plan_id=plan_id, **goal_data.model_dump())
    db.add(goal)
    await db.commit()
    await db.refresh(goal)
    return goal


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
    # Verify plan exists
    plan_result = await db.execute(select(StrategicPlan).where(StrategicPlan.id == plan_id))
    if not plan_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found")

    query = select(StrategicGoal).where(StrategicGoal.plan_id == plan_id)
    count_query = select(func.count(StrategicGoal.id)).where(StrategicGoal.plan_id == plan_id)

    # Apply filters
    if goal_status:
        query = query.where(StrategicGoal.status == goal_status)
        count_query = count_query.where(StrategicGoal.status == goal_status)
    if category:
        query = query.where(StrategicGoal.category == category)
        count_query = count_query.where(StrategicGoal.category == category)

    # Get total count
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Apply pagination
    offset = (page - 1) * per_page
    query = query.order_by(StrategicGoal.display_order, StrategicGoal.created_at).offset(offset).limit(per_page)
    result = await db.execute(query)
    goals = result.scalars().all()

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
    goal = await get_or_404(db, StrategicGoal, goal_id, "Goal not found")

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
        created_at=goal.created_at
    )


@router.put("/goals/{goal_id}", response_model=GoalResponse)
async def update_goal(
    goal_id: int,
    goal_data: GoalUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a strategic goal (staff/admin)."""
    require_staff(current_user)

    goal = await get_or_404(db, StrategicGoal, goal_id, "Goal not found")

    update_data = goal_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(goal, field, value)

    goal.updated_at = datetime.now(timezone.utc)

    # Auto-set completed date if status changed to completed
    if goal_data.status == "completed" and not goal.completed_date:
        goal.completed_date = datetime.now(timezone.utc)
        goal.progress = 100

    await db.commit()
    await db.refresh(goal)
    return goal


@router.post("/goals/{goal_id}/progress", response_model=GoalResponse)
async def update_goal_progress_endpoint(
    goal_id: int,
    progress_data: ProgressUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Record a progress update for a goal (staff/admin)."""
    require_staff(current_user)

    goal = await get_or_404(db, StrategicGoal, goal_id, "Goal not found")

    # Update progress
    goal.progress = progress_data.progress

    # Update status if provided
    if progress_data.status:
        goal.status = progress_data.status

    # Auto-complete if 100%
    if progress_data.progress >= 100:
        goal.status = GoalStatus.COMPLETED
        goal.completed_date = datetime.now(timezone.utc)

    # Add to update history
    updates = goal.updates or []
    updates.append(
        {
            "date": datetime.now(timezone.utc).isoformat(),
            "progress": progress_data.progress,
            "note": progress_data.note,
            "updated_by": current_user.email,
        }
    )
    goal.updates = updates
    goal.updated_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(goal)
    return goal


@router.get("/goals/{goal_id}/progress")
async def get_goal_progress(
    goal_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get progress information for a goal."""
    goal = await get_or_404(db, StrategicGoal, goal_id, "Goal not found")

    # Get all milestones for this goal
    milestones_result = await db.execute(
        select(StrategicMilestone)
        .where(StrategicMilestone.goal_id == goal_id)
        .order_by(StrategicMilestone.target_date)
    )
    milestones = milestones_result.scalars().all()

    # Calculate milestone progress
    completed_milestones = sum(1 for m in milestones if m.completed)
    total_milestones = len(milestones)
    milestone_progress = (completed_milestones / total_milestones * 100) if total_milestones > 0 else 0

    return {
        "goal_id": goal.id,
        "title": goal.title,
        "overall_progress": goal.progress,
        "status": goal.status,
        "target_date": goal.target_date,
        "completed_date": goal.completed_date,
        "milestones": {
            "total": total_milestones,
            "completed": completed_milestones,
            "progress_percent": int(milestone_progress)
        },
        "metrics": goal.metrics or [],
        "updates": goal.updates or []
    }


@router.delete("/goals/{goal_id}")
async def delete_goal(
    goal_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a strategic goal (admin only)."""
    require_admin(current_user)

    goal = await get_or_404(db, StrategicGoal, goal_id, "Goal not found")

    await db.delete(goal)
    await db.commit()
    return {"message": "Goal deleted"}


@router.get("/plans/{plan_id}/goals/reorder")
@router.put("/plans/{plan_id}/goals/reorder")
async def reorder_goals(
    plan_id: int,
    reorder_data: ReorderGoalsRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Reorder goals within a plan (admin only)."""
    require_admin(current_user)

    # Verify plan exists
    plan = await get_or_404(db, StrategicPlan, plan_id, "Plan not found")

    # Update display_order for each goal
    for index, goal_id in enumerate(reorder_data.goal_ids):
        result = await db.execute(
            select(StrategicGoal).where(
                StrategicGoal.id == goal_id, StrategicGoal.plan_id == plan_id
            )
        )
        goal = result.scalar_one_or_none()
        if goal:
            goal.display_order = index
            goal.updated_at = utc_now()

    await db.commit()
    return {"message": "Goals reordered successfully"}


# ============ Staff Department View ============


@router.get("/staff/my-goals")
async def get_staff_goals(
    current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    """Get goals relevant to the current staff member's department."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Staff access required")

    # Get active plan
    result = await db.execute(
        select(StrategicPlan)
        .where(StrategicPlan.status == "active")
        .options(selectinload(StrategicPlan.goals))
        .limit(1)
    )
    plan = result.scalar_one_or_none()

    if not plan:
        return {"has_plan": False, "goals": []}

    # For now, return all goals that staff can update
    # In future, could filter by department matching user's department
    staff_goals = [
        {
            "id": g.id,
            "title": g.title,
            "description": g.description,
            "category": g.category,
            "department": g.department,
            "progress": g.progress,
            "status": g.status,
            "can_update": g.staff_can_update,
            "target_date": g.target_date.isoformat() if g.target_date else None,
            "metrics": g.metrics,
        }
        for g in plan.goals
        if g.staff_can_update or g.department
    ]

    return {
        "has_plan": True,
        "plan_title": plan.title,
        "mission": plan.mission,
        "goals": staff_goals,
    }
