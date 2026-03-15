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


@router.post("/series", response_model=StorytimeSeriesResponse)
async def create_storytime_series(
    series: StorytimeSeriesCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new storytime series."""
    db_series = StorytimeSeries(**series.dict())
    db.add(db_series)
    await db.flush()
    await db.refresh(db_series)
    return db_series


@router.get("/series", response_model=List[StorytimeSeriesResponse])
async def list_storytime_series(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    is_active: Optional[bool] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List storytime series with optional filtering."""
    stmt = select(StorytimeSeries)
    if is_active is not None:
        stmt = stmt.where(StorytimeSeries.is_active == is_active)
    stmt = stmt.offset(skip).limit(limit)
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/series/{series_id}", response_model=StorytimeSeriesResponse)
async def get_storytime_series(
    series_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific storytime series."""
    result = await db.execute(
        select(StorytimeSeries).where(StorytimeSeries.id == series_id)
    )
    series = result.scalars().first()
    if not series:
        raise HTTPException(status_code=404, detail="Series not found")
    return series


@router.patch("/series/{series_id}", response_model=StorytimeSeriesResponse)
async def update_storytime_series(
    series_id: int,
    series_update: StorytimeSeriesUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a storytime series."""
    result = await db.execute(
        select(StorytimeSeries).where(StorytimeSeries.id == series_id)
    )
    series = result.scalars().first()
    if not series:
        raise HTTPException(status_code=404, detail="Series not found")

    update_data = series_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(series, field, value)

    await db.flush()
    await db.refresh(series)
    return series


@router.delete("/series/{series_id}")
async def delete_storytime_series(
    series_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a storytime series."""
    result = await db.execute(
        select(StorytimeSeries).where(StorytimeSeries.id == series_id)
    )
    series = result.scalars().first()
    if not series:
        raise HTTPException(status_code=404, detail="Series not found")

    await db.delete(series)
    await db.flush()
    return {"deleted": True}


