"""
Staff Training Modules API Endpoints

This module provides endpoints for retrieving dynamic training module options.
"""

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.rate_limit import limiter
from ....models.onboarding import TrainingModule
from ..dependencies import require_staff

router = APIRouter(prefix="/staff/training", tags=["staff-training"])


# =============================================================================
# Pydantic Schemas
# =============================================================================


class TrainingModuleResponse(BaseModel):
    """Response schema for training module data."""
    id: int
    title: str
    duration_minutes: int
    category: str | None = None

    class Config:
        from_attributes = True


# =============================================================================
# Endpoints
# =============================================================================


@router.get("/modules", response_model=list[TrainingModuleResponse])
@limiter.limit("60/minute")
async def get_training_modules(
    request: Request,
    staff_user = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get all available training modules for form population.

    Returns a list of training modules that can be assigned to staff members.
    Modules are ordered by their configured order, then by title.
    """
    result = await db.execute(
        select(TrainingModule)
        .order_by(TrainingModule.order.asc().nullslast(), TrainingModule.title)
    )
    modules = result.scalars().all()

    return [
        TrainingModuleResponse(
            id=module.id,
            title=module.title,
            duration_minutes=module.duration_minutes,
            category=module.category,
        )
        for module in modules
    ]
