# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Strategic planning - Milestone management endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.user import User
from app.schemas.strategic import (
    MilestoneCreate,
    MilestoneResponse,
    MilestoneUpdate,
    PaginatedMilestoneResponse,
)
from app.services import strategic_service as svc
from ..auth import get_current_user, get_current_user_optional
from ..dependencies import is_staff_or_admin
from .common import require_staff, require_admin

router = APIRouter(prefix="/strategic", tags=["strategic-milestones"])


@router.get("/plans/{plan_id}/milestones", response_model=PaginatedMilestoneResponse)
async def list_milestones(
    plan_id: int,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    include_private: bool = False,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """List milestones for a plan with pagination."""
    is_staff = bool(current_user and is_staff_or_admin(current_user))
    data = await svc.list_milestones(
        db, plan_id,
        page=page, per_page=per_page,
        include_private=include_private, is_staff=is_staff,
    )
    milestones = data["milestones"]
    total = data["total"]

    return PaginatedMilestoneResponse(
        items=[MilestoneResponse.model_validate(m) for m in milestones],
        total=total,
        page=page,
        per_page=per_page,
        total_pages=(total + per_page - 1) // per_page if total > 0 else 0,
    )


@router.post("/plans/{plan_id}/milestones", response_model=MilestoneResponse)
async def create_milestone(
    plan_id: int,
    milestone_data: MilestoneCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a milestone (staff/admin)."""
    await require_staff(current_user)
    return await svc.create_milestone(
        milestone_data.model_dump(), plan_id, current_user.id, db
    )


@router.put("/milestones/{milestone_id}", response_model=MilestoneResponse)
async def update_milestone(
    milestone_id: int,
    milestone_data: MilestoneUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a milestone (staff/admin)."""
    await require_staff(current_user)
    return await svc.update_milestone(
        milestone_id, milestone_data.model_dump(exclude_unset=True), db
    )


@router.delete("/milestones/{milestone_id}")
async def delete_milestone(
    milestone_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a milestone (admin only)."""
    require_admin(current_user)
    await svc.delete_milestone(milestone_id, db)
    return {"message": "Milestone deleted"}
