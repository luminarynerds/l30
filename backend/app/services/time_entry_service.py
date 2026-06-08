# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from app.core.logging import get_logger
from datetime import date, datetime, time, timezone

from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.staff_time_entry import StaffTimeEntry, TimeEntryType
from ..models.staff_schedule_fairness import StaffShift, ShiftStatus

logger = get_logger(__name__)

try:
    from zoneinfo import ZoneInfo
    LIBRARY_TZ = ZoneInfo("America/New_York")
except ImportError:
    import pytz
    LIBRARY_TZ = pytz.timezone("America/New_York")


async def record_transition(
    db: AsyncSession,
    staff_id: int,
    old_status: str | None,
    new_status: str,
    now: datetime,
) -> StaffTimeEntry | None:
    shift_date = now.astimezone(LIBRARY_TZ).date()

    # Find today's scheduled shift
    result = await db.execute(
        select(StaffShift).where(
            and_(
                StaffShift.staff_id == staff_id,
                StaffShift.shift_date == shift_date,
            )
        )
    )
    shift = result.scalars().first()
    shift_id = shift.id if shift else None

    entry = None

    if new_status == "on_break":
        entry = StaffTimeEntry(
            staff_id=staff_id,
            entry_type=TimeEntryType.BREAK_START,
            recorded_at=now,
            shift_date=shift_date,
            staff_shift_id=shift_id,
        )

    elif new_status == "available":
        # Going "available" is either ending a break or clocking in. Decide from
        # TODAY's entries, never from the presence status -- presence persists
        # across days, so a stale "available"/"on_break" carried over from a prior
        # shift that never clocked out would otherwise mislabel (or silently drop)
        # today's punch and leave the user stuck on "Clock-in didn't record".
        bs_result = await db.execute(
            select(StaffTimeEntry)
            .where(
                and_(
                    StaffTimeEntry.staff_id == staff_id,
                    StaffTimeEntry.shift_date == shift_date,
                    StaffTimeEntry.entry_type == TimeEntryType.BREAK_START,
                )
            )
            .order_by(StaffTimeEntry.recorded_at.desc())
        )
        last_break_start = bs_result.scalars().first()
        be_result = await db.execute(
            select(StaffTimeEntry)
            .where(
                and_(
                    StaffTimeEntry.staff_id == staff_id,
                    StaffTimeEntry.shift_date == shift_date,
                    StaffTimeEntry.entry_type == TimeEntryType.BREAK_END,
                )
            )
            .order_by(StaffTimeEntry.recorded_at.desc())
        )
        last_break_end = be_result.scalars().first()
        open_break = last_break_start is not None and (
            last_break_end is None or last_break_start.recorded_at > last_break_end.recorded_at
        )

        if open_break:
            # Break end -- close the open break today.
            entry = StaffTimeEntry(
                staff_id=staff_id,
                entry_type=TimeEntryType.BREAK_END,
                recorded_at=now,
                duration_minutes=(now - last_break_start.recorded_at).total_seconds() / 60.0,
                shift_date=shift_date,
                staff_shift_id=shift_id,
            )
        else:
            # Clock in -- only if no clock-in entry exists today (idempotent).
            existing = await db.execute(
                select(StaffTimeEntry).where(
                    and_(
                        StaffTimeEntry.staff_id == staff_id,
                        StaffTimeEntry.shift_date == shift_date,
                        StaffTimeEntry.entry_type == TimeEntryType.CLOCK_IN,
                    )
                )
            )
            if existing.scalars().first() is not None:
                logger.info("Clock-in already exists for staff %d on %s", staff_id, shift_date)
                return None

            entry = StaffTimeEntry(
                staff_id=staff_id,
                entry_type=TimeEntryType.CLOCK_IN,
                recorded_at=now,
                shift_date=shift_date,
                staff_shift_id=shift_id,
            )

    elif new_status == "off_duty":
        # Clock out -- compute worked duration minus breaks
        ci_result = await db.execute(
            select(StaffTimeEntry).where(
                and_(
                    StaffTimeEntry.staff_id == staff_id,
                    StaffTimeEntry.shift_date == shift_date,
                    StaffTimeEntry.entry_type == TimeEntryType.CLOCK_IN,
                )
            )
        )
        clock_in = ci_result.scalars().first()

        breaks_result = await db.execute(
            select(StaffTimeEntry).where(
                and_(
                    StaffTimeEntry.staff_id == staff_id,
                    StaffTimeEntry.shift_date == shift_date,
                    StaffTimeEntry.entry_type == TimeEntryType.BREAK_END,
                )
            )
        )
        break_ends = breaks_result.scalars().all()
        total_break_minutes = sum((be.duration_minutes or 0) for be in break_ends)

        # Close a dangling break: clocking out while still on_break.
        last_end = max((be.recorded_at for be in break_ends), default=None)
        open_break_result = await db.execute(
            select(StaffTimeEntry).where(
                and_(
                    StaffTimeEntry.staff_id == staff_id,
                    StaffTimeEntry.shift_date == shift_date,
                    StaffTimeEntry.entry_type == TimeEntryType.BREAK_START,
                )
            ).order_by(StaffTimeEntry.recorded_at.desc())
        )
        last_start = open_break_result.scalars().first()
        if last_start is not None and (last_end is None or last_start.recorded_at > last_end):
            open_minutes = (now - last_start.recorded_at).total_seconds() / 60.0
            total_break_minutes += open_minutes
            db.add(StaffTimeEntry(
                staff_id=staff_id,
                entry_type=TimeEntryType.BREAK_END,
                recorded_at=now,
                duration_minutes=open_minutes,
                shift_date=shift_date,
                staff_shift_id=shift_id,
            ))

        worked_minutes = None
        if clock_in:
            worked_minutes = (
                (now - clock_in.recorded_at).total_seconds() / 60.0
                - total_break_minutes
            )

        entry = StaffTimeEntry(
            staff_id=staff_id,
            entry_type=TimeEntryType.CLOCK_OUT,
            recorded_at=now,
            duration_minutes=worked_minutes,
            shift_date=shift_date,
            staff_shift_id=shift_id,
        )

        db.add(entry)
        await db.flush()
        await sync_shift_actuals(db, staff_id, shift_date)
        return entry

    if entry is None:
        return None

    db.add(entry)
    await db.flush()
    return entry


