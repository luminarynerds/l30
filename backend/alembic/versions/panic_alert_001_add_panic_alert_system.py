"""Add panic alert system tables

This migration adds support for the discreet panic alert system for staff safety:
1. panic_alerts table - Records of triggered alerts
2. panic_alert_notification_preferences table - Manager/admin notification settings

Revision ID: panic_alert_001
Revises: v1_add_external_resources
Create Date: 2026-02-05 15:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'panic_alert_001'
down_revision: Union[str, None] = 'v1_add_external_resources'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create panic_alerts table
    op.create_table(
        'panic_alerts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('triggered_by_user_id', sa.Integer(), nullable=False),
        sa.Column('branch_id', sa.Integer(), nullable=True),
        sa.Column('activation_source', sa.String(50), nullable=False),
        sa.Column('status', sa.String(50), nullable=False),
        sa.Column('situation_notes', sa.Text(), nullable=True),
        sa.Column('acknowledged_by_user_id', sa.Integer(), nullable=True),
        sa.Column('acknowledged_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('resolution_notes', sa.Text(), nullable=True),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('metadata', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['triggered_by_user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['acknowledged_by_user_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['branch_id'], ['branches.id'], ondelete='SET NULL'),
    )

    # Create indexes on panic_alerts
    op.create_index('ix_panic_alerts_id', 'panic_alerts', ['id'])
    op.create_index('ix_panic_alerts_triggered_by_user_id', 'panic_alerts', ['triggered_by_user_id'])
    op.create_index('ix_panic_alerts_branch_id', 'panic_alerts', ['branch_id'])
    op.create_index('ix_panic_alerts_status', 'panic_alerts', ['status'])
    op.create_index('ix_panic_alerts_created_at', 'panic_alerts', ['created_at'])
    op.create_index('ix_panic_alerts_activation_source', 'panic_alerts', ['activation_source'])

    # Create panic_alert_notification_preferences table
    op.create_table(
        'panic_alert_notification_preferences',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False, unique=True),
        sa.Column('receive_panic_alerts', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('notify_via_email', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('notify_via_sms', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('notify_via_in_app', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('notify_for_all_branches', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('branch_ids', sa.JSON(), nullable=True),
        sa.Column('sound_enabled', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('vibration_enabled', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
    )

    # Create indexes on panic_alert_notification_preferences
    op.create_index('ix_panic_alert_notification_preferences_id', 'panic_alert_notification_preferences', ['id'])
    op.create_index('ix_panic_alert_notification_preferences_user_id', 'panic_alert_notification_preferences', ['user_id'])
    op.create_index('ix_panic_alert_notification_preferences_receive', 'panic_alert_notification_preferences', ['receive_panic_alerts'])


def downgrade() -> None:
    # Drop indexes on panic_alert_notification_preferences
    op.drop_index('ix_panic_alert_notification_preferences_receive', 'panic_alert_notification_preferences')
    op.drop_index('ix_panic_alert_notification_preferences_user_id', 'panic_alert_notification_preferences')
    op.drop_index('ix_panic_alert_notification_preferences_id', 'panic_alert_notification_preferences')

    # Drop panic_alert_notification_preferences table
    op.drop_table('panic_alert_notification_preferences')

    # Drop indexes on panic_alerts
    op.drop_index('ix_panic_alerts_activation_source', 'panic_alerts')
    op.drop_index('ix_panic_alerts_created_at', 'panic_alerts')
    op.drop_index('ix_panic_alerts_status', 'panic_alerts')
    op.drop_index('ix_panic_alerts_branch_id', 'panic_alerts')
    op.drop_index('ix_panic_alerts_triggered_by_user_id', 'panic_alerts')
    op.drop_index('ix_panic_alerts_id', 'panic_alerts')

    # Drop panic_alerts table
    op.drop_table('panic_alerts')
