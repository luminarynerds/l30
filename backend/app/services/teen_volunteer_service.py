# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Teen Volunteer Program - Business Logic

Provides services for:
- Teen volunteer registration and profile management
- Service hour tracking and verification
- Task assignment and completion
- Parent/guardian consent management
- Mentorship pairing and tracking
- College application support
- Achievement/badge recognition
- Summer reading helper program
- Teen advisory board management
- Safety and compliance protocols
"""

from datetime import date, datetime, timedelta, timezone
from typing import List, Optional

from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..models.teen_volunteer import (
    TeenVolunteer, TeenVolunteerStatus, ParentGuardianConsent, TeenConsentStatus,
    TeenVolunteerHourLog, TeenVolunteerTask, TaskType, TaskDifficulty,
    SchoolVerificationLetter, SchoolVerificationLetterStatus,
    MentorshipPairing, MentorshipStatus, CollegeApplicationSupport,
    TeenAdvisoryBoardMember, TeenAchievement, AchievementType,
    SummerReadingHelperAssignment
)
from ..models.user import User


class TeenVolunteerService:
    """Service for managing teen volunteer registrations and profiles."""

    @staticmethod
    async def create_teen_volunteer(
        db: AsyncSession,
        user_id: int,
        data: dict
    ) -> TeenVolunteer:
        """Create a new teen volunteer profile."""
        # Check if volunteer already exists for this user
        existing = await db.execute(
            select(TeenVolunteer).where(TeenVolunteer.user_id == user_id)
        )
        if existing.scalar_one_or_none():
            raise ValueError("Teen volunteer profile already exists for this user")

        # Calculate age at registration
        today = date.today()
        dob = data.get('date_of_birth')
        age = (today - dob).days // 365

        volunteer = TeenVolunteer(
            user_id=user_id,
            age_at_registration=age,
            **data
        )
        db.add(volunteer)
        await db.commit()
        await db.refresh(volunteer)
        return volunteer

    @staticmethod
    async def get_teen_volunteer(
        db: AsyncSession,
        volunteer_id: int
    ) -> Optional[TeenVolunteer]:
        """Get teen volunteer by ID with relationships."""
        result = await db.execute(
            select(TeenVolunteer)
            .where(TeenVolunteer.id == volunteer_id)
            .options(
                selectinload(TeenVolunteer.user),
                selectinload(TeenVolunteer.parent_consent),
                selectinload(TeenVolunteer.achievements)
            )
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def list_teen_volunteers(
        db: AsyncSession,
        status: Optional[str] = None,
        limit: int = 50,
        offset: int = 0
    ) -> tuple[List[TeenVolunteer], int]:
        """List teen volunteers with pagination."""
        query = select(TeenVolunteer)
        if status:
            query = query.where(TeenVolunteer.status == status)

        count_result = await db.execute(select(func.count()).select_from(TeenVolunteer))
        total = count_result.scalar() or 0

        result = await db.execute(
            query.order_by(TeenVolunteer.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        return result.scalars().all(), total

    @staticmethod
    async def update_teen_volunteer(
        db: AsyncSession,
        volunteer_id: int,
        data: dict
    ) -> TeenVolunteer:
        """Update teen volunteer profile."""
        result = await db.execute(
            select(TeenVolunteer).where(TeenVolunteer.id == volunteer_id)
        )
        volunteer = result.scalar_one_or_none()
        if not volunteer:
            raise ValueError("Teen volunteer not found")

        for key, value in data.items():
            if value is not None:
                setattr(volunteer, key, value)

        volunteer.updated_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(volunteer)
        return volunteer

    @staticmethod
    async def approve_teen_volunteer(
        db: AsyncSession,
        volunteer_id: int,
        approver_id: int,
        approval_notes: Optional[str] = None
    ) -> TeenVolunteer:
        """Approve a teen volunteer application."""
        result = await db.execute(
            select(TeenVolunteer).where(TeenVolunteer.id == volunteer_id)
        )
        volunteer = result.scalar_one_or_none()
        if not volunteer:
            raise ValueError("Teen volunteer not found")

        volunteer.status = TeenVolunteerStatus.active.value
        volunteer.approved_at = datetime.now(timezone.utc)
        volunteer.approved_by_id = approver_id
        volunteer.approval_notes = approval_notes
        volunteer.updated_at = datetime.now(timezone.utc)

        await db.commit()
        await db.refresh(volunteer)
        return volunteer


class ParentGuardianConsentService:
    """Service for managing parent/guardian consent."""

    @staticmethod
    async def create_or_update_consent(
        db: AsyncSession,
        volunteer_id: int,
        data: dict
    ) -> ParentGuardianConsent:
        """Create or update parent guardian consent."""
        result = await db.execute(
            select(ParentGuardianConsent)
            .where(ParentGuardianConsent.volunteer_id == volunteer_id)
        )
        consent = result.scalar_one_or_none()

        if consent:
            for key, value in data.items():
                if value is not None:
                    setattr(consent, key, value)
        else:
            consent = ParentGuardianConsent(volunteer_id=volunteer_id, **data)
            db.add(consent)

        consent.updated_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(consent)
        return consent

    @staticmethod
    async def get_consent(
        db: AsyncSession,
        volunteer_id: int
    ) -> Optional[ParentGuardianConsent]:
        """Get parent/guardian consent for a volunteer."""
        result = await db.execute(
            select(ParentGuardianConsent)
            .where(ParentGuardianConsent.volunteer_id == volunteer_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def approve_consent(
        db: AsyncSession,
        volunteer_id: int,
        guardian_name: str,
        guardian_email: str
    ) -> ParentGuardianConsent:
        """Approve parent/guardian consent."""
        result = await db.execute(
            select(ParentGuardianConsent)
            .where(ParentGuardianConsent.volunteer_id == volunteer_id)
        )
        consent = result.scalar_one_or_none()
        if not consent:
            raise ValueError("Consent record not found")

        consent.status = TeenConsentStatus.approved.value
        consent.consent_signed_date = datetime.now(timezone.utc)
        consent.approved_by_name = guardian_name
        consent.approved_by_email = guardian_email
        consent.updated_at = datetime.now(timezone.utc)

        await db.commit()
        await db.refresh(consent)
        return consent


class TeenVolunteerHourService:
    """Service for managing service hours."""

    @staticmethod
    async def log_service_hours(
        db: AsyncSession,
        volunteer_id: int,
        data: dict
    ) -> TeenVolunteerHourLog:
        """Log service hours for a volunteer."""
        # Verify volunteer exists
        result = await db.execute(
            select(TeenVolunteer).where(TeenVolunteer.id == volunteer_id)
        )
        if not result.scalar_one_or_none():
            raise ValueError("Teen volunteer not found")

        hour_log = TeenVolunteerHourLog(volunteer_id=volunteer_id, **data)
        db.add(hour_log)
        await db.commit()
        await db.refresh(hour_log)

        # Update volunteer total hours
        await TeenVolunteerHourService.update_volunteer_total_hours(db, volunteer_id)

        return hour_log

    @staticmethod
    async def verify_service_hours(
        db: AsyncSession,
        hour_log_id: int,
        verifier_id: int,
        verification_notes: Optional[str] = None
    ) -> TeenVolunteerHourLog:
        """Verify service hours."""
        result = await db.execute(
            select(TeenVolunteerHourLog).where(TeenVolunteerHourLog.id == hour_log_id)
        )
        hour_log = result.scalar_one_or_none()
        if not hour_log:
            raise ValueError("Hour log not found")

        hour_log.verified = True
        hour_log.verified_by_id = verifier_id
        hour_log.verified_at = datetime.now(timezone.utc)
        hour_log.verification_notes = verification_notes

        await db.commit()
        await db.refresh(hour_log)

        # Update verified hours
        await TeenVolunteerHourService.update_volunteer_verified_hours(
            db, hour_log.volunteer_id
        )

        return hour_log

    @staticmethod
    async def get_volunteer_hours(
        db: AsyncSession,
        volunteer_id: int,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None
    ) -> List[TeenVolunteerHourLog]:
        """Get service hours for a volunteer in a date range."""
        query = select(TeenVolunteerHourLog).where(
            TeenVolunteerHourLog.volunteer_id == volunteer_id
        )

        if start_date:
            query = query.where(TeenVolunteerHourLog.service_date >= start_date)
        if end_date:
            query = query.where(TeenVolunteerHourLog.service_date <= end_date)

        result = await db.execute(query.order_by(TeenVolunteerHourLog.service_date.desc()))
        return result.scalars().all()

    @staticmethod
    async def update_volunteer_total_hours(
        db: AsyncSession,
        volunteer_id: int
    ) -> None:
        """Update volunteer's total service hours."""
        result = await db.execute(
            select(func.sum(TeenVolunteerHourLog.hours))
            .where(TeenVolunteerHourLog.volunteer_id == volunteer_id)
        )
        total = result.scalar() or 0

        vol_result = await db.execute(
            select(TeenVolunteer).where(TeenVolunteer.id == volunteer_id)
        )
        volunteer = vol_result.scalar_one_or_none()
        if volunteer:
            volunteer.total_service_hours = float(total)
            await db.commit()

    @staticmethod
    async def update_volunteer_verified_hours(
        db: AsyncSession,
        volunteer_id: int
    ) -> None:
        """Update volunteer's verified service hours."""
        result = await db.execute(
            select(func.sum(TeenVolunteerHourLog.hours))
            .where(
                TeenVolunteerHourLog.volunteer_id == volunteer_id,
                TeenVolunteerHourLog.verified == True
            )
        )
        total = result.scalar() or 0

        vol_result = await db.execute(
            select(TeenVolunteer).where(TeenVolunteer.id == volunteer_id)
        )
        volunteer = vol_result.scalar_one_or_none()
        if volunteer:
            volunteer.total_verified_hours = float(total)
            await db.commit()


