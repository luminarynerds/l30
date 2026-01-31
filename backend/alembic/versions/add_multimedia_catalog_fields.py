"""Add multimedia catalog fields for DVDs, CDs, equipment, etc.

Revision ID: add_multimedia_catalog_fields
Revises: gutenberg001
Create Date: 2026-01-31

This migration adds multimedia-specific fields to the catalog_items table
to support various item types beyond books:
- DVDs/Blu-ray: director, actors, runtime, content rating, studio
- CDs/Vinyl: artist, track count, music genre
- Games: platform, player count, game genre
- Equipment/Kits: brand, model number, dimensions, material, kit contents

Also adds new ItemType enum values: bluray, vinyl, kit
And new enums: MediaFormat, ContentRating
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = 'add_multimedia_catalog_fields'
down_revision: Union[str, None] = 'gutenberg001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create new enums for media format and content rating
    mediaformat_enum = sa.Enum(
        'dvd', 'bluray', 'cd', 'vinyl_lp', 'vinyl_45', 'cassette', 'vhs', 'laserdisc', 'other',
        name='mediaformat'
    )
    mediaformat_enum.create(op.get_bind(), checkfirst=True)

    contentrating_enum = sa.Enum(
        'G', 'PG', 'PG-13', 'R', 'NC-17',  # MPAA
        'E', 'E10+', 'T', 'M', 'AO',  # ESRB
        'Explicit', 'Clean',  # Music
        'Unrated', 'Not Rated',  # General
        name='contentrating'
    )
    contentrating_enum.create(op.get_bind(), checkfirst=True)

    # Add new values to itemtype enum
    op.execute("ALTER TYPE itemtype ADD VALUE IF NOT EXISTS 'bluray'")
    op.execute("ALTER TYPE itemtype ADD VALUE IF NOT EXISTS 'vinyl'")
    op.execute("ALTER TYPE itemtype ADD VALUE IF NOT EXISTS 'kit'")

    # DVD/Blu-ray/Video fields
    op.add_column('catalog_items', sa.Column('director', sa.String(255), nullable=True))
    op.add_column('catalog_items', sa.Column('actors', sa.String(1000), nullable=True))
    op.add_column('catalog_items', sa.Column('runtime_minutes', sa.Integer(), nullable=True))
    op.add_column('catalog_items', sa.Column('media_format', mediaformat_enum, nullable=True))
    op.add_column('catalog_items', sa.Column('content_rating', contentrating_enum, nullable=True))
    op.add_column('catalog_items', sa.Column('disc_count', sa.Integer(), nullable=True))
    op.add_column('catalog_items', sa.Column('studio', sa.String(255), nullable=True))

    # CD/Vinyl/Audio fields
    op.add_column('catalog_items', sa.Column('artist', sa.String(255), nullable=True))
    op.add_column('catalog_items', sa.Column('track_count', sa.Integer(), nullable=True))
    op.add_column('catalog_items', sa.Column('music_genre', sa.String(100), nullable=True))

    # Game fields
    op.add_column('catalog_items', sa.Column('platform', sa.String(100), nullable=True))
    op.add_column('catalog_items', sa.Column('player_count', sa.String(50), nullable=True))
    op.add_column('catalog_items', sa.Column('game_genre', sa.String(100), nullable=True))

    # Equipment/Kits fields
    op.add_column('catalog_items', sa.Column('brand', sa.String(100), nullable=True))
    op.add_column('catalog_items', sa.Column('model_number', sa.String(100), nullable=True))
    op.add_column('catalog_items', sa.Column('dimensions', sa.String(100), nullable=True))
    op.add_column('catalog_items', sa.Column('material', sa.String(100), nullable=True))
    op.add_column('catalog_items', sa.Column('kit_contents', sa.Text(), nullable=True))

    # Create index on artist for music search
    op.create_index('ix_catalog_items_artist', 'catalog_items', ['artist'])


def downgrade() -> None:
    # Drop index
    op.drop_index('ix_catalog_items_artist', table_name='catalog_items')

    # Drop columns in reverse order
    op.drop_column('catalog_items', 'kit_contents')
    op.drop_column('catalog_items', 'material')
    op.drop_column('catalog_items', 'dimensions')
    op.drop_column('catalog_items', 'model_number')
    op.drop_column('catalog_items', 'brand')
    op.drop_column('catalog_items', 'game_genre')
    op.drop_column('catalog_items', 'player_count')
    op.drop_column('catalog_items', 'platform')
    op.drop_column('catalog_items', 'music_genre')
    op.drop_column('catalog_items', 'track_count')
    op.drop_column('catalog_items', 'artist')
    op.drop_column('catalog_items', 'studio')
    op.drop_column('catalog_items', 'disc_count')
    op.drop_column('catalog_items', 'content_rating')
    op.drop_column('catalog_items', 'media_format')
    op.drop_column('catalog_items', 'runtime_minutes')
    op.drop_column('catalog_items', 'actors')
    op.drop_column('catalog_items', 'director')

    # Drop enums
    op.execute('DROP TYPE IF EXISTS contentrating')
    op.execute('DROP TYPE IF EXISTS mediaformat')

    # Note: Cannot easily remove enum values from itemtype in PostgreSQL
    # The bluray, vinyl, and kit values will remain but be unused
