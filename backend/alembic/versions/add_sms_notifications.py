"""
add_sms_notifications

Revision ID: add_sms_notifications
Revises: add_event_reviews
Create Date: 2026-01-29

This migration adds:
- SMS notification preferences to notification_preferences table
- SMS queue table for queuing outgoing SMS messages
- SMS delivery log for tracking delivery status
- SMS cost records for tracking costs per patron/notification type
- SMS templates for configurable message templates
- SMS opt-out tracking for STOP/START handling
- Do Not Disturb hours configuration
- Phone verification tracking
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'add_sms_notifications'
down_revision: Union[str, None] = 'add_event_reviews'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enum types for SMS
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE smsdeliverystatus AS ENUM (
                'pending',
                'sent',
                'delivered',
                'failed',
                'undelivered',
                'cancelled',
                'queued_dnd'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE smsnotificationtype AS ENUM (
                'hold_ready',
                'due_date_reminder',
                'overdue_notice',
                'checkout_receipt',
                'event_reminder',
                'event_cancelled',
                'event_updated',
                'phone_verification',
                'account_alert',
                'ad_hoc'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    # Add event notification types to existing notificationtype enum
    op.execute("""
        DO $$ BEGIN
            ALTER TYPE notificationtype ADD VALUE IF NOT EXISTS 'event_reminder';
            ALTER TYPE notificationtype ADD VALUE IF NOT EXISTS 'event_cancelled';
            ALTER TYPE notificationtype ADD VALUE IF NOT EXISTS 'event_updated';
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    # Add SMS columns to notification_preferences table
    op.add_column('notification_preferences',
        sa.Column('sms_notifications_enabled', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('notification_preferences',
        sa.Column('sms_phone_number', sa.String(20), nullable=True))
    op.add_column('notification_preferences',
        sa.Column('sms_phone_verified', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('notification_preferences',
        sa.Column('sms_phone_verified_at', sa.DateTime(timezone=True), nullable=True))

    # SMS notification type preferences
    op.add_column('notification_preferences',
        sa.Column('sms_checkout_receipt', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('notification_preferences',
        sa.Column('sms_due_date_reminder', sa.Boolean(), nullable=False, server_default='true'))
    op.add_column('notification_preferences',
        sa.Column('sms_overdue_notice', sa.Boolean(), nullable=False, server_default='true'))
    op.add_column('notification_preferences',
        sa.Column('sms_hold_ready', sa.Boolean(), nullable=False, server_default='true'))
    op.add_column('notification_preferences',
        sa.Column('sms_hold_expiring', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('notification_preferences',
        sa.Column('sms_hold_cancelled', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('notification_preferences',
        sa.Column('sms_fine_notice', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('notification_preferences',
        sa.Column('sms_event_reminder', sa.Boolean(), nullable=False, server_default='true'))

    # SMS timing preferences
    op.add_column('notification_preferences',
        sa.Column('sms_due_date_reminder_days', sa.Integer(), nullable=False, server_default='1'))
    op.add_column('notification_preferences',
        sa.Column('sms_event_reminder_hours', sa.Integer(), nullable=False, server_default='24'))

    # Create sms_queue table
    op.create_table(
        'sms_queue',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('notification_type', sa.Enum(
            'hold_ready', 'due_date_reminder', 'overdue_notice', 'checkout_receipt',
            'event_reminder', 'event_cancelled', 'event_updated', 'phone_verification',
            'account_alert', 'ad_hoc',
            name='smsnotificationtype', create_type=False
        ), nullable=False),
        sa.Column('status', sa.Enum(
            'pending', 'sent', 'delivered', 'failed', 'undelivered', 'cancelled', 'queued_dnd',
            name='smsdeliverystatus', create_type=False
        ), nullable=False, server_default='pending'),
        sa.Column('recipient_phone', sa.String(20), nullable=False),
        sa.Column('recipient_name', sa.String(200), nullable=True),
        sa.Column('message_body', sa.Text(), nullable=False),
        sa.Column('message_segments', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('context_data', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('twilio_sid', sa.String(50), nullable=True),
        sa.Column('twilio_status', sa.String(50), nullable=True),
        sa.Column('twilio_error_code', sa.String(20), nullable=True),
        sa.Column('twilio_error_message', sa.Text(), nullable=True),
        sa.Column('scheduled_for', sa.DateTime(timezone=True), nullable=False),
        sa.Column('sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('delivered_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('failed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('failure_reason', sa.Text(), nullable=True),
        sa.Column('retry_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('max_retries', sa.Integer(), nullable=False, server_default='3'),
        sa.Column('next_retry_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cost_cents', sa.Integer(), nullable=True),
        sa.Column('initiated_by_user_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['initiated_by_user_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_sms_queue_id', 'sms_queue', ['id'])
    op.create_index('ix_sms_queue_user_id', 'sms_queue', ['user_id'])
    op.create_index('ix_sms_queue_notification_type', 'sms_queue', ['notification_type'])
    op.create_index('ix_sms_queue_status', 'sms_queue', ['status'])
    op.create_index('ix_sms_queue_scheduled_for', 'sms_queue', ['scheduled_for'])
    op.create_index('ix_sms_queue_recipient_phone', 'sms_queue', ['recipient_phone'])
    op.create_index('ix_sms_queue_twilio_sid', 'sms_queue', ['twilio_sid'])
    op.create_index('ix_sms_queue_status_scheduled', 'sms_queue', ['status', 'scheduled_for'])
    op.create_index('ix_sms_queue_user_type', 'sms_queue', ['user_id', 'notification_type'])

    # Create sms_delivery_log table
    op.create_table(
        'sms_delivery_log',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('sms_queue_id', sa.Integer(), nullable=False),
        sa.Column('previous_status', sa.String(50), nullable=True),
        sa.Column('new_status', sa.String(50), nullable=False),
        sa.Column('twilio_sid', sa.String(50), nullable=True),
        sa.Column('twilio_status', sa.String(50), nullable=True),
        sa.Column('twilio_error_code', sa.String(20), nullable=True),
        sa.Column('twilio_error_message', sa.Text(), nullable=True),
        sa.Column('raw_callback_data', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['sms_queue_id'], ['sms_queue.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_sms_delivery_log_id', 'sms_delivery_log', ['id'])
    op.create_index('ix_sms_delivery_log_sms_queue_id', 'sms_delivery_log', ['sms_queue_id'])

    # Create sms_cost_records table
    op.create_table(
        'sms_cost_records',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('year', sa.Integer(), nullable=False),
        sa.Column('month', sa.Integer(), nullable=False),
        sa.Column('notification_type', sa.Enum(
            'hold_ready', 'due_date_reminder', 'overdue_notice', 'checkout_receipt',
            'event_reminder', 'event_cancelled', 'event_updated', 'phone_verification',
            'account_alert', 'ad_hoc',
            name='smsnotificationtype', create_type=False
        ), nullable=False),
        sa.Column('messages_sent', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('messages_delivered', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('messages_failed', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_segments', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('total_cost_cents', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id', 'year', 'month', 'notification_type', name='uq_sms_cost_user_period_type')
    )
    op.create_index('ix_sms_cost_records_id', 'sms_cost_records', ['id'])
    op.create_index('ix_sms_cost_records_user_id', 'sms_cost_records', ['user_id'])
    op.create_index('ix_sms_cost_records_year', 'sms_cost_records', ['year'])
    op.create_index('ix_sms_cost_records_month', 'sms_cost_records', ['month'])
    op.create_index('ix_sms_cost_period', 'sms_cost_records', ['year', 'month'])

    # Create sms_templates table
    op.create_table(
        'sms_templates',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('notification_type', sa.Enum(
            'hold_ready', 'due_date_reminder', 'overdue_notice', 'checkout_receipt',
            'event_reminder', 'event_cancelled', 'event_updated', 'phone_verification',
            'account_alert', 'ad_hoc',
            name='smsnotificationtype', create_type=False
        ), nullable=False, unique=True),
        sa.Column('template_body', sa.Text(), nullable=False),
        sa.Column('max_chars', sa.Integer(), nullable=False, server_default='160'),
        sa.Column('allow_multipart', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('max_segments', sa.Integer(), nullable=False, server_default='3'),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_by_user_id', sa.Integer(), nullable=True),
        sa.Column('updated_by_user_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['created_by_user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['updated_by_user_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_sms_templates_id', 'sms_templates', ['id'])

    # Create sms_opt_outs table
    op.create_table(
        'sms_opt_outs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('phone_number', sa.String(20), nullable=False, unique=True),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('opted_out_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('opt_out_message', sa.Text(), nullable=True),
        sa.Column('twilio_sid', sa.String(50), nullable=True),
        sa.Column('opted_in_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_sms_opt_outs_id', 'sms_opt_outs', ['id'])
    op.create_index('ix_sms_opt_outs_phone_number', 'sms_opt_outs', ['phone_number'], unique=True)
    op.create_index('ix_sms_opt_outs_user_id', 'sms_opt_outs', ['user_id'])

    # Create do_not_disturb_hours table
    op.create_table(
        'do_not_disturb_hours',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('start_time', sa.Time(), nullable=False, server_default='21:00:00'),
        sa.Column('end_time', sa.Time(), nullable=False, server_default='08:00:00'),
        sa.Column('timezone', sa.String(50), nullable=False, server_default="'America/New_York'"),
        sa.Column('active_days', postgresql.JSON(astext_type=sa.Text()), nullable=False, server_default='[0, 1, 2, 3, 4, 5, 6]'),
        sa.Column('is_enabled', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id', name='uq_dnd_user')
    )
    op.create_index('ix_do_not_disturb_hours_id', 'do_not_disturb_hours', ['id'])
    op.create_index('ix_do_not_disturb_hours_user_id', 'do_not_disturb_hours', ['user_id'])

    # Create phone_verifications table
    op.create_table(
        'phone_verifications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('phone_number', sa.String(20), nullable=False),
        sa.Column('verification_code_hash', sa.String(255), nullable=False),
        sa.Column('attempts', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('max_attempts', sa.Integer(), nullable=False, server_default='3'),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('verified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_verified', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('twilio_sid', sa.String(50), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_phone_verifications_id', 'phone_verifications', ['id'])
    op.create_index('ix_phone_verifications_user_id', 'phone_verifications', ['user_id'])
    op.create_index('ix_phone_verification_user_phone', 'phone_verifications', ['user_id', 'phone_number'])

    # Insert default global DND configuration
    op.execute("""
        INSERT INTO do_not_disturb_hours (user_id, start_time, end_time, timezone, active_days, is_enabled)
        VALUES (NULL, '21:00:00', '08:00:00', 'America/New_York', '[0, 1, 2, 3, 4, 5, 6]', true)
        ON CONFLICT DO NOTHING;
    """)


def downgrade() -> None:
    # Drop tables in reverse order
    op.drop_table('phone_verifications')
    op.drop_table('do_not_disturb_hours')
    op.drop_table('sms_opt_outs')
    op.drop_table('sms_templates')
    op.drop_table('sms_cost_records')
    op.drop_table('sms_delivery_log')
    op.drop_table('sms_queue')

    # Remove SMS columns from notification_preferences
    op.drop_column('notification_preferences', 'sms_event_reminder_hours')
    op.drop_column('notification_preferences', 'sms_due_date_reminder_days')
    op.drop_column('notification_preferences', 'sms_event_reminder')
    op.drop_column('notification_preferences', 'sms_fine_notice')
    op.drop_column('notification_preferences', 'sms_hold_cancelled')
    op.drop_column('notification_preferences', 'sms_hold_expiring')
    op.drop_column('notification_preferences', 'sms_hold_ready')
    op.drop_column('notification_preferences', 'sms_overdue_notice')
    op.drop_column('notification_preferences', 'sms_due_date_reminder')
    op.drop_column('notification_preferences', 'sms_checkout_receipt')
    op.drop_column('notification_preferences', 'sms_phone_verified_at')
    op.drop_column('notification_preferences', 'sms_phone_verified')
    op.drop_column('notification_preferences', 'sms_phone_number')
    op.drop_column('notification_preferences', 'sms_notifications_enabled')

    # Drop enum types
    op.execute('DROP TYPE IF EXISTS smsdeliverystatus')
    op.execute('DROP TYPE IF EXISTS smsnotificationtype')
