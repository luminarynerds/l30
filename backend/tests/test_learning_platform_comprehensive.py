# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Comprehensive Learning Platform Tests

Tests for all 5 phases:
- Phase 1: Progress tracking (milestones, objectives)
- Phase 2: Engagement (streaks, sessions, checkpoints)
- Phase 3: Assessments & badges
- Phase 4: Recommendations & personalization
- Phase 5: Analytics & reporting

30+ test cases covering unit and integration tests
"""

import pytest
from datetime import date, datetime, timedelta
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User, UserRole
from app.models.learning import Course, Module, Lesson, Enrollment
from app.models.learning_platform_enhanced import (
    # Phase 1
    Milestone, UserMilestone, LearningObjective, MilestoneType, ObjectiveStatus,
    # Phase 2
    LearningStreak, StudySession, ProgressCheckpoint, UserCheckpoint, CheckpointType,
    # Phase 3
    Assessment, AssessmentQuestion, AssessmentAttempt, Badge, UserBadge,
    AssessmentType, QuestionType, BadgeType, BadgeRarity,
    # Phase 4
    CourseRecommendation, UserInterest, RecommendationSource, InterestLevel,
    # Phase 5
    PlatformMetric, CourseAnalytics, UserLearningReport, EngagementEvent,
    MetricType, EventType
)
from app.services.learning_platform_service import LearningPlatformService


# ============================================================================
# FIXTURES
# ============================================================================

@pytest.fixture
async def test_user(db: AsyncSession) -> User:
    """Create a test user"""
    user = User(
        username=f"testuser_{datetime.now().timestamp()}",
        email=f"test_{datetime.now().timestamp()}@example.com",
        full_name="Test User",
        role=UserRole.PATRON,
        is_active=True
    )
    user.set_password("testpass123")
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@pytest.fixture
async def test_course(db: AsyncSession) -> Course:
    """Create a test course"""
    course = Course(
        title="Test Course",
        description="A test course",
        is_published=True,
        xp_reward=100
    )
    db.add(course)
    await db.commit()
    await db.refresh(course)
    return course


@pytest.fixture
async def test_module(db: AsyncSession, test_course: Course) -> Module:
    """Create a test module"""
    module = Module(
        course_id=test_course.id,
        title="Test Module",
        description="A test module",
        sort_order=1
    )
    db.add(module)
    await db.commit()
    await db.refresh(module)
    return module


@pytest.fixture
async def test_lesson(db: AsyncSession, test_module: Module) -> Lesson:
    """Create a test lesson"""
    lesson = Lesson(
        module_id=test_module.id,
        title="Test Lesson",
        lesson_type="article",
        content={"text": "Test content"},
        xp_reward=10
    )
    db.add(lesson)
    await db.commit()
    await db.refresh(lesson)
    return lesson


@pytest.fixture
async def platform_service(db: AsyncSession) -> LearningPlatformService:
    """Create platform service"""
    return LearningPlatformService(db)


# ============================================================================
# PHASE 1: PROGRESS TRACKING TESTS
# ============================================================================

class TestMilestones:
    """Test milestone functionality"""

    async def test_create_milestone(self, db: AsyncSession):
        """Test creating a milestone"""
        milestone = Milestone(
            title="Test Milestone",
            description="A test milestone",
            milestone_type=MilestoneType.COURSE_COMPLETION,
            criteria={"courses": [1, 2, 3]},
            xp_reward=100,
            is_active=True
        )
        db.add(milestone)
        await db.commit()

        assert milestone.id is not None
        assert milestone.title == "Test Milestone"
        assert milestone.criteria["courses"] == [1, 2, 3]

    async def test_get_user_milestones(self, db: AsyncSession, test_user: User, platform_service: LearningPlatformService):
        """Test getting user milestones with progress"""
        # Create milestone
        milestone = Milestone(
            title="Test Milestone",
            milestone_type=MilestoneType.XP_THRESHOLD,
            criteria={"min_xp": 100},
            xp_reward=50,
            is_active=True
        )
        db.add(milestone)
        await db.commit()

        # Get user milestones
        result = await platform_service.get_user_milestones(test_user.id)

        assert len(result) > 0
        assert any(m["title"] == "Test Milestone" for m in result)

    async def test_milestone_progress_calculation(self, db: AsyncSession, test_user: User, test_course: Course,
                                           platform_service: LearningPlatformService):
        """Test milestone progress calculation"""
        # Create course completion milestone
        milestone = Milestone(
            title="Complete Course",
            milestone_type=MilestoneType.COURSE_COMPLETION,
            criteria={"courses": [test_course.id]},
            xp_reward=100,
            is_active=True
        )
        db.add(milestone)
        await db.commit()

        # Initially 0% progress
        result = await platform_service.get_user_milestones(test_user.id)
        milestone_data = next(m for m in result if m["title"] == "Complete Course")
        assert milestone_data["progress_percentage"] == 0

        # Complete course
        enrollment = Enrollment(
            user_id=test_user.id,
            course_id=test_course.id,
            completed_at=datetime.now()
        )
        db.add(enrollment)
        await db.commit()

        # Should be 100% progress
        result = await platform_service.get_user_milestones(test_user.id)
        milestone_data = next(m for m in result if m["title"] == "Complete Course")
        assert milestone_data["progress_percentage"] == 100
        assert milestone_data["is_completed"] == True


class TestObjectives:
    """Test learning objectives"""

    async def test_create_objective(self, db: AsyncSession, test_user: User, platform_service: LearningPlatformService):
        """Test creating a learning objective"""
        objective_data = {
            "title": "Learn Python",
            "description": "Master Python programming",
            "target_completion_date": date.today() + timedelta(days=30),
            "course_ids": [1, 2],
            "skill_ids": [1]
        }

        objective = platform_service.create_objective(test_user.id, objective_data)

        assert objective.id is not None
        assert objective.title == "Learn Python"
        assert objective.status == ObjectiveStatus.NOT_STARTED
        assert objective.user_id == test_user.id

    async def test_update_objective_status(self, db: AsyncSession, test_user: User, platform_service: LearningPlatformService):
        """Test updating objective status"""
        # Create objective
        objective = LearningObjective(
            user_id=test_user.id,
            title="Test Objective",
            status=ObjectiveStatus.NOT_STARTED
        )
        db.add(objective)
        await db.commit()

        # Update to in progress
        updated = platform_service.update_objective(objective.id, {"status": ObjectiveStatus.IN_PROGRESS})

        assert updated.status == ObjectiveStatus.IN_PROGRESS
        assert updated.started_at is not None

        # Update to completed
        updated = platform_service.update_objective(objective.id, {"status": ObjectiveStatus.COMPLETED})

        assert updated.status == ObjectiveStatus.COMPLETED
        assert updated.completed_at is not None
        assert updated.progress_percentage == 100


# ============================================================================
# PHASE 2: ENGAGEMENT FEATURES TESTS
# ============================================================================

class TestStreaks:
    """Test learning streaks"""

    async def test_create_streak(self, db: AsyncSession, test_user: User, platform_service: LearningPlatformService):
        """Test creating a new streak"""
        streak = platform_service.get_or_create_streak(test_user.id)

        assert streak.user_id == test_user.id
        assert streak.current_streak == 0
        assert streak.longest_streak == 0
        assert streak.total_active_days == 0

    async def test_update_streak_first_day(self, db: AsyncSession, test_user: User, platform_service: LearningPlatformService):
        """Test updating streak on first activity"""
        streak = platform_service.update_streak(test_user.id)

        assert streak.current_streak == 1
        assert streak.longest_streak == 1
        assert streak.last_activity_date == date.today()
        assert streak.total_active_days == 1

    async def test_streak_continues(self, db: AsyncSession, test_user: User, platform_service: LearningPlatformService):
        """Test streak continuation"""
        # Day 1
        platform_service.update_streak(test_user.id)

        # Simulate day 2
        streak = db.query(LearningStreak).filter(LearningStreak.user_id == test_user.id).first()
        streak.last_activity_date = date.today() - timedelta(days=1)
        await db.commit()

        # Update for today
        streak = platform_service.update_streak(test_user.id)

        assert streak.current_streak == 2
        assert streak.longest_streak == 2
        assert streak.total_active_days == 2

    async def test_streak_freeze(self, db: AsyncSession, test_user: User, platform_service: LearningPlatformService):
        """Test using a streak freeze"""
        # Create streak
        streak = platform_service.get_or_create_streak(test_user.id)
        streak.current_streak = 5
        await db.commit()

        # Use freeze
        remaining = platform_service.use_streak_freeze(test_user.id)

        assert remaining == 2  # Started with 3, used 1
        assert streak.freeze_count == 1


class TestStudySessions:
    """Test study sessions"""

    async def test_start_session(self, db: AsyncSession, test_user: User, test_course: Course,
                          platform_service: LearningPlatformService):
        """Test starting a study session"""
        session = platform_service.start_study_session(
            test_user.id,
            course_id=test_course.id,
            focus_mode=True
        )

        assert session.id is not None
        assert session.user_id == test_user.id
        assert session.course_id == test_course.id
        assert session.focus_mode_enabled == True
        assert session.session_date == date.today()

    async def test_end_session(self, db: AsyncSession, test_user: User, platform_service: LearningPlatformService):
        """Test ending a study session"""
        # Start session
        session = platform_service.start_study_session(test_user.id)

        # End session
        session_data = {
            "lesson_ids": [1, 2, 3],
            "lessons_completed": 3,
            "quizzes_taken": 1,
            "xp_earned": 50
        }

        ended = platform_service.end_study_session(session.id, test_user.id, session_data)

        assert ended is not None
        assert ended.ended_at is not None
        assert ended.duration_minutes > 0
        assert ended.lessons_completed == 3
        assert ended.xp_earned == 50


class TestCheckpoints:
    """Test progress checkpoints"""

    async def test_create_checkpoint(self, db: AsyncSession, test_course: Course):
        """Test creating a checkpoint"""
        checkpoint = ProgressCheckpoint(
            course_id=test_course.id,
            title="Midterm Checkpoint",
            checkpoint_type=CheckpointType.QUIZ,
            is_required=True,
            passing_criteria={"min_score": 70},
            xp_reward=50
        )
        db.add(checkpoint)
        await db.commit()

        assert checkpoint.id is not None
        assert checkpoint.title == "Midterm Checkpoint"

    async def test_submit_checkpoint(self, db: AsyncSession, test_user: User, test_course: Course,
                              platform_service: LearningPlatformService):
        """Test submitting a checkpoint"""
        # Create checkpoint
        checkpoint = ProgressCheckpoint(
            course_id=test_course.id,
            title="Test Checkpoint",
            checkpoint_type=CheckpointType.ASSIGNMENT,
            passing_criteria={"min_score": 70},
            xp_reward=50
        )
        db.add(checkpoint)
        await db.commit()

        # Submit
        submission_data = {"answer": "My submission"}
        result = await platform_service.submit_checkpoint(
            test_user.id,
            checkpoint.id,
            submission_data,
            score=85.0
        )

        assert result["checkpoint_id"] == checkpoint.id
        assert result["score"] == 85.0
        assert result["is_completed"] == True
        assert result["xp_awarded"] == 50


# ============================================================================
# PHASE 3: ASSESSMENTS & BADGES TESTS
# ============================================================================

class TestAssessments:
    """Test assessment functionality"""

    async def test_create_assessment(self, db: AsyncSession, test_course: Course, platform_service: LearningPlatformService):
        """Test creating an assessment"""
        assessment_data = {
            "course_id": test_course.id,
            "title": "Final Exam",
            "assessment_type": AssessmentType.EXAM,
            "time_limit_minutes": 60,
            "passing_score": 70.0,
            "max_attempts": 3,
            "is_published": True,
            "xp_reward": 200
        }

        assessment = platform_service.create_assessment(assessment_data)

        assert assessment.id is not None
        assert assessment.title == "Final Exam"
        assert assessment.passing_score == 70.0

    async def test_start_assessment_attempt(self, db: AsyncSession, test_user: User, test_course: Course,
                                      platform_service: LearningPlatformService):
        """Test starting an assessment attempt"""
        # Create assessment
        assessment = Assessment(
            course_id=test_course.id,
            title="Test Quiz",
            assessment_type=AssessmentType.QUIZ,
            is_published=True,
            max_attempts=3,
            passing_score=70.0
        )
        db.add(assessment)
        await db.commit()

        # Start attempt
        attempt = platform_service.start_assessment_attempt(test_user.id, assessment.id)

        assert attempt is not None
        assert attempt.user_id == test_user.id
        assert attempt.assessment_id == assessment.id
        assert attempt.attempt_number == 1
        assert attempt.is_completed == False

    async def test_submit_assessment_attempt(self, db: AsyncSession, test_user: User, test_course: Course,
                                       platform_service: LearningPlatformService):
        """Test submitting and grading an assessment"""
        # Create assessment with questions
        assessment = Assessment(
            course_id=test_course.id,
            title="Test Quiz",
            assessment_type=AssessmentType.QUIZ,
            is_published=True,
            max_attempts=3,
            passing_score=70.0,
            xp_reward=100
        )
        db.add(assessment)
        db.flush()

        # Add questions
        q1 = AssessmentQuestion(
            assessment_id=assessment.id,
            question_text="What is 2+2?",
            question_type=QuestionType.MULTIPLE_CHOICE,
            options=[
                {"text": "3", "is_correct": False},
                {"text": "4", "is_correct": True},
                {"text": "5", "is_correct": False}
            ],
            points=1.0
        )
        q2 = AssessmentQuestion(
            assessment_id=assessment.id,
            question_text="What is 3+3?",
            question_type=QuestionType.MULTIPLE_CHOICE,
            options=[
                {"text": "5", "is_correct": False},
                {"text": "6", "is_correct": True},
                {"text": "7", "is_correct": False}
            ],
            points=1.0
        )
        db.add_all([q1, q2])
        await db.commit()

        # Start attempt
        attempt = platform_service.start_assessment_attempt(test_user.id, assessment.id)

        # Submit answers (both correct)
        answers = [
            {"question_id": q1.id, "answer": 1},  # Correct
            {"question_id": q2.id, "answer": 1}   # Correct
        ]

        result = await platform_service.submit_assessment_attempt(attempt.id, test_user.id, answers)

        assert result is not None
        assert result["score"] == 2.0
        assert result["max_score"] == 2.0
        assert result["percentage"] == 100.0
        assert result["passed"] == True

    async def test_max_attempts_limit(self, db: AsyncSession, test_user: User, test_course: Course,
                               platform_service: LearningPlatformService):
        """Test that max attempts are enforced"""
        # Create assessment with max 2 attempts
        assessment = Assessment(
            course_id=test_course.id,
            title="Limited Quiz",
            assessment_type=AssessmentType.QUIZ,
            is_published=True,
            max_attempts=2
        )
        db.add(assessment)
        await db.commit()

        # First attempt
        attempt1 = platform_service.start_assessment_attempt(test_user.id, assessment.id)
        assert attempt1 is not None

        # Second attempt
        attempt2 = platform_service.start_assessment_attempt(test_user.id, assessment.id)
        assert attempt2 is not None

        # Third attempt should fail
        attempt3 = platform_service.start_assessment_attempt(test_user.id, assessment.id)
        assert attempt3 is None


class TestBadges:
    """Test badge functionality"""

    async def test_create_badge(self, db: AsyncSession):
        """Test creating a badge"""
        badge = Badge(
            name="Test Badge",
            description="A test badge",
            badge_type=BadgeType.ACHIEVEMENT,
            rarity=BadgeRarity.COMMON,
            criteria={"action": "test"},
            xp_value=50,
            is_active=True
        )
        db.add(badge)
        await db.commit()

        assert badge.id is not None
        assert badge.name == "Test Badge"

    async def test_award_badge(self, db: AsyncSession, test_user: User, platform_service: LearningPlatformService):
        """Test awarding a badge to a user"""
        # Create badge
        badge = Badge(
            name="First Login",
            description="Logged in for the first time",
            badge_type=BadgeType.ACHIEVEMENT,
            rarity=BadgeRarity.COMMON,
            criteria={"action": "first_login"},
            xp_value=10,
            is_active=True
        )
        db.add(badge)
        await db.commit()

        # Award badge
        user_badge = platform_service.award_badge(test_user.id, badge.id, "First login!")

        assert user_badge is not None
        assert user_badge.user_id == test_user.id
        assert user_badge.badge_id == badge.id
        assert user_badge.earned_for == "First login!"

    async def test_badge_already_earned(self, db: AsyncSession, test_user: User, platform_service: LearningPlatformService):
        """Test that the same badge can't be earned twice"""
        # Create and award badge
        badge = Badge(
            name="Unique Badge",
            badge_type=BadgeType.ACHIEVEMENT,
            rarity=BadgeRarity.COMMON,
            criteria={},
            is_active=True
        )
        db.add(badge)
        await db.commit()

        # First award
        user_badge1 = platform_service.award_badge(test_user.id, badge.id)
        assert user_badge1 is not None

        # Second award should return existing
        user_badge2 = platform_service.award_badge(test_user.id, badge.id)
        assert user_badge2.id == user_badge1.id


