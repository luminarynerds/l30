-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- roll_demo_dates.sql - run by roll_demo_dates.sh in one transaction.
--
-- Two kinds of roll:
--   * Rows whose title names a month, season, holiday or year roll forward by
--     whole YEARS, so "Summer Reading Kickoff" stays in summer and
--     "March Pick" stays in March. A 4-digit year in the title is rewritten
--     to match the new date.
--   * Everything else rolls by whole WEEKS (weekday and time are kept).
--     Upcoming rows land 0-5 extra weeks out (id mod 6) so the calendar
--     spreads over about six weeks instead of piling into the next seven
--     days. Rows already marked completed/cancelled move to the recent past
--     (0-6 weeks ago) instead, so history stays history.

CREATE FUNCTION pg_temp.seasonal(t text) RETURNS boolean IMMUTABLE LANGUAGE sql AS $$
    SELECT coalesce(t, '') ~* '\m(january|february|march|april|may|june|july|august|september|october|november|december|summer|winter|spring|fall|autumn|holiday|halloween|thanksgiving|christmas|new year|valentine|heritage month|banned books week|20[0-9][0-9])\M'
$$;

-- weeks to add so an upcoming row lands in the future, spread over 6 weeks
CREATE FUNCTION pg_temp.fwd(d timestamptz, id int) RETURNS int IMMUTABLE LANGUAGE sql AS $$
    SELECT CASE WHEN d < now() THEN ceil(extract(epoch FROM now() - d) / 604800)::int + (id % 6) ELSE 0 END
$$;

-- weeks to add so a finished row sits 0-6 weeks in the past (0 = leave it)
CREATE FUNCTION pg_temp.back(d timestamptz, id int) RETURNS int IMMUTABLE LANGUAGE sql AS $$
    SELECT greatest(floor(extract(epoch FROM now() - d) / 604800)::int - (id % 6), 0)
$$;

-- whole years to add so d lands in the future
CREATE FUNCTION pg_temp.yrs(d timestamptz) RETURNS int IMMUTABLE LANGUAGE sql AS $$
    SELECT CASE WHEN d < now() THEN extract(year FROM age(now(), d))::int + 1 ELSE 0 END
$$;

CREATE FUNCTION pg_temp.retitle(t text, yrs int) RETURNS text IMMUTABLE LANGUAGE sql AS $$
    SELECT CASE WHEN yrs > 0 AND t ~ '\m20[0-9][0-9]\M'
                THEN regexp_replace(t, '\m20[0-9][0-9]\M',
                                    (substring(t FROM '\m(20[0-9][0-9])\M')::int + yrs)::text, 'g')
                ELSE t END
$$;

-- ---------------------------------------------------------------- events
UPDATE events SET
    title = pg_temp.retitle(title, pg_temp.yrs(start_time)),
    start_time = start_time + make_interval(years => pg_temp.yrs(start_time)),
    end_time = end_time + make_interval(years => pg_temp.yrs(start_time)),
    updated_at = now()
WHERE pg_temp.seasonal(title) AND start_time < now();

UPDATE events SET
    start_time = start_time + make_interval(weeks => pg_temp.fwd(start_time, id)),
    end_time = end_time + make_interval(weeks => pg_temp.fwd(start_time, id)),
    updated_at = now()
WHERE NOT pg_temp.seasonal(title) AND start_time < now();

-- ---------------------------------------------------------------- programs (recurring: next week, no spread)
UPDATE programs SET
    program_date = (program_date + make_interval(years => pg_temp.yrs(program_date)))::date,
    updated_at = now()
WHERE pg_temp.seasonal(title) AND program_date < current_date;

UPDATE programs SET
    program_date = (program_date + INTERVAL '7 days' * CEIL(EXTRACT(EPOCH FROM (NOW() - program_date::timestamp)) / 604800))::date,
    updated_at = NOW()
WHERE NOT pg_temp.seasonal(title) AND program_date < NOW()::date;

UPDATE program_sessions SET
    session_date = (session_date + INTERVAL '7 days' * CEIL(EXTRACT(EPOCH FROM (NOW() - session_date::timestamp)) / 604800))::date
WHERE session_date < NOW()::date;

