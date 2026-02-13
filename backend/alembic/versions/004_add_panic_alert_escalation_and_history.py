"""Add escalation and history tracking to panic alerts

Revision ID: 004_add_panic_alert_escalation_and_history
Revises: 003_add_panic_alert_timestamps
Create Date: 2026-02-13 17:00:00.000000
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers
revision = '004_add_panic_alert_escalation_and_history'
down_revision = '003_add_panic_alert_timestamps'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Add escalation tracking and history table for panic alerts."""

    # Add escalation columns to panic_alerts
    op.execute("""
        ALTER TABLE panic_alerts ADD COLUMN IF NOT EXISTS
        escalation_level INTEGER DEFAULT 0 NOT NULL
    """)

    op.execute("""
        ALTER TABLE panic_alerts ADD COLUMN IF NOT EXISTS
        escalated_at TIMESTAMP WITH TIME ZONE
    """)

    # Create index on escalation_level
    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_panic_alerts_escalation_level
        ON panic_alerts(escalation_level)
    """)

    # Create panic_alert_history table
    op.execute("""
        CREATE TABLE IF NOT EXISTS panic_alert_history (
            id SERIAL PRIMARY KEY,
            panic_alert_id INTEGER NOT NULL,
            action VARCHAR(50) NOT NULL,
            performed_by_user_id INTEGER,
            old_status VARCHAR(50),
            new_status VARCHAR(50),
            notes TEXT,
            metadata JSONB,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
            FOREIGN KEY(panic_alert_id) REFERENCES panic_alerts(id) ON DELETE CASCADE,
            FOREIGN KEY(performed_by_user_id) REFERENCES users(id) ON DELETE SET NULL
        )
    """)

    # Create indexes on panic_alert_history
    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_panic_alert_history_panic_alert_id
        ON panic_alert_history(panic_alert_id)
    """)

    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_panic_alert_history_action
        ON panic_alert_history(action)
    """)

    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_panic_alert_history_performed_by_user_id
        ON panic_alert_history(performed_by_user_id)
    """)

    # Create trigger for updated_at auto-update on panic_alert_history
    op.execute("""
        CREATE OR REPLACE FUNCTION update_panic_alert_history_updated_at()
        RETURNS TRIGGER AS $$
        BEGIN
            NEW.updated_at = now();
            RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
    """)

    op.execute("""
        CREATE TRIGGER panic_alert_history_updated_at_trigger
        BEFORE UPDATE ON panic_alert_history
        FOR EACH ROW
        EXECUTE FUNCTION update_panic_alert_history_updated_at();
    """)


def downgrade() -> None:
    """Remove escalation and history tracking."""

    # Drop trigger and function
    op.execute("DROP TRIGGER IF EXISTS panic_alert_history_updated_at_trigger ON panic_alert_history;")
    op.execute("DROP FUNCTION IF EXISTS update_panic_alert_history_updated_at();")

    # Drop panic_alert_history table
    op.execute("DROP TABLE IF EXISTS panic_alert_history CASCADE;")

    # Drop escalation columns from panic_alerts
    op.execute("DROP INDEX IF EXISTS ix_panic_alerts_escalation_level;")
    op.execute("ALTER TABLE panic_alerts DROP COLUMN IF EXISTS escalated_at;")
    op.execute("ALTER TABLE panic_alerts DROP COLUMN IF EXISTS escalation_level;")
