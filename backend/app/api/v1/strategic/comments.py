"""Strategic planning - Comments endpoints."""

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
    CommentCreate, CommentResponse, CommentUpdate, CommentUserInfo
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
