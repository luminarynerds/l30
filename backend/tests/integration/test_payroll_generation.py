# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Payroll generation runs end to end on an AsyncSession."""
import pytest
from datetime import date, time
from decimal import Decimal
from app.models.staff_schedule_fairness import StaffShift, ShiftStatus, FairnessShiftType
from app.models.staff_pay_rate import StaffPayRate


@pytest.mark.asyncio
async def test_generate_payroll_produces_record(client, get_admin_token, test_db, test_staff):
    # A completed shift in the pay period...
    shift = StaffShift(
        staff_id=test_staff.id, branch_id=1, shift_date=date(2026, 6, 2),
        shift_type=FairnessShiftType.CLOSING,
        scheduled_hours=8.0, actual_hours=8.0, status=ShiftStatus.COMPLETED,
        scheduled_start=time(9, 0), scheduled_end=time(17, 0),
    )
    test_db.add(shift)
    # ...and a pay rate on file.
    test_db.add(StaffPayRate(
        staff_id=test_staff.id, hourly_rate=Decimal("20.00"), effective_from=date(2026, 1, 1),
    ))
    await test_db.commit()

    headers = {"Authorization": f"Bearer {get_admin_token}"}
    resp = client.post(
        "/api/v1/fair-scheduling/payroll/generate",
        params={"pay_period_start": "2026-06-01", "pay_period_end": "2026-06-14"},
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    records = resp.json()
    assert len(records) == 1
    assert records[0]["regular_hours"] == 8.0
