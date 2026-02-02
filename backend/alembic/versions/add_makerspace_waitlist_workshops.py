"""
add_makerspace_waitlist_workshops

Revision ID: add_makerspace_waitlist_workshops
Revises: add_makerspace_management
Create Date: 2026-02-02

Adds waitlist and workshop scheduling tables to the makerspace module.
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'add_makerspace_waitlist_workshops'
down_revision: Union[str, None] = 'add_makerspace_management'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create new enums
    op.execute("""
        CREATE TYPE waitliststatus AS ENUM (
            'waiting', 'notified', 'expired', 'cancelled', 'fulfilled'
        )
    """)

    op.execute("""
        CREATE TYPE workshopstatus AS ENUM (
            'draft', 'published', 'cancelled', 'completed'
        )
    """)

    op.execute("""
        CREATE TYPE workshoplevel AS ENUM (
            'beginner', 'intermediate', 'advanced', 'all_levels'
        )
    """)

    op.execute("""
        CREATE TYPE workshopregistrationstatus AS ENUM (
            'registered', 'waitlisted', 'confirmed', 'attended', 'no_show', 'cancelled'
        )
    """)

    # Create makerspace_waitlist table
    op.create_table(
        'makerspace_waitlist',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('resource_id', sa.Integer(), nullable=False),
        sa.Column('preferred_date', sa.Date(), nullable=False),
        sa.Column('preferred_start_time', sa.String(5), nullable=True),
        sa.Column('preferred_end_time', sa.String(5), nullable=True),
        sa.Column('flexible_dates', sa.Boolean(), default=False, nullable=False),
        sa.Column('status', postgresql.ENUM('waiting', 'notified', 'expired', 'cancelled', 'fulfilled', name='waitliststatus', create_type=False), default='waiting', nullable=False),
        sa.Column('position', sa.Integer(), nullable=True),
        sa.Column('notified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notification_expires_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notify_email', sa.Boolean(), default=True, nullable=False),
        sa.Column('notify_sms', sa.Boolean(), default=False, nullable=False),
        sa.Column('contact_phone', sa.String(20), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['resource_id'], ['makerspace_resources.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_waitlist_resource_date', 'makerspace_waitlist', ['resource_id', 'preferred_date'])
    op.create_index('ix_waitlist_user_status', 'makerspace_waitlist', ['user_id', 'status'])
    op.create_index('ix_waitlist_status_position', 'makerspace_waitlist', ['status', 'position'])

    # Create makerspace_workshops table
    op.create_table(
        'makerspace_workshops',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(300), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('short_description', sa.String(500), nullable=True),
        sa.Column('is_certification_training', sa.Boolean(), default=False, nullable=False),
        sa.Column('certification_type_id', sa.Integer(), nullable=True),
        sa.Column('start_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('end_time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('duration_minutes', sa.Integer(), nullable=False),
        sa.Column('location', sa.String(200), nullable=True),
        sa.Column('room_id', sa.Integer(), nullable=True),
        sa.Column('is_virtual', sa.Boolean(), default=False, nullable=False),
        sa.Column('virtual_meeting_url', sa.String(500), nullable=True),
        sa.Column('max_participants', sa.Integer(), default=10, nullable=False),
        sa.Column('min_participants', sa.Integer(), default=1, nullable=False),
        sa.Column('current_participants', sa.Integer(), default=0, nullable=False),
        sa.Column('allow_waitlist', sa.Boolean(), default=True, nullable=False),
        sa.Column('waitlist_count', sa.Integer(), default=0, nullable=False),
        sa.Column('instructor_id', sa.Integer(), nullable=True),
        sa.Column('instructor_name', sa.String(200), nullable=True),
        sa.Column('instructor_bio', sa.Text(), nullable=True),
        sa.Column('skill_level', postgresql.ENUM('beginner', 'intermediate', 'advanced', 'all_levels', name='workshoplevel', create_type=False), default='beginner', nullable=False),
        sa.Column('prerequisites', sa.Text(), nullable=True),
        sa.Column('age_requirement', sa.Integer(), default=0, nullable=False),
        sa.Column('required_materials', sa.Text(), nullable=True),
        sa.Column('fee', sa.Numeric(10, 2), default=0.00, nullable=False),
        sa.Column('materials_fee', sa.Numeric(10, 2), default=0.00, nullable=False),
        sa.Column('materials_included', sa.Boolean(), default=True, nullable=False),
        sa.Column('registration_opens_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('registration_closes_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('registration_required', sa.Boolean(), default=True, nullable=False),
        sa.Column('cancellation_deadline_hours', sa.Integer(), default=24, nullable=False),
        sa.Column('status', postgresql.ENUM('draft', 'published', 'cancelled', 'completed', name='workshopstatus', create_type=False), default='draft', nullable=False),
        sa.Column('resources_used', sa.Text(), nullable=True),
        sa.Column('image_url', sa.String(500), nullable=True),
        sa.Column('syllabus_url', sa.String(500), nullable=True),
        sa.Column('materials_list_url', sa.String(500), nullable=True),
        sa.Column('is_recurring', sa.Boolean(), default=False, nullable=False),
        sa.Column('recurrence_pattern', sa.String(50), nullable=True),
        sa.Column('parent_workshop_id', sa.Integer(), nullable=True),
        sa.Column('tags', postgresql.ARRAY(sa.String(50)), nullable=True, default=list),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['certification_type_id'], ['makerspace_certification_types.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['instructor_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['room_id'], ['rooms.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['parent_workshop_id'], ['makerspace_workshops.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_workshop_status_date', 'makerspace_workshops', ['status', 'start_time'])
    op.create_index('ix_workshop_certification', 'makerspace_workshops', ['certification_type_id'])

    # Create makerspace_workshop_registrations table
    op.create_table(
        'makerspace_workshop_registrations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('workshop_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('status', postgresql.ENUM('registered', 'waitlisted', 'confirmed', 'attended', 'no_show', 'cancelled', name='workshopregistrationstatus', create_type=False), default='registered', nullable=False),
        sa.Column('waitlist_position', sa.Integer(), nullable=True),
        sa.Column('contact_email', sa.String(255), nullable=True),
        sa.Column('contact_phone', sa.String(20), nullable=True),
        sa.Column('payment_status', postgresql.ENUM('pending', 'paid', 'waived', 'refunded', 'failed', name='makerspacepaystatus', create_type=False), default='pending', nullable=False),
        sa.Column('payment_id', sa.Integer(), nullable=True),
        sa.Column('amount_paid', sa.Numeric(10, 2), default=0.00, nullable=False),
        sa.Column('checked_in_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('checked_in_by_id', sa.Integer(), nullable=True),
        sa.Column('certification_awarded_id', sa.Integer(), nullable=True),
        sa.Column('cancelled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cancellation_reason', sa.Text(), nullable=True),
        sa.Column('refund_issued', sa.Boolean(), default=False, nullable=False),
        sa.Column('confirmation_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('reminder_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['workshop_id'], ['makerspace_workshops.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['payment_id'], ['makerspace_payments.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['checked_in_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['certification_awarded_id'], ['makerspace_certifications.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_unique_workshop_registration', 'makerspace_workshop_registrations', ['workshop_id', 'user_id'], unique=True, postgresql_where=sa.text("status NOT IN ('cancelled')"))
    op.create_index('ix_registration_workshop_status', 'makerspace_workshop_registrations', ['workshop_id', 'status'])
    op.create_index('ix_registration_user', 'makerspace_workshop_registrations', ['user_id'])


def downgrade() -> None:
    # Drop tables in reverse order
    op.drop_table('makerspace_workshop_registrations')
    op.drop_table('makerspace_workshops')
    op.drop_table('makerspace_waitlist')

    # Drop enums
    op.execute('DROP TYPE IF EXISTS workshopregistrationstatus')
    op.execute('DROP TYPE IF EXISTS workshoplevel')
    op.execute('DROP TYPE IF EXISTS workshopstatus')
    op.execute('DROP TYPE IF EXISTS waitliststatus')
