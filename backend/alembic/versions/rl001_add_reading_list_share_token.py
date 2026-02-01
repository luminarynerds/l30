"""Add share_token field to reading_lists table for public sharing.

Revision ID: rl001_add_reading_list_share_token
Revises: lh001_add_link_health_monitoring
Create Date: 2026-02-01 21:00:00.000000

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "rl001_add_reading_list_share_token"
down_revision = "lh001_add_link_health_monitoring"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add share_token column to reading_lists table
    op.add_column(
        "reading_lists",
        sa.Column("share_token", sa.String(32), nullable=True, unique=True),
    )
    # Create index for faster lookups
    op.create_index(
        "ix_reading_lists_share_token",
        "reading_lists",
        ["share_token"],
    )


def downgrade() -> None:
    # Drop the index
    op.drop_index("ix_reading_lists_share_token", table_name="reading_lists")
    # Remove the column
    op.drop_column("reading_lists", "share_token")
