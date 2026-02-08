"""
add_patron_notifications_table

Revision ID: e9f0a1b2c3d4
Revises: b3f7a9c2d1e4
Create Date: 2026-02-08 12:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'e9f0a1b2c3d4'
down_revision: Union[str, None] = 'b3f7a9c2d1e4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'patron_notifications',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('patron_id', sa.Integer(), nullable=False),
        sa.Column('category', sa.String(length=50), nullable=False),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('message', sa.Text(), nullable=False),
        sa.Column('source_event_type', sa.String(length=100), nullable=False),
        sa.Column('source_event_id', sa.String(length=36), nullable=False),
        sa.Column('related_loan_id', sa.String(length=36), nullable=True),
        sa.Column('related_hold_id', sa.String(length=36), nullable=True),
        sa.Column('related_fine_id', sa.String(length=36), nullable=True),
        sa.Column('related_item_title', sa.String(length=500), nullable=True),
        sa.Column('is_read', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('read_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('is_dismissed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('dismissed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('action_url', sa.String(length=500), nullable=True),
        sa.Column('action_label', sa.String(length=100), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['patron_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_patron_notifications_id', 'patron_notifications', ['id'], unique=False)
    op.create_index('ix_patron_notifications_patron_id', 'patron_notifications', ['patron_id'], unique=False)
    op.create_index('ix_patron_notifications_category', 'patron_notifications', ['category'], unique=False)
    op.create_index('ix_patron_notifications_source_event_type', 'patron_notifications', ['source_event_type'], unique=False)
    op.create_index('ix_patron_notifications_source_event_id', 'patron_notifications', ['source_event_id'], unique=True)
    op.create_index('ix_patron_notifications_is_read', 'patron_notifications', ['is_read'], unique=False)
    op.create_index('ix_patron_notifications_created_at', 'patron_notifications', ['created_at'], unique=False)


def downgrade() -> None:
    op.drop_index('ix_patron_notifications_created_at', table_name='patron_notifications')
    op.drop_index('ix_patron_notifications_is_read', table_name='patron_notifications')
    op.drop_index('ix_patron_notifications_source_event_id', table_name='patron_notifications')
    op.drop_index('ix_patron_notifications_source_event_type', table_name='patron_notifications')
    op.drop_index('ix_patron_notifications_category', table_name='patron_notifications')
    op.drop_index('ix_patron_notifications_patron_id', table_name='patron_notifications')
    op.drop_index('ix_patron_notifications_id', table_name='patron_notifications')
    op.drop_table('patron_notifications')
