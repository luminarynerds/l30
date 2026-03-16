"""Service layer for strategic planning operations.

Contains all business logic extracted from the strategic planning router
endpoints.  Router files should remain thin: validate input, call a service
function, and return its result.
"""

import logging
import os
import uuid
from datetime import datetime, timezone, timedelta
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..core.error_codes import ErrorCode
from ..core.exceptions import ResourceNotFoundError, ValidationError
from ..core.datetime_utils import utc_now
from ..models.strategic import (
    GoalStatus,
    PlanStatus,
    StrategicAttachment,
    StrategicComment,
    StrategicGoal,
    StrategicGoalTemplate,
    StrategicMilestone,
    StrategicNotification,
    StrategicPlan,
)

logger = logging.getLogger(__name__)

UPLOAD_DIR = os.environ.get("UPLOAD_DIR", "/tmp/uploads/strategic")


# ---------------------------------------------------------------------------
# Plan operations
# ---------------------------------------------------------------------------



    if not (0 <= progress <= 100):
        raise ValidationError(
            code=ErrorCode.INVALID_PARAMETER,
            message="Progress must be between 0 and 100",
        )

    goal = await get_goal_by_id(db, goal_id)
    goal.progress = progress
    goal.updated_at = datetime.now(timezone.utc)

    if progress == 100 and goal.status != GoalStatus.COMPLETED:
        goal.status = GoalStatus.COMPLETED
        goal.completed_date = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(goal)
    return goal


async def update_goal_status(
    goal_id: int, status: str, db: AsyncSession
) -> StrategicGoal:
    """Update goal status."""
    goal = await get_goal_by_id(db, goal_id)
    goal.status = status
    goal.updated_at = datetime.now(timezone.utc)

    if status == GoalStatus.COMPLETED and not goal.completed_date:
        goal.completed_date = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(goal)
    return goal


# ---------------------------------------------------------------------------
# Milestone operations
# ---------------------------------------------------------------------------


async def list_milestones(
    db: AsyncSession,
    plan_id: int,
    *,
    page: int = 1,
    per_page: int = 20,
    include_private: bool = False,
    is_staff: bool = False,
) -> Dict[str, Any]:
    """List milestones for a plan with pagination."""
    query = select(StrategicMilestone).where(StrategicMilestone.plan_id == plan_id)
    count_query = select(func.count(StrategicMilestone.id)).where(
        StrategicMilestone.plan_id == plan_id
    )

    if not include_private or not is_staff:
        query = query.where(StrategicMilestone.is_public == True)  # noqa: E712
        count_query = count_query.where(StrategicMilestone.is_public == True)  # noqa: E712

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * per_page
    query = (
        query.order_by(
            StrategicMilestone.display_order,
            StrategicMilestone.achieved_date.desc(),
        )
        .offset(offset)
        .limit(per_page)
    )
    result = await db.execute(query)
    milestones = result.scalars().all()

    return {"milestones": milestones, "total": total}


async def create_milestone(
    milestone_data: dict,
    plan_id: int,
    user_id: int,
    db: AsyncSession,
) -> StrategicMilestone:
    """Create a new milestone under a plan."""
    plan_result = await db.execute(
        select(StrategicPlan).where(StrategicPlan.id == plan_id)
    )
    if not plan_result.scalar_one_or_none():
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Plan not found",
        )

    milestone = StrategicMilestone(
        plan_id=plan_id, created_by_id=user_id, **milestone_data
    )
    db.add(milestone)
    await db.commit()
    await db.refresh(milestone)
    return milestone
