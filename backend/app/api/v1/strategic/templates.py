# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Strategic planning - Template library operations endpoints."""

from typing import List, Optional

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.user import User
from app.schemas.strategic import TemplateCreate, TemplateResponse, TemplateUpdate
from app.services import strategic_service as svc
from ..auth import get_current_user, get_current_user_optional
from .common import require_admin

router = APIRouter(prefix="/strategic", tags=["strategic-templates"])


@router.get("/templates", response_model=List[TemplateResponse])
async def list_templates(
    category: Optional[str] = None,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """List all goal templates."""
    return await svc.list_templates(db, category=category)


@router.get("/templates/{template_id}", response_model=TemplateResponse)
async def get_template(template_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific goal template."""
    return await svc.get_template_by_id(db, template_id)


@router.post("/templates", response_model=TemplateResponse)
async def create_template(
    template_data: TemplateCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new goal template (admin only)."""
    require_admin(current_user)
    return await svc.create_template(template_data.model_dump(), db)


@router.put("/templates/{template_id}", response_model=TemplateResponse)
async def update_template(
    template_id: int,
    template_data: TemplateUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a goal template (admin only)."""
    require_admin(current_user)
    return await svc.update_template(
        template_id, template_data.model_dump(exclude_unset=True), db
    )


@router.delete("/templates/{template_id}")
async def delete_template(
    template_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a goal template (admin only)."""
    require_admin(current_user)
    await svc.delete_template(template_id, db)
    return {"message": "Template deleted"}


@router.post("/templates/seed")
async def seed_default_templates(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Seed default goal templates (admin only)."""
    require_admin(current_user)
    return await svc.seed_default_templates(db)
