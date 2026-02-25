"""
Create attendance tracking tables for digital event/program check-in.

Replaces paper sign-in sheets with QR code sign-in, library card scanning,
walk-in quick-add, head count mode, and attendance analytics.

Tables created:
- attendance_sessions: Tracks attendance tracking sessions per event/program
- attendance_check_ins: Individual attendee check-in records
- attendance_trends: Pre-computed attendance analytics

Revision ID: 20260225_attendance
Revises: 20260224_merge_heads
Create Date: 2026-02-25 00:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = '20260225_attendance'
down_revision: Union[str, None] = '20260224_merge_heads'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ================================================================
    # attendance_sessions
    # ================================================================
    op.create_table(
        'attendance_sessions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('event_id', sa.Integer(), nullable=True),
        sa.Column('program_id', sa.Integer(), nullable=True),
        sa.Column('session_name', sa.String(length=255), nullable=False),
        sa.Column('session_date', sa.Date(), nullable=False),
        sa.Column('status', sa.String(length=20), nullable=False, server_default='open'),
        sa.Column('qr_code_token', sa.String(length=100), nullable=False),
        sa.Column('head_count_mode', sa.Boolean(), nullable=False, server_default=sa.text('false')),
        sa.Column('head_count_total', sa.Integer(), nullable=False, server_default=sa.text('0')),
        sa.Column('head_count_by_age', sa.JSON(), nullable=True),
        sa.Column('total_checked_in', sa.Integer(), nullable=False, server_default=sa.text('0')),
        sa.Column('total_walk_ins', sa.Integer(), nullable=False, server_default=sa.text('0')),
        sa.Column('total_pre_registered', sa.Integer(), nullable=False, server_default=sa.text('0')),
        sa.Column('total_card_scans', sa.Integer(), nullable=False, server_default=sa.text('0')),
        sa.Column('total_qr_scans', sa.Integer(), nullable=False, server_default=sa.text('0')),
        sa.Column('event_cost', sa.Numeric(precision=10, scale=2), nullable=True),
        sa.Column('cost_notes', sa.Text(), nullable=True),
        sa.Column('survey_enabled', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('survey_link', sa.String(length=500), nullable=True),
        sa.Column('survey_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('opened_by_id', sa.Integer(), nullable=True),
        sa.Column('closed_by_id', sa.Integer(), nullable=True),
        sa.Column('closed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['event_id'], ['events.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['program_id'], ['programs.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['opened_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['closed_by_id'], ['users.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_attendance_sessions_id', 'attendance_sessions', ['id'])
    op.create_index('ix_attendance_sessions_event_id', 'attendance_sessions', ['event_id'])
    op.create_index('ix_attendance_sessions_program_id', 'attendance_sessions', ['program_id'])
    op.create_index('ix_attendance_sessions_session_date', 'attendance_sessions', ['session_date'])
    op.create_index('ix_attendance_sessions_status', 'attendance_sessions', ['status'])
    op.create_index('ix_attendance_sessions_qr_code_token', 'attendance_sessions', ['qr_code_token'], unique=True)
    op.create_index('ix_attendance_sessions_event_date', 'attendance_sessions', ['event_id', 'session_date'])
    op.create_index('ix_attendance_sessions_program_date', 'attendance_sessions', ['program_id', 'session_date'])

    # ================================================================
    # attendance_check_ins
    # ================================================================
    op.create_table(
        'attendance_check_ins',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=True),
        sa.Column('guest_name', sa.String(length=255), nullable=True),
        sa.Column('guest_email', sa.String(length=255), nullable=True),
        sa.Column('guest_phone', sa.String(length=50), nullable=True),
        sa.Column('check_in_method', sa.String(length=20), nullable=False),
        sa.Column('checked_in_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('checked_in_by_id', sa.Integer(), nullable=True),
        sa.Column('library_card_number', sa.String(length=50), nullable=True),
        sa.Column('age_range', sa.String(length=20), nullable=False, server_default='unknown'),
        sa.Column('is_repeat_attendee', sa.Boolean(), nullable=False, server_default=sa.text('false')),
        sa.Column('previous_visit_count', sa.Integer(), nullable=False, server_default=sa.text('0')),
        sa.Column('first_visit_date', sa.Date(), nullable=True),
        sa.Column('survey_status', sa.String(length=20), nullable=False, server_default='pending'),
        sa.Column('survey_sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('survey_completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['session_id'], ['attendance_sessions.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['checked_in_by_id'], ['users.id'], ondelete='SET NULL'),
    )
    op.create_index('ix_attendance_check_ins_id', 'attendance_check_ins', ['id'])
    op.create_index('ix_attendance_check_ins_session_id', 'attendance_check_ins', ['session_id'])
    op.create_index('ix_attendance_check_ins_patron_id', 'attendance_check_ins', ['patron_id'])
    op.create_index('ix_attendance_check_ins_method', 'attendance_check_ins', ['check_in_method'])
    op.create_index('ix_check_ins_session_patron', 'attendance_check_ins', ['session_id', 'patron_id'])
    op.create_index('ix_check_ins_session_method', 'attendance_check_ins', ['session_id', 'check_in_method'])
    op.create_index('ix_check_ins_card_number', 'attendance_check_ins', ['library_card_number'])

    # ================================================================
    # attendance_trends
    # ================================================================
    op.create_table(
        'attendance_trends',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('period_start', sa.Date(), nullable=False),
        sa.Column('period_end', sa.Date(), nullable=False),
        sa.Column('period_type', sa.String(length=20), nullable=False),
        sa.Column('program_type', sa.String(length=50), nullable=True),
        sa.Column('audience', sa.String(length=50), nullable=True),
        sa.Column('branch_id', sa.Integer(), nullable=True),
        sa.Column('total_sessions', sa.Integer(), nullable=False, server_default=sa.text('0')),
        sa.Column('total_attendance', sa.Integer(), nullable=False, server_default=sa.text('0')),
        sa.Column('avg_attendance_per_session', sa.Float(), nullable=False, server_default=sa.text('0')),
        sa.Column('total_walk_ins', sa.Integer(), nullable=False, server_default=sa.text('0')),
        sa.Column('total_repeat_attendees', sa.Integer(), nullable=False, server_default=sa.text('0')),
        sa.Column('total_new_attendees', sa.Integer(), nullable=False, server_default=sa.text('0')),
        sa.Column('total_cost', sa.Numeric(precision=10, scale=2), nullable=False, server_default=sa.text('0')),
        sa.Column('cost_per_attendee', sa.Numeric(precision=10, scale=2), nullable=False, server_default=sa.text('0')),
        sa.Column('age_distribution', sa.JSON(), nullable=True),
        sa.Column('method_distribution', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_attendance_trends_id', 'attendance_trends', ['id'])
    op.create_index('ix_attendance_trends_period_start', 'attendance_trends', ['period_start'])
    op.create_index('ix_attendance_trends_period_type', 'attendance_trends', ['period_type'])
    op.create_index('ix_trends_period_type', 'attendance_trends', ['period_type', 'period_start'])
    op.create_index('ix_trends_program_audience', 'attendance_trends', ['program_type', 'audience'])


def downgrade() -> None:
    op.drop_table('attendance_trends')
    op.drop_table('attendance_check_ins')
    op.drop_table('attendance_sessions')
