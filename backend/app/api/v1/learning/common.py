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



from .auth import get_current_user, get_current_user_optional
from datetime import datetime, timezone

router = APIRouter(prefix="/learning", tags=["learning"])


def can_access_course(user: User, course: Course) -> bool:
    """Check if user has permission to access a course based on role and access_level."""
    if course.access_level == "patron":
        return True
    if course.access_level == "staff" and user.role in [UserRole.STAFF, UserRole.ADMIN]:
        return True
    if course.access_level == "admin" and user.role == UserRole.ADMIN:
        return True
    return False


def is_admin(user: User) -> bool:
    return user.role == UserRole.ADMIN


def is_staff_or_admin(user: User) -> bool:
    return user.role in [UserRole.STAFF, UserRole.ADMIN]


async def check_circular_prerequisites(
    db: AsyncSession,
    course_id: int,
    new_prerequisite_ids: List[int],
    visited: Optional[set] = None
) -> bool:
    """
    Check if adding new prerequisites would create a circular dependency.
    Returns True if a cycle would be created, False otherwise.

    A cycle exists if:
    - course_id is in new_prerequisite_ids (direct self-reference)
    - Any prerequisite (or prerequisite's prerequisite, etc.) eventually requires course_id
    """
    if visited is None:
        visited = set()

    # Direct self-reference check
    if course_id in new_prerequisite_ids:
        return True

    # Check each prerequisite recursively
    for prereq_id in new_prerequisite_ids:
        if prereq_id in visited:
            continue

        visited.add(prereq_id)

        # Get the prerequisite course and its prerequisites
        result = await db.execute(select(Course).where(Course.id == prereq_id))
        prereq_course = result.scalar_one_or_none()

        if prereq_course:
            prereq_prereqs = prereq_course.prerequisite_course_ids or []

            # If course_id is a prerequisite of any of our prerequisites, we have a cycle
            if course_id in prereq_prereqs:
                return True

            # Recursively check deeper levels
            if prereq_prereqs:
                if await check_circular_prerequisites(db, course_id, prereq_prereqs, visited):
                    return True

    return False


async def get_user_completed_course_ids(
    db: AsyncSession,
    user_id: int,
    course_ids: List[int]
) -> set:
    """
    Get the set of course IDs from the given list that the user has completed.
    A course is completed when Enrollment.completed_at IS NOT NULL.
    """
    if not course_ids:
        return set()

    result = await db.execute(
        select(Enrollment.course_id)
        .where(
            Enrollment.user_id == user_id,
            Enrollment.course_id.in_(course_ids),
            Enrollment.completed_at.isnot(None)
        )
    )
    return {row[0] for row in result.all()}


async def get_prerequisite_courses_with_status(
    db: AsyncSession,
    prerequisite_ids: List[int],
    user_id: Optional[int] = None
) -> List[PrerequisiteCourseInfo]:
    """
    Get prerequisite courses with their completion status for a user.
    If user_id is None, all prerequisites will show as not completed.
    """
    if not prerequisite_ids:
        return []

    # Batch fetch all prerequisite courses
    result = await db.execute(
        select(Course).where(Course.id.in_(prerequisite_ids))
    )
    prereq_courses = {course.id: course for course in result.scalars().all()}

    # Get completion status if user is provided
    completed_ids = set()
    if user_id:
        completed_ids = await get_user_completed_course_ids(db, user_id, prerequisite_ids)

    # Build response in the order of prerequisite_ids
    prerequisites = []
    for prereq_id in prerequisite_ids:
        course = prereq_courses.get(prereq_id)
        if course:
            prerequisites.append(
                PrerequisiteCourseInfo(
                    id=course.id,
                    title=course.title,
                    completed=prereq_id in completed_ids
                )
            )

    return prerequisites


