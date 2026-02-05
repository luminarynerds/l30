"""
add_end_of_day_automation

Revision ID: eod001_add_end_of_day_automation
Revises: manga_cataloging_efficiency
Create Date: 2026-02-05

Adds comprehensive end-of-day automation tables:
- eod_templates: Closing checklist templates
- eod_sessions: Individual closing sessions
- eod_tasks: Tasks within each session
- eod_security_checks: Security checks during closing
- eod_statistics: Summary statistics from closing

This enables:
- Automated closing checklist generation
- One-click register closing
- Automatic holds pull list generation
- Automated overdue notices sending
- Backup confirmation tracking
- Security check prompts and verification
- Statistics summary generation
- Tomorrow's events reminders
- Auto-logout after closing complete
- Reduce closing time from 20 minutes to 5 minutes
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'eod001_add_end_of_day_automation'
down_revision: Union[str, None] = 'manga_cataloging_efficiency'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enum types for PostgreSQL
    eod_session_status_enum = sa.Enum(
        'started', 'in_progress', 'completed', 'cancelled', 'failed',
        name='eod_session_status_enum', native_enum=False
    )
    eod_session_status_enum.create(op.get_bind())

    eod_task_type_enum = sa.Enum(
        'close_registers', 'process_holds', 'send_overdue_notices',
        'backup_confirmation', 'security_check', 'statistics_summary',
        'tomorrow_events', 'holds_pull_list',
        name='eod_task_type_enum', native_enum=False
    )
    eod_task_type_enum.create(op.get_bind())

    eod_task_status_enum = sa.Enum(
        'pending', 'in_progress', 'completed', 'failed', 'skipped',
        name='eod_task_status_enum', native_enum=False
    )
    eod_task_status_enum.create(op.get_bind())

    security_check_type_enum = sa.Enum(
        'door_locks', 'alarm_system', 'safe_locked', 'windows_locked',
        'lights_off', 'computers_shut_down', 'valves_closed',
        name='security_check_type_enum', native_enum=False
    )
    security_check_type_enum.create(op.get_bind())

    # Create eod_templates table
    op.create_table(
        'eod_templates',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(100), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('branch_location', sa.String(100), nullable=False, index=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('estimated_duration_minutes', sa.Integer(), nullable=False, server_default='20'),
        sa.Column('task_configs', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.Column('created_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name', 'branch_location', name='uq_eod_templates_name_branch'),
    )
    op.create_index('ix_eod_templates_branch_location', 'eod_templates', ['branch_location'])

    # Create eod_sessions table
    op.create_table(
        'eod_sessions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_code', sa.String(50), nullable=False, index=True),
        sa.Column('template_id', sa.Integer(), sa.ForeignKey('eod_templates.id'), nullable=False),
        sa.Column('branch_location', sa.String(100), nullable=False, index=True),
        sa.Column('closing_date', sa.Date(), nullable=False, index=True),
        sa.Column('staff_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=False, index=True),
        sa.Column('assisted_by_ids', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('status', sa.String(50), nullable=False, server_default='started', index=True),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('total_duration_seconds', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_tasks', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('completed_tasks', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('failed_tasks', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('skipped_tasks', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('backup_status', sa.String(50), nullable=True),
        sa.Column('backup_completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('backup_error_message', sa.Text(), nullable=True),
        sa.Column('security_checks', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('statistics_summary', postgresql.JSONB(), nullable=True),
        sa.Column('issues', postgresql.JSONB(), nullable=False, server_default='[]'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('auto_logout_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('auto_logout_performed', sa.Boolean(), nullable=False, server_default='false'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('session_code', name='uq_eod_sessions_session_code'),
    )
    op.create_index('ix_eod_sessions_closing_date', 'eod_sessions', ['closing_date'])
    op.create_index('ix_eod_sessions_branch_location', 'eod_sessions', ['branch_location'])
    op.create_index('ix_eod_sessions_date_branch', 'eod_sessions', ['closing_date', 'branch_location'])
    op.create_index('ix_eod_sessions_status', 'eod_sessions', ['status'])

    # Create eod_tasks table
    op.create_table(
        'eod_tasks',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.Integer(), sa.ForeignKey('eod_sessions.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('task_type', sa.String(50), nullable=False, index=True),
        sa.Column('display_name', sa.String(100), nullable=False),
        sa.Column('status', sa.String(50), nullable=False, server_default='pending', index=True),
        sa.Column('task_data', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('duration_seconds', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('assigned_to_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=True),
        sa.Column('completed_by_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=True),
        sa.Column('skip_reason', sa.String(255), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_eod_tasks_session_type', 'eod_tasks', ['session_id', 'task_type'])

    # Create eod_security_checks table
    op.create_table(
        'eod_security_checks',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.Integer(), sa.ForeignKey('eod_sessions.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('check_type', sa.String(50), nullable=False, index=True),
        sa.Column('display_name', sa.String(100), nullable=False),
        sa.Column('passed', sa.Boolean(), nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('location', sa.String(100), nullable=True),
        sa.Column('checked_by_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.Column('checked_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )

    # Create eod_statistics table
    op.create_table(
        'eod_statistics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('closing_date', sa.Date(), nullable=False, index=True),
        sa.Column('branch_location', sa.String(100), nullable=False, index=True),
        sa.Column('total_checkouts', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_checkins', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_holds_placed', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_holds_ready', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('overdue_items_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_fines_amount', sa.Numeric(10, 2), nullable=False, server_default='0'),
        sa.Column('total_fines_paid', sa.Numeric(10, 2), nullable=False, server_default='0'),
        sa.Column('total_fines_waived', sa.Numeric(10, 2), nullable=False, server_default='0'),
        sa.Column('total_sessions', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('avg_closing_time_minutes', sa.Float(), nullable=False, server_default='0'),
        sa.Column('total_staff_involved', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_exceptions', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_security_failures', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_backup_failures', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('tomorrow_events_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('tomorrow_holds_to_process', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('closing_date', 'branch_location', name='uq_eod_statistics_date_branch'),
    )
    op.create_index('ix_eod_statistics_date', 'eod_statistics', ['closing_date'])


def downgrade() -> None:
    # Drop tables in reverse order
    op.drop_table('eod_statistics')
    op.drop_table('eod_security_checks')
    op.drop_table('eod_tasks')
    op.drop_table('eod_sessions')
    op.drop_table('eod_templates')

    # Drop enum types
    sa.Enum(name='security_check_type_enum', native_enum=False).drop(op.get_bind())
    sa.Enum(name='eod_task_status_enum', native_enum=False).drop(op.get_bind())
    sa.Enum(name='eod_task_type_enum', native_enum=False).drop(op.get_bind())
    sa.Enum(name='eod_session_status_enum', native_enum=False).drop(op.get_bind())