class TeenVolunteerTaskService:
    """Service for managing volunteer tasks."""

    @staticmethod
    async def create_task(
        db: AsyncSession,
        volunteer_id: int,
        data: dict
    ) -> TeenVolunteerTask:
        """Assign a task to a volunteer."""
        # Verify volunteer exists
        result = await db.execute(
            select(TeenVolunteer).where(TeenVolunteer.id == volunteer_id)
        )
        if not result.scalar_one_or_none():
            raise ValueError("Teen volunteer not found")

        task = TeenVolunteerTask(volunteer_id=volunteer_id, **data)
        db.add(task)
        await db.commit()
        await db.refresh(task)
        return task

    @staticmethod
    async def complete_task(
        db: AsyncSession,
        task_id: int,
        completion_data: dict
    ) -> TeenVolunteerTask:
        """Mark a task as completed."""
        result = await db.execute(
            select(TeenVolunteerTask).where(TeenVolunteerTask.id == task_id)
        )
        task = result.scalar_one_or_none()
        if not task:
            raise ValueError("Task not found")

        task.status = "completed"
        task.completed_date = datetime.now(timezone.utc)
        task.volunteer_feedback = completion_data.get("volunteer_feedback")
        task.difficulty_rating = completion_data.get("difficulty_rating")

        await db.commit()
        await db.refresh(task)

        # Update task completion count
        vol_result = await db.execute(
            select(func.count())
            .select_from(TeenVolunteerTask)
            .where(
                TeenVolunteerTask.volunteer_id == task.volunteer_id,
                TeenVolunteerTask.status == "completed"
            )
        )
        count = vol_result.scalar() or 0

        vol = await db.execute(
            select(TeenVolunteer).where(TeenVolunteer.id == task.volunteer_id)
        )
        volunteer = vol.scalar_one_or_none()
        if volunteer:
            volunteer.total_tasks_completed = int(count)
            await db.commit()

        return task

    @staticmethod
    async def get_volunteer_tasks(
        db: AsyncSession,
        volunteer_id: int,
        status: Optional[str] = None
    ) -> List[TeenVolunteerTask]:
        """Get tasks for a volunteer."""
        query = select(TeenVolunteerTask).where(
            TeenVolunteerTask.volunteer_id == volunteer_id
        )

        if status:
            query = query.where(TeenVolunteerTask.status == status)

        result = await db.execute(query.order_by(TeenVolunteerTask.assigned_date.desc()))
        return result.scalars().all()


