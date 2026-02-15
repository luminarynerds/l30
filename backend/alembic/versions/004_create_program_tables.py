"""create_program_tables

Revision ID: 004_create_program_tables
Revises: 006_add_checkout_and_acquisition_constraints
Create Date: 2026-02-15 00:00:00.000000

This migration creates tables for the Program module:
- programs: Library program offerings with scheduling and compliance tracking
- program_registrations: Participant registration and attendance tracking

These tables support state annual report generation by capturing:
- Program counts by type and audience
- Participant attendance data
- Demographics information for compliance reporting
- Facilitator and staff assignment tracking
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = '004_create_program_tables'
down_revision: Union[str, None] = '006_add_checkout_and_acquisition_constraints'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create Program and ProgramRegistration tables."""

    # ===== PROGRAMS TABLE =====
    op.create_table(
        'programs',
        sa.Column('id', sa.Integer(), nullable=False),

        # Identification
        sa.Column('title', sa.String(255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),

        # Program categorization
        sa.Column('program_type', sa.Enum(
            'storytime', 'workshop', 'book_club', 'lecture', 'performance',
            'educational', 'recreational', 'outreach', 'reading_program',
            'technology', 'arts_crafts', 'stem', 'music', 'other',
            name='program_type_enum', native_enum=False
        ), nullable=False),
        sa.Column('audience', sa.Enum(
            'children', 'teen', 'adult', 'senior', 'family', 'all_ages',
            name='program_audience_enum', native_enum=False
        ), nullable=False),

        # Scheduling
        sa.Column('program_date', sa.Date(), nullable=False),
        sa.Column('start_time', sa.Time(), nullable=False),
        sa.Column('end_time', sa.Time(), nullable=True),

        # Location
        sa.Column('branch_id', sa.Integer(), nullable=True),
        sa.Column('location_name', sa.String(255), nullable=True),

        # Virtual program support
        sa.Column('is_virtual', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('virtual_link', sa.String(500), nullable=True),

        # Capacity and registration
        sa.Column('max_capacity', sa.Integer(), nullable=True),
        sa.Column('registration_required', sa.Boolean(), nullable=False, server_default='false'),

        # Attendance tracking
        sa.Column('expected_attendance', sa.Integer(), nullable=True),
        sa.Column('actual_attendance', sa.Integer(), nullable=False, server_default='0'),

        # Status
        sa.Column('status', sa.Enum(
            'planned', 'scheduled', 'in_progress', 'completed', 'cancelled', 'postponed',
            name='program_status_enum', native_enum=False
        ), nullable=False, server_default='planned'),

        # Facilitator
        sa.Column('facilitator_id', sa.Integer(), nullable=True),
        sa.Column('facilitator_name', sa.String(255), nullable=True),

        # Demographics (denormalized for reporting)
        sa.Column('registered_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('attended_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('attendance_by_age_group', sa.JSON(), nullable=True, server_default='{}'),
        sa.Column('attendance_demographics', sa.JSON(), nullable=True, server_default='{}'),

        # Notes
        sa.Column('notes', sa.Text(), nullable=True),

        # Audit
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),

        # Constraints
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['branch_id'], ['branches.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['facilitator_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),

        # Indexes
        sa.Index('ix_programs_id', 'id'),
        sa.Index('ix_programs_date_audience', 'program_date', 'audience'),
        sa.Index('ix_programs_date_branch', 'program_date', 'branch_id'),
        sa.Index('ix_programs_status', 'status'),
        sa.Index('ix_programs_program_type', 'program_type'),
    )

    # ===== PROGRAM_REGISTRATIONS TABLE =====
    op.create_table(
        'program_registrations',
        sa.Column('id', sa.Integer(), nullable=False),

        # Program reference
        sa.Column('program_id', sa.Integer(), nullable=False),

        # Participant identification
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('participant_name', sa.String(255), nullable=True),
        sa.Column('participant_email', sa.String(255), nullable=True),
        sa.Column('participant_phone', sa.String(50), nullable=True),

        # Registration status
        sa.Column('status', sa.Enum(
            'registered', 'waitlisted', 'attended', 'no_show', 'cancelled',
            name='registration_status_enum', native_enum=False
        ), nullable=False, server_default='registered'),
        sa.Column('registered_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),

        # Attendance
        sa.Column('attended', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('attended_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('checked_in_by_id', sa.Integer(), nullable=True),

        # Demographics for state reporting
        sa.Column('age_group', sa.String(50), nullable=True),
        sa.Column('resident_status', sa.String(50), nullable=True),
        sa.Column('demographics_data', sa.JSON(), nullable=True, server_default='{}'),

        # Cancellation
        sa.Column('cancelled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cancellation_reason', sa.String(255), nullable=True),
        sa.Column('cancelled_by_id', sa.Integer(), nullable=True),

        # Notes
        sa.Column('notes', sa.Text(), nullable=True),

        # Timestamps
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),

        # Constraints
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['program_id'], ['programs.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['checked_in_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['cancelled_by_id'], ['users.id'], ondelete='SET NULL'),

        # Indexes
        sa.Index('ix_program_registrations_id', 'id'),
        sa.Index('ix_program_registrations_program_id', 'program_id'),
        sa.Index('ix_program_registrations_program_status', 'program_id', 'status'),
        sa.Index('ix_program_registrations_patron', 'patron_id'),
        sa.Index('ix_program_registrations_attended', 'attended'),
        sa.Index('ix_program_registrations_email', 'participant_email'),
    )


def downgrade() -> None:
    """Drop Program tables."""
    op.drop_table('program_registrations')
    op.drop_table('programs')

    # Drop enums
    op.execute('DROP TYPE IF EXISTS program_type_enum')
    op.execute('DROP TYPE IF EXISTS program_audience_enum')
    op.execute('DROP TYPE IF EXISTS program_status_enum')
    op.execute('DROP TYPE IF EXISTS registration_status_enum')
