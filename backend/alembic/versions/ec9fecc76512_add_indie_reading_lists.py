"""
add_indie_reading_lists

Revision ID: ec9fecc76512
Revises: 9f57ad170154
Create Date: 2026-01-26 09:57:26.488683
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'ec9fecc76512'
down_revision: Union[str, None] = '9f57ad170154'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # Create indie_reading_lists table
    op.create_table(
        'indie_reading_lists',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('is_public', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
    )
    op.create_index(op.f('ix_indie_reading_lists_id'), 'indie_reading_lists', ['id'], unique=False)
    op.create_index(op.f('ix_indie_reading_lists_user_id'), 'indie_reading_lists', ['user_id'], unique=False)

    # Create indie_reading_list_items table
    op.create_table(
        'indie_reading_list_items',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('list_id', sa.Integer(), nullable=False),
        sa.Column('ebook_id', sa.Integer(), nullable=False),
        sa.Column('added_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('display_order', sa.Integer(), nullable=False, server_default='0'),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['list_id'], ['indie_reading_lists.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['ebook_id'], ['indie_ebooks.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('list_id', 'ebook_id', name='uq_indie_reading_list_ebook')
    )
    op.create_index(op.f('ix_indie_reading_list_items_id'), 'indie_reading_list_items', ['id'], unique=False)
    op.create_index(op.f('ix_indie_reading_list_items_list_id'), 'indie_reading_list_items', ['list_id'], unique=False)
    op.create_index(op.f('ix_indie_reading_list_items_ebook_id'), 'indie_reading_list_items', ['ebook_id'], unique=False)

def downgrade() -> None:
    op.drop_index(op.f('ix_indie_reading_list_items_ebook_id'), table_name='indie_reading_list_items')
    op.drop_index(op.f('ix_indie_reading_list_items_list_id'), table_name='indie_reading_list_items')
    op.drop_index(op.f('ix_indie_reading_list_items_id'), table_name='indie_reading_list_items')
    op.drop_table('indie_reading_list_items')

    op.drop_index(op.f('ix_indie_reading_lists_user_id'), table_name='indie_reading_lists')
    op.drop_index(op.f('ix_indie_reading_lists_id'), table_name='indie_reading_lists')
    op.drop_table('indie_reading_lists')
