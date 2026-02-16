"""Strategic planning - Comments, notifications, and sharing endpoints."""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.shortcuts import get_or_404
from app.core.datetime_utils import utc_now
from app.models.strategic import StrategicComment, StrategicGoal, StrategicNotification
from app.models.user import User
from app.schemas.strategic import (
    CommentCreate, CommentResponse, CommentUpdate, CommentUserInfo,
    NotificationResponse, UnreadCountResponse,
)
from ..auth import get_current_user, get_current_user_optional
from .common import require_staff, require_admin

router = APIRouter(tags=["strategic-collaboration"])


# ============ Comment Endpoints ============


@router.post("/goals/{goal_id}/comments", response_model=CommentResponse)
async def create_comment(
    goal_id: int,
    comment_data: CommentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a comment on a goal (authenticated users)."""
    # Verify goal exists
    goal = await get_or_404(db, StrategicGoal, goal_id, "Goal not found")

    # If parent_id is provided, verify parent comment exists and belongs to the same goal
    if comment_data.parent_id:
        parent_result = await db.execute(
            select(StrategicComment).where(
                StrategicComment.id == comment_data.parent_id,
                StrategicComment.goal_id == goal_id
            )
        )
        if not parent_result.scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parent comment not found")

    comment = StrategicComment(
        goal_id=goal_id,
        user_id=current_user.id,
        content=comment_data.content,
        parent_id=comment_data.parent_id,
    )
    db.add(comment)
    await db.commit()
    await db.refresh(comment)

    return CommentResponse(
        id=comment.id,
        goal_id=comment.goal_id,
        user_id=comment.user_id,
        content=comment.content,
        parent_id=comment.parent_id,
        created_at=comment.created_at,
        updated_at=comment.updated_at,
        user=CommentUserInfo(id=current_user.id, email=current_user.email, name=getattr(current_user, 'name', None)),
        replies=[],
    )


@router.get("/goals/{goal_id}/comments", response_model=List[CommentResponse])
async def list_comments(
    goal_id: int,
    db: AsyncSession = Depends(get_db),
):
    """List comments for a goal with nested replies."""
    # Verify goal exists
    result = await db.execute(select(StrategicGoal).where(StrategicGoal.id == goal_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found")

    # Get all comments for the goal with user info
    result = await db.execute(
        select(StrategicComment)
        .where(StrategicComment.goal_id == goal_id)
        .options(selectinload(StrategicComment.user))
        .order_by(StrategicComment.created_at)
    )
    all_comments = result.scalars().all()

    # Build a map of comments by id
    comment_map = {}
    for c in all_comments:
        comment_map[c.id] = {
            "id": c.id,
            "goal_id": c.goal_id,
            "user_id": c.user_id,
            "content": c.content,
            "parent_id": c.parent_id,
            "created_at": c.created_at,
            "updated_at": c.updated_at,
            "user": CommentUserInfo(id=c.user.id, email=c.user.email, name=getattr(c.user, 'name', None)) if c.user else None,
            "replies": [],
        }

    # Build tree structure
    root_comments = []
    for c in all_comments:
        if c.parent_id and c.parent_id in comment_map:
            comment_map[c.parent_id]["replies"].append(comment_map[c.id])
        else:
            root_comments.append(comment_map[c.id])

    return [CommentResponse(**c) for c in root_comments]


@router.get("/comments/{comment_id}", response_model=CommentResponse)
async def get_comment(
    comment_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific comment with replies."""
    result = await db.execute(
        select(StrategicComment)
        .where(StrategicComment.id == comment_id)
        .options(selectinload(StrategicComment.user))
    )
    comment = result.scalar_one_or_none()

    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")

    # Get all replies for this comment
    replies_result = await db.execute(
        select(StrategicComment)
        .where(StrategicComment.parent_id == comment_id)
        .options(selectinload(StrategicComment.user))
        .order_by(StrategicComment.created_at)
    )
    replies = replies_result.scalars().all()

    return CommentResponse(
        id=comment.id,
        goal_id=comment.goal_id,
        user_id=comment.user_id,
        content=comment.content,
        parent_id=comment.parent_id,
        created_at=comment.created_at,
        updated_at=comment.updated_at,
        user=CommentUserInfo(id=comment.user.id, email=comment.user.email, name=getattr(comment.user, 'name', None)) if comment.user else None,
        replies=[
            CommentResponse(
                id=r.id,
                goal_id=r.goal_id,
                user_id=r.user_id,
                content=r.content,
                parent_id=r.parent_id,
                created_at=r.created_at,
                updated_at=r.updated_at,
                user=CommentUserInfo(id=r.user.id, email=r.user.email, name=getattr(r.user, 'name', None)) if r.user else None,
                replies=[]
            )
            for r in replies
        ]
    )


@router.put("/comments/{comment_id}", response_model=CommentResponse)
async def update_comment(
    comment_id: int,
    comment_data: CommentUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a comment (owner only)."""
    result = await db.execute(
        select(StrategicComment)
        .where(StrategicComment.id == comment_id)
        .options(selectinload(StrategicComment.user))
    )
    comment = result.scalar_one_or_none()
    if not comment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comment not found")

    # Only owner can update
    if comment.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the comment owner can update this comment")

    comment.content = comment_data.content
    comment.updated_at = utc_now()
    await db.commit()
    await db.refresh(comment)

    return CommentResponse(
        id=comment.id,
        goal_id=comment.goal_id,
        user_id=comment.user_id,
        content=comment.content,
        parent_id=comment.parent_id,
        created_at=comment.created_at,
        updated_at=comment.updated_at,
        user=CommentUserInfo(id=comment.user.id, email=comment.user.email, name=getattr(comment.user, 'name', None)) if comment.user else None,
        replies=[],
    )


@router.delete("/comments/{comment_id}")
async def delete_comment(
    comment_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a comment (owner or admin)."""
    comment = await get_or_404(db, StrategicComment, comment_id, "Comment not found")

    # Only owner or admin can delete
    if comment.user_id != current_user.id and current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the comment owner or admin can delete this comment")

    await db.delete(comment)
    await db.commit()
    return {"message": "Comment deleted"}


# ============ Notification Endpoints ============


@router.get("/notifications", response_model=List[NotificationResponse])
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
