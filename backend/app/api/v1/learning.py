"""
Learning - Course & Enrollment API Endpoints

Provides endpoints for:
- Course listing and details
- Course CRUD (admin)
- User enrollment
"""
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...models.learning import Course, Enrollment, Lesson, LessonProgress, Module
from ...models.user import User, UserRole
from ...schemas.learning import (
    CourseCreate, CourseListItem, CourseResponse, CourseUpdate,
    CourseWithModules, EnrolledCourse, EnrollmentResponse
)
from .auth import get_current_user, get_current_user_optional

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


# ============ COURSES ============


@router.get("/courses", response_model=List[CourseListItem])
async def list_courses(
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """List published courses. Public endpoint - anonymous users see patron-level courses."""
    query = select(Course).where(Course.is_published == True)

    if current_user is None:
        query = query.where(Course.access_level == "patron")
    elif current_user.role == UserRole.PATRON:
        query = query.where(Course.access_level == "patron")
    elif current_user.role == UserRole.STAFF:
        query = query.where(Course.access_level.in_(["patron", "staff"]))

    result = await db.execute(query.order_by(Course.created_at.desc()))
    courses = result.scalars().all()

    course_list = []
    for course in courses:
        mod_result = await db.execute(
            select(func.count(Module.id)).where(Module.course_id == course.id)
        )
        module_count = mod_result.scalar() or 0

        lesson_result = await db.execute(
            select(func.count(Lesson.id))
            .join(Module)
            .where(Module.course_id == course.id)
        )
        lesson_count = lesson_result.scalar() or 0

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
        raise HTTPException(status_code=404, detail="Course not found")

    if not course.is_published and not (current_user and is_admin(current_user)):
        raise HTTPException(status_code=404, detail="Course not found")

    if current_user and not can_access_course(current_user, course):
        raise HTTPException(
            status_code=403, detail="You don't have access to this course"
        )

    if not current_user and course.access_level != "patron":
        raise HTTPException(
            status_code=403, detail="You don't have access to this course"
        )

    return course


@router.post("/courses", response_model=CourseResponse)
async def create_course(
    course_in: CourseCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new course (admin only)."""
    if not is_admin(current_user):
        raise HTTPException(status_code=403, detail="Only admins can create courses")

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
    """Update a course (admin only)."""
    if not is_admin(current_user):
        raise HTTPException(status_code=403, detail="Only admins can update courses")

    result = await db.execute(select(Course).where(Course.id == course_id))
    course = result.scalar_one_or_none()

    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    update_data = course_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(course, field, value)

    await db.commit()
    await db.refresh(course)
    return course


@router.delete("/courses/{course_id}")
async def delete_course(
    course_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a course (admin only)."""
    if not is_admin(current_user):
        raise HTTPException(status_code=403, detail="Only admins can delete courses")

    result = await db.execute(select(Course).where(Course.id == course_id))
    course = result.scalar_one_or_none()

    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    await db.delete(course)
    await db.commit()
    return {"message": "Course deleted"}


# ============ ENROLLMENTS ============


@router.post("/courses/{course_id}/enroll", response_model=EnrollmentResponse)
async def enroll_in_course(
    course_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Enroll current user in a course."""
    result = await db.execute(select(Course).where(Course.id == course_id))
    course = result.scalar_one_or_none()

    if not course or not course.is_published:
        raise HTTPException(status_code=404, detail="Course not found")

    if not can_access_course(current_user, course):
        raise HTTPException(
            status_code=403, detail="You don't have access to this course"
        )

    existing = await db.execute(
        select(Enrollment).where(
            Enrollment.user_id == current_user.id, Enrollment.course_id == course_id
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Already enrolled in this course")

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
    result = await db.execute(
        select(Enrollment)
        .options(selectinload(Enrollment.course))
        .where(Enrollment.user_id == current_user.id)
        .order_by(Enrollment.enrolled_at.desc())
    )
    enrollments = result.scalars().all()

    enrolled_courses = []
    for enrollment in enrollments:
        lesson_result = await db.execute(
            select(func.count(Lesson.id))
            .join(Module)
            .where(Module.course_id == enrollment.course_id)
        )
        total_lessons = lesson_result.scalar() or 0

        completed_result = await db.execute(
            select(func.count(LessonProgress.id))
            .join(Lesson)
            .join(Module)
            .where(
                Module.course_id == enrollment.course_id,
                LessonProgress.user_id == current_user.id,
                LessonProgress.status == "completed",
            )
        )
        completed_lessons = completed_result.scalar() or 0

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
