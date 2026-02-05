"""
Add Teen Volunteer Program tables

This migration creates comprehensive tables for teen volunteer management:

1. TeenVolunteer - Main profile for teen volunteers
2. ParentGuardianConsent - Parent/guardian consent tracking
3. TeenVolunteerHourLog - Service hour logging and verification
4. TeenVolunteerTask - Age-appropriate task assignments
5. SchoolVerificationLetter - Official school verification letters
6. MentorshipPairing - Teen-to-teen mentorship pairings
7. CollegeApplicationSupport - College application assistance tracking
8. TeenAdvisoryBoardMember - Teen advisory board participation
9. TeenAchievement - Achievements and recognition badges
10. SummerReadingHelperAssignment - Summer reading helper program

Revision ID: tv001_add_teen_volunteer_program
Revises: threat_response_001
Create Date: 2026-02-05
"""

from typing import Sequence, Union
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import ARRAY, JSONB

revision: str = 'tv001_add_teen_volunteer_program'
down_revision: Union[str, None] = 'threat_response_001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create teen volunteer program tables."""

    # Create enums
    op.execute("""
        CREATE TYPE teenvolunteerstatus AS ENUM (
            'pending_approval', 'active', 'inactive', 'on_leave',
            'suspended', 'completed'
        )
    """)

    op.execute("""
        CREATE TYPE consentstatus AS ENUM (
            'pending', 'approved', 'declined', 'revoked'
        )
    """)

    op.execute("""
        CREATE TYPE taskdifficulty AS ENUM (
            'beginner', 'intermediate', 'advanced'
        )
    """)

    op.execute("""
        CREATE TYPE tasktype AS ENUM (
            'reading_helper', 'shelving', 'tech_support', 'event_assistant',
            'summer_reading', 'community_outreach', 'program_helper',
            'book_curation', 'mentoring', 'administrative'
        )
    """)

    op.execute("""
        CREATE TYPE mentorshipstatus AS ENUM (
            'pending_match', 'active', 'paused', 'completed', 'terminated'
        )
    """)

    op.execute("""
        CREATE TYPE achievementtype AS ENUM (
            'hours_milestone', 'task_completion', 'leadership',
            'community_impact', 'summer_reading_helper', 'mentorship',
            'college_prep', 'teen_board', 'special_event'
        )
    """)

    op.execute("""
        CREATE TYPE schoolverificationletterstatus AS ENUM (
            'pending', 'generated', 'sent', 'picked_up'
        )
    """)

    # TeenVolunteer table
    op.create_table(
        'teen_volunteers',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column('user_id', sa.Integer, sa.ForeignKey('users.id', ondelete='CASCADE'),
                  nullable=False, unique=True, index=True),
        sa.Column('status', sa.Enum('pending_approval', 'active', 'inactive', 'on_leave',
                                    'suspended', 'completed', name='teenvolunteerstatus'),
                  default='pending_approval', nullable=False),
        sa.Column('date_of_birth', sa.Date, nullable=False),
        sa.Column('age_at_registration', sa.Integer, nullable=False),
        sa.Column('school_name', sa.String(200)),
        sa.Column('school_district', sa.String(200)),
        sa.Column('grade_level', sa.String(20)),
        sa.Column('school_phone', sa.String(20)),
        sa.Column('guardian_name', sa.String(200), nullable=False),
        sa.Column('guardian_email', sa.String(255), nullable=False),
        sa.Column('guardian_phone', sa.String(20), nullable=False),
        sa.Column('guardian_relationship', sa.String(50)),
        sa.Column('emergency_contact_name', sa.String(200)),
        sa.Column('emergency_contact_phone', sa.String(20)),
        sa.Column('emergency_contact_relationship', sa.String(50)),
        sa.Column('has_health_restrictions', sa.Boolean, default=False),
        sa.Column('health_restrictions_notes', sa.Text),
        sa.Column('emergency_medical_info', sa.Text),
        sa.Column('insurance_provider', sa.String(200)),
        sa.Column('insurance_policy_number', sa.String(100)),
        sa.Column('background_check_completed', sa.Boolean, default=False),
        sa.Column('background_check_date', sa.Date),
        sa.Column('background_check_status', sa.String(50), default='pending'),
        sa.Column('training_completed', sa.Boolean, default=False),
        sa.Column('training_date', sa.Date),
        sa.Column('safety_acknowledgment', sa.Boolean, default=False),
        sa.Column('safety_acknowledgment_date', sa.DateTime(timezone=True)),
        sa.Column('interests', ARRAY(sa.String), default=[]),
        sa.Column('strengths', ARRAY(sa.String), default=[]),
        sa.Column('preferred_task_types', ARRAY(sa.String), default=[]),
        sa.Column('available_days', ARRAY(sa.String), default=[]),
        sa.Column('available_time_start', sa.String(10)),
        sa.Column('available_time_end', sa.String(10)),
        sa.Column('max_hours_per_week', sa.Integer, default=10),
        sa.Column('total_service_hours', sa.Float, default=0, nullable=False),
        sa.Column('total_verified_hours', sa.Float, default=0, nullable=False),
        sa.Column('total_tasks_completed', sa.Integer, default=0, nullable=False),
        sa.Column('approved_at', sa.DateTime(timezone=True)),
        sa.Column('approved_by_id', sa.Integer, sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('approval_notes', sa.Text),
        sa.Column('rejection_reason', sa.Text),
        sa.Column('current_recognition_level', sa.String(50), default='bronze'),
        sa.Column('total_achievements', sa.Integer, default=0),
        sa.Column('is_teen_board_member', sa.Boolean, default=False),
        sa.Column('last_active_at', sa.DateTime(timezone=True)),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(),
                  onupdate=sa.func.now()),
        sa.Index('ix_teen_volunteers_status_created', 'status', 'created_at'),
        sa.Index('ix_teen_volunteers_school', 'school_name', 'grade_level'),
    )

    # ParentGuardianConsent table
    op.create_table(
        'parent_guardian_consents',
        sa.Column('id', sa.Integer, primary_key=True),
        sa.Column('volunteer_id', sa.Integer, sa.ForeignKey('teen_volunteers.id', ondelete='CASCADE'),
                  nullable=False, unique=True),
        sa.Column('status', sa.Enum('pending', 'approved', 'declined', 'revoked',
                                    name='consentstatus'),
                  default='pending', nullable=False),
        sa.Column('consent_form_version', sa.String(50), nullable=False),
        sa.Column('consent_document_url', sa.Text),
        sa.Column('consent_signed_date', sa.DateTime(timezone=True)),
        sa.Column('consent_declined_date', sa.DateTime(timezone=True)),
        sa.Column('consent_revoked_date', sa.DateTime(timezone=True)),
        sa.Column('revocation_reason', sa.Text),
        sa.Column('approved_by_name', sa.String(200)),
        sa.Column('approved_by_email', sa.String(255)),
        sa.Column('approved_by_signature', sa.Text),
        sa.Column('acknowledges_health_risks', sa.Boolean, default=False),
        sa.Column('acknowledges_background_check', sa.Boolean, default=False),
        sa.Column('authorizes_transportation', sa.Boolean, default=False),
        sa.Column('authorizes_photo_use', sa.Boolean, default=False),
        sa.Column('authorizes_media_mention', sa.Boolean, default=False),
        sa.Column('special_restrictions', sa.Text),
        sa.Column('task_restrictions', ARRAY(sa.String), default=[]),
        sa.Column('time_restrictions', sa.Text),
        sa.Column('contact_frequency', sa.String(50), default='monthly'),
        sa.Column('preferred_contact_method', sa.String(50), default='email'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(),
                  onupdate=sa.func.now()),
    )

    # TeenVolunteerHourLog table
    op.create_table(
        'teen_volunteer_hour_logs',
        sa.Column('id', sa.Integer, primary_key=True),
        sa.Column('volunteer_id', sa.Integer, sa.ForeignKey('teen_volunteers.id', ondelete='CASCADE'),
                  nullable=False, index=True),
        sa.Column('service_date', sa.Date, nullable=False),
        sa.Column('hours', sa.Float, nullable=False),
        sa.Column('minutes', sa.Integer, default=0),
        sa.Column('task_id', sa.Integer, sa.ForeignKey('teen_volunteer_tasks.id', ondelete='SET NULL')),
        sa.Column('task_type', sa.Enum('reading_helper', 'shelving', 'tech_support', 'event_assistant',
                                       'summer_reading', 'community_outreach', 'program_helper',
                                       'book_curation', 'mentoring', 'administrative', name='tasktype'),
                  nullable=False),
        sa.Column('task_description', sa.Text),
        sa.Column('branch_id', sa.Integer, sa.ForeignKey('branches.id', ondelete='SET NULL')),
        sa.Column('location_notes', sa.Text),
        sa.Column('items_shelved', sa.Integer, default=0),
        sa.Column('programs_assisted', sa.Integer, default=0),
        sa.Column('patrons_helped', sa.Integer, default=0),
        sa.Column('books_cataloged', sa.Integer, default=0),
        sa.Column('verified', sa.Boolean, default=False),
        sa.Column('verified_by_id', sa.Integer, sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('verified_at', sa.DateTime(timezone=True)),
        sa.Column('verification_notes', sa.Text),
        sa.Column('supervised_by_id', sa.Integer, sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('volunteer_notes', sa.Text),
        sa.Column('staff_notes', sa.Text),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(),
                  onupdate=sa.func.now()),
        sa.Index('ix_teen_volunteer_hours_volunteer_date', 'volunteer_id', 'service_date'),
        sa.Index('ix_teen_volunteer_hours_verified', 'verified', 'verified_by_id'),
    )

    # TeenVolunteerTask table
    op.create_table(
        'teen_volunteer_tasks',
        sa.Column('id', sa.Integer, primary_key=True),
        sa.Column('volunteer_id', sa.Integer, sa.ForeignKey('teen_volunteers.id', ondelete='CASCADE'),
                  nullable=False, index=True),
        sa.Column('title', sa.String(200), nullable=False),
        sa.Column('description', sa.Text, nullable=False),
        sa.Column('task_type', sa.Enum('reading_helper', 'shelving', 'tech_support', 'event_assistant',
                                       'summer_reading', 'community_outreach', 'program_helper',
                                       'book_curation', 'mentoring', 'administrative', name='tasktype'),
                  nullable=False),
        sa.Column('difficulty', sa.Enum('beginner', 'intermediate', 'advanced', name='taskdifficulty'),
                  default='beginner', nullable=False),
        sa.Column('min_age_required', sa.Integer, default=13),
        sa.Column('max_age_recommended', sa.Integer),
        sa.Column('requires_background_check', sa.Boolean, default=False),
        sa.Column('requires_training', sa.Boolean, default=False),
        sa.Column('estimated_hours', sa.Float, nullable=False),
        sa.Column('skills_required', ARRAY(sa.String), default=[]),
        sa.Column('equipment_needed', ARRAY(sa.String), default=[]),
        sa.Column('supervision_level', sa.String(50), default='standard'),
        sa.Column('hazards', sa.Text),
        sa.Column('safety_precautions', sa.Text),
        sa.Column('requires_parental_approval', sa.Boolean, default=False),
        sa.Column('assigned_date', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('assigned_by_id', sa.Integer, sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('due_date', sa.Date),
        sa.Column('completed_date', sa.DateTime(timezone=True)),
        sa.Column('status', sa.String(50), default='assigned'),
        sa.Column('volunteer_feedback', sa.Text),
        sa.Column('staff_feedback', sa.Text),
        sa.Column('difficulty_rating', sa.Integer),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(),
                  onupdate=sa.func.now()),
        sa.Index('ix_teen_volunteer_tasks_status', 'status', 'assigned_date'),
        sa.Index('ix_teen_volunteer_tasks_difficulty', 'difficulty', 'min_age_required'),
    )

    # SchoolVerificationLetter table
    op.create_table(
        'school_verification_letters',
        sa.Column('id', sa.Integer, primary_key=True),
        sa.Column('volunteer_id', sa.Integer, sa.ForeignKey('teen_volunteers.id', ondelete='CASCADE'),
                  nullable=False, index=True),
        sa.Column('request_date', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('requested_by_id', sa.Integer, sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('service_period_start', sa.Date, nullable=False),
        sa.Column('service_period_end', sa.Date, nullable=False),
        sa.Column('total_service_hours', sa.Float, nullable=False),
        sa.Column('status', sa.Enum('pending', 'generated', 'sent', 'picked_up',
                                    name='schoolverificationletterstatus'),
                  default='pending', nullable=False),
        sa.Column('letter_template', sa.String(100)),
        sa.Column('generated_date', sa.DateTime(timezone=True)),
        sa.Column('letter_text', sa.Text),
        sa.Column('letter_format', sa.String(20), default='pdf'),
        sa.Column('sent_to_school', sa.Boolean, default=False),
        sa.Column('sent_date', sa.DateTime(timezone=True)),
        sa.Column('school_email', sa.String(255)),
        sa.Column('school_contact_person', sa.String(200)),
        sa.Column('school_phone', sa.String(20)),
        sa.Column('picked_up_date', sa.DateTime(timezone=True)),
        sa.Column('picked_up_by_id', sa.Integer, sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('signed_by_id', sa.Integer, sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('signed_date', sa.DateTime(timezone=True)),
        sa.Column('special_notes', sa.Text),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(),
                  onupdate=sa.func.now()),
        sa.Index('ix_school_verification_letters_status', 'status', 'request_date'),
        sa.Index('ix_school_verification_letters_volunteer', 'volunteer_id', 'service_period_start'),
    )

    # MentorshipPairing table
    op.create_table(
        'mentorship_pairings',
        sa.Column('id', sa.Integer, primary_key=True),
        sa.Column('mentor_id', sa.Integer, sa.ForeignKey('teen_volunteers.id', ondelete='CASCADE'),
                  nullable=False, index=True),
        sa.Column('mentee_id', sa.Integer, sa.ForeignKey('teen_volunteers.id', ondelete='CASCADE'),
                  nullable=False, index=True),
        sa.Column('status', sa.Enum('pending_match', 'active', 'paused', 'completed', 'terminated',
                                    name='mentorshipstatus'),
                  default='pending_match', nullable=False),
        sa.Column('paired_date', sa.DateTime(timezone=True)),
        sa.Column('paired_by_id', sa.Integer, sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('pairing_reason', sa.Text),
        sa.Column('goals', ARRAY(sa.String), default=[]),
        sa.Column('expected_duration', sa.String(50)),
        sa.Column('focus_areas', ARRAY(sa.String), default=[]),
        sa.Column('meeting_frequency', sa.String(50), default='weekly'),
        sa.Column('preferred_meeting_time', sa.String(10)),
        sa.Column('meeting_location', sa.String(200)),
        sa.Column('completed_date', sa.DateTime(timezone=True)),
        sa.Column('completion_reason', sa.Text),
        sa.Column('mentor_feedback', sa.Text),
        sa.Column('mentee_feedback', sa.Text),
        sa.Column('notes', sa.Text),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(),
                  onupdate=sa.func.now()),
        sa.Index('ix_mentorship_pairings_status', 'status', 'paired_date'),
        sa.Index('ix_mentorship_pairings_pair', 'mentor_id', 'mentee_id'),
        sa.UniqueConstraint('mentor_id', 'mentee_id', name='uq_mentorship_pair'),
    )

    # CollegeApplicationSupport table
    op.create_table(
        'college_application_support',
        sa.Column('id', sa.Integer, primary_key=True),
        sa.Column('volunteer_id', sa.Integer, sa.ForeignKey('teen_volunteers.id', ondelete='CASCADE'),
                  nullable=False, unique=True),
        sa.Column('has_letter_of_recommendation', sa.Boolean, default=False),
        sa.Column('letter_of_recommendation_date', sa.DateTime(timezone=True)),
        sa.Column('letter_of_recommendation_written_by_id', sa.Integer,
                  sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('certified_hours', sa.Float, default=0),
        sa.Column('total_service_value', sa.Float),
        sa.Column('community_service_essay_started', sa.Boolean, default=False),
        sa.Column('essay_feedback_provided', sa.Boolean, default=False),
        sa.Column('essay_feedback_date', sa.DateTime(timezone=True)),
        sa.Column('interview_prep_completed', sa.Boolean, default=False),
        sa.Column('interview_prep_sessions', sa.Integer, default=0),
        sa.Column('leadership_summary', sa.Text),
        sa.Column('impact_statement', sa.Text),
        sa.Column('college_counselor_contacted', sa.Boolean, default=False),
        sa.Column('college_counselor_name', sa.String(200)),
        sa.Column('college_counselor_email', sa.String(255)),
        sa.Column('target_colleges', ARRAY(sa.String), default=[]),
        sa.Column('college_interests', ARRAY(sa.String), default=[]),
        sa.Column('notes', sa.Text),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(),
                  onupdate=sa.func.now()),
        sa.Index('ix_college_application_support_updated', 'updated_at'),
    )

    # TeenAdvisoryBoardMember table
    op.create_table(
        'teen_advisory_board_members',
        sa.Column('id', sa.Integer, primary_key=True),
        sa.Column('volunteer_id', sa.Integer, sa.ForeignKey('teen_volunteers.id', ondelete='CASCADE'),
                  nullable=False, unique=True, index=True),
        sa.Column('joined_date', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('term_start', sa.Date, nullable=False),
        sa.Column('term_end', sa.Date),
        sa.Column('position', sa.String(100)),
        sa.Column('total_meetings_attended', sa.Integer, default=0),
        sa.Column('total_meetings_held', sa.Integer, default=0),
        sa.Column('attendance_percentage', sa.Float, default=0),
        sa.Column('initiatives_proposed', sa.Integer, default=0),
        sa.Column('initiatives_approved', sa.Integer, default=0),
        sa.Column('projects_led', ARRAY(sa.String), default=[]),
        sa.Column('has_voting_rights', sa.Boolean, default=True),
        sa.Column('votes_cast', sa.Integer, default=0),
        sa.Column('is_active', sa.Boolean, default=True),
        sa.Column('left_date', sa.DateTime(timezone=True)),
        sa.Column('left_reason', sa.Text),
        sa.Column('performance_notes', sa.Text),
        sa.Column('leadership_rating', sa.Integer),
        sa.Column('contribution_impact', sa.Text),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(),
                  onupdate=sa.func.now()),
        sa.Index('ix_teen_advisory_board_members_active', 'is_active', 'joined_date'),
        sa.Index('ix_teen_advisory_board_members_term', 'term_start', 'term_end'),
    )

    # TeenAchievement table
    op.create_table(
        'teen_achievements',
        sa.Column('id', sa.Integer, primary_key=True),
        sa.Column('volunteer_id', sa.Integer, sa.ForeignKey('teen_volunteers.id', ondelete='CASCADE'),
                  nullable=False, index=True),
        sa.Column('achievement_type', sa.Enum('hours_milestone', 'task_completion', 'leadership',
                                              'community_impact', 'summer_reading_helper', 'mentorship',
                                              'college_prep', 'teen_board', 'special_event',
                                              name='achievementtype'),
                  nullable=False),
        sa.Column('title', sa.String(200), nullable=False),
        sa.Column('description', sa.Text, nullable=False),
        sa.Column('badge_icon_url', sa.Text),
        sa.Column('criteria_met', sa.Text),
        sa.Column('earned_date', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('earned_by_trigger', sa.String(200)),
        sa.Column('is_public', sa.Boolean, default=True),
        sa.Column('recognition_level', sa.String(50)),
        sa.Column('display_order', sa.Integer),
        sa.Column('milestone_number', sa.Integer),
        sa.Column('associated_hours', sa.Float),
        sa.Column('promoted_on_social', sa.Boolean, default=False),
        sa.Column('promoted_date', sa.DateTime(timezone=True)),
        sa.Column('featured_in_newsletter', sa.Boolean, default=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Index('ix_teen_achievements_volunteer_type', 'volunteer_id', 'achievement_type'),
        sa.Index('ix_teen_achievements_earned_date', 'earned_date'),
    )

    # SummerReadingHelperAssignment table
    op.create_table(
        'summer_reading_helper_assignments',
        sa.Column('id', sa.Integer, primary_key=True),
        sa.Column('volunteer_id', sa.Integer, sa.ForeignKey('teen_volunteers.id', ondelete='CASCADE'),
                  nullable=False, index=True),
        sa.Column('summer_year', sa.Integer, nullable=False),
        sa.Column('assignment_date', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('assigned_by_id', sa.Integer, sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('responsibilities', ARRAY(sa.String), default=[]),
        sa.Column('age_groups_assigned', ARRAY(sa.String), default=[]),
        sa.Column('branch_assignments', ARRAY(sa.Integer), default=[]),
        sa.Column('kickoff_attended', sa.Boolean, default=False),
        sa.Column('final_event_attended', sa.Boolean, default=False),
        sa.Column('total_hours', sa.Float, default=0),
        sa.Column('children_helped', sa.Integer, default=0),
        sa.Column('sessions_led', sa.Integer, default=0),
        sa.Column('program_rating', sa.Integer),
        sa.Column('children_feedback_positive', sa.Integer, default=0),
        sa.Column('parent_feedback', sa.Text),
        sa.Column('staff_evaluation', sa.Text),
        sa.Column('status', sa.String(50), default='assigned'),
        sa.Column('completion_date', sa.DateTime(timezone=True)),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(),
                  onupdate=sa.func.now()),
        sa.Index('ix_summer_reading_assignments_year', 'summer_year', 'status'),
        sa.Index('ix_summer_reading_assignments_volunteer', 'volunteer_id', 'summer_year'),
    )


def downgrade() -> None:
    """Drop teen volunteer program tables."""
    op.drop_table('summer_reading_helper_assignments')
    op.drop_table('teen_achievements')
    op.drop_table('teen_advisory_board_members')
    op.drop_table('college_application_support')
    op.drop_table('mentorship_pairings')
    op.drop_table('school_verification_letters')
    op.drop_table('teen_volunteer_tasks')
    op.drop_table('teen_volunteer_hour_logs')
    op.drop_table('parent_guardian_consents')
    op.drop_table('teen_volunteers')

    # Drop enums
    op.execute("DROP TYPE IF EXISTS achievementtype")
    op.execute("DROP TYPE IF EXISTS schoolverificationletterstatus")
    op.execute("DROP TYPE IF EXISTS mentorshipstatus")
    op.execute("DROP TYPE IF EXISTS tasktype")
    op.execute("DROP TYPE IF EXISTS taskdifficulty")
    op.execute("DROP TYPE IF EXISTS consentstatus")
    op.execute("DROP TYPE IF EXISTS teenvolunteerstatus")
