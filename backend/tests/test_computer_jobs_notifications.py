# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import select

from app.models.computer import Computer, ComputerReservation, ComputerSession, ComputerType, ComputerReservationStatus
from app.models.notification import Notification
from app.models.user import User, UserRole
from app.services.computer_jobs import send_session_warnings


@pytest.mark.asyncio
async def test_send_session_warnings_creates_patron_notification(test_db):
    patron = User(
        email="computer.patron@example.com",
        password_hash="x",
        first_name="Comp",
        last_name="Patron",
        role=UserRole.PATRON,
        is_active=True,
    )
    computer = Computer(
        name="Computer-1",
        computer_number="C-1",
        computer_type=ComputerType.adult,
        max_session_minutes=60,
        is_active=True,
    )
    test_db.add_all([patron, computer])
    await test_db.commit()
    await test_db.refresh(patron)
    await test_db.refresh(computer)

    now = datetime.now(timezone.utc)
    reservation = ComputerReservation(
        computer_id=computer.id,
        patron_id=patron.id,
        reserved_start_time=now - timedelta(minutes=55),
        reserved_end_time=now + timedelta(minutes=5),
        status=ComputerReservationStatus.in_session,
        session_duration_minutes=60,
    )
    test_db.add(reservation)
    await test_db.commit()
    await test_db.refresh(reservation)

    session = ComputerSession(
        reservation_id=reservation.id,
        computer_id=computer.id,
        patron_id=patron.id,
        session_start_time=now - timedelta(minutes=55),
        session_end_time=now + timedelta(minutes=5),
        auto_logout_at=now + timedelta(minutes=5),
        is_active=True,
    )
    test_db.add(session)
    await test_db.commit()

    await send_session_warnings(test_db)

    result = await test_db.execute(select(Notification).where(Notification.user_id == patron.id))
    notifications = result.scalars().all()
    assert len(notifications) >= 1
    assert any("ending soon" in (n.subject or "").lower() for n in notifications)
