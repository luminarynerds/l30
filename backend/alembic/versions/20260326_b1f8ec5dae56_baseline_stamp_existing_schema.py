"""baseline - stamp existing schema

Revision ID: b1f8ec5dae56
Revises:
Create Date: 2026-03-26

This is the baseline migration. The database already has all tables
created by init_schema_async_raw_sql.py. This revision exists solely
to give Alembic a starting point for tracking future changes.

Do NOT run upgrade() on an existing database — use `alembic stamp head` instead.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "b1f8ec5dae56"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Baseline: existing schema already matches models.
    # This migration is intentionally empty.
    pass


def downgrade() -> None:
    # Cannot downgrade from baseline — would need to drop all tables.
    raise RuntimeError(
        "Cannot downgrade past the baseline migration. "
        "The database was created outside of Alembic."
    )
