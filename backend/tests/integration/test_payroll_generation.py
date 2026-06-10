# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Payroll generation pays from the shift/punch union and regenerates idempotently."""
import pytest
from datetime import date, datetime, time, timezone
from decimal import Decimal

from sqlalchemy import func, select

from app.models.fair_scheduling import (
    EmploymentType, PayrollExportBatch, PayrollRecord, StaffSchedulingProfile,
)
from app.models.staff_pay_rate import StaffPayRate
from app.models.staff_schedule_fairness import FairnessShiftType, ShiftStatus, StaffShift
from app.models.staff_time_entry import StaffTimeEntry, TimeEntryType
from app.services.payroll_integration_service import PayrollIntegrationService

PERIOD_START = date(2026, 6, 1)  # Monday
PERIOD_END = date(2026, 6, 14)  # Sunday


def _entry(staff_id, entry_type, day, hour, minute=0, duration=None):
    # Midday UTC times keep the local (America/New_York) date == shift_date.
    return StaffTimeEntry(
        staff_id=staff_id,
        entry_type=entry_type,
        recorded_at=datetime(day.year, day.month, day.day, hour, minute, tzinfo=timezone.utc),
        shift_date=day,
        duration_minutes=duration,
    )


def _shift(staff_id, day, scheduled_hours, status, actual_hours=None):
    return StaffShift(
        staff_id=staff_id,
        branch_id=1,
        shift_date=day,
        shift_type=FairnessShiftType.FULL_DAY,
        status=status,
        scheduled_start=time(9, 0),
        scheduled_end=time(17, 0),
        scheduled_hours=scheduled_hours,
        actual_hours=actual_hours,
    )


def _rate(staff_id, rate="20.00"):
    return StaffPayRate(
        staff_id=staff_id, hourly_rate=Decimal(rate), effective_from=date(2026, 1, 1),
    )


@pytest.fixture
async def admin_client(test_db, test_admin):
    """Admin-authed client with the staff-scheduling feature guard bypassed."""
    from httpx import AsyncClient, ASGITransport
    from app.api.v1 import feature_guards
    from app.api.v1.auth.helpers import get_current_user
    from app.core.database import get_db
    from app.main import app

    async def override_get_db():
        yield test_db

    async def override_get_current_user():
        return test_admin

    async def override_guard():
        return None

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user
    app.dependency_overrides[feature_guards.require_staff_scheduling_enabled] = override_guard
    app.state.setup_complete = True
    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as ac:
            yield ac
    finally:
        app.dependency_overrides.pop(get_db, None)
        app.dependency_overrides.pop(get_current_user, None)
        app.dependency_overrides.pop(feature_guards.require_staff_scheduling_enabled, None)


async def test_punch_only_day_pays_with_unscheduled_note(test_db, test_staff):
    """A worked day with punches but no shift row must pay, not silently generate $0."""
    day = date(2026, 6, 3)
    test_db.add(_rate(test_staff.id))
    # 13:00-19:30 UTC with a 30-minute break = 6.0 worked hours.
    test_db.add(_entry(test_staff.id, TimeEntryType.CLOCK_IN, day, 13))
    test_db.add(_entry(test_staff.id, TimeEntryType.BREAK_START, day, 16))
    test_db.add(_entry(test_staff.id, TimeEntryType.BREAK_END, day, 16, 30, duration=30.0))
    test_db.add(_entry(test_staff.id, TimeEntryType.CLOCK_OUT, day, 19, 30))
    await test_db.commit()

    records = await PayrollIntegrationService(test_db).generate_payroll_records(
        None, PERIOD_START, PERIOD_END
    )

    assert len(records) == 1
    r = records[0]
    assert r.regular_hours == 6.0
    assert r.overtime_hours == 0.0
    assert r.actual_hours == 6.0
    assert r.total_pay == Decimal("120.00")
    assert "unscheduled" in r.discrepancy_notes.lower()
    anchor = await test_db.get(StaffShift, r.shift_id)
    assert anchor is not None
    assert anchor.status == ShiftStatus.UNSCHEDULED


async def test_assigned_shift_with_actuals_pays(test_db, test_staff):
    test_db.add(_rate(test_staff.id))
    test_db.add(_shift(test_staff.id, date(2026, 6, 4), 7.5, ShiftStatus.ASSIGNED, actual_hours=7.0))
    await test_db.commit()

    records = await PayrollIntegrationService(test_db).generate_payroll_records(
        None, PERIOD_START, PERIOD_END
    )

    assert len(records) == 1
    assert records[0].regular_hours == 7.0
    assert records[0].actual_hours == 7.0


async def test_dangling_punch_day_is_not_paid_and_surfaces_in_summary(test_db, test_staff):
    """An open clock-in must not pay unbounded hours; the summary preflight flags it."""
    day = date(2026, 6, 5)
    test_db.add(_rate(test_staff.id))
    test_db.add(_entry(test_staff.id, TimeEntryType.CLOCK_IN, day, 13))
    await test_db.commit()

    service = PayrollIntegrationService(test_db)
    records = await service.generate_payroll_records(None, PERIOD_START, PERIOD_END)
    assert records == []

    summary = await service.get_payroll_summary(None, PERIOD_START, PERIOD_END)
    flagged = summary["uncovered_punches"]
    assert len(flagged) == 1
    assert flagged[0]["staff_id"] == test_staff.id
    assert flagged[0]["status"] == "open_punch"
    assert flagged[0]["hours"] is None


