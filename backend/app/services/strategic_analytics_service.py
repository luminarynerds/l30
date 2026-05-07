# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Analytics service for strategic planning data aggregation and reporting."""

from datetime import datetime
from typing import List, Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sqlalchemy import select

from app.core.datetime_utils import utc_now
from app.models.strategic import (GoalStatus, PlanStatus, StrategicPlan)
from app.schemas.strategic import (
    AnalyticsResponse, AtRiskGoal, CategoryBreakdown, DepartmentBreakdown,
    GoalStatusBreakdown, RecentProgressUpdate, UpcomingDeadline,
)


class StrategicAnalyticsService:
    """Service for computing strategic planning analytics."""

    @staticmethod
    async def get_analytics(db: AsyncSession) -> AnalyticsResponse:
        """
        Get comprehensive strategic planning analytics for active plan.

        Computes:
        - Overall progress percentage
        - Goal breakdown by status
        - Goal breakdown by department
        - Goal breakdown by category
        - Recent progress updates
        - Upcoming deadlines (next 30 days)
        - At-risk goals (by status or overdue)

        Args:
            db: Database session

        Returns:
            AnalyticsResponse with all computed metrics

        Note:
            If no active plan exists, returns zero-filled response.
        """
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
        status_breakdown = StrategicAnalyticsService._compute_status_breakdown(goals)

        # Goals by department
        goals_by_department = StrategicAnalyticsService._compute_department_breakdown(goals)

        # Goals by category
        goals_by_category = StrategicAnalyticsService._compute_category_breakdown(goals)

        # Recent progress updates
        recent_updates = StrategicAnalyticsService._compute_recent_updates(goals)

        # Upcoming deadlines
        upcoming_deadlines = StrategicAnalyticsService._compute_upcoming_deadlines(goals)

        # At-risk goals
        at_risk_goals = StrategicAnalyticsService._compute_at_risk_goals(goals)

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

    @staticmethod
    def _compute_status_breakdown(goals) -> GoalStatusBreakdown:
        """Compute breakdown of goals by status."""
        return GoalStatusBreakdown(
            not_started=sum(1 for g in goals if str(g.status) in ["not_started", "GoalStatus.NOT_STARTED"]),
            on_track=sum(1 for g in goals if str(g.status) in ["on_track", "GoalStatus.ON_TRACK"]),
            at_risk=sum(1 for g in goals if str(g.status) in ["at_risk", "GoalStatus.AT_RISK"]),
            delayed=sum(1 for g in goals if str(g.status) in ["delayed", "GoalStatus.DELAYED"]),
            completed=sum(1 for g in goals if str(g.status) in ["completed", "GoalStatus.COMPLETED"]),
        )

    @staticmethod
    def _compute_department_breakdown(goals) -> List[DepartmentBreakdown]:
        """Compute breakdown of goals by department."""
        dept_map = {}
        for g in goals:
            dept = g.department or "Unassigned"
            if dept not in dept_map:
                dept_map[dept] = {"count": 0, "progress_sum": 0}
            dept_map[dept]["count"] += 1
            dept_map[dept]["progress_sum"] += g.progress

        return [
            DepartmentBreakdown(
                department=dept,
                count=data["count"],
                progress=data["progress_sum"] // data["count"] if data["count"] > 0 else 0,
            )
            for dept, data in dept_map.items()
        ]

    @staticmethod
    def _compute_category_breakdown(goals) -> List[CategoryBreakdown]:
        """Compute breakdown of goals by category."""
        cat_map = {}
        for g in goals:
            cat = g.category or "Uncategorized"
            if cat not in cat_map:
                cat_map[cat] = {"count": 0, "progress_sum": 0}
            cat_map[cat]["count"] += 1
            cat_map[cat]["progress_sum"] += g.progress

        return [
            CategoryBreakdown(
                category=cat,
                count=data["count"],
                progress=data["progress_sum"] // data["count"] if data["count"] > 0 else 0,
            )
            for cat, data in cat_map.items()
        ]

    @staticmethod
    def _compute_recent_updates(goals, max_updates: int = 10) -> List[RecentProgressUpdate]:
        """Compute most recent progress updates across all goals."""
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
        # Sort by date and take most recent N
        recent_updates.sort(key=lambda x: x.updated_at, reverse=True)
        return recent_updates[:max_updates]

    @staticmethod
    def _compute_upcoming_deadlines(goals, days_ahead: int = 30) -> List[UpcomingDeadline]:
        """Compute upcoming deadlines within specified number of days."""
        now = utc_now()
        upcoming_deadlines = []

        for g in goals:
            if g.target_date and g.status not in ["completed", GoalStatus.COMPLETED]:
                days_remaining = (g.target_date.replace(tzinfo=None) - now).days
                if 0 <= days_remaining <= days_ahead:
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
        return upcoming_deadlines

    @staticmethod
    def _compute_at_risk_goals(goals) -> List[AtRiskGoal]:
        """Compute list of at-risk goals (by status or overdue)."""
        now = utc_now()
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

        return at_risk_goals
