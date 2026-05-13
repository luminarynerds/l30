# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Strategic planning - Reporting, dashboards, and analytics endpoints.

Includes analytics calculations, board report generation, dashboard summary,
and the public 'Our Story' endpoint.
"""

from typing import Optional

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.user import User
from app.schemas.strategic import (
    AnalyticsResponse,
    AtRiskGoal,
    BoardReportGoal,
    BoardReportResponse,
    CategoryBreakdown,
    DepartmentBreakdown,
    GoalStatusBreakdown,
    OurStoryResponse,
    PublicGoalProgress,
    PublicMilestone,
    RecentProgressUpdate,
    TimelineEvent,
    UpcomingDeadline,
)
from app.services import strategic_service as svc
from ..auth import get_current_user, get_current_user_optional
from .common import require_staff, require_admin

router = APIRouter(prefix="/strategic", tags=["strategic-analytics"])


# ============ Dashboard Endpoint ============


@router.get("/dashboard")
async def get_strategic_dashboard(
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """Get strategic planning dashboard summary."""
    return await svc.get_dashboard(db)


# ============ Public "Our Story" Endpoint ============


@router.get("/our-story", response_model=OurStoryResponse)
async def get_our_story(db: AsyncSession = Depends(get_db)):
    """Get public-facing strategic plan content for 'Our Story' page."""
    data = await svc.get_our_story(db)
    if not data.get("has_plan"):
        return OurStoryResponse(has_plan=False)

    return OurStoryResponse(
        has_plan=True,
        mission=data.get("mission"),
        vision=data.get("vision"),
        values=data.get("values", []),
        story_intro=data.get("story_intro"),
        hero_image_url=data.get("hero_image_url"),
        history_timeline=[TimelineEvent(**e) for e in data.get("history_timeline", [])],
        goals=[PublicGoalProgress(**g) for g in data.get("goals", [])],
        milestones=[PublicMilestone(**m) for m in data.get("milestones", [])],
        plan_period=data.get("plan_period"),
    )


# ============ Analytics Endpoint ============


@router.get("/analytics", response_model=AnalyticsResponse)
async def get_analytics(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get comprehensive strategic planning analytics (staff/admin)."""
    await require_staff(current_user)
    data = await svc.get_analytics(db)
    return AnalyticsResponse(
        overall_progress=data["overall_progress"],
        goals_by_status=GoalStatusBreakdown(**data["goals_by_status"]),
        goals_by_department=[DepartmentBreakdown(**d) for d in data["goals_by_department"]],
        goals_by_category=[CategoryBreakdown(**c) for c in data["goals_by_category"]],
        recent_progress_updates=[RecentProgressUpdate(**u) for u in data["recent_progress_updates"]],
        upcoming_deadlines=[UpcomingDeadline(**d) for d in data["upcoming_deadlines"]],
        at_risk_goals=[AtRiskGoal(**g) for g in data["at_risk_goals"]],
        total_goals=data["total_goals"],
        plan_period=data["plan_period"],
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
    data = await svc.get_board_report(plan_id, db)
    return BoardReportResponse(
        generated_at=data["generated_at"],
        plan_id=data["plan_id"],
        plan_title=data["plan_title"],
        plan_period=data["plan_period"],
        mission=data["mission"],
        vision=data["vision"],
        overall_progress=data["overall_progress"],
        status_summary=GoalStatusBreakdown(**data["status_summary"]),
        goals_by_category=data["goals_by_category"],
        goals=[BoardReportGoal(**g) for g in data["goals"]],
        milestones=data["milestones"],
        key_achievements=data["key_achievements"],
        areas_of_concern=data["areas_of_concern"],
    )
