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

def _build_enrollment_response(
    enrollment: HomeDeliveryEnrollment,
    patron: Optional[User] = None
) -> HomeDeliveryEnrollmentResponse:
    """Build enrollment response with all related data."""
    patron = patron or enrollment.patron

    reading_prefs = None
    if enrollment.reading_preferences:
        reading_prefs = ReadingPreferenceProfileResponse.model_validate(enrollment.reading_preferences)

    volunteer_name = None
    if enrollment.assigned_volunteer and enrollment.assigned_volunteer.user:
        volunteer_name = enrollment.assigned_volunteer.user.full_name

    return HomeDeliveryEnrollmentResponse(
        id=enrollment.id,
        patron_id=enrollment.patron_id,
        patron_name=patron.full_name if patron else None,
        patron_library_card=patron.library_card if patron else None,
        application_id=enrollment.application_id,
        status=enrollment.status,
        delivery_address=enrollment.delivery_address,
        delivery_instructions=enrollment.delivery_instructions,
        contact_phone=enrollment.contact_phone,
        alternate_contact_name=enrollment.alternate_contact_name,
        alternate_contact_phone=enrollment.alternate_contact_phone,
        delivery_frequency=enrollment.delivery_frequency,
        preferred_day=enrollment.preferred_day,
        preferred_time_start=enrollment.preferred_time_start,
        preferred_time_end=enrollment.preferred_time_end,
        next_scheduled_delivery=enrollment.next_scheduled_delivery,
        assigned_volunteer_id=enrollment.assigned_volunteer_id,
        assigned_volunteer_name=volunteer_name,
        enrolled_at=enrollment.enrolled_at,
        paused_at=enrollment.paused_at,
        pause_reason=enrollment.pause_reason,
        pause_until=enrollment.pause_until,
        total_deliveries=enrollment.total_deliveries,
        last_delivery_date=enrollment.last_delivery_date,
        reading_preferences=reading_prefs
    )


@router.get("/enrollment/my/pause")
async def get_enrollment_my_pause(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_authenticated),
):
    """
    Get information about pausing home delivery enrollment.

    Returns current enrollment status and pause capabilities.
    """
    result = await db.execute(
        select(HomeDeliveryEnrollment)
        .where(HomeDeliveryEnrollment.patron_id == current_user.id)
    )
    enrollment = result.scalar_one_or_none()

    if not enrollment:
        return {
            "endpoint": "POST /home-delivery/enrollment/my/pause",
            "description": "Pause your home delivery enrollment",
            "enrolled": False,
            "message": "No active enrollment found",
        }

    return {
        "endpoint": "POST /home-delivery/enrollment/my/pause",
        "description": "Pause your home delivery enrollment",
        "enrolled": True,
        "current_status": enrollment.status.value,
        "can_pause": enrollment.status == HomeDeliveryEnrollmentStatus.active,
        "optional_parameters": {
            "pause_until": "Date to automatically resume (YYYY-MM-DD)",
            "reason": "Reason for pausing (optional)",
        },
        "notes": "Your deliveries will be temporarily stopped. You can resume at any time.",
    }



