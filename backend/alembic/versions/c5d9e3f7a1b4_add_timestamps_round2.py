"""add_timestamps_round2

Add created_at and updated_at columns to tables that were missing them
after agent fixes added these columns to models.

Revision ID: c5d9e3f7a1b4
Revises: b4c8d2e6f3a7
Create Date: 2026-02-18
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c5d9e3f7a1b4"
down_revision: Union[str, None] = "b4c8d2e6f3a7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

TABLES = [
    "genealogy_research_projects",
    "book_club_kits",
    "book_club_meetings",
    "discussion_guides",
    "kit_checkouts",
    "auto_generated_questions",
    "content_flags",
    "flag_analysis_results",
    "filter_bypass_requests",
    "computer_sessions",
]


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    for table_name in TABLES:
        if table_name not in inspector.get_table_names():
            continue

        existing_cols = {c["name"] for c in inspector.get_columns(table_name)}

        if "created_at" not in existing_cols:
            op.add_column(
                table_name,
                sa.Column(
                    "created_at",
                    sa.DateTime(timezone=True),
                    server_default=sa.func.now(),
                    nullable=False,
                ),
            )

        if "updated_at" not in existing_cols:
            op.add_column(
                table_name,
                sa.Column(
                    "updated_at",
                    sa.DateTime(timezone=True),
                    server_default=sa.func.now(),
                    nullable=False,
                ),
            )


def downgrade() -> None:
    for table_name in TABLES:
        op.drop_column(table_name, "updated_at")
        op.drop_column(table_name, "created_at")
