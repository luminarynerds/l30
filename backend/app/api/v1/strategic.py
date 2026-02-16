"""Strategic Planning API endpoints."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, status
from pydantic import BaseModel, Field
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...core.shortcuts import get_or_404
from ...models.strategic import (GoalStatus, PlanStatus, StrategicAttachment,
                                 StrategicComment, StrategicGoal,
                                 StrategicGoalTemplate, StrategicMilestone,
                                 StrategicNotification, StrategicPlan)
from ...models.user import User
import uuid
import os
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
from app.core.datetime_utils import utc_now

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


# ============ Pagination Schemas ============


class PaginatedPlanSummary(BaseModel):
    """Paginated list of plan summaries."""
    items: List[PlanSummary]
    total: int
    page: int
    per_page: int
    total_pages: int


class PaginatedGoalResponse(BaseModel):
    """Paginated list of goals."""
    items: List[GoalResponse]
    total: int
    page: int
    per_page: int
    total_pages: int


class PaginatedMilestoneResponse(BaseModel):
    """Paginated list of milestones."""
    items: List
    total: int
    page: int
    per_page: int
    total_pages: int


# ============ Comment Schemas ============


class CommentBase(BaseModel):
    content: str
    parent_id: Optional[int] = None


class CommentCreate(CommentBase):
    pass


class CommentUpdate(BaseModel):
    content: str


class CommentUserInfo(BaseModel):
    id: int
    email: str
    name: Optional[str] = None

    class Config:
        from_attributes = True


class CommentResponse(BaseModel):
    id: int
    goal_id: int
    user_id: int
    content: str
    parent_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    user: Optional[CommentUserInfo] = None
    replies: List["CommentResponse"] = []

    class Config:
        from_attributes = True


class PaginatedCommentsResponse(BaseModel):
    """Paginated response for comments with pagination metadata."""
    comments: List[CommentResponse]
    total: int
    page: int
    page_size: int
    has_more: bool

    class Config:
        from_attributes = True


# ============ Notification Schemas ============


class NotificationResponse(BaseModel):
    id: int
    user_id: int
    notification_type: str
    title: str
    message: Optional[str] = None
    link: Optional[str] = None
    related_goal_id: Optional[int] = None
    related_milestone_id: Optional[int] = None
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True


class UnreadCountResponse(BaseModel):
    unread_count: int


# ============ Attachment Schemas ============


class AttachmentResponse(BaseModel):
    id: int
    goal_id: Optional[int] = None
    milestone_id: Optional[int] = None
    filename: str
    file_url: str
    file_type: Optional[str] = None
    file_size: Optional[int] = None
    uploaded_by_id: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ============ Analytics Schemas ============


class GoalStatusBreakdown(BaseModel):
    not_started: int = 0
    on_track: int = 0
    at_risk: int = 0
    delayed: int = 0
    completed: int = 0


class DepartmentBreakdown(BaseModel):
    department: str
    count: int
    progress: int


class CategoryBreakdown(BaseModel):
    category: str
    count: int
    progress: int


class RecentProgressUpdate(BaseModel):
    goal_id: int
    goal_title: str
    progress: int
    note: Optional[str] = None
    updated_at: str
    updated_by: Optional[str] = None


class UpcomingDeadline(BaseModel):
    goal_id: int
    title: str
    target_date: datetime
    progress: int
    status: str
    days_remaining: int


class AtRiskGoal(BaseModel):
    id: int
    title: str
    status: str
    progress: int
    target_date: Optional[datetime] = None
    reason: str


class AnalyticsResponse(BaseModel):
    overall_progress: int
    goals_by_status: GoalStatusBreakdown
    goals_by_department: List[DepartmentBreakdown]
    goals_by_category: List[CategoryBreakdown]
    recent_progress_updates: List[RecentProgressUpdate]
    upcoming_deadlines: List[UpcomingDeadline]
    at_risk_goals: List[AtRiskGoal]
    total_goals: int
    plan_period: Optional[str] = None


# ============ Board Report Schema ============


class BoardReportGoal(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    category: Optional[str] = None
    department: Optional[str] = None
    progress: int
    status: str
    target_date: Optional[datetime] = None
    owner: Optional[str] = None
    recent_updates: List[dict] = []


class BoardReportResponse(BaseModel):
    generated_at: datetime
    plan_id: int
    plan_title: str
    plan_period: str
    mission: Optional[str] = None
    vision: Optional[str] = None
    overall_progress: int
    status_summary: GoalStatusBreakdown
    goals_by_category: dict
    goals: List[BoardReportGoal]
    milestones: List[dict]
    key_achievements: List[str]
    areas_of_concern: List[str]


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


@router.get("/plans", response_model=PaginatedPlanSummary)
async def list_plans(
    plan_status: Optional[str] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """List all strategic plans with pagination. Public sees only active, staff sees all.

    Uses SQL aggregations for goal counts and progress to minimize memory usage.
    """
    # Build base query without eager-loading goals
    query = select(StrategicPlan)
    count_query = select(func.count(StrategicPlan.id))

    # Non-authenticated or regular users only see active plans
    if not current_user or current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        query = query.where(StrategicPlan.status == PlanStatus.ACTIVE)
        count_query = count_query.where(StrategicPlan.status == PlanStatus.ACTIVE)
    elif plan_status:
        query = query.where(StrategicPlan.status == plan_status)
        count_query = count_query.where(StrategicPlan.status == plan_status)

    # Get total count
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Apply pagination
    offset = (page - 1) * per_page
    query = query.order_by(StrategicPlan.period_start.desc()).offset(offset).limit(per_page)
    result = await db.execute(query)
    plans = result.scalars().all()

    # Get goal statistics for each plan using SQL aggregation
    plan_stats = {}
    for plan in plans:
        # Query goal count and average progress for this plan
        result = await db.execute(
            select(
                func.count(StrategicGoal.id),
                func.coalesce(func.avg(StrategicGoal.progress), 0)
            )
            .where(StrategicGoal.plan_id == plan.id)
        )
        goal_count, avg_progress = result.tuple_one() or (0, 0)
        plan_stats[plan.id] = {
            'goal_count': goal_count,
            'avg_progress': int(avg_progress) if avg_progress else 0,
        }

    items = [
        PlanSummary(
            id=p.id,
            title=p.title,
            status=p.status.value if hasattr(p.status, "value") else p.status,
            period_start=p.period_start,
            period_end=p.period_end,
            goal_count=plan_stats.get(p.id, {}).get('goal_count', 0),
            overall_progress=plan_stats.get(p.id, {}).get('avg_progress', 0),
        )
        for p in plans
    ]

    return PaginatedPlanSummary(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        total_pages=(total + per_page - 1) // per_page if total > 0 else 0,
    )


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
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found")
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


@router.get("/plans/{plan_id}/activate")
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
    plan = await get_or_404(db, StrategicPlan, plan_id, "Plan not found")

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

    plan = await get_or_404(db, StrategicPlan, plan_id, "Plan not found")

    if plan.status == PlanStatus.ACTIVE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot delete active plan. Archive it first."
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
async def update_goal_progress(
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


class ReorderGoalsRequest(BaseModel):
    goal_ids: List[int]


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


@router.get("/plans/{plan_id}/milestones", response_model=PaginatedMilestoneResponse)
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
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found")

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


# ============ Goal Template Schemas ============


class TemplateMetricSchema(BaseModel):
    name: str
    unit: Optional[str] = None
    target_placeholder: Optional[str] = None


class TemplateBase(BaseModel):
    name: str
    description: Optional[str] = None
    category: Optional[str] = None
    suggested_timeline_months: Optional[int] = None
    default_metrics: List[dict] = []
    is_system_template: bool = False


class TemplateCreate(TemplateBase):
    pass


class TemplateUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    suggested_timeline_months: Optional[int] = None
    default_metrics: Optional[List[dict]] = None
    is_system_template: Optional[bool] = None


class TemplateResponse(TemplateBase):
    id: int

    class Config:
        from_attributes = True


# ============ Goal Template Endpoints ============


@router.get("/templates", response_model=List[TemplateResponse])
async def list_templates(
    category: Optional[str] = None,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """List all goal templates."""
    query = select(StrategicGoalTemplate)
    if category:
        query = query.where(StrategicGoalTemplate.category == category)
    query = query.order_by(StrategicGoalTemplate.name)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/templates/{template_id}", response_model=TemplateResponse)
async def get_template(template_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific goal template."""
    template = await get_or_404(db, StrategicGoalTemplate, template_id, "Template not found")
    return template


