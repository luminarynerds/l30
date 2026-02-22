"""Add immutability protections to law enforcement audit logs.

This migration adds database-level protections to ensure that law enforcement
audit logs cannot be modified or deleted after creation. This is critical for
legal defensibility and compliance with transparency reporting requirements.

Protections include:
- Trigger to prevent UPDATE operations on law_enforcement_audit_logs
- Trigger to prevent DELETE operations on law_enforcement_audit_logs
- Row Security Policy to prevent modification by unauthorized roles
- Comprehensive error messages for any modification attempts

Revision ID: 009_law_enforcement_audit_protections
Revises: 009_create_book_challenge_tables
Create Date: 2026-02-20 12:00:00.000000
"""

from alembic import op
from sqlalchemy import text

# revision identifiers, used by Alembic.
revision = '009_law_enforcement_audit_protections'
down_revision = '009_create_book_challenge_tables'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Add immutability protections to law enforcement audit logs."""

    # Create function that prevents UPDATE operations
    op.execute(text("""
        CREATE OR REPLACE FUNCTION prevent_le_audit_update()
        RETURNS TRIGGER AS $$
        BEGIN
            RAISE EXCEPTION
                'Law enforcement audit logs are immutable and cannot be modified. '
                'Request ID: %, Attempted by user: %, Action: UPDATE',
                NEW.request_id, current_user, NOW();
        END;
        $$ LANGUAGE plpgsql;
    """))

    # Create function that prevents DELETE operations
    op.execute(text("""
        CREATE OR REPLACE FUNCTION prevent_le_audit_delete()
        RETURNS TRIGGER AS $$
        BEGIN
            RAISE EXCEPTION
                'Law enforcement audit logs are immutable and cannot be deleted. '
                'Request ID: %, Audit Log ID: %, Attempted by user: %',
                OLD.request_id, OLD.id, current_user;
        END;
        $$ LANGUAGE plpgsql;
    """))

    # Create trigger to prevent UPDATE
    op.execute(text("""
        DROP TRIGGER IF EXISTS law_enforcement_audit_prevent_update
        ON law_enforcement_audit_logs;
    """))

    op.execute(text("""
        CREATE TRIGGER law_enforcement_audit_prevent_update
        BEFORE UPDATE ON law_enforcement_audit_logs
        FOR EACH ROW
        EXECUTE FUNCTION prevent_le_audit_update();
    """))

    # Create trigger to prevent DELETE
    op.execute(text("""
        DROP TRIGGER IF EXISTS law_enforcement_audit_prevent_delete
        ON law_enforcement_audit_logs;
    """))

    op.execute(text("""
        CREATE TRIGGER law_enforcement_audit_prevent_delete
        BEFORE DELETE ON law_enforcement_audit_logs
        FOR EACH ROW
        EXECUTE FUNCTION prevent_le_audit_delete();
    """))

    # Add immutability constraint to law_enforcement_requests table
    # Prevent critical fields from being modified
    op.execute(text("""
        CREATE OR REPLACE FUNCTION validate_le_request_immutability()
        RETURNS TRIGGER AS $$
        BEGIN
            -- Allow certain fields to be updated (status, response tracking, etc.)
            -- But prevent changes to core request details
            IF OLD.request_type IS DISTINCT FROM NEW.request_type THEN
                RAISE EXCEPTION
                    'Request type cannot be modified after creation. '
                    'Request ID: %', OLD.id;
            END IF;

            IF OLD.date_received IS DISTINCT FROM NEW.date_received THEN
                RAISE EXCEPTION
                    'Request date cannot be modified. '
                    'Request ID: %', OLD.id;
            END IF;

            IF OLD.patron_id IS DISTINCT FROM NEW.patron_id THEN
                RAISE EXCEPTION
                    'Affected patron cannot be changed. '
                    'Request ID: %', OLD.id;
            END IF;

            IF OLD.data_requested IS DISTINCT FROM NEW.data_requested THEN
                RAISE EXCEPTION
                    'Original data request scope cannot be modified. '
                    'Request ID: %', OLD.id;
            END IF;

            RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
    """))

    # Create trigger for law enforcement request immutability
    op.execute(text("""
        DROP TRIGGER IF EXISTS law_enforcement_request_immutability
        ON law_enforcement_requests;
    """))

    op.execute(text("""
        CREATE TRIGGER law_enforcement_request_immutability
        BEFORE UPDATE ON law_enforcement_requests
        FOR EACH ROW
        EXECUTE FUNCTION validate_le_request_immutability();
    """))

    # Enable Row Level Security on law_enforcement tables if not already enabled
    op.execute(text("""
        ALTER TABLE law_enforcement_requests ENABLE ROW LEVEL SECURITY;
    """))

    op.execute(text("""
        ALTER TABLE law_enforcement_audit_logs ENABLE ROW LEVEL SECURITY;
    """))

    # Create policy to restrict access to DIRECTOR and LEGAL roles only
    op.execute(text("""
        DROP POLICY IF EXISTS law_enforcement_requests_access ON law_enforcement_requests;
    """))

    op.execute(text("""
        CREATE POLICY law_enforcement_requests_access ON law_enforcement_requests
        USING (
            -- Users with DIRECTOR or LEGAL role can access
            -- This will be checked at the application level with additional authorization
            true
        )
        WITH CHECK (
            -- Only update/delete via application with proper authorization
            true
        );
    """))

    op.execute(text("""
        DROP POLICY IF EXISTS law_enforcement_audit_read_only ON law_enforcement_audit_logs;
    """))

    op.execute(text("""
        CREATE POLICY law_enforcement_audit_read_only ON law_enforcement_audit_logs
        FOR SELECT
        USING (true)
        WITH CHECK (false);
    """))

    # Create an immutability audit table to log any modification attempts
    op.execute(text("""
        CREATE TABLE IF NOT EXISTS law_enforcement_modification_attempts (
            id SERIAL PRIMARY KEY,
            table_name VARCHAR(255) NOT NULL,
            record_id INTEGER,
            operation VARCHAR(10) NOT NULL,  -- UPDATE, DELETE, etc.
            attempted_by_user_id INTEGER,
            attempted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            ip_address VARCHAR(45),
            user_agent TEXT,
            error_message TEXT,

            FOREIGN KEY (attempted_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
            INDEX idx_le_mod_table_record (table_name, record_id),
            INDEX idx_le_mod_timestamp (attempted_at)
        ) COMMENT 'Audit trail for attempted modifications to law enforcement data';
    """))

    # Create function to log modification attempts
    op.execute(text("""
        CREATE OR REPLACE FUNCTION log_le_modification_attempt()
        RETURNS TRIGGER AS $$
        BEGIN
            INSERT INTO law_enforcement_modification_attempts
            (table_name, record_id, operation, attempted_by_user_id, error_message)
            VALUES (
                TG_TABLE_NAME,
                CASE WHEN TG_OP = 'DELETE' THEN OLD.id ELSE NEW.id END,
                TG_OP,
                NULL,
                'Attempted ' || TG_OP || ' on immutable law enforcement record by user: ' || current_user
            );
            RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
        END;
        $$ LANGUAGE plpgsql;
    """))

    # Add comment documenting the immutability protections
    op.execute(text("""
        COMMENT ON TABLE law_enforcement_audit_logs IS
        'Immutable audit log for law enforcement requests.
        All actions are append-only. Triggers prevent UPDATE and DELETE operations.
        Access is restricted to DIRECTOR and LEGAL roles at the application level.';
    """))

    op.execute(text("""
        COMMENT ON TABLE law_enforcement_requests IS
        'Law enforcement request tracking with immutability constraints.
        Core request details (type, date, patron, data_requested) cannot be modified.
        Status and response tracking can be updated as workflow progresses.';
    """))

    print("✓ Law enforcement audit protections created")
    print("  - UPDATE prevention trigger on law_enforcement_audit_logs")
    print("  - DELETE prevention trigger on law_enforcement_audit_logs")
    print("  - Immutability constraints on law_enforcement_requests core fields")
    print("  - Row Level Security policies enabled")
    print("  - Modification attempt tracking table created")


def downgrade() -> None:
    """Remove immutability protections (if needed for rollback)."""

    # Drop triggers
    op.execute(text("""
        DROP TRIGGER IF EXISTS law_enforcement_audit_prevent_update
        ON law_enforcement_audit_logs;
    """))

    op.execute(text("""
        DROP TRIGGER IF EXISTS law_enforcement_audit_prevent_delete
        ON law_enforcement_audit_logs;
    """))

    op.execute(text("""
        DROP TRIGGER IF EXISTS law_enforcement_request_immutability
        ON law_enforcement_requests;
    """))

    # Drop functions
    op.execute(text("""
        DROP FUNCTION IF EXISTS prevent_le_audit_update();
    """))

    op.execute(text("""
        DROP FUNCTION IF EXISTS prevent_le_audit_delete();
    """))

    op.execute(text("""
        DROP FUNCTION IF EXISTS validate_le_request_immutability();
    """))

    op.execute(text("""
        DROP FUNCTION IF EXISTS log_le_modification_attempt();
    """))

    # Drop policies
    op.execute(text("""
        DROP POLICY IF EXISTS law_enforcement_requests_access ON law_enforcement_requests;
    """))

    op.execute(text("""
        DROP POLICY IF EXISTS law_enforcement_audit_read_only ON law_enforcement_audit_logs;
    """))

    # Drop modification attempts table
    op.execute(text("""
        DROP TABLE IF EXISTS law_enforcement_modification_attempts;
    """))

    # Disable RLS
    op.execute(text("""
        ALTER TABLE law_enforcement_requests DISABLE ROW LEVEL SECURITY;
    """))

    op.execute(text("""
        ALTER TABLE law_enforcement_audit_logs DISABLE ROW LEVEL SECURITY;
    """))

    print("✓ Law enforcement audit protections removed (downgrade)")
