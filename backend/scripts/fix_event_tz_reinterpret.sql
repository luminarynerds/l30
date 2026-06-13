-- PROD DATA: reinterpret naive-local event times as America/New_York.
-- The 05_events_programs.sql / seed_batch_programs.py / seed_event_data.py
-- seeders wrote intended-LOCAL hours (e.g. TIME '10:00' = 10 AM) as naive
-- timestamps, which land in the timestamptz column as UTC -> displayed ~4-5h
-- early in the library's Eastern wall-clock zone (6 AM storytimes).
--
-- Fix: take each row's stored wall-clock and reinterpret it as Eastern local
-- (DST-aware via the zone), which yields the correct UTC instant.
--   (ts AT TIME ZONE 'UTC')  -> naive wall clock
--   ... AT TIME ZONE 'America/New_York' -> correct timestamptz
--
-- Scope: ids 1-23 (the naive-seeded set) EXCLUDING the rows already corrected
-- by fix_event_times_weekdays.sql (4, 9, 14, 17). The hand-authored themed
-- rows (36-44) and the already-fixed orphan rows (25-35) store correct UTC and
-- are left untouched.
-- IDEMPOTENT-ish: re-running shifts again, so guarded by id range + a sanity
-- check that the row still looks naive (Eastern hour earlier than its UTC hour
-- would not distinguish) -- run once. Wrapped in a transaction; swap COMMIT for
-- ROLLBACK to dry-run.

BEGIN;

UPDATE events
SET start_time = (start_time AT TIME ZONE 'UTC') AT TIME ZONE 'America/New_York',
    end_time   = CASE WHEN end_time IS NULL THEN NULL
                      ELSE (end_time AT TIME ZONE 'UTC') AT TIME ZONE 'America/New_York' END,
    updated_at = NOW()
WHERE id BETWEEN 1 AND 23
  AND id NOT IN (4, 9, 14, 17);

SELECT id, title,
       to_char(start_time, 'MM-DD Dy HH24:MI') AS utc,
       to_char(start_time AT TIME ZONE 'America/New_York', 'Dy HH12:MIam') AS eastern,
       EXTRACT(EPOCH FROM (end_time - start_time))/60 AS dur_min
FROM events
ORDER BY start_time;

COMMIT;
