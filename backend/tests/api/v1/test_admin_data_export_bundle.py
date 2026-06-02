# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Tests for admin data-export bundle — Task 1 scaffold.

Covers:
- require_director_or_super_admin: raises 403 for UserRole.ADMIN
- require_director_or_super_admin: returns user for UserRole.DIRECTOR
- require_director_or_super_admin: returns user for UserRole.SUPER_ADMIN
"""

import pytest

from app.api.v1.dependencies import require_director_or_super_admin
from app.models.user import User, UserRole


def _make_user(role: UserRole) -> User:
    """Construct a transient User with the given role (no DB session needed)."""
    return User(
        email=f"{role.value}@example.com",
        first_name="Test",
        last_name="User",
        role=role,
    )


@pytest.mark.asyncio
async def test_require_director_or_super_admin_blocks_admin():
    from fastapi import HTTPException

    user = _make_user(UserRole.ADMIN)
    with pytest.raises(HTTPException) as exc_info:
        await require_director_or_super_admin(current_user=user)
    assert exc_info.value.status_code == 403


@pytest.mark.asyncio
async def test_require_director_or_super_admin_allows_director():
    user = _make_user(UserRole.DIRECTOR)
    result = await require_director_or_super_admin(current_user=user)
    assert result is user


@pytest.mark.asyncio
async def test_require_director_or_super_admin_allows_super_admin():
    user = _make_user(UserRole.SUPER_ADMIN)
    result = await require_director_or_super_admin(current_user=user)
    assert result is user
