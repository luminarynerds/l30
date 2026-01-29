"""
Add BIBFRAME and Linked Data tables

Creates tables for:
- BIBFRAME Works (intellectual content)
- BIBFRAME Instances (editions/manifestations)
- BIBFRAME Items (physical copies)
- Contributors (authors, editors, etc.)
- Subjects (LCSH, FAST, etc.)
- Authority Links (VIAF, LCNAF, Wikidata, etc.)

Revision ID: bf_linked_data_001
Revises: a58748924639
Create Date: 2026-01-29
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'bf_linked_data_001'
down_revision: Union[str, None] = 'a58748924639'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enum types
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE worktype AS ENUM (
                'text', 'cartographic_dataset', 'cartographic_image',
                'cartographic_moving_image', 'cartographic_tactile_image',
                'cartographic_tactile_three_dimensional_form', 'cartographic_three_dimensional_form',
                'computer_dataset', 'computer_program', 'notated_movement', 'notated_music',
                'performed_music', 'sounds', 'spoken_word', 'still_image', 'tactile_image',
                'tactile_notated_music', 'tactile_notated_movement', 'tactile_text',
                'tactile_three_dimensional_form', 'three_dimensional_form',
                'three_dimensional_moving_image', 'two_dimensional_moving_image', 'other'
            );
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE instancetype AS ENUM (
                'print', 'electronic', 'audio', 'audiovisual', 'tactile',
                'microform', 'manuscript', 'archive'
            );
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE carriertype AS ENUM (
                'volume', 'audio_disc', 'computer_disc', 'online_resource',
                'videodisc', 'audiocassette', 'videocassette', 'microfilm_reel',
                'microfiche', 'card', 'sheet', 'object', 'other'
            );
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE mediatype AS ENUM (
                'unmediated', 'computer', 'audio', 'video', 'microform',
                'microscopic', 'projected', 'stereographic'
            );
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE contributorrole AS ENUM (
                'author', 'editor', 'illustrator', 'translator', 'composer',
                'lyricist', 'performer', 'narrator', 'director', 'producer',
                'photographer', 'compiler', 'contributor', 'creator', 'other'
            );
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            CREATE TYPE authoritysource AS ENUM (
                'viaf', 'lcnaf', 'lccn', 'lcsh', 'fast', 'wikidata',
                'isni', 'orcid', 'gnd', 'isbn', 'issn', 'doi', 'oclc'
            );
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
    """)

    # Create Contributors table
    op.create_table(
        'bibframe_contributors',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('uri', sa.String(500), unique=True, nullable=True, index=True),
        sa.Column('contributor_type', sa.String(20), nullable=False, server_default='person'),
        sa.Column('name', sa.String(500), nullable=False, index=True),
        sa.Column('name_inverted', sa.String(500), nullable=True),
        sa.Column('name_sort', sa.String(500), nullable=True),
        sa.Column('given_name', sa.String(255), nullable=True),
        sa.Column('family_name', sa.String(255), nullable=True),
        sa.Column('birth_date', sa.String(20), nullable=True),
        sa.Column('death_date', sa.String(20), nullable=True),
        sa.Column('organization_type', sa.String(100), nullable=True),
        sa.Column('place', sa.String(255), nullable=True),
        sa.Column('alternate_names', sa.Text(), nullable=True),
        sa.Column('biography', sa.Text(), nullable=True),
        sa.Column('viaf_id', sa.String(50), nullable=True, index=True),
        sa.Column('lcnaf_id', sa.String(50), nullable=True, index=True),
        sa.Column('isni', sa.String(20), nullable=True),
        sa.Column('orcid', sa.String(20), nullable=True),
        sa.Column('wikidata_id', sa.String(20), nullable=True),
        sa.Column('linked_data', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )

    # Create Subjects table
    op.create_table(
        'bibframe_subjects',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('uri', sa.String(500), unique=True, nullable=True, index=True),
        sa.Column('subject_type', sa.String(50), nullable=False, server_default='topic'),
        sa.Column('label', sa.String(500), nullable=False, index=True),
        sa.Column('label_normalized', sa.String(500), nullable=True),
        sa.Column('broader_term', sa.String(500), nullable=True),
        sa.Column('narrower_terms', sa.Text(), nullable=True),
        sa.Column('related_terms', sa.Text(), nullable=True),
        sa.Column('source', postgresql.ENUM('viaf', 'lcnaf', 'lccn', 'lcsh', 'fast', 'wikidata',
                                            'isni', 'orcid', 'gnd', 'isbn', 'issn', 'doi', 'oclc',
                                            name='authoritysource', create_type=False), nullable=True),
        sa.Column('source_id', sa.String(100), nullable=True),
        sa.Column('lcsh_id', sa.String(50), nullable=True, index=True),
        sa.Column('fast_id', sa.String(20), nullable=True),
        sa.Column('wikidata_id', sa.String(20), nullable=True),
        sa.Column('scope_note', sa.Text(), nullable=True),
        sa.Column('linked_data', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )

    # Create Works table
    op.create_table(
        'bibframe_works',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('uri', sa.String(500), unique=True, nullable=True, index=True),
        sa.Column('title', sa.String(1000), nullable=False, index=True),
        sa.Column('title_sort', sa.String(1000), nullable=True),
        sa.Column('subtitle', sa.String(500), nullable=True),
        sa.Column('title_variant', sa.Text(), nullable=True),
        sa.Column('work_type', postgresql.ENUM('text', 'cartographic_dataset', 'cartographic_image',
                                               'cartographic_moving_image', 'cartographic_tactile_image',
                                               'cartographic_tactile_three_dimensional_form', 'cartographic_three_dimensional_form',
                                               'computer_dataset', 'computer_program', 'notated_movement', 'notated_music',
                                               'performed_music', 'sounds', 'spoken_word', 'still_image', 'tactile_image',
                                               'tactile_notated_music', 'tactile_notated_movement', 'tactile_text',
                                               'tactile_three_dimensional_form', 'three_dimensional_form',
                                               'three_dimensional_moving_image', 'two_dimensional_moving_image', 'other',
                                               name='worktype', create_type=False),
                  nullable=False, server_default='text'),
        sa.Column('language', sa.String(10), nullable=True, server_default='eng'),
        sa.Column('original_language', sa.String(10), nullable=True),
        sa.Column('summary', sa.Text(), nullable=True),
        sa.Column('table_of_contents', sa.Text(), nullable=True),
        sa.Column('genre_form', sa.Text(), nullable=True),
        sa.Column('intended_audience', sa.String(100), nullable=True),
        sa.Column('dewey_classification', sa.String(50), nullable=True),
        sa.Column('lc_classification', sa.String(50), nullable=True),
        sa.Column('series_title', sa.String(500), nullable=True),
        sa.Column('series_number', sa.String(50), nullable=True),
        sa.Column('origin_date', sa.String(50), nullable=True),
        sa.Column('origin_place', sa.String(255), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('source', sa.String(100), nullable=True),
        sa.Column('source_record_id', sa.String(100), nullable=True),
        sa.Column('linked_data', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('catalog_item_id', sa.Integer(), sa.ForeignKey('catalog_items.id', ondelete='SET NULL'), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )

    # Create Instances table
    op.create_table(
        'bibframe_instances',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('work_id', sa.Integer(), sa.ForeignKey('bibframe_works.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('uri', sa.String(500), unique=True, nullable=True, index=True),
        sa.Column('isbn_10', sa.String(13), nullable=True, index=True),
        sa.Column('isbn_13', sa.String(17), nullable=True, index=True),
        sa.Column('issn', sa.String(10), nullable=True),
        sa.Column('lccn', sa.String(20), nullable=True),
        sa.Column('oclc_number', sa.String(20), nullable=True),
        sa.Column('title', sa.String(1000), nullable=False),
        sa.Column('subtitle', sa.String(500), nullable=True),
        sa.Column('title_statement', sa.String(1000), nullable=True),
        sa.Column('instance_type', postgresql.ENUM('print', 'electronic', 'audio', 'audiovisual', 'tactile',
                                                   'microform', 'manuscript', 'archive',
                                                   name='instancetype', create_type=False),
                  nullable=False, server_default='print'),
        sa.Column('carrier_type', postgresql.ENUM('volume', 'audio_disc', 'computer_disc', 'online_resource',
                                                  'videodisc', 'audiocassette', 'videocassette', 'microfilm_reel',
                                                  'microfiche', 'card', 'sheet', 'object', 'other',
                                                  name='carriertype', create_type=False),
                  nullable=False, server_default='volume'),
        sa.Column('media_type', postgresql.ENUM('unmediated', 'computer', 'audio', 'video', 'microform',
                                                'microscopic', 'projected', 'stereographic',
                                                name='mediatype', create_type=False),
                  nullable=False, server_default='unmediated'),
        sa.Column('publisher', sa.String(500), nullable=True),
        sa.Column('publisher_place', sa.String(255), nullable=True),
        sa.Column('publication_date', sa.String(50), nullable=True),
        sa.Column('publication_year', sa.Integer(), nullable=True, index=True),
        sa.Column('copyright_date', sa.String(20), nullable=True),
        sa.Column('edition', sa.String(255), nullable=True),
        sa.Column('edition_number', sa.Integer(), nullable=True),
        sa.Column('extent', sa.String(255), nullable=True),
        sa.Column('dimensions', sa.String(100), nullable=True),
        sa.Column('page_count', sa.Integer(), nullable=True),
        sa.Column('format_details', sa.Text(), nullable=True),
        sa.Column('illustration_note', sa.String(500), nullable=True),
        sa.Column('digital_format', sa.String(100), nullable=True),
        sa.Column('file_size', sa.String(50), nullable=True),
        sa.Column('access_url', sa.String(1000), nullable=True),
        sa.Column('cover_url', sa.String(1000), nullable=True),
        sa.Column('thumbnail_url', sa.String(1000), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('linked_data', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('source', sa.String(100), nullable=True),
        sa.Column('source_record_id', sa.String(100), nullable=True),
        sa.Column('marc_record', sa.Text(), nullable=True),
        sa.Column('catalog_item_id', sa.Integer(), sa.ForeignKey('catalog_items.id', ondelete='SET NULL'), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )

    # Create Items table
    op.create_table(
        'bibframe_items',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('instance_id', sa.Integer(), sa.ForeignKey('bibframe_instances.id', ondelete='CASCADE'), nullable=False, index=True),
        sa.Column('uri', sa.String(500), unique=True, nullable=True, index=True),
        sa.Column('barcode', sa.String(50), unique=True, nullable=True, index=True),
        sa.Column('accession_number', sa.String(50), nullable=True),
        sa.Column('copy_number', sa.Integer(), nullable=True, server_default='1'),
        sa.Column('call_number', sa.String(100), nullable=True),
        sa.Column('shelving_location', sa.String(100), nullable=True),
        sa.Column('sublocation', sa.String(100), nullable=True),
        sa.Column('library_branch', sa.String(100), nullable=True, server_default='Main'),
        sa.Column('collection', sa.String(100), nullable=True),
        sa.Column('circulation_status', sa.String(50), nullable=True, server_default='available'),
        sa.Column('is_holdable', sa.Boolean(), server_default='true'),
        sa.Column('is_loanable', sa.Boolean(), server_default='true'),
        sa.Column('condition', sa.String(50), nullable=True, server_default='good'),
        sa.Column('condition_notes', sa.Text(), nullable=True),
        sa.Column('acquisition_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('acquisition_source', sa.String(255), nullable=True),
        sa.Column('acquisition_price', sa.Float(), nullable=True),
        sa.Column('fund_code', sa.String(50), nullable=True),
        sa.Column('electronic_locator', sa.String(1000), nullable=True),
        sa.Column('access_restrictions', sa.String(255), nullable=True),
        sa.Column('public_note', sa.Text(), nullable=True),
        sa.Column('staff_note', sa.Text(), nullable=True),
        sa.Column('linked_data', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('item_copy_id', sa.Integer(), sa.ForeignKey('item_copies.id', ondelete='SET NULL'), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )

    # Create Authority Links table
    op.create_table(
        'bibframe_authority_links',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('source', postgresql.ENUM('viaf', 'lcnaf', 'lccn', 'lcsh', 'fast', 'wikidata',
                                            'isni', 'orcid', 'gnd', 'isbn', 'issn', 'doi', 'oclc',
                                            name='authoritysource', create_type=False),
                  nullable=False, index=True),
        sa.Column('authority_id', sa.String(100), nullable=False, index=True),
        sa.Column('authority_uri', sa.String(500), nullable=True),
        sa.Column('authority_label', sa.String(500), nullable=True),
        sa.Column('link_type', sa.String(50), nullable=True, server_default='sameAs'),
        sa.Column('confidence', sa.Float(), nullable=True),
        sa.Column('verified', sa.Boolean(), server_default='false'),
        sa.Column('verified_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('verified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('work_id', sa.Integer(), sa.ForeignKey('bibframe_works.id', ondelete='CASCADE'), nullable=True, index=True),
        sa.Column('instance_id', sa.Integer(), sa.ForeignKey('bibframe_instances.id', ondelete='CASCADE'), nullable=True, index=True),
        sa.Column('item_id', sa.Integer(), sa.ForeignKey('bibframe_items.id', ondelete='CASCADE'), nullable=True, index=True),
        sa.Column('contributor_id', sa.Integer(), sa.ForeignKey('bibframe_contributors.id', ondelete='CASCADE'), nullable=True, index=True),
        sa.Column('subject_id', sa.Integer(), sa.ForeignKey('bibframe_subjects.id', ondelete='CASCADE'), nullable=True, index=True),
        sa.Column('cached_data', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('cache_updated_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=True),
    )

    # Create Work-Contributor association table
    op.create_table(
        'bibframe_work_contributors',
        sa.Column('work_id', sa.Integer(), sa.ForeignKey('bibframe_works.id', ondelete='CASCADE'), primary_key=True),
        sa.Column('contributor_id', sa.Integer(), sa.ForeignKey('bibframe_contributors.id', ondelete='CASCADE'), primary_key=True),
        sa.Column('role', postgresql.ENUM('author', 'editor', 'illustrator', 'translator', 'composer',
                                          'lyricist', 'performer', 'narrator', 'director', 'producer',
                                          'photographer', 'compiler', 'contributor', 'creator', 'other',
                                          name='contributorrole', create_type=False),
                  server_default='author'),
        sa.Column('is_primary', sa.Boolean(), server_default='false'),
    )

    # Create Work-Subject association table
    op.create_table(
        'bibframe_work_subjects',
        sa.Column('work_id', sa.Integer(), sa.ForeignKey('bibframe_works.id', ondelete='CASCADE'), primary_key=True),
        sa.Column('subject_id', sa.Integer(), sa.ForeignKey('bibframe_subjects.id', ondelete='CASCADE'), primary_key=True),
    )

    # Create Instance-Contributor association table
    op.create_table(
        'bibframe_instance_contributors',
        sa.Column('instance_id', sa.Integer(), sa.ForeignKey('bibframe_instances.id', ondelete='CASCADE'), primary_key=True),
        sa.Column('contributor_id', sa.Integer(), sa.ForeignKey('bibframe_contributors.id', ondelete='CASCADE'), primary_key=True),
        sa.Column('role', postgresql.ENUM('author', 'editor', 'illustrator', 'translator', 'composer',
                                          'lyricist', 'performer', 'narrator', 'director', 'producer',
                                          'photographer', 'compiler', 'contributor', 'creator', 'other',
                                          name='contributorrole', create_type=False),
                  server_default='contributor'),
    )

    # Create indexes for better query performance
    op.create_index('ix_bibframe_works_title_sort', 'bibframe_works', ['title_sort'])
    op.create_index('ix_bibframe_works_dewey', 'bibframe_works', ['dewey_classification'])
    op.create_index('ix_bibframe_works_lc', 'bibframe_works', ['lc_classification'])
    op.create_index('ix_bibframe_works_language', 'bibframe_works', ['language'])

    op.create_index('ix_bibframe_instances_isbn', 'bibframe_instances', ['isbn_10', 'isbn_13'])
    op.create_index('ix_bibframe_instances_publisher_year', 'bibframe_instances', ['publisher', 'publication_year'])

    op.create_index('ix_bibframe_items_location', 'bibframe_items', ['library_branch', 'shelving_location'])
    op.create_index('ix_bibframe_items_call_number', 'bibframe_items', ['call_number'])

    op.create_index('ix_bibframe_contributors_name_type', 'bibframe_contributors', ['name', 'contributor_type'])
    op.create_index('ix_bibframe_contributors_viaf', 'bibframe_contributors', ['viaf_id'])

    op.create_index('ix_authority_links_source_id', 'bibframe_authority_links', ['source', 'authority_id'])


def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_authority_links_source_id', table_name='bibframe_authority_links')
    op.drop_index('ix_bibframe_contributors_viaf', table_name='bibframe_contributors')
    op.drop_index('ix_bibframe_contributors_name_type', table_name='bibframe_contributors')
    op.drop_index('ix_bibframe_items_call_number', table_name='bibframe_items')
    op.drop_index('ix_bibframe_items_location', table_name='bibframe_items')
    op.drop_index('ix_bibframe_instances_publisher_year', table_name='bibframe_instances')
    op.drop_index('ix_bibframe_instances_isbn', table_name='bibframe_instances')
    op.drop_index('ix_bibframe_works_language', table_name='bibframe_works')
    op.drop_index('ix_bibframe_works_lc', table_name='bibframe_works')
    op.drop_index('ix_bibframe_works_dewey', table_name='bibframe_works')
    op.drop_index('ix_bibframe_works_title_sort', table_name='bibframe_works')

    # Drop association tables
    op.drop_table('bibframe_instance_contributors')
    op.drop_table('bibframe_work_subjects')
    op.drop_table('bibframe_work_contributors')

    # Drop main tables
    op.drop_table('bibframe_authority_links')
    op.drop_table('bibframe_items')
    op.drop_table('bibframe_instances')
    op.drop_table('bibframe_works')
    op.drop_table('bibframe_subjects')
    op.drop_table('bibframe_contributors')

    # Drop enum types
    op.execute("DROP TYPE IF EXISTS authoritysource")
    op.execute("DROP TYPE IF EXISTS contributorrole")
    op.execute("DROP TYPE IF EXISTS mediatype")
    op.execute("DROP TYPE IF EXISTS carriertype")
    op.execute("DROP TYPE IF EXISTS instancetype")
    op.execute("DROP TYPE IF EXISTS worktype")
