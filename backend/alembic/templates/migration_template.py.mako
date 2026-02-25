"""${message}

Revision ID: ${up_revision}
Revises: ${down_revision | comma,n}
Create Date: ${create_date}

Migration Phase: [ ] EXPAND  [ ] MIGRATE DATA  [ ] CONTRACT
                 (Check one. See docs/MIGRATION_RUNBOOK.md for the phased migration pattern.)

Backwards Compatible: [ ] YES  [ ] NO
                      (If NO, this migration MUST NOT be applied while old application code is running.
                       Prefer YES — deploy code that handles both schemas first, then migrate.)

Estimated Duration: _____ (measure on staging with production-like data)
Rollback Tested:   [ ] YES  [ ] NO
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
${imports if imports else ""}

# revision identifiers, used by Alembic
revision: str = ${repr(up_revision)}
down_revision: Union[str, None] = ${repr(down_revision)}
branch_labels: Union[str, Sequence[str], None] = ${repr(branch_labels)}
depends_on: Union[str, Sequence[str], None] = ${repr(depends_on)}


def upgrade() -> None:
    """Apply schema changes.

    Checklist — review each item before merging:

    [ ] BACKWARDS COMPATIBILITY
        Will the currently deployed application work with this new schema?
        If adding a column, is it nullable or does it have a server_default?
        If renaming, did you use the expand-migrate-contract pattern?

    [ ] DATA BACKFILL
        If adding a NOT NULL column, did you backfill existing rows first?
        For large tables (>100k rows), is the backfill batched?

    [ ] INDEX CREATION
        For indexes on large tables, use CREATE INDEX CONCURRENTLY:
            op.execute("CREATE INDEX CONCURRENTLY IF NOT EXISTS ...")
        Note: CONCURRENTLY cannot run inside a transaction block.

    [ ] LOCK SAFETY
        Does this migration acquire ACCESS EXCLUSIVE locks on busy tables?
        Our env.py sets lock_timeout = '5s' — will this migration complete
        within that window? If not, consider splitting into smaller steps.

    [ ] ENUM CHANGES
        Adding enum values in PostgreSQL requires special handling.
        Use: op.execute("ALTER TYPE my_enum ADD VALUE IF NOT EXISTS 'new_value'")
    """
    ${upgrades if upgrades else "pass"}


def downgrade() -> None:
    """Reverse the schema changes applied by upgrade().

    IMPORTANT: This function MUST fully reverse the upgrade. A downgrade that
    is just 'pass' is only acceptable for the initial schema migration.

    Test the downgrade on staging before merging:
        alembic upgrade +1 && alembic downgrade -1 && alembic upgrade +1
    """
    ${downgrades if downgrades else "pass"}


def verify() -> None:
    """Post-migration verification. Run after upgrade() to confirm success.

    Usage:
        python -c "
        from alembic.versions.${up_revision} import verify
        verify()
        "

    Add assertions here to verify the migration was applied correctly.
    Examples:
        - Check that a new column exists
        - Verify row counts after a data migration
        - Confirm index existence
        - Validate constraint is active
    """
    bind = op.get_bind()

    # Example verification (uncomment and adapt):
    # result = bind.execute(sa.text(
    #     "SELECT column_name FROM information_schema.columns "
    #     "WHERE table_name = 'my_table' AND column_name = 'new_column'"
    # ))
    # assert result.fetchone() is not None, "Column 'new_column' was not created"

    pass
