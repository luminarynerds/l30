# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Security regression: board minutes + document-version reads require staff auth.

Three endpoints previously had no auth dependency and no seal/visibility check,
so any unauthenticated caller could enumerate IDs and read them:

  - GET /api/v1/board/meetings/{id}/minutes        (full minutes, incl. sealed
                                                     executive-session content)
  - GET /api/v1/board/documents/{id}/versions      (file_url of every version,
                                                     incl. drafts / non-public docs)
  - GET /api/v1/board/documents/{id}/versions/{n}

These tests pin the fixed behavior:
  1. Unauthenticated -> 401 (auth dependency runs before the handler, so a
     non-existent id still returns 401, not 404/200).
  2. Authenticated staff -> reaches the handler (404 for the missing record),
     proving the guard doesn't block legitimate staff access.

Public, approved, non-sealed minutes remain available as a PDF via
/api/v1/board/public/meetings/{id}/minutes, which is unchanged.
"""

import pytest
from httpx import AsyncClient

from app.api.v1.auth import get_current_user
from app.main import app
from app.models.user import User, UserRole

pytestmark = pytest.mark.asyncio

_MISSING_ID = 999999

_GUARDED_PATHS = [
    f"/api/v1/board/meetings/{_MISSING_ID}/minutes",
    f"/api/v1/board/documents/{_MISSING_ID}/versions",
    f"/api/v1/board/documents/{_MISSING_ID}/versions/1",
]


@pytest.mark.parametrize("path", _GUARDED_PATHS)
async def test_unauthenticated_is_rejected(client: AsyncClient, path: str):
    """No credentials -> 401 from the auth dependency, never a handler response."""
    response = await client.get(path)
    assert response.status_code == 401, (
        f"{path} returned {response.status_code}; expected 401. "
        "A 200/404 means the endpoint reached its handler without auth."
    )


@pytest.mark.parametrize("path", _GUARDED_PATHS)
async def test_staff_reaches_handler(client: AsyncClient, path: str):
    """Authenticated staff passes the guard and reaches the handler (404 here)."""
    staff = User(
        id=1,
        email="staff.authz@example.com",
        first_name="Board",
        last_name="Staff",
        role=UserRole.STAFF,
        is_active=True,
    )
    app.dependency_overrides[get_current_user] = lambda: staff
    try:
        response = await client.get(path)
    finally:
        app.dependency_overrides.pop(get_current_user, None)

    assert response.status_code == 404, (
        f"{path} returned {response.status_code} for staff; expected 404 "
        "(record does not exist). A 401/403 means the guard wrongly blocked staff."
    )


@pytest.mark.parametrize("path", _GUARDED_PATHS)
async def test_patron_is_forbidden(client: AsyncClient, path: str):
    """A non-staff authenticated user is rejected with 403."""
    patron = User(
        id=2,
        email="patron.authz@example.com",
        first_name="Reg",
        last_name="Patron",
        role=UserRole.PATRON,
        is_active=True,
    )
    app.dependency_overrides[get_current_user] = lambda: patron
    try:
        response = await client.get(path)
    finally:
        app.dependency_overrides.pop(get_current_user, None)

    assert response.status_code == 403, (
        f"{path} returned {response.status_code} for a patron; expected 403."
    )