-- ---------------------------------------------------------------- tech classes
UPDATE tech_classes SET
    date = date + make_interval(weeks => pg_temp.fwd(date, id)),
    updated_at = now()
WHERE date < now();

-- ---------------------------------------------------------------- storytime
UPDATE storytime_sessions t SET
    session_date = (t.session_date + make_interval(weeks => s.w))::date,
    start_time = t.start_time + make_interval(weeks => s.w),
    end_time = t.end_time + make_interval(weeks => s.w)
FROM (SELECT id, CASE WHEN status IN ('scheduled', 'in_progress') THEN pg_temp.fwd(session_date, id)
                      ELSE pg_temp.back(session_date, id) END AS w
        FROM storytime_sessions) s
WHERE t.id = s.id AND s.w > 0;

-- series: keep the whole run current (shift so it has not ended), no spread
UPDATE storytime_series SET
    start_date = (start_date + make_interval(weeks => ceil(extract(epoch FROM now() - coalesce(end_date, start_date)::timestamptz) / 604800)::int))::date,
    end_date = (end_date + make_interval(weeks => ceil(extract(epoch FROM now() - coalesce(end_date, start_date)::timestamptz) / 604800)::int))::date
WHERE coalesce(end_date, start_date) < current_date;

-- ---------------------------------------------------------------- ESL classes (date ranges)
UPDATE esl_classes t SET
    start_date = (t.start_date + make_interval(weeks => s.w))::date,
    end_date = (t.end_date + make_interval(weeks => s.w))::date,
    registration_deadline = (t.registration_deadline + make_interval(weeks => s.w))::date,
    updated_at = now()
FROM (SELECT id, CASE WHEN status IN ('planned', 'active', 'on_hold')
                      THEN ceil(extract(epoch FROM now() - coalesce(end_date, start_date)::timestamptz) / 604800)::int
                      ELSE pg_temp.back(coalesce(end_date, start_date), id) END AS w
        FROM esl_classes WHERE coalesce(end_date, start_date) < current_date) s
WHERE t.id = s.id AND s.w > 0;

-- ---------------------------------------------------------------- co-sponsored programs (date ranges)
UPDATE co_sponsored_programs t SET
    start_date = (t.start_date + make_interval(weeks => s.w))::date,
    end_date = (t.end_date + make_interval(weeks => s.w))::date
FROM (SELECT id, CASE WHEN status IN ('in_development', 'active', 'paused')
                      THEN ceil(extract(epoch FROM now() - coalesce(end_date, start_date)::timestamptz) / 604800)::int
                      ELSE pg_temp.back(coalesce(end_date, start_date), id) END AS w
        FROM co_sponsored_programs WHERE coalesce(end_date, start_date) < current_date) s
WHERE t.id = s.id AND s.w > 0;

-- ---------------------------------------------------------------- one-day events with a status
UPDATE cultural_programs SET
    title = pg_temp.retitle(title, pg_temp.yrs(event_date)),
    event_date = (event_date + make_interval(years => pg_temp.yrs(event_date)))::date,
    status = CASE WHEN status = 'completed' THEN 'planned' ELSE status END,
    updated_at = now()
WHERE pg_temp.seasonal(title) AND event_date < current_date;

UPDATE cultural_programs t SET
    event_date = (t.event_date + make_interval(weeks => s.w))::date,
    updated_at = now()
FROM (SELECT id, CASE WHEN status IN ('planned', 'active') THEN pg_temp.fwd(event_date, id)
                      ELSE pg_temp.back(event_date, id) END AS w
        FROM cultural_programs WHERE NOT pg_temp.seasonal(title)) s
WHERE t.id = s.id AND s.w > 0;

UPDATE shared_events SET
    title = pg_temp.retitle(title, pg_temp.yrs(event_date)),
    event_date = (event_date + make_interval(years => pg_temp.yrs(event_date)))::date,
    status = CASE WHEN status IN ('completed', 'cancelled') THEN 'planned'::sharedeventstatus ELSE status END
WHERE pg_temp.seasonal(title) AND event_date < current_date;

UPDATE shared_events t SET
    event_date = (t.event_date + make_interval(weeks => s.w))::date
