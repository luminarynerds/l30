"""Initial schema state - documents current database structure.

This migration represents the current state of the database after manual fixes.
All tables have been created and schema is stable.
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '001_initial_schema'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # This migration documents the current database state.
    # The schema already exists in the database.
    # This is a no-op that allows future migrations to build on a known state.
    pass


def downgrade() -> None:
    # Downgrade is not supported - this is the initial state
    pass
