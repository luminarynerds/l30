# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Strategic planning - Plan CRUD, activation, and status change endpoints."""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.user import User
from app.schemas.strategic import (
    ImportPlanData,
    PaginatedPlanSummary,
    PlanCreate,
    PlanResponse,
    PlanSummary,
    PlanUpdate,
)
from app.services import strategic_service as svc
from ..auth import get_current_user, get_current_user_optional
from ..dependencies import is_staff_or_admin
from .common import require_admin

router = APIRouter(prefix="/strategic", tags=["strategic-plans"])


# ============ Public Endpoints ============


@router.get("/plans/active", response_model=Optional[PlanResponse])
async def get_active_plan(db: AsyncSession = Depends(get_db)):
    """Get the current active strategic plan (public)."""
    plan = await svc.get_active_plan(db)
    if plan is None:
        return None
    return PlanResponse.model_validate(plan)


@router.get("/plans", response_model=PaginatedPlanSummary)
async def list_plans(
    plan_status: Optional[str] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """List all strategic plans with pagination. Public sees only active, staff sees all."""
    is_staff = bool(current_user and is_staff_or_admin(current_user))
    data = await svc.list_plans(
        db, is_staff=is_staff, plan_status=plan_status, page=page, per_page=per_page
    )
    plans = data["plans"]
    total = data["total"]

    items = [
        PlanSummary(
            id=p.id,
            title=p.title,
            status=p.status.value if hasattr(p.status, "value") else p.status,
            period_start=p.period_start,
            period_end=p.period_end,
            goal_count=len(p.goals),
            overall_progress=(
                sum(g.progress for g in p.goals) // len(p.goals) if p.goals else 0
            ),
        )
        for p in plans
    ]

    return PaginatedPlanSummary(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        total_pages=(total + per_page - 1) // per_page if total > 0 else 0,
    )


@router.get("/plans/{plan_id}", response_model=PlanResponse)
async def get_plan(plan_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific strategic plan with its goals."""
    plan = await svc.get_plan_by_id(db, plan_id)
    return PlanResponse.model_validate(plan)


# ============ Admin Endpoints - Plans ============


@router.post("/plans", response_model=PlanResponse)
async def create_plan_endpoint(
    plan_data: PlanCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new strategic plan (admin only)."""
    require_admin(current_user)
    return await svc.create_plan(plan_data.model_dump(), db)


@router.put("/plans/{plan_id}", response_model=PlanResponse)
async def update_plan_endpoint(
    plan_id: int,
    plan_data: PlanUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a strategic plan (admin only)."""
    require_admin(current_user)
    return await svc.update_plan(plan_id, plan_data.model_dump(exclude_unset=True), db)


@router.post("/plans/{plan_id}/activate")
async def activate_plan(
    plan_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Activate a plan (deactivates any currently active plan)."""
    require_admin(current_user)
    title = await svc.activate_plan(plan_id, db)
    return {"message": f"Plan '{title}' is now active"}


@router.delete("/plans/{plan_id}")
async def delete_plan(
    plan_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a strategic plan (admin only, cannot delete active plans)."""
    require_admin(current_user)
    await svc.delete_plan(plan_id, db)
    return {"message": "Plan deleted"}


# ============ Import/Export Endpoints ============


@router.get("/plans/{plan_id}/export")
async def export_plan(
    plan_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export a strategic plan as JSON (admin only)."""
    require_admin(current_user)
    return await svc.export_plan(plan_id, db)


@router.get("/import")
async def get_import(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get information about available data for import."""
    require_admin(current_user)
    return await svc.get_import_info()


@router.post("/import")
async def import_plan(
    plan_data: ImportPlanData,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Import a strategic plan from JSON (admin only)."""
    require_admin(current_user)
    return await svc.import_plan(plan_data.model_dump(), current_user.id, db)
