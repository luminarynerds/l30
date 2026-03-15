from typing import Optional, List
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel, Field
from ....core.database import get_db
from ....models import User
from ..dependencies import get_current_user, require_staff, require_admin, require_director
from ....services.signage_service import *

router = APIRouter()

from .common import *

# ============================================================================


@router.post("/content", response_model=SignageContentResponse, status_code=status.HTTP_201_CREATED)
async def create_content(
    request: SignageContentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Create new signage content."""
    service = SignageContentService(db)
    content = await service.create_content(
        title=request.title,
        content_type=request.content_type,
        description=request.description,
        branch_id=request.branch_id,
        template_id=request.template_id,
        html_content=request.html_content,
        image_url=request.image_url,
        video_url=request.video_url,
        live_data_source=request.live_data_source,
        display_duration_seconds=request.display_duration_seconds,
        transition_effect=request.transition_effect,
        user_id=current_user.id,
    )
    await db.commit()
    return content


@router.get("/content/{content_id}", response_model=SignageContentResponse)
async def get_content(
    content_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get content by ID."""
    service = SignageContentService(db)
    content = await service.get_content(content_id)
    if not content:
        raise HTTPException(status_code=404, detail="Content not found")
    return content


@router.get("/content", response_model=dict)
async def list_content(
    approval_status: Optional[str] = Query(None),
    content_type: Optional[str] = Query(None),
    branch_id: Optional[int] = Query(None),
    limit: int = Query(100, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List signage content with optional filtering."""
    service = SignageContentService(db)
    content, total = await service.list_content(
        approval_status=approval_status,
        content_type=content_type,
        branch_id=branch_id,
        limit=limit,
        offset=offset,
    )
    return {"content": content, "total": total, "limit": limit, "offset": offset}


@router.put("/content/{content_id}", response_model=SignageContentResponse)
async def update_content(
    content_id: int,
    request: SignageContentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Update content (draft only)."""
    service = SignageContentService(db)
    updates = {k: v for k, v in request.dict().items() if v is not None}
    content = await service.update_content(content_id, **updates)
    if not content:
        raise HTTPException(
            status_code=400,
            detail="Content not found or not in draft status",
        )
    await db.commit()
    return content


@router.post("/content/{content_id}/submit-for-approval", response_model=SignageContentResponse)
async def submit_for_approval(
    content_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Submit content for approval workflow."""
    service = SignageContentService(db)
    content = await service.submit_for_approval(content_id)
    if not content:
        raise HTTPException(
            status_code=400,
            detail="Content not found or not in draft status",
        )
    await db.commit()
    return content


@router.post("/content/{content_id}/approve", response_model=SignageContentResponse)
async def approve_content(
    content_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_director),
):
    """Approve content for display."""
    service = SignageContentService(db)
    content = await service.approve_content(content_id, current_user.id)
    if not content:
        raise HTTPException(status_code=404, detail="Content not found")
    await db.commit()
    return content


@router.post("/content/{content_id}/reject", response_model=SignageContentResponse)
async def reject_content(
    content_id: int,
    reason: str = Query(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_director),
):
    """Reject content with reason."""
    service = SignageContentService(db)
    content = await service.reject_content(content_id, current_user.id, reason)
    if not content:
        raise HTTPException(status_code=404, detail="Content not found")
    await db.commit()
    return content


@router.delete("/content/{content_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_content(
    content_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Delete content (unscheduled only)."""
    service = SignageContentService(db)
    if not await service.delete_content(content_id):
        raise HTTPException(
            status_code=400,
            detail="Content not found or is scheduled",
        )
    await db.commit()


