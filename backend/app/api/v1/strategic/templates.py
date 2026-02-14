"""Strategic planning - Templates endpoints."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.pagination import build_paginated_response, calculate_offset
from app.core.shortcuts import get_or_404
from app.models.strategic import (GoalStatus, PlanStatus, StrategicAttachment,
                                 StrategicComment, StrategicGoal,
                                 StrategicGoalTemplate, StrategicMilestone,
                                 StrategicNotification, StrategicPlan)
from app.models.user import User
from app.schemas.strategic import (
    TemplateCreate, TemplateResponse, TemplateUpdate
)
from app.services.strategic_service import (
    create_plan as create_plan_svc,
    update_plan as update_plan_svc,
    create_goal as create_goal_svc,
    update_goal as update_goal_svc,
    create_milestone as create_milestone_svc,
    update_goal_progress,
    update_goal_status,
)
from app.core.datetime_utils import utc_now
from ..auth import get_current_user, get_current_user_optional
from .common import require_staff, require_admin

router = APIRouter()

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


@router.get("/templates/seed")
@router.post("/templates/seed")
async def seed_default_templates(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Seed default goal templates (admin only)."""
    require_admin(current_user)

    default_templates = [
        {
            "name": "Increase Library Card Registration",
            "description": "A goal focused on growing the number of library card holders in the community through outreach, partnerships, and promotional campaigns.",
            "category": "Community",
            "suggested_timeline_months": 12,
            "default_metrics": [
                {"name": "New registrations", "unit": "cards", "target_placeholder": "1000"},
                {"name": "Outreach events held", "unit": "events", "target_placeholder": "12"},
                {"name": "Partner organizations", "unit": "partners", "target_placeholder": "5"},
            ],
            "is_system_template": True,
        },
        {
            "name": "Expand Digital Collection",
            "description": "Enhance the library's digital offerings including e-books, audiobooks, streaming services, and online databases to meet patron demand.",
            "category": "Technology",
            "suggested_timeline_months": 18,
            "default_metrics": [
                {"name": "Digital titles added", "unit": "titles", "target_placeholder": "5000"},
                {"name": "Digital circulation increase", "unit": "%", "target_placeholder": "25"},
                {"name": "New digital services", "unit": "services", "target_placeholder": "3"},
            ],
            "is_system_template": True,
        },
        {
            "name": "Launch New Program",
            "description": "Develop and launch a new library program to serve community needs, including planning, piloting, and full implementation.",
            "category": "Programming",
            "suggested_timeline_months": 6,
            "default_metrics": [
                {"name": "Program sessions held", "unit": "sessions", "target_placeholder": "24"},
                {"name": "Participants reached", "unit": "people", "target_placeholder": "200"},
                {"name": "Satisfaction rating", "unit": "%", "target_placeholder": "90"},
            ],
            "is_system_template": True,
        },
        {
            "name": "Improve Facility",
            "description": "Upgrade library facilities to better serve patrons, including renovations, accessibility improvements, and new amenities.",
            "category": "Facilities",
            "suggested_timeline_months": 24,
            "default_metrics": [
                {"name": "Square footage improved", "unit": "sq ft", "target_placeholder": "1000"},
                {"name": "ADA compliance items", "unit": "items", "target_placeholder": "10"},
                {"name": "Patron satisfaction", "unit": "%", "target_placeholder": "85"},
            ],
            "is_system_template": True,
        },
        {
            "name": "Staff Training Initiative",
            "description": "Comprehensive staff development program to enhance skills, knowledge, and service quality across all departments.",
            "category": "Staff Development",
            "suggested_timeline_months": 12,
            "default_metrics": [
                {"name": "Training hours per staff", "unit": "hours", "target_placeholder": "40"},
                {"name": "Staff completing program", "unit": "%", "target_placeholder": "100"},
                {"name": "New certifications earned", "unit": "certifications", "target_placeholder": "15"},
            ],
            "is_system_template": True,
        },
    ]

    created_count = 0
    for template_data in default_templates:
        # Check if template with same name already exists
        result = await db.execute(
            select(StrategicGoalTemplate).where(
                StrategicGoalTemplate.name == template_data["name"]
            )
        )
        existing = result.scalar_one_or_none()
        if not existing:
            template = StrategicGoalTemplate(**template_data)
            db.add(template)
            created_count += 1

    await db.commit()
    return {
        "message": f"Seeded {created_count} default templates",
        "total_templates": len(default_templates),
        "created": created_count,
        "skipped": len(default_templates) - created_count,
    }
