"""
Tests for Volunteer Management Service

Tests for:
- Volunteer profile management
- Application and onboarding
- Background checks
- Training records
- Availability management
- Shift management
- Hour logging
- Skill matching
- Milestones and recognition
- Communication
- Reference letter generation
- Appreciation tracking
"""
import pytest
from datetime import date, datetime, timedelta, timezone
from sqlalchemy.ext.asyncio import AsyncSession

from ...models.volunteer import (
    Volunteer, VolunteerApplication, VolunteerApplicationStatus,
    BackgroundCheck, BackgroundCheckStatus, TrainingRecord, TrainingStatus,
    TrainingType, VolunteerShift, ShiftSignup, ShiftSignupStatus,
    VolunteerHourLog, HourLogStatus, VolunteerSkill, SkillOpportunity,
    SkillMatch, VolunteerMilestone, RecognitionAward, VolunteerCommunication,
    ReferenceLetter, AppreciationRecord, VolunteerStatus, VolunteerRoleCategory,
    MilestoneType
)
from ...models.user import User, UserRole
from ...services.volunteer_service import (
    VolunteerProfileService, VolunteerApplicationService,
    BackgroundCheckService, TrainingService, AvailabilityService,
    ShiftService, HourLogService, SkillMatchingService, MilestoneService,
    CommunicationService, ReferenceLetterService, AppreciationService
)


class TestVolunteerProfileService:
    """Tests for VolunteerProfileService"""

    @pytest.mark.asyncio
    async def test_create_volunteer_profile(self, db: AsyncSession, user: User):
        """Test creating a new volunteer profile"""
        volunteer = await VolunteerProfileService.create_volunteer_profile(
            db=db,
            user_id=user.id,
            primary_role_category="delivery",
            phone="555-1234"
        )

        assert volunteer.user_id == user.id
        assert volunteer.primary_role_category == "delivery"
        assert volunteer.phone == "555-1234"
        assert volunteer.status == VolunteerStatus.pending_background

    @pytest.mark.asyncio
    async def test_create_duplicate_profile_raises_error(
        self, db: AsyncSession, user: User
    ):
        """Test that creating duplicate profile raises error"""
        await VolunteerProfileService.create_volunteer_profile(
            db=db,
            user_id=user.id,
            primary_role_category="delivery",
            phone="555-1234"
        )

        with pytest.raises(ValueError):
            await VolunteerProfileService.create_volunteer_profile(
                db=db,
                user_id=user.id,
                primary_role_category="programming",
                phone="555-5678"
            )

    @pytest.mark.asyncio
    async def test_update_volunteer_status(self, db: AsyncSession, volunteer: Volunteer):
        """Test updating volunteer status"""
        updated = await VolunteerProfileService.update_volunteer_status(
            db=db,
            volunteer_id=volunteer.id,
            status=VolunteerStatus.active
        )

        assert updated.status == VolunteerStatus.active


class TestVolunteerApplicationService:
    """Tests for VolunteerApplicationService"""

    @pytest.mark.asyncio
    async def test_submit_application(self, db: AsyncSession, user: User):
        """Test submitting a volunteer application"""
        application_data = {
            "preferred_roles": ["delivery", "programming"],
            "why_volunteer": "I want to help the community",
            "preferred_days": ["Monday", "Wednesday"],
            "availability_hours_per_week": 10,
            "can_drive": True,
            "has_vehicle": True,
            "background_check_consent": True,
            "references_provided": False
        }

        application = await VolunteerApplicationService.submit_application(
            db=db,
            user_id=user.id,
            application_data=application_data
        )

        assert application.user_id == user.id
        assert application.status == VolunteerApplicationStatus.draft
        assert application.why_volunteer == "I want to help the community"

    @pytest.mark.asyncio
    async def test_review_application(
        self, db: AsyncSession, application: VolunteerApplication, staff_user: User
    ):
        """Test reviewing a volunteer application"""
        reviewed = await VolunteerApplicationService.review_application(
            db=db,
            application_id=application.id,
            reviewer_id=staff_user.id,
            status=VolunteerApplicationStatus.approved,
            review_notes="Great candidate!"
        )

        assert reviewed.status == VolunteerApplicationStatus.approved
        assert reviewed.reviewed_by_id == staff_user.id
        assert reviewed.review_notes == "Great candidate!"


