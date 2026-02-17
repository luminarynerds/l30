"""Strategic planning - Template library operations endpoints."""

from typing import List, Optional

from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.shortcuts import get_or_404
from app.models.strategic import StrategicGoalTemplate
from app.models.user import User
from app.schemas.strategic import TemplateCreate, TemplateResponse, TemplateUpdate
from ..auth import get_current_user, get_current_user_optional
from .common import require_admin

router = APIRouter(tags=["strategic-templates"])


@router.get("/templates", response_model=List[TemplateResponse])
async def list_templates(
    category: Optional[str] = None,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """List all goal templates."""
    query = select(StrategicGoalTemplate)
    if category:
        query = query.where(StrategicGoalTemplate.category == category)
    query = query.order_by(StrategicGoalTemplate.name)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/templates/{template_id}", response_model=TemplateResponse)
async def get_template(template_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific goal template."""
    template = await get_or_404(db, StrategicGoalTemplate, template_id, "Template not found")
    return template


@router.post("/templates", response_model=TemplateResponse)
async def create_template(
    template_data: TemplateCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new goal template (admin only)."""
    require_admin(current_user)

    template = StrategicGoalTemplate(**template_data.model_dump())
    db.add(template)
    await db.commit()
    await db.refresh(template)
    return template


@router.put("/templates/{template_id}", response_model=TemplateResponse)
async def update_template(
    template_id: int,
    template_data: TemplateUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a goal template (admin only)."""
    require_admin(current_user)

    template = await get_or_404(db, StrategicGoalTemplate, template_id, "Template not found")

    update_data = template_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(template, field, value)

    await db.commit()
    await db.refresh(template)
    return template


@router.delete("/templates/{template_id}")
async def delete_template(
    template_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a goal template (admin only)."""
    require_admin(current_user)

    template = await get_or_404(db, StrategicGoalTemplate, template_id, "Template not found")

    await db.delete(template)
    await db.commit()
    return {"message": "Template deleted"}


