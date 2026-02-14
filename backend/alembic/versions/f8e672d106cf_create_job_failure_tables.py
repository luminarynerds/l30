"""
create_job_failure_tables

Revision ID: f8e672d106cf
Revises: 20e4f14c1e23
Create Date: 2026-02-14 19:44:14.493485
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = 'f8e672d106cf'
down_revision: Union[str, None] = '20e4f14c1e23'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # Create failed_job_records table
    op.create_table(
        'failed_job_records',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('job_id', sa.String(length=100), nullable=False),
        sa.Column('job_name', sa.String(length=255), nullable=False),
        sa.Column('entity_type', sa.String(length=100), nullable=True),
        sa.Column('entity_id', sa.Integer(), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=False),
        sa.Column('error_type', sa.String(length=255), nullable=True),
        sa.Column('stack_trace', sa.Text(), nullable=True),
        sa.Column('context', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('status', sa.Enum('PENDING', 'RETRYING', 'RESOLVED', 'ABANDONED', name='failedjobstatus'), nullable=False),
        sa.Column('severity', sa.Enum('LOW', 'MEDIUM', 'HIGH', 'CRITICAL', name='jobseverity'), nullable=False),
        sa.Column('retry_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('max_retries', sa.Integer(), nullable=False, server_default='3'),
        sa.Column('last_retry_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('next_retry_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolved_by', sa.String(length=255), nullable=True),
        sa.Column('resolution_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_failed_job_records_created_at', 'failed_job_records', ['created_at'])
    op.create_index('ix_failed_job_records_entity_id', 'failed_job_records', ['entity_id'])
    op.create_index('ix_failed_job_records_entity_type', 'failed_job_records', ['entity_type'])
    op.create_index('ix_failed_job_records_id', 'failed_job_records', ['id'])
    op.create_index('ix_failed_job_records_job_id', 'failed_job_records', ['job_id'])
    op.create_index('ix_failed_job_records_next_retry_at', 'failed_job_records', ['next_retry_at'])
    op.create_index('ix_failed_job_records_severity', 'failed_job_records', ['severity'])
    op.create_index('ix_failed_job_records_status', 'failed_job_records', ['status'])
    op.create_index('ix_failed_jobs_entity', 'failed_job_records', ['entity_type', 'entity_id'])
    op.create_index('ix_failed_jobs_job_status', 'failed_job_records', ['job_id', 'status'])
    op.create_index('ix_failed_jobs_pending_retry', 'failed_job_records', ['status', 'next_retry_at'])

    # Create job_execution_logs table
    op.create_table(
        'job_execution_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('job_id', sa.String(length=100), nullable=False),
        sa.Column('job_name', sa.String(length=255), nullable=False),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('duration_seconds', sa.Float(), nullable=True),
        sa.Column('success', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('error_type', sa.String(length=255), nullable=True),
        sa.Column('items_processed', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('items_succeeded', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('items_failed', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('metrics', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('was_misfire', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('scheduled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('instance_id', sa.String(length=100), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_job_exec_job_success', 'job_execution_logs', ['job_id', 'success'])
    op.create_index('ix_job_exec_job_time', 'job_execution_logs', ['job_id', 'started_at'])
    op.create_index('ix_job_exec_recent', 'job_execution_logs', ['started_at', 'job_id'])
    op.create_index('ix_job_execution_logs_id', 'job_execution_logs', ['id'])
    op.create_index('ix_job_execution_logs_job_id', 'job_execution_logs', ['job_id'])
    op.create_index('ix_job_execution_logs_started_at', 'job_execution_logs', ['started_at'])
    op.create_index('ix_job_execution_logs_success', 'job_execution_logs', ['success'])

    # Create job_alert_thresholds table
    op.create_table(
        'job_alert_thresholds',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('job_id', sa.String(length=100), nullable=True),
        sa.Column('warning_error_rate', sa.Float(), nullable=False, server_default='5.0'),
        sa.Column('critical_error_rate', sa.Float(), nullable=False, server_default='15.0'),
        sa.Column('warning_consecutive_failures', sa.Integer(), nullable=False, server_default='2'),
        sa.Column('critical_consecutive_failures', sa.Integer(), nullable=False, server_default='5'),
        sa.Column('error_rate_window_hours', sa.Integer(), nullable=False, server_default='24'),
        sa.Column('alert_cooldown_minutes', sa.Integer(), nullable=False, server_default='60'),
        sa.Column('last_warning_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('last_critical_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('alerts_enabled', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_job_alert_thresholds_id', 'job_alert_thresholds', ['id'])
    op.create_index('ix_job_alert_thresholds_job_id', 'job_alert_thresholds', ['job_id'], unique=True)

def downgrade() -> None:
    op.drop_index('ix_job_alert_thresholds_job_id', table_name='job_alert_thresholds')
    op.drop_index('ix_job_alert_thresholds_id', table_name='job_alert_thresholds')
    op.drop_table('job_alert_thresholds')
    
    op.drop_index('ix_job_execution_logs_success', table_name='job_execution_logs')
    op.drop_index('ix_job_execution_logs_started_at', table_name='job_execution_logs')
    op.drop_index('ix_job_execution_logs_job_id', table_name='job_execution_logs')
    op.drop_index('ix_job_execution_logs_id', table_name='job_execution_logs')
    op.drop_index('ix_job_exec_recent', table_name='job_execution_logs')
    op.drop_index('ix_job_exec_job_time', table_name='job_execution_logs')
    op.drop_index('ix_job_exec_job_success', table_name='job_execution_logs')
    op.drop_table('job_execution_logs')
    
    op.drop_index('ix_failed_jobs_pending_retry', table_name='failed_job_records')
    op.drop_index('ix_failed_jobs_job_status', table_name='failed_job_records')
    op.drop_index('ix_failed_jobs_entity', table_name='failed_job_records')
    op.drop_index('ix_failed_job_records_status', table_name='failed_job_records')
    op.drop_index('ix_failed_job_records_severity', table_name='failed_job_records')
    op.drop_index('ix_failed_job_records_next_retry_at', table_name='failed_job_records')
    op.drop_index('ix_failed_job_records_job_id', table_name='failed_job_records')
    op.drop_index('ix_failed_job_records_id', table_name='failed_job_records')
    op.drop_index('ix_failed_job_records_entity_type', table_name='failed_job_records')
    op.drop_index('ix_failed_job_records_entity_id', table_name='failed_job_records')
    op.drop_index('ix_failed_job_records_created_at', table_name='failed_job_records')
    op.drop_table('failed_job_records')
    
    sa.Enum('PENDING', 'RETRYING', 'RESOLVED', 'ABANDONED', name='failedjobstatus').drop(op.get_bind())
    sa.Enum('LOW', 'MEDIUM', 'HIGH', 'CRITICAL', name='jobseverity').drop(op.get_bind())
