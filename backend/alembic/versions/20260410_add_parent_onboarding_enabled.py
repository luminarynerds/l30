"""add parent_onboarding_enabled to organization_features

Revision ID: f6h8j0k2l4m6
Revises: e5g7h9i1j3k5
Create Date: 2026-04-10 12:00:00.000000+00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "f6h8j0k2l4m6"
down_revision: Union[str, None] = "e5g7h9i1j3k5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "organization_features",
        sa.Column("parent_onboarding_enabled", sa.Boolean(), nullable=False, server_default=sa.text("true")),
    )


def downgrade() -> None:
    op.drop_column("organization_features", "parent_onboarding_enabled")
