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


@router.get("/dashboard/summary")
async def get_storytime_dashboard(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get storytime program dashboard summary."""
    total_series = (await db.execute(
        select(func.count()).select_from(StorytimeSeries)
    )).scalar() or 0

    active_series = (await db.execute(
        select(func.count()).select_from(StorytimeSeries).where(StorytimeSeries.is_active == True)
    )).scalar() or 0

    today = date.today()
    sessions_this_week = (await db.execute(
        select(func.count()).select_from(StorytimeSession).where(
            StorytimeSession.session_date >= today
        )
    )).scalar() or 0

    total_attendees = (await db.execute(
        select(func.count()).select_from(StorytimeAttendance)
    )).scalar() or 0

    repeat_attendees = (await db.execute(
        select(func.count()).select_from(RepeatAttendee)
    )).scalar() or 0

    books_in_library = (await db.execute(
        select(func.count()).select_from(StorytimeBook).where(
            StorytimeBook.is_in_collection == True
        )
    )).scalar() or 0

    crafts_available = (await db.execute(
        select(func.count()).select_from(StorytimeCraft)
    )).scalar() or 0

    low_stock_supplies = (await db.execute(
        select(func.count()).select_from(CraftSupplyInventory).where(
            CraftSupplyInventory.quantity_on_hand <= CraftSupplyInventory.reorder_level
        )
    )).scalar() or 0

    return {
        "total_series": total_series,
        "active_series": active_series,
        "sessions_this_week": sessions_this_week,
        "total_attendees": total_attendees,
        "repeat_attendees": repeat_attendees,
        "books_in_library": books_in_library,
        "crafts_available": crafts_available,
        "low_stock_supplies": low_stock_supplies,
    }
