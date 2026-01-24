"""
Authorization module for LSC Library.
Provides permission and role settings checking.
"""

import logging
from functools import lru_cache
from typing import Callable

from fastapi import Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..api.v1.auth import get_current_user
from ..core.database import get_db
from ..models.permission import Permission, RolePermission, RoleSettings
from ..models.user import User, UserRole

logger = logging.getLogger(__name__)

# =============================================================================
# Permission Caching
# =============================================================================

_permissions_cache: dict[UserRole, set[str]] = {}
_role_settings_cache: dict[UserRole, RoleSettings] = {}


def clear_permissions_cache() -> None:
    """Clear the permissions cache to force reload on next access."""
    global _permissions_cache
    _permissions_cache.clear()
    logger.info("Permissions cache cleared")


async def load_permissions_cache(db: AsyncSession) -> None:
    """Load all role permissions into memory cache."""
    global _permissions_cache
    _permissions_cache.clear()

    result = await db.execute(
        select(RolePermission, Permission).join(
            Permission, RolePermission.permission_id == Permission.id
        )
    )

    for rp, perm in result.all():
        if rp.role not in _permissions_cache:
            _permissions_cache[rp.role] = set()
        _permissions_cache[rp.role].add(perm.code)


async def load_role_settings_cache(db: AsyncSession) -> None:
    """Load all role settings into memory cache."""
    global _role_settings_cache
    _role_settings_cache.clear()

    result = await db.execute(select(RoleSettings))
    for settings in result.scalars().all():
        _role_settings_cache[settings.role] = settings


# =============================================================================
# Permission Checking
# =============================================================================


async def get_user_permissions(user: User, db: AsyncSession) -> set[str]:
    """Get all permission codes for a user based on their role."""
    if not _permissions_cache:
        await load_permissions_cache(db)

    return _permissions_cache.get(user.role, set())


async def has_permission(user: User, permission_code: str, db: AsyncSession) -> bool:
    """Check if user has a specific permission."""
    permissions = await get_user_permissions(user, db)
    return permission_code in permissions


def require_permission(permission_code: str) -> Callable:
    """
    Dependency factory that requires a specific permission.

    Usage:
        @router.get("/patrons", dependencies=[Depends(require_permission("view_patrons"))])
        async def list_patrons(...):
            ...
    """

    async def permission_dependency(
        current_user: User = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ) -> User:
        if not await has_permission(current_user, permission_code, db):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Permission required: {permission_code}",
            )
        return current_user

    return permission_dependency


def require_any_permission(*permission_codes: str) -> Callable:
    """
    Dependency factory that requires ANY of the specified permissions.
    """

    async def permission_dependency(
        current_user: User = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ) -> User:
        user_perms = await get_user_permissions(current_user, db)
        if not any(p in user_perms for p in permission_codes):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"One of these permissions required: {', '.join(permission_codes)}",
            )
        return current_user

    return permission_dependency


def require_all_permissions(*permission_codes: str) -> Callable:
    """
    Dependency factory that requires ALL of the specified permissions.
    """

    async def permission_dependency(
        current_user: User = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ) -> User:
        user_perms = await get_user_permissions(current_user, db)
        missing = [p for p in permission_codes if p not in user_perms]
        if missing:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Permissions required: {', '.join(missing)}",
            )
        return current_user

    return permission_dependency


# =============================================================================
# Role Settings
# =============================================================================


async def get_role_settings(role: UserRole, db: AsyncSession) -> RoleSettings | None:
    """Get settings for a specific role."""
    if not _role_settings_cache:
        await load_role_settings_cache(db)

    return _role_settings_cache.get(role)


async def get_user_role_settings(user: User, db: AsyncSession) -> RoleSettings | None:
    """Get role settings for a user."""
    return await get_role_settings(user.role, db)


# =============================================================================
# Convenience Functions
# =============================================================================


async def can_checkout(user: User, db: AsyncSession) -> bool:
    """Check if user can check out items (either as patron or staff doing checkout)."""
    return await has_permission(user, "checkout", db)


async def can_access_adult_content(user: User, db: AsyncSession) -> bool:
    """Check if user can access adult content."""
    settings = await get_user_role_settings(user, db)
    if settings:
        return settings.can_access_adult_content
    return await has_permission(user, "access_adult_content", db)


async def is_fine_exempt(user: User, db: AsyncSession) -> bool:
    """Check if user is exempt from fines."""
    settings = await get_user_role_settings(user, db)
    return settings.fine_exempt if settings else False


async def get_checkout_limit(user: User, db: AsyncSession) -> int:
    """Get maximum number of checkouts for a user."""
    settings = await get_user_role_settings(user, db)
    return settings.max_checkouts if settings else 10


async def get_checkout_duration(user: User, db: AsyncSession) -> int:
    """Get checkout duration in days for a user."""
    settings = await get_user_role_settings(user, db)
    return settings.checkout_duration_days if settings else 21


async def get_max_renewals(user: User, db: AsyncSession) -> int:
    """Get maximum renewals allowed for a user."""
    settings = await get_user_role_settings(user, db)
    return settings.max_renewals if settings else 2
