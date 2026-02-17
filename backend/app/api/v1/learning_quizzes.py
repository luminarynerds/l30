"""
Learning - Quiz System API Endpoints

Provides endpoints for:
- Quiz submission
- Quiz attempts
- Quiz results
"""
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

logger = logging.getLogger(__name__)

from ...core.database import get_db
from ...models.learning import (
    Course, Enrollment, Lesson, LessonProgress, Module, QuizAttempt
)
from ...models.user import User, UserRole
from ...schemas.learning import QuizResult, QuizSubmission
from ...services.quiz_service import QuizService
from .auth import get_current_user

router = APIRouter(prefix="/learning", tags=["learning-quizzes"])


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


@router.post("/lessons/{lesson_id}/quiz/submit", response_model=QuizResult)
async def submit_quiz(
    lesson_id: int,
    submission: QuizSubmission,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit quiz answers and get results."""
    result = await db.execute(
        select(Lesson)
        .options(
            selectinload(Lesson.quiz_questions),
            selectinload(Lesson.module).selectinload(Module.course)
        )
        .where(Lesson.id == lesson_id, Lesson.lesson_type == "quiz")
    )
    lesson = result.scalar_one_or_none()

    if not lesson:
        raise HTTPException(status_code=404, detail="Quiz not found")

    # Check course access permission
    if not can_access_course(current_user, lesson.module.course):
        raise HTTPException(
            status_code=403, detail="You don't have access to this quiz"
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

    # Get configurable passing threshold from course (default 70%)
    passing_threshold = 70
    if lesson.module and lesson.module.course:
        passing_threshold = lesson.module.course.quiz_passing_threshold or 70

    questions = {q.id: q for q in lesson.quiz_questions}
    correct_count = 0
    feedback = []

    for answer in submission.answers:
        question = questions.get(answer.question_id)
        if not question:
            continue

        options = question.options or []
        is_correct = False

        if 0 <= answer.selected_option_index < len(options):
            is_correct = options[answer.selected_option_index].get("is_correct", False)

        if is_correct:
            correct_count += 1

        feedback.append(
            {
                "question_id": answer.question_id,
                "correct": is_correct,
                "explanation": question.explanation,
            }
        )

    total = len(lesson.quiz_questions)
    percentage = (correct_count / total * 100) if total > 0 else 0
    passed = percentage >= passing_threshold

    progress_result = await db.execute(
        select(LessonProgress).where(
            LessonProgress.user_id == current_user.id,
            LessonProgress.lesson_id == lesson_id,
        )
    )
    progress = progress_result.scalar_one_or_none()

    if progress:
        progress.quiz_score = int(percentage)
        if passed:
            progress.status = "completed"
            progress.completed_at = datetime.now(timezone.utc)
    else:
        progress = LessonProgress(
            user_id=current_user.id,
            lesson_id=lesson_id,
            status="completed" if passed else "in_progress",
            quiz_score=int(percentage),
            started_at=datetime.now(timezone.utc),
            completed_at=datetime.now(timezone.utc) if passed else None,
        )
        db.add(progress)

    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to save quiz submission: {e}")
        raise HTTPException(status_code=500, detail="Failed to save quiz results")

    return QuizResult(
        score=correct_count,
        total_questions=total,
        percentage=round(percentage, 1),
        passed=passed,
        feedback=feedback,
    )


@router.post("/lessons/{lesson_id}/quiz/start")
async def start_quiz_attempt(
    lesson_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Start a new quiz attempt for a lesson."""
    result = await db.execute(
        select(Lesson)
        .options(
            selectinload(Lesson.quiz_questions),
            selectinload(Lesson.module).selectinload(Module.course),
        )
        .where(Lesson.id == lesson_id)
    )
    lesson = result.scalar_one_or_none()

    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")

    if lesson.lesson_type != "quiz" and not lesson.quiz_questions:
        raise HTTPException(status_code=400, detail="This lesson does not have a quiz")

    if not can_access_course(current_user, lesson.module.course):
        raise HTTPException(
            status_code=403, detail="You don't have access to this quiz"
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

    attempt = QuizAttempt(
        user_id=current_user.id, lesson_id=lesson_id, score=0, passed=False, answers=[]
    )
    db.add(attempt)
    try:
        await db.commit()
        await db.refresh(attempt)
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to start quiz attempt: {e}")
        raise HTTPException(status_code=500, detail="Failed to start quiz")

    questions = []
    for q in lesson.quiz_questions:
        options = []
        for opt in q.options or []:
            options.append({"text": opt.get("text", "")})
        questions.append(
            {
                "id": q.id,
                "question_text": q.question_text,
                "question_type": q.question_type,
                "options": options,
                "sort_order": q.sort_order,
            }
        )

    questions.sort(key=lambda x: x["sort_order"])

    # Get configurable passing threshold from course (default 70%)
    passing_threshold = 70
    if lesson.module and lesson.module.course:
        passing_threshold = lesson.module.course.quiz_passing_threshold or 70

    return {
        "attempt_id": attempt.id,
        "questions": questions,
        "total_questions": len(questions),
        "passing_score": passing_threshold,
    }


<<<<<<< HEAD
@router.post("/lessons/{lesson_id}/quiz/attempt")
async def submit_quiz_attempt(
    lesson_id: int,
    submission: QuizSubmission,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit answers for a quiz attempt."""
    from ...models.gamification import UserStats

    attempt_result = await db.execute(
        select(QuizAttempt)
        .where(
            QuizAttempt.user_id == current_user.id,
            QuizAttempt.lesson_id == lesson_id,
            QuizAttempt.completed_at == None,
        )
        .order_by(QuizAttempt.started_at.desc())
    )
    attempt = attempt_result.scalar_one_or_none()

    if not attempt:
        raise HTTPException(
            status_code=400,
            detail="No active quiz attempt found. Please start the quiz first.",
        )

    result = await db.execute(
        select(Lesson)
        .options(
            selectinload(Lesson.quiz_questions),
            selectinload(Lesson.module).selectinload(Module.course)
        )
        .where(Lesson.id == lesson_id)
    )
    lesson = result.scalar_one_or_none()

    if not lesson:
        raise HTTPException(status_code=404, detail="Quiz not found")

    # Get configurable passing threshold from course (default 70%)
    passing_threshold = 70
    if lesson.module and lesson.module.course:
        passing_threshold = lesson.module.course.quiz_passing_threshold or 70

    questions = {q.id: q for q in lesson.quiz_questions}
    correct_count = 0
    answer_records = []
    feedback = []

    for answer in submission.answers:
        question = questions.get(answer.question_id)
        if not question:
            continue

        options = question.options or []
        is_correct = False
        correct_option_index = None

        for idx, opt in enumerate(options):
            if opt.get("is_correct", False):
                correct_option_index = idx
                break

        if 0 <= answer.selected_option_index < len(options):
            is_correct = options[answer.selected_option_index].get("is_correct", False)

        if is_correct:
            correct_count += 1

        answer_records.append(
            {
                "question_id": answer.question_id,
                "selected_option_index": answer.selected_option_index,
                "is_correct": is_correct,
            }
        )

        feedback.append(
            {
                "question_id": answer.question_id,
                "correct": is_correct,
                "correct_option_index": correct_option_index,
                "explanation": question.explanation,
                "selected_option_index": answer.selected_option_index,
            }
        )

    total = len(lesson.quiz_questions)
    percentage = (correct_count / total * 100) if total > 0 else 0
    passed = percentage >= passing_threshold

    attempt.score = correct_count
    attempt.passed = passed
    attempt.answers = answer_records
    attempt.completed_at = datetime.now(timezone.utc)

    xp_earned = 0

    progress_result = await db.execute(
        select(LessonProgress).where(
            LessonProgress.user_id == current_user.id,
            LessonProgress.lesson_id == lesson_id,
        )
    )
    progress = progress_result.scalar_one_or_none()

    if passed:
        if progress:
            if progress.status != "completed":
                xp_earned = lesson.xp_reward or 10
                progress.status = "completed"
                progress.completed_at = datetime.now(timezone.utc)
            progress.quiz_score = int(percentage)
        else:
            xp_earned = lesson.xp_reward or 10
            progress = LessonProgress(
                user_id=current_user.id,
                lesson_id=lesson_id,
                status="completed",
                quiz_score=int(percentage),
                started_at=datetime.now(timezone.utc),
                completed_at=datetime.now(timezone.utc),
            )
            db.add(progress)

        if xp_earned > 0:
            stats_result = await db.execute(
                select(UserStats).where(UserStats.user_id == current_user.id)
            )
            stats = stats_result.scalar_one_or_none()
            if stats:
                stats.total_xp += xp_earned
                stats.lessons_completed += 1
    else:
        if progress:
            if progress.quiz_score is None or int(percentage) > progress.quiz_score:
                progress.quiz_score = int(percentage)
        else:
            progress = LessonProgress(
                user_id=current_user.id,
                lesson_id=lesson_id,
                status="in_progress",
                quiz_score=int(percentage),
                started_at=datetime.now(timezone.utc),
            )
            db.add(progress)

    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        logger.error(f"Failed to save quiz attempt: {e}")
        raise HTTPException(status_code=500, detail="Failed to save quiz results")

    return {
        "attempt_id": attempt.id,
        "score": correct_count,
        "total_questions": total,
        "percentage": round(percentage, 1),
        "passed": passed,
        "feedback": feedback,
        "xp_earned": xp_earned,
    }


@router.get("/lessons/{lesson_id}/quiz/attempts")
async def get_quiz_attempts(
    lesson_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get user's quiz attempts for a lesson."""
    lesson_result = await db.execute(
        select(Lesson)
        .options(selectinload(Lesson.quiz_questions))
        .where(Lesson.id == lesson_id)
    )
    lesson = lesson_result.scalar_one_or_none()

    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")

    total_questions = len(lesson.quiz_questions)

    result = await db.execute(
        select(QuizAttempt)
        .where(
            QuizAttempt.user_id == current_user.id, QuizAttempt.lesson_id == lesson_id
        )
        .order_by(QuizAttempt.started_at.desc())
    )
    attempts = result.scalars().all()

    return [
        {
            "id": a.id,
            "score": a.score,
            "passed": a.passed,
            "started_at": a.started_at,
            "completed_at": a.completed_at,
            "total_questions": total_questions,
            "percentage": round(
                (a.score / total_questions * 100) if total_questions > 0 else 0, 1
            ),
        }
        for a in attempts
    ]


@router.get("/lessons/{lesson_id}/quiz/attempt", response_model=dict)
async def get_lessons__lesson_id__quiz_attempt(
    lesson_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get current quiz attempt for a lesson."""
    attempt_result = await db.execute(
        select(QuizAttempt)
        .where(
            QuizAttempt.user_id == current_user.id,
            QuizAttempt.lesson_id == lesson_id,
            QuizAttempt.completed_at == None,
        )
        .order_by(QuizAttempt.started_at.desc())
    )
    attempt = attempt_result.scalar_one_or_none()

    if not attempt:
        raise HTTPException(status_code=404, detail="No active quiz attempt found")

    return {
        "attempt_id": attempt.id,
        "lesson_id": attempt.lesson_id,
        "started_at": attempt.started_at,
        "score": attempt.score,
        "passed": attempt.passed,
    }


=======
>>>>>>> 7e153b39 (🤖 Auto-backup before Claude changes)

@router.get("/lessons/{lesson_id}/quiz/start", response_model=dict)
async def get_lessons__lesson_id__quiz_start_status(
    lesson_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check eligibility to start a quiz."""
    lesson_result = await db.execute(
        select(Lesson)
        .options(
            selectinload(Lesson.quiz_questions),
            selectinload(Lesson.module).selectinload(Module.course),
        )
        .where(Lesson.id == lesson_id)
    )
    lesson = lesson_result.scalar_one_or_none()

    if not lesson:
        return {"eligible": False, "reason": "Lesson not found"}

    if lesson.lesson_type != "quiz" and not lesson.quiz_questions:
        return {"eligible": False, "reason": "This lesson does not have a quiz"}

    if not can_access_course(current_user, lesson.module.course):
        return {"eligible": False, "reason": "You don't have access to this quiz"}

    if not is_staff_or_admin(current_user):
        enrollment = await db.execute(
            select(Enrollment).where(
                Enrollment.user_id == current_user.id,
                Enrollment.course_id == lesson.module.course_id,
            )
        )
        if not enrollment.scalar_one_or_none():
            return {"eligible": False, "reason": "Please enroll in this course first"}

    return {"eligible": True, "reason": None}



@router.get("/lessons/{lesson_id}/quiz/submit", response_model=dict)
async def get_lessons__lesson_id__quiz_submit(
    lesson_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get quiz submission results for a lesson."""
    progress_result = await db.execute(
        select(LessonProgress).where(
            LessonProgress.user_id == current_user.id,
            LessonProgress.lesson_id == lesson_id,
        )
    )
    progress = progress_result.scalar_one_or_none()

    if not progress or progress.quiz_score is None:
        raise HTTPException(status_code=404, detail="No quiz submission found for this lesson")

    return {
        "lesson_id": lesson_id,
        "quiz_score": progress.quiz_score,
        "status": progress.status,
        "completed_at": progress.completed_at,
        "started_at": progress.started_at,
    }

