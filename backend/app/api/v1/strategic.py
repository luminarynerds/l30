"""Strategic Planning API endpoints."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...models.strategic import (GoalStatus, PlanStatus, StrategicGoal,
                                 StrategicMilestone, StrategicPlan)
from ...models.user import User
from ...services.strategic_service import (
    create_plan as create_plan_svc,
    update_plan as update_plan_svc,
    create_goal as create_goal_svc,
    update_goal as update_goal_svc,
    create_milestone as create_milestone_svc,
    update_goal_progress,
    update_goal_status,
)
from .auth import get_current_user, get_current_user_optional

router = APIRouter(prefix="/strategic", tags=["strategic-planning"])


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


class PlanBase(BaseModel):
    title: str
    description: Optional[str] = None
    period_start: datetime
    period_end: datetime
    mission: Optional[str] = None
    vision: Optional[str] = None
    values: List[str] = []
    status: str = "draft"


class PlanCreate(PlanBase):
    pass


class PlanUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    period_start: Optional[datetime] = None
    period_end: Optional[datetime] = None
    mission: Optional[str] = None
    vision: Optional[str] = None
    values: Optional[List[str]] = None
    status: Optional[str] = None
    next_review: Optional[datetime] = None


class PlanResponse(PlanBase):
    id: int
    last_reviewed: Optional[datetime] = None
    next_review: Optional[datetime] = None
    created_at: datetime
    goals: List[GoalResponse] = []

    class Config:
        from_attributes = True


class PlanSummary(BaseModel):
    id: int
    title: str
    status: str
    period_start: datetime
    period_end: datetime
    goal_count: int
    overall_progress: int

    class Config:
        from_attributes = True


class ProgressUpdateRequest(BaseModel):
    progress: int = Field(..., ge=0, le=100)
    note: Optional[str] = None
    status: Optional[str] = None


# ============ Helper Functions ============


def require_staff(current_user: User):
    """Ensure user is staff or admin."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")
    return current_user


def require_admin(current_user: User):
    """Ensure user is an admin."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


# ============ Public Endpoints ============


@router.get("/plans/active", response_model=Optional[PlanResponse])
async def get_active_plan(db: AsyncSession = Depends(get_db)):
    """Get the current active strategic plan (public)."""
    result = await db.execute(
        select(StrategicPlan)
        .where(StrategicPlan.status == PlanStatus.ACTIVE)
        .options(selectinload(StrategicPlan.goals))
        .order_by(StrategicPlan.period_start.desc())
        .limit(1)
    )
    plan = result.scalar_one_or_none()
    return plan


@router.get("/plans", response_model=List[PlanSummary])
async def list_plans(
    status: Optional[str] = None,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """List all strategic plans. Public sees only active, staff sees all."""
    query = select(StrategicPlan).options(selectinload(StrategicPlan.goals))

    # Non-authenticated or regular users only see active plans
    if not current_user or current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        query = query.where(StrategicPlan.status == PlanStatus.ACTIVE)
    elif status:
        query = query.where(StrategicPlan.status == status)

    query = query.order_by(StrategicPlan.period_start.desc())
    result = await db.execute(query)
    plans = result.scalars().all()

    return [
        PlanSummary(
            id=p.id,
            title=p.title,
            status=p.status.value if hasattr(p.status, "value") else p.status,
            period_start=p.period_start,
            period_end=p.period_end,
            goal_count=len(p.goals),
            overall_progress=(
                sum(g.progress for g in p.goals) // len(p.goals) if p.goals else 0
            ),
        )
        for p in plans
    ]


@router.get("/plans/{plan_id}", response_model=PlanResponse)
async def get_plan(plan_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific strategic plan with its goals."""
    result = await db.execute(
        select(StrategicPlan)
        .where(StrategicPlan.id == plan_id)
        .options(selectinload(StrategicPlan.goals))
    )
    plan = result.scalar_one_or_none()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    return plan