class SchoolVerificationLetterService:
    """Service for school verification letters."""

    @staticmethod
    async def request_letter(
        db: AsyncSession,
        volunteer_id: int,
        data: dict
    ) -> SchoolVerificationLetter:
        """Request a school verification letter."""
        # Verify volunteer exists
        result = await db.execute(
            select(TeenVolunteer).where(TeenVolunteer.id == volunteer_id)
        )
        volunteer = result.scalar_one_or_none()
        if not volunteer:
            raise ValueError("Teen volunteer not found")

        # Calculate total service hours in period
        hours_result = await db.execute(
            select(func.sum(TeenVolunteerHourLog.hours))
            .where(
                TeenVolunteerHourLog.volunteer_id == volunteer_id,
                TeenVolunteerHourLog.service_date >= data['service_period_start'],
                TeenVolunteerHourLog.service_date <= data['service_period_end'],
                TeenVolunteerHourLog.verified == True
            )
        )
        total_hours = hours_result.scalar() or 0

        letter = SchoolVerificationLetter(
            volunteer_id=volunteer_id,
            total_service_hours=float(total_hours),
            status=SchoolVerificationLetterStatus.pending.value,
            **data
        )
        db.add(letter)
        await db.commit()
        await db.refresh(letter)
        return letter

    @staticmethod
    async def generate_letter(
        db: AsyncSession,
        letter_id: int,
        letter_text: str
    ) -> SchoolVerificationLetter:
        """Generate and store letter text."""
        result = await db.execute(
            select(SchoolVerificationLetter).where(SchoolVerificationLetter.id == letter_id)
        )
        letter = result.scalar_one_or_none()
        if not letter:
            raise ValueError("Letter not found")

        letter.letter_text = letter_text
        letter.status = SchoolVerificationLetterStatus.generated.value
        letter.generated_date = datetime.now(timezone.utc)

        await db.commit()
        await db.refresh(letter)
        return letter

    @staticmethod
    async def get_volunteer_letters(
        db: AsyncSession,
        volunteer_id: int
    ) -> List[SchoolVerificationLetter]:
        """Get all verification letters for a volunteer."""
        result = await db.execute(
            select(SchoolVerificationLetter)
            .where(SchoolVerificationLetter.volunteer_id == volunteer_id)
            .order_by(SchoolVerificationLetter.request_date.desc())
        )
        return result.scalars().all()


