"""
add_manga_cataloging_efficiency_features

Revision ID: manga_cataloging_efficiency
Revises: add_series_management_features
Create Date: 2026-02-04

Adds manga cataloging efficiency features:
- manga_cataloging_templates: Templates with pre-set fields and defaults
- manga_volume_records: Track volume-specific metadata

This enables:
- Quick-add for new volumes in existing series
- Copy-and-increment for volume records
- Auto-populate series info from previous volumes
- Auto-fetch cover images from ISBN
- Batch create records for multi-volume purchase
- Reduce repetitive data entry for manga series cataloging
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = 'manga_cataloging_efficiency'
down_revision: Union[str, None] = 'add_series_management_features'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create manga_cataloging_templates table
    op.create_table(
        'manga_cataloging_templates',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(255), nullable=False, index=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('is_shared', sa.Boolean(), nullable=False, server_default='true'),

        # Series defaults
        sa.Column('series_title', sa.String(500), nullable=False),
        sa.Column('author', sa.String(255), nullable=True),
        sa.Column('original_language', sa.String(50), nullable=False, server_default='Japanese'),
        sa.Column('publisher', sa.String(255), nullable=True),

        # Format defaults
        sa.Column('item_type', sa.String(50), nullable=False, server_default='book'),
        sa.Column('genre', sa.String(255), nullable=False, server_default='manga,graphic novels'),
        sa.Column('subjects', sa.String(500), nullable=False, server_default='manga,graphic novels,Japanese comics'),
        sa.Column('catalog_series_type', sa.String(50), nullable=False, server_default='graphic_novel_series'),
        sa.Column('format', sa.String(100), nullable=False, server_default='volume'),
        sa.Column('isbn_pattern', sa.String(100), nullable=True),
        sa.Column('covers_color', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('page_count_average', sa.Integer(), nullable=True),

        # Default fields (JSON)
        sa.Column('default_fields', postgresql.JSONB(), nullable=False,
                 server_default='{"location": "Manga Section", "dewey_decimal": "741.5952", "lc_classification": "PN1997.2"}'),

        # Feature flags
        sa.Column('auto_increment_volume', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('auto_fetch_cover', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('auto_populate_series_info', sa.Boolean(), nullable=False, server_default='true'),

        # Timestamps
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),
        sa.Column('created_by_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=True),

        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(
        'ix_manga_cataloging_templates_name',
        'manga_cataloging_templates',
        ['name'],
    )

    # Create manga_volume_records table
    op.create_table(
        'manga_volume_records',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('catalog_item_id', sa.Integer(), sa.ForeignKey('catalog_items.id'), nullable=False, index=True),
        sa.Column('series_title', sa.String(500), nullable=False, index=True),
        sa.Column('template_id', sa.Integer(), sa.ForeignKey('manga_cataloging_templates.id'), nullable=True),

        # Volume information
        sa.Column('volume_number', sa.Integer(), nullable=False),
        sa.Column('volume_title', sa.String(500), nullable=True),
        sa.Column('isbn', sa.String(20), nullable=True, index=True),
        sa.Column('cover_image_url', sa.String(500), nullable=True),
        sa.Column('cover_fetch_source', sa.String(100), nullable=True),

        # Publication info
        sa.Column('publication_date', sa.DateTime(timezone=True), nullable=True),
        sa.Column('publisher', sa.String(255), nullable=True),
        sa.Column('original_language', sa.String(50), nullable=True),

        # Physical characteristics
        sa.Column('page_count', sa.Integer(), nullable=True),
        sa.Column('is_color', sa.Boolean(), nullable=True),

        # Relationship to previous volume
        sa.Column('previous_volume_id', sa.Integer(), sa.ForeignKey('manga_volume_records.id'), nullable=True),

        # Timestamps
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(timezone=True), onupdate=sa.func.now()),

        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(
        'ix_manga_volume_records_catalog_item_id',
        'manga_volume_records',
        ['catalog_item_id'],
    )
    op.create_index(
        'ix_manga_volume_records_series_title',
        'manga_volume_records',
        ['series_title'],
    )
    op.create_index(
        'ix_manga_volume_records_isbn',
        'manga_volume_records',
        ['isbn'],
    )


def downgrade() -> None:
    # Drop manga_volume_records table
    op.drop_index(
        'ix_manga_volume_records_isbn',
        table_name='manga_volume_records',
    )
    op.drop_index(
        'ix_manga_volume_records_series_title',
        table_name='manga_volume_records',
    )
    op.drop_index(
        'ix_manga_volume_records_catalog_item_id',
        table_name='manga_volume_records',
    )
    op.drop_table('manga_volume_records')

    # Drop manga_cataloging_templates table
    op.drop_index(
        'ix_manga_cataloging_templates_name',
        table_name='manga_cataloging_templates',
    )
    op.drop_table('manga_cataloging_templates')
