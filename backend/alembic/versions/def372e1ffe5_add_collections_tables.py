"""
add_collections_tables

Create collections and collection_items tables for curated indie ebook collections.

Revision ID: def372e1ffe5
Revises: 75a89c68a0dd
Create Date: 2026-01-26 09:57:22.983796
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = 'def372e1ffe5'
down_revision: Union[str, None] = '75a89c68a0dd'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # Create collections table
    op.create_table(
        'collections',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('slug', sa.String(100), nullable=False),
        sa.Column('collection_type', sa.String(50), nullable=False, server_default='curated'),
        sa.Column('is_public', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('created_by_id', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('display_order', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('cover_image_url', sa.String(500), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('slug')
    )
    op.create_index('ix_collections_id', 'collections', ['id'])
    op.create_index('ix_collections_slug', 'collections', ['slug'])
    op.create_index('ix_collections_is_public', 'collections', ['is_public'])
    op.create_index('ix_collections_collection_type', 'collections', ['collection_type'])

    # Create collection_items table
    op.create_table(
        'collection_items',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('collection_id', sa.Integer(), nullable=False),
        sa.Column('ebook_id', sa.Integer(), nullable=False),
        sa.Column('added_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('display_order', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('curator_note', sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.ForeignKeyConstraint(['collection_id'], ['collections.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['ebook_id'], ['indie_ebooks.id'], ondelete='CASCADE'),
        sa.UniqueConstraint('collection_id', 'ebook_id', name='uq_collection_ebook')
    )
    op.create_index('ix_collection_items_id', 'collection_items', ['id'])
    op.create_index('ix_collection_items_collection_id', 'collection_items', ['collection_id'])
    op.create_index('ix_collection_items_ebook_id', 'collection_items', ['ebook_id'])

def downgrade() -> None:
    # Drop collection_items table
    op.drop_index('ix_collection_items_ebook_id', 'collection_items')
    op.drop_index('ix_collection_items_collection_id', 'collection_items')
    op.drop_index('ix_collection_items_id', 'collection_items')
    op.drop_table('collection_items')

    # Drop collections table
    op.drop_index('ix_collections_collection_type', 'collections')
    op.drop_index('ix_collections_is_public', 'collections')
    op.drop_index('ix_collections_slug', 'collections')
    op.drop_index('ix_collections_id', 'collections')
    op.drop_table('collections')
