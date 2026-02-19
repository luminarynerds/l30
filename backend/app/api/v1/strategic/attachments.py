"""Strategic planning - File attachment operations endpoints."""

from typing import List

from fastapi import APIRouter, Depends, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.user import User
from app.schemas.strategic import AttachmentResponse
from app.services import strategic_service as svc
from ..auth import get_current_user
from .common import require_staff

router = APIRouter(tags=["strategic-attachments"])


@router.post("/goals/{goal_id}/attachments", response_model=AttachmentResponse)
async def upload_attachment(
    goal_id: int,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upload an attachment to a goal (staff/admin)."""
    require_staff(current_user)
    content = await file.read()
    attachment = await svc.upload_attachment(
        goal_id, file.filename, file.content_type, content, current_user.id, db
    )
    return AttachmentResponse.model_validate(attachment)


@router.get("/goals/{goal_id}/attachments", response_model=List[AttachmentResponse])
async def list_attachments(
    goal_id: int,
    db: AsyncSession = Depends(get_db),
):
    """List attachments for a goal."""
    attachments = await svc.list_attachments(goal_id, db)
    return [AttachmentResponse.model_validate(a) for a in attachments]


@router.get("/attachments/{attachment_id}", response_model=AttachmentResponse)
async def get_attachment(
    attachment_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get an attachment (staff/admin)."""
    require_staff(current_user)
    return await svc.get_attachment_by_id(attachment_id, db)


@router.delete("/attachments/{attachment_id}")
async def delete_attachment(
    attachment_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete an attachment (staff/admin)."""
    require_staff(current_user)
    await svc.delete_attachment(attachment_id, db)
    return {"message": "Attachment deleted"}
