# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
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
from ...core.exceptions import InternalServerError
from ...core.error_codes import ErrorCode
from ...models.learning import (
    Course, Enrollment, Lesson, LessonProgress, Module, QuizAttempt
)
from ...models.user import User, UserRole
from ...schemas.learning import QuizResult, QuizSubmission
from ...services.quiz_service import QuizService
from .auth import get_current_user
from .dependencies import can_access_course, is_staff_or_admin

router = APIRouter(prefix="/learning", tags=["learning-quizzes"])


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
    answer_records: list[dict] = []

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
        answer_records.append(
            {
                "question_id": answer.question_id,
                "selected_option_index": answer.selected_option_index,
                "is_correct": is_correct,
            }
        )

    # Compute weighted score from option weights (for placement surveys)
    weighted_score = 0
    for answer in submission.answers:
        question = questions.get(answer.question_id)
        if question and question.options and 0 <= answer.selected_option_index < len(question.options):
            opt = question.options[answer.selected_option_index]
            weighted_score += opt.get("weight", 0) if isinstance(opt, dict) else 0

    total = len(lesson.quiz_questions)
    percentage = (correct_count / total * 100) if total > 0 else 0
    passed = percentage >= passing_threshold

    # Persist every submission as a QuizAttempt row so retake history survives
    # regardless of LessonProgress best-score-wins behavior below. started_at is
    # set by the DB server_default; we set completed_at explicitly.
    attempt = QuizAttempt(
        user_id=current_user.id,
        lesson_id=lesson_id,
        score=correct_count,
        passed=passed,
        answers=answer_records,
        completed_at=datetime.now(timezone.utc),
    )
    db.add(attempt)

    progress_result = await db.execute(
        select(LessonProgress).where(
            LessonProgress.user_id == current_user.id,
            LessonProgress.lesson_id == lesson_id,
        )
    )
    progress = progress_result.scalar_one_or_none()

    if progress:
        # Best-score-wins: a retake never regresses an existing record. Keep the
        # max of (previous quiz_score, this attempt's percentage); once a lesson
        # is completed, status and completed_at are preserved across retakes.
        progress.quiz_score = max(progress.quiz_score or 0, int(percentage))
        if progress.status != "completed" and passed:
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
    except Exception:
        await db.rollback()
        logger.exception("Failed to save quiz submission")
        raise InternalServerError(code=ErrorCode.DATABASE_ERROR)

    return QuizResult(
        score=correct_count,
        total_questions=total,
        percentage=round(percentage, 1),
        passed=passed,
        feedback=feedback,
        weighted_score=weighted_score,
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
    except Exception:
        await db.rollback()
        logger.exception("Failed to start quiz attempt")
        raise InternalServerError(code=ErrorCode.DATABASE_ERROR)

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

