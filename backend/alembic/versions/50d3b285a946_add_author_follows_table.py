"""
add_author_follows_table

Revision ID: 50d3b285a946
Revises: ec9fecc76512
Create Date: 2026-01-26 10:04:47.302318
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = '50d3b285a946'
down_revision: Union[str, None] = 'ec9fecc76512'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # Create author_follows table
    op.create_table(
        'author_follows',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('author_id', sa.Integer(), nullable=False),
        sa.Column('followed_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('notification_enabled', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.ForeignKeyConstraint(['author_id'], ['indie_authors.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id', 'author_id', name='uq_user_author_follow')
    )

    # Create indexes for fast lookups
    op.create_index('ix_author_follows_user_id', 'author_follows', ['user_id'])
    op.create_index('ix_author_follows_author_id', 'author_follows', ['author_id'])

    # Add follower_count to indie_authors table
    op.add_column('indie_authors', sa.Column('follower_count', sa.Integer(), nullable=False, server_default='0'))

def downgrade() -> None:
    # Remove follower_count from indie_authors
    op.drop_column('indie_authors', 'follower_count')

    # Drop indexes
    op.drop_index('ix_author_follows_author_id', table_name='author_follows')
    op.drop_index('ix_author_follows_user_id', table_name='author_follows')

    # Drop table
    op.drop_table('author_follows')
