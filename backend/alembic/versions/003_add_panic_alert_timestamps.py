"""Add TimestampMixin columns to panic_alerts table

Revision ID: 003_add_panic_alert_timestamps
Revises: 002_add_catalog_item_columns
Create Date: 2026-02-13 15:00:00.000000
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers
revision = '003_add_panic_alert_timestamps'
down_revision = '002_add_catalog_columns'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Create panic_alerts table with timestamp columns if it doesn't exist."""

    # First, create the table if it doesn't exist (for fresh databases)
    op.execute("""
        CREATE TABLE IF NOT EXISTS panic_alerts (
            id INTEGER PRIMARY KEY,
            triggered_by_user_id INTEGER NOT NULL,
            branch_id INTEGER,
            activation_source VARCHAR NOT NULL,
            status VARCHAR NOT NULL,
            situation_notes TEXT,
            acknowledged_by_user_id INTEGER,
            acknowledged_at TIMESTAMP WITH TIME ZONE,
            resolution_notes TEXT,
            resolved_at TIMESTAMP WITH TIME ZONE,
            alert_metadata JSONB,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
            FOREIGN KEY(triggered_by_user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY(branch_id) REFERENCES branches(id) ON DELETE SET NULL,
            FOREIGN KEY(acknowledged_by_user_id) REFERENCES users(id) ON DELETE SET NULL
        )
    """)

    # Add created_at column if it doesn't exist (for existing databases)
    op.execute("""
        ALTER TABLE panic_alerts ADD COLUMN IF NOT EXISTS
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
    """)

    # Add updated_at column if it doesn't exist (for existing databases)
    op.execute("""
        ALTER TABLE panic_alerts ADD COLUMN IF NOT EXISTS
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
    """)

    # Check if trigger already exists before creating it
    op.execute("""
        DROP TRIGGER IF EXISTS panic_alerts_updated_at_trigger ON panic_alerts
    """)

    # Create trigger for updated_at auto-update (PostgreSQL)
    op.execute("""
        CREATE OR REPLACE FUNCTION update_panic_alerts_updated_at()
        RETURNS TRIGGER AS $$
        BEGIN
            NEW.updated_at = now();
            RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
    """)

    op.execute("""
        CREATE TRIGGER panic_alerts_updated_at_trigger
        BEFORE UPDATE ON panic_alerts
        FOR EACH ROW
        EXECUTE FUNCTION update_panic_alerts_updated_at();
    """)


def downgrade() -> None:
    """Remove created_at and updated_at columns from panic_alerts table."""

    # Drop trigger and function
    op.execute("DROP TRIGGER IF EXISTS panic_alerts_updated_at_trigger ON panic_alerts;")
    op.execute("DROP FUNCTION IF EXISTS update_panic_alerts_updated_at();")

    # Drop columns
    op.drop_column('panic_alerts', 'updated_at')
    op.drop_column('panic_alerts', 'created_at')
