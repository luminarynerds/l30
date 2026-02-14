"""Strategic planning - Analytics endpoints."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from app.services.strategic_analytics_service import StrategicAnalyticsService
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
    AnalyticsResponse, BoardReportResponse, BoardReportGoal, GoalStatusBreakdown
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

async def get_analytics(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get comprehensive strategic planning analytics (staff/admin)."""
    require_staff(current_user)

    # Get active plan with goals
    result = await db.execute(
        select(StrategicPlan)
        .where(StrategicPlan.status == PlanStatus.ACTIVE)
        .options(selectinload(StrategicPlan.goals))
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

    goals = plan.goals
    total_goals = len(goals)

    # Overall progress
    overall_progress = sum(g.progress for g in goals) // total_goals if total_goals > 0 else 0

    # Goals by status
    status_breakdown = GoalStatusBreakdown(
        not_started=sum(1 for g in goals if str(g.status) in ["not_started", "GoalStatus.NOT_STARTED"]),
        on_track=sum(1 for g in goals if str(g.status) in ["on_track", "GoalStatus.ON_TRACK"]),
        at_risk=sum(1 for g in goals if str(g.status) in ["at_risk", "GoalStatus.AT_RISK"]),
        delayed=sum(1 for g in goals if str(g.status) in ["delayed", "GoalStatus.DELAYED"]),
        completed=sum(1 for g in goals if str(g.status) in ["completed", "GoalStatus.COMPLETED"]),
    )

    # Goals by department
    dept_map = {}
    for g in goals:
        dept = g.department or "Unassigned"
        if dept not in dept_map:
            dept_map[dept] = {"count": 0, "progress_sum": 0}
        dept_map[dept]["count"] += 1
        dept_map[dept]["progress_sum"] += g.progress

    goals_by_department = [
        DepartmentBreakdown(
            department=dept,
            count=data["count"],
            progress=data["progress_sum"] // data["count"] if data["count"] > 0 else 0,
        )
        for dept, data in dept_map.items()
    ]

    # Goals by category
    cat_map = {}
    for g in goals:
        cat = g.category or "Uncategorized"
        if cat not in cat_map:
            cat_map[cat] = {"count": 0, "progress_sum": 0}
        cat_map[cat]["count"] += 1
        cat_map[cat]["progress_sum"] += g.progress

    goals_by_category = [
        CategoryBreakdown(
            category=cat,
            count=data["count"],
            progress=data["progress_sum"] // data["count"] if data["count"] > 0 else 0,
        )
        for cat, data in cat_map.items()
    ]

    # Recent progress updates (from goal updates JSON)
    recent_updates = []
    for g in goals:
        if g.updates:
            for update in g.updates[-3:]:  # Last 3 updates per goal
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
    # Sort by date and take most recent 10
    recent_updates.sort(key=lambda x: x.updated_at, reverse=True)
    recent_updates = recent_updates[:10]

    # Upcoming deadlines (within next 30 days)
    now = utc_now()
    upcoming_deadlines = []
    for g in goals:
        if g.target_date and g.status not in ["completed", GoalStatus.COMPLETED]:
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
    upcoming_deadlines.sort(key=lambda x: x.days_remaining)

    # At-risk goals
    at_risk_goals = []
    for g in goals:
        if str(g.status) in ["at_risk", "GoalStatus.AT_RISK"]:
            at_risk_goals.append(
                AtRiskGoal(
                    id=g.id,
                    title=g.title,
                    status=str(g.status),
                    progress=g.progress,
                    target_date=g.target_date,
                    reason="Marked as at-risk",
                )
            )
        elif str(g.status) in ["delayed", "GoalStatus.DELAYED"]:
            at_risk_goals.append(
                AtRiskGoal(
                    id=g.id,
                    title=g.title,
                    status=str(g.status),
                    progress=g.progress,
                    target_date=g.target_date,
                    reason="Goal is delayed",
                )
            )
        elif g.target_date and g.status not in ["completed", GoalStatus.COMPLETED]:
            days_remaining = (g.target_date.replace(tzinfo=None) - now).days
            if days_remaining < 0:
                at_risk_goals.append(
                    AtRiskGoal(
                        id=g.id,
                        title=g.title,
                        status=str(g.status),
                        progress=g.progress,
                        target_date=g.target_date,
                        reason=f"Overdue by {abs(days_remaining)} days",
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
