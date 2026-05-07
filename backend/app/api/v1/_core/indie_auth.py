# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Shared auth helpers for indie platform endpoints.

Two usage patterns:

    # 1. As a FastAPI dependency (preferred for new code):
    from ._core.indie_auth import require_indie_admin

    @router.get("/endpoint")
    async def my_endpoint(user: User = Depends(require_indie_admin), ...):
        ...

    # 2. Inline check (for existing endpoints that already have current_user):
    from ._core.indie_auth import check_indie_admin

    async def my_endpoint(current_user: User = Depends(get_current_user), ...):
        check_indie_admin(current_user)
"""

from fastapi import Depends, HTTPException, status

from ....models.user import User, UserRole
from ..auth import get_current_user
from ..indie.error_codes import error_detail

STAFF_ROLES = (UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR, UserRole.STAFF)


def check_indie_admin(user: User) -> None:
    """Check that user has a staff-level role. Raises 403 if not."""
    if user.role not in STAFF_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=error_detail("ADMIN_REQUIRED"),
        )


async def require_indie_admin(
    current_user: User = Depends(get_current_user),
) -> User:
    """FastAPI dependency: require staff-level role for indie admin endpoints."""
    check_indie_admin(current_user)
    return current_user
