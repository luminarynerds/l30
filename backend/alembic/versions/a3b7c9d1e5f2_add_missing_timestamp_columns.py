"""add_missing_timestamp_columns

Add created_at and updated_at columns to tables that were missing them.

Revision ID: a3b7c9d1e5f2
Revises: 6f7abcfc186e
Create Date: 2026-02-18
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "a3b7c9d1e5f2"
down_revision: Union[str, None] = "6f7abcfc186e"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

TABLES = [
    "book_clubs",
    "indie_ebooks",
    "genealogy_training_courses",
    "legal_collections",
    "makerspace_jobs",
    "external_resources",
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
