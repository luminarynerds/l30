-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 0: Reset all tables for clean demo data
-- Truncates everything except scheduler/job tables

BEGIN;

-- Disable triggers temporarily for speed
SET session_replication_role = 'replica';

-- Truncate all domain tables (CASCADE handles FK dependencies)
-- Keep: job_execution_logs, apscheduler_jobs, failed_notification_records, alembic_version
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (
        SELECT tablename FROM pg_tables 
        WHERE schemaname = 'public' 
        AND tablename NOT IN ('alembic_version', 'apscheduler_jobs', 'job_execution_logs', 'failed_notification_records', 'failed_job_records', 'job_alert_thresholds', '_bootstrap_marker')
        ORDER BY tablename
    ) LOOP
        EXECUTE 'TRUNCATE TABLE ' || quote_ident(r.tablename) || ' CASCADE';
    END LOOP;
END $$;

-- Re-enable triggers
SET session_replication_role = 'origin';

COMMIT;
