"""Circulation module shared helpers, constants, and dependencies."""

import logging
from fastapi import Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.authorization import get_user_role_settings
from ....core.database import get_db
from ....models.circulation import Hold, HoldStatus
from ....models.multi_branch import Branch
from ....models.user import User, UserRole
from ..auth import get_current_user

logger = logging.getLogger(__name__)

HOLD_EXPIRY_DAYS = 7


def require_admin_for_jobs(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that requires admin role for background job endpoints."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(
            status_code=403,
            detail="Admin role required for background job endpoints",
        )
    return current_user

router = APIRouter(prefix="/circulation", tags=["circulation"])

# Re-export utility functions from services for backward compatibility
HOLD_EXPIRY_DAYS = 7


async def get_user_hold_expiry(user, db):
    """Get hold expiry in days for a user based on their role."""
    settings = await get_user_role_settings(user, db)
    return settings.hold_duration_days if settings else HOLD_EXPIRY_DAYS


async def check_hold_limit(user, db):
    """Raise exception if user has reached hold limit.

    Uses SELECT FOR UPDATE on user's active holds to prevent TOCTOU race
    where concurrent hold placements could exceed the limit.
    """
    settings = await get_user_role_settings(user, db)
    max_holds = settings.max_holds if settings else 5

    # Lock the user's active holds to prevent race condition
    result = await db.execute(
        select(Hold.id)
        .where(
            Hold.user_id == user.id,
            Hold.status.in_([HoldStatus.pending, HoldStatus.ready]),
        )
        .with_for_update()
    )
    holds = result.scalars().all()
    current_count = len(holds)

    if current_count >= max_holds:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"You have {current_count} items on hold, which is your maximum of {max_holds}. To place a new hold, cancel at least 1 existing hold first. Go to My Account > Holds to manage your holds.",
        )


async def validate_pickup_location(db: AsyncSession, pickup_location_id: int | None) -> None:
    """Ensure pickup location points at a valid branch when provided."""
    if pickup_location_id is None:
        return

    branch_result = await db.execute(
        select(Branch.id).where(Branch.id == pickup_location_id)
    )
    if branch_result.scalar_one_or_none() is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid pickup_location_id: {pickup_location_id}",
        )

