"""Add Project Gutenberg integration tables.

This migration creates tables for integrating Project Gutenberg's
free public domain ebook catalog into the library system.

Tables created:
- gutenberg_books: Cached book metadata from Gutenberg
- gutenberg_downloads: Track patron downloads for analytics
- gutenberg_favorites: Patron bookmarks/favorites
- gutenberg_sync_status: Track catalog sync progress

Revision ID: gutenberg001
Revises: learn001
Create Date: 2026-01-30
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = 'gutenberg001'
down_revision: Union[str, None] = 'learn001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create Project Gutenberg integration tables."""

    # Create enum for download formats
    op.execute("""
        CREATE TYPE gutenbergformat AS ENUM (
            'epub', 'kindle', 'html', 'plain_text', 'pdf'
        )
    """)

    # Create gutenberg_books table
    op.create_table(
        'gutenberg_books',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('gutenberg_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=1000), nullable=False),
        sa.Column('authors', sa.Text(), nullable=True),  # JSON array
        sa.Column('subjects', sa.Text(), nullable=True),  # JSON array
        sa.Column('bookshelves', sa.Text(), nullable=True),  # JSON array
        sa.Column('languages', sa.String(length=100), nullable=True),
        sa.Column('copyright_status', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('media_type', sa.String(length=50), nullable=False, server_default="'Text'"),
        sa.Column('formats', sa.Text(), nullable=True),  # JSON object
        sa.Column('cover_url', sa.String(length=1000), nullable=True),
        sa.Column('download_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('catalog_item_id', sa.Integer(), nullable=True),
        sa.Column('last_synced_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['catalog_item_id'], ['catalog_items.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_gutenberg_books_id'), 'gutenberg_books', ['id'], unique=False)
    op.create_index(op.f('ix_gutenberg_books_gutenberg_id'), 'gutenberg_books', ['gutenberg_id'], unique=True)
    op.create_index('ix_gutenberg_books_title', 'gutenberg_books', ['title'], unique=False)
    op.create_index('ix_gutenberg_books_download_count', 'gutenberg_books', ['download_count'], unique=False)
    op.create_index('ix_gutenberg_books_catalog', 'gutenberg_books', ['catalog_item_id'], unique=False)

    # Create gutenberg_downloads table
    op.create_table(
        'gutenberg_downloads',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('book_id', sa.Integer(), nullable=False),
        sa.Column('format', sa.Enum('epub', 'kindle', 'html', 'plain_text', 'pdf', name='gutenbergformat', create_type=False), nullable=False),
        sa.Column('downloaded_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['book_id'], ['gutenberg_books.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_gutenberg_downloads_id'), 'gutenberg_downloads', ['id'], unique=False)
    op.create_index('ix_gutenberg_downloads_user', 'gutenberg_downloads', ['user_id', 'downloaded_at'], unique=False)
    op.create_index('ix_gutenberg_downloads_book', 'gutenberg_downloads', ['book_id'], unique=False)

    # Create gutenberg_favorites table
    op.create_table(
        'gutenberg_favorites',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('book_id', sa.Integer(), nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['book_id'], ['gutenberg_books.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id', 'book_id', name='uq_gutenberg_favorite')
    )
    op.create_index(op.f('ix_gutenberg_favorites_id'), 'gutenberg_favorites', ['id'], unique=False)
    op.create_index('ix_gutenberg_favorites_user', 'gutenberg_favorites', ['user_id'], unique=False)

    # Create gutenberg_sync_status table
    op.create_table(
        'gutenberg_sync_status',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('last_full_sync_at', sa.DateTime(), nullable=True),
        sa.Column('last_incremental_sync_at', sa.DateTime(), nullable=True),
        sa.Column('total_books_synced', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('last_synced_page', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('is_syncing', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('sync_started_at', sa.DateTime(), nullable=True),
        sa.Column('sync_error', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_gutenberg_sync_status_id'), 'gutenberg_sync_status', ['id'], unique=False)


def downgrade() -> None:
    """Remove Project Gutenberg integration tables."""
    op.drop_index(op.f('ix_gutenberg_sync_status_id'), table_name='gutenberg_sync_status')
    op.drop_table('gutenberg_sync_status')

    op.drop_index('ix_gutenberg_favorites_user', table_name='gutenberg_favorites')
    op.drop_index(op.f('ix_gutenberg_favorites_id'), table_name='gutenberg_favorites')
    op.drop_table('gutenberg_favorites')

    op.drop_index('ix_gutenberg_downloads_book', table_name='gutenberg_downloads')
    op.drop_index('ix_gutenberg_downloads_user', table_name='gutenberg_downloads')
    op.drop_index(op.f('ix_gutenberg_downloads_id'), table_name='gutenberg_downloads')
    op.drop_table('gutenberg_downloads')

    op.drop_index('ix_gutenberg_books_catalog', table_name='gutenberg_books')
    op.drop_index('ix_gutenberg_books_download_count', table_name='gutenberg_books')
    op.drop_index('ix_gutenberg_books_title', table_name='gutenberg_books')
    op.drop_index(op.f('ix_gutenberg_books_gutenberg_id'), table_name='gutenberg_books')
    op.drop_index(op.f('ix_gutenberg_books_id'), table_name='gutenberg_books')
    op.drop_table('gutenberg_books')

    # Drop enum
    op.execute('DROP TYPE IF EXISTS gutenbergformat')
