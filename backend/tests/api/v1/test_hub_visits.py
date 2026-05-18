# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Integration tests for /api/v1/hub-visits.

Covers:
* POST returns 204 and writes a row to user_hub_visits.
* Auth is required.
"""

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.models.user import User, UserRole
from app.models.user_hub import UserHubVisit


@pytest.fixture
async def patron(test_db: AsyncSession) -> User:
    user = User(
        email="patron@hubvisits.test",
        password_hash=hash_password("PatronPassword123!"),
        first_name="Patron",
        last_name="Visits",
        role=UserRole.PATRON,
        is_active=True,
        email_verified=True,
    )
    test_db.add(user)
    await test_db.commit()
    await test_db.refresh(user)
    return user


@pytest.fixture
async def auth_client(test_db: AsyncSession, patron: User) -> AsyncClient:
    from app.api.v1.auth.helpers import get_current_user
    from app.core.database import get_db
    from app.main import app

    async def override_get_db():
        yield test_db

    async def override_get_current_user():
        return patron

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user
    app.state.setup_complete = True

    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as ac:
            yield ac
    finally:
        app.dependency_overrides.pop(get_db, None)
        app.dependency_overrides.pop(get_current_user, None)


@pytest.mark.asyncio
async def test_post_visit_returns_204(auth_client: AsyncClient):
    resp = await auth_client.post(
        "/api/v1/hub-visits",
        json={"hub_slug": "report-hub", "item_path": "/staff/reports/circulation"},
    )
    assert resp.status_code == 204


@pytest.mark.asyncio
async def test_post_visit_writes_row(
    auth_client: AsyncClient, test_db: AsyncSession, patron: User
):
    resp = await auth_client.post(
        "/api/v1/hub-visits",
        json={"hub_slug": "library-hub", "item_path": "/staff/library/branches"},
    )
    assert resp.status_code == 204

    result = await test_db.execute(
        select(UserHubVisit).where(UserHubVisit.user_id == patron.id)
    )
    rows = result.scalars().all()
    assert len(rows) == 1
    assert rows[0].hub_slug == "library-hub"
    assert rows[0].item_path == "/staff/library/branches"
    assert rows[0].visited_at is not None


@pytest.mark.asyncio
async def test_post_visit_no_dedup(auth_client: AsyncClient, test_db: AsyncSession):
    payload = {"hub_slug": "report-hub", "item_path": "/staff/reports/x"}
    for _ in range(3):
        resp = await auth_client.post("/api/v1/hub-visits", json=payload)
        assert resp.status_code == 204

    result = await test_db.execute(select(UserHubVisit))
    assert len(result.scalars().all()) == 3


@pytest.mark.asyncio
async def test_auth_required(test_db: AsyncSession):
    from app.core.database import get_db
    from app.main import app

    async def override_get_db():
        yield test_db

    app.dependency_overrides[get_db] = override_get_db
    app.state.setup_complete = True
    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as ac:
            resp = await ac.post(
                "/api/v1/hub-visits",
                json={"hub_slug": "report-hub", "item_path": "/x"},
            )
            assert resp.status_code in (401, 403)
    finally:
        app.dependency_overrides.pop(get_db, None)
