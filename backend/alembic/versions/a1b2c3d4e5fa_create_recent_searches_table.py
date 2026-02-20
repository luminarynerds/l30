"""
create_recent_searches_table

Revision ID: a1b2c3d4e5fa
Revises: f8e672d106cf
Create Date: 2026-02-20 10:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'a1b2c3d4e5fa'
down_revision: Union[str, None] = 'f8e672d106cf'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create recent_searches table
    op.create_table(
        'recent_searches',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('query', sa.String(length=500), nullable=False),
        sa.Column('search_type', sa.String(length=50), nullable=True),
        sa.Column('result_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_recent_searches_id', 'recent_searches', ['id'])
    op.create_index('ix_recent_searches_user_id', 'recent_searches', ['user_id'])
    op.create_index('ix_recent_searches_user_id_created_at', 'recent_searches', ['user_id', 'created_at'], unique=False)


def downgrade() -> None:
    op.drop_index('ix_recent_searches_user_id_created_at', table_name='recent_searches')
    op.drop_index('ix_recent_searches_user_id', table_name='recent_searches')
    op.drop_index('ix_recent_searches_id', table_name='recent_searches')
    op.drop_table('recent_searches')
