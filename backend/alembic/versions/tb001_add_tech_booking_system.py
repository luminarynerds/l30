"""Add technology assistance booking system

This migration adds support for technology assistance one-on-one bookings:
1. tech_assistance_staff table - staff expertise and availability
2. tech_assistance_bookings table - individual tech help appointments
3. tech_session_notes table - session notes for continuity
4. tech_follow_up_bookings table - follow-up session planning
5. tech_resource_handouts table - resource materials for patrons
6. tech_skill_impact table - impact tracking for skills learned
7. tech_volunteer_tutors table - volunteer tutor coordination

Revision ID: tb001
Revises: wrm001
Create Date: 2026-02-05 17:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'tb001'
down_revision: Union[str, None] = 'wrm001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enum types
    op.execute("CREATE TYPE techtopic AS ENUM ('email', 'smartphone', 'tablet', 'computer_basics', 'internet_browsing', 'social_media', 'password_management', 'online_safety', 'resume_building', 'job_search_online', 'cloud_storage', 'video_conferencing', 'library_website', 'digital_resources', 'accessibility_features', 'other')")
    op.execute("CREATE TYPE skilllevel AS ENUM ('beginner', 'intermediate', 'advanced')")
    op.execute("CREATE TYPE bookingstatus AS ENUM ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show', 'rescheduled')")
    op.execute("CREATE TYPE followupstatus AS ENUM ('not_needed', 'pending', 'scheduled', 'completed', 'declined')")

    # Create tech_assistance_staff table
    op.create_table(
        'tech_assistance_staff',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('staff_id', sa.Integer(), nullable=False),
        sa.Column('expertise_topics', postgresql.ARRAY(sa.String(50)), nullable=False, server_default='{}'),
        sa.Column('max_concurrent_sessions', sa.Integer(), nullable=False, server_default='3'),
        sa.Column('bio', sa.Text(), nullable=True),
        sa.Column('languages', postgresql.ARRAY(sa.String(50)), nullable=True, server_default=None),
        sa.Column('availability', postgresql.JSON(), nullable=True),
        sa.Column('is_volunteer_coordinator', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['staff_id'], ['users.id'], ondelete='CASCADE'),
    )
    op.create_index('ix_tech_staff_active_topics', 'tech_assistance_staff', ['is_active'])
    op.create_index('ix_tech_assistance_staff_staff_id', 'tech_assistance_staff', ['staff_id'])

    # Create tech_assistance_bookings table
    op.create_table(
        'tech_assistance_bookings',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('start_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('end_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('topic', sa.Enum('email', 'smartphone', 'tablet', 'computer_basics', 'internet_browsing', 'social_media', 'password_management', 'online_safety', 'resume_building', 'job_search_online', 'cloud_storage', 'video_conferencing', 'library_website', 'digital_resources', 'accessibility_features', 'other', name='techtopic', create_type=False), nullable=False),
        sa.Column('skill_level', sa.Enum('beginner', 'intermediate', 'advanced', name='skilllevel', create_type=False), nullable=False, server_default='beginner'),
        sa.Column('contact_name', sa.String(255), nullable=True),
        sa.Column('contact_email', sa.String(255), nullable=True),
        sa.Column('contact_phone', sa.String(50), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('preferred_staff_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.Enum('pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show', 'rescheduled', name='bookingstatus', create_type=False), nullable=False, server_default='pending'),
        sa.Column('assigned_staff_id', sa.Integer(), nullable=True),
        sa.Column('checked_in_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('session_start_actual', sa.DateTime(timezone=True), nullable=True),
        sa.Column('session_end_actual', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cancelled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cancelled_by', sa.Integer(), nullable=True),
        sa.Column('cancellation_reason', sa.String(500), nullable=True),
        sa.Column('confirmation_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('reminder_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['assigned_staff_id'], ['tech_assistance_staff.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['cancelled_by'], ['users.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_tech_bookings_patron_status', 'tech_assistance_bookings', ['patron_id', 'status'])
    op.create_index('ix_tech_bookings_staff_status', 'tech_assistance_bookings', ['assigned_staff_id', 'status'])
    op.create_index('ix_tech_bookings_start_time', 'tech_assistance_bookings', ['start_time'])
    op.create_index('ix_tech_bookings_topic_status', 'tech_assistance_bookings', ['topic', 'status'])
    op.create_index('ix_tech_bookings_contact_email', 'tech_assistance_bookings', ['contact_email'])

    # Create tech_session_notes table
    op.create_table(
        'tech_session_notes',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('booking_id', sa.Integer(), nullable=False),
        sa.Column('content', sa.Text(), nullable=False),
        sa.Column('topics_covered', postgresql.ARRAY(sa.String(255)), nullable=True, server_default='{}'),
        sa.Column('concepts_taught', postgresql.ARRAY(sa.String(255)), nullable=True, server_default='{}'),
        sa.Column('patron_comprehension_level', sa.Integer(), nullable=True),
        sa.Column('recommendations', sa.Text(), nullable=True),
        sa.Column('challenges', sa.Text(), nullable=True),
        sa.Column('created_by', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['booking_id'], ['tech_assistance_bookings.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by'], ['users.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_tech_session_notes_booking_id', 'tech_session_notes', ['booking_id'])

    # Create tech_follow_up_bookings table
    op.create_table(
        'tech_follow_up_bookings',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('original_booking_id', sa.Integer(), nullable=False),
        sa.Column('follow_up_booking_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.Enum('not_needed', 'pending', 'scheduled', 'completed', 'declined', name='followupstatus', create_type=False), nullable=False, server_default='not_needed'),
        sa.Column('suggested_topics', postgresql.ARRAY(sa.String(255)), nullable=True, server_default='{}'),
        sa.Column('reason', sa.Text(), nullable=True),
        sa.Column('suggested_timing', sa.String(100), nullable=True),
        sa.Column('patron_agreed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('patron_agreed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['original_booking_id'], ['tech_assistance_bookings.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['follow_up_booking_id'], ['tech_assistance_bookings.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_tech_follow_up_original_booking', 'tech_follow_up_bookings', ['original_booking_id'])

    # Create tech_resource_handouts table
    op.create_table(
        'tech_resource_handouts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('booking_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('resource_url', sa.String(500), nullable=True),
        sa.Column('file_path', sa.String(500), nullable=True),
        sa.Column('resource_type', sa.String(100), nullable=True),
        sa.Column('topics', postgresql.ARRAY(sa.String(100)), nullable=True, server_default='{}'),
        sa.Column('sent_to_patron', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('sent_method', sa.String(50), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['booking_id'], ['tech_assistance_bookings.id'], ondelete='CASCADE'),
    )
    op.create_index('ix_tech_resource_handouts_booking_id', 'tech_resource_handouts', ['booking_id'])

    # Create tech_skill_impact table
    op.create_table(
        'tech_skill_impact',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('booking_id', sa.Integer(), nullable=False, unique=True),
        sa.Column('skills_learned', postgresql.ARRAY(sa.String(255)), nullable=True, server_default='{}'),
        sa.Column('confidence_before', sa.Integer(), nullable=True),
        sa.Column('confidence_after', sa.Integer(), nullable=True),
        sa.Column('independence_level', sa.Integer(), nullable=True),
        sa.Column('goal_achieved', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('satisfaction_rating', sa.Integer(), nullable=True),
        sa.Column('patron_feedback', sa.Text(), nullable=True),
        sa.Column('interested_in_future_sessions', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('staff_recommendation', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['booking_id'], ['tech_assistance_bookings.id'], ondelete='CASCADE'),
    )
    op.create_index('ix_tech_skill_impact_booking_id', 'tech_skill_impact', ['booking_id'])

    # Create tech_volunteer_tutors table
    op.create_table(
        'tech_volunteer_tutors',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('volunteer_id', sa.Integer(), nullable=False, unique=True),
        sa.Column('expertise_topics', postgresql.ARRAY(sa.String(50)), nullable=False),
        sa.Column('availability', postgresql.JSON(), nullable=True),
        sa.Column('phone', sa.String(50), nullable=True),
        sa.Column('email', sa.String(255), nullable=True),
        sa.Column('background', sa.Text(), nullable=True),
        sa.Column('assigned_coordinator_id', sa.Integer(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('approval_status', sa.String(50), nullable=False, server_default='pending'),
        sa.Column('approved_by', sa.Integer(), nullable=True),
        sa.Column('approved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('has_background_check', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('training_completed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('total_sessions', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('average_rating', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['volunteer_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['assigned_coordinator_id'], ['tech_assistance_staff.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['approved_by'], ['users.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_tech_volunteer_tutors_volunteer_id', 'tech_volunteer_tutors', ['volunteer_id'])
    op.create_index('ix_tech_volunteer_tutors_approval_status', 'tech_volunteer_tutors', ['approval_status'])


def downgrade() -> None:
    # Drop tables in reverse order
    op.drop_table('tech_volunteer_tutors')
    op.drop_table('tech_skill_impact')
    op.drop_table('tech_resource_handouts')
    op.drop_table('tech_follow_up_bookings')
    op.drop_table('tech_session_notes')
    op.drop_table('tech_assistance_bookings')
    op.drop_table('tech_assistance_staff')

    # Drop enum types
    op.execute("DROP TYPE IF EXISTS followupstatus")
    op.execute("DROP TYPE IF EXISTS bookingstatus")
    op.execute("DROP TYPE IF EXISTS skilllevel")
    op.execute("DROP TYPE IF EXISTS techtopic")
