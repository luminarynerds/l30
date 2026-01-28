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
from ...models.learning import Course, Enrollment, Lesson, LessonProgress, Module, ExternalResource, ExternalResourceEnrollment
from ...models.user import User, UserRole
from ...schemas.learning import (
    CourseCreate, CourseListItem, CourseResponse, CourseUpdate,
    CourseWithModules, EnrolledCourse, EnrollmentResponse,
    ExternalResourceResponse, ExternalResourceCreate, ExternalResourceUpdate,
    ExternalResourceEnrollmentResponse, ExternalResourceEnrollmentWithResource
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
    result = await db.execute(
        select(ExternalResource).where(ExternalResource.id == resource_id)
    )
    resource = result.scalar_one_or_none()

    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found")

    # Check access level
    if current_user is None:
        if resource.access_level != "patron":
            raise HTTPException(
                status_code=403, detail="You don't have access to this resource"
            )
    elif current_user.role == UserRole.PATRON:
        if resource.access_level != "patron":
            raise HTTPException(
                status_code=403, detail="You don't have access to this resource"
            )
    elif current_user.role == UserRole.STAFF:
        if resource.access_level not in ["patron", "staff"]:
            raise HTTPException(
                status_code=403, detail="You don't have access to this resource"
            )

    return resource


@router.post("/external-resources", response_model=ExternalResourceResponse, status_code=201)
async def create_external_resource(
    resource_in: ExternalResourceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new external resource (admin only)."""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only admins can create resources")

    # Check if URL already exists
    existing = await db.execute(
        select(ExternalResource).where(ExternalResource.source_url == resource_in.source_url)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Resource with this URL already exists")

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
    """Update an external resource (admin only)."""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only admins can update resources")

    result = await db.execute(
        select(ExternalResource).where(ExternalResource.id == resource_id)
    )
    resource = result.scalar_one_or_none()

    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found")

    update_data = resource_in.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(resource, field, value)

    db.add(resource)
    await db.commit()
    await db.refresh(resource)
    return resource


@router.delete("/external-resources/{resource_id}", status_code=204)
async def delete_external_resource(
    resource_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete an external resource (admin only)."""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only admins can delete resources")

    result = await db.execute(
        select(ExternalResource).where(ExternalResource.id == resource_id)
    )
    resource = result.scalar_one_or_none()

    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found")

    await db.delete(resource)
    await db.commit()


@router.post("/external-resources/{resource_id}/click", status_code=201)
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
        raise HTTPException(status_code=404, detail="Resource not found")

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


@router.post("/external-resources/{resource_id}/complete", response_model=ExternalResourceEnrollmentResponse)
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
            raise HTTPException(status_code=404, detail="Resource not found")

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


@router.post("/external-resources/{resource_id}/rate", response_model=ExternalResourceEnrollmentResponse)
async def rate_external_resource(
    resource_id: int,
    rating: int,
    notes: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Rate an external resource."""
    if rating < 1 or rating > 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")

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
            raise HTTPException(status_code=404, detail="Resource not found")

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
