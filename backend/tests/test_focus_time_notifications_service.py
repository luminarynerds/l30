# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import select

from app.models.focus_time import FocusTimeBlock, FocusTimeStatus
from app.models.notification import Notification
from app.models.user import User, UserRole
from app.services.focus_time_notifications import FocusTimeNotificationService


@pytest.mark.asyncio
async def test_notify_focus_time_approved_persists_notification(test_db):
    staff = User(
        email="focus.staff@example.com",
        password_hash="x",
        first_name="Focus",
        last_name="Staff",
        role=UserRole.STAFF,
        is_active=True,
    )
    manager = User(
        email="focus.manager@example.com",
        password_hash="x",
        first_name="Focus",
        last_name="Manager",
        role=UserRole.ADMIN,
        is_active=True,
    )
    test_db.add_all([staff, manager])
    await test_db.commit()
    await test_db.refresh(staff)
    await test_db.refresh(manager)

    block = FocusTimeBlock(
        user_id=staff.id,
        work_type="cataloging",
        start_time=datetime.now(timezone.utc) + timedelta(hours=1),
        end_time=datetime.now(timezone.utc) + timedelta(hours=2),
        status=FocusTimeStatus.APPROVED,
    )
    test_db.add(block)
    await test_db.commit()
    await test_db.refresh(block)

    service = FocusTimeNotificationService(test_db)
    await service.notify_focus_time_approved(block, manager)

    result = await test_db.execute(
        select(Notification).where(Notification.user_id == staff.id)
    )
    notification = result.scalars().first()
    assert notification is not None
    assert "Focus Time Approved" in (notification.subject or "")
