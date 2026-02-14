"""Strategic planning - Notifications endpoints."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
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
    NotificationResponse, UnreadCountResponse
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

async def list_notifications(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    unread_only: bool = False,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List user's notifications."""
    query = select(StrategicNotification).where(StrategicNotification.user_id == current_user.id)

    if unread_only:
        query = query.where(StrategicNotification.is_read == False)

    # Apply pagination
    offset = (page - 1) * per_page
    query = query.order_by(StrategicNotification.created_at.desc()).offset(offset).limit(per_page)

    result = await db.execute(query)
    notifications = result.scalars().all()

    return [NotificationResponse.model_validate(n) for n in notifications]


@router.get("/notifications/{notification_id}/read")
@router.put("/notifications/{notification_id}/read")
async def mark_notification_read(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark a notification as read."""
    result = await db.execute(
        select(StrategicNotification).where(
            StrategicNotification.id == notification_id,
            StrategicNotification.user_id == current_user.id
        )
    )
    notification = result.scalar_one_or_none()
    if not notification:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")

    notification.is_read = True
    await db.commit()
    return {"message": "Notification marked as read"}


@router.get("/notifications/mark-all-read")
@router.post("/notifications/mark-all-read")
async def mark_all_notifications_read(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mark all user's notifications as read."""
    result = await db.execute(
        select(StrategicNotification).where(
            StrategicNotification.user_id == current_user.id,
            StrategicNotification.is_read == False
        )
    )
    notifications = result.scalars().all()

    count = 0
    for n in notifications:
        n.is_read = True
        count += 1

    await db.commit()
    return {"message": f"Marked {count} notifications as read", "count": count}


@router.get("/notifications/unread-count", response_model=UnreadCountResponse)
async def get_unread_notification_count(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get count of unread notifications."""
    result = await db.execute(
        select(func.count(StrategicNotification.id)).where(
            StrategicNotification.user_id == current_user.id,
            StrategicNotification.is_read == False
        )
    )
    count = result.scalar() or 0
    return UnreadCountResponse(unread_count=count)
