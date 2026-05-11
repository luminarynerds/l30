# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Staff timesheet -- view clock-in/out history, breaks, and daily summaries."""
import logging
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User
from ....models.staff_time_entry import StaffTimeEntry, TimeEntryType
from ....models.staff_schedule_fairness import StaffShift
from ..dependencies import require_staff

try:
    from zoneinfo import ZoneInfo
    LIBRARY_TZ = ZoneInfo("America/New_York")
except ImportError:
    import pytz
    LIBRARY_TZ = pytz.timezone("America/New_York")

router = APIRouter(prefix="/staff/timesheet", tags=["staff-timesheet"])
logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class BreakEntry(BaseModel):
    start: str | None = None
    end: str | None = None
    duration_minutes: float | None = None


class TimesheetDayResponse(BaseModel):
    shift_date: str
    clock_in: str | None = None
    clock_out: str | None = None
    breaks: list[BreakEntry] = []
    total_worked_hours: float | None = None
    total_break_minutes: float = 0
    scheduled_hours: float | None = None
    status: str  # "in_progress" | "completed" | "not_started"


class TimesheetSummaryResponse(BaseModel):
    start_date: str
    end_date: str
    days: list[TimesheetDayResponse]
    total_worked_hours: float
    total_scheduled_hours: float
    total_break_minutes: float


class TimeEntryResponse(BaseModel):
    id: int
    entry_type: str
    recorded_at: str
    duration_minutes: float | None = None
    notes: str | None = None


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _today() -> date:
    return datetime.now(timezone.utc).astimezone(LIBRARY_TZ).date()


