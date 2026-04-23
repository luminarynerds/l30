"""add runtime columns and fix enum case

Persist 6 runtime ALTER TABLE changes and 2 data fixes that were applied
manually to the live database:

1. board_meetings.notice_posted_at  (TIMESTAMPTZ, nullable)
2. signage_display.created_at       (TIMESTAMPTZ, DEFAULT NOW())
3. signage_display.updated_at       (TIMESTAMPTZ, DEFAULT NOW())
4. cohorts.created_at               (TIMESTAMPTZ, DEFAULT NOW())
5. cohorts.updated_at               (TIMESTAMPTZ, DEFAULT NOW())
6. purchase_orders.status            lowercased (seed data had uppercase enum values)
7. funds.status                      lowercased (same issue)

Revision ID: 9175e2ca719d
Revises: c4e8f2a1b7d3
Create Date: 2026-03-31 00:00:00.000000

"""
from typing import Union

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
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "9175e2ca719d"
down_revision: Union[str, None] = "c4e8f2a1b7d3"
branch_labels = None
depends_on = None


def _column_exists(table: str, column: str) -> bool:
    """Check whether a column already exists (idempotent guard)."""
    conn = op.get_bind()
    result = conn.execute(
        sa.text(
            "SELECT 1 FROM information_schema.columns "
            "WHERE table_name = :table AND column_name = :column"
        ),
        {"table": table, "column": column},
    )
    return result.scalar() is not None


def upgrade() -> None:
    # 1. board_meetings.notice_posted_at
    if not _column_exists("board_meetings", "notice_posted_at"):
        _safe_op(op.add_column, 
            "board_meetings",
            sa.Column("notice_posted_at", sa.DateTime(timezone=True), nullable=True),
        )

    # 2-3. signage_display.created_at / updated_at
    if not _column_exists("signage_display", "created_at"):
        _safe_op(op.add_column, 
            "signage_display",
            sa.Column(
                "created_at",
                sa.DateTime(timezone=True),
                server_default=sa.func.now(),
                nullable=False,
            ),
        )
    if not _column_exists("signage_display", "updated_at"):
        _safe_op(op.add_column, 
            "signage_display",
            sa.Column(
                "updated_at",
                sa.DateTime(timezone=True),
                server_default=sa.func.now(),
                nullable=False,
            ),
        )

    # 4-5. cohorts.created_at / updated_at
    if not _column_exists("cohorts", "created_at"):
        _safe_op(op.add_column, 
            "cohorts",
            sa.Column(
                "created_at",
                sa.DateTime(timezone=True),
                server_default=sa.func.now(),
                nullable=False,
            ),
        )
    if not _column_exists("cohorts", "updated_at"):
        _safe_op(op.add_column, 
            "cohorts",
            sa.Column(
                "updated_at",
                sa.DateTime(timezone=True),
                server_default=sa.func.now(),
                nullable=False,
            ),
        )

    # 6-7. Normalise enum values to lowercase (idempotent — LOWER on
    #       already-lowercase values is a no-op).
    _safe_op(op.execute, "UPDATE purchase_orders SET status = LOWER(status) WHERE status <> LOWER(status)")
    _safe_op(op.execute, "UPDATE funds SET status = LOWER(status) WHERE status <> LOWER(status)")


def downgrade() -> None:
    # Drop the added columns (reverse order)
    _safe_op(op.drop_column, "cohorts", "updated_at")
    _safe_op(op.drop_column, "cohorts", "created_at")
    _safe_op(op.drop_column, "signage_display", "updated_at")
    _safe_op(op.drop_column, "signage_display", "created_at")
    _safe_op(op.drop_column, "board_meetings", "notice_posted_at")
    # Note: the LOWER(status) data fix is not reversed — uppercase values
    # should not be reintroduced.