# ============ Admin Endpoints - Plans ============


@router.post("/plans", response_model=PlanResponse)
async def create_plan_endpoint(
    plan_data: PlanCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new strategic plan (admin only)."""
    require_admin(current_user)

    # Delegate to service layer
    plan_data_dict = plan_data.model_dump()
    plan = await create_plan_svc(plan_data_dict, db)

    # Reload with goals relationship
    result = await db.execute(
        select(StrategicPlan)
        .where(StrategicPlan.id == plan.id)
        .options(selectinload(StrategicPlan.goals))
    )
    return result.scalar_one()


@router.put("/plans/{plan_id}", response_model=PlanResponse)
async def update_plan_endpoint(
    plan_id: int,
    plan_data: PlanUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a strategic plan (admin only)."""
    require_admin(current_user)

    # Delegate to service layer
    plan = await update_plan_svc(plan_id, plan_data.model_dump(exclude_unset=True), db)

    # Reload with goals relationship
    result = await db.execute(
        select(StrategicPlan)
        .where(StrategicPlan.id == plan.id)
        .options(selectinload(StrategicPlan.goals))
    )
    return result.scalar_one()


@router.post("/plans/{plan_id}/activate")
async def activate_plan(
    plan_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Activate a plan (deactivates any currently active plan)."""
    require_admin(current_user)

    # Deactivate current active plan
    result = await db.execute(
        select(StrategicPlan).where(StrategicPlan.status == PlanStatus.ACTIVE)
    )
    for active_plan in result.scalars().all():
        active_plan.status = PlanStatus.ARCHIVED

    # Activate new plan
    result = await db.execute(select(StrategicPlan).where(StrategicPlan.id == plan_id))
    plan = result.scalar_one_or_none()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    plan.status = PlanStatus.ACTIVE
    plan.updated_at = datetime.now(timezone.utc)
    await db.commit()

    return {"message": f"Plan '{plan.title}' is now active"}


@router.delete("/plans/{plan_id}")
async def delete_plan(
    plan_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a strategic plan (admin only, cannot delete active plans)."""
    require_admin(current_user)

    result = await db.execute(select(StrategicPlan).where(StrategicPlan.id == plan_id))
    plan = result.scalar_one_or_none()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    if plan.status == PlanStatus.ACTIVE:
        raise HTTPException(
            status_code=400, detail="Cannot delete active plan. Archive it first."
        )

    await db.delete(plan)
    await db.commit()
    return {"message": "Plan deleted"}


# ============ Admin Endpoints - Goals ============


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
        raise HTTPException(status_code=404, detail="Plan not found")

    goal = StrategicGoal(plan_id=plan_id, **goal_data.model_dump())
    db.add(goal)
    await db.commit()
    await db.refresh(goal)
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

    result = await db.execute(select(StrategicGoal).where(StrategicGoal.id == goal_id))
    goal = result.scalar_one_or_none()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")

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
async def update_goal_progress(
    goal_id: int,
    progress_data: ProgressUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Record a progress update for a goal (staff/admin)."""
    require_staff(current_user)

    result = await db.execute(select(StrategicGoal).where(StrategicGoal.id == goal_id))
    goal = result.scalar_one_or_none()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")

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


@router.delete("/goals/{goal_id}")
async def delete_goal(
    goal_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a strategic goal (admin only)."""
    require_admin(current_user)

    result = await db.execute(select(StrategicGoal).where(StrategicGoal.id == goal_id))
    goal = result.scalar_one_or_none()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")

    await db.delete(goal)
    await db.commit()
    return {"message": "Goal deleted"}


# ============ Dashboard Endpoint ============


@router.get("/dashboard")
async def get_strategic_dashboard(
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """Get strategic planning dashboard summary."""
    # Get active plan
    result = await db.execute(
        select(StrategicPlan)
        .where(StrategicPlan.status == PlanStatus.ACTIVE)
        .options(selectinload(StrategicPlan.goals))
        .limit(1)
    )
    plan = result.scalar_one_or_none()

    if not plan:
        return {"has_active_plan": False, "message": "No active strategic plan"}

    goals = plan.goals
    total_goals = len(goals)

    # Calculate stats
    completed = sum(
        1 for g in goals if g.status == GoalStatus.COMPLETED or g.status == "completed"
    )
    on_track = sum(
        1 for g in goals if g.status == GoalStatus.ON_TRACK or g.status == "on_track"
    )
    at_risk = sum(
        1 for g in goals if g.status == GoalStatus.AT_RISK or g.status == "at_risk"
    )
    delayed = sum(
        1 for g in goals if g.status == GoalStatus.DELAYED or g.status == "delayed"
    )

    overall_progress = (
        sum(g.progress for g in goals) // total_goals if total_goals > 0 else 0
    )

    # Goals by category
    categories = {}
    for g in goals:
        cat = g.category or "Uncategorized"
        if cat not in categories:
            categories[cat] = {"count": 0, "progress": 0}
        categories[cat]["count"] += 1
        categories[cat]["progress"] += g.progress

    for cat in categories:
        categories[cat]["progress"] = (
            categories[cat]["progress"] // categories[cat]["count"]
        )

    return {
        "has_active_plan": True,
        "plan": {
            "id": plan.id,
            "title": plan.title,
            "period": f"{plan.period_start.year}-{plan.period_end.year}",
            "mission": plan.mission,
            "vision": plan.vision,
            "values": plan.values or [],
        },
        "progress": {
            "overall": overall_progress,
            "total_goals": total_goals,
            "completed": completed,
            "on_track": on_track,
            "at_risk": at_risk,
            "delayed": delayed,
            "not_started": total_goals - completed - on_track - at_risk - delayed,
        },
        "by_category": categories,
        "next_review": plan.next_review.isoformat() if plan.next_review else None,
    }


# ============ Milestone Schemas ============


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


# ============ Public Our Story Schema ============


class TimelineEvent(BaseModel):
    year: int
    title: str
    description: Optional[str] = None
    image_url: Optional[str] = None


class PublicGoalProgress(BaseModel):
    id: int
    title: str
    description: Optional[str] = None  # Uses public_description if available
    category: Optional[str] = None
    progress: int
    status: str


class PublicMilestone(BaseModel):
    id: int
    title: str
    celebration_text: Optional[str] = None
    impact_story: Optional[str] = None
    photo_url: Optional[str] = None
    achieved_date: Optional[datetime] = None
    milestone_type: str


class OurStoryResponse(BaseModel):
    has_plan: bool
    library_name: str = "Little Schitt Creek Library"
    mission: Optional[str] = None
    vision: Optional[str] = None
    values: List[str] = []
    story_intro: Optional[str] = None
    hero_image_url: Optional[str] = None
    history_timeline: List[TimelineEvent] = []
    goals: List[PublicGoalProgress] = []
    milestones: List[PublicMilestone] = []
    plan_period: Optional[str] = None


# ============ Milestone Endpoints ============


@router.get("/plans/{plan_id}/milestones", response_model=List[MilestoneResponse])
async def list_milestones(
    plan_id: int,
    include_private: bool = False,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """List milestones for a plan."""
    query = select(StrategicMilestone).where(StrategicMilestone.plan_id == plan_id)

    # Only staff/admin can see private milestones
    if (
        not include_private
        or not current_user
        or current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]
    ):
        query = query.where(StrategicMilestone.is_public == True)

    query = query.order_by(
        StrategicMilestone.display_order, StrategicMilestone.achieved_date.desc()
    )
    result = await db.execute(query)
    return result.scalars().all()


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
        raise HTTPException(status_code=404, detail="Plan not found")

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

    result = await db.execute(
        select(StrategicMilestone).where(StrategicMilestone.id == milestone_id)
    )
    milestone = result.scalar_one_or_none()
    if not milestone:
        raise HTTPException(status_code=404, detail="Milestone not found")

    update_data = milestone_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(milestone, field, value)

    milestone.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(milestone)
    return milestone


@router.delete("/milestones/{milestone_id}")
async def delete_milestone(
    milestone_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a milestone (admin only)."""
    require_admin(current_user)

    result = await db.execute(
        select(StrategicMilestone).where(StrategicMilestone.id == milestone_id)
    )
    milestone = result.scalar_one_or_none()
    if not milestone:
        raise HTTPException(status_code=404, detail="Milestone not found")

    await db.delete(milestone)
    await db.commit()
    return {"message": "Milestone deleted"}


# ============ Public "Our Story" Endpoint ============


@router.get("/our-story", response_model=OurStoryResponse)
async def get_our_story(db: AsyncSession = Depends(get_db)):
    """Get public-facing strategic plan content for 'Our Story' page."""
    # Get active plan with goals and milestones
    result = await db.execute(
        select(StrategicPlan)
        .where(StrategicPlan.status == "active")
        .options(
            selectinload(StrategicPlan.goals), selectinload(StrategicPlan.milestones)
        )
        .limit(1)
    )
    plan = result.scalar_one_or_none()

    if not plan:
        return OurStoryResponse(has_plan=False)

    # Filter public goals
    public_goals = [
        PublicGoalProgress(
            id=g.id,
            title=g.title,
            description=g.public_description or g.description,
            category=g.category,
            progress=g.progress,
            status=g.status,
        )
        for g in plan.goals
        if g.is_public
    ]

    # Filter public milestones
    public_milestones = [
        PublicMilestone(
            id=m.id,
            title=m.title,
            celebration_text=m.celebration_text,
            impact_story=m.impact_story,
            photo_url=m.photo_url,
            achieved_date=m.achieved_date,
            milestone_type=m.milestone_type,
        )
        for m in plan.milestones
        if m.is_public
    ]

    # Parse history timeline
    history = []
    if plan.history_timeline:
        for event in plan.history_timeline:
            history.append(
                TimelineEvent(
                    year=event.get("year", 0),
                    title=event.get("title", ""),
                    description=event.get("description"),
                    image_url=event.get("image_url"),
                )
            )

    return OurStoryResponse(
        has_plan=True,
        mission=plan.mission,
        vision=plan.vision,
        values=plan.values or [],
        story_intro=plan.story_intro,
        hero_image_url=plan.hero_image_url,
        history_timeline=history,
        goals=public_goals,
        milestones=public_milestones,
        plan_period=f"{plan.period_start.year}-{plan.period_end.year}",
    )


# ============ Import/Export Endpoints ============


@router.get("/plans/{plan_id}/export")
async def export_plan(
    plan_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export a strategic plan as JSON (admin only)."""
    require_admin(current_user)

    result = await db.execute(
        select(StrategicPlan)
        .where(StrategicPlan.id == plan_id)
        .options(
            selectinload(StrategicPlan.goals), selectinload(StrategicPlan.milestones)
        )
    )
    plan = result.scalar_one_or_none()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    return {
        "title": plan.title,
        "description": plan.description,
        "period_start": plan.period_start.isoformat() if plan.period_start else None,
        "period_end": plan.period_end.isoformat() if plan.period_end else None,
        "mission": plan.mission,
        "vision": plan.vision,
        "values": plan.values,
        "story_intro": plan.story_intro,
        "hero_image_url": plan.hero_image_url,
        "history_timeline": plan.history_timeline,
        "goals": [
            {
                "title": g.title,
                "description": g.description,
                "public_description": g.public_description,
                "category": g.category,
                "department": g.department,
                "target_date": g.target_date.isoformat() if g.target_date else None,
                "progress": g.progress,
                "status": g.status,
                "metrics": g.metrics,
                "priority": g.priority,
                "is_public": g.is_public,
                "staff_can_update": g.staff_can_update,
            }
            for g in plan.goals
        ],
        "milestones": [
            {
                "title": m.title,
                "description": m.description,
                "achieved_date": (
                    m.achieved_date.isoformat() if m.achieved_date else None
                ),
                "celebration_text": m.celebration_text,
                "impact_story": m.impact_story,
                "photo_url": m.photo_url,
                "is_public": m.is_public,
                "is_featured": m.is_featured,
                "display_order": m.display_order,
                "milestone_type": m.milestone_type,
            }
            for m in plan.milestones
        ],
    }


class ImportPlanData(BaseModel):
    title: str
    description: Optional[str] = None
    period_start: str
    period_end: str
    mission: Optional[str] = None
    vision: Optional[str] = None
    values: Optional[List[str]] = []
    story_intro: Optional[str] = None
    hero_image_url: Optional[str] = None
    history_timeline: Optional[List[dict]] = []
    goals: Optional[List[dict]] = []
    milestones: Optional[List[dict]] = []


@router.post("/import")
async def import_plan(
    plan_data: ImportPlanData,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Import a strategic plan from JSON (admin only)."""
    require_admin(current_user)

    # Parse dates
    from dateutil.parser import parse as parse_date

    plan = StrategicPlan(
        title=plan_data.title,
        description=plan_data.description,
        period_start=parse_date(plan_data.period_start),
        period_end=parse_date(plan_data.period_end),
        mission=plan_data.mission,
        vision=plan_data.vision,
        values=plan_data.values,
        story_intro=plan_data.story_intro,
        hero_image_url=plan_data.hero_image_url,
        history_timeline=plan_data.history_timeline,
        status="draft",
        created_by_id=current_user.id,
    )
    db.add(plan)
    await db.flush()  # Get the plan ID

    # Import goals
    for goal_data in plan_data.goals or []:
        goal = StrategicGoal(
            plan_id=plan.id,
            title=goal_data.get("title", "Untitled Goal"),
            description=goal_data.get("description"),
            public_description=goal_data.get("public_description"),
            category=goal_data.get("category"),
            department=goal_data.get("department"),
            target_date=(
                parse_date(goal_data["target_date"])
                if goal_data.get("target_date")
                else None
            ),
            progress=goal_data.get("progress", 0),
            status=goal_data.get("status", "not_started"),
            metrics=goal_data.get("metrics", []),
            priority=goal_data.get("priority", 3),
            is_public=goal_data.get("is_public", True),
            staff_can_update=goal_data.get("staff_can_update", False),
        )
        db.add(goal)

    # Import milestones
    for milestone_data in plan_data.milestones or []:
        milestone = StrategicMilestone(
            plan_id=plan.id,
            title=milestone_data.get("title", "Untitled Milestone"),
            description=milestone_data.get("description"),
            achieved_date=(
                parse_date(milestone_data["achieved_date"])
                if milestone_data.get("achieved_date")
                else None
            ),
            celebration_text=milestone_data.get("celebration_text"),
            impact_story=milestone_data.get("impact_story"),
            photo_url=milestone_data.get("photo_url"),
            is_public=milestone_data.get("is_public", True),
            is_featured=milestone_data.get("is_featured", False),
            display_order=milestone_data.get("display_order", 0),
            milestone_type=milestone_data.get("milestone_type", "achievement"),
            created_by_id=current_user.id,
        )
        db.add(milestone)

    await db.commit()
    await db.refresh(plan)

    return {
        "message": "Plan imported successfully",
        "plan_id": plan.id,
        "goals_imported": len(plan_data.goals or []),
        "milestones_imported": len(plan_data.milestones or []),
    }


# ============ Staff Department View ============


@router.get("/staff/my-goals")
async def get_staff_goals(
    current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    """Get goals relevant to the current staff member's department."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Staff access required")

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
