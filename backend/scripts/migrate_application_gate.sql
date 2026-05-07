-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Indie Author Application Gate Migration
-- Adds application workflow fields to indie_authors table

-- Add AuthorApplicationStatus enum type
DO $$ BEGIN
    CREATE TYPE authorapplicationstatus AS ENUM (
        'submitted', 'call_scheduled', 'call_completed',
        'approved', 'deferred', 'rejected', 'resubmitted'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Add application gate columns to indie_authors
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS application_status authorapplicationstatus;
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS author_statement TEXT;
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS application_manuscript_path VARCHAR(500);
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS application_manuscript_hash VARCHAR(64);
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS application_manuscript_format VARCHAR(10);
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS application_manuscript_title VARCHAR(500);
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS application_manuscript_page_count INTEGER;
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS application_manuscript_word_count INTEGER;
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS review_call_status VARCHAR(20);
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS review_call_scheduled_at TIMESTAMPTZ;
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS review_call_meeting_url VARCHAR(500);
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS review_call_notes TEXT;
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS review_call_completed_at TIMESTAMPTZ;
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS readiness_checklist JSONB;
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS deferral_notes TEXT;
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS rejection_type VARCHAR(30);
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS application_decided_at TIMESTAMPTZ;
ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS application_decided_by_id INTEGER REFERENCES users(id);

-- Index for queue queries
CREATE INDEX IF NOT EXISTS idx_indie_authors_application_status ON indie_authors(application_status);

-- Set existing verified authors to approved (they passed the old system)
UPDATE indie_authors
SET application_status = 'approved'
WHERE verification_status = 'verified'
  AND application_status IS NULL;