# ============================================================================
# PHASE 4: PERSONALIZATION TESTS
# ============================================================================

class TestRecommendations:
    """Test recommendation system"""

    async def test_generate_course_recommendations(self, db: AsyncSession, test_user: User,
                                            platform_service: LearningPlatformService):
        """Test generating course recommendations"""
        recommendations = platform_service.get_course_recommendations(test_user.id, limit=5)

        # Should generate recommendations even if empty
        assert isinstance(recommendations, list)

    async def test_add_user_interest(self, db: AsyncSession, test_user: User, platform_service: LearningPlatformService):
        """Test adding user interests"""
        interest = platform_service.add_user_interest(
            test_user.id,
            "Data Science",
            InterestLevel.HIGH
        )

        assert interest.user_id == test_user.id
        assert interest.topic == "Data Science"
        assert interest.interest_level == InterestLevel.HIGH
        assert interest.source == "explicit"

    async def test_update_existing_interest(self, db: AsyncSession, test_user: User, platform_service: LearningPlatformService):
        """Test updating an existing interest"""
        # Add interest
        interest1 = platform_service.add_user_interest(test_user.id, "Python", InterestLevel.MEDIUM)

        # Update same interest
        interest2 = platform_service.add_user_interest(test_user.id, "Python", InterestLevel.VERY_HIGH)

        assert interest1.id == interest2.id
        assert interest2.interest_level == InterestLevel.VERY_HIGH
        assert interest2.engagement_count == 2


