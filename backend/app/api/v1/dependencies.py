# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Centralized Authorization Dependencies

This module provides standardized authentication and authorization dependencies
for all API endpoints. Use these instead of defining local authorization helpers.

Usage:
    from .dependencies import require_staff, require_admin, require_super_admin, get_age_verified_user

    @router.get("/protected")
    async def protected_endpoint(user: User = Depends(require_staff)):
        ...

"""

from typing import Optional

from fastapi import Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User, UserRole

# SECURITY: Auth module must import successfully. No fallback — fail loud, not open.
from .auth import get_current_user, get_optional_user

# Alias for backward compatibility
get_current_user_optional = get_optional_user


# =============================================================================
# Role-Based Authorization Dependencies
# =============================================================================


async def require_authenticated(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Dependency that requires any authenticated user.
    This is essentially an alias for get_current_user with explicit intent.
    """
    return current_user


async def require_patron(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Dependency that requires PATRON role (non-staff/admin users).

    Use for:
    - Patron-facing operations
    - Account management
    - Circulation operations
    - Reading history
    """
    if current_user.role != UserRole.PATRON:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Patron access required",
        )
    return current_user


async def require_staff(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Dependency that requires STAFF, ADMIN, or SUPER_ADMIN role.

    Use for:
    - Staff dashboard access
    - Patron management
    - Circulation operations
    - Catalog management
    - Reports and analytics
    - Fines management
    """
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR, UserRole.LEGAL]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Staff or admin role required",
        )
    return current_user


async def require_admin(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Dependency that requires ADMIN or SUPER_ADMIN role.

    Use for:
    - User management
    - System configuration
    - AI settings
    - Training/skill management
    """
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    return current_user


async def require_director(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Dependency that requires DIRECTOR, ADMIN, or SUPER_ADMIN role.

    Use for:
    - Library director operations
    - Strategic planning
    - High-level administrative functions
    """
    if current_user.role not in [UserRole.DIRECTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Director access required",
        )
    return current_user


async def require_super_admin(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Dependency that requires SUPER_ADMIN role only.

    Use for:
    - Creating/promoting users to SUPER_ADMIN
    - Critical system operations
    """
    if current_user.role != UserRole.SUPER_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Super admin access required",
        )
    return current_user


async def require_library_admin(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Dependency that requires LIBRARY_ADMIN role specifically.

    A library-scoped admin role for enhancements like connection-group
    lifecycle CRUD, childcare session management, and similar branch/library
    administrative surfaces. Distinct from system-level ADMIN: this is for
    staff who run a single library's programmatic offerings, not the
    deployment as a whole.

    Use for:
    - Connection Groups lifecycle CRUD
    - Childcare session management
    - Library-scoped enhancement endpoints
    """
    if current_user.role != UserRole.LIBRARY_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="library_admin role required",
        )
    return current_user


# =============================================================================
# Allow-list Role Factory (PR-3 guardrails primitive)
# =============================================================================


def require_role(*allowed: UserRole):
    """
    Allow-list role dependency factory.

    Returns a FastAPI dependency that 403s unless current_user.role is in
    the *allowed* set. Use this for ad-hoc role gates rather than writing
    inline if current_user.role ... checks (which historically
    omitted SUPER_ADMIN/DIRECTOR/LEGAL — see PR #689).

    Example:
        @router.post("/foo", dependencies=[Depends(require_role(UserRole.ADMIN, UserRole.SUPER_ADMIN))])
    """
    allowed_set = frozenset(allowed)

    async def _checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_set:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient role",
            )
        return current_user

    _checker.__name__ = f"require_role_{chr(95).join(r.value for r in allowed)}"
    return _checker


# =============================================================================
# Helper Functions for In-Endpoint Authorization
# =============================================================================


def is_staff_or_admin(user: User) -> bool:
    """Check if user has STAFF, ADMIN, or SUPER_ADMIN role."""
    return user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR, UserRole.LEGAL]


def is_admin(user: User) -> bool:
    """Check if user has ADMIN or SUPER_ADMIN role."""
    return user.role in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]


def is_super_admin(user: User) -> bool:
    """Check if user has SUPER_ADMIN role."""
    return user.role == UserRole.SUPER_ADMIN


def check_staff_access(user: User) -> None:
    """
    Raise HTTPException if user doesn't have staff access.
    Use when you need to check authorization inside an endpoint body.
    """
    if not is_staff_or_admin(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Staff or admin role required",
        )


def check_admin_access(user: User) -> None:
    """
    Raise HTTPException if user doesn't have admin access.
    Use when you need to check authorization inside an endpoint body.
    """
    if not is_admin(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )


def can_access_course(user: User, course) -> bool:
    """Check if user has permission to access a course based on role and access_level."""
    if course.access_level == "patron":
        return True
    if course.access_level == "staff" and is_staff_or_admin(user):
        return True
    if course.access_level == "admin" and is_admin(user):
        return True
    return False