@router.get("/enrollment/my/preferences")
async def get_enrollment_my_preferences(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_authenticated),
):
    """
    Get current reading preferences for user's home delivery enrollment.

    Returns the patron's reading preference profile if enrolled.
    """
    # Get patron's enrollment
    enrollment_result = await db.execute(
        select(HomeDeliveryEnrollment)
        .where(HomeDeliveryEnrollment.patron_id == current_user.id)
    )
    enrollment = enrollment_result.scalar_one_or_none()

    if not enrollment:
        return {
            "endpoint": "PATCH /home-delivery/enrollment/my/preferences",
            "description": "Update your reading preferences",
            "enrolled": False,
            "message": "No enrollment found",
        }

    # Get reading preferences
    result = await db.execute(
        select(ReadingPreferenceProfile)
        .where(ReadingPreferenceProfile.enrollment_id == enrollment.id)
    )
    prefs = result.scalar_one_or_none()

    if not prefs:
        return {
            "endpoint": "PATCH /home-delivery/enrollment/my/preferences",
            "description": "Update your reading preferences",
            "enrolled": True,
            "preferences": None,
            "message": "No preferences profile found",
        }

    return {
        "endpoint": "PATCH /home-delivery/enrollment/my/preferences",
        "description": "Update your reading preferences",
        "enrolled": True,
        "current_preferences": ReadingPreferenceProfileResponse.model_validate(prefs).model_dump(),
        "updatable_fields": [
            "preferred_genres",
            "preferred_formats",
            "preferred_authors",
            "reading_level",
            "interests",
            "exclusions",
            "items_per_delivery",
            "prefer_fiction",
            "prefer_nonfiction",
            "prefer_large_print",
            "prefer_audiobooks",
        ],
    }



@router.get("/enrollment/my/resume")
async def get_enrollment_my_resume(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_authenticated),
):
    """
    Get information about resuming paused home delivery enrollment.

    Returns current pause status and resume capabilities.
    """
    result = await db.execute(
        select(HomeDeliveryEnrollment)
        .where(HomeDeliveryEnrollment.patron_id == current_user.id)
    )
    enrollment = result.scalar_one_or_none()

    if not enrollment:
        return {
            "endpoint": "POST /home-delivery/enrollment/my/resume",
            "description": "Resume your paused home delivery enrollment",
            "enrolled": False,
            "message": "No enrollment found",
        }

    return {
        "endpoint": "POST /home-delivery/enrollment/my/resume",
        "description": "Resume your paused home delivery enrollment",
        "enrolled": True,
        "current_status": enrollment.status.value,
        "can_resume": enrollment.status == HomeDeliveryEnrollmentStatus.paused,
        "paused_at": enrollment.paused_at.isoformat() if enrollment.paused_at else None,
        "pause_reason": enrollment.pause_reason,
        "pause_until": enrollment.pause_until.isoformat() if enrollment.pause_until else None,
        "notes": "Resuming will reactivate your deliveries and calculate your next delivery date.",
    }



@router.get("/item-requests")
async def get_item_requests(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_authenticated),
):
    """
    Get information about creating item requests.

    Returns guidance on how to request items for next delivery.
    """
    # Check if user has active enrollment
    enrollment_result = await db.execute(
        select(HomeDeliveryEnrollment)
        .where(
            HomeDeliveryEnrollment.patron_id == current_user.id,
            HomeDeliveryEnrollment.status == HomeDeliveryEnrollmentStatus.active
        )
    )
    enrollment = enrollment_result.scalar_one_or_none()

    if not enrollment:
        return {
            "endpoint": "POST /home-delivery/item-requests",
            "description": "Request specific items for your next delivery",
            "enrolled": False,
            "can_request": False,
            "message": "You must have an active home delivery enrollment to request items",
        }

    # Get count of pending requests
    pending_count_result = await db.execute(
        select(func.count(HomeDeliveryItemRequest.id)).where(
            HomeDeliveryItemRequest.enrollment_id == enrollment.id,
            HomeDeliveryItemRequest.fulfilled == False
        )
    )
    pending_count = pending_count_result.scalar() or 0

    return {
        "endpoint": "POST /home-delivery/item-requests",
        "description": "Request specific items for your next delivery",
        "enrolled": True,
        "can_request": True,
        "enrollment_id": enrollment.id,
        "next_delivery": enrollment.next_scheduled_delivery.isoformat() if enrollment.next_scheduled_delivery else None,
        "pending_requests": pending_count,
        "required_fields": ["request_type", "title"],
        "optional_fields": ["author", "isbn", "catalog_item_id", "notes", "priority"],
        "request_types": ["specific_item", "subject_area", "author_works", "similar_to"],
        "notes": "Requests will be fulfilled for your next scheduled delivery.",
    }