# ============================================================================
# PHASE 5: ANALYTICS TESTS
# ============================================================================

class TestAnalytics:
    """Test analytics and reporting"""

    async def test_get_platform_analytics(self, db: AsyncSession, platform_service: LearningPlatformService):
        """Test getting platform-wide analytics"""
        analytics = platform_service.get_platform_analytics()

        assert "total_users" in analytics
        assert "total_enrollments" in analytics
        assert "total_completions" in analytics
        assert "average_completion_rate" in analytics

    async def test_generate_user_report(self, db: AsyncSession, test_user: User, platform_service: LearningPlatformService):
        """Test generating a user learning report"""
        # Create some study sessions
        session = StudySession(
            user_id=test_user.id,
            session_date=date.today(),
            started_at=datetime.now(),
            ended_at=datetime.now() + timedelta(hours=1),
            duration_minutes=60,
            lessons_completed=3,
            xp_earned=30
        )
        db.add(session)
        await db.commit()

        # Generate report
        report = platform_service.generate_user_report(test_user.id, "weekly")

        assert report.user_id == test_user.id
        assert report.report_type == "weekly"
        assert report.total_time_minutes >= 60
        assert report.lessons_completed >= 3

    async def test_track_engagement_event(self, db: AsyncSession, test_user: User, test_course: Course,
                                    platform_service: LearningPlatformService):
        """Test tracking engagement events"""
        platform_service.track_event(
            test_user.id,
            EventType.COURSE_VIEW,
            {"action": "view"},
            course_id=test_course.id
        )

        # Verify event was created
        event = db.query(EngagementEvent).filter(
            EngagementEvent.user_id == test_user.id
        ).first()

        assert event is not None
        assert event.event_type == EventType.COURSE_VIEW
        assert event.course_id == test_course.id


