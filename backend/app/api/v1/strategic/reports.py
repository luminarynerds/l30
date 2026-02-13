"""Strategic Reports endpoints - Dashboard, Our Story, Board Reports, Import/Export."""

from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.strategic import GoalStatus, PlanStatus, StrategicGoal, StrategicPlan, StrategicMilestone
from ....models.user import User
from ..auth import get_current_user, get_current_user_optional

router = APIRouter()


# ============ Pydantic Schemas ============


class TimelineEvent(BaseModel):
    year: int
    title: str
    description: Optional[str] = None
    image_url: Optional[str] = None


class PublicGoalProgress(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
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


class GoalStatusBreakdown(BaseModel):
    not_started: int = 0
    on_track: int = 0
    at_risk: int = 0
    delayed: int = 0
    completed: int = 0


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


# ============ Helper Functions ============


def require_admin(current_user: User):
    """Ensure user is an admin."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
    return current_user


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


@router.get("/import")
async def get_import(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /import information."""
    require_admin(current_user)
    return {"status": "ok"}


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
    now = datetime.utcnow()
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
        generated_at=datetime.utcnow(),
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
