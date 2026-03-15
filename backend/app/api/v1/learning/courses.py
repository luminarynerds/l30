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

@router.get("/courses", response_model=List[CourseListItem])
async def list_courses(
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """List published courses. Public endpoint - anonymous users see patron-level courses."""
    # Subquery for module counts per course
    module_counts = (
        select(Module.course_id, func.count(Module.id).label("module_count"))
        .group_by(Module.course_id)
        .subquery()
    )

    # Subquery for lesson counts per course
    lesson_counts = (
        select(Module.course_id, func.count(Lesson.id).label("lesson_count"))
        .join(Lesson, Lesson.module_id == Module.id)
        .group_by(Module.course_id)
        .subquery()
    )

    # Main query with counts joined
    query = (
        select(
            Course,
            func.coalesce(module_counts.c.module_count, 0).label("module_count"),
            func.coalesce(lesson_counts.c.lesson_count, 0).label("lesson_count"),
        )
        .outerjoin(module_counts, Course.id == module_counts.c.course_id)
        .outerjoin(lesson_counts, Course.id == lesson_counts.c.course_id)
        .where(Course.is_published == True)
    )

    if current_user is None:
        query = query.where(Course.access_level == "patron")
    elif current_user.role == UserRole.PATRON:
        query = query.where(Course.access_level == "patron")
    elif current_user.role == UserRole.STAFF:
        query = query.where(Course.access_level.in_(["patron", "staff"]))

    result = await db.execute(query.order_by(Course.created_at.desc()))
    rows = result.all()

    course_list = []
    for row in rows:
        course = row[0]
        module_count = row[1]
        lesson_count = row[2]

        course_data = CourseListItem(
            **{c.name: getattr(course, c.name) for c in course.__table__.columns},
            module_count=module_count,
            lesson_count=lesson_count,
        )
        course_list.append(course_data)

    return course_list


@router.get("/courses/{course_id}", response_model=CourseWithModules)
async def get_course(
    course_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """Get course details with modules and lessons."""
    result = await db.execute(
        select(Course)
        .options(
            selectinload(Course.modules)
            .selectinload(Module.lessons)
            .selectinload(Lesson.variants)
        )
        .where(Course.id == course_id)
    )
    course = result.scalar_one_or_none()

    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    if not course.is_published and not (current_user and is_staff_or_admin(current_user)):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    if current_user and not can_access_course(current_user, course):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="You don't have access to this course"
        )

    if not current_user and course.access_level != "patron":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="You don't have access to this course"
        )

    return course