@router.post("/templates", response_model=TemplateResponse)
async def create_template(
    template_data: TemplateCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new goal template (admin only)."""
    require_admin(current_user)

    template = StrategicGoalTemplate(**template_data.model_dump())
    db.add(template)
    await db.commit()
    await db.refresh(template)
    return template


@router.put("/templates/{template_id}", response_model=TemplateResponse)
async def update_template(
    template_id: int,
    template_data: TemplateUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a goal template (admin only)."""
    require_admin(current_user)

    template = await get_or_404(db, StrategicGoalTemplate, template_id, "Template not found")

    update_data = template_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(template, field, value)

    await db.commit()
    await db.refresh(template)
    return template


@router.delete("/templates/{template_id}")
async def delete_template(
    template_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a goal template (admin only)."""
    require_admin(current_user)

    template = await get_or_404(db, StrategicGoalTemplate, template_id, "Template not found")

    await db.delete(template)
    await db.commit()
    return {"message": "Template deleted"}


@router.get("/templates/seed")
@router.post("/templates/seed")
async def seed_default_templates(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Seed default goal templates (admin only)."""
    require_admin(current_user)

    default_templates = [
        {
            "name": "Increase Library Card Registration",
            "description": "A goal focused on growing the number of library card holders in the community through outreach, partnerships, and promotional campaigns.",
            "category": "Community",
            "suggested_timeline_months": 12,
            "default_metrics": [
                {"name": "New registrations", "unit": "cards", "target_placeholder": "1000"},
                {"name": "Outreach events held", "unit": "events", "target_placeholder": "12"},
                {"name": "Partner organizations", "unit": "partners", "target_placeholder": "5"},
            ],
            "is_system_template": True,
        },
        {
            "name": "Expand Digital Collection",
            "description": "Enhance the library's digital offerings including e-books, audiobooks, streaming services, and online databases to meet patron demand.",
            "category": "Technology",
            "suggested_timeline_months": 18,
            "default_metrics": [
                {"name": "Digital titles added", "unit": "titles", "target_placeholder": "5000"},
                {"name": "Digital circulation increase", "unit": "%", "target_placeholder": "25"},
                {"name": "New digital services", "unit": "services", "target_placeholder": "3"},
            ],
            "is_system_template": True,
        },
        {
            "name": "Launch New Program",
            "description": "Develop and launch a new library program to serve community needs, including planning, piloting, and full implementation.",
            "category": "Programming",
            "suggested_timeline_months": 6,
            "default_metrics": [
                {"name": "Program sessions held", "unit": "sessions", "target_placeholder": "24"},
                {"name": "Participants reached", "unit": "people", "target_placeholder": "200"},
                {"name": "Satisfaction rating", "unit": "%", "target_placeholder": "90"},
            ],
            "is_system_template": True,
        },
        {
            "name": "Improve Facility",
            "description": "Upgrade library facilities to better serve patrons, including renovations, accessibility improvements, and new amenities.",
            "category": "Facilities",
            "suggested_timeline_months": 24,
            "default_metrics": [
                {"name": "Square footage improved", "unit": "sq ft", "target_placeholder": "1000"},
                {"name": "ADA compliance items", "unit": "items", "target_placeholder": "10"},
                {"name": "Patron satisfaction", "unit": "%", "target_placeholder": "85"},
            ],
            "is_system_template": True,
        },
        {
            "name": "Staff Training Initiative",
            "description": "Comprehensive staff development program to enhance skills, knowledge, and service quality across all departments.",
            "category": "Staff Development",
            "suggested_timeline_months": 12,
            "default_metrics": [
                {"name": "Training hours per staff", "unit": "hours", "target_placeholder": "40"},
                {"name": "Staff completing program", "unit": "%", "target_placeholder": "100"},
                {"name": "New certifications earned", "unit": "certifications", "target_placeholder": "15"},
            ],
            "is_system_template": True,
        },
    ]

    created_count = 0
    for template_data in default_templates:
        # Check if template with same name already exists
        result = await db.execute(
            select(StrategicGoalTemplate).where(
                StrategicGoalTemplate.name == template_data["name"]
            )
        )
        existing = result.scalar_one_or_none()
        if not existing:
            template = StrategicGoalTemplate(**template_data)
            db.add(template)
            created_count += 1

    await db.commit()
    return {
        "message": f"Seeded {created_count} default templates",
        "total_templates": len(default_templates),
        "created": created_count,
        "skipped": len(default_templates) - created_count,
    }


# ============ Comment Endpoints ============


@router.post("/goals/{goal_id}/comments", response_model=CommentResponse)
async def create_comment(
    goal_id: int,
    comment_data: CommentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a comment on a goal (authenticated users)."""
    # Verify goal exists
    goal = await get_or_404(db, StrategicGoal, goal_id, "Goal not found")

    # If parent_id is provided, verify parent comment exists and belongs to the same goal
    if comment_data.parent_id:
        parent_result = await db.execute(
            select(StrategicComment).where(
                StrategicComment.id == comment_data.parent_id,
                StrategicComment.goal_id == goal_id
            )
        )
        if not parent_result.scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parent comment not found")

    comment = StrategicComment(
        goal_id=goal_id,
        user_id=current_user.id,
        content=comment_data.content,
        parent_id=comment_data.parent_id,
    )
    db.add(comment)
    await db.commit()
    await db.refresh(comment)

    return CommentResponse(
        id=comment.id,
        goal_id=comment.goal_id,
        user_id=comment.user_id,
        content=comment.content,
        parent_id=comment.parent_id,
        created_at=comment.created_at,
        updated_at=comment.updated_at,
        user=CommentUserInfo(id=current_user.id, email=current_user.email, name=getattr(current_user, 'name', None)),
        replies=[],
    )


@router.get("/goals/{goal_id}/comments", response_model=PaginatedCommentsResponse)
async def list_comments(
    goal_id: int,
    skip: int = Query(0, ge=0, description="Pagination offset"),
    limit: int = Query(100, ge=1, le=500, description="Page size (max 500)"),
    db: AsyncSession = Depends(get_db),
):
    """List comments for a goal with pagination and nested replies.

    Pagination applies to root comments only. All replies to paginated comments
    are included regardless of pagination parameters.

    Args:
        goal_id: Goal ID to fetch comments for
        skip: Number of root comments to skip (default 0)
        limit: Maximum number of root comments to return (default 100, max 500)
    """
    # Verify goal exists
    result = await db.execute(select(StrategicGoal).where(StrategicGoal.id == goal_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found")

    # Get total count of root comments for pagination metadata
    count_result = await db.execute(
        select(func.count(StrategicComment.id))
        .where(and_(StrategicComment.goal_id == goal_id, StrategicComment.parent_id.is_(None)))
    )
    total_root_comments = count_result.scalar() or 0

    # Get paginated root comments with user info
    result = await db.execute(
        select(StrategicComment)
        .where(and_(StrategicComment.goal_id == goal_id, StrategicComment.parent_id.is_(None)))
        .options(selectinload(StrategicComment.user))
        .order_by(StrategicComment.created_at.desc())
        .offset(skip)
        .limit(limit)
    )
    root_comments_page = result.scalars().all()

    # Get all replies (both for paginated root comments and others)
    result = await db.execute(
        select(StrategicComment)
        .where(and_(StrategicComment.goal_id == goal_id, StrategicComment.parent_id.isnot(None)))
        .options(selectinload(StrategicComment.user))
        .order_by(StrategicComment.created_at)
    )
    all_replies = result.scalars().all()

    # Build a map of all replies by parent_id
    replies_map = {}
    for reply in all_replies:
        if reply.parent_id not in replies_map:
            replies_map[reply.parent_id] = []
        replies_map[reply.parent_id].append({
            "id": reply.id,
            "goal_id": reply.goal_id,
            "user_id": reply.user_id,
            "content": reply.content,
            "parent_id": reply.parent_id,
            "created_at": reply.created_at,
            "updated_at": reply.updated_at,
            "user": CommentUserInfo(id=reply.user.id, email=reply.user.email, name=getattr(reply.user, 'name', None)) if reply.user else None,
            "replies": [],
        })

    # Build paginated comments with their replies
    paginated_comments = []
    for c in root_comments_page:
        comment_dict = {
            "id": c.id,
            "goal_id": c.goal_id,
            "user_id": c.user_id,
            "content": c.content,
            "parent_id": c.parent_id,
            "created_at": c.created_at,
            "updated_at": c.updated_at,
            "user": CommentUserInfo(id=c.user.id, email=c.user.email, name=getattr(c.user, 'name', None)) if c.user else None,
            "replies": replies_map.get(c.id, []),
        }
        paginated_comments.append(CommentResponse(**comment_dict))

    # Calculate pagination metadata
    page = skip // limit
    has_more = (skip + limit) < total_root_comments

    return PaginatedCommentsResponse(
        comments=paginated_comments,
        total=total_root_comments,
        page=page,
        page_size=limit,
        has_more=has_more
    )


@router.put("/comments/{comment_id}", response_model=CommentResponse)
async def update_comment(
    comment_id: int,
    comment_data: CommentUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a comment (owner only)."""
    result = await db.execute(
        select(StrategicComment)
        .where(StrategicComment.id == comment_id)
        .options(selectinload(StrategicComment.user))
    )
    comment = result.scalar_one_or_none()
    if not comment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comment not found")

    # Only owner can update
    if comment.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the comment owner can update this comment")

    comment.content = comment_data.content
    comment.updated_at = utc_now()
    await db.commit()
    await db.refresh(comment)

    return CommentResponse(
        id=comment.id,
        goal_id=comment.goal_id,
        user_id=comment.user_id,
        content=comment.content,
        parent_id=comment.parent_id,
        created_at=comment.created_at,
        updated_at=comment.updated_at,
        user=CommentUserInfo(id=comment.user.id, email=comment.user.email, name=getattr(comment.user, 'name', None)) if comment.user else None,
        replies=[],
    )


@router.delete("/comments/{comment_id}")
async def delete_comment(
    comment_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a comment (owner or admin)."""
    comment = await get_or_404(db, StrategicComment, comment_id, "Comment not found")

    # Only owner or admin can delete
    if comment.user_id != current_user.id and current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the comment owner or admin can delete this comment")

    await db.delete(comment)
    await db.commit()
    return {"message": "Comment deleted"}


# ============ Notification Endpoints ============


@router.get("/notifications", response_model=List[NotificationResponse])
async def list_notifications(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    unread_only: bool = False,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List user's notifications."""
    query = select(StrategicNotification).where(StrategicNotification.user_id == current_user.id)

    if unread_only:
        query = query.where(StrategicNotification.is_read == False)

    # Apply pagination
    offset = (page - 1) * per_page
    query = query.order_by(StrategicNotification.created_at.desc()).offset(offset).limit(per_page)

    result = await db.execute(query)
    notifications = result.scalars().all()

    return [NotificationResponse.model_validate(n) for n in notifications]


@router.get("/notifications/{notification_id}/read")
@router.put("/notifications/{notification_id}/read")
async def mark_notification_read(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark a notification as read."""
    result = await db.execute(
        select(StrategicNotification).where(
            StrategicNotification.id == notification_id,
            StrategicNotification.user_id == current_user.id
        )
    )
    notification = result.scalar_one_or_none()
    if not notification:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")

    notification.is_read = True
    await db.commit()
    return {"message": "Notification marked as read"}


@router.get("/notifications/mark-all-read")
@router.post("/notifications/mark-all-read")
async def mark_all_notifications_read(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark all user's notifications as read."""
    result = await db.execute(
        select(StrategicNotification).where(
            StrategicNotification.user_id == current_user.id,
            StrategicNotification.is_read == False
        )
    )
    notifications = result.scalars().all()

    count = 0
    for n in notifications:
        n.is_read = True
        count += 1

    await db.commit()
    return {"message": f"Marked {count} notifications as read", "count": count}


@router.get("/notifications/unread-count", response_model=UnreadCountResponse)
async def get_unread_notification_count(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get count of unread notifications."""
    result = await db.execute(
        select(func.count(StrategicNotification.id)).where(
            StrategicNotification.user_id == current_user.id,
            StrategicNotification.is_read == False
        )
    )
    count = result.scalar() or 0
    return UnreadCountResponse(unread_count=count)


# ============ Attachment Endpoints ============


UPLOAD_DIR = os.environ.get("UPLOAD_DIR", "/tmp/uploads/strategic")


@router.post("/goals/{goal_id}/attachments", response_model=AttachmentResponse)
async def upload_attachment(
    goal_id: int,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upload an attachment to a goal (staff/admin)."""
    require_staff(current_user)

    # Verify goal exists
    result = await db.execute(select(StrategicGoal).where(StrategicGoal.id == goal_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found")

    # Validate file size (max 10MB)
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File too large. Maximum size is 10MB.")

    # Create upload directory if it doesn't exist
    os.makedirs(UPLOAD_DIR, exist_ok=True)

    # Generate unique filename
    file_ext = os.path.splitext(file.filename)[1] if file.filename else ""
    unique_filename = f"{uuid.uuid4()}{file_ext}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)

    # Save file
    with open(file_path, "wb") as f:
        f.write(content)

    # Create attachment record
    attachment = StrategicAttachment(
        goal_id=goal_id,
        filename=file.filename or unique_filename,
        file_url=f"/uploads/strategic/{unique_filename}",
        file_type=file.content_type,
        file_size=len(content),
        uploaded_by_id=current_user.id,
    )
    db.add(attachment)
    await db.commit()
    await db.refresh(attachment)

    return AttachmentResponse.model_validate(attachment)


@router.get("/goals/{goal_id}/attachments", response_model=List[AttachmentResponse])
async def list_attachments(
    goal_id: int,
    db: AsyncSession = Depends(get_db),
):
    """List attachments for a goal."""
    # Verify goal exists
    result = await db.execute(select(StrategicGoal).where(StrategicGoal.id == goal_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found")

    result = await db.execute(
        select(StrategicAttachment)
        .where(StrategicAttachment.goal_id == goal_id)
        .order_by(StrategicAttachment.created_at.desc())
    )
    attachments = result.scalars().all()

    return [AttachmentResponse.model_validate(a) for a in attachments]


@router.get("/attachments/{attachment_id}", response_model=AttachmentResponse)
async def get_attachment(
    attachment_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get an attachment (staff/admin)."""
    require_staff(current_user)

    attachment = await get_or_404(db, StrategicAttachment, attachment_id, "Attachment not found")

    return attachment


@router.delete("/attachments/{attachment_id}")
async def delete_attachment(
    attachment_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete an attachment (staff/admin)."""
    require_staff(current_user)

    attachment = await get_or_404(db, StrategicAttachment, attachment_id, "Attachment not found")

    # Try to delete the file from disk
    try:
        file_path = os.path.join(UPLOAD_DIR, os.path.basename(attachment.file_url))
        if os.path.exists(file_path):
            os.remove(file_path)
    except Exception:
        pass  # Continue even if file deletion fails

    await db.delete(attachment)
    await db.commit()
    return {"message": "Attachment deleted"}


# ============ Analytics Endpoint ============


@router.get("/analytics", response_model=AnalyticsResponse)
async def get_analytics(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get comprehensive strategic planning analytics (staff/admin).

    Uses SQL aggregations instead of Python loops to minimize memory and CPU usage.
    """
    require_staff(current_user)

    # Get active plan (without loading all goals)
    result = await db.execute(
        select(StrategicPlan)
        .where(StrategicPlan.status == PlanStatus.ACTIVE)
        .limit(1)
    )
    plan = result.scalar_one_or_none()

    if not plan:
        return AnalyticsResponse(
            overall_progress=0,
            goals_by_status=GoalStatusBreakdown(),
            goals_by_department=[],
            goals_by_category=[],
            recent_progress_updates=[],
            upcoming_deadlines=[],
            at_risk_goals=[],
            total_goals=0,
            plan_period=None,
        )

    # Get total goals count and overall progress using SQL aggregation
    result = await db.execute(
        select(func.count(StrategicGoal.id), func.avg(StrategicGoal.progress))
        .where(StrategicGoal.plan_id == plan.id)
    )
    total_goals, avg_progress = result.tuple_one() or (0, 0)
    overall_progress = int(avg_progress) if avg_progress else 0

    # Goals by status using SQL GROUP BY
    result = await db.execute(
        select(StrategicGoal.status, func.count(StrategicGoal.id))
        .where(StrategicGoal.plan_id == plan.id)
        .group_by(StrategicGoal.status)
    )
    status_counts = result.all()
    status_map = {str(status): count for status, count in status_counts}

    status_breakdown = GoalStatusBreakdown(
        not_started=status_map.get("GoalStatus.NOT_STARTED", 0) or status_map.get("not_started", 0),
        on_track=status_map.get("GoalStatus.ON_TRACK", 0) or status_map.get("on_track", 0),
        at_risk=status_map.get("GoalStatus.AT_RISK", 0) or status_map.get("at_risk", 0),
        delayed=status_map.get("GoalStatus.DELAYED", 0) or status_map.get("delayed", 0),
        completed=status_map.get("GoalStatus.COMPLETED", 0) or status_map.get("completed", 0),
    )

    # Goals by department using SQL GROUP BY
    result = await db.execute(
        select(
            func.coalesce(StrategicGoal.department, "Unassigned"),
            func.count(StrategicGoal.id),
            func.avg(StrategicGoal.progress)
        )
        .where(StrategicGoal.plan_id == plan.id)
        .group_by(StrategicGoal.department)
    )
    dept_data = result.all()
    goals_by_department = [
        DepartmentBreakdown(
            department=dept,
            count=count,
            progress=int(avg_progress) if avg_progress else 0,
        )
        for dept, count, avg_progress in dept_data
    ]

    # Goals by category using SQL GROUP BY
    result = await db.execute(
        select(
            func.coalesce(StrategicGoal.category, "Uncategorized"),
            func.count(StrategicGoal.id),
            func.avg(StrategicGoal.progress)
        )
        .where(StrategicGoal.plan_id == plan.id)
        .group_by(StrategicGoal.category)
    )
    cat_data = result.all()
    goals_by_category = [
        CategoryBreakdown(
            category=cat,
            count=count,
            progress=int(avg_progress) if avg_progress else 0,
        )
        for cat, count, avg_progress in cat_data
    ]

    # Recent progress updates - only fetch needed goals (limit 10)
    result = await db.execute(
        select(StrategicGoal)
        .where(StrategicGoal.plan_id == plan.id)
        .where(StrategicGoal.updates.isnot(None))
        .order_by(StrategicGoal.updated_at.desc())
        .limit(10)
    )
    recent_goals = result.scalars().all()

    recent_updates = []
    for g in recent_goals:
        if g.updates:
            for update in g.updates[-1:]:  # Just latest update
                recent_updates.append(
                    RecentProgressUpdate(
                        goal_id=g.id,
                        goal_title=g.title,
                        progress=update.get("progress", 0),
                        note=update.get("note"),
                        updated_at=update.get("date", ""),
                        updated_by=update.get("updated_by"),
                    )
                )
    recent_updates = recent_updates[:10]

    # Upcoming deadlines - only fetch goals with deadlines in next 30 days
    now = utc_now()
    future_date = now + timedelta(days=30)
    result = await db.execute(
        select(StrategicGoal)
        .where(
            and_(
                StrategicGoal.plan_id == plan.id,
                StrategicGoal.target_date.isnot(None),
                StrategicGoal.target_date >= now,
                StrategicGoal.target_date <= future_date,
                StrategicGoal.status != GoalStatus.COMPLETED,
            )
        )
        .order_by(StrategicGoal.target_date)
        .limit(20)
    )
    deadline_goals = result.scalars().all()

    upcoming_deadlines = []
    for g in deadline_goals:
        if g.target_date:
            days_remaining = (g.target_date.replace(tzinfo=None) - now).days
            if 0 <= days_remaining <= 30:
                upcoming_deadlines.append(
                    UpcomingDeadline(
                        goal_id=g.id,
                        title=g.title,
                        target_date=g.target_date,
                        progress=g.progress,
                        status=str(g.status),
                        days_remaining=days_remaining,
                    )
                )

    # At-risk goals - fetch from database with status filter
    result = await db.execute(
        select(StrategicGoal)
        .where(
            and_(
                StrategicGoal.plan_id == plan.id,
                StrategicGoal.status.in_([GoalStatus.AT_RISK, GoalStatus.DELAYED]),
            )
        )
        .order_by(StrategicGoal.target_date)
        .limit(10)
    )
    at_risk_goal_objects = result.scalars().all()

    at_risk_goals = []
    for g in at_risk_goal_objects:
        reason = "Marked as at-risk"
        if str(g.status) in ["delayed", "GoalStatus.DELAYED"]:
            reason = "Goal is delayed"
        elif g.target_date:
            days_remaining = (g.target_date.replace(tzinfo=None) - now).days
            if days_remaining < 0:
                reason = f"Overdue by {abs(days_remaining)} days"

        at_risk_goals.append(
            AtRiskGoal(
                id=g.id,
                title=g.title,
                status=str(g.status),
                progress=g.progress,
                target_date=g.target_date,
                reason=reason,
            )
        )

    return AnalyticsResponse(
        overall_progress=overall_progress,
        goals_by_status=status_breakdown,
        goals_by_department=goals_by_department,
        goals_by_category=goals_by_category,
        recent_progress_updates=recent_updates,
        upcoming_deadlines=upcoming_deadlines,
        at_risk_goals=at_risk_goals,
        total_goals=total_goals,
        plan_period=f"{plan.period_start.year}-{plan.period_end.year}",
    )


# ============ Board Report Endpoint ============


@router.get("/plans/{plan_id}/board-report", response_model=BoardReportResponse)
async def get_board_report(
    plan_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Generate a formatted board report for a strategic plan (admin only)."""
    require_admin(current_user)

    # Get plan with goals and milestones
    result = await db.execute(
        select(StrategicPlan)
        .where(StrategicPlan.id == plan_id)
        .options(
            selectinload(StrategicPlan.goals),
            selectinload(StrategicPlan.milestones)
        )
    )
    plan = result.scalar_one_or_none()
    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found")

    goals = plan.goals
    total_goals = len(goals)

    # Overall progress
    overall_progress = sum(g.progress for g in goals) // total_goals if total_goals > 0 else 0

    # Status summary
    status_summary = GoalStatusBreakdown(
        not_started=sum(1 for g in goals if str(g.status) in ["not_started", "GoalStatus.NOT_STARTED"]),
        on_track=sum(1 for g in goals if str(g.status) in ["on_track", "GoalStatus.ON_TRACK"]),
        at_risk=sum(1 for g in goals if str(g.status) in ["at_risk", "GoalStatus.AT_RISK"]),
        delayed=sum(1 for g in goals if str(g.status) in ["delayed", "GoalStatus.DELAYED"]),
        completed=sum(1 for g in goals if str(g.status) in ["completed", "GoalStatus.COMPLETED"]),
    )

    # Goals by category
    goals_by_cat = {}
    for g in goals:
        cat = g.category or "Uncategorized"
        if cat not in goals_by_cat:
            goals_by_cat[cat] = {"count": 0, "progress": 0}
        goals_by_cat[cat]["count"] += 1
        goals_by_cat[cat]["progress"] += g.progress

    for cat in goals_by_cat:
        goals_by_cat[cat]["progress"] = (
            goals_by_cat[cat]["progress"] // goals_by_cat[cat]["count"]
            if goals_by_cat[cat]["count"] > 0 else 0
        )

    # Format goals for report
    report_goals = [
        BoardReportGoal(
            id=g.id,
            title=g.title,
            description=g.description,
            category=g.category,
            department=g.department,
            progress=g.progress,
            status=str(g.status),
            target_date=g.target_date,
            owner=g.owner,
            recent_updates=g.updates[-3:] if g.updates else [],
        )
        for g in goals
    ]

    # Format milestones for report
    report_milestones = [
        {
            "id": m.id,
            "title": m.title,
            "description": m.description,
            "achieved_date": m.achieved_date.isoformat() if m.achieved_date else None,
            "celebration_text": m.celebration_text,
            "milestone_type": m.milestone_type,
        }
        for m in plan.milestones
        if m.achieved_date  # Only include achieved milestones
    ]

    # Key achievements (completed goals and achieved milestones)
    key_achievements = []
    for g in goals:
        if str(g.status) in ["completed", "GoalStatus.COMPLETED"]:
            key_achievements.append(f"Completed: {g.title}")
    for m in plan.milestones:
        if m.achieved_date:
            key_achievements.append(f"Milestone: {m.title}")

    # Areas of concern (at-risk and delayed goals)
    areas_of_concern = []
    now = utc_now()
    for g in goals:
        if str(g.status) in ["at_risk", "GoalStatus.AT_RISK"]:
            areas_of_concern.append(f"At Risk: {g.title} - {g.progress}% complete")
        elif str(g.status) in ["delayed", "GoalStatus.DELAYED"]:
            areas_of_concern.append(f"Delayed: {g.title} - {g.progress}% complete")
        elif g.target_date and str(g.status) not in ["completed", "GoalStatus.COMPLETED"]:
            days_remaining = (g.target_date.replace(tzinfo=None) - now).days
            if days_remaining < 0:
                areas_of_concern.append(
                    f"Overdue: {g.title} - {g.progress}% complete, {abs(days_remaining)} days overdue"
                )

    return BoardReportResponse(
        generated_at=utc_now(),
        plan_id=plan.id,
        plan_title=plan.title,
        plan_period=f"{plan.period_start.year}-{plan.period_end.year}",
        mission=plan.mission,
        vision=plan.vision,
        overall_progress=overall_progress,
        status_summary=status_summary,
        goals_by_category=goals_by_cat,
        goals=report_goals,
        milestones=report_milestones,
        key_achievements=key_achievements,
        areas_of_concern=areas_of_concern,
    )


@router.get("/comments/{comment_id}", response_model=CommentResponse)
async def get_comments__comment_id_(
    comment_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific comment with replies."""
    result = await db.execute(
        select(StrategicComment)
        .where(StrategicComment.id == comment_id)
        .options(selectinload(StrategicComment.user))
    )
    comment = result.scalar_one_or_none()

    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")

    # Get all replies for this comment
    replies_result = await db.execute(
        select(StrategicComment)
        .where(StrategicComment.parent_id == comment_id)
        .options(selectinload(StrategicComment.user))
        .order_by(StrategicComment.created_at)
    )
    replies = replies_result.scalars().all()

    return CommentResponse(
        id=comment.id,
        goal_id=comment.goal_id,
        user_id=comment.user_id,
        content=comment.content,
        parent_id=comment.parent_id,
        created_at=comment.created_at,
        updated_at=comment.updated_at,
        user=CommentUserInfo(id=comment.user.id, email=comment.user.email, name=getattr(comment.user, 'name', None)) if comment.user else None,
        replies=[
            CommentResponse(
                id=r.id,
                goal_id=r.goal_id,
                user_id=r.user_id,
                content=r.content,
                parent_id=r.parent_id,
                created_at=r.created_at,
                updated_at=r.updated_at,
                user=CommentUserInfo(id=r.user.id, email=r.user.email, name=getattr(r.user, 'name', None)) if r.user else None,
                replies=[]
            )
            for r in replies
        ]
    )


@router.get("/goals/{goal_id}", response_model=GoalResponse)
async def get_goals__goal_id_(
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


@router.get("/goals/{goal_id}/progress")
async def get_goals__goal_id__progress(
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


@router.get("/import")
async def get_import(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get information about available data for import."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=403, detail="Admin access required")

    # Return information about importable resources
    return {
        "import_types": [
            {
                "type": "goals",
                "description": "Import strategic goals from templates",
                "available": True
            },
            {
                "type": "milestones",
                "description": "Import milestones for existing goals",
                "available": True
            },
            {
                "type": "templates",
                "description": "Import goal templates",
                "available": True
            }
        ],
        "message": "Use POST /strategic/import to import data"
    }