class TestBackgroundCheckService:
    """Tests for BackgroundCheckService"""

    @pytest.mark.asyncio
    async def test_create_background_check(self, db: AsyncSession, volunteer: Volunteer):
        """Test creating a background check"""
        bg_check = await BackgroundCheckService.create_background_check(
            db=db,
            volunteer_id=volunteer.id,
            check_type="criminal_record"
        )

        assert bg_check.volunteer_id == volunteer.id
        assert bg_check.check_type == "criminal_record"
        assert bg_check.status == BackgroundCheckStatus.not_started

    @pytest.mark.asyncio
    async def test_complete_background_check(
        self, db: AsyncSession, bg_check: BackgroundCheck
    ):
        """Test completing a background check"""
        completed = await BackgroundCheckService.complete_background_check(
            db=db,
            check_id=bg_check.id,
            result_summary="clear",
            issues_found=[]
        )

        assert completed.status == BackgroundCheckStatus.clear
        assert completed.result_summary == "clear"
        assert completed.completed_at is not None
        assert completed.expires_at is not None


class TestTrainingService:
    """Tests for TrainingService"""

    @pytest.mark.asyncio
    async def test_assign_training(
        self, db: AsyncSession, volunteer: Volunteer, training_type: TrainingType
    ):
        """Test assigning training to volunteer"""
        training = await TrainingService.assign_training(
            db=db,
            volunteer_id=volunteer.id,
            training_type_id=training_type.id
        )

        assert training.volunteer_id == volunteer.id
        assert training.training_type_id == training_type.id
        assert training.status == TrainingStatus.not_started

    @pytest.mark.asyncio
    async def test_complete_training(
        self, db: AsyncSession, training_record: TrainingRecord
    ):
        """Test completing training"""
        completed = await TrainingService.complete_training(
            db=db,
            training_id=training_record.id,
            completion_notes="Passed with flying colors!",
            score=95.0
        )

        assert completed.status == TrainingStatus.completed
        assert completed.completed_at is not None
        assert completed.completion_notes == "Passed with flying colors!"
        assert completed.score == 95.0


class TestShiftService:
    """Tests for ShiftService"""

    @pytest.mark.asyncio
    async def test_signup_for_shift(
        self, db: AsyncSession, volunteer: Volunteer, shift: VolunteerShift
    ):
        """Test signing up for a shift"""
        signup = await ShiftService.signup_for_shift(
            db=db,
            shift_id=shift.id,
            volunteer_id=volunteer.id
        )

        assert signup.shift_id == shift.id
        assert signup.volunteer_id == volunteer.id
        assert signup.status == ShiftSignupStatus.pending

    @pytest.mark.asyncio
    async def test_complete_shift(
        self, db: AsyncSession, signup: ShiftSignup
    ):
        """Test completing a shift"""
        completed = await ShiftService.complete_shift(
            db=db,
            signup_id=signup.id,
            actual_hours=3.0
        )

        assert completed.status == ShiftSignupStatus.completed
        assert completed.actual_hours == 3.0
        assert completed.completed_at is not None


class TestHourLogService:
    """Tests for HourLogService"""

    @pytest.mark.asyncio
    async def test_log_hours(self, db: AsyncSession, volunteer: Volunteer):
        """Test logging volunteer hours"""
        log = await HourLogService.log_hours(
            db=db,
            volunteer_id=volunteer.id,
            log_date=date.today(),
            hours=3.0,
            activity_type="shift_work",
            description="Delivery shift"
        )

        assert log.volunteer_id == volunteer.id
        assert log.hours == 3.0
        assert log.activity_type == "shift_work"
        assert log.status == HourLogStatus.pending

    @pytest.mark.asyncio
    async def test_verify_hours(
        self, db: AsyncSession, hour_log: VolunteerHourLog, staff_user: User
    ):
        """Test verifying volunteer hours"""
        verified = await HourLogService.verify_hours(
            db=db,
            log_id=hour_log.id,
            verifier_id=staff_user.id,
            verification_notes="Confirmed"
        )

        assert verified.status == HourLogStatus.verified
        assert verified.verified_by_id == staff_user.id
        assert verified.verified_at is not None


