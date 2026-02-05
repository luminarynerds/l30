"""Add comprehensive volunteer management system

This migration adds a complete volunteer management system with:
1. Core volunteer profiles with roles and categories
2. Volunteer applications and onboarding workflow
3. Background check tracking with status and expiration
4. Training completion records with renewal tracking
5. Availability preferences and scheduling constraints
6. Volunteer shifts and shift sign-up system
7. Volunteer skills and skill-matching to opportunities
8. Hour logging with verification and approval workflow
9. Recognition milestones (100 hours!) and awards
10. Communication tools for volunteer notifications
11. Reference letter generation for volunteers
12. Appreciation tracking for recognition and gifts

Revision ID: vm001_add_comprehensive_volunteer_management
Revises: pse001
Create Date: 2026-02-05 18:00:00.000000

"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision = 'vm001_add_comprehensive_volunteer_management'
down_revision = 'pse001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Create volunteer management tables"""

    # ========================================================================
    # Create Enum Types
    # ========================================================================

    # VolunteerApplicationStatus
    op.execute(
        """CREATE TYPE volunteerapplicationstatus AS ENUM (
            'draft',
            'submitted',
            'under_review',
            'approved',
            'denied',
            'withdrawn'
        )"""
    )

    # VolunteerRoleCategory
    op.execute(
        """CREATE TYPE volunteerrolecategory AS ENUM (
            'delivery',
            'programming',
            'tech_support',
            'shelving',
            'reader_advisory',
            'administrative',
            'patron_services',
            'community_outreach',
            'cataloging',
            'makerspace',
            'other'
        )"""
    )

    # VolunteerStatus
    op.execute(
        """CREATE TYPE volunteerstatus AS ENUM (
            'pending_background',
            'pending_training',
            'active',
            'inactive',
            'on_leave',
            'suspended',
            'terminated'
        )"""
    )

    # BackgroundCheckStatus
    op.execute(
        """CREATE TYPE backgroundcheckstatus AS ENUM (
            'not_started',
            'in_progress',
            'clear',
            'issues',
            'expired',
            'denied'
        )"""
    )

    # TrainingStatus
    op.execute(
        """CREATE TYPE trainingstatus AS ENUM (
            'not_started',
            'in_progress',
            'completed',
            'overdue',
            'expired'
        )"""
    )

    # AvailabilityType
    op.execute(
        """CREATE TYPE availabilitytype AS ENUM (
            'specific_days',
            'flexible',
            'weekend_only',
            'weekday_only',
            'on_call'
        )"""
    )

    # ShiftSignupStatus
    op.execute(
        """CREATE TYPE shiftsignupstatus AS ENUM (
            'confirmed',
            'pending',
            'cancelled',
            'completed',
            'no_show'
        )"""
    )

    # HourLogStatus
    op.execute(
        """CREATE TYPE hourlogstatus AS ENUM (
            'pending',
            'submitted',
            'verified',
            'rejected'
        )"""
    )

    # MilestoneType
    op.execute(
        """CREATE TYPE milestonetype AS ENUM (
            'hours_25',
            'hours_50',
            'hours_100',
            'hours_250',
            'hours_500',
            'hours_1000',
            'shifts_10',
            'shifts_50',
            'years_1',
            'years_5'
        )"""
    )

    # CommunicationType
    op.execute(
        """CREATE TYPE communicationtype AS ENUM (
            'email',
            'sms',
            'phone',
            'in_app',
            'mail'
        )"""
    )

    # AppreciationType
    op.execute(
        """CREATE TYPE appreciationtype AS ENUM (
            'thank_you_email',
            'certificate',
            'badge',
            'award',
            'public_recognition',
            'gift',
            'event_invitation'
        )"""
    )

    # ========================================================================
    # Core Volunteer Profile Table
    # ========================================================================

    op.create_table(
        'volunteers',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('pending_background', 'pending_training', 'active', 'inactive', 'on_leave', 'suspended', 'terminated', name='volunteerstatus', create_type=False), nullable=False),
        sa.Column('primary_role_category', sa.Enum('delivery', 'programming', 'tech_support', 'shelving', 'reader_advisory', 'administrative', 'patron_services', 'community_outreach', 'cataloging', 'makerspace', 'other', name='volunteerrolecategory', create_type=False), nullable=False),
        sa.Column('secondary_role_categories', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('phone', sa.String(20), nullable=False),
        sa.Column('emergency_contact_name', sa.String(200)),
        sa.Column('emergency_contact_phone', sa.String(20)),
        sa.Column('emergency_contact_relationship', sa.String(100)),
        sa.Column('preferred_frequency', sa.String(50)),
        sa.Column('max_hours_per_week', sa.Integer(), nullable=False),
        sa.Column('start_date', sa.Date()),
        sa.Column('expected_end_date', sa.Date()),
        sa.Column('total_hours', sa.Float(), nullable=False),
        sa.Column('total_shifts', sa.Integer(), nullable=False),
        sa.Column('last_active_at', sa.DateTime(timezone=True)),
        sa.Column('driving_required', sa.Boolean(), nullable=False),
        sa.Column('has_vehicle', sa.Boolean(), nullable=False),
        sa.Column('background_check_required', sa.Boolean(), nullable=False),
        sa.Column('approved_at', sa.DateTime(timezone=True)),
        sa.Column('approved_by_id', sa.Integer()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['approved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_volunteers_status', 'status'),
        sa.Index('ix_volunteers_primary_role', 'primary_role_category'),
    )

    # ========================================================================
    # Volunteer Application and Onboarding
    # ========================================================================

    op.create_table(
        'volunteer_applications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('draft', 'submitted', 'under_review', 'approved', 'denied', 'withdrawn', name='volunteerapplicationstatus', create_type=False), nullable=False),
        sa.Column('preferred_roles', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('why_volunteer', sa.Text(), nullable=False),
        sa.Column('previous_volunteer_experience', sa.Text()),
        sa.Column('preferred_days', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('availability_hours_per_week', sa.Integer(), nullable=False),
        sa.Column('volunteer_start_date', sa.Date()),
        sa.Column('expected_duration_months', sa.Integer()),
        sa.Column('can_drive', sa.Boolean(), nullable=False),
        sa.Column('has_vehicle', sa.Boolean(), nullable=False),
        sa.Column('background_check_consent', sa.Boolean(), nullable=False),
        sa.Column('references_provided', sa.Boolean(), nullable=False),
        sa.Column('submitted_at', sa.DateTime(timezone=True)),
        sa.Column('reviewed_by_id', sa.Integer()),
        sa.Column('reviewed_at', sa.DateTime(timezone=True)),
        sa.Column('review_notes', sa.Text()),
        sa.Column('denial_reason', sa.Text()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['reviewed_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_volunteer_applications_status', 'status'),
        sa.Index('ix_volunteer_applications_submitted', 'submitted_at'),
    )

    op.create_table(
        'volunteer_references',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('application_id', sa.Integer(), nullable=False),
        sa.Column('reference_name', sa.String(200), nullable=False),
        sa.Column('reference_relationship', sa.String(100), nullable=False),
        sa.Column('reference_email', sa.String(255), nullable=False),
        sa.Column('reference_phone', sa.String(20)),
        sa.Column('invited_at', sa.DateTime(timezone=True)),
        sa.Column('responded_at', sa.DateTime(timezone=True)),
        sa.Column('response_content', sa.Text()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['application_id'], ['volunteer_applications.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_volunteer_references_application', 'application_id'),
    )

    # ========================================================================
    # Background Check Tracking
    # ========================================================================

    op.create_table(
        'background_checks',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('volunteer_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('not_started', 'in_progress', 'clear', 'issues', 'expired', 'denied', name='backgroundcheckstatus', create_type=False), nullable=False),
        sa.Column('check_type', sa.String(100), nullable=False),
        sa.Column('initiated_at', sa.DateTime(timezone=True)),
        sa.Column('completed_at', sa.DateTime(timezone=True)),
        sa.Column('expires_at', sa.Date()),
        sa.Column('provider_name', sa.String(255)),
        sa.Column('provider_reference_id', sa.String(255)),
        sa.Column('result_summary', sa.String(50)),
        sa.Column('issues_found', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('issues_description', sa.Text()),
        sa.Column('clearance_notes', sa.Text()),
        sa.Column('approved_by_id', sa.Integer()),
        sa.Column('approved_at', sa.DateTime(timezone=True)),
        sa.Column('approval_notes', sa.Text()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['volunteer_id'], ['volunteers.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['approved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('volunteer_id', name='uq_background_check_volunteer'),
        sa.Index('ix_background_checks_status', 'status'),
        sa.Index('ix_background_checks_expires', 'expires_at'),
    )

    # ========================================================================
    # Training Completion Records
    # ========================================================================

    op.create_table(
        'training_types',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False),
        sa.Column('description', sa.Text()),
        sa.Column('required_for_roles', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('duration_hours', sa.Float(), nullable=False),
        sa.Column('recurrence_months', sa.Integer()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name', name='uq_training_type_name'),
    )

    op.create_table(
        'training_records',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('volunteer_id', sa.Integer(), nullable=False),
        sa.Column('training_type_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('not_started', 'in_progress', 'completed', 'overdue', 'expired', name='trainingstatus', create_type=False), nullable=False),
        sa.Column('assigned_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('started_at', sa.DateTime(timezone=True)),
        sa.Column('completed_at', sa.DateTime(timezone=True)),
        sa.Column('due_at', sa.DateTime(timezone=True)),
        sa.Column('expires_at', sa.Date()),
        sa.Column('trainer_id', sa.Integer()),
        sa.Column('completion_notes', sa.Text()),
        sa.Column('score', sa.Float()),
        sa.Column('renewal_required', sa.Boolean(), nullable=False),
        sa.Column('last_renewal_date', sa.Date()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['volunteer_id'], ['volunteers.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['training_type_id'], ['training_types.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['trainer_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('volunteer_id', 'training_type_id', name='uq_volunteer_training'),
        sa.Index('ix_training_records_status', 'status'),
        sa.Index('ix_training_records_expires', 'expires_at'),
    )

    # ========================================================================
    # Availability Preferences
    # ========================================================================

    op.create_table(
        'availability_preferences',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('volunteer_id', sa.Integer(), nullable=False),
        sa.Column('availability_type', sa.Enum('specific_days', 'flexible', 'weekend_only', 'weekday_only', 'on_call', name='availabilitytype', create_type=False), nullable=False),
        sa.Column('available_days', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('available_time_start', sa.String(10)),
        sa.Column('available_time_end', sa.String(10)),
        sa.Column('max_hours_per_week', sa.Integer(), nullable=False),
        sa.Column('max_hours_per_session', sa.Integer()),
        sa.Column('min_hours_per_session', sa.Float(), nullable=False),
        sa.Column('preferred_locations', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('willing_to_travel', sa.Boolean(), nullable=False),
        sa.Column('max_travel_distance_miles', sa.Integer()),
        sa.Column('prefers_recurring_shifts', sa.Boolean(), nullable=False),
        sa.Column('prefers_flexible_shifts', sa.Boolean(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['volunteer_id'], ['volunteers.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('volunteer_id', name='uq_availability_preference_volunteer'),
    )

    # ========================================================================
    # Volunteer Shifts and Sign-up
    # ========================================================================

    op.create_table(
        'volunteer_shifts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('description', sa.Text()),
        sa.Column('role_category', sa.Enum('delivery', 'programming', 'tech_support', 'shelving', 'reader_advisory', 'administrative', 'patron_services', 'community_outreach', 'cataloging', 'makerspace', 'other', name='volunteerrolecategory', create_type=False), nullable=False),
        sa.Column('shift_date', sa.Date(), nullable=False),
        sa.Column('start_time', sa.String(10), nullable=False),
        sa.Column('end_time', sa.String(10), nullable=False),
        sa.Column('duration_hours', sa.Float(), nullable=False),
        sa.Column('location', sa.String(255)),
        sa.Column('location_address', sa.Text()),
        sa.Column('volunteers_needed', sa.Integer(), nullable=False),
        sa.Column('volunteers_signed_up', sa.Integer(), nullable=False),
        sa.Column('required_training', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('required_skills', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('is_recurring', sa.Boolean(), nullable=False),
        sa.Column('recurring_pattern', sa.String(50)),
        sa.Column('created_by_id', sa.Integer()),
        sa.Column('notes', sa.Text()),
        sa.Column('cancelled', sa.Boolean(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_volunteer_shifts_date', 'shift_date'),
        sa.Index('ix_volunteer_shifts_role', 'role_category'),
    )

    op.create_table(
        'shift_signups',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('shift_id', sa.Integer(), nullable=False),
        sa.Column('volunteer_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('confirmed', 'pending', 'cancelled', 'completed', 'no_show', name='shiftsignupstatus', create_type=False), nullable=False),
        sa.Column('signed_up_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('confirmed_at', sa.DateTime(timezone=True)),
        sa.Column('cancelled_at', sa.DateTime(timezone=True)),
        sa.Column('checked_in_at', sa.DateTime(timezone=True)),
        sa.Column('checked_out_at', sa.DateTime(timezone=True)),
        sa.Column('actual_hours', sa.Float()),
        sa.Column('completed_at', sa.DateTime(timezone=True)),
        sa.Column('cancellation_reason', sa.Text()),
        sa.Column('staff_notes', sa.Text()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['shift_id'], ['volunteer_shifts.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['volunteer_id'], ['volunteers.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('shift_id', 'volunteer_id', name='uq_shift_volunteer'),
        sa.Index('ix_shift_signups_volunteer', 'volunteer_id'),
        sa.Index('ix_shift_signups_status', 'status'),
    )

    # ========================================================================
    # Skills and Skill Matching
    # ========================================================================

    op.create_table(
        'volunteer_skills',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('volunteer_id', sa.Integer(), nullable=False),
        sa.Column('skill_name', sa.String(255), nullable=False),
        sa.Column('proficiency_level', sa.String(50), nullable=False),
        sa.Column('years_of_experience', sa.Float()),
        sa.Column('description', sa.Text()),
        sa.Column('verified', sa.Boolean(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['volunteer_id'], ['volunteers.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('volunteer_id', 'skill_name', name='uq_volunteer_skill'),
    )

    op.create_table(
        'skill_opportunities',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('description', sa.Text()),
        sa.Column('role_category', sa.Enum('delivery', 'programming', 'tech_support', 'shelving', 'reader_advisory', 'administrative', 'patron_services', 'community_outreach', 'cataloging', 'makerspace', 'other', name='volunteerrolecategory', create_type=False), nullable=False),
        sa.Column('required_skills', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('preferred_skills', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('minimum_proficiency_level', sa.String(50), nullable=False),
        sa.Column('start_date', sa.Date()),
        sa.Column('end_date', sa.Date()),
        sa.Column('ideal_commitment_hours', sa.Integer()),
        sa.Column('active', sa.Boolean(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )

    op.create_table(
        'skill_matches',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('volunteer_id', sa.Integer(), nullable=False),
        sa.Column('opportunity_id', sa.Integer(), nullable=False),
        sa.Column('match_score', sa.Float(), nullable=False),
        sa.Column('matched_skills', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('missing_skills', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('interested', sa.Boolean(), nullable=False),
        sa.Column('interested_at', sa.DateTime(timezone=True)),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['volunteer_id'], ['volunteers.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['opportunity_id'], ['skill_opportunities.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('volunteer_id', 'opportunity_id', name='uq_skill_match'),
    )

    # ========================================================================
    # Hour Logging and Verification
    # ========================================================================

    op.create_table(
        'volunteer_hour_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('volunteer_id', sa.Integer(), nullable=False),
        sa.Column('shift_signup_id', sa.Integer()),
        sa.Column('log_date', sa.Date(), nullable=False),
        sa.Column('hours', sa.Float(), nullable=False),
        sa.Column('activity_type', sa.String(100), nullable=False),
        sa.Column('status', sa.Enum('pending', 'submitted', 'verified', 'rejected', name='hourlogstatus', create_type=False), nullable=False),
        sa.Column('description', sa.Text()),
        sa.Column('submitted_by_volunteer_at', sa.DateTime(timezone=True)),
        sa.Column('verified_by_id', sa.Integer()),
        sa.Column('verified_at', sa.DateTime(timezone=True)),
        sa.Column('verification_notes', sa.Text()),
        sa.Column('rejected_reason', sa.Text()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.ForeignKeyConstraint(['volunteer_id'], ['volunteers.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['shift_signup_id'], ['shift_signups.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['verified_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_volunteer_hour_logs_volunteer_date', 'volunteer_id', 'log_date'),
        sa.Index('ix_volunteer_hour_logs_status', 'status'),
    )

    # ========================================================================
    # Recognition and Milestones
    # ========================================================================

    op.create_table(
        'volunteer_milestones',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('volunteer_id', sa.Integer(), nullable=False),
        sa.Column('milestone_type', sa.Enum('hours_25', 'hours_50', 'hours_100', 'hours_250', 'hours_500', 'hours_1000', 'shifts_10', 'shifts_50', 'years_1', 'years_5', name='milestonetype', create_type=False), nullable=False),
        sa.Column('achieved_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('achievement_value', sa.Float()),
        sa.Column('celebration_message', sa.Text()),
        sa.Column('staff_recognition', sa.Text()),
        sa.Column('public_recognition', sa.Boolean(), nullable=False),
        sa.Column('featured_on_social_media', sa.Boolean(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['volunteer_id'], ['volunteers.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_volunteer_milestones_volunteer_type', 'volunteer_id', 'milestone_type'),
    )

    op.create_table(
        'recognition_awards',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('volunteer_id', sa.Integer(), nullable=False),
        sa.Column('award_name', sa.String(255), nullable=False),
        sa.Column('award_type', sa.Enum('thank_you_email', 'certificate', 'badge', 'award', 'public_recognition', 'gift', 'event_invitation', name='appreciationtype', create_type=False), nullable=False),
        sa.Column('description', sa.Text()),
        sa.Column('reason', sa.Text(), nullable=False),
        sa.Column('awarded_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('awarded_by_id', sa.Integer()),
        sa.Column('presentation_details', sa.Text()),
        sa.Column('public_announcement', sa.Boolean(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['volunteer_id'], ['volunteers.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['awarded_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )

    # ========================================================================
    # Communication Tools
    # ========================================================================

    op.create_table(
        'volunteer_communications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('volunteer_id', sa.Integer(), nullable=False),
        sa.Column('subject', sa.String(500), nullable=False),
        sa.Column('message_body', sa.Text(), nullable=False),
        sa.Column('communication_type', sa.Enum('email', 'sms', 'phone', 'in_app', 'mail', name='communicationtype', create_type=False), nullable=False),
        sa.Column('sent_by_id', sa.Integer()),
        sa.Column('sent_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('read_at', sa.DateTime(timezone=True)),
        sa.Column('category', sa.String(100)),
        sa.Column('response_required', sa.Boolean(), nullable=False),
        sa.Column('responded_at', sa.DateTime(timezone=True)),
        sa.Column('response_content', sa.Text()),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['volunteer_id'], ['volunteers.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['sent_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_volunteer_communications_volunteer_type', 'volunteer_id', 'communication_type'),
    )

    # ========================================================================
    # Reference Letter Generation
    # ========================================================================

    op.create_table(
        'reference_letters',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('volunteer_id', sa.Integer(), nullable=False),
        sa.Column('purpose', sa.String(255), nullable=False),
        sa.Column('recipient_name', sa.String(255)),
        sa.Column('recipient_organization', sa.String(255)),
        sa.Column('letter_title', sa.String(500), nullable=False),
        sa.Column('letter_body', sa.Text(), nullable=False),
        sa.Column('volunteer_total_hours', sa.Float(), nullable=False),
        sa.Column('volunteer_years_of_service', sa.Float(), nullable=False),
        sa.Column('volunteer_roles', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('key_achievements', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('generated_by_id', sa.Integer()),
        sa.Column('generated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('approved_by_id', sa.Integer()),
        sa.Column('approved_at', sa.DateTime(timezone=True)),
        sa.Column('shared_with_volunteer_at', sa.DateTime(timezone=True)),
        sa.Column('sent_to_recipient_at', sa.DateTime(timezone=True)),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['volunteer_id'], ['volunteers.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['generated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['approved_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_reference_letters_volunteer', 'volunteer_id'),
    )

    # ========================================================================
    # Volunteer Appreciation Tracking
    # ========================================================================

    op.create_table(
        'appreciation_records',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('volunteer_id', sa.Integer(), nullable=False),
        sa.Column('appreciation_type', sa.Enum('thank_you_email', 'certificate', 'badge', 'award', 'public_recognition', 'gift', 'event_invitation', name='appreciationtype', create_type=False), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('reason', sa.Text()),
        sa.Column('occasion', sa.String(255)),
        sa.Column('occasion_date', sa.Date()),
        sa.Column('given_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('given_by_id', sa.Integer()),
        sa.Column('made_public', sa.Boolean(), nullable=False),
        sa.Column('public_announcement_date', sa.Date()),
        sa.Column('gift_description', sa.Text()),
        sa.Column('certificate_title', sa.String(255)),
        sa.Column('badge_name', sa.String(255)),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['volunteer_id'], ['volunteers.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['given_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.Index('ix_appreciation_records_volunteer_type', 'volunteer_id', 'appreciation_type'),
        sa.Index('ix_appreciation_records_given_at', 'given_at'),
    )


def downgrade() -> None:
    """Drop volunteer management tables"""

    # Drop tables in reverse order of dependencies
    op.drop_table('appreciation_records')
    op.drop_table('reference_letters')
    op.drop_table('volunteer_communications')
    op.drop_table('recognition_awards')
    op.drop_table('volunteer_milestones')
    op.drop_table('volunteer_hour_logs')
    op.drop_table('skill_matches')
    op.drop_table('skill_opportunities')
    op.drop_table('volunteer_skills')
    op.drop_table('shift_signups')
    op.drop_table('volunteer_shifts')
    op.drop_table('availability_preferences')
    op.drop_table('training_records')
    op.drop_table('training_types')
    op.drop_table('background_checks')
    op.drop_table('volunteer_references')
    op.drop_table('volunteer_applications')
    op.drop_table('volunteers')

    # Drop enums
    op.execute("DROP TYPE IF EXISTS volunteerapplicationstatus")
    op.execute("DROP TYPE IF EXISTS volunteerrolecategory")
    op.execute("DROP TYPE IF EXISTS volunteerstatus")
    op.execute("DROP TYPE IF EXISTS backgroundcheckstatus")
    op.execute("DROP TYPE IF EXISTS trainingstatus")
    op.execute("DROP TYPE IF EXISTS availabilitytype")
    op.execute("DROP TYPE IF EXISTS shiftsignupstatus")
    op.execute("DROP TYPE IF EXISTS hourlogstatus")
    op.execute("DROP TYPE IF EXISTS milestonetype")
    op.execute("DROP TYPE IF EXISTS communicationtype")
    op.execute("DROP TYPE IF EXISTS appreciationtype")
