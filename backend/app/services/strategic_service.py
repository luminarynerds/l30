"""Service layer for strategic planning operations."""

import logging
from datetime import datetime, timezone
from typing import Optional, List

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.error_codes import ErrorCode
from ..core.exceptions import ResourceNotFoundError, ValidationError

from ..models.strategic import (
    StrategicPlan, StrategicGoal, StrategicMilestone,
    PlanStatus, GoalStatus
)

logger = logging.getLogger(__name__)


async def create_plan(
    plan_data: dict,
    db: AsyncSession,
) -> StrategicPlan:
    """Create a new strategic plan.

    Args:
        plan_data: Dictionary with plan fields
        db: Database session

    Returns:
        Created StrategicPlan object
    """
    db_plan = StrategicPlan(**plan_data)
    db.add(db_plan)
    await db.commit()
    await db.refresh(db_plan)
    return db_plan


async def update_plan(
    plan_id: int,
    plan_data: dict,
    db: AsyncSession,
) -> StrategicPlan:
    """Update an existing strategic plan.

    Args:
        plan_id: ID of plan to update
        plan_data: Dictionary with updated fields
        db: Database session

    Returns:
        Updated StrategicPlan object

    Raises:
        HTTPException: If plan not found
    """
    result = await db.execute(select(StrategicPlan).where(StrategicPlan.id == plan_id))
    db_plan = result.scalar_one_or_none()
    if not db_plan:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Strategic plan not found"
        )

    for key, value in plan_data.items():
        if value is not None:
            setattr(db_plan, key, value)
    db_plan.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(db_plan)
    return db_plan


async def create_goal(
    goal_data: dict,
    plan_id: int,
    db: AsyncSession,
) -> StrategicGoal:
    """Create a new strategic goal.

    Args:
        goal_data: Dictionary with goal fields
        plan_id: ID of parent plan
        db: Database session

    Returns:
        Created StrategicGoal object

    Raises:
        HTTPException: If plan not found
    """
    # Verify plan exists
    plan_result = await db.execute(select(StrategicPlan).where(StrategicPlan.id == plan_id))
    if not plan_result.scalar_one_or_none():
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Strategic plan not found"
        )

    db_goal = StrategicGoal(**goal_data, plan_id=plan_id)
    db.add(db_goal)
    await db.commit()
    await db.refresh(db_goal)
    return db_goal


async def update_goal(
    goal_id: int,
    goal_data: dict,
    db: AsyncSession,
) -> StrategicGoal:
    """Update an existing strategic goal.

    Args:
        goal_id: ID of goal to update
        goal_data: Dictionary with updated fields
        db: Database session

    Returns:
        Updated StrategicGoal object

    Raises:
        HTTPException: If goal not found
    """
    result = await db.execute(select(StrategicGoal).where(StrategicGoal.id == goal_id))
    db_goal = result.scalar_one_or_none()
    if not db_goal:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Strategic goal not found"
        )

    for key, value in goal_data.items():
        if value is not None:
            setattr(db_goal, key, value)
    db_goal.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(db_goal)
    return db_goal


async def create_milestone(
    milestone_data: dict,
    goal_id: int,
    db: AsyncSession,
) -> StrategicMilestone:
    """Create a new milestone for a goal.

    Args:
        milestone_data: Dictionary with milestone fields
        goal_id: ID of parent goal
        db: Database session

    Returns:
        Created StrategicMilestone object

    Raises:
        HTTPException: If goal not found
    """
    # Verify goal exists
    goal_result = await db.execute(select(StrategicGoal).where(StrategicGoal.id == goal_id))
    if not goal_result.scalar_one_or_none():
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Strategic goal not found"
        )

    db_milestone = StrategicMilestone(**milestone_data, goal_id=goal_id)
    db.add(db_milestone)
    await db.commit()
    await db.refresh(db_milestone)
    return db_milestone


async def update_milestone(
    milestone_id: int,
    milestone_data: dict,
    db: AsyncSession,
) -> StrategicMilestone:
    """Update an existing milestone.

    Args:
        milestone_id: ID of milestone to update
        milestone_data: Dictionary with updated fields
        db: Database session

    Returns:
        Updated StrategicMilestone object

    Raises:
        HTTPException: If milestone not found
    """
    result = await db.execute(
        select(StrategicMilestone).where(StrategicMilestone.id == milestone_id)
    )
    db_milestone = result.scalar_one_or_none()
    if not db_milestone:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Milestone not found"
        )

    for key, value in milestone_data.items():
        if value is not None:
            setattr(db_milestone, key, value)
    db_milestone.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(db_milestone)
    return db_milestone


async def update_goal_progress(
    goal_id: int,
    progress: int,
    db: AsyncSession,
) -> StrategicGoal:
    """Update goal progress percentage.

    Args:
        goal_id: ID of goal to update
        progress: Progress percentage (0-100)
        db: Database session

    Returns:
        Updated StrategicGoal object

    Raises:
        HTTPException: If goal not found or progress invalid
    """
    if not (0 <= progress <= 100):
        raise ValidationError(
            code=ErrorCode.INVALID_PARAMETER,
            message="Progress must be between 0 and 100"
        )

    result = await db.execute(select(StrategicGoal).where(StrategicGoal.id == goal_id))
    db_goal = result.scalar_one_or_none()
    if not db_goal:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Strategic goal not found"
        )

    db_goal.progress = progress
    db_goal.updated_at = datetime.now(timezone.utc)

    # Auto-complete goal if progress reaches 100
    if progress == 100 and db_goal.status != GoalStatus.completed:
        db_goal.status = GoalStatus.completed
        db_goal.completed_date = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(db_goal)
    return db_goal


async def update_goal_status(
    goal_id: int,
    status: str,
    db: AsyncSession,
) -> StrategicGoal:
    """Update goal status.

    Args:
        goal_id: ID of goal to update
        status: New status (e.g., 'not_started', 'in_progress', 'on_hold', 'completed')
        db: Database session

    Returns:
        Updated StrategicGoal object

    Raises:
        HTTPException: If goal not found
    """
    result = await db.execute(select(StrategicGoal).where(StrategicGoal.id == goal_id))
    db_goal = result.scalar_one_or_none()
    if not db_goal:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Strategic goal not found"
        )

    db_goal.status = status
    db_goal.updated_at = datetime.now(timezone.utc)

    # Set completion date if status is completed
    if status == GoalStatus.completed and not db_goal.completed_date:
        db_goal.completed_date = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(db_goal)
    return db_goal