async def sync_shift_actuals(
    db: AsyncSession,
    staff_id: int,
    shift_date: date,
) -> None:
    try:
        result = await db.execute(
            select(StaffShift).where(
                and_(
                    StaffShift.staff_id == staff_id,
                    StaffShift.shift_date == shift_date,
                )
            )
        )
        shift = result.scalars().first()
        if shift is None:
            return

        entries_result = await db.execute(
            select(StaffTimeEntry)
            .where(
                and_(
                    StaffTimeEntry.staff_id == staff_id,
                    StaffTimeEntry.shift_date == shift_date,
                )
            )
            .order_by(StaffTimeEntry.recorded_at)
        )
        entries = entries_result.scalars().all()

        clock_in = None
        clock_out = None
        total_break_minutes = 0.0

        for e in entries:
            if e.entry_type == TimeEntryType.CLOCK_IN and clock_in is None:
                clock_in = e
            elif e.entry_type == TimeEntryType.CLOCK_OUT:
                clock_out = e
            elif e.entry_type == TimeEntryType.BREAK_END:
                total_break_minutes += e.duration_minutes or 0

        if clock_in:
            shift.actual_start = clock_in.recorded_at.astimezone(LIBRARY_TZ).time()
        if clock_out:
            shift.actual_end = clock_out.recorded_at.astimezone(LIBRARY_TZ).time()

        if clock_in and clock_out:
            raw_hours = (clock_out.recorded_at - clock_in.recorded_at).total_seconds() / 3600.0
            actual_hours = raw_hours - (total_break_minutes / 60.0)
            shift.actual_hours = round(actual_hours, 2)

        shift.status = ShiftStatus.COMPLETED
        await db.flush()

    except Exception:
        logger.exception("Failed to sync shift actuals for staff %d on %s", staff_id, shift_date)


async def get_day_summary(
    db: AsyncSession,
    staff_id: int,
    target_date: date,
) -> dict:
    result = await db.execute(
        select(StaffTimeEntry)
        .where(
            and_(
                StaffTimeEntry.staff_id == staff_id,
                StaffTimeEntry.shift_date == target_date,
            )
        )
        .order_by(StaffTimeEntry.recorded_at)
    )
    entries = result.scalars().all()

    clock_in = None
    clock_out = None
    break_starts = []
    break_ends = []

    for e in entries:
        if e.entry_type == TimeEntryType.CLOCK_IN and clock_in is None:
            clock_in = e
        elif e.entry_type == TimeEntryType.CLOCK_OUT:
            clock_out = e
        elif e.entry_type == TimeEntryType.BREAK_START:
            break_starts.append(e)
        elif e.entry_type == TimeEntryType.BREAK_END:
            break_ends.append(e)

    break_pairs = list(zip(break_starts, break_ends))
    total_break_minutes = sum((be.duration_minutes or 0) for be in break_ends)
    total_worked_hours = (clock_out.duration_minutes / 60.0) if clock_out and clock_out.duration_minutes is not None else None

    if clock_out:
        status = "completed"
    elif clock_in:
        status = "in_progress"
    else:
        status = "not_started"

    return {
        "shift_date": target_date.isoformat(),
        "clock_in": clock_in.recorded_at.isoformat() if clock_in else None,
        "clock_out": clock_out.recorded_at.isoformat() if clock_out else None,
        "breaks": [
            {
                "start": bs.recorded_at.isoformat(),
                "end": be.recorded_at.isoformat(),
                "duration_minutes": be.duration_minutes,
            }
            for bs, be in break_pairs
        ],
        "total_worked_hours": round(total_worked_hours, 2) if total_worked_hours is not None else None,
        "total_break_minutes": round(total_break_minutes, 1),
        "status": status,
    }
