"""
Learning - Lesson Management API Endpoints

Provides endpoints for:
- Getting lesson content
- Marking lessons complete
- User preferences (accessibility)
"""
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...models.learning import (
    Course, Enrollment, Lesson, LessonProgress, Module, UserPreferences
)
from ...models.user import User, UserRole
from ...schemas.learning import (
    LessonProgressResponse, LessonWithQuiz,
    UserPreferencesResponse, UserPreferencesUpdate
)
from .auth import get_current_user

router = APIRouter(prefix="/learning", tags=["learning-lessons"])


def can_access_course(user: User, course: Course) -> bool:
    """Check if user has permission to access a course based on role and access_level."""
    if course.access_level == "patron":
        return True
    if course.access_level == "staff" and user.role in [UserRole.STAFF, UserRole.ADMIN]:
        return True
    if course.access_level == "admin" and user.role == UserRole.ADMIN:
        return True
    return False


def is_staff_or_admin(user: User) -> bool:
    return user.role in [UserRole.STAFF, UserRole.ADMIN]


@router.get("/lessons/{lesson_id}", response_model=LessonWithQuiz)
async def get_lesson(
    lesson_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get lesson content with quiz questions if applicable."""
    result = await db.execute(
        select(Lesson)
        .options(
            selectinload(Lesson.variants),
            selectinload(Lesson.quiz_questions),
            selectinload(Lesson.module).selectinload(Module.course),
        )
        .where(Lesson.id == lesson_id)
    )
    lesson = result.scalar_one_or_none()

    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")

    if not can_access_course(current_user, lesson.module.course):
        raise HTTPException(
            status_code=403, detail="You don't have access to this lesson"
        )

    enrollment = await db.execute(
        select(Enrollment).where(
            Enrollment.user_id == current_user.id,
            Enrollment.course_id == lesson.module.course_id,
        )
    )
    if not enrollment.scalar_one_or_none() and not is_staff_or_admin(current_user):
        raise HTTPException(
            status_code=403, detail="Please enroll in this course first"
        )

    progress_result = await db.execute(
        select(LessonProgress).where(
            LessonProgress.user_id == current_user.id,
            LessonProgress.lesson_id == lesson_id,
        )
    )
    progress = progress_result.scalar_one_or_none()

    if not progress:
        progress = LessonProgress(
            user_id=current_user.id,
            lesson_id=lesson_id,
            status="in_progress",
            started_at=datetime.now(timezone.utc),
        )
        db.add(progress)
        await db.commit()
    elif progress.status == "not_started":
        progress.status = "in_progress"
        progress.started_at = datetime.now(timezone.utc)
        await db.commit()

    return lesson


@router.post("/lessons/{lesson_id}/complete", response_model=LessonProgressResponse)
async def complete_lesson(
    lesson_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark a lesson as completed."""
    # Load lesson with module and course for access checks
    result = await db.execute(
        select(Lesson)
        .options(selectinload(Lesson.module).selectinload(Module.course))
        .where(Lesson.id == lesson_id)
    )
    lesson = result.scalar_one_or_none()

    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")

    # Check course access permission
    if not can_access_course(current_user, lesson.module.course):
        raise HTTPException(
            status_code=403, detail="You don't have access to this lesson"
        )

    # Check enrollment (unless staff/admin)
    enrollment = await db.execute(
        select(Enrollment).where(
            Enrollment.user_id == current_user.id,
            Enrollment.course_id == lesson.module.course_id,
        )
    )
    if not enrollment.scalar_one_or_none() and not is_staff_or_admin(current_user):
        raise HTTPException(
            status_code=403, detail="Please enroll in this course first"
        )

    result = await db.execute(
        select(LessonProgress).where(
            LessonProgress.user_id == current_user.id,
            LessonProgress.lesson_id == lesson_id,
        )
    )
    progress = result.scalar_one_or_none()

    if not progress:
        progress = LessonProgress(
            user_id=current_user.id,
            lesson_id=lesson_id,
            status="completed",
            started_at=datetime.now(timezone.utc),
            completed_at=datetime.now(timezone.utc),
        )
        db.add(progress)
    else:
        progress.status = "completed"
        progress.completed_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(progress)
    return progress


# ============ PREFERENCES (ND Accessibility) ============


@router.get("/preferences", response_model=UserPreferencesResponse)
async def get_preferences(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
):
    """Get current user's accessibility preferences."""
    result = await db.execute(
        select(UserPreferences).where(UserPreferences.user_id == current_user.id)
    )
    prefs = result.scalar_one_or_none()

    if not prefs:
        prefs = UserPreferences(user_id=current_user.id)
        db.add(prefs)
        await db.commit()
        await db.refresh(prefs)

    return prefs


@router.put("/preferences", response_model=UserPreferencesResponse)
async def update_preferences(
    prefs_update: UserPreferencesUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update user's accessibility preferences."""
    result = await db.execute(
        select(UserPreferences).where(UserPreferences.user_id == current_user.id)
    )
    prefs = result.scalar_one_or_none()

    if not prefs:
        prefs = UserPreferences(user_id=current_user.id)
        db.add(prefs)

    update_data = prefs_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(prefs, field, value)

    await db.commit()
    await db.refresh(prefs)
    return prefs


@router.get("/lessons/{lesson_id}/complete", response_model=LessonProgressResponse)
async def get_lesson_completion_status(
    lesson_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get the current user's completion status for a lesson.

    Returns the LessonProgress record containing:
    - status: not_started, in_progress, or completed
    - quiz_score: user's quiz score if taken (null if not taken)
    - started_at: when user started the lesson
    - completed_at: when user completed the lesson (if completed)
    """
    # Load lesson with module and course for access checks
    result = await db.execute(
        select(Lesson)
        .options(selectinload(Lesson.module).selectinload(Module.course))
        .where(Lesson.id == lesson_id)
    )
    lesson = result.scalar_one_or_none()

    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")

    # Check course access permission
    if not can_access_course(current_user, lesson.module.course):
        raise HTTPException(
            status_code=403, detail="You don't have access to this lesson"
        )

    # Check enrollment (unless staff/admin)
    enrollment = await db.execute(
        select(Enrollment).where(
            Enrollment.user_id == current_user.id,
            Enrollment.course_id == lesson.module.course_id,
        )
    )
    if not enrollment.scalar_one_or_none() and not is_staff_or_admin(current_user):
        raise HTTPException(
            status_code=403, detail="Please enroll in this course first"
        )

    # Get the lesson progress record
    result = await db.execute(
        select(LessonProgress).where(
            LessonProgress.user_id == current_user.id,
            LessonProgress.lesson_id == lesson_id,
        )
    )
    progress = result.scalar_one_or_none()

    # If no progress record exists, return not_started status with null timestamps
    if not progress:
        progress = LessonProgress(
            user_id=current_user.id,
            lesson_id=lesson_id,
            status="not_started",
        )

    return progress

