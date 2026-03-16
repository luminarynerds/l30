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





async def update_milestone(
    milestone_id: int, milestone_data: dict, db: AsyncSession
) -> StrategicMilestone:
    """Update an existing milestone."""
    result = await db.execute(
        select(StrategicMilestone).where(StrategicMilestone.id == milestone_id)
    )
    milestone = result.scalar_one_or_none()
    if not milestone:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Milestone not found",
        )

    for key, value in milestone_data.items():
        setattr(milestone, key, value)
    milestone.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(milestone)
    return milestone


async def delete_milestone(milestone_id: int, db: AsyncSession) -> None:
    """Delete a milestone."""
    result = await db.execute(
        select(StrategicMilestone).where(StrategicMilestone.id == milestone_id)
    )
    milestone = result.scalar_one_or_none()
    if not milestone:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Milestone not found",
        )
    await db.delete(milestone)
    await db.commit()


# ---------------------------------------------------------------------------
# Template operations
# ---------------------------------------------------------------------------


async def list_templates(
    db: AsyncSession, *, category: Optional[str] = None
) -> List[StrategicGoalTemplate]:
    """List goal templates, optionally filtered by category."""
    query = select(StrategicGoalTemplate)
    if category:
        query = query.where(StrategicGoalTemplate.category == category)
    query = query.order_by(StrategicGoalTemplate.name)
    result = await db.execute(query)
    return list(result.scalars().all())


async def get_template_by_id(
    db: AsyncSession, template_id: int
) -> StrategicGoalTemplate:
    """Get a template by ID or raise 404."""
    result = await db.execute(
        select(StrategicGoalTemplate).where(
            StrategicGoalTemplate.id == template_id
        )
    )
    template = result.scalar_one_or_none()
    if not template:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Template not found",
        )
    return template


async def create_template(
    template_data: dict, db: AsyncSession
) -> StrategicGoalTemplate:
    """Create a new goal template."""
    template = StrategicGoalTemplate(**template_data)
    db.add(template)
    await db.commit()
    await db.refresh(template)
    return template


async def update_template(
    template_id: int, template_data: dict, db: AsyncSession
) -> StrategicGoalTemplate:
    """Update an existing goal template."""
    template = await get_template_by_id(db, template_id)
    for key, value in template_data.items():
        setattr(template, key, value)
    await db.commit()
    await db.refresh(template)
    return template


async def delete_template(template_id: int, db: AsyncSession) -> None:
    """Delete a goal template."""
    template = await get_template_by_id(db, template_id)
    await db.delete(template)
    await db.commit()


async def seed_default_templates(db: AsyncSession) -> dict:
    """Seed the default set of library goal templates.

    Skips templates that already exist (matched by name).
    """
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