class MentorshipService:
    """Service for managing mentorship pairings."""

    @staticmethod
    async def create_pairing(
        db: AsyncSession,
        data: dict
    ) -> MentorshipPairing:
        """Create a mentorship pairing."""
        mentor_id = data['mentor_id']
        mentee_id = data['mentee_id']

        # Check both exist
        for vol_id in [mentor_id, mentee_id]:
            result = await db.execute(
                select(TeenVolunteer).where(TeenVolunteer.id == vol_id)
            )
            if not result.scalar_one_or_none():
                raise ValueError(f"Teen volunteer {vol_id} not found")

        # Check no duplicate pairing
        existing = await db.execute(
            select(MentorshipPairing).where(
                MentorshipPairing.mentor_id == mentor_id,
                MentorshipPairing.mentee_id == mentee_id
            )
        )
        if existing.scalar_one_or_none():
            raise ValueError("This pairing already exists")

        pairing = MentorshipPairing(**data)
        db.add(pairing)
        await db.commit()
        await db.refresh(pairing)
        return pairing

    @staticmethod
    async def complete_mentorship(
        db: AsyncSession,
        pairing_id: int,
        completion_reason: Optional[str] = None,
        mentor_feedback: Optional[str] = None,
        mentee_feedback: Optional[str] = None
    ) -> MentorshipPairing:
        """Complete a mentorship pairing."""
        result = await db.execute(
            select(MentorshipPairing).where(MentorshipPairing.id == pairing_id)
        )
        pairing = result.scalar_one_or_none()
        if not pairing:
            raise ValueError("Pairing not found")

        pairing.status = MentorshipStatus.completed.value
        pairing.completed_date = datetime.now(timezone.utc)
        pairing.completion_reason = completion_reason
        pairing.mentor_feedback = mentor_feedback
        pairing.mentee_feedback = mentee_feedback

        await db.commit()
        await db.refresh(pairing)
        return pairing

    @staticmethod
    async def get_volunteer_pairings(
        db: AsyncSession,
        volunteer_id: int
    ) -> List[MentorshipPairing]:
        """Get all mentorship pairings for a volunteer (as mentor or mentee)."""
        result = await db.execute(
            select(MentorshipPairing).where(
                or_(
                    MentorshipPairing.mentor_id == volunteer_id,
                    MentorshipPairing.mentee_id == volunteer_id
                )
            ).order_by(MentorshipPairing.paired_date.desc())
        )
        return result.scalars().all()

    @staticmethod
    async def update_pairing(
        db: AsyncSession,
        pairing_id: int,
        data: dict
    ) -> MentorshipPairing:
        """Update a mentorship pairing."""
        result = await db.execute(
            select(MentorshipPairing).where(MentorshipPairing.id == pairing_id)
        )
        pairing = result.scalar_one_or_none()
        if not pairing:
            raise ValueError("Pairing not found")

        for key, value in data.items():
            if value is not None:
                setattr(pairing, key, value)

        pairing.updated_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(pairing)
        return pairing


