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


@router.post("/weather-alerts", response_model=WeatherAlertResponse)
async def create_weather_alert(
    alert: WeatherAlertCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a weather alert."""
    db_alert = WeatherAlert(**alert.dict())
    db.add(db_alert)
    await db.flush()
    await db.refresh(db_alert)
    return db_alert


@router.get("/weather-alerts", response_model=List[WeatherAlertResponse])
async def list_weather_alerts(
    active_only: bool = True,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List weather alerts."""
    stmt = select(WeatherAlert)
    if active_only:
        now = datetime.now(timezone.utc)
        stmt = stmt.where(WeatherAlert.effective_from <= now)
        stmt = stmt.where(
            (WeatherAlert.effective_until.is_(None)) |
            (WeatherAlert.effective_until >= now)
        )
    stmt = stmt.offset(skip).limit(limit)
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("/weather-alerts/{alert_id}/apply-cancellations")
async def apply_weather_cancellations(
    alert_id: int,
    request: WeatherCancellationApplyRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Cancel matching scheduled sessions based on an existing weather alert."""
    alert = await get_or_404(db, WeatherAlert, alert_id, "Weather alert not found")

    sessions_stmt = (
        select(StorytimeSession)
        .join(StorytimeSeries, StorytimeSession.series_id == StorytimeSeries.id)
        .where(func.date(StorytimeSession.start_time) >= func.date(alert.effective_from))
    )

    if alert.effective_until:
        sessions_stmt = sessions_stmt.where(
            func.date(StorytimeSession.start_time) <= func.date(alert.effective_until)
        )

    if alert.affected_locations:
        sessions_stmt = sessions_stmt.where(
            or_(*[StorytimeSeries.location.ilike(f"%{location}%") for location in alert.affected_locations])
        )

    if request.include_only_scheduled:
        sessions_stmt = sessions_stmt.where(StorytimeSession.status == "scheduled")

    sessions = (await db.execute(sessions_stmt)).scalars().all()

    for session in sessions:
        session.is_cancelled = True
        session.status = "cancelled_weather"
        session.weather_alert = alert.alert_type
        session.cancellation_reason = request.cancellation_reason
        session.cancellation_notification_sent_at = datetime.now(timezone.utc)

    alert.sessions_cancelled = len(sessions)

    await db.flush()

    return {
        "alert_id": alert.id,
        "sessions_cancelled": len(sessions),
        "affected_locations": alert.affected_locations,
    }


