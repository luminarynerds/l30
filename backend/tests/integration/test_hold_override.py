# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for the staff hold-override checkout path."""

import pytest

from app.core.security import hash_password
from app.core.datetime_utils import utc_now
from datetime import timedelta
from app.models.catalog import CatalogItem, ItemStatus
from app.models.circulation import Hold, HoldStatus
from app.models.user import User, UserRole


@pytest.fixture
async def held_item(test_db):
    item = CatalogItem(
        title="Held Override Book",
        author="Override Author",
        isbn="978-0-333333-33-3",
        description="Item with a ready hold",
        status=ItemStatus.on_hold,
        call_number="HO-001",
        publication_year=2025,
        barcode="HO-BARCODE-001",
    )
    test_db.add(item)
    await test_db.commit()
    await test_db.refresh(item)
    return item


@pytest.fixture
async def hold_owner(test_db):
    user = User(
        email="holdowner@test.com",
        password_hash=hash_password("testpass123"),
        first_name="Holden",
        last_name="Owner",
        role=UserRole.PATRON,
        is_active=True,
        email_verified=True,
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


@pytest.fixture
async def staff_member(test_db):
    user = User(
        email="staffmember@test.com",
        password_hash=hash_password("testpass123"),
        first_name="Staff",
        last_name="Member",
        role=UserRole.STAFF,
        is_active=True,
        email_verified=True,
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


@pytest.fixture
async def ready_hold(test_db, held_item, hold_owner):
    """A ready hold owned by hold_owner on held_item."""
    hold = Hold(
        user_id=hold_owner.id,
        item_id=held_item.id,
        status=HoldStatus.ready,
        position=1,
        notified_at=utc_now(),
        expires_at=utc_now() + timedelta(days=7),
        shelf_slot="A-01",
    )
    test_db.add(hold)
    await test_db.commit()
    await test_db.refresh(hold)
    return hold


@pytest.mark.asyncio
async def test_log_hold_overridden_writes_audit_row(test_db, held_item, ready_hold, hold_owner, staff_member):
    """log_hold_overridden persists an audit row attributed to the staff member."""
    from sqlalchemy import select
    from app.models.operations_audit_log import OperationsAuditLog, OperationType
    from app.services.operations_audit_service import log_hold_overridden

    ok = await log_hold_overridden(
        test_db,
        staff=staff_member,
        bumped_patron=hold_owner,
        item=held_item,
        hold=ready_hold,
        disposition="bump_to_front",
    )
    await test_db.commit()
    assert ok is True

    rows = (await test_db.execute(
        select(OperationsAuditLog).where(
            OperationsAuditLog.operation_type == OperationType.HOLD_OVERRIDDEN.value
        )
    )).scalars().all()
    assert len(rows) == 1
    assert rows[0].staff_id == staff_member.id
    assert rows[0].patron_id == hold_owner.id
    assert rows[0].hold_id == ready_hold.id
