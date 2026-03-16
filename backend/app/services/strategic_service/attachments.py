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



    return comment


async def delete_comment(
    comment_id: int, user_id: int, is_admin: bool, db: AsyncSession
) -> None:
    """Delete a comment. Owner or admin may delete."""
    result = await db.execute(
        select(StrategicComment).where(StrategicComment.id == comment_id)
    )
    comment = result.scalar_one_or_none()
    if not comment:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Comment not found",
        )

    if comment.user_id != user_id and not is_admin:
        raise ValidationError(
            code=ErrorCode.INVALID_PARAMETER,
            message="Only the comment owner or admin can delete this comment",
        )

    await db.delete(comment)
    await db.commit()


# ---------------------------------------------------------------------------
# Notification operations
# ---------------------------------------------------------------------------


async def list_notifications(
    user_id: int,
    db: AsyncSession,
    *,
    page: int = 1,
    per_page: int = 20,
    unread_only: bool = False,
) -> List[StrategicNotification]:
    """List notifications for a user with pagination."""
    query = select(StrategicNotification).where(
        StrategicNotification.user_id == user_id
    )
    if unread_only:
        query = query.where(StrategicNotification.is_read == False)  # noqa: E712

    offset = (page - 1) * per_page
    query = (
        query.order_by(StrategicNotification.created_at.desc())
        .offset(offset)
        .limit(per_page)
    )
    result = await db.execute(query)
    return list(result.scalars().all())


async def mark_notification_read(
    notification_id: int, user_id: int, db: AsyncSession
) -> None:
    """Mark a single notification as read."""
    result = await db.execute(
        select(StrategicNotification).where(
            StrategicNotification.id == notification_id,
            StrategicNotification.user_id == user_id,
        )
    )
    notification = result.scalar_one_or_none()
    if not notification:
        raise ResourceNotFoundError(
            code=ErrorCode.RESOURCE_NOT_FOUND,
            message="Notification not found",
        )
    notification.is_read = True
    await db.commit()


async def mark_all_notifications_read(
    user_id: int, db: AsyncSession
) -> int:
    """Mark all unread notifications as read. Returns the count marked."""
    result = await db.execute(
        select(StrategicNotification).where(
            StrategicNotification.user_id == user_id,
            StrategicNotification.is_read == False,  # noqa: E712
        )
    )
    notifications = result.scalars().all()
    count = 0
    for n in notifications:
        n.is_read = True
        count += 1
    await db.commit()
    return count


async def get_unread_notification_count(
    user_id: int, db: AsyncSession
) -> int:
    """Get the count of unread notifications for a user."""
    result = await db.execute(
        select(func.count(StrategicNotification.id)).where(
            StrategicNotification.user_id == user_id,
            StrategicNotification.is_read == False,  # noqa: E712
        )
    )
    return result.scalar() or 0


# ---------------------------------------------------------------------------
# Attachment operations
# ---------------------------------------------------------------------------


async def upload_attachment(
    goal_id: int,
    filename: Optional[str],
    content_type: Optional[str],
    content: bytes,
    user_id: int,
