import uuid
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...models.learning import (Certificate, Course, Enrollment, Lesson,
                                LessonProgress, LessonVariant, Module,
                                QuizQuestion, UserPreferences)
from ...models.user import User, UserRole
from ...schemas.learning import (CertificateResponse, CertificateVerify,
                                 CourseCreate, CourseListItem, CourseResponse,
                                 CourseUpdate, CourseWithModules,
                                 EnrolledCourse, EnrollmentResponse,
                                 LessonCreate, LessonProgressResponse,
                                 LessonProgressUpdate, LessonResponse,
                                 LessonUpdate, LessonVariantCreate,
                                 LessonVariantResponse, LessonWithQuiz,
                                 ModuleCreate, ModuleResponse, ModuleUpdate,
                                 QuizQuestionCreate, QuizQuestionResponse,
                                 QuizResult, QuizSubmission,
                                 UserPreferencesResponse,
                                 UserPreferencesUpdate)
from .auth import get_current_user, get_current_user_optional

router = APIRouter(prefix="/learning", tags=["learning"])


# Helper: Check access level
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
    # Build query based on user role
    query = select(Course).where(Course.is_published == True)

    if current_user is None:
        # Anonymous users see only patron-level courses
        query = query.where(Course.access_level == "patron")
    elif current_user.role == UserRole.PATRON:
        query = query.where(Course.access_level == "patron")
    elif current_user.role == UserRole.STAFF:
        query = query.where(Course.access_level.in_(["patron", "staff"]))
    # Admin sees all

    result = await db.execute(query.order_by(Course.created_at.desc()))
    courses = result.scalars().all()

    # Get counts for each course
    course_list = []
    for course in courses:
        # Count modules and lessons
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

    # For anonymous or patron users viewing a course, require patron access level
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
    # Check course exists and is published
    result = await db.execute(select(Course).where(Course.id == course_id))
    course = result.scalar_one_or_none()

    if not course or not course.is_published:
        raise HTTPException(status_code=404, detail="Course not found")

    if not can_access_course(current_user, course):
        raise HTTPException(
            status_code=403, detail="You don't have access to this course"
        )

    # Check if already enrolled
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
        # Count total lessons
        lesson_result = await db.execute(
            select(func.count(Lesson.id))
            .join(Module)
            .where(Module.course_id == enrollment.course_id)
        )
        total_lessons = lesson_result.scalar() or 0

        # Count completed lessons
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


# ============ LESSONS ============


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

    # Check user has access to the course
    if not can_access_course(current_user, lesson.module.course):
        raise HTTPException(
            status_code=403, detail="You don't have access to this lesson"
        )

    # Check user is enrolled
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

    # Create/update progress to in_progress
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
            started_at=datetime.utcnow(),
        )
        db.add(progress)
        await db.commit()
    elif progress.status == "not_started":
        progress.status = "in_progress"
        progress.started_at = datetime.utcnow()
        await db.commit()

    return lesson


