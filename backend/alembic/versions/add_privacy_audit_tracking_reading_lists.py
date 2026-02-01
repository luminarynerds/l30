"""Add privacy audit tracking to reading lists

Revision ID: add_privacy_audit_tracking_reading_lists
Revises: (latest revision)
Create Date: 2026-02-01 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "add_privacy_audit_tracking_reading_lists"
down_revision = None  # Set this to the latest revision before this one
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Add is_public column to reading_lists table."""
    # Add is_public column to reading_lists table
    op.add_column(
        "reading_lists",
        sa.Column(
            "is_public",
            sa.Boolean(),
            nullable=False,
            server_default=False,
            index=True,
        ),
    )
    # Drop the server default after adding the column
    op.alter_column(
        "reading_lists",
        "is_public",
        existing_type=sa.Boolean(),
        server_default=None,
    )


def downgrade() -> None:
    """Remove is_public column from reading_lists table."""
    op.drop_column("reading_lists", "is_public")
