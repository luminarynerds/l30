"""Add personalization features to user preferences

Revision ID: personalization_001
Revises: 
Create Date: 2025-02-05 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = 'personalization_001'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('user_preferences', sa.Column('dashboard_layout', postgresql.JSONB(), server_default='{}', nullable=True))
    op.add_column('user_preferences', sa.Column('sidebar_collapsed', sa.Boolean(), server_default='false', nullable=True))
    op.add_column('user_preferences', sa.Column('compact_mode', sa.Boolean(), server_default='false', nullable=True))
    op.add_column('user_preferences', sa.Column('favorite_actions', postgresql.JSONB(), server_default='[]', nullable=True))
    op.add_column('user_preferences', sa.Column('action_shortcuts', postgresql.JSONB(), server_default='{}', nullable=True))
    op.add_column('user_preferences', sa.Column('notification_preferences', postgresql.JSONB(), server_default='{}', nullable=True))
    op.add_column('user_preferences', sa.Column('email_digests_enabled', sa.Boolean(), server_default='true', nullable=True))
    op.add_column('user_preferences', sa.Column('digest_frequency', sa.String(length=20), server_default='daily', nullable=True))
    op.add_column('user_preferences', sa.Column('quiet_hours_start', sa.String(length=5), nullable=True))
    op.add_column('user_preferences', sa.Column('quiet_hours_end', sa.String(length=5), nullable=True))
    op.add_column('user_preferences', sa.Column('workflow_templates', postgresql.JSONB(), server_default='[]', nullable=True))
    op.add_column('user_preferences', sa.Column('default_list_view', sa.String(length=20), server_default='grid', nullable=True))
    op.add_column('user_preferences', sa.Column('auto_expand_details', sa.Boolean(), server_default='false', nullable=True))
    op.add_column('user_preferences', sa.Column('keyboard_shortcuts_enabled', sa.Boolean(), server_default='true', nullable=True))
    op.add_column('user_preferences', sa.Column('search_filters_saved', postgresql.JSONB(), server_default='{}', nullable=True))
    op.add_column('user_preferences', sa.Column('focus_timer_duration', sa.Integer(), server_default='25', nullable=True))
    op.add_column('user_preferences', sa.Column('break_duration', sa.Integer(), server_default='5', nullable=True))
    op.add_column('user_preferences', sa.Column('enable_focus_timer', sa.Boolean(), server_default='false', nullable=True))
    op.add_column('user_preferences', sa.Column('enable_break_reminders', sa.Boolean(), server_default='false', nullable=True))


def downgrade() -> None:
    op.drop_column('user_preferences', 'enable_break_reminders')
    op.drop_column('user_preferences', 'enable_focus_timer')
    op.drop_column('user_preferences', 'break_duration')
    op.drop_column('user_preferences', 'focus_timer_duration')
    op.drop_column('user_preferences', 'search_filters_saved')
    op.drop_column('user_preferences', 'keyboard_shortcuts_enabled')
    op.drop_column('user_preferences', 'auto_expand_details')
    op.drop_column('user_preferences', 'default_list_view')
    op.drop_column('user_preferences', 'workflow_templates')
    op.drop_column('user_preferences', 'quiet_hours_end')
    op.drop_column('user_preferences', 'quiet_hours_start')
    op.drop_column('user_preferences', 'digest_frequency')
    op.drop_column('user_preferences', 'email_digests_enabled')
    op.drop_column('user_preferences', 'notification_preferences')
    op.drop_column('user_preferences', 'action_shortcuts')
    op.drop_column('user_preferences', 'favorite_actions')
    op.drop_column('user_preferences', 'compact_mode')
    op.drop_column('user_preferences', 'sidebar_collapsed')
    op.drop_column('user_preferences', 'dashboard_layout')
