"""
Centralized Authorization Dependencies

This module provides standardized authentication and authorization dependencies
for all API endpoints. Use these instead of defining local authorization helpers.

Usage:
    from .dependencies import require_staff, require_admin, require_super_admin, get_age_verified_user

    @router.get("/protected")
    async def protected_endpoint(user: User = Depends(require_staff)):
        ...

    @router.get("/cannabis-content")
    async def cannabis_endpoint(verified_user: User = Depends(get_age_verified_user)):
        ...
"""

from typing import Optional

from fastapi import Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User, UserRole
from ...services.cannabis import CannabisService as CannabisStrainService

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
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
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


# =============================================================================
# Helper Functions for In-Endpoint Authorization
# =============================================================================


def is_staff_or_admin(user: User) -> bool:
    """Check if user has STAFF, ADMIN, or SUPER_ADMIN role."""
    return user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]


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


# =============================================================================
# Cannabis Content Access Dependencies
# =============================================================================


async def get_age_verified_user(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Dependency that requires age verification (21+).

    This dependency checks if the current user has verified their age and
    returns the authenticated user. It raises a 403 Forbidden exception if
    the user has not completed age verification.

    Use this dependency for any endpoint that serves cannabis-related content
    to ensure age verification compliance.

    Usage in endpoints:
        @router.get("/strains")
        async def list_strains(
            verified_user: User = Depends(get_age_verified_user),
        ):
            # verified_user is guaranteed to be age-verified
            pass

    Returns:
        User: The authenticated and age-verified user

    Raises:
        HTTPException: 403 Forbidden if user has not verified their age
    """
    verification = await CannabisStrainService.check_age_verification(
        db, current_user.id
    )
    if not verification:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Age verification required. You must confirm you are 21+ to access cannabis strain information.",
        )
    return current_user


async def verify_age_for_user(
    db: AsyncSession,
    user: Optional[User],
) -> bool:
    """
    Check if an optional user has age verification.

    This helper is useful for conditional age verification checks within
    endpoint bodies where the user is optional.

    Args:
        db: Database session
        user: The user to check (can be None)

    Returns:
        bool: True if user is verified, False if not verified or user is None

    Raises:
        HTTPException: If the function is used where it should raise instead
    """
    if not user:
        return False
    verification = await CannabisStrainService.check_age_verification(db, user.id)
    return verification is not None
