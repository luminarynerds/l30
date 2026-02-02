"""
Add job failure tracking tables for robust background job handling

Creates:
- failed_job_records: Dead letter queue for failed job items
- job_execution_logs: Persistent tracking of job executions
- job_alert_thresholds: Configurable alerting thresholds per job

Revision ID: job_failure_001
Revises: (leave as None, will be set during merge)
Create Date: 2026-02-02
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = 'job_failure_001'
down_revision: Union[str, None] = None  # Will be set during migration merge
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enums
    failed_job_status = postgresql.ENUM(
        'pending', 'retrying', 'resolved', 'abandoned',
        name='failedjobstatus',
        create_type=True
    )
    failed_job_status.create(op.get_bind(), checkfirst=True)

    job_severity = postgresql.ENUM(
        'low', 'medium', 'high', 'critical',
        name='jobseverity',
        create_type=True
    )
    job_severity.create(op.get_bind(), checkfirst=True)

    # Create failed_job_records table (dead letter queue)
    op.create_table(
        'failed_job_records',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('job_id', sa.String(100), nullable=False, index=True),
        sa.Column('job_name', sa.String(255), nullable=False),
        sa.Column('entity_type', sa.String(100), nullable=True, index=True),
        sa.Column('entity_id', sa.Integer(), nullable=True, index=True),
        sa.Column('error_message', sa.Text(), nullable=False),
        sa.Column('error_type', sa.String(255), nullable=True),
        sa.Column('stack_trace', sa.Text(), nullable=True),
        sa.Column('context', postgresql.JSON(), nullable=True),
        sa.Column(
            'status',
            sa.Enum('pending', 'retrying', 'resolved', 'abandoned', name='failedjobstatus'),
            nullable=False,
            server_default='pending',
            index=True
        ),
        sa.Column(
            'severity',
            sa.Enum('low', 'medium', 'high', 'critical', name='jobseverity'),
            nullable=False,
            server_default='medium',
            index=True
        ),
        sa.Column('retry_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('max_retries', sa.Integer(), nullable=False, server_default='3'),
        sa.Column('last_retry_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('next_retry_at', sa.DateTime(timezone=True), nullable=True, index=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolved_by', sa.String(255), nullable=True),
        sa.Column('resolution_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), index=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
    )

    # Create composite indexes for failed_job_records
    op.create_index('ix_failed_jobs_job_status', 'failed_job_records', ['job_id', 'status'])
    op.create_index('ix_failed_jobs_entity', 'failed_job_records', ['entity_type', 'entity_id'])
    op.create_index('ix_failed_jobs_pending_retry', 'failed_job_records', ['status', 'next_retry_at'])

    # Create job_execution_logs table
    op.create_table(
        'job_execution_logs',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('job_id', sa.String(100), nullable=False, index=True),
        sa.Column('job_name', sa.String(255), nullable=False),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=False, index=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('duration_seconds', sa.Float(), nullable=True),
        sa.Column('success', sa.Boolean(), nullable=False, server_default='true', index=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('error_type', sa.String(255), nullable=True),
        sa.Column('items_processed', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('items_succeeded', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('items_failed', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('metrics', postgresql.JSON(), nullable=True),
        sa.Column('was_misfire', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('scheduled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('instance_id', sa.String(100), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # Create composite indexes for job_execution_logs
    op.create_index('ix_job_exec_job_time', 'job_execution_logs', ['job_id', 'started_at'])
    op.create_index('ix_job_exec_job_success', 'job_execution_logs', ['job_id', 'success'])
    op.create_index('ix_job_exec_recent', 'job_execution_logs', ['started_at', 'job_id'])

    # Create job_alert_thresholds table
    op.create_table(
        'job_alert_thresholds',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('job_id', sa.String(100), nullable=True, unique=True, index=True),
        sa.Column('warning_error_rate', sa.Float(), nullable=False, server_default='5.0'),
        sa.Column('critical_error_rate', sa.Float(), nullable=False, server_default='15.0'),
        sa.Column('warning_consecutive_failures', sa.Integer(), nullable=False, server_default='2'),
        sa.Column('critical_consecutive_failures', sa.Integer(), nullable=False, server_default='5'),
        sa.Column('error_rate_window_hours', sa.Integer(), nullable=False, server_default='24'),
        sa.Column('alert_cooldown_minutes', sa.Integer(), nullable=False, server_default='60'),
        sa.Column('last_warning_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('last_critical_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('alerts_enabled', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
    )

    # Insert default alert thresholds
    op.execute("""
        INSERT INTO job_alert_thresholds (
            job_id, warning_error_rate, critical_error_rate,
            warning_consecutive_failures, critical_consecutive_failures,
            error_rate_window_hours, alert_cooldown_minutes, alerts_enabled
        ) VALUES (
            NULL, 5.0, 15.0, 2, 5, 24, 60, true
        )
    """)

    # Create APScheduler job store table
    op.create_table(
        'apscheduler_jobs',
        sa.Column('id', sa.String(191), primary_key=True),
        sa.Column('next_run_time', sa.Float(), nullable=True, index=True),
        sa.Column('job_state', sa.LargeBinary(), nullable=False),
    )
    op.create_index('ix_apscheduler_jobs_next_run_time', 'apscheduler_jobs', ['next_run_time'])


def downgrade() -> None:
    # Drop APScheduler job store table
    op.drop_index('ix_apscheduler_jobs_next_run_time', table_name='apscheduler_jobs')
    op.drop_table('apscheduler_jobs')

    # Drop job_alert_thresholds
    op.drop_table('job_alert_thresholds')

    # Drop job_execution_logs
    op.drop_index('ix_job_exec_recent', table_name='job_execution_logs')
    op.drop_index('ix_job_exec_job_success', table_name='job_execution_logs')
    op.drop_index('ix_job_exec_job_time', table_name='job_execution_logs')
    op.drop_table('job_execution_logs')

    # Drop failed_job_records
    op.drop_index('ix_failed_jobs_pending_retry', table_name='failed_job_records')
    op.drop_index('ix_failed_jobs_entity', table_name='failed_job_records')
    op.drop_index('ix_failed_jobs_job_status', table_name='failed_job_records')
    op.drop_table('failed_job_records')

    # Drop enums
    op.execute("DROP TYPE IF EXISTS jobseverity")
    op.execute("DROP TYPE IF EXISTS failedjobstatus")