async def test_regenerate_is_idempotent(test_db, test_staff):
    """Re-running generate must not duplicate records, shifts, or weekly tallies."""
    test_db.add(_rate(test_staff.id))
    punch_day = date(2026, 6, 3)
    test_db.add(_entry(test_staff.id, TimeEntryType.CLOCK_IN, punch_day, 13))
    test_db.add(_entry(test_staff.id, TimeEntryType.CLOCK_OUT, punch_day, 19))
    test_db.add(_shift(test_staff.id, date(2026, 6, 4), 8.0, ShiftStatus.COMPLETED, actual_hours=8.0))
    await test_db.commit()

    service = PayrollIntegrationService(test_db)
    first = await service.generate_payroll_records(None, PERIOD_START, PERIOD_END)
    first_hours = sorted((r.regular_hours, r.overtime_hours) for r in first)
    second = await service.generate_payroll_records(None, PERIOD_START, PERIOD_END)

    assert len(first) == len(second) == 2
    assert sorted((r.regular_hours, r.overtime_hours) for r in second) == first_hours
    record_count = (await test_db.execute(select(func.count(PayrollRecord.id)))).scalar_one()
    assert record_count == 2
    synthetic_count = (await test_db.execute(
        select(func.count(StaffShift.id)).where(StaffShift.status == ShiftStatus.UNSCHEDULED)
    )).scalar_one()
    assert synthetic_count == 1
    assert any("unscheduled" in (r.discrepancy_notes or "").lower() for r in second)


async def test_weekly_overtime_spans_period_boundary(test_db, test_staff):
    """Hours worked earlier in the ISO week, in the prior pay period, count toward OT."""
    test_db.add(_rate(test_staff.id))
    test_db.add(StaffSchedulingProfile(
        staff_id=test_staff.id,
        employment_type=EmploymentType.FULL_TIME,
        contracted_hours_per_week=40.0,
        min_hours_per_week=30.0,
        max_hours_per_week=45.0,
    ))
    # ISO week Mon 06-08 .. Sun 06-14: 30h before the boundary, 12h after it.
    for d in (8, 9, 10):
        test_db.add(_shift(test_staff.id, date(2026, 6, d), 10.0, ShiftStatus.COMPLETED, actual_hours=10.0))
    test_db.add(_shift(test_staff.id, date(2026, 6, 11), 12.0, ShiftStatus.COMPLETED, actual_hours=12.0))
    await test_db.commit()

    records = await PayrollIntegrationService(test_db).generate_payroll_records(
        None, date(2026, 6, 11), date(2026, 6, 24)
    )

    assert len(records) == 1
    assert records[0].regular_hours == 10.0
    assert records[0].overtime_hours == 2.0


async def test_missing_profile_defaults_to_40h_threshold(test_db, test_staff):
    """No scheduling profile must mean a 40h/week OT threshold, not the 25h part-time one."""
    test_db.add(_rate(test_staff.id))
    for d in (8, 9, 10):
        test_db.add(_shift(test_staff.id, date(2026, 6, d), 10.0, ShiftStatus.COMPLETED, actual_hours=10.0))
    await test_db.commit()

    records = await PayrollIntegrationService(test_db).generate_payroll_records(
        None, PERIOD_START, PERIOD_END
    )

    assert sum(r.regular_hours for r in records) == 30.0
    assert sum(r.overtime_hours for r in records) == 0.0
    assert all("no scheduling profile" in (r.discrepancy_notes or "").lower() for r in records)


async def test_generate_endpoint_returns_records(admin_client, test_db, test_staff):
    test_db.add(_rate(test_staff.id))
    test_db.add(_shift(test_staff.id, date(2026, 6, 2), 8.0, ShiftStatus.COMPLETED, actual_hours=8.0))
    await test_db.commit()

    resp = await admin_client.post(
        "/api/v1/fair-scheduling/payroll/generate",
        params={"pay_period_start": "2026-06-01", "pay_period_end": "2026-06-14"},
    )

    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert len(body) == 1
    assert body[0]["regular_hours"] == 8.0


async def test_dashboard_survives_multiple_export_batches(admin_client, test_db):
    test_db.add(PayrollExportBatch(
        batch_id="PAY-A", pay_period_start=PERIOD_START, pay_period_end=PERIOD_END,
    ))
    test_db.add(PayrollExportBatch(
        batch_id="PAY-B", pay_period_start=PERIOD_START, pay_period_end=PERIOD_END,
    ))
    await test_db.commit()

    resp = await admin_client.get("/api/v1/fair-scheduling/dashboard", params={"branch_id": 1})

    assert resp.status_code == 200, resp.text
    assert resp.json()["payroll_status"]["latest_batch"] in ("PAY-A", "PAY-B")
