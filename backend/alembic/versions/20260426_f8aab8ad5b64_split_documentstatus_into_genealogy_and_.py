"""split documentstatus into genealogy and legal types

Revision ID: f8aab8ad5b64
Revises: 0b7cdc7330fb
Create Date: 2026-04-26 13:44:25.407405+00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f8aab8ad5b64'
down_revision: Union[str, None] = '0b7cdc7330fb'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        "CREATE TYPE legaldocumentstatus AS ENUM ("
        "'draft', 'in_review', 'approved', 'active', 'archived', 'superseded', 'obsolete'"
        ")"
    )
    op.execute("ALTER TABLE legal_documents DROP COLUMN IF EXISTS status")
    op.execute("ALTER TABLE legal_documents ADD COLUMN status legaldocumentstatus")


def downgrade() -> None:
    op.execute("ALTER TABLE legal_documents DROP COLUMN IF EXISTS status")
    op.execute("ALTER TABLE legal_documents ADD COLUMN status documentstatus")
    op.execute("DROP TYPE IF EXISTS legaldocumentstatus")
