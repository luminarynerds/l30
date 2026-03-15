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


@router.post("/songs", response_model=StorytimeSongResponse)
async def create_song(
    song: StorytimeSongCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new storytime song."""
    db_song = StorytimeSong(**song.dict())
    db.add(db_song)
    await db.flush()
    await db.refresh(db_song)
    return db_song


@router.get("/songs", response_model=List[StorytimeSongResponse])
async def list_songs(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List storytime songs."""
    result = await db.execute(
        select(StorytimeSong).offset(skip).limit(limit)
    )
    return result.scalars().all()


@router.post("/rhymes", response_model=StorytimeRhymeResponse)
async def create_rhyme(
    rhyme: StorytimeRhymeCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new storytime rhyme."""
    db_rhyme = StorytimeRhyme(**rhyme.dict())
    db.add(db_rhyme)
    await db.flush()
    await db.refresh(db_rhyme)
    return db_rhyme


@router.get("/rhymes", response_model=List[StorytimeRhymeResponse])
async def list_rhymes(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List storytime rhymes."""
    result = await db.execute(
        select(StorytimeRhyme).offset(skip).limit(limit)
    )
    return result.scalars().all()