async def _get_day_summary(
    db: AsyncSession,
    staff_id: int,
    day: date,
    scheduled_hours: float | None = None,
) -> TimesheetDayResponse:
    """Build a single-day timesheet summary from time entries."""
    result = await db.execute(
        select(StaffTimeEntry)
        .where(and_(
            StaffTimeEntry.staff_id == staff_id,
            StaffTimeEntry.shift_date == day,
        ))
        .order_by(StaffTimeEntry.recorded_at)
    )
    entries = result.scalars().all()

    clock_in: datetime | None = None
    clock_out: datetime | None = None
    breaks: list[BreakEntry] = []
    current_break_start: datetime | None = None
    total_break_minutes: float = 0

    for entry in entries:
        etype = entry.entry_type
        if isinstance(etype, TimeEntryType):
            etype = etype.value
        if etype == "clock_in" and clock_in is None:
            clock_in = entry.recorded_at
        elif etype == "clock_out":
            clock_out = entry.recorded_at
        elif etype == "break_start":
            current_break_start = entry.recorded_at
        elif etype == "break_end":
            brk = BreakEntry(
                start=current_break_start.isoformat() if current_break_start else None,
                end=entry.recorded_at.isoformat(),
                duration_minutes=entry.duration_minutes,
            )
            if brk.duration_minutes is None and current_break_start:
                brk.duration_minutes = round(
                    (entry.recorded_at - current_break_start).total_seconds() / 60, 1
                )
            if brk.duration_minutes:
                total_break_minutes += brk.duration_minutes
            breaks.append(brk)
            current_break_start = None

    # Handle in-progress break
    if current_break_start is not None:
        breaks.append(BreakEntry(start=current_break_start.isoformat()))

    # Calculate status and worked hours
    if clock_in is None:
        status = "not_started"
        total_worked_hours = None
    elif clock_out is None:
        status = "in_progress"
        elapsed = (datetime.now(timezone.utc) - clock_in).total_seconds() / 3600
        total_worked_hours = round(max(elapsed - total_break_minutes / 60, 0), 2)
    else:
        status = "completed"
        elapsed = (clock_out - clock_in).total_seconds() / 3600
        total_worked_hours = round(max(elapsed - total_break_minutes / 60, 0), 2)

    return TimesheetDayResponse(
        shift_date=day.isoformat(),
        clock_in=clock_in.isoformat() if clock_in else None,
        clock_out=clock_out.isoformat() if clock_out else None,
        breaks=breaks,
        total_worked_hours=total_worked_hours,
        total_break_minutes=round(total_break_minutes, 1),
        scheduled_hours=scheduled_hours,
        status=status,
    )


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.get("/today", response_model=TimesheetDayResponse)
async def get_today_timesheet(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Return the current user's timesheet for today."""
    today = _today()
    try:
        shift_result = await db.execute(
            select(StaffShift).where(and_(
                StaffShift.staff_id == staff_user.id,
                StaffShift.shift_date == today,
            ))
        )
        shift = shift_result.scalar_one_or_none()
        scheduled_hours = shift.scheduled_hours if shift else None

        return await _get_day_summary(db, staff_user.id, today, scheduled_hours)
    except Exception:
        logger.exception("Failed to fetch today timesheet for user %s", staff_user.id)
        return TimesheetDayResponse(
            shift_date=today.isoformat(),
            status="not_started",
        )


@router.get("/summary", response_model=TimesheetSummaryResponse)
async def get_timesheet_summary(
    start_date: str = Query(..., description="Start date YYYY-MM-DD"),
    end_date: str = Query(..., description="End date YYYY-MM-DD"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Return a timesheet summary for a date range (max 31 days)."""
    try:
        sd = date.fromisoformat(start_date)
        ed = date.fromisoformat(end_date)
    except ValueError:
        raise HTTPException(status_code=422, detail="Invalid date format, use YYYY-MM-DD")

    if ed < sd:
        raise HTTPException(status_code=422, detail="end_date must be >= start_date")
    if (ed - sd).days > 30:
        raise HTTPException(status_code=422, detail="Date range cannot exceed 31 days")

    try:
        shift_result = await db.execute(
            select(StaffShift).where(and_(
                StaffShift.staff_id == staff_user.id,
                StaffShift.shift_date >= sd,
                StaffShift.shift_date <= ed,
            ))
        )
        shifts_by_date = {s.shift_date: s for s in shift_result.scalars().all()}

        days: list[TimesheetDayResponse] = []
        current = sd
        while current <= ed:
            shift = shifts_by_date.get(current)
            scheduled_hours = shift.scheduled_hours if shift else None
            day_summary = await _get_day_summary(db, staff_user.id, current, scheduled_hours)
            days.append(day_summary)
            current += timedelta(days=1)

        total_worked = sum(d.total_worked_hours or 0 for d in days)
        total_scheduled = sum(d.scheduled_hours or 0 for d in days)
        total_breaks = sum(d.total_break_minutes for d in days)

        return TimesheetSummaryResponse(
            start_date=start_date,
            end_date=end_date,
            days=days,
            total_worked_hours=round(total_worked, 2),
            total_scheduled_hours=round(total_scheduled, 2),
            total_break_minutes=round(total_breaks, 1),
        )
    except HTTPException:
        raise
    except Exception:
        logger.exception("Failed to fetch timesheet summary for user %s", staff_user.id)
        return TimesheetSummaryResponse(
            start_date=start_date,
            end_date=end_date,
            days=[],
            total_worked_hours=0,
            total_scheduled_hours=0,
            total_break_minutes=0,
        )


@router.get("/entries", response_model=list[TimeEntryResponse])
async def get_timesheet_entries(
    entry_date: str = Query(default=None, alias="date", description="Date YYYY-MM-DD, defaults to today"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Return raw time entries for a single day."""
    if entry_date is None:
        target = _today()
    else:
        try:
            target = date.fromisoformat(entry_date)
        except ValueError:
            raise HTTPException(status_code=422, detail="Invalid date format, use YYYY-MM-DD")

    try:
        result = await db.execute(
            select(StaffTimeEntry)
            .where(and_(
                StaffTimeEntry.staff_id == staff_user.id,
                StaffTimeEntry.shift_date == target,
            ))
            .order_by(StaffTimeEntry.recorded_at)
        )
        entries = result.scalars().all()

        return [
            TimeEntryResponse(
                id=e.id,
                entry_type=e.entry_type.value if isinstance(e.entry_type, TimeEntryType) else e.entry_type,
                recorded_at=e.recorded_at.isoformat(),
                duration_minutes=e.duration_minutes,
                notes=e.notes,
            )
            for e in entries
        ]
    except HTTPException:
        raise
    except Exception:
        logger.exception("Failed to fetch time entries for user %s", staff_user.id)
        return []
