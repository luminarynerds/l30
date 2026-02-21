"""
Create notification failure tracking tables.

Creates tables for:
- failed_notification_records: Dead letter queue for email/SMS delivery failures
- notification_metrics: Aggregated delivery metrics for alerting

Addresses Monitoring Checklist Items #1 (email DLQ) and #2 (SMS metrics).

Revision ID: 014_create_notification_failure_tables
Revises: 013_create_positivity_entries_table
Create Date: 2026-02-21 01:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '014_create_notification_failure_tables'
down_revision: Union[str, None] = '013_create_positivity_entries_table'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create notification channel enum
    notification_channel = sa.Enum('email', 'sms', name='notificationchannel')
    notification_channel.create(op.get_bind(), checkfirst=True)

    # Create notification failure status enum
    notification_failure_status = sa.Enum(
        'pending', 'retrying', 'delivered', 'abandoned',
        name='notificationfailurestatus'
    )
    notification_failure_status.create(op.get_bind(), checkfirst=True)

    # Create failed_notification_records table
    op.create_table(
        'failed_notification_records',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('channel', sa.Enum('email', 'sms', name='notificationchannel'), nullable=False),
        sa.Column('template_name', sa.String(length=255), nullable=False),
        sa.Column('recipient_hash', sa.String(length=64), nullable=False),
        sa.Column('recipient_hint', sa.String(length=20), nullable=True),
        sa.Column('subject', sa.String(length=500), nullable=True),
        sa.Column('send_params', sa.JSON(), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=False),
        sa.Column('error_type', sa.String(length=255), nullable=True),
        sa.Column('http_status_code', sa.Integer(), nullable=True),
        sa.Column(
            'status',
            sa.Enum('pending', 'retrying', 'delivered', 'abandoned', name='notificationfailurestatus'),
            nullable=False,
        ),
        sa.Column('retry_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('max_retries', sa.Integer(), nullable=False, server_default='3'),
        sa.Column('last_retry_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('next_retry_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('delivered_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_failed_notification_records_id', 'failed_notification_records', ['id'])
    op.create_index('ix_failed_notif_channel', 'failed_notification_records', ['channel'])
    op.create_index('ix_failed_notif_template', 'failed_notification_records', ['template_name'])
    op.create_index('ix_failed_notif_status', 'failed_notification_records', ['status'])
    op.create_index('ix_failed_notif_next_retry', 'failed_notification_records', ['next_retry_at'])
    op.create_index('ix_failed_notif_created_at', 'failed_notification_records', ['created_at'])
    op.create_index('ix_failed_notif_channel_status', 'failed_notification_records', ['channel', 'status'])
    op.create_index('ix_failed_notif_template_status', 'failed_notification_records', ['template_name', 'status'])
    op.create_index('ix_failed_notif_pending_retry', 'failed_notification_records', ['status', 'next_retry_at'])
    op.create_index('ix_failed_notif_created', 'failed_notification_records', ['channel', 'created_at'])

    # Create notification_metrics table
    op.create_table(
        'notification_metrics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('channel', sa.Enum('email', 'sms', name='notificationchannel'), nullable=False),
        sa.Column('template_name', sa.String(length=255), nullable=False),
        sa.Column('window_start', sa.DateTime(timezone=True), nullable=False),
        sa.Column('sent_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('success_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('failure_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('timeout_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_notification_metrics_id', 'notification_metrics', ['id'])
    op.create_index(
        'ix_notif_metrics_lookup', 'notification_metrics',
        ['channel', 'template_name', 'window_start'], unique=True,
    )


def downgrade() -> None:
    op.drop_table('notification_metrics')
    op.drop_table('failed_notification_records')
    sa.Enum(name='notificationfailurestatus').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='notificationchannel').drop(op.get_bind(), checkfirst=True)