@router.post("/lessons/{lesson_id}/complete", response_model=LessonProgressResponse)
async def complete_lesson(
    lesson_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark a lesson as completed."""
    # Verify lesson exists
    lesson_result = await db.execute(select(Lesson).where(Lesson.id == lesson_id))
    if not lesson_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Lesson not found")

    # Get or create progress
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
            started_at=datetime.utcnow(),
            completed_at=datetime.utcnow(),
        )
        db.add(progress)
    else:
        progress.status = "completed"
        progress.completed_at = datetime.utcnow()

    await db.commit()
    await db.refresh(progress)
    return progress


# ============ QUIZZES ============


@router.post("/lessons/{lesson_id}/quiz/submit", response_model=QuizResult)
async def submit_quiz(
    lesson_id: int,
    submission: QuizSubmission,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit quiz answers and get results."""
    # Get lesson with questions
    result = await db.execute(
        select(Lesson)
        .options(selectinload(Lesson.quiz_questions))
        .where(Lesson.id == lesson_id, Lesson.lesson_type == "quiz")
    )
    lesson = result.scalar_one_or_none()

    if not lesson:
        raise HTTPException(status_code=404, detail="Quiz not found")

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
    passed = percentage >= 70  # 70% passing threshold

    # Update progress with score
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
            progress.completed_at = datetime.utcnow()
    else:
        progress = LessonProgress(
            user_id=current_user.id,
            lesson_id=lesson_id,
            status="completed" if passed else "in_progress",
            quiz_score=int(percentage),
            started_at=datetime.utcnow(),
            completed_at=datetime.utcnow() if passed else None,
        )
        db.add(progress)

    await db.commit()

    return QuizResult(
        score=correct_count,
        total_questions=total,
        percentage=round(percentage, 1),
        passed=passed,
        feedback=feedback,
    )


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
        # Create default preferences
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


# ============ CERTIFICATES ============


@router.post("/courses/{course_id}/certificate", response_model=CertificateResponse)
async def generate_certificate(
    course_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate certificate for completed course."""
    # Check enrollment
    enrollment_result = await db.execute(
        select(Enrollment)
        .options(selectinload(Enrollment.course))
        .where(Enrollment.user_id == current_user.id, Enrollment.course_id == course_id)
    )
    enrollment = enrollment_result.scalar_one_or_none()

    if not enrollment:
        raise HTTPException(status_code=404, detail="Not enrolled in this course")

    # Check if already has certificate
    existing = await db.execute(
        select(Certificate).where(
            Certificate.user_id == current_user.id, Certificate.course_id == course_id
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Certificate already issued")

    # Check all lessons are completed
    total_result = await db.execute(
        select(func.count(Lesson.id)).join(Module).where(Module.course_id == course_id)
    )
    total_lessons = total_result.scalar() or 0

    completed_result = await db.execute(
        select(func.count(LessonProgress.id))
        .join(Lesson)
        .join(Module)
        .where(
            Module.course_id == course_id,
            LessonProgress.user_id == current_user.id,
            LessonProgress.status == "completed",
        )
    )
    completed_lessons = completed_result.scalar() or 0

    if completed_lessons < total_lessons:
        raise HTTPException(
            status_code=400,
            detail=f"Please complete all lessons first ({completed_lessons}/{total_lessons} done)",
        )

    # Generate certificate
    cert_number = f"LSC-{uuid.uuid4().hex[:8].upper()}"
    certificate = Certificate(
        user_id=current_user.id, course_id=course_id, certificate_number=cert_number
    )
    db.add(certificate)

    # Mark enrollment as completed
    enrollment.completed_at = datetime.utcnow()

    await db.commit()
    await db.refresh(certificate)

    return CertificateResponse(
        id=certificate.id,
        user_id=certificate.user_id,
        course_id=certificate.course_id,
        certificate_number=certificate.certificate_number,
        issued_at=certificate.issued_at,
        course_title=enrollment.course.title,
    )


@router.get("/certificates", response_model=List[CertificateResponse])
async def list_certificates(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
):
    """List user's certificates."""
    result = await db.execute(
        select(Certificate)
        .options(selectinload(Certificate.course))
        .where(Certificate.user_id == current_user.id)
        .order_by(Certificate.issued_at.desc())
    )
    certificates = result.scalars().all()

    return [
        CertificateResponse(
            id=cert.id,
            user_id=cert.user_id,
            course_id=cert.course_id,
            certificate_number=cert.certificate_number,
            issued_at=cert.issued_at,
            course_title=cert.course.title,
        )
        for cert in certificates
    ]


@router.get("/certificates/{cert_number}/verify", response_model=CertificateVerify)
async def verify_certificate(cert_number: str, db: AsyncSession = Depends(get_db)):
    """Verify a certificate (public endpoint)."""
    result = await db.execute(
        select(Certificate)
        .options(selectinload(Certificate.course))
        .where(Certificate.certificate_number == cert_number)
    )
    certificate = result.scalar_one_or_none()

    if not certificate:
        raise HTTPException(status_code=404, detail="Certificate not found")

    # Get user name
    user_result = await db.execute(select(User).where(User.id == certificate.user_id))
    user = user_result.scalar_one()

    return CertificateVerify(
        certificate_number=certificate.certificate_number,
        user_name=user.full_name,
        course_title=certificate.course.title,
        issued_at=certificate.issued_at,
        is_valid=True,
    )


# ==========================================
# Gamification Endpoints
# ==========================================


@router.get("/stats")
async def get_my_stats(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
):
    """Get current user's XP, level, streaks, and completion stats."""
    from ...models.gamification import UserStats

    # Get or create user stats
    result = await db.execute(
        select(UserStats).where(UserStats.user_id == current_user.id)
    )
    stats = result.scalar_one_or_none()

    if not stats:
        # Create default stats
        stats = UserStats(
            user_id=current_user.id,
            total_xp=0,
            current_streak=0,
            longest_streak=0,
            lessons_completed=0,
            courses_completed=0,
            labs_completed=0,
        )
        db.add(stats)
        await db.commit()
        await db.refresh(stats)

    # Calculate level from XP
    def calculate_level(xp: int) -> int:
        level = 1
        xp_needed = 100
        remaining = xp
        while remaining >= xp_needed:
            remaining -= xp_needed
            level += 1
            xp_needed = int(100 * (1.5 ** (level - 1)))
        return level

    return {
        "total_xp": stats.total_xp,
        "current_streak": stats.current_streak,
        "longest_streak": stats.longest_streak,
        "lessons_completed": stats.lessons_completed,
        "courses_completed": stats.courses_completed,
        "labs_completed": stats.labs_completed,
        "level": calculate_level(stats.total_xp),
    }


@router.get("/my-achievements")
async def get_my_achievements(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
):
    """Get current user's earned achievements."""
    from ...models.gamification import Achievement, UserAchievement

    result = await db.execute(
        select(UserAchievement)
        .options(selectinload(UserAchievement.achievement))
        .where(UserAchievement.user_id == current_user.id)
        .order_by(UserAchievement.earned_at.desc())
    )
    user_achievements = result.scalars().all()

    return [
        {
            "id": ua.achievement.id,
            "slug": ua.achievement.slug,
            "name": ua.achievement.name,
            "description": ua.achievement.description,
            "icon": ua.achievement.icon,
            "xp_value": ua.achievement.xp_value,
            "earned_at": ua.earned_at,
        }
        for ua in user_achievements
    ]


@router.get("/achievements")
async def get_all_achievements(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
):
    """Get all available achievements (non-secret ones)."""
    from ...models.gamification import Achievement

    result = await db.execute(
        select(Achievement)
        .where(Achievement.is_secret == False)
        .order_by(Achievement.category, Achievement.name)
    )
    achievements = result.scalars().all()

    return [
        {
            "id": a.id,
            "slug": a.slug,
            "name": a.name,
            "description": a.description,
            "icon": a.icon,
            "xp_value": a.xp_value,
            "category": a.category,
        }
        for a in achievements
    ]


# ============ QUIZ ATTEMPTS ============


@router.post("/lessons/{lesson_id}/quiz/start")
async def start_quiz_attempt(
    lesson_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Start a new quiz attempt for a lesson."""
    from ...models.learning import QuizAttempt

    # Get lesson with questions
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

    # Must be a quiz type lesson or have quiz questions
    if lesson.lesson_type != "quiz" and not lesson.quiz_questions:
        raise HTTPException(status_code=400, detail="This lesson does not have a quiz")

    # Check user has access
    if not can_access_course(current_user, lesson.module.course):
        raise HTTPException(
            status_code=403, detail="You don't have access to this quiz"
        )

    # Check user is enrolled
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

    # Create new attempt
    attempt = QuizAttempt(
        user_id=current_user.id, lesson_id=lesson_id, score=0, passed=False, answers=[]
    )
    db.add(attempt)
    await db.commit()
    await db.refresh(attempt)

    # Return questions without revealing correct answers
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

    # Sort by sort_order
    questions.sort(key=lambda x: x["sort_order"])

    return {
        "attempt_id": attempt.id,
        "questions": questions,
        "total_questions": len(questions),
        "passing_score": 70,
    }


@router.post("/lessons/{lesson_id}/quiz/submit")
async def submit_quiz_attempt(
    lesson_id: int,
    submission: QuizSubmission,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit answers for a quiz attempt."""
    from ...models.gamification import UserStats
    from ...models.learning import QuizAttempt

    # Get the most recent incomplete attempt for this user/lesson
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

    # Get lesson with questions
    result = await db.execute(
        select(Lesson)
        .options(selectinload(Lesson.quiz_questions))
        .where(Lesson.id == lesson_id)
    )
    lesson = result.scalar_one_or_none()

    if not lesson:
        raise HTTPException(status_code=404, detail="Quiz not found")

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

        # Find correct answer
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
    passed = percentage >= 70

    # Update attempt
    attempt.score = correct_count
    attempt.passed = passed
    attempt.answers = answer_records
    attempt.completed_at = datetime.utcnow()

    xp_earned = 0

    # Update lesson progress
    progress_result = await db.execute(
        select(LessonProgress).where(
            LessonProgress.user_id == current_user.id,
            LessonProgress.lesson_id == lesson_id,
        )
    )
    progress = progress_result.scalar_one_or_none()

    if passed:
        if progress:
            # Only award XP if this is the first time passing
            if progress.status != "completed":
                xp_earned = lesson.xp_reward or 10
                progress.status = "completed"
                progress.completed_at = datetime.utcnow()
            progress.quiz_score = int(percentage)
        else:
            xp_earned = lesson.xp_reward or 10
            progress = LessonProgress(
                user_id=current_user.id,
                lesson_id=lesson_id,
                status="completed",
                quiz_score=int(percentage),
                started_at=datetime.utcnow(),
                completed_at=datetime.utcnow(),
            )
            db.add(progress)

        # Award XP if earned
        if xp_earned > 0:
            stats_result = await db.execute(
                select(UserStats).where(UserStats.user_id == current_user.id)
            )
            stats = stats_result.scalar_one_or_none()
            if stats:
                stats.total_xp += xp_earned
                stats.lessons_completed += 1
    else:
        # Update progress to show score even if not passed
        if progress:
            if progress.quiz_score is None or int(percentage) > progress.quiz_score:
                progress.quiz_score = int(percentage)
        else:
            progress = LessonProgress(
                user_id=current_user.id,
                lesson_id=lesson_id,
                status="in_progress",
                quiz_score=int(percentage),
                started_at=datetime.utcnow(),
            )
            db.add(progress)

    await db.commit()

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
    from ...models.learning import QuizAttempt

    # Verify lesson exists
    lesson_result = await db.execute(
        select(Lesson)
        .options(selectinload(Lesson.quiz_questions))
        .where(Lesson.id == lesson_id)
    )
    lesson = lesson_result.scalar_one_or_none()

    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")

    total_questions = len(lesson.quiz_questions)

    # Get user's attempts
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


# ============ PDF CERTIFICATE DOWNLOAD ============


@router.get("/certificates/{course_id}/download")
async def download_certificate_pdf(
    course_id: int,
    token: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user_optional),
):
    # For browser direct downloads, authenticate via query param
    if not current_user and token:
        from jose import JWTError, jwt

        from ...core.config import get_settings

        settings = get_settings()
        try:
            payload = jwt.decode(token, settings.secret_key, algorithms=["HS256"])
            user_id = payload.get("sub")
            if user_id:
                result = await db.execute(select(User).where(User.id == int(user_id)))
                current_user = result.scalar_one_or_none()
        except (JWTError, ValueError):
            pass

    if not current_user:
        raise HTTPException(status_code=401, detail="Authentication required")
    """Generate and download a PDF certificate for a completed course."""
    import re
    from io import BytesIO

    from fastapi.responses import StreamingResponse
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import letter
    from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
    from reportlab.lib.units import inch
    from reportlab.platypus import (Paragraph, SimpleDocTemplate, Spacer,
                                    Table, TableStyle)

    # Check if user has a certificate for this course
    cert_result = await db.execute(
        select(Certificate)
        .options(selectinload(Certificate.course))
        .where(
            Certificate.user_id == current_user.id, Certificate.course_id == course_id
        )
    )
    certificate = cert_result.scalar_one_or_none()

    if not certificate:
        raise HTTPException(
            status_code=404,
            detail="Certificate not found. Please complete the course first.",
        )

    course = certificate.course

    # Sanitize user input to prevent PDF injection
    safe_first_name = str(current_user.first_name or "").strip()[:50]
    safe_last_name = str(current_user.last_name or "").strip()[:50]
    safe_course_title = str(course.title or "").strip()[:100]

    # Remove potentially dangerous characters
    safe_first_name = re.sub(r"[^\w\s\-]", "", safe_first_name)
    safe_last_name = re.sub(r"[^\w\s\-]", "", safe_last_name)
    safe_course_title = re.sub(r"[^\w\s\-&]", "", safe_course_title)

    if not safe_first_name:
        safe_first_name = current_user.email.split("@")[0]
    if not safe_last_name:
        safe_last_name = ""

    # Generate PDF certificate
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter)
    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        "CertificateTitle",
        parent=styles["Heading1"],
        fontSize=36,
        spaceAfter=30,
        alignment=1,
        textColor=colors.HexColor("#2C1810"),  # Sage green
    )

    subtitle_style = ParagraphStyle(
        "CertificateSubtitle",
        parent=styles["Normal"],
        fontSize=18,
        spaceAfter=40,
        alignment=1,
        textColor=colors.HexColor("#5C4F3D"),
    )

    body_style = ParagraphStyle(
        "CertificateBody",
        parent=styles["Normal"],
        fontSize=14,
        spaceAfter=20,
        alignment=1,
    )

    name_style = ParagraphStyle(
        "Name",
        parent=styles["Heading2"],
        fontSize=24,
        alignment=1,
        textColor=colors.HexColor("#8B7B6A"),
        spaceAfter=20,
    )

    course_title_style = ParagraphStyle(
        "CourseTitle",
        parent=styles["Heading2"],
        fontSize=20,
        alignment=1,
        textColor=colors.HexColor("#2C1810"),
        spaceAfter=30,
    )

    signature_style = ParagraphStyle(
        "Signature", parent=styles["Normal"], fontSize=12, alignment=1
    )

    footer_style = ParagraphStyle(
        "Footer",
        parent=styles["Normal"],
        fontSize=10,
        alignment=1,
        textColor=colors.gray,
    )

    # Certificate content
    content = []

    # Title
    content.append(Paragraph("Certificate of Completion", title_style))
    content.append(Spacer(1, 20))

    # Subtitle
    content.append(Paragraph("Little Schitt Creek Library", subtitle_style))

    # Recipient
    content.append(Paragraph("This is to certify that", body_style))
    content.append(Spacer(1, 10))

    # Name
    full_name = f"{safe_first_name} {safe_last_name}".strip()
    content.append(Paragraph(full_name, name_style))

    # Course completion statement
    content.append(
        Paragraph("has successfully completed the training course", body_style)
    )
    content.append(Spacer(1, 10))

    content.append(Paragraph(f"{safe_course_title}", course_title_style))

    # Completion date
    completion_date = certificate.issued_at
    date_str = completion_date.strftime("%B %d, %Y")
    content.append(Paragraph(f"Completed on: {date_str}", body_style))
    content.append(Spacer(1, 30))

    # Stats table
    difficulty = course.difficulty.title() if course.difficulty else "General"
    stats_data = [
        ["Difficulty Level:", difficulty],
        ["Estimated Duration:", f"{course.estimated_minutes or 0} minutes"],
    ]

    stats_table = Table(stats_data, colWidths=[2 * inch, 4 * inch])
    stats_table.setStyle(
        TableStyle(
            [
                ("ALIGN", (0, 0), (-1, -1), "LEFT"),
                ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
                ("FONTSIZE", (0, 0), (-1, -1), 12),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )
    content.append(stats_table)
    content.append(Spacer(1, 40))

    # Signature line
    content.append(Paragraph("_______________________________", signature_style))
    content.append(Paragraph("Library Director", signature_style))
    content.append(Paragraph("Little Schitt Creek Public Library", signature_style))

    # Footer
    content.append(Spacer(1, 60))
    content.append(
        Paragraph(f"Certificate ID: {certificate.certificate_number}", footer_style)
    )
    content.append(
        Paragraph(
            f"Verify at: https://lsc.atlaslms.org/api/v1/learning/certificates/{certificate.certificate_number}/verify",
            footer_style,
        )
    )

    # Build PDF
    doc.build(content)
    buffer.seek(0)

    # Return PDF as streaming response
    filename = (
        f"certificate_{safe_course_title.replace(' ', '_')}_{safe_first_name}.pdf"
    )

    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )
