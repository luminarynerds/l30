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


@router.post("/templates", response_model=SignageTemplateResponse, status_code=status.HTTP_201_CREATED)
async def create_template(
    request: SignageTemplateCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Create a new signage template."""
    service = SignageTemplateService(db)
    template = await service.create_template(
        name=request.name,
        html_template=request.html_template,
        category=request.category,
        is_public=request.is_public,
        css_styles=request.css_styles,
        template_variables=request.template_variables,
        user_id=current_user.id,
    )
    await db.commit()
    return template


@router.get("/templates/{template_id}", response_model=SignageTemplateResponse)
async def get_template(
    template_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a template by ID."""
    service = SignageTemplateService(db)
    template = await service.get_template(template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return template


@router.get("/templates", response_model=dict)
async def list_templates(
    category: Optional[str] = Query(None),
    is_public: Optional[bool] = Query(None),
    limit: int = Query(100, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List templates with optional filtering."""
    service = SignageTemplateService(db)
    templates, total = await service.list_templates(
        category=category,
        is_public=is_public,
        limit=limit,
        offset=offset,
    )
    return {"templates": templates, "total": total, "limit": limit, "offset": offset}


@router.delete("/templates/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_template(
    template_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Delete a template."""
    service = SignageTemplateService(db)
    if not await service.delete_template(template_id):
        raise HTTPException(status_code=404, detail="Template not found")
    await db.commit()


