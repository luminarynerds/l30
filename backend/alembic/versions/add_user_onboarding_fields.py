"""Add user onboarding tracking fields

Revision ID: onboard001
Revises: 63302d5bedfb
Create Date: 2026-02-02

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = 'onboard001'
down_revision = '63302d5bedfb'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add onboarding tracking fields to users table
    op.add_column('users', sa.Column('onboarding_completed_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('users', sa.Column('onboarding_version', sa.String(20), nullable=True, server_default='1.0'))
    op.add_column('users', sa.Column('onboarding_skipped', sa.Boolean(), nullable=False, server_default='false'))
    op.add_column('users', sa.Column('show_tooltips', sa.Boolean(), nullable=False, server_default='true'))
    op.add_column('users', sa.Column('show_feature_highlights', sa.Boolean(), nullable=False, server_default='true'))
    op.add_column('users', sa.Column('first_login_at', sa.DateTime(timezone=True), nullable=True))
    op.add_column('users', sa.Column('getting_started_progress', sa.Text(), nullable=True))  # JSON string for checklist state

    # Create index for querying users who haven't completed onboarding
    op.create_index('ix_users_onboarding_completed_at', 'users', ['onboarding_completed_at'], unique=False)


def downgrade() -> None:
    op.drop_index('ix_users_onboarding_completed_at', table_name='users')
    op.drop_column('users', 'getting_started_progress')
    op.drop_column('users', 'first_login_at')
    op.drop_column('users', 'show_feature_highlights')
    op.drop_column('users', 'show_tooltips')
    op.drop_column('users', 'onboarding_skipped')
    op.drop_column('users', 'onboarding_version')
    op.drop_column('users', 'onboarding_completed_at')
