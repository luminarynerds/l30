"""Common utilities and shared imports for strategic planning modules."""

from fastapi import HTTPException, status
from app.models.user import User


def require_staff(current_user: User) -> User:
    """Ensure user is staff or admin."""
    if current_user.role not in ["STAFF", "ADMIN", "SUPER_ADMIN", "DIRECTOR"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Staff access required")
    return current_user


def require_admin(current_user: User) -> User:
    """Ensure user is an admin."""
    if current_user.role not in ["ADMIN", "SUPER_ADMIN"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
    return current_user
