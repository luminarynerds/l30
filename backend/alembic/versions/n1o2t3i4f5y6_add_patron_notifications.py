"""add patron notifications

Revision ID: n1o2t3i4f5y6
Revises: a58748924639
Create Date: 2026-01-27 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'n1o2t3i4f5y6'
down_revision = 'a58748924639'
branch_labels = None
depends_on = None


def upgrade():
    # Create enum types (with error handling for idempotency)
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE notificationtype AS ENUM (
                'checkout_receipt',
                'due_date_reminder',
                'overdue_notice',
                'hold_ready',
                'hold_expiring',
                'hold_cancelled',
                'fine_notice',
                'account_locked'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE notificationstatus AS ENUM (
                'pending',
                'sent',
                'failed',
                'cancelled'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)

    # Create notification_preferences table
    op.create_table(
        'notification_preferences',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('email_checkout_receipt', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('email_due_date_reminder', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('email_overdue_notice', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('email_hold_ready', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('email_hold_expiring', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('email_hold_cancelled', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('email_fine_notice', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('due_date_reminder_days', sa.Integer(), nullable=False, server_default='2'),
        sa.Column('hold_expiring_reminder_days', sa.Integer(), nullable=False, server_default='2'),
        sa.Column('overdue_notice_intervals', postgresql.JSON(astext_type=sa.Text()), nullable=False, server_default='[1, 7, 14]'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_notification_preferences_user_id', 'notification_preferences', ['user_id'], unique=True)

    # Create notification_queue table
    op.create_table(
        'notification_queue',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('notification_type', sa.Enum(
            'checkout_receipt', 'due_date_reminder', 'overdue_notice', 'hold_ready',
            'hold_expiring', 'hold_cancelled', 'fine_notice', 'account_locked',
            name='notificationtype', create_type=False
        ), nullable=False),
        sa.Column('status', sa.Enum(
            'pending', 'sent', 'failed', 'cancelled',
            name='notificationstatus', create_type=False
        ), nullable=False, server_default='pending'),
        sa.Column('recipient_email', sa.String(255), nullable=False),
        sa.Column('subject', sa.String(500), nullable=False),
        sa.Column('html_body', sa.Text(), nullable=False),
        sa.Column('context_data', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('scheduled_for', sa.DateTime(timezone=True), nullable=False),
        sa.Column('sent_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('failed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('failure_reason', sa.Text(), nullable=True),
        sa.Column('retry_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_notification_queue_user_id', 'notification_queue', ['user_id'])
    op.create_index('ix_notification_queue_notification_type', 'notification_queue', ['notification_type'])
    op.create_index('ix_notification_queue_status', 'notification_queue', ['status'])
    op.create_index('ix_notification_queue_scheduled_for', 'notification_queue', ['scheduled_for'])

    # Create notification_history table
    op.create_table(
        'notification_history',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('notification_type', sa.Enum(
            'checkout_receipt', 'due_date_reminder', 'overdue_notice', 'hold_ready',
            'hold_expiring', 'hold_cancelled', 'fine_notice', 'account_locked',
            name='notificationtype', create_type=False
        ), nullable=False),
        sa.Column('recipient_email', sa.String(255), nullable=False),
        sa.Column('subject', sa.String(500), nullable=False),
        sa.Column('context_data', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('sent_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('success', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_notification_history_user_id', 'notification_history', ['user_id'])
    op.create_index('ix_notification_history_notification_type', 'notification_history', ['notification_type'])
    op.create_index('ix_notification_history_sent_at', 'notification_history', ['sent_at'])


def downgrade():
    # Drop tables
    op.drop_table('notification_history')
    op.drop_table('notification_queue')
    op.drop_table('notification_preferences')

    # Drop enum types
    op.execute('DROP TYPE notificationstatus')
    op.execute('DROP TYPE notificationtype')
