"""merge production readiness and privacy compliance

Revision ID: 8ae3f9e092aa
Revises: g5h6i7j8k9l0, g5b6c7d8e9f0
Create Date: 2026-01-27

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '8ae3f9e092aa'
down_revision: Union[str, Sequence[str], None] = ('g5h6i7j8k9l0', 'g5b6c7d8e9f0')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
