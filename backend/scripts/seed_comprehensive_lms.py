#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Comprehensive LMS Seed Data Script for LSC Library System

This script creates complete learning management seed data including:
1. COURSES: Published, Draft, Archived; with/without prerequisites; self-paced & instructor-led
2. LESSONS: Text, Video, Quiz, Interactive; with different content types
3. ENROLLMENTS: 0% progress, 50% progress, 100% complete, dropped
4. LEARNING PATHS: Active with multiple courses, completed paths
5. CERTIFICATES: Generated for completed courses

PURPOSE: Verify complete LMS functionality across all course types, lesson types,
enrollment states, learning paths, and certificate generation.
"""

import asyncio
import sys
import uuid
from pathlib import Path
from datetime import datetime, timezone, timedelta

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.core.security import hash_password
from app.models.user import User, UserRole, PatronStatus, NoticePreference
from app.models.learning import (
    Course, Module, Lesson, Enrollment, LessonProgress,
    Certificate, QuizQuestion, ProgressStatus, LessonType
)
from app.models.learning_path import LearningPath, PathCourse, PathEnrollment, PathStatus, EnrollmentStatus


# ============================================================================
# TEST USERS
# ============================================================================

TEST_USERS = [
    {
        "email": "learner.just_enrolled@l30.org",
        "password": "Learning123!",
        "first_name": "Just",
        "last_name": "Enrolled",
        "role": UserRole.PATRON,
        "status": "just_enrolled"
    },
    {
        "email": "learner.in_progress@l30.org",
        "password": "Learning123!",
        "first_name": "In",
        "last_name": "Progress",
        "role": UserRole.PATRON,
        "status": "in_progress"
    },
    {
        "email": "learner.completed@l30.org",
        "password": "Learning123!",
        "first_name": "Course",
        "last_name": "Completer",
        "role": UserRole.PATRON,
        "status": "completed"
    },
    {
        "email": "learner.dropped@l30.org",
        "password": "Learning123!",
        "first_name": "Dropped",
        "last_name": "Out",
        "role": UserRole.PATRON,
        "status": "dropped"
    },
]


async def get_or_create_user(db, email: str, first_name: str, last_name: str, role=UserRole.PATRON):
    """Get or create a user."""
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if not user:
        user = User(
            email=email,
            password_hash=hash_password("Learning123!"),
            first_name=first_name,
            last_name=last_name,
            role=role,
            is_active=True,
            patron_status=PatronStatus.ACTIVE,
            notice_preference=NoticePreference.EMAIL,
            email_verified=True,
            track_reading_history=True,
        )
        db.add(user)
        await db.flush()

    return user


async def create_comprehensive_courses(db):
    """Create a variety of courses with different states and properties."""
    courses = {}

    # ========== PUBLISHED ACTIVE COURSES ==========
    print("\n📚 Creating published active courses...")

    # Course 1: Self-paced with text lessons (published)
    course1 = Course(
        title="Self-Paced Digital Basics",
        description="Learn digital skills at your own pace with text and reading materials.",
        access_level="patron",
        is_published=True,
        estimated_minutes=60,
        difficulty="beginner",
        xp_reward=150,
        sensory_warning="Text-based content. Clear structure. No time pressure."
    )
    db.add(course1)
    await db.flush()

    # Module and lessons for Course 1
    module1 = Module(
        course_id=course1.id,
        title="Getting Started",
        description="Introduction to digital basics",
        sort_order=1
    )
    db.add(module1)
    await db.flush()

    lesson1_1 = Lesson(
        module_id=module1.id,
        title="Understanding Technology",
        lesson_type=LessonType.ARTICLE,
        content={"markdown": "# Understanding Technology\n\nTechnology is everywhere..."},
        estimated_minutes=15,
        sensory_notes="Text only. Clear headings.",
        sort_order=1
    )
    db.add(lesson1_1)
    await db.flush()

    lesson1_2 = Lesson(
        module_id=module1.id,
        title="Internet Basics",
        lesson_type=LessonType.ARTICLE,
        content={"markdown": "# Internet Basics\n\nThe internet connects computers..."},
        estimated_minutes=20,
        sensory_notes="Structured text with examples.",
        sort_order=2
    )
    db.add(lesson1_2)

    courses["self_paced_published"] = course1
    print(f"  ✓ Self-Paced Course (Published): {course1.title}")

    # Course 2: With prerequisites (published)
    course2 = Course(
        title="Advanced Digital Skills",
        description="Intermediate digital skills. Requires Self-Paced Digital Basics.",
        access_level="patron",
        is_published=True,
        estimated_minutes=90,
        difficulty="intermediate",
        xp_reward=200,
        prerequisite_course_ids=[course1.id]
    )
    db.add(course2)
    await db.flush()

    module2 = Module(
        course_id=course2.id,
        title="Advanced Topics",
        description="Intermediate level content",
        sort_order=1
    )
    db.add(module2)
    await db.flush()

    lesson2_1 = Lesson(
        module_id=module2.id,
        title="System Administration Basics",
        lesson_type=LessonType.ARTICLE,
        content={"markdown": "# System Administration\n\nManaging computer systems..."},
        estimated_minutes=30,
        sort_order=1
    )
    db.add(lesson2_1)

    courses["prerequisite_published"] = course2
    print(f"  ✓ Prerequisite Course (Published): {course2.title}")

    # Course 3: With video lessons (published)
    course3 = Course(
        title="Visual Learning: Library Systems",
        description="Learn through video tutorials about our library systems.",
        access_level="patron",
        is_published=True,
        estimated_minutes=45,
        difficulty="beginner",
        xp_reward=120
    )
    db.add(course3)
    await db.flush()

    module3 = Module(
        course_id=course3.id,
        title="Video Tutorials",
        description="Video-based learning content",
        sort_order=1
    )
    db.add(module3)
    await db.flush()

    lesson3_1 = Lesson(
        module_id=module3.id,
        title="Catalog Search Tutorial",
        lesson_type=LessonType.VIDEO,
        content={
            "video_url": "https://example.com/videos/catalog-search.mp4",
            "transcript": "In this video, we'll show you how to search our catalog..."
        },
        estimated_minutes=10,
        sensory_notes="Video with transcript available. Captions enabled.",
        sort_order=1
    )
    db.add(lesson3_1)

    courses["video_published"] = course3
    print(f"  ✓ Video-Based Course (Published): {course3.title}")

    # Course 4: With quiz lessons (published)
    course4 = Course(
        title="Patron Services Assessment",
        description="Test your knowledge of library services with interactive quizzes.",
        access_level="patron",
        is_published=True,
        estimated_minutes=30,
        difficulty="beginner",
        quiz_passing_threshold=70,
        xp_reward=100
    )
    db.add(course4)
    await db.flush()

    module4 = Module(
        course_id=course4.id,
        title="Knowledge Check",
        description="Quiz-based assessment",
        sort_order=1
    )
    db.add(module4)
    await db.flush()

    lesson4_1 = Lesson(
        module_id=module4.id,
        title="Library Services Quiz",
        lesson_type=LessonType.QUIZ,
        content={
            "intro": "Answer the following questions about library services",
            "passing_score": 70
        },
        estimated_minutes=15,
        sort_order=1
    )
    db.add(lesson4_1)
    await db.flush()

    # Add quiz questions
    quiz_q1 = QuizQuestion(
        lesson_id=lesson4_1.id,
        question_text="What are the library hours?",
        question_type="multiple_choice",
        options=[
            {"text": "9 AM - 5 PM", "is_correct": False},
            {"text": "10 AM - 6 PM", "is_correct": True},
            {"text": "8 AM - 8 PM", "is_correct": False},
        ],
        explanation="The library is open 10 AM to 6 PM daily.",
        sort_order=1
    )
    db.add(quiz_q1)

    courses["quiz_published"] = course4
    print(f"  ✓ Quiz-Based Course (Published): {course4.title}")

    # ========== DRAFT COURSES ==========
    print("\n📚 Creating draft courses...")

    course_draft = Course(
        title="Draft: Future Digital Marketing Course",
        description="Coming soon - Learn digital marketing basics.",
        access_level="patron",
        is_published=False,
        estimated_minutes=120,
        difficulty="intermediate",
        xp_reward=250
    )
    db.add(course_draft)
    await db.flush()

    module_draft = Module(
        course_id=course_draft.id,
        title="Marketing Fundamentals (Draft)",
        description="Not yet published",
        sort_order=1
    )
    db.add(module_draft)

    courses["draft"] = course_draft
    print(f"  ✓ Draft Course: {course_draft.title}")

    # ========== ARCHIVED COURSES ==========
    print("\n📚 Creating archived courses...")

    # Create archived version by setting is_published=False and marking with description
    course_archived = Course(
        title="Archived: Windows XP Tutorial",
        description="This course is archived and no longer maintained.",
        access_level="patron",
        is_published=False,
        estimated_minutes=40,
        difficulty="beginner",
        xp_reward=50
    )
    db.add(course_archived)
    await db.flush()

    module_archived = Module(
        course_id=course_archived.id,
        title="Legacy Content",
        description="Archived material",
        sort_order=1
    )
    db.add(module_archived)

    courses["archived"] = course_archived
    print(f"  ✓ Archived Course: {course_archived.title}")

    # ========== STAFF COURSE (Instructor-led pattern) ==========
    print("\n📚 Creating staff/instructor-led course...")

    course_staff = Course(
        title="Staff Training: Customer Service Excellence",
        description="Instructor-led staff training on customer service best practices. "
                   "Required attendance and completion of modules.",
        access_level="staff",
        is_published=True,
        estimated_minutes=180,
        difficulty="intermediate",
        xp_reward=300
    )
    db.add(course_staff)
    await db.flush()

    module_staff = Module(
        course_id=course_staff.id,
        title="Interactive Training Sessions",
        description="Facilitated by trainer",
        sort_order=1
    )
    db.add(module_staff)
    await db.flush()

    lesson_staff = Lesson(
        module_id=module_staff.id,
        title="Trainer-Led Workshop",
        lesson_type=LessonType.ARTICLE,
        content={
            "markdown": "# Staff Workshop\n\nAttend this interactive training session. "
                       "Will be conducted by senior staff member on scheduled date."
        },
        estimated_minutes=120,
        sort_order=1
    )
    db.add(lesson_staff)

    courses["instructor_led"] = course_staff
    print(f"  ✓ Instructor-Led (Staff) Course: {course_staff.title}")

    # ========== INTERACTIVE COURSE ==========
    print("\n📚 Creating interactive course...")

    course_interactive = Course(
        title="Interactive: Makerspace Challenge",
        description="Hands-on interactive activities for makerspace learning.",
        access_level="patron",
        is_published=True,
        estimated_minutes=120,
        difficulty="intermediate",
        xp_reward=200
    )
    db.add(course_interactive)
    await db.flush()

    module_interactive = Module(
        course_id=course_interactive.id,
        title="Interactive Challenges",
        description="Hands-on activities",
        sort_order=1
    )
    db.add(module_interactive)
    await db.flush()

    lesson_interactive = Lesson(
        module_id=module_interactive.id,
        title="3D Design Challenge",
        lesson_type=LessonType.SANDBOX,
        content={
            "sandbox_url": "https://example.com/3d-sandbox",
            "description": "Design and modify 3D models in this interactive sandbox"
        },
        estimated_minutes=60,
        sort_order=1
    )
    db.add(lesson_interactive)

    courses["interactive"] = course_interactive
    print(f"  ✓ Interactive Course: {course_interactive.title}")

    await db.commit()
    return courses


async def create_enrollments_with_progress(db, courses):
    """Create enrollments with various progress states."""
    print("\n👥 Creating enrollments with different progress states...")

    # Get test users
    user_just_enrolled = await get_or_create_user(
        db, "learner.just_enrolled@l30.org", "Just", "Enrolled"
    )
    user_in_progress = await get_or_create_user(
        db, "learner.in_progress@l30.org", "In", "Progress"
    )
    user_completed = await get_or_create_user(
        db, "learner.completed@l30.org", "Course", "Completer"
    )
    user_dropped = await get_or_create_user(
        db, "learner.dropped@l30.org", "Dropped", "Out"
    )

    # ========== JUST ENROLLED (0% progress) ==========
    enrollment_0 = Enrollment(
        user_id=user_just_enrolled.id,
        course_id=courses["self_paced_published"].id,
        enrolled_at=datetime.now(timezone.utc)
    )
    db.add(enrollment_0)
    print(f"  ✓ Just Enrolled (0%): {user_just_enrolled.email}")

    # ========== IN PROGRESS (50% completion) ==========
    enrollment_50 = Enrollment(
        user_id=user_in_progress.id,
        course_id=courses["self_paced_published"].id,
        enrolled_at=datetime.now(timezone.utc) - timedelta(days=7)
    )
    db.add(enrollment_50)
    await db.flush()

    # Mark some lessons as completed for 50% progress
    result = await db.execute(
        select(Lesson)
        .join(Module)
        .where(Module.course_id == courses["self_paced_published"].id)
    )
    lessons = result.scalars().all()

    # Complete first half of lessons
    for i, lesson in enumerate(lessons):
        if i < len(lessons) // 2:
            progress = LessonProgress(
                user_id=user_in_progress.id,
                lesson_id=lesson.id,
                status=ProgressStatus.COMPLETED,
                completed_at=datetime.now(timezone.utc) - timedelta(days=5-i),
                started_at=datetime.now(timezone.utc) - timedelta(days=6-i)
            )
            db.add(progress)
        else:
            progress = LessonProgress(
                user_id=user_in_progress.id,
                lesson_id=lesson.id,
                status=ProgressStatus.IN_PROGRESS,
                started_at=datetime.now(timezone.utc) - timedelta(days=2)
            )
            db.add(progress)

    print(f"  ✓ In Progress (50%): {user_in_progress.email}")

    # ========== COMPLETED (100% with certificate) ==========
    enrollment_100 = Enrollment(
        user_id=user_completed.id,
        course_id=courses["quiz_published"].id,
        enrolled_at=datetime.now(timezone.utc) - timedelta(days=14),
        completed_at=datetime.now(timezone.utc) - timedelta(days=1)
    )
    db.add(enrollment_100)
    await db.flush()

    # Mark all lessons as completed
    result = await db.execute(
        select(Lesson)
        .join(Module)
        .where(Module.course_id == courses["quiz_published"].id)
    )
    lessons_100 = result.scalars().all()

    for i, lesson in enumerate(lessons_100):
        progress = LessonProgress(
            user_id=user_completed.id,
            lesson_id=lesson.id,
            status=ProgressStatus.COMPLETED,
            completed_at=datetime.now(timezone.utc) - timedelta(days=2+i),
            started_at=datetime.now(timezone.utc) - timedelta(days=3+i)
        )
        db.add(progress)

    await db.flush()

    # Generate certificate for completed course
    cert_number = f"LSC-{uuid.uuid4().hex[:8].upper()}"
    certificate = Certificate(
        user_id=user_completed.id,
        course_id=courses["quiz_published"].id,
        certificate_number=cert_number
    )
    db.add(certificate)

    print(f"  ✓ Completed (100%): {user_completed.email}")
    print(f"    📜 Certificate Generated: {cert_number}")

    # ========== DROPPED/ABANDONED ==========
    enrollment_dropped = Enrollment(
        user_id=user_dropped.id,
        course_id=courses["video_published"].id,
        enrolled_at=datetime.now(timezone.utc) - timedelta(days=30)
    )
    db.add(enrollment_dropped)
    await db.flush()

    # Mark one lesson started but not completed
    result = await db.execute(
        select(Lesson)
        .join(Module)
        .where(Module.course_id == courses["video_published"].id)
        .limit(1)
    )
    first_lesson = result.scalar_one_or_none()

    if first_lesson:
        progress = LessonProgress(
            user_id=user_dropped.id,
            lesson_id=first_lesson.id,
            status=ProgressStatus.IN_PROGRESS,
            started_at=datetime.now(timezone.utc) - timedelta(days=28)
        )
        db.add(progress)

    print(f"  ✓ Dropped/Abandoned: {user_dropped.email}")

    await db.commit()


async def create_learning_paths(db, courses):
    """Create learning paths with multiple courses."""
    print("\n🛤️  Creating learning paths...")

    # ========== ACTIVE LEARNING PATH ==========
    path_active = LearningPath(
        title="Digital Literacy Progression",
        description="A structured path for learners to progress from basics to advanced skills.",
        status=PathStatus.PUBLISHED,
        is_public=True,
        estimated_hours=5,
        difficulty="beginner",
        enforce_prerequisites=True
    )
    db.add(path_active)
    await db.flush()

    # Add courses to path
    path_course1 = PathCourse(
        learning_path_id=path_active.id,
        course_id=courses["self_paced_published"].id,
        sort_order=1,
        is_required=True
    )
    db.add(path_course1)

    path_course2 = PathCourse(
        learning_path_id=path_active.id,
        course_id=courses["prerequisite_published"].id,
        sort_order=2,
        is_required=True
    )
    db.add(path_course2)

    print(f"  ✓ Active Learning Path: {path_active.title}")

    # ========== COMPLETED LEARNING PATH ==========
    path_completed = LearningPath(
        title="Archived: Legacy Training Path",
        description="This learning path has been completed by many learners.",
        status=PathStatus.ARCHIVED,
        is_public=False,
        estimated_hours=4,
        difficulty="intermediate"
    )
    db.add(path_completed)
    await db.flush()

    path_course3 = PathCourse(
        learning_path_id=path_completed.id,
        course_id=courses["quiz_published"].id,
        sort_order=1,
        is_required=True
    )
    db.add(path_course3)

    print(f"  ✓ Completed/Archived Learning Path: {path_completed.title}")

    # Create path enrollment for user who completed the path
    user_result = await db.execute(
        select(User).where(User.email == "learner.completed@l30.org")
    )
    user_completed = user_result.scalar_one_or_none()

    if user_completed:
        path_enrollment = PathEnrollment(
            user_id=user_completed.id,
            learning_path_id=path_completed.id,
            status=EnrollmentStatus.COMPLETED,
            progress_percentage=100,
            completed_course_ids=[courses["quiz_published"].id],
            enrolled_at=datetime.now(timezone.utc) - timedelta(days=60),
            started_at=datetime.now(timezone.utc) - timedelta(days=58),
            completed_at=datetime.now(timezone.utc) - timedelta(days=30)
        )
        db.add(path_enrollment)
        print(f"  ✓ User completed learning path: {user_completed.email}")

    # Create active path enrollment for user in progress
    user_result = await db.execute(
        select(User).where(User.email == "learner.in_progress@l30.org")
    )
    user_in_progress = user_result.scalar_one_or_none()

    if user_in_progress:
        path_enrollment_active = PathEnrollment(
            user_id=user_in_progress.id,
            learning_path_id=path_active.id,
            status=EnrollmentStatus.IN_PROGRESS,
            progress_percentage=50,
            completed_course_ids=[courses["self_paced_published"].id],
            enrolled_at=datetime.now(timezone.utc) - timedelta(days=14),
            started_at=datetime.now(timezone.utc) - timedelta(days=12),
            last_accessed_at=datetime.now(timezone.utc) - timedelta(hours=2)
        )
        db.add(path_enrollment_active)
        print(f"  ✓ User in active learning path: {user_in_progress.email}")

    await db.commit()


async def verify_seed_data(db):
    """Verify all seed data was created correctly."""
    print("\n" + "="*80)
    print("VERIFICATION: LMS Seed Data Summary")
    print("="*80)

    # Count courses
    courses_result = await db.execute(select(Course))
    total_courses = len(courses_result.scalars().all())

    published = await db.execute(select(Course).where(Course.is_published == True))
    published_count = len(published.scalars().all())

    draft = await db.execute(select(Course).where(Course.is_published == False))
    draft_count = len(draft.scalars().all())

    print(f"\n📚 COURSES ({total_courses} total):")
    print(f"  ✓ Published: {published_count}")
    print(f"  ✓ Draft/Archived: {draft_count}")

    # Count lessons by type
    lessons_result = await db.execute(select(Lesson))
    all_lessons = lessons_result.scalars().all()

    by_type = {}
    for lesson in all_lessons:
        by_type[lesson.lesson_type] = by_type.get(lesson.lesson_type, 0) + 1

    print(f"\n📖 LESSONS ({len(all_lessons)} total):")
    for lesson_type, count in by_type.items():
        print(f"  ✓ {lesson_type.upper()}: {count}")

    # Count enrollments by status
    enrollments_result = await db.execute(select(Enrollment))
    all_enrollments = enrollments_result.scalars().all()

    print(f"\n👥 ENROLLMENTS ({len(all_enrollments)} total):")

    # Check 0% progress
    zero_progress = 0
    for enrollment in all_enrollments:
        result = await db.execute(
            select(LessonProgress)
            .where(
                LessonProgress.user_id == enrollment.user_id,
                LessonProgress.status == ProgressStatus.COMPLETED
            )
        )
        if len(result.scalars().all()) == 0:
            zero_progress += 1
    print(f"  ✓ Just Enrolled (0%): {zero_progress}")

    # Check in progress (25-75%)
    in_progress = 0
    for enrollment in all_enrollments:
        result = await db.execute(
            select(LessonProgress)
            .where(
                LessonProgress.user_id == enrollment.user_id,
                LessonProgress.status == ProgressStatus.COMPLETED
            )
        )
        completed = len(result.scalars().all())
        if 0 < completed < 2:
            in_progress += 1
    print(f"  ✓ In Progress: {in_progress}")

    # Check completed
    completed_result = await db.execute(select(Enrollment).where(Enrollment.completed_at != None))
    completed_count = len(completed_result.scalars().all())
    print(f"  ✓ Completed (100%): {completed_count}")

    # Count certificates
    certs_result = await db.execute(select(Certificate))
    certs = certs_result.scalars().all()
    print(f"\n📜 CERTIFICATES ({len(certs)} generated):")
    for cert in certs:
        user_result = await db.execute(select(User).where(User.id == cert.user_id))
        user = user_result.scalar_one()
        course_result = await db.execute(select(Course).where(Course.id == cert.course_id))
        course = course_result.scalar_one()
        print(f"  ✓ {cert.certificate_number} ({user.email} - {course.title})")

    # Count learning paths
    paths_result = await db.execute(select(LearningPath))
    paths = paths_result.scalars().all()
    print(f"\n🛤️  LEARNING PATHS ({len(paths)} total):")
    for path in paths:
        print(f"  ✓ {path.title} (Status: {path.status})")

    # Count path enrollments
    path_enrollments_result = await db.execute(select(PathEnrollment))
    path_enrollments = path_enrollments_result.scalars().all()
    print(f"\n👥 PATH ENROLLMENTS ({len(path_enrollments)} total):")
    for path_enroll in path_enrollments:
        user_result = await db.execute(select(User).where(User.id == path_enroll.user_id))
        user = user_result.scalar_one()
        path_result = await db.execute(select(LearningPath).where(LearningPath.id == path_enroll.learning_path_id))
        path = path_result.scalar_one()
        print(f"  ✓ {user.email} → {path.title} ({path_enroll.status}, {path_enroll.progress_percentage}%)")

    print("\n" + "="*80)
    print("✅ LMS SEED DATA VERIFICATION COMPLETE")
    print("="*80 + "\n")


async def main():
    """Main entry point."""
    try:
        async with AsyncSessionLocal() as db:
            print("\n" + "="*80)
            print("COMPREHENSIVE LMS SEED DATA CREATION")
            print("="*80)

            courses = await create_comprehensive_courses(db)
            await create_enrollments_with_progress(db, courses)
            await create_learning_paths(db, courses)

            await verify_seed_data(db)

            print("✅ COMPREHENSIVE LMS SEED DATA CREATED SUCCESSFULLY!\n")
            return 0

    except Exception as e:
        print(f"\n❌ ERROR: {e}\n")
        import traceback
        traceback.print_exc()
        return 1


if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)
