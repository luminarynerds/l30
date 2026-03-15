from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....models.learning import Course, Enrollment, Lesson, LessonProgress, Module, ExternalResource, ExternalResourceEnrollment, UserPreferences
from ....models.user import User, UserRole
from ....schemas.learning import *
from ..auth import get_current_user, get_current_user_optional

router = APIRouter()

from .common import *

@router.get("/external-resources", response_model=List[ExternalResourceResponse])
async def list_external_resources(
    difficulty: Optional[str] = None,
    topic: Optional[str] = None,
    featured_only: bool = False,
    skip: int = 0,
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """List external resources with optional filtering by difficulty and topic."""
    query = select(ExternalResource)

    # Filter by access level
    if current_user is None:
        query = query.where(ExternalResource.access_level == "patron")
    elif current_user.role == UserRole.PATRON:
        query = query.where(ExternalResource.access_level == "patron")
    elif current_user.role == UserRole.STAFF:
        query = query.where(ExternalResource.access_level.in_(["patron", "staff"]))

    # Filter by difficulty
    if difficulty and difficulty != "all":
        query = query.where(ExternalResource.difficulty == difficulty)

    # Filter by topic (check if topic is in topics array)
    if topic:
        query = query.where(ExternalResource.topics.contains([topic]))

    # Filter by featured
    if featured_only:
        query = query.where(ExternalResource.is_featured == True)

    query = query.order_by(ExternalResource.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/external-resources/{resource_id}", response_model=ExternalResourceResponse)
async def get_external_resource(
    resource_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """Get a specific external resource."""
    resource = await get_or_404(db, ExternalResource, resource_id, "Resource not found")

    # Check access level
    if current_user is None:
        if resource.access_level != "patron":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="You don't have access to this resource"
            )
    elif current_user.role == UserRole.PATRON:
        if resource.access_level != "patron":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="You don't have access to this resource"
            )
    elif current_user.role == UserRole.STAFF:
        if resource.access_level not in ["patron", "staff"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="You don't have access to this resource"
            )

    return resource


@router.post("/external-resources", response_model=ExternalResourceResponse, status_code=status.HTTP_201_CREATED)
async def create_external_resource(
    resource_in: ExternalResourceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new external resource (staff/admin only)."""
    if not is_staff_or_admin(current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only staff and admins can create resources")

    # Check if URL already exists
    existing = await db.execute(
        select(ExternalResource).where(ExternalResource.source_url == resource_in.source_url)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Resource with this URL already exists")

    resource = ExternalResource(**resource_in.dict())
    db.add(resource)
    await db.commit()
    await db.refresh(resource)
    return resource


@router.patch("/external-resources/{resource_id}", response_model=ExternalResourceResponse)
async def update_external_resource(
    resource_id: int,
    resource_in: ExternalResourceUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update an external resource (staff/admin only)."""
    if not is_staff_or_admin(current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only staff and admins can update resources")

    resource = await get_or_404(db, ExternalResource, resource_id, "Resource not found")

    update_data = resource_in.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(resource, field, value)

    db.add(resource)
    await db.commit()
    await db.refresh(resource)
    return resource


@router.delete("/external-resources/{resource_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_external_resource(
    resource_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete an external resource (staff/admin only)."""
    if not is_staff_or_admin(current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only staff and admins can delete resources")

    resource = await get_or_404(db, ExternalResource, resource_id, "Resource not found")

    await db.delete(resource)
    await db.commit()


@router.post("/external-resources/{resource_id}/click", status_code=status.HTTP_201_CREATED)
async def track_external_resource_click(
    resource_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Track when a user clicks on an external resource."""
    # Check resource exists
    resource_result = await db.execute(
        select(ExternalResource).where(ExternalResource.id == resource_id)
    )
    if not resource_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

    # Check if enrollment record already exists
    existing = await db.execute(
        select(ExternalResourceEnrollment).where(
            (ExternalResourceEnrollment.user_id == current_user.id) &
            (ExternalResourceEnrollment.external_resource_id == resource_id)
        )
    )
    enrollment = existing.scalar_one_or_none()

    if enrollment:
        enrollment.clicked_at = datetime.now(timezone.utc)
    else:
        enrollment = ExternalResourceEnrollment(
            user_id=current_user.id,
            external_resource_id=resource_id,
            clicked_at=datetime.now(timezone.utc)
        )

    db.add(enrollment)
    await db.commit()
    return {"status": "tracked"}


@router.post("/external-resources/{resource_id}/complete", response_model=ExternalResourceEnrollmentResponse, status_code=status.HTTP_201_CREATED)
async def mark_external_resource_complete(
    resource_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark an external resource as completed."""
    # Check if enrollment record exists
    result = await db.execute(
        select(ExternalResourceEnrollment).where(
            (ExternalResourceEnrollment.user_id == current_user.id) &
            (ExternalResourceEnrollment.external_resource_id == resource_id)
        )
    )
    enrollment = result.scalar_one_or_none()

    if not enrollment:
        # Create new enrollment record if it doesn't exist
        resource_result = await db.execute(
            select(ExternalResource).where(ExternalResource.id == resource_id)
        )
        if not resource_result.scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

        enrollment = ExternalResourceEnrollment(
            user_id=current_user.id,
            external_resource_id=resource_id,
            completed=True,
            completion_date=datetime.now(timezone.utc),
            clicked_at=datetime.now(timezone.utc)
        )
    else:
        enrollment.completed = True
        enrollment.completion_date = datetime.now(timezone.utc)

    db.add(enrollment)
    await db.commit()
    await db.refresh(enrollment)
    return enrollment


@router.post("/external-resources/{resource_id}/rate", response_model=ExternalResourceEnrollmentResponse, status_code=status.HTTP_201_CREATED)
async def rate_external_resource(
    resource_id: int,
    rating: int,
    notes: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Rate an external resource."""
    if rating < 1 or rating > 5:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Rating must be between 1 and 5")

    # Check if enrollment record exists
    result = await db.execute(
        select(ExternalResourceEnrollment).where(
            (ExternalResourceEnrollment.user_id == current_user.id) &
            (ExternalResourceEnrollment.external_resource_id == resource_id)
        )
    )
    enrollment = result.scalar_one_or_none()

    if not enrollment:
        # Create new enrollment record
        resource_result = await db.execute(
            select(ExternalResource).where(ExternalResource.id == resource_id)
        )
        if not resource_result.scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

        enrollment = ExternalResourceEnrollment(
            user_id=current_user.id,
            external_resource_id=resource_id,
            rating=rating,
            notes=notes
        )
    else:
        enrollment.rating = rating
        enrollment.notes = notes

    db.add(enrollment)
    await db.commit()
    await db.refresh(enrollment)
    return enrollment


@router.get("/external-resources/user/enrollments", response_model=List[ExternalResourceEnrollmentWithResource])
async def get_user_external_resource_enrollments(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all external resource enrollments for the current user."""
    result = await db.execute(
        select(ExternalResourceEnrollment)
        .options(selectinload(ExternalResourceEnrollment.resource))
        .where(ExternalResourceEnrollment.user_id == current_user.id)
        .order_by(ExternalResourceEnrollment.created_at.desc())
    )
    enrollments = result.scalars().all()

    return [
        ExternalResourceEnrollmentWithResource(
            enrollment=enrollment,
            resource=enrollment.resource
        )
        for enrollment in enrollments
    ]


@router.get("/courses/{course_id}/enroll", response_model=EnrollmentResponse)
async def get_courses__course_id__enroll(
    course_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get current user's enrollment info for a course."""
    result = await db.execute(
        select(Enrollment).where(
            Enrollment.user_id == current_user.id, Enrollment.course_id == course_id
        )
    )
    enrollment = result.scalar_one_or_none()

    if not enrollment:
        raise HTTPException(status_code=404, detail="Not enrolled in this course")

    return enrollment



@router.get("/courses/{course_id}/modules", response_model=List[ModuleResponse])
async def get_courses__course_id__modules(
    course_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all modules for a course."""
    course_result = await db.execute(select(Course).where(Course.id == course_id))
    course = course_result.scalar_one_or_none()

    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    if not course.is_published and not is_staff_or_admin(current_user):
        raise HTTPException(status_code=404, detail="Course not found")

    modules_result = await db.execute(
        select(Module)
        .options(selectinload(Module.lessons))
        .where(Module.course_id == course_id)
        .order_by(Module.sort_order)
    )
    modules = modules_result.scalars().all()

    return modules



@router.get("/external-resources/{resource_id}/click", response_model=ExternalResourceEnrollmentResponse)
async def get_external_resources__resource_id__click(
    resource_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get click tracking info for an external resource."""
    result = await db.execute(
        select(ExternalResourceEnrollment).where(
            ExternalResourceEnrollment.user_id == current_user.id,
            ExternalResourceEnrollment.external_resource_id == resource_id
        )
    )
    enrollment = result.scalar_one_or_none()

    if not enrollment:
        raise HTTPException(status_code=404, detail="No click tracking found for this resource")

    return enrollment



@router.get("/external-resources/{resource_id}/complete", response_model=ExternalResourceEnrollmentResponse)
async def get_external_resources__resource_id__complete(
    resource_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get completion status for an external resource."""
    result = await db.execute(
        select(ExternalResourceEnrollment).where(
            ExternalResourceEnrollment.user_id == current_user.id,
            ExternalResourceEnrollment.external_resource_id == resource_id
        )
    )
    enrollment = result.scalar_one_or_none()

    if not enrollment:
        raise HTTPException(status_code=404, detail="No completion record found for this resource")

    return enrollment



@router.get("/external-resources/{resource_id}/rate", response_model=ExternalResourceEnrollmentResponse)
async def get_external_resources__resource_id__rate(
    resource_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get rating info for an external resource."""
    result = await db.execute(
        select(ExternalResourceEnrollment).where(
            ExternalResourceEnrollment.user_id == current_user.id,
            ExternalResourceEnrollment.external_resource_id == resource_id
        )
    )
    enrollment = result.scalar_one_or_none()

    if not enrollment or not enrollment.rating:
        raise HTTPException(status_code=404, detail="No rating found for this resource")

    return enrollment


def _prefs_to_dict(prefs: UserPreferences) -> dict:
    """Convert UserPreferences model to dict for API response."""
    return {
        "id": prefs.id,
        "user_id": prefs.user_id,
        "theme": prefs.theme or "system",
        "font_size": prefs.font_size or "medium",
        "dyslexia_font": prefs.dyslexia_font or False,
        "reduced_motion": prefs.reduced_motion or False,
        "high_contrast": prefs.high_contrast or False,
        "focus_mode": prefs.focus_mode or "balanced",
        "hide_streaks": prefs.hide_streaks or False,
        "hide_gamification": prefs.hide_gamification or False,
        "preferred_content_variant": prefs.preferred_content_variant or "default",
        "dashboard_layout": prefs.dashboard_layout or {},
        "sidebar_collapsed": prefs.sidebar_collapsed or False,
        "compact_mode": prefs.compact_mode or False,
        "favorite_actions": prefs.favorite_actions or [],
        "action_shortcuts": prefs.action_shortcuts or {},
        "notification_preferences": prefs.notification_preferences or {},
        "email_digests_enabled": prefs.email_digests_enabled if prefs.email_digests_enabled is not None else True,
        "digest_frequency": prefs.digest_frequency or "daily",
        "quiet_hours_start": prefs.quiet_hours_start,
        "quiet_hours_end": prefs.quiet_hours_end,
        "workflow_templates": prefs.workflow_templates or [],
        "default_list_view": prefs.default_list_view or "grid",
        "auto_expand_details": prefs.auto_expand_details or False,
        "keyboard_shortcuts_enabled": prefs.keyboard_shortcuts_enabled if prefs.keyboard_shortcuts_enabled is not None else True,
        "search_filters_saved": prefs.search_filters_saved or {},
        "focus_timer_duration": prefs.focus_timer_duration or 25,
        "break_duration": prefs.break_duration or 5,
        "enable_focus_timer": prefs.enable_focus_timer or False,
        "enable_break_reminders": prefs.enable_break_reminders or False,
    }


@router.get("/preferences")
async def get_preferences(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get current user's preferences."""
    result = await db.execute(
        select(UserPreferences).where(UserPreferences.user_id == current_user.id)
    )
    prefs = result.scalar_one_or_none()

    if not prefs:
        prefs = UserPreferences(user_id=current_user.id)
        db.add(prefs)
        await db.commit()
        await db.refresh(prefs)

    return _prefs_to_dict(prefs)


@router.put("/preferences")
async def update_preferences(
    updates: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update current user's preferences."""
    result = await db.execute(
        select(UserPreferences).where(UserPreferences.user_id == current_user.id)
    )
    prefs = result.scalar_one_or_none()

    if not prefs:
        prefs = UserPreferences(user_id=current_user.id)
        db.add(prefs)

    allowed_fields = {
        "theme", "font_size", "dyslexia_font", "reduced_motion", "high_contrast",
        "focus_mode", "hide_streaks", "hide_gamification", "preferred_content_variant",
        "dashboard_layout", "sidebar_collapsed", "compact_mode", "favorite_actions",
        "action_shortcuts", "notification_preferences", "email_digests_enabled",
        "digest_frequency", "quiet_hours_start", "quiet_hours_end", "workflow_templates",
        "default_list_view", "auto_expand_details", "keyboard_shortcuts_enabled",
        "search_filters_saved", "focus_timer_duration", "break_duration",
        "enable_focus_timer", "enable_break_reminders",
    }

    for key, value in updates.items():
        if key in allowed_fields:
            setattr(prefs, key, value)

    await db.commit()
    await db.refresh(prefs)

    return _prefs_to_dict(prefs)

