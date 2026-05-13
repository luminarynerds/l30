-- Adds a real programstatus enum and converts programs.status to use it.
-- Adds branch_id to program_sessions so per-session counts are FK-safe.
-- Unblocks board-packet queries that need programs_held + program_attendance
-- without falling back to the events/EventRegistration path.
--
-- See: docs/specs/2026-05-13-db-brittleness-reduction-spec.md (Item 5)

BEGIN;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'programstatus') THEN
        CREATE TYPE programstatus AS ENUM (
            'planned',
            'scheduled',
            'active',
            'completed',
            'cancelled',
            'rescheduled'
        );
    END IF;
END$$;

ALTER TABLE programs
    ALTER COLUMN status TYPE programstatus
    USING status::programstatus;

ALTER TABLE program_sessions
    ADD COLUMN IF NOT EXISTS branch_id INTEGER REFERENCES branches(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS ix_program_sessions_branch_id
    ON program_sessions(branch_id);

COMMIT;

-- Phase 1.1 -- align programstatus with legacy Python ProgramStatus values
-- so existing seeds/services (which reference IN_PROGRESS, POSTPONED) keep
-- working. ADD VALUE is non-transactional in PG; run outside transaction.
ALTER TYPE programstatus ADD VALUE IF NOT EXISTS 'in_progress';
ALTER TYPE programstatus ADD VALUE IF NOT EXISTS 'postponed';
