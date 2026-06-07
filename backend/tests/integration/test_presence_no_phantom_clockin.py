# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""GET /staff/presence/me must not persist a phantom AVAILABLE row."""
import pytest
from sqlalchemy import select
from app.models.staff_presence import StaffPresence


@pytest.mark.asyncio
async def test_get_presence_does_not_create_row(client, get_staff_token, test_db, test_staff):
    headers = {"Authorization": f"Bearer {get_staff_token}"}
    resp = client.get("/api/v1/staff/presence/me", headers=headers)
    assert resp.status_code == 200
    # A staffer who has not clocked in reads as off_duty...
    assert resp.json()["status"] == "off_duty"
    # ...and no presence row was written by the read.
    rows = (await test_db.execute(
        select(StaffPresence).where(StaffPresence.staff_id == test_staff.id)
    )).scalars().all()
    assert rows == [], "GET /me must not persist a presence row"
