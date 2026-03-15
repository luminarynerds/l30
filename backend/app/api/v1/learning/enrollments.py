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

@router.post("/courses/{course_id}/enroll", response_model=EnrollmentResponse, status_code=status.HTTP_201_CREATED)
async def enroll_in_course(
    course_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Enroll current user in a course."""
    result = await db.execute(select(Course).where(Course.id == course_id))
    course = result.scalar_one_or_none()

    if not course or not course.is_published:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    if not can_access_course(current_user, course):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="You don't have access to this course"
        )

    # Check prerequisite courses are completed
    prerequisite_ids = course.prerequisite_course_ids or []
    if prerequisite_ids:
        prerequisites = await get_prerequisite_courses_with_status(
            db, prerequisite_ids, current_user.id
        )
        incomplete_prereqs = [p for p in prerequisites if not p.completed]

        if incomplete_prereqs:
            missing_titles = [p.title for p in incomplete_prereqs]
            missing_count = len(incomplete_prereqs)

            # Build a helpful, accessible error message
            if missing_count == 1:
                detail = (
                    f"You must complete the prerequisite course before enrolling: "
                    f'"{missing_titles[0]}". '
                    f"Please complete this course first and then try again."
                )
            else:
                titles_list = ", ".join(f'"{t}"' for t in missing_titles[:-1])
                titles_list += f', and "{missing_titles[-1]}"'
                detail = (
                    f"You must complete {missing_count} prerequisite courses before enrolling: "
                    f"{titles_list}. "
                    f"Please complete these courses first and then try again."
                )

            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=detail)

    existing = await db.execute(
        select(Enrollment).where(
            Enrollment.user_id == current_user.id, Enrollment.course_id == course_id
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Already enrolled in this course")

    enrollment = Enrollment(user_id=current_user.id, course_id=course_id)
    db.add(enrollment)
    await db.commit()
    await db.refresh(enrollment)
    return enrollment


@router.get("/my-courses", response_model=List[EnrolledCourse])
async def list_my_courses(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
):
    """List courses the current user is enrolled in with progress."""
    # Get enrollments with courses
    result = await db.execute(
        select(Enrollment)
        .options(selectinload(Enrollment.course))
        .where(Enrollment.user_id == current_user.id)
        .order_by(Enrollment.enrolled_at.desc())
    )
    enrollments = result.scalars().all()

    if not enrollments:
        return []

    # Get course IDs for batch queries
    course_ids = [e.course_id for e in enrollments]

    # Batch query: total lessons per course
    lesson_counts_result = await db.execute(
        select(Module.course_id, func.count(Lesson.id).label("total"))
        .join(Lesson, Lesson.module_id == Module.id)
        .where(Module.course_id.in_(course_ids))
        .group_by(Module.course_id)
    )
    lesson_counts = {row[0]: row[1] for row in lesson_counts_result.all()}

    # Batch query: completed lessons per course for this user
    completed_counts_result = await db.execute(
        select(Module.course_id, func.count(LessonProgress.id).label("completed"))
        .join(Lesson, Lesson.module_id == Module.id)
        .join(LessonProgress, LessonProgress.lesson_id == Lesson.id)
        .where(
            Module.course_id.in_(course_ids),
            LessonProgress.user_id == current_user.id,
            LessonProgress.status == "completed",
        )
        .group_by(Module.course_id)
    )
    completed_counts = {row[0]: row[1] for row in completed_counts_result.all()}

    # Build response
    enrolled_courses = []
    for enrollment in enrollments:
        total_lessons = lesson_counts.get(enrollment.course_id, 0)
        completed_lessons = completed_counts.get(enrollment.course_id, 0)
        progress = (completed_lessons / total_lessons * 100) if total_lessons > 0 else 0

        enrolled_courses.append(
            EnrolledCourse(
                course=enrollment.course,
                enrollment=enrollment,
                progress_percentage=round(progress, 1),
                completed_lessons=completed_lessons,
                total_lessons=total_lessons,
            )
        )

    return enrolled_courses


@router.get("/progress/{course_id}")
async def get_course_progress(
    course_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get user's progress in a course."""
    from ...services.learning_service import LearningService

    # Check enrollment
    enrollment = await db.execute(
        select(Enrollment).where(
            Enrollment.user_id == current_user.id,
            Enrollment.course_id == course_id
        )
    )
    if not enrollment.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not enrolled in this course"
        )

    # Get course with details
    course = await LearningService.get_course_with_details(db, course_id)
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    # Calculate progress
    progress = await LearningService.calculate_course_progress(db, current_user.id, course_id)

    # Get next lesson
    next_lesson = await LearningService.get_next_lesson(db, current_user.id, course_id)

    return {
        "course_id": course_id,
        "course_title": course.title,
        **progress,
        "next_lesson_id": next_lesson.id if next_lesson else None,
        "next_lesson_title": next_lesson.title if next_lesson else None
    }


