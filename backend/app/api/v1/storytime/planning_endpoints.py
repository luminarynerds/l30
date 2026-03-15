"""
API endpoints for storytime program management.

Provides endpoints for:
- Storytime series management
- Session scheduling
- Attendance tracking
- Theme and book management
- Craft supply planning
- Caregiver communication
- Sub leader scheduling
- Annual planning
"""

from datetime import datetime, date, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ..dependencies import get_current_user
from ....models import (
    User, StorytimeSeries, StorytimeSession, StorytimeAttendance, RepeatAttendee,
    StorytimeTheme, StorytimeBook, StorytimeSong, StorytimeRhyme, StorytimeCraft,
    CraftSupplyInventory, CaregiverContact, CaregiverCommunication,
    StorytimeSubLeader, SubLeaderAssignment, StorytimeAnnualPlan,
    StorytimeMonthlyPlan, WeatherAlert
)
from ....schemas import (
    StorytimeSeriesCreate, StorytimeSeriesUpdate, StorytimeSeriesResponse,
    StorytimeSessionCreate, StorytimeSessionUpdate, StorytimeSessionResponse,
    StorytimeAttendanceCreate, StorytimeAttendanceResponse,
    StorytimeThemeCreate, StorytimeThemeUpdate, StorytimeThemeResponse,
    StorytimeBookCreate, StorytimeBookUpdate, StorytimeBookResponse,
    StorytimeSongCreate, StorytimeSongResponse,
    StorytimeRhymeCreate, StorytimeRhymeResponse,
    StorytimeCraftCreate, StorytimeCraftResponse,
    CraftSupplyInventoryCreate, CraftSupplyInventoryResponse,
    CaregiverContactCreate, CaregiverContactUpdate, CaregiverContactResponse,
    CaregiverCommunicationCreate, CaregiverCommunicationResponse,
    StorytimeSubLeaderCreate, StorytimeSubLeaderUpdate, StorytimeSubLeaderResponse,
    SubLeaderAssignmentCreate, SubLeaderAssignmentResponse,
    StorytimeAnnualPlanCreate, StorytimeAnnualPlanResponse,
    StorytimeMonthlyPlanCreate, StorytimeMonthlyPlanResponse,
    WeatherAlertCreate, WeatherAlertResponse, WeatherCancellationApplyRequest,
    RepeatAttendeeResponse,
)


router = APIRouter()

from .common import *


@router.post("/annual-plans", response_model=StorytimeAnnualPlanResponse)
async def create_annual_plan(
    plan: StorytimeAnnualPlanCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create an annual storytime plan."""
    db_plan = StorytimeAnnualPlan(**plan.dict())
    db.add(db_plan)
    await db.flush()
    await db.refresh(db_plan)
    return db_plan


@router.get("/annual-plans/{year}", response_model=StorytimeAnnualPlanResponse)
async def get_annual_plan(
    year: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get annual plan for a specific year."""
    result = await db.execute(
        select(StorytimeAnnualPlan).where(StorytimeAnnualPlan.year == year)
    )
    plan = result.scalars().first()
    if not plan:
        raise HTTPException(status_code=404, detail="Annual plan not found")
    return plan


@router.post("/monthly-plans", response_model=StorytimeMonthlyPlanResponse)
async def create_monthly_plan(
    plan: StorytimeMonthlyPlanCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a monthly storytime plan."""
    db_plan = StorytimeMonthlyPlan(**plan.dict())
    db.add(db_plan)
    await db.flush()
    await db.refresh(db_plan)
    return db_plan


@router.get("/monthly-plans")
async def list_monthly_plans(
    year: Optional[int] = None,
    month: Optional[int] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List monthly plans."""
    stmt = select(StorytimeMonthlyPlan)
    if year:
        stmt = stmt.where(StorytimeMonthlyPlan.year == year)
    if month:
        stmt = stmt.where(StorytimeMonthlyPlan.month == month)
    stmt = stmt.offset(skip).limit(limit)
    result = await db.execute(stmt)
    return result.scalars().all()


