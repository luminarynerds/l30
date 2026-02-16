"""
Staff Training Module API Endpoints

Provides endpoints for:
- Training module management
- Training module retrieval for dynamic forms
"""
from typing import List

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User
from ..dependencies import require_staff

router = APIRouter(prefix="/staff", tags=["staff-training"])


# =============================================================================
# Pydantic Schemas
# =============================================================================


class TrainingModuleOption(BaseModel):
    """Schema for training module dropdown options."""
    id: int
    name: str
    duration_minutes: int


# =============================================================================
# Training Module Endpoints
# =============================================================================


@router.get("/training/modules", response_model=List[TrainingModuleOption])
async def get_training_modules(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """
    Get list of training modules for dynamic form population.

    Returns:
    - id: Module identifier
    - name: Module display name
    - duration_minutes: Module duration
    """
    # Return mock data for now - in production, this would query the database
    modules = [
        TrainingModuleOption(id=1, name="Library System Basics", duration_minutes=60),
        TrainingModuleOption(id=2, name="Patron Services", duration_minutes=90),
        TrainingModuleOption(id=3, name="Circulation Operations", duration_minutes=120),
        TrainingModuleOption(id=4, name="Reference Services", duration_minutes=90),
        TrainingModuleOption(id=5, name="Safety & Emergency Procedures", duration_minutes=45),
        TrainingModuleOption(id=6, name="Cataloging Fundamentals", duration_minutes=120),
        TrainingModuleOption(id=7, name="Technology Support", duration_minutes=75),
        TrainingModuleOption(id=8, name="Community Engagement", duration_minutes=60),
    ]

    return modules
