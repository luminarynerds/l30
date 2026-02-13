"""fix missing columns in system tables

Revision ID: fix_missing_001
Revises: c8d9e0f1a2b3
Create Date: 2026-02-12 16:45:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = 'fix_missing_001'
down_revision = 'c8d9e0f1a2b3'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add missing columns to system_health_metrics
    op.execute("""
        ALTER TABLE system_health_metrics
        ADD COLUMN IF NOT EXISTS db_connection_pool_used INTEGER,
        ADD COLUMN IF NOT EXISTS db_connection_pool_available INTEGER,
        ADD COLUMN IF NOT EXISTS db_query_latency_ms DOUBLE PRECISION,
        ADD COLUMN IF NOT EXISTS cache_hit_rate_percent DOUBLE PRECISION,
        ADD COLUMN IF NOT EXISTS cache_latency_ms DOUBLE PRECISION,
        ADD COLUMN IF NOT EXISTS is_slow BOOLEAN DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS slow_reason VARCHAR(255);
    """)

    # Add index for is_slow
    op.execute("CREATE INDEX IF NOT EXISTS ix_system_health_metrics_is_slow ON system_health_metrics(is_slow);")

    # Add missing columns to system_status_logs if they don't exist
    op.execute("""
        ALTER TABLE system_status_logs
        ADD COLUMN IF NOT EXISTS patron_message TEXT,
        ADD COLUMN IF NOT EXISTS staff_notes TEXT;
    """)


def downgrade() -> None:
    # Remove the columns we added
    op.execute("""
        ALTER TABLE system_health_metrics
        DROP COLUMN IF EXISTS db_connection_pool_used,
        DROP COLUMN IF EXISTS db_connection_pool_available,
        DROP COLUMN IF EXISTS db_query_latency_ms,
        DROP COLUMN IF EXISTS cache_hit_rate_percent,
        DROP COLUMN IF EXISTS cache_latency_ms,
        DROP COLUMN IF EXISTS is_slow,
        DROP COLUMN IF EXISTS slow_reason;
    """)

    op.execute("DROP INDEX IF EXISTS ix_system_health_metrics_is_slow;")

    op.execute("""
        ALTER TABLE system_status_logs
        DROP COLUMN IF EXISTS patron_message,
        DROP COLUMN IF EXISTS staff_notes;
    """)
