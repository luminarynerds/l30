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

@router.patch("/enrollment/my/preferences", response_model=ReadingPreferenceProfileResponse)
async def update_my_reading_preferences(
    data: ReadingPreferenceProfileUpdate,
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Update reading preferences (patron-facing)."""
    # Get patron's enrollment
    enrollment_result = await db.execute(
        select(HomeDeliveryEnrollment)
        .where(HomeDeliveryEnrollment.patron_id == current_user.id)
    )
    enrollment = enrollment_result.scalar_one_or_none()

    if not enrollment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No enrollment found")

    result = await db.execute(
        select(ReadingPreferenceProfile)
        .where(ReadingPreferenceProfile.enrollment_id == enrollment.id)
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


@router.post("/enrollment/my/pause", response_model=HomeDeliveryEnrollmentResponse)
async def pause_my_enrollment(
    pause_until: Optional[date] = Query(None, description="Date to automatically resume"),
    reason: Optional[str] = Query(None, max_length=500),
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Pause home delivery enrollment (patron-facing)."""
    result = await db.execute(
        select(HomeDeliveryEnrollment)
        .options(
            selectinload(HomeDeliveryEnrollment.reading_preferences),
            selectinload(HomeDeliveryEnrollment.assigned_volunteer).joinedload(DeliveryVolunteer.user)
        )
        .where(
            HomeDeliveryEnrollment.patron_id == current_user.id,
            HomeDeliveryEnrollment.status == HomeDeliveryEnrollmentStatus.active
        )
    )
    enrollment = result.scalar_one_or_none()

    if not enrollment:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active enrollment found"
        )

    try:
        from datetime import timezone as tz
        enrollment.status = HomeDeliveryEnrollmentStatus.paused
        enrollment.paused_at = datetime.now(tz.utc)
        enrollment.pause_reason = reason or "Paused by patron"
        enrollment.pause_until = pause_until

        await db.commit()
        await db.refresh(enrollment)

        return _build_enrollment_response(enrollment, current_user)
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/enrollment/my/resume", response_model=HomeDeliveryEnrollmentResponse)
async def resume_my_enrollment(
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Resume paused home delivery enrollment (patron-facing)."""
    result = await db.execute(
        select(HomeDeliveryEnrollment)
        .options(
            selectinload(HomeDeliveryEnrollment.reading_preferences),
            selectinload(HomeDeliveryEnrollment.assigned_volunteer).joinedload(DeliveryVolunteer.user)
        )
        .where(
            HomeDeliveryEnrollment.patron_id == current_user.id,
            HomeDeliveryEnrollment.status == HomeDeliveryEnrollmentStatus.paused
        )
    )
    enrollment = result.scalar_one_or_none()

    if not enrollment:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No paused enrollment found"
        )

    enrollment.status = HomeDeliveryEnrollmentStatus.active
    enrollment.paused_at = None
    enrollment.pause_reason = None
    enrollment.pause_until = None

    # Calculate next delivery date
    next_delivery = await HomeDeliveryEnrollmentService.calculate_next_delivery_date(
        enrollment.delivery_frequency,
        enrollment.preferred_day
    )
    enrollment.next_scheduled_delivery = next_delivery

    await db.commit()
    await db.refresh(enrollment)

    return _build_enrollment_response(enrollment, current_user)


@router.patch("/enrollment/my", response_model=HomeDeliveryEnrollmentResponse)
async def update_my_enrollment(
    delivery_instructions: Optional[str] = Query(None, max_length=1000),
    contact_phone: Optional[str] = Query(None, max_length=20),
    alternate_contact_name: Optional[str] = Query(None, max_length=200),
    alternate_contact_phone: Optional[str] = Query(None, max_length=20),
    preferred_day: Optional[str] = Query(None, max_length=20),
    preferred_time_start: Optional[str] = Query(None, pattern=r"^\d{2}:\d{2}$"),
    preferred_time_end: Optional[str] = Query(None, pattern=r"^\d{2}:\d{2}$"),
    current_user: User = Depends(require_authenticated),
    db: AsyncSession = Depends(get_db),
):
    """Update enrollment details (patron-facing, limited fields)."""
    result = await db.execute(
        select(HomeDeliveryEnrollment)
        .options(
            selectinload(HomeDeliveryEnrollment.reading_preferences),
            selectinload(HomeDeliveryEnrollment.assigned_volunteer).joinedload(DeliveryVolunteer.user)
        )
        .where(HomeDeliveryEnrollment.patron_id == current_user.id)
    )
    enrollment = result.scalar_one_or_none()

    if not enrollment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No enrollment found")

    # Update only allowed fields
    if delivery_instructions is not None:
        enrollment.delivery_instructions = delivery_instructions
    if contact_phone is not None:
        enrollment.contact_phone = contact_phone
    if alternate_contact_name is not None:
        enrollment.alternate_contact_name = alternate_contact_name
    if alternate_contact_phone is not None:
        enrollment.alternate_contact_phone = alternate_contact_phone
    if preferred_day is not None:
        enrollment.preferred_day = preferred_day
    if preferred_time_start is not None:
        enrollment.preferred_time_start = preferred_time_start
    if preferred_time_end is not None:
        enrollment.preferred_time_end = preferred_time_end

    await db.commit()
    await db.refresh(enrollment)

    return _build_enrollment_response(enrollment, current_user)


