"""Strategic planning - Public endpoints."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
import os
import uuid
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
    OurStoryResponse, TimelineEvent, PublicGoalProgress, PublicMilestone, ImportPlanData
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

