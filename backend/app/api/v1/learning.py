"""
Learning - Course & Enrollment API Endpoints

Provides endpoints for:
- Course listing and details
- Course CRUD (staff/admin)
- User enrollment
"""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...core.shortcuts import get_or_404
from ...models.learning import Course, Enrollment, Lesson, LessonProgress, Module, ExternalResource, ExternalResourceEnrollment, UserPreferences
from ...models.user import User, UserRole
from ...schemas.learning import (
    CourseCreate, CourseListItem, CourseResponse, CourseUpdate,
    CourseWithModules, EnrolledCourse, EnrollmentResponse,
    ExternalResourceResponse, ExternalResourceCreate, ExternalResourceUpdate,
    ExternalResourceEnrollmentResponse, ExternalResourceEnrollmentWithResource,
    ModuleCreate, ModuleUpdate, ModuleResponse,
    LessonCreate, LessonUpdate, LessonResponse,
    CoursePrerequisitesStatus, PrerequisiteCourseInfo
)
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


# ============ COURSES ============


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


# ============ MODULES ============


@router.post("/courses/{course_id}/modules", response_model=ModuleResponse, status_code=status.HTTP_201_CREATED)
async def create_module(
    course_id: int,
    module_in: ModuleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new module in a course (staff/admin only)."""
    if not is_staff_or_admin(current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only staff and admins can create modules")

    course_result = await db.execute(select(Course).where(Course.id == course_id))
    if not course_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    module_data = module_in.model_dump()
    module_data["course_id"] = course_id
    module = Module(**module_data)
    db.add(module)
    await db.commit()
    await db.refresh(module)
    return module


@router.put("/modules/{module_id}", response_model=ModuleResponse)
async def update_module(
    module_id: int,
    module_update: ModuleUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a module (staff/admin only)."""
    if not is_staff_or_admin(current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only staff and admins can update modules")

    result = await db.execute(
        select(Module).options(selectinload(Module.lessons)).where(Module.id == module_id)
    )
    module = result.scalar_one_or_none()

    if not module:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module not found")

    update_data = module_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(module, field, value)

    await db.commit()
    await db.refresh(module)
    return module


@router.get("/modules/{module_id}", status_code=status.HTTP_204_NO_CONTENT)
@router.delete("/modules/{module_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_module(
    module_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a module and all its lessons (staff/admin only)."""
    if not is_staff_or_admin(current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only staff and admins can delete modules")

    module = await get_or_404(db, Module, module_id, "Module not found")

    await db.delete(module)
    await db.commit()
    return {"message": "Module deleted"}


# ============ LESSONS ============


@router.get("/modules/{module_id}/lessons", response_model=LessonResponse, status_code=status.HTTP_201_CREATED)
@router.post("/modules/{module_id}/lessons", response_model=LessonResponse, status_code=status.HTTP_201_CREATED)
async def create_lesson(
    module_id: int,
    lesson_in: LessonCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new lesson in a module (staff/admin only)."""
    if not is_staff_or_admin(current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only staff and admins can create lessons")

    module_result = await db.execute(select(Module).where(Module.id == module_id))
    if not module_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module not found")

    lesson_data = lesson_in.model_dump()
    lesson_data["module_id"] = module_id
    lesson = Lesson(**lesson_data)
    db.add(lesson)
    await db.commit()
    await db.refresh(lesson)
    return lesson


@router.put("/lessons/{lesson_id}", response_model=LessonResponse)
async def update_lesson(
    lesson_id: int,
    lesson_update: LessonUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a lesson (staff/admin only)."""
    if not is_staff_or_admin(current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only staff and admins can update lessons")

    result = await db.execute(
        select(Lesson).options(selectinload(Lesson.variants)).where(Lesson.id == lesson_id)
    )
    lesson = result.scalar_one_or_none()

    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    update_data = lesson_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(lesson, field, value)

    await db.commit()
    await db.refresh(lesson)
    return lesson


@router.delete("/lessons/{lesson_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_lesson(
    lesson_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a lesson (staff/admin only)."""
    if not is_staff_or_admin(current_user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only staff and admins can delete lessons")

    lesson = await get_or_404(db, Lesson, lesson_id, "Lesson not found")

    await db.delete(lesson)
    await db.commit()
    return {"message": "Lesson deleted"}


# ============ ENROLLMENTS ============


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


# ============ EXTERNAL RESOURCES ============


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

