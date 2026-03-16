"""Outreach authorization helpers and shared utilities."""

from fastapi import Depends, HTTPException, status

from ....models.user import User, UserRole
from ..auth import get_current_user


def require_staff(user: User = Depends(get_current_user)) -> User:
    """Require staff access."""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Staff access required")
    return user
