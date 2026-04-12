"""rename patron_notes.deleted_by_id to deleted_by_user_id, add deletion_reason

Aligns PatronNote with SoftDeleteMixin column names.

Revision ID: h8j0l2n4p6r8
Revises: g7i9k1m3n5p7
Create Date: 2026-04-12 14:00:00.000000+00:00

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "h8j0l2n4p6r8"
down_revision = "g7i9k1m3n5p7"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column(
        "patron_notes",
        "deleted_by_id",
        new_column_name="deleted_by_user_id",
    )
    op.add_column(
        "patron_notes",
        sa.Column("deletion_reason", sa.String(500), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("patron_notes", "deletion_reason")
    op.alter_column(
        "patron_notes",
        "deleted_by_user_id",
        new_column_name="deleted_by_id",
    )
