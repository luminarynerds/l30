"""Strategic planning - plans endpoints."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.pagination import build_paginated_response, calculate_offset
from app.core.shortcuts import get_or_404
from app.models.strategic import GoalStatus, PlanStatus, StrategicPlan
from app.models.user import User
from app.schemas.strategic import (
    PaginatedPlanSummary, PlanCreate, PlanResponse, PlanSummary, PlanUpdate
)
from app.services.strategic_service import (
    create_plan as create_plan_svc,
    update_plan as update_plan_svc,
)
from ..auth import get_current_user, get_current_user_optional
from .common import require_admin

router = APIRouter()


@router.get("/plans/active", response_model=Optional[PlanResponse])
async def get_active_plan(db: AsyncSession = Depends(get_db)):
    """Get the current active strategic plan (public)."""
    result = await db.execute(
        select(StrategicPlan)
        .where(StrategicPlan.status == PlanStatus.ACTIVE)
        .options(selectinload(StrategicPlan.goals))
        .order_by(StrategicPlan.period_start.desc())
        .limit(1)
    )
    plan = result.scalar_one_or_none()
    return plan


@router.get("/plans", response_model=PaginatedPlanSummary)
async def list_plans(
    plan_status: Optional[str] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: AsyncSession = Depends(get_db),
):
    """List all strategic plans with pagination. Public sees only active, staff sees all."""
    query = select(StrategicPlan).options(selectinload(StrategicPlan.goals))
    count_query = select(func.count(StrategicPlan.id))

    # Non-authenticated or regular users only see active plans
    if not current_user or current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN"]:
        query = query.where(StrategicPlan.status == PlanStatus.ACTIVE)
        count_query = count_query.where(StrategicPlan.status == PlanStatus.ACTIVE)
    elif plan_status:
        query = query.where(StrategicPlan.status == plan_status)
        count_query = count_query.where(StrategicPlan.status == plan_status)

    # Get total count
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Apply pagination
    offset = calculate_offset(page, per_page)
    query = query.order_by(StrategicPlan.period_start.desc()).offset(offset).limit(per_page)
    result = await db.execute(query)
    plans = result.scalars().all()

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

    return build_paginated_response(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        response_class=PaginatedPlanSummary,
    )


@router.get("/plans/{plan_id}", response_model=PlanResponse)
async def get_plan(plan_id: int, db: AsyncSession = Depends(get_db)):
    """Get a specific strategic plan with its goals."""
    result = await db.execute(
        select(StrategicPlan)
        .where(StrategicPlan.id == plan_id)
        .options(selectinload(StrategicPlan.goals))
    )
    plan = result.scalar_one_or_none()
    if not plan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found")
    return plan


@router.post("/plans", response_model=PlanResponse)
async def create_plan_endpoint(
    plan_data: PlanCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new strategic plan (admin only)."""
    require_admin(current_user)

    # Delegate to service layer
    plan_data_dict = plan_data.model_dump()
    plan = await create_plan_svc(plan_data_dict, db)

    # Reload with goals relationship
    result = await db.execute(
        select(StrategicPlan)
        .where(StrategicPlan.id == plan.id)
        .options(selectinload(StrategicPlan.goals))
    )
    return result.scalar_one()


@router.put("/plans/{plan_id}", response_model=PlanResponse)
async def update_plan_endpoint(
    plan_id: int,
    plan_data: PlanUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a strategic plan (admin only)."""
    require_admin(current_user)

    # Delegate to service layer
    plan = await update_plan_svc(plan_id, plan_data.model_dump(exclude_unset=True), db)

    # Reload with goals relationship
    result = await db.execute(
        select(StrategicPlan)
        .where(StrategicPlan.id == plan.id)
        .options(selectinload(StrategicPlan.goals))
    )
    return result.scalar_one()


@router.get("/plans/{plan_id}/activate")
@router.post("/plans/{plan_id}/activate")
async def activate_plan(
    plan_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Activate a plan (deactivates any currently active plan)."""
    require_admin(current_user)

    # Deactivate current active plan
    result = await db.execute(
        select(StrategicPlan).where(StrategicPlan.status == PlanStatus.ACTIVE)
    )
    for active_plan in result.scalars().all():
        active_plan.status = PlanStatus.ARCHIVED

    # Activate new plan
    plan = await get_or_404(db, StrategicPlan, plan_id, "Plan not found")

    plan.status = PlanStatus.ACTIVE
    plan.updated_at = datetime.now(timezone.utc)
    await db.commit()

    return {"message": f"Plan '{plan.title}' is now active"}


@router.delete("/plans/{plan_id}")
async def delete_plan(
    plan_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a strategic plan (admin only, cannot delete active plans)."""
    require_admin(current_user)

    plan = await get_or_404(db, StrategicPlan, plan_id, "Plan not found")

    if plan.status == PlanStatus.ACTIVE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot delete active plan. Archive it first."
        )

    await db.delete(plan)
    await db.commit()
    return {"message": "Plan deleted"}
