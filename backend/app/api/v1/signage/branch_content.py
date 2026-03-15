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


@router.post("/branch-content", response_model=SignageBranchContentResponse, status_code=status.HTTP_201_CREATED)
async def create_branch_content(
    request: SignageBranchContentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Create a branch-specific content override."""
    service = SignageBranchContentService(db)
    branch_content = await service.create_branch_content(
        branch_id=request.branch_id,
        content_id=request.content_id,
        override_content=request.override_content,
        is_localized=request.is_localized,
        display_priority=request.display_priority,
        user_id=current_user.id,
    )
    await db.commit()
    return branch_content


@router.get("/branch-content/{branch_content_id}", response_model=SignageBranchContentResponse)
async def get_branch_content(
    branch_content_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get branch content by ID."""
    service = SignageBranchContentService(db)
    branch_content = await service.get_branch_content(branch_content_id)
    if not branch_content:
        raise HTTPException(status_code=404, detail="Branch content not found")
    return branch_content


@router.get("/branch-content", response_model=dict)
async def list_branch_content(
    branch_id: Optional[int] = Query(None),
    content_id: Optional[int] = Query(None),
    is_active: Optional[bool] = Query(None),
    limit: int = Query(100, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List branch content with optional filtering."""
    service = SignageBranchContentService(db)
    items, total = await service.list_branch_content(
        branch_id=branch_id,
        content_id=content_id,
        is_active=is_active,
        limit=limit,
        offset=offset,
    )
    return {"branch_content": items, "total": total, "limit": limit, "offset": offset}


@router.get("/branches/{branch_id}/content", response_model=dict)
async def get_content_for_branch(
    branch_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all active content overrides for a branch."""
    service = SignageBranchContentService(db)
    items = await service.get_content_for_branch(branch_id)
    return {"branch_id": branch_id, "content": items}


@router.put("/branch-content/{branch_content_id}", response_model=SignageBranchContentResponse)
async def update_branch_content(
    branch_content_id: int,
    request: SignageBranchContentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Update branch content."""
    service = SignageBranchContentService(db)
    updates = {k: v for k, v in request.dict().items() if v is not None}
    branch_content = await service.update_branch_content(branch_content_id, **updates)
    if not branch_content:
        raise HTTPException(status_code=404, detail="Branch content not found")
    await db.commit()
    return branch_content


@router.delete("/branch-content/{branch_content_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_branch_content(
    branch_content_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Delete branch content override."""
    service = SignageBranchContentService(db)
    if not await service.delete_branch_content(branch_content_id):
        raise HTTPException(status_code=404, detail="Branch content not found")
    await db.commit()
