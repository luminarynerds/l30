"""Add patron onboarding progress and analytics tables

Revision ID: e1f2a3b4c5d6
Revises: cac407a9437b
Create Date: 2026-02-08
"""
from alembic import op
import sqlalchemy as sa

# revision identifiers
revision = 'e1f2a3b4c5d6'
down_revision = 'cac407a9437b'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Patron onboarding progress table
    op.create_table(
        'patron_onboarding_progress',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('patron_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, unique=True, index=True),
        sa.Column('step_welcome_completed', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('step_preferences_completed', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('step_branch_completed', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('step_tour_completed', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('step_complete_completed', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('current_step', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('preferred_genres', sa.Text(), nullable=True),
        sa.Column('preferred_formats', sa.Text(), nullable=True),
        sa.Column('reading_goal', sa.String(20), nullable=True),
        sa.Column('skipped', sa.Boolean(), nullable=False, server_default='0'),
        sa.Column('skipped_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('started_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    # Onboarding analytics events table
    op.create_table(
        'onboarding_analytics_events',
        sa.Column('id', sa.Integer(), primary_key=True, index=True),
        sa.Column('patron_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('event_type', sa.String(50), nullable=False),
        sa.Column('step_number', sa.Integer(), nullable=True),
        sa.Column('step_name', sa.String(50), nullable=True),
        sa.Column('metadata', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table('onboarding_analytics_events')
    op.drop_table('patron_onboarding_progress')
