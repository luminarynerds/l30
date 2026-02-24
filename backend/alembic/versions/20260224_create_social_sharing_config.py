"""
Create social_sharing_config table for persisting admin sharing settings.

Revision ID: 20260224_sharing_config
Revises: merge_all_heads_20260221
Create Date: 2026-02-24 00:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '20260224_sharing_config'
down_revision: Union[str, None] = 'merge_all_heads_20260221'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'social_sharing_config',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('sharing_enabled', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('share_buttons_enabled', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('share_counts_enabled', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('default_message_template', sa.Text(), nullable=True),
        sa.Column('twitter_handle', sa.String(length=100), nullable=True),
        sa.Column('facebook_app_id', sa.String(length=100), nullable=True),
        sa.Column('linkedin_enabled', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('pinterest_enabled', sa.Boolean(), nullable=False, server_default=sa.text('false')),
        sa.Column('email_enabled', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('copy_link_enabled', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('og_default_image', sa.String(length=500), nullable=True),
        sa.Column('utm_tracking_enabled', sa.Boolean(), nullable=False, server_default=sa.text('false')),
        sa.Column('utm_source', sa.String(length=200), nullable=True),
        sa.Column('utm_medium', sa.String(length=200), nullable=True),
        sa.Column('updated_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['updated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_social_sharing_config_id'), 'social_sharing_config', ['id'])


def downgrade() -> None:
    op.drop_index(op.f('ix_social_sharing_config_id'), table_name='social_sharing_config')
    op.drop_table('social_sharing_config')