class TestSkillMatchingService:
    """Tests for SkillMatchingService"""

    @pytest.mark.asyncio
    async def test_add_volunteer_skill(
        self, db: AsyncSession, volunteer: Volunteer
    ):
        """Test adding skill to volunteer"""
        skill = await SkillMatchingService.add_volunteer_skill(
            db=db,
            volunteer_id=volunteer.id,
            skill_name="Customer Service",
            proficiency_level="advanced",
            years_of_experience=5.0
        )

        assert skill.volunteer_id == volunteer.id
        assert skill.skill_name == "Customer Service"
        assert skill.proficiency_level == "advanced"
        assert skill.verified == False

    @pytest.mark.asyncio
    async def test_calculate_skill_match(self):
        """Test skill match calculation"""
        skills = [
            type('VolunteerSkill', (), {'skill_name': 'Customer Service'}),
            type('VolunteerSkill', (), {'skill_name': 'Public Speaking'})
        ]

        required = ['Customer Service', 'Technical Support']
        preferred = ['Public Speaking', 'Writing']

        score, matched, missing = await SkillMatchingService.calculate_skill_match(
            skills, required, preferred
        )

        assert score > 0
        assert 'Customer Service' in matched
        assert 'Technical Support' in missing


class TestMilestoneService:
    """Tests for MilestoneService"""

    @pytest.mark.asyncio
    async def test_check_milestone_100_hours(
        self, db: AsyncSession, volunteer: Volunteer
    ):
        """Test checking for 100-hour milestone"""
        # Set volunteer hours to 100
        volunteer.total_hours = 100.0
        await db.commit()

        milestones = await MilestoneService.check_and_award_milestones(
            db=db,
            volunteer_id=volunteer.id
        )

        assert len(milestones) > 0
        assert any(m.milestone_type == MilestoneType.hours_100 for m in milestones)


class TestCommunicationService:
    """Tests for CommunicationService"""

    @pytest.mark.asyncio
    async def test_send_communication(
        self, db: AsyncSession, volunteer: Volunteer, staff_user: User
    ):
        """Test sending communication to volunteer"""
        comm = await CommunicationService.send_communication(
            db=db,
            volunteer_id=volunteer.id,
            subject="Shift Reminder",
            message_body="You have a shift tomorrow at 9 AM",
            communication_type="email",
            sent_by_id=staff_user.id,
            category="shift_reminder"
        )

        assert comm.volunteer_id == volunteer.id
        assert comm.subject == "Shift Reminder"
        assert comm.communication_type == "email"


class TestReferenceLetterService:
    """Tests for ReferenceLetterService"""

    @pytest.mark.asyncio
    async def test_generate_reference_letter(
        self, db: AsyncSession, volunteer: Volunteer, staff_user: User
    ):
        """Test generating reference letter"""
        letter = await ReferenceLetterService.generate_reference_letter(
            db=db,
            volunteer_id=volunteer.id,
            purpose="job_application",
            generated_by_id=staff_user.id,
            recipient_name="Hiring Manager",
            recipient_organization="Tech Company"
        )

        assert letter.volunteer_id == volunteer.id
        assert letter.purpose == "job_application"
        assert letter.recipient_name == "Hiring Manager"
        assert letter.letter_body is not None


class TestAppreciationService:
    """Tests for AppreciationService"""

    @pytest.mark.asyncio
    async def test_record_appreciation(
        self, db: AsyncSession, volunteer: Volunteer, staff_user: User
    ):
        """Test recording appreciation"""
        record = await AppreciationService.record_appreciation(
            db=db,
            volunteer_id=volunteer.id,
            appreciation_type="certificate",
            description="Awarded for 100 hours of service",
            given_by_id=staff_user.id,
            reason="Milestone achievement",
            occasion="100-hour celebration",
            made_public=True
        )

        assert record.volunteer_id == volunteer.id
        assert record.appreciation_type == "certificate"
        assert record.made_public == True