@router.get("/courses/{course_id}/prerequisites", response_model=CoursePrerequisitesStatus)
async def get_course_prerequisites(
    course_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Get the prerequisite courses for a course and their completion status.

    Returns a list of prerequisites with:
    - id: Course ID
    - title: Course title
    - completed: Whether the current user has completed the course (false if not logged in)

    Also returns:
    - all_met: True if all prerequisites are completed
    - missing_count: Number of incomplete prerequisites
    """
    course = await get_or_404(db, Course, course_id, "Course not found")

    # Check if course is published or user is staff/admin
    if not course.is_published and not (current_user and is_staff_or_admin(current_user)):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    # Check access permissions
    if current_user and not can_access_course(current_user, course):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="You don't have access to this course"
        )
    if not current_user and course.access_level != "patron":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="You don't have access to this course"
        )

    prerequisite_ids = course.prerequisite_course_ids or []

    if not prerequisite_ids:
        return CoursePrerequisitesStatus(
            prerequisites=[],
            all_met=True,
            missing_count=0
        )

    # Get prerequisites with completion status
    user_id = current_user.id if current_user else None
    prerequisites = await get_prerequisite_courses_with_status(
        db, prerequisite_ids, user_id
    )

    incomplete_count = sum(1 for p in prerequisites if not p.completed)

    return CoursePrerequisitesStatus(
        prerequisites=prerequisites,
        all_met=incomplete_count == 0,
        missing_count=incomplete_count
    )


@router.post("/courses", response_model=CourseResponse, status_code=status.HTTP_201_CREATED)
async def create_course(
    course_in: CourseCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new course (staff/admin only)."""
    if not is_staff_or_admin(current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only staff and admins can create courses")

    # Validate prerequisite course IDs exist if provided
    prereq_ids = course_in.prerequisite_course_ids or []
    if prereq_ids:
        prereq_result = await db.execute(
            select(Course.id).where(Course.id.in_(prereq_ids))
        )
        existing_prereq_ids = {row[0] for row in prereq_result.all()}
        missing_ids = set(prereq_ids) - existing_prereq_ids

        if missing_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"The following prerequisite course IDs do not exist: {sorted(missing_ids)}"
            )

    course = Course(**course_in.model_dump())
    db.add(course)
    await db.commit()
    await db.refresh(course)
    return course


@router.put("/courses/{course_id}", response_model=CourseResponse)
async def update_course(
    course_id: int,
    course_update: CourseUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a course (staff/admin only)."""
    if not is_staff_or_admin(current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only staff and admins can update courses")

    course = await get_or_404(db, Course, course_id, "Course not found")

    update_data = course_update.model_dump(exclude_unset=True)

    # Validate prerequisite_course_ids if provided
    if "prerequisite_course_ids" in update_data:
        new_prereqs = update_data["prerequisite_course_ids"] or []

        if new_prereqs:
            # Check that all prerequisite courses exist
            prereq_result = await db.execute(
                select(Course.id).where(Course.id.in_(new_prereqs))
            )
            existing_prereq_ids = {row[0] for row in prereq_result.all()}
            missing_ids = set(new_prereqs) - existing_prereq_ids

            if missing_ids:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"The following prerequisite course IDs do not exist: {sorted(missing_ids)}"
                )

            # Check for circular dependencies
            if await check_circular_prerequisites(db, course_id, new_prereqs):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Cannot set these prerequisites: this would create a circular dependency. "
                           "A course cannot require itself or require a course that eventually requires it."
                )

    for field, value in update_data.items():
        setattr(course, field, value)

    await db.commit()
    await db.refresh(course)
    return course


@router.delete("/courses/{course_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_course(
    course_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a course (staff/admin only)."""
    if not is_staff_or_admin(current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only staff and admins can delete courses")

    course = await get_or_404(db, Course, course_id, "Course not found")

    await db.delete(course)
    await db.commit()
    return {"message": "Course deleted"}


@router.get("/admin/courses", response_model=List[CourseListItem])
async def list_all_courses_admin(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all courses including unpublished (staff/admin only)."""
    if not is_staff_or_admin(current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only staff and admins can access this endpoint")

    # Subquery for module counts per course
    module_counts = (
        select(Module.course_id, func.count(Module.id).label("module_count"))
        .group_by(Module.course_id)
        .subquery()
    )

    # Subquery for lesson counts per course
    lesson_counts = (
        select(Module.course_id, func.count(Lesson.id).label("lesson_count"))
        .join(Lesson, Lesson.module_id == Module.id)
        .group_by(Module.course_id)
        .subquery()
    )

    # Main query with counts joined
    query = (
        select(
            Course,
            func.coalesce(module_counts.c.module_count, 0).label("module_count"),
            func.coalesce(lesson_counts.c.lesson_count, 0).label("lesson_count"),
        )
        .outerjoin(module_counts, Course.id == module_counts.c.course_id)
        .outerjoin(lesson_counts, Course.id == lesson_counts.c.course_id)
    )

    result = await db.execute(query.order_by(Course.created_at.desc()))
    rows = result.all()

    course_list = []
    for row in rows:
        course = row[0]
        module_count = row[1]
        lesson_count = row[2]

        course_data = CourseListItem(
            **{c.name: getattr(course, c.name) for c in course.__table__.columns},
            module_count=module_count,
            lesson_count=lesson_count,
        )
        course_list.append(course_data)

    return course_list


