"""
Add Publisher and Manga Data Support

Creates comprehensive publisher/imprint management and manga-specific fields:
- Publisher entity with imprint hierarchy
- Manga magazines and serialization tracking
- Publisher series tracking for collection development
- Manga-specific metadata (translator, original title, etc.)
- Out-of-print status tracking for instances and releases

Revision ID: pub_manga_001
Revises: bf_linked_data_001
Create Date: 2026-02-04
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'pub_manga_001'
down_revision: Union[str, None] = 'bf_linked_data_001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enum types
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE publishertype AS ENUM ('publisher', 'imprint', 'independent');
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE publisherregion AS ENUM (
                'north_america', 'europe', 'asia', 'japan',
                'latin_america', 'australia_oceania', 'world'
            );
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE outofprintstatus AS ENUM (
                'in_print', 'limited_availability', 'out_of_print',
                'out_of_print_pending', 'reprinting'
            );
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE contentratingSystem AS ENUM (
                'teen', 'young_adult', 'mature', 'explicit'
            );
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
    """)

    # Create publishers table
    op.create_table(
        'publishers',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=500), nullable=False),
        sa.Column('name_sort', sa.String(length=500), nullable=True),
        sa.Column('display_name', sa.String(length=500), nullable=True),
        sa.Column('publisher_type', postgresql.ENUM('publisher', 'imprint', 'independent', name='publishertype', create_type=False), nullable=False),
        sa.Column('parent_publisher_id', sa.Integer(), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('history', sa.Text(), nullable=True),
        sa.Column('headquarters_location', sa.String(length=500), nullable=True),
        sa.Column('primary_region', postgresql.ENUM('north_america', 'europe', 'asia', 'japan', 'latin_america', 'australia_oceania', 'world', name='publisherregion', create_type=False), nullable=True),
        sa.Column('regions_served', sa.Text(), nullable=True),
        sa.Column('website_url', sa.String(length=1000), nullable=True),
        sa.Column('email', sa.String(length=255), nullable=True),
        sa.Column('phone', sa.String(length=20), nullable=True),
        sa.Column('social_media', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('default_rating_system', postgresql.ENUM('teen', 'young_adult', 'mature', 'explicit', name='contentratingSystem', create_type=False), nullable=True),
        sa.Column('content_ratings_info', sa.Text(), nullable=True),
        sa.Column('viaf_id', sa.String(length=50), nullable=True),
        sa.Column('wikidata_id', sa.String(length=20), nullable=True),
        sa.Column('isni', sa.String(length=20), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['parent_publisher_id'], ['publishers.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name', name='uq_publisher_name'),
    )
    op.create_index('ix_publishers_type_active', 'publishers', ['publisher_type', 'is_active'])
    op.create_index('ix_publishers_parent', 'publishers', ['parent_publisher_id'])
    op.create_index('ix_publishers_region', 'publishers', ['primary_region'])
    op.create_index('ix_publishers_name', 'publishers', ['name'], unique=True)

    # Create manga_magazines table
    op.create_table(
        'manga_magazines',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=500), nullable=False),
        sa.Column('english_name', sa.String(length=500), nullable=True),
        sa.Column('original_language', sa.String(length=10), nullable=False),
        sa.Column('publisher_id', sa.Integer(), nullable=False),
        sa.Column('publication_frequency', sa.String(length=100), nullable=True),
        sa.Column('first_published', sa.Integer(), nullable=True),
        sa.Column('last_published', sa.Integer(), nullable=True),
        sa.Column('is_ongoing', sa.Boolean(), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('target_demographic', sa.String(length=100), nullable=True),
        sa.Column('issn', sa.String(length=10), nullable=True),
        sa.Column('wikidata_id', sa.String(length=20), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['publisher_id'], ['publishers.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name', name='uq_magazine_name'),
    )
    op.create_index('ix_magazines_publisher', 'manga_magazines', ['publisher_id'])
    op.create_index('ix_magazines_ongoing', 'manga_magazines', ['is_ongoing'])
    op.create_index('ix_magazines_name', 'manga_magazines', ['name'], unique=True)

    # Create manga_serializations table
    op.create_table(
        'manga_serializations',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('bibframe_work_id', sa.Integer(), nullable=False),
        sa.Column('magazine_id', sa.Integer(), nullable=False),
        sa.Column('start_date', sa.String(length=50), nullable=True),
        sa.Column('end_date', sa.String(length=50), nullable=True),
        sa.Column('is_ongoing', sa.Boolean(), nullable=False),
        sa.Column('start_chapter', sa.String(length=50), nullable=True),
        sa.Column('end_chapter', sa.String(length=50), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['bibframe_work_id'], ['bibframe_works.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['magazine_id'], ['manga_magazines.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('bibframe_work_id', 'magazine_id', name='uq_serialization'),
    )
    op.create_index('ix_serializations_work', 'manga_serializations', ['bibframe_work_id'])
    op.create_index('ix_serializations_magazine', 'manga_serializations', ['magazine_id'])

    # Create publisher_series table
    op.create_table(
        'publisher_series',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('publisher_id', sa.Integer(), nullable=False),
        sa.Column('series_title', sa.String(length=500), nullable=False),
        sa.Column('series_description', sa.Text(), nullable=True),
        sa.Column('publisher_series_number', sa.String(length=100), nullable=True),
        sa.Column('is_featured', sa.Boolean(), nullable=False),
        sa.Column('total_published_books', sa.Integer(), nullable=True),
        sa.Column('books_in_library', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['publisher_id'], ['publishers.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('publisher_id', 'series_title', name='uq_publisher_series'),
    )
    op.create_index('ix_publisher_series_publisher', 'publisher_series', ['publisher_id'])
    op.create_index('ix_publisher_series_title', 'publisher_series', ['series_title'])

    # Create manga_metadata table
    op.create_table(
        'manga_metadata',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('bibframe_work_id', sa.Integer(), nullable=False),
        sa.Column('original_japanese_title', sa.String(length=1000), nullable=True),
        sa.Column('romaji_title', sa.String(length=1000), nullable=True),
        sa.Column('translator_name', sa.String(length=500), nullable=True),
        sa.Column('translator_notes', sa.Text(), nullable=True),
        sa.Column('original_publication_country', sa.String(length=2), nullable=False),
        sa.Column('is_volume_collection', sa.Boolean(), nullable=False),
        sa.Column('volume_number', sa.Integer(), nullable=True),
        sa.Column('total_chapters_in_work', sa.Integer(), nullable=True),
        sa.Column('chapter_range', sa.String(length=100), nullable=True),
        sa.Column('reading_direction', sa.String(length=20), nullable=False),
        sa.Column('original_publication_date', sa.String(length=50), nullable=True),
        sa.Column('english_publication_date', sa.String(length=50), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['bibframe_work_id'], ['bibframe_works.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('bibframe_work_id', name='uq_manga_metadata_work'),
    )
    op.create_index('ix_manga_metadata_work', 'manga_metadata', ['bibframe_work_id'], unique=True)

    # Add columns to bibframe_instances
    op.add_column('bibframe_instances', sa.Column('publisher_id', sa.Integer(), nullable=True))
    op.add_column('bibframe_instances', sa.Column('out_of_print_status', sa.String(length=50), nullable=True))
    op.add_column('bibframe_instances', sa.Column('out_of_print_date', sa.String(length=50), nullable=True))
    op.create_foreign_key('fk_bibframe_instances_publisher_id', 'bibframe_instances', 'publishers', ['publisher_id'], ['id'], ondelete='SET NULL')
    op.create_index('ix_bibframe_instances_publisher_id', 'bibframe_instances', ['publisher_id'])

    # Add columns to tracker_books
    op.add_column('tracker_books', sa.Column('publisher_id', sa.Integer(), nullable=True))
    op.add_column('tracker_books', sa.Column('out_of_print_status', sa.String(length=50), nullable=True))
    op.add_column('tracker_books', sa.Column('out_of_print_date', sa.String(length=50), nullable=True))
    op.create_foreign_key('fk_tracker_books_publisher_id', 'tracker_books', 'publishers', ['publisher_id'], ['id'], ondelete='SET NULL')
    op.create_index('ix_tracker_books_publisher_id', 'tracker_books', ['publisher_id'])


def downgrade() -> None:
    # Drop foreign keys and indexes from existing tables
    op.drop_index('ix_tracker_books_publisher_id', table_name='tracker_books')
    op.drop_constraint('fk_tracker_books_publisher_id', 'tracker_books', type_='foreignkey')
    op.drop_column('tracker_books', 'out_of_print_date')
    op.drop_column('tracker_books', 'out_of_print_status')
    op.drop_column('tracker_books', 'publisher_id')

    op.drop_index('ix_bibframe_instances_publisher_id', table_name='bibframe_instances')
    op.drop_constraint('fk_bibframe_instances_publisher_id', 'bibframe_instances', type_='foreignkey')
    op.drop_column('bibframe_instances', 'out_of_print_date')
    op.drop_column('bibframe_instances', 'out_of_print_status')
    op.drop_column('bibframe_instances', 'publisher_id')

    # Drop new tables
    op.drop_table('manga_metadata')
    op.drop_table('publisher_series')
    op.drop_table('manga_serializations')
    op.drop_table('manga_magazines')
    op.drop_table('publishers')

    # Drop enum types
    op.execute('DROP TYPE IF EXISTS contentratingSystem;')
    op.execute('DROP TYPE IF EXISTS outofprintstatus;')
    op.execute('DROP TYPE IF EXISTS publisherregion;')
    op.execute('DROP TYPE IF EXISTS publishertype;')
