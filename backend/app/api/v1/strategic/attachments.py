"""Strategic planning - Attachments endpoints."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status, UploadFile, File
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
    AttachmentResponse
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

async def upload_attachment(
    goal_id: int,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upload an attachment to a goal (staff/admin)."""
    require_staff(current_user)

    # Verify goal exists
    result = await db.execute(select(StrategicGoal).where(StrategicGoal.id == goal_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found")

    # Validate file size (max 10MB)
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File too large. Maximum size is 10MB.")

    # Create upload directory if it doesn't exist
    os.makedirs(UPLOAD_DIR, exist_ok=True)

    # Generate unique filename
    file_ext = os.path.splitext(file.filename)[1] if file.filename else ""
    unique_filename = f"{uuid.uuid4()}{file_ext}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)

    # Save file
    with open(file_path, "wb") as f:
        f.write(content)

    # Create attachment record
    attachment = StrategicAttachment(
        goal_id=goal_id,
        filename=file.filename or unique_filename,
        file_url=f"/uploads/strategic/{unique_filename}",
        file_type=file.content_type,
        file_size=len(content),
        uploaded_by_id=current_user.id,
    )
    db.add(attachment)
    await db.commit()
    await db.refresh(attachment)

    return AttachmentResponse.model_validate(attachment)


@router.get("/goals/{goal_id}/attachments", response_model=List[AttachmentResponse])
async def list_attachments(
    goal_id: int,
    db: AsyncSession = Depends(get_db),
):
    """List attachments for a goal."""
    # Verify goal exists
    result = await db.execute(select(StrategicGoal).where(StrategicGoal.id == goal_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found")

    result = await db.execute(
        select(StrategicAttachment)
        .where(StrategicAttachment.goal_id == goal_id)
        .order_by(StrategicAttachment.created_at.desc())
    )
    attachments = result.scalars().all()

    return [AttachmentResponse.model_validate(a) for a in attachments]


@router.get("/attachments/{attachment_id}", response_model=AttachmentResponse)
async def get_attachment(
    attachment_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get an attachment (staff/admin)."""
    require_staff(current_user)

    attachment = await get_or_404(db, StrategicAttachment, attachment_id, "Attachment not found")

    return attachment


@router.delete("/attachments/{attachment_id}")
async def delete_attachment(
    attachment_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete an attachment (staff/admin)."""
    require_staff(current_user)

    attachment = await get_or_404(db, StrategicAttachment, attachment_id, "Attachment not found")

    # Try to delete the file from disk
    try:
        file_path = os.path.join(UPLOAD_DIR, os.path.basename(attachment.file_url))
        if os.path.exists(file_path):
            os.remove(file_path)
    except Exception:
        pass  # Continue even if file deletion fails

    await db.delete(attachment)
    await db.commit()
    return {"message": "Attachment deleted"}
