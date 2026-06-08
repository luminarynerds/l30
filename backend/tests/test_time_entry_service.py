# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""record_transition: clock-in must not be silent; clock-out closes dangling breaks."""
import pytest
from datetime import datetime, timedelta, timezone
from sqlalchemy import select
from app.models.staff_time_entry import StaffTimeEntry, TimeEntryType
from app.services.time_entry_service import record_transition


@pytest.mark.asyncio
async def test_clock_in_records_entry(test_db, test_staff):
    now = datetime.now(timezone.utc)
    entry = await record_transition(test_db, test_staff.id, "off_duty", "available", now)
    assert entry is not None
    assert entry.entry_type == TimeEntryType.CLOCK_IN


@pytest.mark.asyncio
async def test_record_transition_raises_on_db_error(test_db, test_staff, monkeypatch):
    now = datetime.now(timezone.utc)

    async def boom(*a, **k):
        raise RuntimeError("db down")

    monkeypatch.setattr(test_db, "execute", boom)
    with pytest.raises(RuntimeError):
        await record_transition(test_db, test_staff.id, "off_duty", "available", now)


@pytest.mark.asyncio
async def test_clock_out_closes_dangling_break(test_db, test_staff):
    t0 = datetime.now(timezone.utc)
    await record_transition(test_db, test_staff.id, "off_duty", "available", t0)            # clock in
    await record_transition(test_db, test_staff.id, "available", "on_break", t0 + timedelta(minutes=60))  # break start, no end
    out = await record_transition(test_db, test_staff.id, "on_break", "off_duty", t0 + timedelta(minutes=90))  # clock out while on break
    # 90 min elapsed, 30 min of open break => 60 min worked, not 90.
    assert out.entry_type == TimeEntryType.CLOCK_OUT
    assert out.duration_minutes == pytest.approx(60.0, abs=0.5)


@pytest.mark.asyncio
async def test_clock_in_when_presence_stale_available(test_db, test_staff):
    """A stale 'available' presence (a prior shift that never clocked out) must not
    block today's clock-in. The decision keys on today's entries, not presence."""
    now = datetime.now(timezone.utc)
    entry = await record_transition(test_db, test_staff.id, "available", "available", now)
    assert entry is not None
    assert entry.entry_type == TimeEntryType.CLOCK_IN


@pytest.mark.asyncio
async def test_clock_in_idempotent_when_already_clocked_in(test_db, test_staff):
    """Going 'available' again after a clock-in today must not create a duplicate."""
    now = datetime.now(timezone.utc)
    first = await record_transition(test_db, test_staff.id, "off_duty", "available", now)
    assert first is not None and first.entry_type == TimeEntryType.CLOCK_IN
    second = await record_transition(test_db, test_staff.id, "available", "available", now + timedelta(minutes=5))
    assert second is None


@pytest.mark.asyncio
async def test_break_end_closes_open_break(test_db, test_staff):
    """available after on_break, with an open break today, records a BREAK_END."""
    t0 = datetime.now(timezone.utc)
    await record_transition(test_db, test_staff.id, "off_duty", "available", t0)                          # clock in
    await record_transition(test_db, test_staff.id, "available", "on_break", t0 + timedelta(minutes=30))  # break start
    be = await record_transition(test_db, test_staff.id, "on_break", "available", t0 + timedelta(minutes=45))  # break end
    assert be is not None
    assert be.entry_type == TimeEntryType.BREAK_END
    assert be.duration_minutes == pytest.approx(15.0, abs=0.5)


@pytest.mark.asyncio
async def test_stale_on_break_clocks_in_not_break_end(test_db, test_staff):
    """A stale 'on_break' carried from a prior day (no open break today) must clock
    in, not record a stray BREAK_END -- the old presence status is ignored."""
    now = datetime.now(timezone.utc)
    entry = await record_transition(test_db, test_staff.id, "on_break", "available", now)
    assert entry is not None
    assert entry.entry_type == TimeEntryType.CLOCK_IN
