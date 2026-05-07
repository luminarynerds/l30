# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from datetime import datetime, timezone

import pytest

from app.core.security import create_access_token, hash_password
from app.models.audit_log import AuditAction, AuditLog
from app.models.user import User, UserRole
from app.models.version_history import ChangeType, EntityType, VersionHistory


@pytest.fixture
def admin_token(test_admin):
    return create_access_token(subject=test_admin.id, email=test_admin.email)


@pytest.fixture
async def target_patron(test_db):
    user = User(
        email="undo_target@example.com",
        password_hash=hash_password("TargetPassword123!"),
        first_name="Current",
        last_name="Patron",
        role=UserRole.PATRON,
        is_active=True,
        email_verified=True,
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


@pytest.mark.asyncio
async def test_can_undo_audit_action_within_five_minutes(client, test_db, test_admin, target_patron, admin_token):
    audit_log = AuditLog(
        admin_id=test_admin.id,
        target_user_id=target_patron.id,
        action=AuditAction.UPDATE_USER,
        details={
            "changes": {
                "first_name": {"old": "Current", "new": "Changed"}
            }
        },
        created_at=datetime.now(timezone.utc),
    )
    test_db.add(audit_log)
    await test_db.commit()
    await test_db.refresh(audit_log)

    response = await client.get(
        f"/api/v1/undo/can-undo/audit/{audit_log.id}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["can_undo"] is True
    assert payload["requires_confirmation"] is False


@pytest.mark.asyncio
async def test_undo_any_recent_action_requires_confirmation_for_destructive(client, test_db, test_admin, admin_token):
    audit_log = AuditLog(
        admin_id=test_admin.id,
        action=AuditAction.DELETE_USER,
        details={"reason": "accidental delete"},
        created_at=datetime.now(timezone.utc),
    )
    test_db.add(audit_log)
    await test_db.commit()
    await test_db.refresh(audit_log)

    response = await client.post(
        f"/api/v1/undo/action/{audit_log.id}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    assert response.status_code == 400
    assert "confirmed=true" in response.json()["detail"]


@pytest.mark.asyncio
async def test_restore_patron_data_from_version_history(client, test_db, test_admin, target_patron, admin_token):
    snapshot = {
        "first_name": "Recovered",
        "last_name": "Patron",
        "phone": "555-1222",
        "notification_frequency": "daily",
    }
    history = VersionHistory(
        entity_type=EntityType.USER,
        entity_id=target_patron.id,
        change_type=ChangeType.UPDATE,
        version_number=1,
        changed_by_user_id=test_admin.id,
        entity_state=snapshot,
    )
    test_db.add(history)

    target_patron.first_name = "Broken"
    target_patron.phone = "000-0000"
    target_patron.notification_frequency = "instant"

    await test_db.commit()

    response = await client.post(
        f"/api/v1/undo/patron/{target_patron.id}/restore/1",
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["success"] is True
    assert "first_name" in payload["restored_fields"]

    await test_db.refresh(target_patron)
    assert target_patron.first_name == "Recovered"
    assert target_patron.phone == "555-1222"
