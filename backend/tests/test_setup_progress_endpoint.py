# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
import pytest

from app.api.v1.auth import get_current_user
from app.main import app
from app.models.multi_branch import LibrarySystem
from app.models.user import UserRole

EXPECTED_STEP_IDS = {
    'add_team',
    'set_policies',
    'build_catalog',
    'add_holdings',
    'add_patrons',
    'first_checkout',
}


@pytest.fixture
async def library_system(test_db):
    sys = LibrarySystem(code='PROG', name='Progress Test Library')
    test_db.add(sys)
    await test_db.flush()
    await test_db.commit()
    await test_db.refresh(sys)
    return sys


@pytest.fixture
def admin_client(client, test_admin):
    app.dependency_overrides[get_current_user] = lambda: test_admin
    yield client
    app.dependency_overrides.pop(get_current_user, None)


@pytest.fixture
def patron_client(client, test_patron):
    app.dependency_overrides[get_current_user] = lambda: test_patron
    yield client
    app.dependency_overrides.pop(get_current_user, None)


@pytest.mark.asyncio
async def test_patron_is_forbidden(patron_client):
    resp = await patron_client.get('/api/v1/setup/progress')
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_admin_with_library_system_gets_progress(
    admin_client, test_admin, library_system, test_db
):
    test_admin.home_library_system_id = library_system.id
    test_db.add(test_admin)
    await test_db.commit()

    resp = await admin_client.get('/api/v1/setup/progress')
    assert resp.status_code == 200

    body = resp.json()
    assert body['total'] == 6
    assert len(body['steps']) == 6
    assert {s['id'] for s in body['steps']} == EXPECTED_STEP_IDS
    assert body['completed_count'] == sum(1 for s in body['steps'] if s['completed'])


@pytest.mark.asyncio
async def test_admin_without_library_system_gets_409(admin_client, test_admin, test_db):
    test_admin.home_library_system_id = None
    test_db.add(test_admin)
    await test_db.commit()

    resp = await admin_client.get('/api/v1/setup/progress')
    assert resp.status_code == 409
