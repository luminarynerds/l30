# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Learning Platform Service

Business logic for all learning platform operations including:
- Progress tracking and milestones
- Streak calculation and management
- Study session management
- Assessment grading
- Badge awarding
- Recommendation generation
- Analytics and reporting
"""

from datetime import date, datetime, timedelta
from typing import List, Optional, Dict, Any

from sqlalchemy import and_, func, desc, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User
from app.models.learning import Course, Enrollment
from app.models.gamification import UserStats
from app.models.learning_platform_enhanced import (
    # Phase 1
    Milestone, UserMilestone, LearningObjective, LearningMilestoneType, ObjectiveStatus,
    # Phase 2
    LearningStreak, StudySession, ProgressCheckpoint, UserCheckpoint,
    # Phase 3
    Assessment, AssessmentQuestion, AssessmentAttempt, Badge, UserBadge,
    AssessmentType, BadgeType,
    # Phase 4
    CourseRecommendation, LearningPathRecommendation, UserInterest,
    RecommendationSource, InterestLevel,
    # Phase 5
    PlatformMetric, CourseAnalytics, UserLearningReport, EngagementEvent,
    EventType, MetricType
)


class LearningPlatformService:
    """Service for learning platform operations"""

    def __init__(self, db: AsyncSession):
        self.db = db

    # ========================================================================
    # PHASE 1: PROGRESS TRACKING
    # ========================================================================

    async def get_user_milestones(self, user_id: int, include_hidden: bool = False) -> List[Dict]:
        """Get all milestones with user progress.

        Uses batch loading to avoid N+1 queries: loads all milestones and all
        user milestones in two queries, then joins in Python.
        """
        # Query 1: Load all active milestones
        milestone_query = select(Milestone).where(Milestone.is_active == True)
        if not include_hidden:
            milestone_query = milestone_query.where(Milestone.is_hidden == False)
        milestone_query = milestone_query.order_by(Milestone.sort_order)

        milestone_result = await self.db.execute(milestone_query)
        milestones = milestone_result.scalars().all()

        if not milestones:
            return []

        milestone_ids = [m.id for m in milestones]

        # Query 2: Batch-load ALL user milestones for this user in one query (fixes N+1)
        um_result = await self.db.execute(
            select(UserMilestone).where(
                and_(
                    UserMilestone.user_id == user_id,
                    UserMilestone.milestone_id.in_(milestone_ids)
                )
            )
        )
        user_milestones_by_id = {
            um.milestone_id: um for um in um_result.scalars().all()
        }

        result = []
        new_milestones = []
        for milestone in milestones:
            user_milestone = user_milestones_by_id.get(milestone.id)

            if not user_milestone:
                user_milestone = UserMilestone(
                    user_id=user_id,
                    milestone_id=milestone.id,
                    progress_percentage=0,
                    is_completed=False
                )
                self.db.add(user_milestone)
                new_milestones.append(user_milestone)

            # Calculate progress
            progress = await self._calculate_milestone_progress(user_id, milestone)
            user_milestone.progress_percentage = progress

            # Check completion
            if progress >= 100 and not user_milestone.is_completed:
                user_milestone.is_completed = True
                user_milestone.achieved_at = datetime.now()
                if milestone.xp_reward > 0:
                    await self._award_xp(user_id, milestone.xp_reward)
                if milestone.badge_id:
                    await self.award_badge(user_id, milestone.badge_id, f"Achieved milestone: {milestone.title}")

            result.append({
                "id": milestone.id,
                "title": milestone.title,
                "description": milestone.description,
                "milestone_type": milestone.milestone_type,
                "xp_reward": milestone.xp_reward,
                "progress_percentage": user_milestone.progress_percentage,
                "is_completed": user_milestone.is_completed,
                "icon_url": milestone.icon_url
            })

        await self.db.commit()
        return result

    async def _calculate_milestone_progress(self, user_id: int, milestone: Milestone) -> int:
        """Calculate progress percentage for a milestone"""
        criteria = milestone.criteria

        if milestone.milestone_type == LearningMilestoneType.COURSE_COMPLETION:
            required_courses = criteria.get("courses", [])
            if not required_courses:
                return 0

            result = await self.db.execute(
                select(func.count()).select_from(Enrollment).where(
                    and_(
                        Enrollment.user_id == user_id,
                        Enrollment.course_id.in_(required_courses),
                        Enrollment.completed_at.isnot(None)
                    )
                )
            )
            completed = result.scalar()
            return int((completed / len(required_courses)) * 100)

        elif milestone.milestone_type == LearningMilestoneType.XP_THRESHOLD:
            required_xp = criteria.get("min_xp", 0)
            current_xp = await self._get_user_xp(user_id)
            return min(int((current_xp / required_xp) * 100), 100) if required_xp > 0 else 0

        elif milestone.milestone_type == LearningMilestoneType.STREAK_ACHIEVEMENT:
            required_streak = criteria.get("min_streak", 0)
            streak = await self.get_or_create_streak(user_id)
            return min(int((streak.current_streak / required_streak) * 100), 100) if required_streak > 0 else 0

        elif milestone.milestone_type == LearningMilestoneType.ASSESSMENT_PASSED:
            required_assessments = criteria.get("assessments", [])
            if not required_assessments:
                return 0

            result = await self.db.execute(
                select(func.count(func.distinct(AssessmentAttempt.assessment_id))).where(
                    and_(
                        AssessmentAttempt.user_id == user_id,
                        AssessmentAttempt.assessment_id.in_(required_assessments),
                        AssessmentAttempt.passed == True
                    )
                )
            )
            passed = result.scalar()
            return int((passed / len(required_assessments)) * 100)

        return 0

    async def create_objective(self, user_id: int, objective_data: Dict) -> LearningObjective:
        """Create a new learning objective"""
        objective = LearningObjective(
            user_id=user_id,
            title=objective_data["title"],
            description=objective_data.get("description"),
            target_completion_date=objective_data.get("target_completion_date"),
            course_ids=objective_data.get("course_ids", []),
            skill_ids=objective_data.get("skill_ids", []),
            status=ObjectiveStatus.NOT_STARTED
        )

        self.db.add(objective)
        await self.db.commit()
        await self.db.refresh(objective)

        return objective

    async def update_objective(self, objective_id: int, updates: Dict) -> LearningObjective:
        """Update a learning objective"""
        result = await self.db.execute(
            select(LearningObjective).where(LearningObjective.id == objective_id)
        )
        objective = result.scalar_one_or_none()

        if not objective:
            return None

        for key, value in updates.items():
            if value is not None:
                setattr(objective, key, value)

        # Auto-update timestamps
        if updates.get("status") == ObjectiveStatus.IN_PROGRESS and not objective.started_at:
            objective.started_at = datetime.now()

        if updates.get("status") == ObjectiveStatus.COMPLETED and not objective.completed_at:
            objective.completed_at = datetime.now()
            objective.progress_percentage = 100

        await self.db.commit()
        await self.db.refresh(objective)

        return objective

    # ========================================================================
    # PHASE 2: ENGAGEMENT FEATURES
    # ========================================================================

    async def get_or_create_streak(self, user_id: int) -> LearningStreak:
        """Get or create user's learning streak"""
        result = await self.db.execute(
            select(LearningStreak).where(LearningStreak.user_id == user_id)
        )
        streak = result.scalar_one_or_none()

        if not streak:
            streak = LearningStreak(
                user_id=user_id,
                current_streak=0,
                longest_streak=0,
                last_activity_date=None,
                total_active_days=0
            )
            self.db.add(streak)
            await self.db.commit()
            await self.db.refresh(streak)

        return streak

    async def update_streak(self, user_id: int) -> LearningStreak:
        """Update user's streak based on today's activity"""
        streak = await self.get_or_create_streak(user_id)
        today = date.today()

        # If already active today, no update needed
        if streak.last_activity_date == today:
            return streak

        # Check if streak continues
        if streak.last_activity_date:
            days_diff = (today - streak.last_activity_date).days

            if days_diff == 1:
                streak.current_streak += 1
                streak.total_active_days += 1
            elif days_diff > 1:
                if self._can_use_auto_freeze(streak):
                    streak.freeze_count += 1
                    streak.last_freeze_used = today
                    streak.current_streak += 1
                else:
                    if streak.current_streak > 0:
                        history = streak.streak_history or []
                        history.append({
                            "end_date": str(streak.last_activity_date),
                            "length": streak.current_streak
                        })
                        streak.streak_history = history

                    streak.current_streak = 1
                    streak.total_active_days += 1
        else:
            streak.current_streak = 1
            streak.total_active_days = 1

        if streak.current_streak > streak.longest_streak:
            streak.longest_streak = streak.current_streak

        streak.last_activity_date = today
        await self.db.commit()

        await self._check_streak_badges(user_id, streak.current_streak)

        return streak

    async def use_streak_freeze(self, user_id: int) -> Optional[int]:
        """Manually use a streak freeze"""
        streak = await self.get_or_create_streak(user_id)

        if streak.freeze_count >= streak.max_freezes:
            return None

        if streak.last_freeze_used and (date.today() - streak.last_freeze_used).days < 7:
            return None

        streak.freeze_count += 1
        streak.last_freeze_used = date.today()
        await self.db.commit()

        return streak.max_freezes - streak.freeze_count

    def _can_use_auto_freeze(self, streak: LearningStreak) -> bool:
        """Check if auto-freeze can be used"""
        if streak.freeze_count >= streak.max_freezes:
            return False

        if streak.last_freeze_used:
            days_since_freeze = (date.today() - streak.last_freeze_used).days
            if days_since_freeze < 7:
                return False

        return True

    async def start_study_session(self, user_id: int, course_id: Optional[int] = None,
                           focus_mode: bool = False) -> StudySession:
        """Start a new study session"""
        session = StudySession(
            user_id=user_id,
            session_date=date.today(),
            started_at=datetime.now(),
            course_id=course_id,
            focus_mode_enabled=focus_mode,
            activities=[]
        )

        self.db.add(session)
        await self.db.commit()
        await self.db.refresh(session)

        return session

    async def end_study_session(self, session_id: int, user_id: int, session_data: Dict) -> Optional[StudySession]:
        """End a study session"""
        result = await self.db.execute(
            select(StudySession).where(
                and_(
                    StudySession.id == session_id,
                    StudySession.user_id == user_id
                )
            )
        )
        session = result.scalar_one_or_none()

        if not session:
            return None

        session.ended_at = datetime.now()
        session.duration_minutes = int((session.ended_at - session.started_at).total_seconds() / 60)
        session.lesson_ids = session_data.get("lesson_ids", [])
        session.lessons_completed = session_data.get("lessons_completed", 0)
        session.quizzes_taken = session_data.get("quizzes_taken", 0)
        session.xp_earned = session_data.get("xp_earned", 0)

        await self.db.commit()

        await self.update_streak(user_id)

        await self.track_event(user_id, EventType.LESSON_COMPLETE, {
            "session_id": session_id,
            "duration": session.duration_minutes,
            "lessons": session.lessons_completed
        })

        return session

    async def submit_checkpoint(self, user_id: int, checkpoint_id: int,
                         submission_data: Dict, score: Optional[float] = None) -> Dict:
        """Submit a checkpoint"""
        result = await self.db.execute(
            select(ProgressCheckpoint).where(ProgressCheckpoint.id == checkpoint_id)
        )
        checkpoint = result.scalar_one_or_none()

        if not checkpoint:
            return {"error": "Checkpoint not found"}

        result = await self.db.execute(
            select(UserCheckpoint).where(
                and_(
                    UserCheckpoint.user_id == user_id,
                    UserCheckpoint.checkpoint_id == checkpoint_id
                )
            )
        )
        user_checkpoint = result.scalar_one_or_none()

        if not user_checkpoint:
            user_checkpoint = UserCheckpoint(
                user_id=user_id,
                checkpoint_id=checkpoint_id
            )
            self.db.add(user_checkpoint)

        user_checkpoint.submission_data = submission_data
        user_checkpoint.attempt_count += 1

        if score is not None:
            user_checkpoint.score = score

            if user_checkpoint.best_score is None or score > user_checkpoint.best_score:
                user_checkpoint.best_score = score

            passing_criteria = checkpoint.passing_criteria or {}
            min_score = passing_criteria.get("min_score", 70)

            if score >= min_score:
                user_checkpoint.is_completed = True
                user_checkpoint.completed_at = datetime.now()

                if checkpoint.xp_reward > 0:
                    await self._award_xp(user_id, checkpoint.xp_reward)

        await self.db.commit()

        return {
            "checkpoint_id": checkpoint_id,
            "score": user_checkpoint.score,
            "is_completed": user_checkpoint.is_completed,
            "xp_awarded": checkpoint.xp_reward if user_checkpoint.is_completed else 0
        }

    # ========================================================================
    # PHASE 3: ASSESSMENTS & RECOGNITION
    # ========================================================================

    async def create_assessment(self, assessment_data: Dict) -> Assessment:
        """Create a new assessment"""
        assessment = Assessment(**assessment_data)
        self.db.add(assessment)
        await self.db.commit()
        await self.db.refresh(assessment)
        return assessment

    async def start_assessment_attempt(self, user_id: int, assessment_id: int) -> Optional[AssessmentAttempt]:
        """Start a new assessment attempt"""
        result = await self.db.execute(
            select(Assessment).where(Assessment.id == assessment_id)
        )
        assessment = result.scalar_one_or_none()

        if not assessment or not assessment.is_published:
            return None

        count_result = await self.db.execute(
            select(func.count()).select_from(AssessmentAttempt).where(
                and_(
                    AssessmentAttempt.user_id == user_id,
                    AssessmentAttempt.assessment_id == assessment_id
                )
            )
        )
        attempt_count = count_result.scalar()

        if attempt_count >= assessment.max_attempts:
            return None

        now = datetime.now()
        if assessment.available_from and now < assessment.available_from:
            return None
        if assessment.available_until and now > assessment.available_until:
            return None

        attempt = AssessmentAttempt(
            user_id=user_id,
            assessment_id=assessment_id,
            attempt_number=attempt_count + 1,
            started_at=now,
            is_completed=False
        )

        self.db.add(attempt)
        await self.db.commit()
        await self.db.refresh(attempt)

        return attempt

    async def submit_assessment_attempt(self, attempt_id: int, user_id: int,
                                  answers: List[Dict]) -> Optional[Dict]:
        """Submit and grade an assessment attempt"""
        result = await self.db.execute(
            select(AssessmentAttempt).where(
                and_(
                    AssessmentAttempt.id == attempt_id,
                    AssessmentAttempt.user_id == user_id,
                    AssessmentAttempt.is_completed == False
                )
            )
        )
        attempt = result.scalar_one_or_none()

        if not attempt:
            return None

        result = await self.db.execute(
            select(Assessment).where(Assessment.id == attempt.assessment_id)
        )
        assessment = result.scalar_one_or_none()

        # Get all questions
        q_result = await self.db.execute(
            select(AssessmentQuestion).where(
                AssessmentQuestion.assessment_id == assessment.id
            )
        )
        questions = q_result.scalars().all()

        question_map = {q.id: q for q in questions}

        # Grade answers
        graded_answers = []
        total_score = 0
        max_score = sum(q.points for q in questions)

        for answer_data in answers:
            question_id = answer_data.get("question_id")
            user_answer = answer_data.get("answer")

            if question_id not in question_map:
                continue

            question = question_map[question_id]
            is_correct, points = self._grade_answer(question, user_answer)

            graded_answers.append({
                "question_id": question_id,
                "answer": user_answer,
                "is_correct": is_correct,
                "points": points,
                "max_points": question.points
            })

            total_score += points

        # Update attempt
        attempt.submitted_at = datetime.now()
        attempt.time_taken_minutes = int(
            (attempt.submitted_at - attempt.started_at).total_seconds() / 60
        )
        attempt.score = total_score
        attempt.max_score = max_score
        attempt.percentage = (total_score / max_score * 100) if max_score > 0 else 0
        attempt.passed = attempt.percentage >= assessment.passing_score
        attempt.is_completed = True
        attempt.is_graded = True
        attempt.answers = graded_answers

        await self.db.commit()

        if attempt.passed and assessment.xp_reward > 0:
            await self._award_xp(user_id, assessment.xp_reward)

        if attempt.passed:
            await self._check_assessment_badges(user_id, assessment.id)

        return {
            "attempt_id": attempt.id,
            "score": total_score,
            "max_score": max_score,
            "percentage": attempt.percentage,
            "passed": attempt.passed,
            "answers": graded_answers if assessment.show_correct_answers else None
        }

    def _grade_answer(self, question: AssessmentQuestion, user_answer: Any) -> tuple:
        """Grade a single answer"""
        if question.question_type == "multiple_choice":
            options = question.options or []
            correct_indices = [i for i, opt in enumerate(options) if opt.get("is_correct")]

            if isinstance(user_answer, int) and user_answer in correct_indices:
                return True, question.points
            return False, 0

        elif question.question_type == "true_false":
            correct = question.correct_answer.get("value")
            if user_answer == correct:
                return True, question.points
            return False, 0

        return False, 0

    async def award_badge(self, user_id: int, badge_id: int, reason: str = "") -> Optional[UserBadge]:
        """Award a badge to a user"""
        result = await self.db.execute(
            select(UserBadge).where(
                and_(
                    UserBadge.user_id == user_id,
                    UserBadge.badge_id == badge_id
                )
            )
        )
        existing = result.scalar_one_or_none()

        if existing:
            return existing

        result = await self.db.execute(
            select(Badge).where(Badge.id == badge_id)
        )
        badge = result.scalar_one_or_none()
        if not badge or not badge.is_active:
            return None

        if badge.max_awards and badge.current_awards >= badge.max_awards:
            return None

        user_badge = UserBadge(
            user_id=user_id,
            badge_id=badge_id,
            earned_for=reason
        )

        self.db.add(user_badge)
        badge.current_awards += 1
        await self.db.commit()

        if badge.xp_value > 0:
            await self._award_xp(user_id, badge.xp_value)

        return user_badge

    async def get_user_badges(self, user_id: int) -> List[Dict]:
        """Get all badges with earned status"""
        result = await self.db.execute(
            select(Badge).where(Badge.is_active == True)
        )
        all_badges = result.scalars().all()

        result = await self.db.execute(
            select(UserBadge).where(UserBadge.user_id == user_id)
        )
        earned_badges = result.scalars().all()

        earned_ids = {ub.badge_id: ub.earned_at for ub in earned_badges}

        result_list = []
        for badge in all_badges:
            if badge.is_secret and badge.id not in earned_ids:
                continue

            result_list.append({
                "id": badge.id,
                "name": badge.name,
                "description": badge.description,
                "badge_type": badge.badge_type,
                "rarity": badge.rarity,
                "icon_url": badge.icon_url,
                "earned_at": earned_ids.get(badge.id)
            })

        return result_list

    async def _check_streak_badges(self, user_id: int, current_streak: int):
        """Check and award streak-based badges"""
        streak_milestones = [7, 14, 30, 60, 100]

        for milestone in streak_milestones:
            if current_streak == milestone:
                result = await self.db.execute(
                    select(Badge).where(
                        and_(
                            Badge.badge_type == BadgeType.STREAK,
                            Badge.criteria["streak_days"].astext == str(milestone)
                        )
                    )
                )
                badge = result.scalar_one_or_none()

                if badge:
                    await self.award_badge(user_id, badge.id, f"{milestone}-day learning streak!")

    async def _check_assessment_badges(self, user_id: int, assessment_id: int):
        """Check and award assessment-related badges"""
        pass

    # ========================================================================
    # PHASE 4: RECOMMENDATIONS
    # ========================================================================

    async def get_course_recommendations(self, user_id: int, limit: int = 10) -> List[Dict]:
        """Get personalized course recommendations"""
        result = await self.db.execute(
            select(CourseRecommendation).where(
                and_(
                    CourseRecommendation.user_id == user_id,
                    CourseRecommendation.is_dismissed == False
                )
            ).order_by(CourseRecommendation.relevance_score.desc()).limit(limit)
        )
        existing = result.scalars().all()

        if len(existing) >= limit:
            return existing

        await self._generate_course_recommendations(user_id)

        result = await self.db.execute(
            select(CourseRecommendation).where(
                and_(
                    CourseRecommendation.user_id == user_id,
                    CourseRecommendation.is_dismissed == False
                )
            ).order_by(CourseRecommendation.relevance_score.desc()).limit(limit)
        )
        recommendations = result.scalars().all()

        return recommendations

    async def _generate_course_recommendations(self, user_id: int):
        """Generate course recommendations based on user data"""
        result = await self.db.execute(
            select(Enrollment.course_id).where(
                and_(
                    Enrollment.user_id == user_id,
                    Enrollment.completed_at.isnot(None)
                )
            )
        )
        completed_courses = result.scalars().all()
        completed_ids = list(completed_courses)

        result = await self.db.execute(
            select(Course).where(
                and_(
                    Course.is_published == True,
                    ~Course.id.in_(completed_ids) if completed_ids else True
                )
            ).limit(20)
        )
        available_courses = result.scalars().all()

        for course in available_courses:
            existing_result = await self.db.execute(
                select(CourseRecommendation).where(
                    and_(
                        CourseRecommendation.user_id == user_id,
                        CourseRecommendation.course_id == course.id
                    )
                )
            )
            existing = existing_result.scalar_one_or_none()

            if existing:
                continue

            recommendation = CourseRecommendation(
                user_id=user_id,
                course_id=course.id,
                recommendation_source=RecommendationSource.PERSONALIZED,
                relevance_score=0.5,
                reason="Based on your learning interests"
            )

            self.db.add(recommendation)

        await self.db.commit()

    async def get_path_recommendations(self, user_id: int, limit: int = 5) -> List[Dict]:
        """Get learning path recommendations"""
        result = await self.db.execute(
            select(LearningPathRecommendation).where(
                and_(
                    LearningPathRecommendation.user_id == user_id,
                    LearningPathRecommendation.is_dismissed == False
                )
            ).order_by(LearningPathRecommendation.relevance_score.desc()).limit(limit)
        )
        recommendations = result.scalars().all()

        return recommendations

    async def add_user_interest(self, user_id: int, topic: str, interest_level: str = "medium") -> UserInterest:
        """Add or update a user interest"""
        result = await self.db.execute(
            select(UserInterest).where(
                and_(
                    UserInterest.user_id == user_id,
                    UserInterest.topic == topic
                )
            )
        )
        interest = result.scalar_one_or_none()

        if interest:
            interest.interest_level = interest_level
            interest.engagement_count += 1
            interest.last_engaged_at = datetime.now()
        else:
            interest = UserInterest(
                user_id=user_id,
                topic=topic,
                interest_level=interest_level,
                source="explicit",
                confidence_score=1.0
            )
            self.db.add(interest)

        await self.db.commit()
        return interest

    # ========================================================================
    # PHASE 5: ANALYTICS & REPORTING
    # ========================================================================

    async def get_platform_analytics(self, start_date: Optional[date] = None,
                               end_date: Optional[date] = None) -> Dict:
        """Get platform-wide analytics"""
        if not end_date:
            end_date = date.today()
        if not start_date:
            start_date = end_date - timedelta(days=30)

        total_users_result = await self.db.execute(
            select(func.count()).select_from(User)
        )
        total_users = total_users_result.scalar()

        enrollments_result = await self.db.execute(
            select(func.count()).select_from(Enrollment).where(
                Enrollment.enrolled_at >= start_date
            )
        )
        enrollments = enrollments_result.scalar()

        completions_result = await self.db.execute(
            select(func.count()).select_from(Enrollment).where(
                and_(
                    Enrollment.completed_at >= start_date,
                    Enrollment.completed_at <= end_date
                )
            )
        )
        completions = completions_result.scalar()

        total_enrollments_result = await self.db.execute(
            select(func.count()).select_from(Enrollment)
        )
        total_enrollments = total_enrollments_result.scalar()

        total_completions_result = await self.db.execute(
            select(func.count()).select_from(Enrollment).where(
                Enrollment.completed_at.isnot(None)
            )
        )
        total_completions = total_completions_result.scalar()

        completion_rate = (total_completions / total_enrollments * 100) if total_enrollments > 0 else 0

        total_time_result = await self.db.execute(
            select(func.sum(StudySession.duration_minutes)).where(
                and_(
                    StudySession.session_date >= start_date,
                    StudySession.session_date <= end_date
                )
            )
        )
        total_time = total_time_result.scalar() or 0

        return {
            "total_users": total_users,
            "total_enrollments": enrollments,
            "total_completions": completions,
            "average_completion_rate": round(completion_rate, 2),
            "total_time_minutes": total_time,
            "period": {"start": str(start_date), "end": str(end_date)}
        }

    async def generate_user_report(self, user_id: int, report_type: str = "weekly") -> UserLearningReport:
        """Generate a learning report for a user"""
        today = date.today()

        if report_type == "daily":
            period_start = today
            period_end = today
        elif report_type == "weekly":
            period_start = today - timedelta(days=7)
            period_end = today
        else:
            period_start = today - timedelta(days=30)
            period_end = today

        result = await self.db.execute(
            select(StudySession).where(
                and_(
                    StudySession.user_id == user_id,
                    StudySession.session_date >= period_start,
                    StudySession.session_date <= period_end
                )
            )
        )
        sessions = result.scalars().all()

        total_time = sum(s.duration_minutes for s in sessions)
        lessons_completed = sum(s.lessons_completed for s in sessions)
        xp_earned = sum(s.xp_earned for s in sessions)

        courses_result = await self.db.execute(
            select(func.count()).select_from(Enrollment).where(
                and_(
                    Enrollment.user_id == user_id,
                    Enrollment.completed_at >= period_start,
                    Enrollment.completed_at <= period_end
                )
            )
        )
        courses_completed = courses_result.scalar()

        badges_result = await self.db.execute(
            select(func.count()).select_from(UserBadge).where(
                and_(
                    UserBadge.user_id == user_id,
                    UserBadge.earned_at >= period_start,
                    UserBadge.earned_at <= period_end
                )
            )
        )
        badges_earned = badges_result.scalar()

        streak = await self.get_or_create_streak(user_id)

        active_days_result = await self.db.execute(
            select(func.count(func.distinct(StudySession.session_date))).where(
                and_(
                    StudySession.user_id == user_id,
                    StudySession.session_date >= period_start,
                    StudySession.session_date <= period_end
                )
            )
        )
        active_days = active_days_result.scalar()

        report = UserLearningReport(
            user_id=user_id,
            report_date=today,
            report_type=report_type,
            period_start=period_start,
            period_end=period_end,
            total_time_minutes=total_time,
            lessons_completed=lessons_completed,
            courses_completed=courses_completed,
            xp_earned=xp_earned,
            badges_earned=badges_earned,
            current_streak=streak.current_streak,
            active_days=active_days
        )

        self.db.add(report)
        await self.db.commit()

        return report

    async def track_event(self, user_id: int, event_type: str, event_data: Optional[Dict] = None,
                   course_id: Optional[int] = None, lesson_id: Optional[int] = None):
        """Track an engagement event"""
        event = EngagementEvent(
            user_id=user_id,
            event_type=event_type,
            event_date=date.today(),
            event_timestamp=datetime.now(),
            course_id=course_id,
            lesson_id=lesson_id,
            event_data=event_data or {}
        )

        self.db.add(event)
        await self.db.commit()

    # ========================================================================
    # HELPER METHODS
    # ========================================================================

    async def _award_xp(self, user_id: int, xp_amount: int):
        """Award XP to a user and persist it in the UserStats table."""
        if xp_amount <= 0:
            return

        result = await self.db.execute(
            select(UserStats).where(UserStats.user_id == user_id)
        )
        stats = result.scalar_one_or_none()

        if not stats:
            stats = UserStats(
                user_id=user_id,
                total_xp=0,
                current_streak=0,
                longest_streak=0,
                lessons_completed=0,
                courses_completed=0,
                labs_completed=0,
            )
            self.db.add(stats)
            await self.db.flush()

        stats.total_xp += xp_amount
        await self.db.flush()

        await self._check_xp_milestone_badges(user_id, stats.total_xp)

    async def _check_xp_milestone_badges(self, user_id: int, current_xp: int):
        """Award badges tied to XP thresholds that the user just crossed."""
        result = await self.db.execute(
            select(Badge).where(
                and_(
                    Badge.badge_type == BadgeType.MILESTONE,
                    Badge.is_active == True
                )
            )
        )
        xp_badges = result.scalars().all()

        for badge in xp_badges:
            criteria = badge.criteria or {}
            min_xp = criteria.get("min_xp")
            if min_xp and current_xp >= min_xp:
                already_result = await self.db.execute(
                    select(UserBadge).where(
                        and_(
                            UserBadge.user_id == user_id,
                            UserBadge.badge_id == badge.id
                        )
                    )
                )
                already_earned = already_result.scalar_one_or_none()
                if not already_earned:
                    await self.award_badge(
                        user_id,
                        badge.id,
                        f"Reached {min_xp} XP"
                    )

    async def _get_user_xp(self, user_id: int) -> int:
        """Get user's total XP from the canonical UserStats table."""
        result = await self.db.execute(
            select(UserStats).where(UserStats.user_id == user_id)
        )
        stats = result.scalar_one_or_none()

        return stats.total_xp if stats else 0
