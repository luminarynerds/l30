"""add library identity fields to library_systems

Add social links, department emails, branding fields to library_systems table
to support multi-library deployment without code changes.

Revision ID: d4f6a8b2c3e5
Revises: c3e5f7a9b1d2
Create Date: 2026-04-08 00:00:00.000000

"""
from typing import Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "d4f6a8b2c3e5"
down_revision: Union[str, None] = "c3e5f7a9b1d2"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Department emails
    op.add_column("library_systems", sa.Column("contact_email", sa.String(255), nullable=True))
    op.add_column("library_systems", sa.Column("privacy_email", sa.String(255), nullable=True))
    op.add_column("library_systems", sa.Column("giving_email", sa.String(255), nullable=True))
    op.add_column("library_systems", sa.Column("events_email", sa.String(255), nullable=True))
    op.add_column("library_systems", sa.Column("makerspace_email", sa.String(255), nullable=True))

    # Social media links
    op.add_column("library_systems", sa.Column("social_bluesky", sa.String(255), nullable=True))
    op.add_column("library_systems", sa.Column("social_mastodon", sa.String(255), nullable=True))
    op.add_column("library_systems", sa.Column("social_facebook", sa.String(255), nullable=True))
    op.add_column("library_systems", sa.Column("social_instagram", sa.String(255), nullable=True))

    # Branding
    op.add_column("library_systems", sa.Column("copyright_holder", sa.String(255), nullable=True))
    op.add_column("library_systems", sa.Column("short_name", sa.String(50), nullable=True))


def downgrade() -> None:
    op.drop_column("library_systems", "short_name")
    op.drop_column("library_systems", "copyright_holder")
    op.drop_column("library_systems", "social_instagram")
    op.drop_column("library_systems", "social_facebook")
    op.drop_column("library_systems", "social_mastodon")
    op.drop_column("library_systems", "social_bluesky")
    op.drop_column("library_systems", "makerspace_email")
    op.drop_column("library_systems", "events_email")
    op.drop_column("library_systems", "giving_email")
    op.drop_column("library_systems", "privacy_email")
    op.drop_column("library_systems", "contact_email")
