from datetime import date, datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload, selectinload
from ....core.database import get_db
from ....models.home_delivery import *
from ....models.user import User
from ....schemas.home_delivery import *
from ....services.home_delivery_service import *
from ..auth import get_current_user
from ..dependencies import require_authenticated, require_staff

router = APIRouter()

# ============================================================================

@router.get("/staff/enrollments/{enrollment_id}/preferences", response_model=ReadingPreferenceProfileResponse)
async def get_reading_preferences(
    enrollment_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get reading preferences for an enrollment."""
    result = await db.execute(
        select(ReadingPreferenceProfile)
        .where(ReadingPreferenceProfile.enrollment_id == enrollment_id)
    )
    prefs = result.scalar_one_or_none()

    if not prefs:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reading preferences not found")

    return ReadingPreferenceProfileResponse.model_validate(prefs)


@router.patch("/staff/enrollments/{enrollment_id}/preferences", response_model=ReadingPreferenceProfileResponse)
async def update_reading_preferences(
    enrollment_id: int,
    data: ReadingPreferenceProfileUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update reading preferences for an enrollment."""
    result = await db.execute(
        select(ReadingPreferenceProfile)
        .where(ReadingPreferenceProfile.enrollment_id == enrollment_id)
    )
    prefs = result.scalar_one_or_none()

    if not prefs:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reading preferences not found")

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(prefs, key, value)

    await db.commit()
    await db.refresh(prefs)

    return ReadingPreferenceProfileResponse.model_validate(prefs)


