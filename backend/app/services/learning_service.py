"""Learning Service for enrollment and progress tracking.

Provides functionality for:
- User course enrollment
- Progress tracking
- Course completion
- Progress percentage calculation
"""
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any

from sqlalchemy import select, and_, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.learning import (
    Course, Enrollment, Lesson, LessonProgress, Module,
    ProgressStatus
)
from app.models.user import User


class LearningService:
    """Service for managing course enrollments and progress."""

    @staticmethod
    async def enroll_user_in_course(
        db: AsyncSession,
        user_id: int,
        course_id: int
    ) -> tuple[Enrollment, bool]:
        """
        Enroll a user in a course.

        Returns:
            Tuple of (enrollment, created) where created is True if new enrollment was created
        """
        # Check if already enrolled
        result = await db.execute(
            select(Enrollment)
            .where(
                and_(
                    Enrollment.user_id == user_id,
                    Enrollment.course_id == course_id
                )
            )
        )
        existing = result.scalar_one_or_none()

        if existing:
            return existing, False

        # Create new enrollment
        enrollment = Enrollment(
            user_id=user_id,
            course_id=course_id,
            enrolled_at=datetime.now(timezone.utc)
        )

        db.add(enrollment)
        return enrollment, True

    @staticmethod
    async def check_user_enrollment(
        db: AsyncSession,
        user_id: int,
        course_id: int
    ) -> bool:
        """Check if user is enrolled in a course."""
        result = await db.execute(
            select(Enrollment)
            .where(
                and_(
                    Enrollment.user_id == user_id,
                    Enrollment.course_id == course_id
                )
            )
        )
        return result.scalar_one_or_none() is not None

    @staticmethod
    async def check_prerequisites_met(
        db: AsyncSession,
        user_id: int,
        course_id: int
    ) -> bool:
        """
        Check if user has completed all prerequisites for a course.

        Returns:
            True if all prerequisites are met or no prerequisites exist
        """
        # Get the course with its prerequisites
        result = await db.execute(
            select(Course).where(Course.id == course_id)
        )
        course = result.scalar_one_or_none()

        if not course or not course.prerequisite_course_ids:
            return True

        # Check if user has completed all prerequisites
        prerequisite_ids = course.prerequisite_course_ids or []

        completed = await db.execute(
            select(func.count(Enrollment.id))
            .where(
                and_(
                    Enrollment.user_id == user_id,
                    Enrollment.course_id.in_(prerequisite_ids),
                    Enrollment.completed_at.isnot(None)
                )
            )
        )
        completed_count = completed.scalar()

        return completed_count == len(prerequisite_ids)

    @staticmethod
    async def complete_course(
        db: AsyncSession,
        user_id: int,
        course_id: int
    ) -> Optional[Enrollment]:
        """Mark a course as completed for a user."""
        result = await db.execute(
            select(Enrollment)
            .where(
                and_(
                    Enrollment.user_id == user_id,
                    Enrollment.course_id == course_id
                )
            )
        )
        enrollment = result.scalar_one_or_none()

        if enrollment:
            enrollment.completed_at = datetime.now(timezone.utc)

        return enrollment

    @staticmethod
    async def get_user_enrollments(
        db: AsyncSession,
        user_id: int
    ) -> List[Enrollment]:
        """Get all courses a user is enrolled in."""
        result = await db.execute(
            select(Enrollment)
            .options(selectinload(Enrollment.course))
            .where(Enrollment.user_id == user_id)
            .order_by(Enrollment.enrolled_at.desc())
        )
        return result.scalars().all()

    @staticmethod
    async def calculate_course_progress(
        db: AsyncSession,
        user_id: int,
        course_id: int
    ) -> Dict[str, Any]:
        """
        Calculate progress percentage for a course.

        Returns:
            Dict with progress details
        """
        # Get all lessons in the course
        result = await db.execute(
            select(Lesson)
            .join(Module, Module.id == Lesson.module_id)
            .where(Module.course_id == course_id)
        )
        all_lessons = result.scalars().all()
        total_lessons = len(all_lessons)

        if total_lessons == 0:
            return {
                "progress_percentage": 0.0,
                "completed_lessons": 0,
                "total_lessons": 0,
                "in_progress_lessons": 0
            }

        # Get completed lessons
        completed_result = await db.execute(
            select(func.count(LessonProgress.id))
            .where(
                and_(
                    LessonProgress.user_id == user_id,
                    LessonProgress.lesson_id.in_([l.id for l in all_lessons]),
                    LessonProgress.status == ProgressStatus.COMPLETED
                )
            )
        )
        completed_lessons = completed_result.scalar()

        # Get in-progress lessons
        in_progress_result = await db.execute(
            select(func.count(LessonProgress.id))
            .where(
                and_(
                    LessonProgress.user_id == user_id,
                    LessonProgress.lesson_id.in_([l.id for l in all_lessons]),
                    LessonProgress.status == ProgressStatus.IN_PROGRESS
                )
            )
        )
        in_progress_lessons = in_progress_result.scalar()

        progress_percentage = (completed_lessons / total_lessons * 100) if total_lessons > 0 else 0.0

        return {
            "progress_percentage": round(progress_percentage, 2),
            "completed_lessons": completed_lessons,
            "total_lessons": total_lessons,
            "in_progress_lessons": in_progress_lessons
        }

    @staticmethod
    async def get_course_lessons(
        db: AsyncSession,
        course_id: int
    ) -> List[Lesson]:
        """Get all lessons in a course in order."""
        result = await db.execute(
            select(Lesson)
            .join(Module, Module.id == Lesson.module_id)
            .where(Module.course_id == course_id)
            .order_by(Module.sort_order, Lesson.sort_order)
        )
        return result.scalars().all()

    @staticmethod
    async def get_next_lesson(
        db: AsyncSession,
        user_id: int,
        course_id: int
    ) -> Optional[Lesson]:
        """Get the next incomplete lesson for a user in a course."""
        lessons = await LearningService.get_course_lessons(db, course_id)

        # Get user's lesson progress
        lesson_ids = [l.id for l in lessons]
        progress_result = await db.execute(
            select(LessonProgress)
            .where(
                and_(
                    LessonProgress.user_id == user_id,
                    LessonProgress.lesson_id.in_(lesson_ids)
                )
            )
        )
        progress_by_lesson = {
            p.lesson_id: p for p in progress_result.scalars().all()
        }

        # Find first uncompleted lesson
        for lesson in lessons:
            progress = progress_by_lesson.get(lesson.id)
            if not progress or progress.status != ProgressStatus.COMPLETED:
                return lesson

        return None

    @staticmethod
    async def get_lesson_progress(
        db: AsyncSession,
        user_id: int,
        lesson_id: int
    ) -> Optional[LessonProgress]:
        """Get progress record for a user on a lesson."""
        result = await db.execute(
            select(LessonProgress)
            .where(
                and_(
                    LessonProgress.user_id == user_id,
                    LessonProgress.lesson_id == lesson_id
                )
            )
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def get_course_with_details(
        db: AsyncSession,
        course_id: int
    ) -> Optional[Course]:
        """Get course with all related modules and lessons."""
        result = await db.execute(
            select(Course)
            .options(
                selectinload(Course.modules)
                .selectinload(Module.lessons)
            )
            .where(Course.id == course_id)
        )
        return result.scalar_one_or_none()