FROM (SELECT id, CASE WHEN status IN ('planned', 'confirmed', 'in_progress', 'postponed') THEN pg_temp.fwd(event_date, id)
                      ELSE pg_temp.back(event_date, id) END AS w
        FROM shared_events WHERE NOT pg_temp.seasonal(title)) s
WHERE t.id = s.id AND s.w > 0;

UPDATE literacy_session_schedules t SET
    scheduled_date = (t.scheduled_date + make_interval(weeks => s.w))::date,
    updated_at = now()
FROM (SELECT id, CASE WHEN status = 'scheduled' THEN pg_temp.fwd(scheduled_date, id)
                      ELSE pg_temp.back(scheduled_date, id) END AS w
        FROM literacy_session_schedules) s
WHERE t.id = s.id AND s.w > 0;

-- ---------------------------------------------------------------- book club (titles name the month: yearly)
UPDATE book_club_meetings SET
    title = pg_temp.retitle(title, pg_temp.yrs(meeting_date)),
    meeting_date = meeting_date + make_interval(years => pg_temp.yrs(meeting_date)),
    status = 'planned',
    updated_at = now()
WHERE pg_temp.seasonal(title) AND meeting_date < now();

UPDATE book_club_meetings t SET
    meeting_date = t.meeting_date + make_interval(weeks => s.w),
    updated_at = now()
FROM (SELECT id, CASE WHEN status IN ('planned', 'in_progress') THEN pg_temp.fwd(meeting_date, id)
                      ELSE pg_temp.back(meeting_date, id) END AS w
        FROM book_club_meetings WHERE NOT pg_temp.seasonal(title)) s
WHERE t.id = s.id AND s.w > 0;

-- ---------------------------------------------------------------- reading programs (yearly; year in name follows)
UPDATE reading_programs SET
    name = pg_temp.retitle(name, pg_temp.yrs(coalesce(end_date, start_date))),
    start_date = (start_date + make_interval(years => pg_temp.yrs(coalesce(end_date, start_date))))::date,
    end_date = (end_date + make_interval(years => pg_temp.yrs(coalesce(end_date, start_date))))::date,
    updated_at = now()
WHERE is_active AND coalesce(end_date, start_date) < current_date;

-- ---------------------------------------------------------------- announcements with an end date (yearly)
UPDATE announcements SET
    title = pg_temp.retitle(title, pg_temp.yrs(ends_at)),
    starts_at = starts_at + make_interval(years => pg_temp.yrs(ends_at)),
    expires_at = expires_at + make_interval(years => pg_temp.yrs(ends_at)),
    published_at = published_at + make_interval(years => pg_temp.yrs(ends_at)),
    ends_at = ends_at + make_interval(years => pg_temp.yrs(ends_at)),
    updated_at = now()
WHERE status = 'published' AND ends_at IS NOT NULL AND ends_at < now();

-- ---------------------------------------------------------------- board: keep the next two regular meetings on the calendar
INSERT INTO board_meetings (meeting_type, title, description, scheduled_date, start_time, end_time,
                            location, is_virtual, is_cancelled, notice_status, public_comment_enabled,
                            created_by_id, created_at, updated_at)
SELECT 'regular',
       'Regular Board Meeting - ' || to_char(m, 'FMMonth YYYY'),
       'Monthly board meeting. Agenda to be posted 48 hours in advance.',
       d, d, d + INTERVAL '2 hours',
       'Main Branch - Community Room', true, false, 'not_posted', true,
       (SELECT created_by_id FROM board_meetings WHERE meeting_type = 'regular' ORDER BY scheduled_date DESC LIMIT 1),
       now(), now()
FROM (SELECT m, (m + make_interval(days => (9 - extract(dow FROM m)::int) % 7 + 14) + INTERVAL '18 hours') AT TIME ZONE 'UTC' AS d
        FROM generate_series(date_trunc('month', now() AT TIME ZONE 'UTC') + INTERVAL '1 month',
                             date_trunc('month', now() AT TIME ZONE 'UTC') + INTERVAL '2 months',
                             INTERVAL '1 month') AS m) x
WHERE NOT EXISTS (SELECT 1 FROM board_meetings b
                   WHERE b.meeting_type = 'regular'
                     AND b.title = 'Regular Board Meeting - ' || to_char(x.m, 'FMMonth YYYY'));
