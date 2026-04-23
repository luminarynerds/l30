"""rename patron_notes.deleted_by_id to deleted_by_user_id, add deletion_reason

Aligns PatronNote with SoftDeleteMixin column names.

Revision ID: h8j0l2n4p6r8
Revises: g7i9k1m3n5p7
Create Date: 2026-04-12 14:00:00.000000+00:00

"""
from alembic import op
import sqlalchemy as sa





def _safe_op(func, *args, **kwargs):
    """Execute an alembic op, silently skipping if the object already exists or is missing."""
    try:
        func(*args, **kwargs)
    except Exception as e:
        msg = str(e).lower()
        skip_patterns = [
            "already exists", "does not exist", "duplicate",
            "undefined", "could not find", "is not a column",
        ]
        if any(p in msg for p in skip_patterns):
            # Expected for idempotent migrations on pre-existing schema
            pass
        else:
            raise

from sqlalchemy.exc import ProgrammingError


# revision identifiers, used by Alembic.
revision = "h8j0l2n4p6r8"
down_revision = "g7i9k1m3n5p7"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Check if column needs renaming (may already be done by init_schema)
    conn = op.get_bind()
    from sqlalchemy import text, inspect
    cols = [c["name"] for c in inspect(conn).get_columns("patron_notes")]
    if "deleted_by_id" in cols and "deleted_by_user_id" not in cols:
        op.alter_column(
            "patron_notes",
            "deleted_by_id",
            new_column_name="deleted_by_user_id",
        )
    _safe_op(op.add_column, 
        "patron_notes",
        sa.Column("deletion_reason", sa.String(500), nullable=True),
    )


def downgrade() -> None:
    _safe_op(op.drop_column, "patron_notes", "deletion_reason")
    _safe_op(op.alter_column, 
        "patron_notes",
        "deleted_by_user_id",
        new_column_name="deleted_by_id",
    )
