"""Strategic Goals & KPIs endpoints."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.strategic import (GoalStatus, StrategicGoal, StrategicMilestone,
                                 StrategicPlan)
from ....models.user import User
from ..auth import get_current_user
from ....services.strategic_service import (
    create_goal as create_goal_svc,
    update_goal_progress,
    update_goal_status,
)

router = APIRouter()


# ============ Pydantic Schemas ============


class MetricSchema(BaseModel):
    name: str
    current: float
    target: float
    unit: Optional[str] = None


class UpdateSchema(BaseModel):
    date: str
    progress: int
    note: Optional[str] = None


class GoalBase(BaseModel):
    title: str
    description: Optional[str] = None
    category: Optional[str] = None
    target_date: Optional[datetime] = None
    progress: int = Field(default=0, ge=0, le=100)
    status: str = "not_started"
    metrics: List[dict] = []
    owner: Optional[str] = None
    priority: int = Field(default=3, ge=1, le=5)


class GoalCreate(GoalBase):
    pass


class GoalUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    target_date: Optional[datetime] = None
    progress: Optional[int] = Field(None, ge=0, le=100)
    status: Optional[str] = None
    metrics: Optional[List[dict]] = None
    owner: Optional[str] = None
    priority: Optional[int] = Field(None, ge=1, le=5)


class GoalResponse(GoalBase):
    id: int
    plan_id: int
    completed_date: Optional[datetime] = None
    updates: List[dict] = []
    created_at: datetime

    class Config:
        from_attributes = True


class PaginatedGoalResponse(BaseModel):
    """Paginated list of goals."""
    items: List[GoalResponse]
    total: int
    page: int
    per_page: int
    total_pages: int


class ProgressUpdateRequest(BaseModel):
    progress: int = Field(..., ge=0, le=100)
    note: Optional[str] = None
    status: Optional[str] = None


class MilestoneBase(BaseModel):
    title: str
    description: Optional[str] = None
    achieved_date: Optional[datetime] = None
    celebration_text: Optional[str] = None
    impact_story: Optional[str] = None
    photo_url: Optional[str] = None
    is_public: bool = True
    is_featured: bool = False
    display_order: int = 0
    milestone_type: str = "achievement"
    goal_id: Optional[int] = None


class MilestoneCreate(MilestoneBase):
    pass


class MilestoneUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    achieved_date: Optional[datetime] = None
    celebration_text: Optional[str] = None
    impact_story: Optional[str] = None
    photo_url: Optional[str] = None
    is_public: Optional[bool] = None
    is_featured: Optional[bool] = None
    display_order: Optional[int] = None
    milestone_type: Optional[str] = None
    goal_id: Optional[int] = None


class MilestoneResponse(MilestoneBase):
    id: int
    plan_id: int
    created_at: datetime

    class Config:
        from_attributes = True


class PaginatedMilestoneResponse(BaseModel):
    """Paginated list of milestones."""
    items: List
    total: int
    page: int
    per_page: int
    total_pages: int


class ReorderGoalsRequest(BaseModel):
    goal_ids: List[int]


# ============ Helper Functions ============


def require_staff(current_user: User):
    """Ensure user is staff or admin."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Staff access required")
    return current_user


def require_admin(current_user: User):
    """Ensure user is an admin."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
    return current_user


# ============ Goal Endpoints ============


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
):
    """Get a specific goal."""
    goal = await get_or_404(db, StrategicGoal, goal_id, "Goal not found")
    return goal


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
):
    """Get goal progress history."""
    goal = await get_or_404(db, StrategicGoal, goal_id, "Goal not found")
    return {
        "goal_id": goal.id,
        "current_progress": goal.progress,
        "status": goal.status,
        "updates": goal.updates or [],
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
            goal.updated_at = datetime.utcnow()

    await db.commit()
    return {"message": "Goals reordered successfully"}


# ============ Milestone Endpoints ============


@router.get("/plans/{plan_id}/milestones", response_model=PaginatedMilestoneResponse)
async def list_milestones(
    plan_id: int,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    include_private: bool = False,
    current_user: Optional[User] = Depends(get_current_user) if False else None,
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
async def get_milestone(
    milestone_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get a specific milestone."""
    milestone = await get_or_404(db, StrategicMilestone, milestone_id, "Milestone not found")
    return milestone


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
