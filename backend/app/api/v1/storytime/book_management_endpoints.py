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


@router.post("/books", response_model=StorytimeBookResponse)
async def create_book(
    book: StorytimeBookCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new storytime book."""
    db_book = StorytimeBook(**book.dict())
    db.add(db_book)
    await db.flush()
    await db.refresh(db_book)
    return db_book


@router.get("/books", response_model=List[StorytimeBookResponse])
async def list_books(
    age_group: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List storytime books."""
    stmt = select(StorytimeBook).offset(skip).limit(limit)
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/books/{book_id}", response_model=StorytimeBookResponse)
async def get_book(
    book_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific storytime book."""
    result = await db.execute(
        select(StorytimeBook).where(StorytimeBook.id == book_id)
    )
    book = result.scalars().first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found")
    return book


