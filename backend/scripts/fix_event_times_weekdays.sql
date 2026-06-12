-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
--
-- PROD DATA CORRECTION: event start/end times, weekdays, and one copy leak
-- =======================================================================
-- Fixes three seed defects visible on the patron /events page. The frontend
-- renders every event in the library's wall-clock zone (America/New_York), so
-- all target times below are chosen as sensible EASTERN local hours and stored
-- as UTC (June 2026 = EDT = UTC-4, so UTC = local + 4h).
--
--   Bug A  now()-derived times. A seeder wrote start_time from the wall clock
--          at seed time (e.g. 15:44 UTC -> "11:44 AM", and worse, 07:44 UTC ->
--          a 3:44 AM "storytime"). Rounding alone keeps the absurd pre-dawn
--          hours, so each row (ids 25-35) is set to a sensible local time for
--          its event type, on its existing date, with its duration preserved.
--
--   Bug B  weekday-named events on the wrong weekday. "Tech Help Tuesday" fell
--          on Sat/Sun and "STEM Saturday" on Tue/Fri. Each is moved to its
--          intended weekday. The two Tech Help Tuesdays become two DISTINCT
--          weekly Tuesdays (not the same day); the upcoming STEM Saturday and
--          the past-tense STEM recap become two DISTINCT Saturdays, the recap
--          kept in the past to match its copy.
--
--   Bug C  recap copy leak. id 13 "Adult Book Club" carried a past-tense recap
--          ("Great turnout and lively conversation") on an upcoming instance.
--          Replaced with forward-looking copy.
--
-- IDEMPOTENT: every UPDATE sets explicit absolute values guarded by id (Bug C
-- additionally guarded on the old text), so a re-run is a no-op.
--
-- SAFE TO REVIEW FIRST: wrapped in a transaction ending in a verification
-- SELECT, then COMMIT. Swap COMMIT for ROLLBACK to dry-run. Do NOT run blindly.

BEGIN;

-- ---------------------------------------------------------------------------
-- Bug A: sensible Eastern local times (stored UTC = local + 4h), date kept,
-- duration preserved. Ordered by id.
-- ---------------------------------------------------------------------------
-- 25 Storytime: Spring Critters      Wed 10:00 AM (60m)
UPDATE events SET start_time = '2026-06-10 14:00+00', end_time = '2026-06-10 15:00+00', updated_at = NOW() WHERE id = 25;
-- 26 Tech Help Drop-In               Thu  2:00 PM (120m)
UPDATE events SET start_time = '2026-06-11 18:00+00', end_time = '2026-06-11 20:00+00', updated_at = NOW() WHERE id = 26;
-- 27 Teen Book Club: The Maid        Fri  4:00 PM (90m)
UPDATE events SET start_time = '2026-06-12 20:00+00', end_time = '2026-06-12 21:30+00', updated_at = NOW() WHERE id = 27;
-- 28 Seed Library Open House         Sat 10:00 AM (240m)
UPDATE events SET start_time = '2026-06-13 14:00+00', end_time = '2026-06-13 18:00+00', updated_at = NOW() WHERE id = 28;
-- 29 Genealogy Workshop              Mon  1:00 PM (120m)
UPDATE events SET start_time = '2026-06-08 17:00+00', end_time = '2026-06-08 19:00+00', updated_at = NOW() WHERE id = 29;
-- 30 Bookmobile: Schroeder Heights   Tue 11:00 AM (90m)
UPDATE events SET start_time = '2026-06-09 15:00+00', end_time = '2026-06-09 16:30+00', updated_at = NOW() WHERE id = 30;
-- 31 Sensory-Friendly Storytime      Thu  9:30 AM (45m)
UPDATE events SET start_time = '2026-06-11 13:30+00', end_time = '2026-06-11 14:15+00', updated_at = NOW() WHERE id = 31;
-- 32 Conversation Cafe               Fri  6:00 PM (90m)
UPDATE events SET start_time = '2026-06-12 22:00+00', end_time = '2026-06-12 23:30+00', updated_at = NOW() WHERE id = 32;
-- 33 Cookbook Club: Soups & Stews    Mon  6:00 PM (120m)
UPDATE events SET start_time = '2026-06-08 22:00+00', end_time = '2026-06-09 00:00+00', updated_at = NOW() WHERE id = 33;
-- 34 Author Visit (Virtual)          Fri  7:00 PM (60m)
UPDATE events SET start_time = '2026-06-12 23:00+00', end_time = '2026-06-13 00:00+00', updated_at = NOW() WHERE id = 34;
-- 35 Maker Lab: 3D Printing Basics   Mon  4:00 PM (120m)
UPDATE events SET start_time = '2026-06-08 20:00+00', end_time = '2026-06-08 22:00+00', updated_at = NOW() WHERE id = 35;

-- ---------------------------------------------------------------------------
-- Bug B: weekday-named events to their intended weekday, on distinct dates,
-- 10:00 AM Eastern (14:00 UTC) start, durations preserved.
-- ---------------------------------------------------------------------------
-- 4  Tech Help Tuesday (upcoming, weekly #1) Sat -> Tue Jun 16, 10:00 AM (120m)
UPDATE events SET start_time = '2026-06-16 14:00+00', end_time = '2026-06-16 16:00+00', updated_at = NOW() WHERE id = 4;
-- 14 Tech Help Tuesday (upcoming, weekly #2) Sun -> Tue Jun 23, 10:00 AM (120m)
UPDATE events SET start_time = '2026-06-23 14:00+00', end_time = '2026-06-23 16:00+00', updated_at = NOW() WHERE id = 14;
-- 9  STEM Saturday: Bridge Building (upcoming) Tue -> Sat Jun 13, 10:00 AM (90m)
UPDATE events SET start_time = '2026-06-13 14:00+00', end_time = '2026-06-13 15:30+00', updated_at = NOW() WHERE id = 9;
-- 17 STEM Saturday: Egg Drop (past recap) Fri -> Sat Jun 6, 10:00 AM (90m)
UPDATE events SET start_time = '2026-06-06 14:00+00', end_time = '2026-06-06 15:30+00', updated_at = NOW() WHERE id = 17;

-- ---------------------------------------------------------------------------
-- Bug C: replace the past-tense recap on the upcoming Adult Book Club.
-- ---------------------------------------------------------------------------
UPDATE events
SET description = 'We''re discussing Kristin Hannah''s novel about women serving in Vietnam. Copies are at the circulation desk. New members always welcome.',
    updated_at = NOW()
WHERE id = 13
  AND description ILIKE '%great turnout%';

-- ---------------------------------------------------------------------------
-- Verification: weekday-named rows on the correct weekday, no two on the same
-- day; Bug-A rows at sensible Eastern hours (US/Eastern column); id 13 recap
-- gone.
-- ---------------------------------------------------------------------------
SELECT id, title,
       to_char(start_time, 'YYYY-MM-DD Dy HH24:MI') AS start_utc,
       to_char(start_time AT TIME ZONE 'America/New_York', 'Dy HH12:MIam') AS start_eastern,
       EXTRACT(EPOCH FROM (end_time - start_time)) / 60 AS dur_min,
       left(description, 50) AS description
FROM events
WHERE id IN (4, 9, 13, 14, 17) OR id BETWEEN 25 AND 35
ORDER BY start_time;

COMMIT;