class TeenAchievementService:
    """Service for managing achievements and recognition."""

    @staticmethod
    async def award_achievement(
        db: AsyncSession,
        volunteer_id: int,
        achievement_type: str,
        data: dict
    ) -> TeenAchievement:
        """Award an achievement to a volunteer."""
        # Verify volunteer exists
        result = await db.execute(
            select(TeenVolunteer).where(TeenVolunteer.id == volunteer_id)
        )
        volunteer = result.scalar_one_or_none()
        if not volunteer:
            raise ValueError("Teen volunteer not found")

        achievement = TeenAchievement(
            volunteer_id=volunteer_id,
            achievement_type=achievement_type,
            earned_date=datetime.now(timezone.utc),
            **data
        )
        db.add(achievement)
        await db.commit()

        # Update achievement count
        count_result = await db.execute(
            select(func.count())
            .select_from(TeenAchievement)
            .where(TeenAchievement.volunteer_id == volunteer_id)
        )
        count = count_result.scalar() or 0
        volunteer.total_achievements = int(count)

        await db.commit()
        await db.refresh(achievement)
        return achievement

    @staticmethod
    async def check_and_award_milestones(
        db: AsyncSession,
        volunteer_id: int
    ) -> List[TeenAchievement]:
        """Check and award hour-based milestones."""
        awarded = []

        # Get current hours
        hours_result = await db.execute(
            select(func.sum(TeenVolunteerHourLog.hours))
            .where(
                TeenVolunteerHourLog.volunteer_id == volunteer_id,
                TeenVolunteerHourLog.verified == True
            )
        )
        total_hours = hours_result.scalar() or 0

        milestones = [10, 25, 50, 100]
        for milestone in milestones:
            if total_hours >= milestone:
                # Check if already awarded
                existing = await db.execute(
                    select(TeenAchievement).where(
                        TeenAchievement.volunteer_id == volunteer_id,
                        TeenAchievement.achievement_type == AchievementType.hours_milestone.value,
                        TeenAchievement.associated_hours == float(milestone)
                    )
                )
                if not existing.scalar_one_or_none():
                    achievement = await TeenAchievementService.award_achievement(
                        db,
                        volunteer_id,
                        AchievementType.hours_milestone.value,
                        {
                            'title': f'{milestone} Service Hours',
                            'description': f'Completed {milestone} verified service hours',
                            'associated_hours': float(milestone),
                            'recognition_level': 'gold' if milestone >= 50 else 'silver'
                        }
                    )
                    awarded.append(achievement)

        return awarded

    @staticmethod
    async def get_volunteer_achievements(
        db: AsyncSession,
        volunteer_id: int
    ) -> List[TeenAchievement]:
        """Get all achievements for a volunteer."""
        result = await db.execute(
            select(TeenAchievement)
            .where(TeenAchievement.volunteer_id == volunteer_id)
            .order_by(TeenAchievement.earned_date.desc())
        )
        return result.scalars().all()


