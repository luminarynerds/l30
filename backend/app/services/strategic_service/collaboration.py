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
    for tpl_data in default_templates:
        result = await db.execute(
            select(StrategicGoalTemplate).where(
                StrategicGoalTemplate.name == tpl_data["name"]
            )
        )
        if not result.scalar_one_or_none():
            db.add(StrategicGoalTemplate(**tpl_data))
            created_count += 1

    await db.commit()
    return {
        "message": f"Seeded {created_count} default templates",
        "total_templates": len(default_templates),
        "created": created_count,
        "skipped": len(default_templates) - created_count,
    }


# ---------------------------------------------------------------------------
# Comment operations
# ---------------------------------------------------------------------------


async def create_comment(
    goal_id: int,
    user_id: int,
    content: str,
    parent_id: Optional[int],
    db: AsyncSession,
) -> StrategicComment:
    """Create a comment on a goal.

    Validates the goal exists and that the parent comment (if any) belongs to
    the same goal.
    """
    await get_goal_by_id(db, goal_id)

    if parent_id:
        parent_result = await db.execute(
            select(StrategicComment).where(
                StrategicComment.id == parent_id,
                StrategicComment.goal_id == goal_id,
            )
        )
        if not parent_result.scalar_one_or_none():
            raise ResourceNotFoundError(
                code=ErrorCode.RESOURCE_NOT_FOUND,
                message="Parent comment not found",
            )

    comment = StrategicComment(
        goal_id=goal_id,
        user_id=user_id,
        content=content,
        parent_id=parent_id,
    )
    db.add(comment)
    await db.commit()
    await db.refresh(comment)
    return comment


async def list_comments(
    goal_id: int, db: AsyncSession
) -> List[Dict[str, Any]]:
    """List comments for a goal with nested replies.

    Returns a tree of root comments with their replies attached.
    """
    # Verify goal exists
    goal_result = await db.execute(
        select(StrategicGoal).where(StrategicGoal.id == goal_id)
    )
    if not goal_result.scalar_one_or_none():
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Goal not found",
        )

    result = await db.execute(
        select(StrategicComment)
        .where(StrategicComment.goal_id == goal_id)
        .options(selectinload(StrategicComment.user))
        .order_by(StrategicComment.created_at)
    )
    all_comments = result.scalars().all()

    comment_map: Dict[int, dict] = {}
    for c in all_comments:
        comment_map[c.id] = {
            "id": c.id,
            "goal_id": c.goal_id,
            "user_id": c.user_id,
            "content": c.content,
            "parent_id": c.parent_id,
            "created_at": c.created_at,
            "updated_at": c.updated_at,
            "user": c.user,
            "replies": [],
        }

    root_comments: List[dict] = []
    for c in all_comments:
        if c.parent_id and c.parent_id in comment_map:
            comment_map[c.parent_id]["replies"].append(comment_map[c.id])
        else:
            root_comments.append(comment_map[c.id])

    return root_comments


async def get_comment_by_id(
    comment_id: int, db: AsyncSession
) -> Tuple[StrategicComment, List[StrategicComment]]:
    """Get a comment with its replies.

    Returns (comment, replies).
    """
    result = await db.execute(
        select(StrategicComment)
        .where(StrategicComment.id == comment_id)
        .options(selectinload(StrategicComment.user))
    )
    comment = result.scalar_one_or_none()
    if not comment:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Comment not found",
        )

    replies_result = await db.execute(
        select(StrategicComment)
        .where(StrategicComment.parent_id == comment_id)
        .options(selectinload(StrategicComment.user))
        .order_by(StrategicComment.created_at)
    )
    replies = list(replies_result.scalars().all())
    return comment, replies


async def update_comment(
    comment_id: int, content: str, user_id: int, db: AsyncSession
) -> StrategicComment:
    """Update a comment. Only the owner may update."""
    result = await db.execute(
        select(StrategicComment)
        .where(StrategicComment.id == comment_id)
        .options(selectinload(StrategicComment.user))
    )
    comment = result.scalar_one_or_none()
    if not comment:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Comment not found",
        )

    if comment.user_id != user_id:
        raise ValidationError(
            code=ErrorCode.INVALID_PARAMETER,
            message="Only the comment owner can update this comment",
        )

    comment.content = content
    comment.updated_at = utc_now()
    await db.commit()
    await db.refresh(comment)
