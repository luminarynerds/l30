"""create_eod_tables

Revision ID: 20e4f14c1e23
Revises: 3bea107cb857
Create Date: 2026-02-14 19:35:00.000000

This migration creates tables for the End-of-Day (EOD) automation feature:
- eod_templates: EOD closing checklist templates
- eod_sessions: EOD closing session tracking
- eod_tasks: Individual EOD tasks within sessions
- eod_security_checks: Security check results
- eod_statistics: Daily EOD statistics and summaries
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '20e4f14c1e23'
down_revision: Union[str, None] = '3bea107cb857'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create EOD tables."""
    
    # ===== EOD TEMPLATES =====
    op.create_table(
        'eod_templates',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(100), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('branch_location', sa.String(100), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('estimated_duration_minutes', sa.Integer(), nullable=False, server_default='20'),
        sa.Column('task_configs', sa.JSON(), nullable=False, server_default='[]'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.UniqueConstraint('name', 'branch_location', name='uq_eod_templates_name_branch'),
        sa.Index('ix_eod_templates_id', 'id'),
        sa.Index('ix_eod_templates_branch_location', 'branch_location'),
    )
    
    # ===== EOD SESSIONS =====
    op.create_table(
        'eod_sessions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_code', sa.String(50), nullable=False),
        sa.Column('template_id', sa.Integer(), nullable=False),
        sa.Column('branch_location', sa.String(100), nullable=False),
        sa.Column('closing_date', sa.Date(), nullable=False),
        sa.Column('staff_id', sa.Integer(), nullable=False),
        sa.Column('assisted_by_ids', sa.JSON(), nullable=False, server_default='[]'),
        sa.Column('status', sa.Enum('started', 'in_progress', 'completed', 'cancelled', 'failed',
                                   name='eod_session_status_enum', native_enum=False),
                 nullable=False, server_default='started'),
        sa.Column('started_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('total_duration_seconds', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_tasks', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('completed_tasks', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('failed_tasks', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('skipped_tasks', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('backup_status', sa.String(50), nullable=True),
        sa.Column('backup_completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('backup_error_message', sa.Text(), nullable=True),
        sa.Column('security_checks', sa.JSON(), nullable=False, server_default='[]'),
        sa.Column('statistics_summary', sa.JSON(), nullable=True),
        sa.Column('issues', sa.JSON(), nullable=False, server_default='[]'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('auto_logout_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('auto_logout_performed', sa.Boolean(), nullable=False, server_default='false'),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['template_id'], ['eod_templates.id']),
        sa.ForeignKeyConstraint(['staff_id'], ['users.id']),
        sa.UniqueConstraint('session_code', name='uq_eod_sessions_session_code'),
        sa.Index('ix_eod_sessions_id', 'id'),
        sa.Index('ix_eod_sessions_session_code', 'session_code'),
        sa.Index('ix_eod_sessions_branch_location', 'branch_location'),
        sa.Index('ix_eod_sessions_closing_date', 'closing_date'),
        sa.Index('ix_eod_sessions_staff_id', 'staff_id'),
        sa.Index('ix_eod_sessions_status', 'status'),
        sa.Index('ix_eod_sessions_date_branch', 'closing_date', 'branch_location'),
    )
    
    # ===== EOD TASKS =====
    op.create_table(
        'eod_tasks',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.Integer(), nullable=False),
        sa.Column('task_type', sa.Enum('close_registers', 'process_holds', 'send_overdue_notices',
                                       'backup_confirmation', 'security_check', 'statistics_summary',
                                       'tomorrow_events', 'holds_pull_list',
                                       name='eod_task_type_enum', native_enum=False),
                 nullable=False),
        sa.Column('display_name', sa.String(100), nullable=False),
        sa.Column('status', sa.Enum('pending', 'in_progress', 'completed', 'failed', 'skipped',
                                   name='eod_task_status_enum', native_enum=False),
                 nullable=False, server_default='pending'),
        sa.Column('task_data', sa.JSON(), nullable=False, server_default='{}'),
        sa.Column('started_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('duration_seconds', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('assigned_to_id', sa.Integer(), nullable=True),
        sa.Column('completed_by_id', sa.Integer(), nullable=True),
        sa.Column('skip_reason', sa.String(255), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['session_id'], ['eod_sessions.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['assigned_to_id'], ['users.id']),
        sa.ForeignKeyConstraint(['completed_by_id'], ['users.id']),
        sa.Index('ix_eod_tasks_id', 'id'),
        sa.Index('ix_eod_tasks_session_id', 'session_id'),
        sa.Index('ix_eod_tasks_task_type', 'task_type'),
        sa.Index('ix_eod_tasks_status', 'status'),
        sa.Index('ix_eod_tasks_session_type', 'session_id', 'task_type'),
    )
    
    # ===== EOD SECURITY CHECKS =====
    op.create_table(
        'eod_security_checks',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.Integer(), nullable=False),
        sa.Column('check_type', sa.Enum('door_locks', 'alarm_system', 'safe_locked', 'windows_locked',
                                       'lights_off', 'computers_shut_down', 'valves_closed',
                                       name='security_check_type_enum', native_enum=False),
                 nullable=False),
        sa.Column('display_name', sa.String(100), nullable=False),
        sa.Column('passed', sa.Boolean(), nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('location', sa.String(100), nullable=True),
        sa.Column('checked_by_id', sa.Integer(), nullable=False),
        sa.Column('checked_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['session_id'], ['eod_sessions.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['checked_by_id'], ['users.id']),
        sa.Index('ix_eod_security_checks_id', 'id'),
        sa.Index('ix_eod_security_checks_session_id', 'session_id'),
        sa.Index('ix_eod_security_checks_check_type', 'check_type'),
    )
    
    # ===== EOD STATISTICS =====
    op.create_table(
        'eod_statistics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('closing_date', sa.Date(), nullable=False),
        sa.Column('branch_location', sa.String(100), nullable=False),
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
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('closing_date', 'branch_location', name='uq_eod_statistics_date_branch'),
        sa.Index('ix_eod_statistics_id', 'id'),
        sa.Index('ix_eod_statistics_closing_date', 'closing_date'),
        sa.Index('ix_eod_statistics_branch_location', 'branch_location'),
        sa.Index('ix_eod_statistics_date', 'closing_date'),
    )


def downgrade() -> None:
    """Drop EOD tables."""
    op.drop_table('eod_statistics')
    op.drop_table('eod_security_checks')
    op.drop_table('eod_tasks')
    op.drop_table('eod_sessions')
    op.drop_table('eod_templates')
    op.execute('DROP TYPE IF EXISTS security_check_type_enum CASCADE')
    op.execute('DROP TYPE IF EXISTS eod_task_status_enum CASCADE')
    op.execute('DROP TYPE IF EXISTS eod_task_type_enum CASCADE')
    op.execute('DROP TYPE IF EXISTS eod_session_status_enum CASCADE')