class TeenAdvisoryBoardService:
    """Service for teen advisory board."""

    @staticmethod
    async def list_board_members(
        db: AsyncSession
    ) -> List[TeenAdvisoryBoardMember]:
        """List all active teen advisory board members."""
        result = await db.execute(
            select(TeenAdvisoryBoardMember)
            .where(TeenAdvisoryBoardMember.is_active == True)
            .order_by(TeenAdvisoryBoardMember.joined_date.desc())
        )
        return result.scalars().all()

    @staticmethod
    async def add_board_member(
        db: AsyncSession,
        volunteer_id: int,
        data: dict
    ) -> TeenAdvisoryBoardMember:
        """Add a volunteer to the teen advisory board."""
        # Check volunteer not already a member
        existing = await db.execute(
            select(TeenAdvisoryBoardMember).where(
                TeenAdvisoryBoardMember.volunteer_id == volunteer_id,
                TeenAdvisoryBoardMember.is_active == True
            )
        )
        if existing.scalar_one_or_none():
            raise ValueError("Volunteer is already an active board member")

        # Update volunteer profile
        vol_result = await db.execute(
            select(TeenVolunteer).where(TeenVolunteer.id == volunteer_id)
        )
        volunteer = vol_result.scalar_one_or_none()
        if volunteer:
            volunteer.is_teen_board_member = True
            await db.commit()

        member = TeenAdvisoryBoardMember(volunteer_id=volunteer_id, **data)
        db.add(member)
        await db.commit()
        await db.refresh(member)
        return member


class SummerReadingHelperService:
    """Service for summer reading helper program."""

    @staticmethod
    async def create_assignment(
        db: AsyncSession,
        volunteer_id: int,
        data: dict
    ) -> SummerReadingHelperAssignment:
        """Create a summer reading helper assignment."""
        # Verify volunteer exists
        result = await db.execute(
            select(TeenVolunteer).where(TeenVolunteer.id == volunteer_id)
        )
        if not result.scalar_one_or_none():
            raise ValueError("Teen volunteer not found")

        # Check no duplicate assignment for same year
        existing = await db.execute(
            select(SummerReadingHelperAssignment).where(
                SummerReadingHelperAssignment.volunteer_id == volunteer_id,
                SummerReadingHelperAssignment.summer_year == data['summer_year']
            )
        )
        if existing.scalar_one_or_none():
            raise ValueError(f"Assignment already exists for {data['summer_year']}")

        assignment = SummerReadingHelperAssignment(
            volunteer_id=volunteer_id,
            **data
        )
        db.add(assignment)
        await db.commit()
        await db.refresh(assignment)
        return assignment

    @staticmethod
    async def get_volunteer_assignments(
        db: AsyncSession,
        volunteer_id: int
    ) -> List[SummerReadingHelperAssignment]:
        """Get all summer reading assignments for a volunteer."""
        result = await db.execute(
            select(SummerReadingHelperAssignment)
            .where(SummerReadingHelperAssignment.volunteer_id == volunteer_id)
            .order_by(SummerReadingHelperAssignment.summer_year.desc())
        )
        return result.scalars().all()