# ============================================================================
# Fixtures
# ============================================================================

@pytest.fixture
async def user(db: AsyncSession) -> User:
    """Create a test user"""
    user = User(
        email="volunteer@example.com",
        name="John Volunteer",
        role=UserRole.PATRON
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@pytest.fixture
async def staff_user(db: AsyncSession) -> User:
    """Create a test staff user"""
    user = User(
        email="staff@example.com",
        name="Jane Staff",
        role=UserRole.STAFF
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@pytest.fixture
async def volunteer(db: AsyncSession, user: User) -> Volunteer:
    """Create a test volunteer"""
    volunteer = Volunteer(
        user_id=user.id,
        primary_role_category="delivery",
        phone="555-1234",
        status=VolunteerStatus.pending_background
    )
    db.add(volunteer)
    await db.commit()
    await db.refresh(volunteer)
    return volunteer


@pytest.fixture
async def application(db: AsyncSession, user: User) -> VolunteerApplication:
    """Create a test application"""
    app = VolunteerApplication(
        user_id=user.id,
        status=VolunteerApplicationStatus.submitted,
        preferred_roles=["delivery"],
        why_volunteer="To help the community",
        preferred_days=["Monday"],
        availability_hours_per_week=10,
        can_drive=True,
        has_vehicle=True,
        background_check_consent=True
    )
    db.add(app)
    await db.commit()
    await db.refresh(app)
    return app


@pytest.fixture
async def bg_check(db: AsyncSession, volunteer: Volunteer) -> BackgroundCheck:
    """Create a test background check"""
    bg = BackgroundCheck(
        volunteer_id=volunteer.id,
        check_type="criminal_record",
        status=BackgroundCheckStatus.not_started
    )
    db.add(bg)
    await db.commit()
    await db.refresh(bg)
    return bg


@pytest.fixture
async def training_type(db: AsyncSession) -> TrainingType:
    """Create a test training type"""
    tt = TrainingType(
        name="Volunteer Orientation",
        description="Basic volunteer training",
        required_for_roles=["delivery", "shelving"],
        duration_hours=2.0
    )
    db.add(tt)
    await db.commit()
    await db.refresh(tt)
    return tt


@pytest.fixture
async def training_record(
    db: AsyncSession, volunteer: Volunteer, training_type: TrainingType
) -> TrainingRecord:
    """Create a test training record"""
    record = TrainingRecord(
        volunteer_id=volunteer.id,
        training_type_id=training_type.id,
        status=TrainingStatus.not_started
    )
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return record


@pytest.fixture
async def shift(db: AsyncSession, staff_user: User) -> VolunteerShift:
    """Create a test shift"""
    shift = VolunteerShift(
        title="Saturday Shelving",
        description="Shelve books",
        role_category="shelving",
        shift_date=date.today() + timedelta(days=1),
        start_time="09:00",
        end_time="12:00",
        duration_hours=3.0,
        location="Main Branch",
        volunteers_needed=2,
        created_by_id=staff_user.id
    )
    db.add(shift)
    await db.commit()
    await db.refresh(shift)
    return shift


@pytest.fixture
async def signup(
    db: AsyncSession, volunteer: Volunteer, shift: VolunteerShift
) -> ShiftSignup:
    """Create a test shift signup"""
    signup = ShiftSignup(
        shift_id=shift.id,
        volunteer_id=volunteer.id,
        status=ShiftSignupStatus.confirmed
    )
    db.add(signup)
    await db.commit()
    await db.refresh(signup)
    return signup


@pytest.fixture
async def hour_log(db: AsyncSession, volunteer: Volunteer) -> VolunteerHourLog:
    """Create a test hour log"""
    log = VolunteerHourLog(
        volunteer_id=volunteer.id,
        log_date=date.today(),
        hours=3.0,
        activity_type="shift_work",
        description="Delivery shift",
        status=HourLogStatus.submitted
    )
    db.add(log)
    await db.commit()
    await db.refresh(log)
    return log