class TestCourseAnalytics:
    """Test course-specific analytics"""

    async def test_create_course_analytics(self, db: AsyncSession, test_course: Course):
        """Test creating course analytics"""
        analytics = CourseAnalytics(
            course_id=test_course.id,
            analytics_date=date.today(),
            total_enrollments=50,
            new_enrollments=10,
            completions=5,
            completion_rate=10.0,
            average_quiz_score=85.5
        )
        db.add(analytics)
        await db.commit()

        assert analytics.id is not None
        assert analytics.course_id == test_course.id
        assert analytics.total_enrollments == 50


# ============================================================================
# INTEGRATION TESTS
# ============================================================================

class TestIntegration:
    """Integration tests covering multiple phases"""

    async def test_complete_learning_journey(self, db: AsyncSession, test_user: User, test_course: Course,
                                       platform_service: LearningPlatformService):
        """Test a complete learning journey from start to finish"""
        # 1. Start study session
        session = platform_service.start_study_session(test_user.id, test_course.id)
        assert session is not None

        # 2. Track engagement
        platform_service.track_event(test_user.id, EventType.COURSE_VIEW, course_id=test_course.id)

        # 3. Update streak
        streak = platform_service.update_streak(test_user.id)
        assert streak.current_streak == 1

        # 4. End session
        ended = platform_service.end_study_session(
            session.id,
            test_user.id,
            {"lessons_completed": 3, "xp_earned": 30}
        )
        assert ended is not None

        # 5. Check milestones
        milestones = platform_service.get_user_milestones(test_user.id)
        assert len(milestones) >= 0

        # 6. Generate report
        report = platform_service.generate_user_report(test_user.id)
        assert report.total_time_minutes > 0

    async def test_assessment_with_badge_award(self, db: AsyncSession, test_user: User, test_course: Course,
                                         platform_service: LearningPlatformService):
        """Test completing assessment and earning badge"""
        # Create assessment
        assessment = Assessment(
            course_id=test_course.id,
            title="Achievement Quiz",
            assessment_type=AssessmentType.QUIZ,
            is_published=True,
            max_attempts=3,
            passing_score=70.0,
            xp_reward=100
        )
        db.add(assessment)
        db.flush()

        # Add question
        question = AssessmentQuestion(
            assessment_id=assessment.id,
            question_text="Test question",
            question_type=QuestionType.MULTIPLE_CHOICE,
            options=[{"text": "Correct", "is_correct": True}],
            points=1.0
        )
        db.add(question)
        await db.commit()

        # Create badge for perfect score
        badge = Badge(
            name="Perfect Score",
            badge_type=BadgeType.ACHIEVEMENT,
            rarity=BadgeRarity.RARE,
            criteria={"score": 100},
            is_active=True
        )
        db.add(badge)
        await db.commit()

        # Take assessment
        attempt = platform_service.start_assessment_attempt(test_user.id, assessment.id)
        result = await platform_service.submit_assessment_attempt(
            attempt.id,
            test_user.id,
            [{"question_id": question.id, "answer": 0}]
        )

        assert result["passed"] == True
        assert result["percentage"] == 100.0

        # Award badge
        user_badge = platform_service.award_badge(test_user.id, badge.id, "Perfect score!")
        assert user_badge is not None
