-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 5: Events, event registrations, programs, and program registrations
-- Realistic demo data for a small Ohio public library

BEGIN;

-- Event/program times below are written as the library's local wall clock
-- (e.g. TIME '10:00' = 10 AM Eastern). Interpret naive timestamps in that zone
-- for this transaction so the timestamptz columns hold the correct UTC instant
-- and the frontend (which renders in America/New_York) shows the intended time
-- instead of one ~4-5h early. SET LOCAL resets at COMMIT, so it never leaks.
SET LOCAL TIME ZONE 'America/New_York';

-- Reset sequences
ALTER SEQUENCE events_id_seq RESTART WITH 1;
ALTER SEQUENCE event_registrations_id_seq RESTART WITH 1;
ALTER SEQUENCE programs_id_seq RESTART WITH 1;
ALTER SEQUENCE program_registrations_id_seq RESTART WITH 1;

-- Clean existing data
DELETE FROM event_registrations;
DELETE FROM events;
DELETE FROM program_registrations;
DELETE FROM programs;

-- ============================================================
-- EVENTS (18 rows)
-- ============================================================
-- Mix of upcoming (next 2 weeks), this week, and past (last month)
-- Dates are relative to CURRENT_DATE using date arithmetic.
-- Events whose title names a weekday (e.g. "Tech Help Tuesday", "STEM Saturday")
-- snap to that weekday instead of a blind day-offset, so the title never
-- contradicts the date. Postgres DOW: Sun=0 .. Sat=6 (Tue=2, Sat=6).
--   forward  (next on/after base): base + ((dow - extract(dow from base) + 7) % 7)
--   backward (most recent <= base): base - ((extract(dow from base) - dow + 7) % 7)

INSERT INTO events (id, title, description, start_time, end_time, location, is_virtual, audience, category, tags, max_attendees, registration_required, is_published, is_featured, series_id, series_name, share_count, event_type) VALUES

-- === UPCOMING: Next 2 weeks ===
(1, 'Toddler Storytime',
 'Join Miss Lisa for stories, songs, and fingerplays designed for little ones ages 0-3. Caregivers stay with children. No registration needed — just drop in!',
 (CURRENT_DATE + INTERVAL '3 days')::date + TIME '10:00',
 (CURRENT_DATE + INTERVAL '3 days')::date + TIME '10:45',
 'Children''s Room, Main Library', false,
 'Children', 'Story Time', ARRAY['storytime', 'toddler', 'early-literacy'],
 NULL, false, true, false, 'storytime-spring-2026', 'Spring Storytime Series', 0, 'standard'),

(2, 'Teen Game Night',
 'Board games, video games, and snacks for teens in grades 6-12. Bring your friends or make new ones! We''ve got Mario Kart, Settlers of Catan, Codenames, and more.',
 (CURRENT_DATE + INTERVAL '5 days')::date + TIME '18:00',
 (CURRENT_DATE + INTERVAL '5 days')::date + TIME '20:00',
 'Community Room, Main Library', false,
 'Teens', 'Social', ARRAY['gaming', 'social', 'teen'],
 30, false, true, true, NULL, NULL, 0, 'standard'),

(3, 'Adult Book Club: "Demon Copperhead"',
 'This month we''re reading Barbara Kingsolver''s Pulitzer Prize-winning novel set in Appalachian Virginia. Copies available at the circulation desk. New members always welcome.',
 (CURRENT_DATE + INTERVAL '8 days')::date + TIME '18:30',
 (CURRENT_DATE + INTERVAL '8 days')::date + TIME '19:30',
 'Meeting Room A, Main Library', false,
 'Adults', 'Book Club', ARRAY['book-club', 'fiction', 'discussion'],
 20, true, true, false, 'adult-book-club-2026', 'Adult Book Club 2026', 0, 'standard'),

(4, 'Tech Help Tuesday',
 'Need help with your phone, tablet, or laptop? Our tech volunteers are here to help with email, apps, online forms, and more. Walk-ins welcome, appointments preferred.',
 -- Next Tuesday on/after CURRENT_DATE + 6 days
 ((CURRENT_DATE + INTERVAL '6 days')::date + ((2 - EXTRACT(DOW FROM CURRENT_DATE + INTERVAL '6 days')::int + 7) % 7)) + TIME '14:00',
 ((CURRENT_DATE + INTERVAL '6 days')::date + ((2 - EXTRACT(DOW FROM CURRENT_DATE + INTERVAL '6 days')::int + 7) % 7)) + TIME '16:00',
 'Computer Lab, Main Library', false,
 'Adults', 'Technology', ARRAY['technology', 'digital-literacy', 'help'],
 8, true, true, false, 'tech-help-spring-2026', 'Tech Help Tuesdays', 0, 'standard'),

(5, 'Community Movie Night: "Finding Nemo"',
 'Free family movie night on the big screen! Popcorn and lemonade provided. Bring a blanket or pillow to get comfy. Rated G.',
 (CURRENT_DATE + INTERVAL '12 days')::date + TIME '18:30',
 (CURRENT_DATE + INTERVAL '12 days')::date + TIME '20:30',
 'Community Room, Main Library', false,
 'All Ages', 'Entertainment', ARRAY['movie', 'family', 'free'],
 60, false, true, true, NULL, NULL, 0, 'standard'),

-- === THIS WEEK ===
(6, 'Craft Club: Spring Watercolors',
 'Try your hand at watercolor painting with local artist Mary Ellen Dewitt. All supplies provided. Beginners welcome — really! We''ll make simple spring scenes.',
 (CURRENT_DATE + INTERVAL '1 day')::date + TIME '13:00',
 (CURRENT_DATE + INTERVAL '1 day')::date + TIME '15:00',
 'Community Room, Main Library', false,
 'Adults', 'Arts & Crafts', ARRAY['crafts', 'art', 'watercolor'],
 15, true, true, false, 'craft-club-spring-2026', 'Spring Craft Club', 0, 'standard'),

(7, 'Genealogy Workshop: Ohio Census Records',
 'Learn how to use census records to trace your Ohio family history. Hands-on workshop with access to Ancestry Library Edition and FamilySearch. Bring what you know about your family tree.',
 (CURRENT_DATE + INTERVAL '2 days')::date + TIME '10:00',
 (CURRENT_DATE + INTERVAL '2 days')::date + TIME '12:00',
 'Computer Lab, Main Library', false,
 'Adults', 'Workshop', ARRAY['genealogy', 'history', 'research'],
 10, true, true, false, NULL, NULL, 0, 'standard'),

(8, 'ESL Conversation Circle',
 'Practice speaking English in a friendly, relaxed group. All levels welcome. Led by volunteer tutor Patricia Weber. Free and confidential.',
 (CURRENT_DATE)::date + TIME '11:00',
 (CURRENT_DATE)::date + TIME '12:00',
 'Meeting Room B, Main Library', false,
 'Adults', 'Education', ARRAY['esl', 'language', 'conversation'],
 12, false, true, false, 'esl-spring-2026', 'ESL Conversation Circle', 0, 'standard'),

(9, 'STEM Saturday: Bridge Building Challenge',
 'Can you build a bridge that holds 50 pennies? Kids ages 8-14 will design and test bridges using craft sticks, tape, and string. Fun hands-on engineering!',
 -- Next Saturday on/after CURRENT_DATE + 2 days
 ((CURRENT_DATE + INTERVAL '2 days')::date + ((6 - EXTRACT(DOW FROM CURRENT_DATE + INTERVAL '2 days')::int + 7) % 7)) + TIME '13:00',
 ((CURRENT_DATE + INTERVAL '2 days')::date + ((6 - EXTRACT(DOW FROM CURRENT_DATE + INTERVAL '2 days')::int + 7) % 7)) + TIME '14:30',
 'Children''s Room, Main Library', false,
 'Children', 'STEM', ARRAY['stem', 'engineering', 'hands-on'],
 20, true, true, true, 'stem-saturday-spring-2026', 'STEM Saturdays', 0, 'standard'),

(10, 'Author Visit: Janet Morgan',
 'Local author Janet Morgan reads from her new cozy mystery "Death by Dewey Decimal" set in a small Ohio library. Book signing to follow — copies available for purchase.',
 (CURRENT_DATE + INTERVAL '1 day')::date + TIME '19:00',
 (CURRENT_DATE + INTERVAL '1 day')::date + TIME '20:30',
 'Community Room, Main Library', false,
 'Adults', 'Author Event', ARRAY['author', 'mystery', 'local', 'book-signing'],
 40, false, true, true, NULL, NULL, 0, 'standard'),

-- === PAST: Last month (completed) ===
(11, 'Toddler Storytime',
 'Stories, songs, and fingerplays for ages 0-3 with caregivers.',
 (CURRENT_DATE - INTERVAL '28 days')::date + TIME '10:00',
 (CURRENT_DATE - INTERVAL '28 days')::date + TIME '10:45',
 'Children''s Room, Main Library', false,
 'Children', 'Story Time', ARRAY['storytime', 'toddler', 'early-literacy'],
 NULL, false, true, false, 'storytime-spring-2026', 'Spring Storytime Series', 0, 'standard'),

(12, 'Teen Advisory Board Meeting',
 'Monthly meeting of the Teen Advisory Board. Helped plan Summer Reading Program activities and voted on new YA purchases.',
 (CURRENT_DATE - INTERVAL '21 days')::date + TIME '16:00',
 (CURRENT_DATE - INTERVAL '21 days')::date + TIME '17:00',
 'Meeting Room A, Main Library', false,
 'Teens', 'Meeting', ARRAY['teen', 'advisory', 'leadership'],
 12, true, true, false, 'tab-2026', 'Teen Advisory Board 2026', 0, 'standard'),

(13, 'Adult Book Club: "The Women"',
 'We''re discussing Kristin Hannah''s novel about women serving in Vietnam. Copies are at the circulation desk. New members always welcome.',
 (CURRENT_DATE - INTERVAL '14 days')::date + TIME '18:30',
 (CURRENT_DATE - INTERVAL '14 days')::date + TIME '19:30',
 'Meeting Room A, Main Library', false,
 'Adults', 'Book Club', ARRAY['book-club', 'fiction', 'discussion'],
 20, true, true, false, 'adult-book-club-2026', 'Adult Book Club 2026', 0, 'standard'),

(14, 'Tech Help Tuesday',
 'One-on-one tech help with phones, tablets, and computers.',
 -- Most recent Tuesday on/before CURRENT_DATE - 7 days
 ((CURRENT_DATE - INTERVAL '7 days')::date - ((EXTRACT(DOW FROM CURRENT_DATE - INTERVAL '7 days')::int - 2 + 7) % 7)) + TIME '14:00',
 ((CURRENT_DATE - INTERVAL '7 days')::date - ((EXTRACT(DOW FROM CURRENT_DATE - INTERVAL '7 days')::int - 2 + 7) % 7)) + TIME '16:00',
 'Computer Lab, Main Library', false,
 'Adults', 'Technology', ARRAY['technology', 'digital-literacy', 'help'],
 8, true, true, false, 'tech-help-spring-2026', 'Tech Help Tuesdays', 0, 'standard'),

(15, 'Preschool Dance Party',
 'Wiggle, jump, and dance to kids'' favorites! Ages 2-5 with caregivers. We had a blast with freeze dance and the hokey pokey.',
 (CURRENT_DATE - INTERVAL '18 days')::date + TIME '10:30',
 (CURRENT_DATE - INTERVAL '18 days')::date + TIME '11:15',
 'Community Room, Main Library', false,
 'Children', 'Entertainment', ARRAY['music', 'dance', 'preschool'],
 NULL, false, true, false, NULL, NULL, 0, 'standard'),

(16, 'Friends of the Library Book Sale',
 'Quarterly book sale hosted by the Friends of the Library. Paperbacks $0.50, hardcovers $1.00. All proceeds support library programs.',
 (CURRENT_DATE - INTERVAL '10 days')::date + TIME '09:00',
 (CURRENT_DATE - INTERVAL '10 days')::date + TIME '15:00',
 'Community Room, Main Library', false,
 'All Ages', 'Fundraiser', ARRAY['book-sale', 'friends', 'fundraiser'],
 NULL, false, true, false, NULL, NULL, 0, 'standard'),

(17, 'STEM Saturday: Egg Drop Challenge',
 'Designed containers to protect an egg from a two-story drop. Lots of creative engineering and a few messy results!',
 -- Most recent Saturday on/before CURRENT_DATE - 16 days
 ((CURRENT_DATE - INTERVAL '16 days')::date - ((EXTRACT(DOW FROM CURRENT_DATE - INTERVAL '16 days')::int - 6 + 7) % 7)) + TIME '13:00',
 ((CURRENT_DATE - INTERVAL '16 days')::date - ((EXTRACT(DOW FROM CURRENT_DATE - INTERVAL '16 days')::int - 6 + 7) % 7)) + TIME '14:30',
 'Children''s Room, Main Library', false,
 'Children', 'STEM', ARRAY['stem', 'engineering', 'hands-on'],
 20, true, true, false, 'stem-saturday-spring-2026', 'STEM Saturdays', 0, 'standard'),

(18, 'Craft Club: Pressed Flower Bookmarks',
 'Made beautiful pressed flower bookmarks using dried flowers and laminating sheets. All supplies provided.',
 (CURRENT_DATE - INTERVAL '22 days')::date + TIME '13:00',
 (CURRENT_DATE - INTERVAL '22 days')::date + TIME '15:00',
 'Community Room, Main Library', false,
 'Adults', 'Arts & Crafts', ARRAY['crafts', 'art', 'bookmarks'],
 15, true, true, false, 'craft-club-spring-2026', 'Spring Craft Club', 0, 'standard');

-- ============================================================
-- EVENT REGISTRATIONS (38 rows)
-- ============================================================
-- Using real patron names/emails from users table

INSERT INTO event_registrations (id, event_id, patron_name, patron_email, patron_phone, registered_at, status, reminder_requested) VALUES

-- Event 3: Adult Book Club "Demon Copperhead" (upcoming, registration required)
(1,  3, 'Margaret Hoffman',  'margaret.hoffman@gmail.com', '740-555-0116', NOW() - INTERVAL '5 days', 'confirmed', true),
(2,  3, 'Patricia Weber',    'patricia.weber@gmail.com',   '740-555-0118', NOW() - INTERVAL '4 days', 'confirmed', true),
(3,  3, 'Dorothy Baker',     'dorothy.baker@yahoo.com',    NULL,           NOW() - INTERVAL '3 days', 'confirmed', false),
(4,  3, 'Elizabeth Clark',   'patron51@example.com',       NULL,           NOW() - INTERVAL '2 days', 'confirmed', true),
(5,  3, 'Grace Torres',      'patron61@example.com',       NULL,           NOW() - INTERVAL '1 day',  'confirmed', false),
(6,  3, 'Eleanor Evans',     'patron77@example.com',       '740-555-0177', NOW() - INTERVAL '1 day',  'confirmed', true),

-- Event 4: Tech Help Tuesday (upcoming)
(7,  4, 'Robert Schneider',  'robert.schneider@yahoo.com', '740-555-0117', NOW() - INTERVAL '3 days', 'confirmed', true),
(8,  4, 'Charles Reed',      'charles.reed@gmail.com',     NULL,           NOW() - INTERVAL '2 days', 'confirmed', false),
(9,  4, 'William Thompson',  'william.thompson@yahoo.com', '740-555-0121', NOW() - INTERVAL '1 day',  'confirmed', true),

-- Event 6: Craft Club Spring Watercolors (this week)
(10, 6, 'Linda Martinez',    'linda.martinez@gmail.com',   '740-555-0120', NOW() - INTERVAL '6 days', 'confirmed', false),
(11, 6, 'Susan Abadi',       'susan.abadi@gmail.com',      NULL,           NOW() - INTERVAL '5 days', 'confirmed', true),
(12, 6, 'Dorothy Baker',     'dorothy.baker@yahoo.com',    NULL,           NOW() - INTERVAL '4 days', 'confirmed', false),
(13, 6, 'Sophia Miller',     'patron31@example.com',       NULL,           NOW() - INTERVAL '3 days', 'confirmed', true),
(14, 6, 'Nora Carter',       'patron73@example.com',       '740-555-0173', NOW() - INTERVAL '2 days', 'confirmed', false),
(15, 6, 'Violet Peterson',   'patron95@example.com',       NULL,           NOW() - INTERVAL '1 day',  'waitlisted', false),

-- Event 7: Genealogy Workshop (this week)
(16, 7, 'Margaret Hoffman',  'margaret.hoffman@gmail.com', '740-555-0116', NOW() - INTERVAL '8 days', 'confirmed', true),
(17, 7, 'Robert Schneider',  'robert.schneider@yahoo.com', '740-555-0117', NOW() - INTERVAL '7 days', 'confirmed', true),
(18, 7, 'William Thompson',  'william.thompson@yahoo.com', '740-555-0121', NOW() - INTERVAL '5 days', 'confirmed', false),
(19, 7, 'Charles Reed',      'charles.reed@gmail.com',     NULL,           NOW() - INTERVAL '3 days', 'confirmed', true),

-- Event 9: STEM Saturday Bridge Building (this week)
(20, 9, 'Olivia Williams',   'patron27@example.com',       NULL,           NOW() - INTERVAL '5 days', 'confirmed', true),
(21, 9, 'Liam Brown',        'patron28@example.com',       NULL,           NOW() - INTERVAL '4 days', 'confirmed', false),
(22, 9, 'Ava Jones',         'patron29@example.com',       NULL,           NOW() - INTERVAL '3 days', 'confirmed', true),
(23, 9, 'Lucas Garcia',      'patron30@example.com',       NULL,           NOW() - INTERVAL '2 days', 'confirmed', false),
(24, 9, 'Mason Davis',       'patron32@example.com',       NULL,           NOW() - INTERVAL '2 days', 'confirmed', true),
(25, 9, 'Isabella Rodriguez','patron33@example.com',       NULL,           NOW() - INTERVAL '1 day',  'confirmed', false),
(26, 9, 'Ethan Martinez',    'patron34@example.com',       NULL,           NOW() - INTERVAL '1 day',  'confirmed', true),

-- Event 13: Past Adult Book Club "The Women"
(27, 13, 'Margaret Hoffman',  'margaret.hoffman@gmail.com', '740-555-0116', NOW() - INTERVAL '20 days', 'confirmed', true),
(28, 13, 'Patricia Weber',    'patricia.weber@gmail.com',   '740-555-0118', NOW() - INTERVAL '19 days', 'confirmed', true),
(29, 13, 'Dorothy Baker',     'dorothy.baker@yahoo.com',    NULL,           NOW() - INTERVAL '18 days', 'confirmed', false),
(30, 13, 'Grace Torres',      'patron61@example.com',       NULL,           NOW() - INTERVAL '17 days', 'confirmed', false),
(31, 13, 'Eleanor Evans',     'patron77@example.com',       '740-555-0177', NOW() - INTERVAL '16 days', 'confirmed', true),

-- Event 14: Past Tech Help Tuesday
(32, 14, 'Robert Schneider',  'robert.schneider@yahoo.com', '740-555-0117', NOW() - INTERVAL '12 days', 'confirmed', true),
(33, 14, 'Michael Wong',      'michael.wong@gmail.com',     NULL,           NOW() - INTERVAL '11 days', 'confirmed', false),

-- Event 17: Past STEM Saturday Egg Drop
(34, 17, 'Olivia Williams',   'patron27@example.com',       NULL,           NOW() - INTERVAL '20 days', 'confirmed', true),
(35, 17, 'Liam Brown',        'patron28@example.com',       NULL,           NOW() - INTERVAL '19 days', 'confirmed', false),
(36, 17, 'Ava Jones',         'patron29@example.com',       NULL,           NOW() - INTERVAL '18 days', 'confirmed', true),

-- Event 18: Past Craft Club Pressed Flower Bookmarks
(37, 18, 'Linda Martinez',    'linda.martinez@gmail.com',   '740-555-0120', NOW() - INTERVAL '26 days', 'confirmed', false),
(38, 18, 'Susan Abadi',       'susan.abadi@gmail.com',      NULL,           NOW() - INTERVAL '25 days', 'confirmed', true);

-- ============================================================
-- PROGRAMS (10 rows)
-- ============================================================
-- Recurring program instances with scheduling, capacity, and attendance

INSERT INTO programs (id, title, description, program_type, audience, program_date, start_time, end_time, branch_id, location_name, is_virtual, max_capacity, registration_required, expected_attendance, actual_attendance, status, facilitator_id, facilitator_name, registered_count, attended_count, attendance_by_age_group, attendance_demographics, notes, created_by_id) VALUES

(1, 'Weekly Storytime',
 'Stories, songs, and early literacy activities for children ages 0-5 and their caregivers. Drop-in, no registration required.',
 'storytime', 'children',
 CURRENT_DATE + INTERVAL '3 days', '10:00', '10:45',
 1, 'Children''s Room', false,
 NULL, false, 15, 0,
 'scheduled', 4, NULL,
 0, 0, NULL, NULL,
 'Spring session runs through May. Summer schedule TBD.',
 2),

(2, 'Teen Advisory Board',
 'Monthly meeting for teens in grades 6-12 who want to help shape library programs and collections. Snacks provided. Community service hours available.',
 'educational', 'teen',
 CURRENT_DATE + INTERVAL '7 days', '16:00', '17:00',
 1, 'Meeting Room A', false,
 12, true, 8, 0,
 'scheduled', 9, NULL,
 7, 0, NULL, NULL,
 'First Thursday of each month. Current project: Summer Reading planning.',
 2),

(3, 'Adult Book Club',
 'Monthly book discussion group. Copies available at the circulation desk one month before each meeting. New members always welcome.',
 'book_club', 'adult',
 CURRENT_DATE + INTERVAL '8 days', '18:30', '19:30',
 1, 'Meeting Room A', false,
 20, true, 12, 0,
 'scheduled', 3, NULL,
 6, 0, NULL, NULL,
 'Third Wednesday. May selection: "Demon Copperhead" by Barbara Kingsolver.',
 2),

(4, 'Tech Help Tuesdays',
 'Free one-on-one technology assistance. Get help with smartphones, tablets, email, online forms, video calls, and basic computer skills.',
 'technology', 'adult',
 CURRENT_DATE + INTERVAL '6 days', '14:00', '16:00',
 1, 'Computer Lab', false,
 8, true, 6, 0,
 'scheduled', 6, NULL,
 3, 0, NULL, NULL,
 'Volunteer-led. Tom coordinates scheduling. Appointments preferred but walk-ins accepted if slots open.',
 2),

(5, 'STEM Saturdays',
 'Biweekly hands-on STEM activities for kids ages 8-14. Build, experiment, and explore science and engineering concepts.',
 'stem', 'children',
 CURRENT_DATE + INTERVAL '2 days', '13:00', '14:30',
 1, 'Children''s Room', false,
 20, true, 14, 0,
 'scheduled', 5, NULL,
 7, 0, NULL, NULL,
 'Biweekly. This week: Bridge Building Challenge. Supplies ordered.',
 2),

(6, 'Craft Club',
 'Weekly crafting circle for adults. All supplies provided. Projects change weekly — check the calendar for this week''s project.',
 'arts_crafts', 'adult',
 CURRENT_DATE + INTERVAL '1 day', '13:00', '15:00',
 1, 'Community Room', false,
 15, true, 10, 0,
 'scheduled', 7, NULL,
 5, 0, NULL, NULL,
 'Wednesdays. This week: Spring Watercolors with guest artist Mary Ellen Dewitt.',
 2),

(7, 'ESL Conversation Circle',
 'Practice English speaking in a welcoming, informal group. All levels welcome. Led by trained volunteer tutors.',
 'educational', 'adult',
 CURRENT_DATE, '11:00', '12:00',
 1, 'Meeting Room B', false,
 12, false, 6, 0,
 'scheduled', NULL, 'Patricia Weber',
 0, 0, NULL, NULL,
 'Weekly on Wednesdays. Patricia is our lead volunteer. Average attendance 4-8.',
 2),

(8, 'Summer Reading Kickoff',
 'Launch party for the 2026 Summer Reading Program! Sign up, get your reading log, enjoy games, face painting, and a visit from the Columbus Zoo.',
 'reading_program', 'all_ages',
 '2026-06-01', '10:00', '14:00',
 1, 'Front Lawn & Community Room', false,
 NULL, false, 150, 0,
 'planned', 2, NULL,
 0, 0, NULL, NULL,
 'Big event. Need all hands on deck. Columbus Zoo confirmed for 11am-1pm. Food trucks contacted.',
 2),

-- Past completed programs for reporting data
(9, 'Weekly Storytime',
 'Stories, songs, and early literacy activities for children ages 0-5 and their caregivers.',
 'storytime', 'children',
 CURRENT_DATE - INTERVAL '7 days', '10:00', '10:45',
 1, 'Children''s Room', false,
 NULL, false, 15, 18,
 'completed', 4, NULL,
 0, 18, '{"children_0_5": 12, "children_6_12": 2, "adult_caregiver": 4}', '{"resident": 16, "non_resident": 2}',
 'Great turnout this week. Two new families!',
 2),

(10, 'STEM Saturdays',
 'Biweekly hands-on STEM activity. This session: Egg Drop Challenge.',
 'stem', 'children',
 CURRENT_DATE - INTERVAL '16 days', '13:00', '14:30',
 1, 'Children''s Room', false,
 20, true, 14, 16,
 'completed', 5, NULL,
 12, 16, '{"children_6_12": 14, "teen_13_18": 2}', '{"resident": 15, "non_resident": 1}',
 'Full house. A few walk-ins. Egg drop was a huge hit — messy but fun.',
 2);

-- ============================================================
-- PROGRAM REGISTRATIONS (28 rows)
-- ============================================================

INSERT INTO program_registrations (id, program_id, patron_id, participant_name, participant_email, status, registered_at, attended, attended_at, age_group, resident_status) VALUES

-- Program 2: Teen Advisory Board (upcoming)
(1,  2, 27, 'Olivia Williams', 'patron27@example.com', 'registered', NOW() - INTERVAL '10 days', false, NULL, 'teen_13_18', 'resident'),
(2,  2, 28, 'Liam Brown',      'patron28@example.com', 'registered', NOW() - INTERVAL '10 days', false, NULL, 'teen_13_18', 'resident'),
(3,  2, 29, 'Ava Jones',       'patron29@example.com', 'registered', NOW() - INTERVAL '9 days',  false, NULL, 'teen_13_18', 'resident'),
(4,  2, 33, 'Isabella Rodriguez','patron33@example.com','registered', NOW() - INTERVAL '8 days',  false, NULL, 'teen_13_18', 'resident'),
(5,  2, 34, 'Ethan Martinez',  'patron34@example.com', 'registered', NOW() - INTERVAL '7 days',  false, NULL, 'teen_13_18', 'resident'),
(6,  2, 36, 'Logan Lopez',     'patron36@example.com', 'registered', NOW() - INTERVAL '5 days',  false, NULL, 'teen_13_18', 'resident'),
(7,  2, 41, 'Harper Taylor',   'patron41@example.com', 'registered', NOW() - INTERVAL '3 days',  false, NULL, 'teen_13_18', 'resident'),

-- Program 3: Adult Book Club (upcoming)
(8,  3, 16, 'Margaret Hoffman', 'margaret.hoffman@gmail.com', 'registered', NOW() - INTERVAL '5 days', false, NULL, 'adult_19_64', 'resident'),
(9,  3, 18, 'Patricia Weber',   'patricia.weber@gmail.com',  'registered', NOW() - INTERVAL '4 days', false, NULL, 'adult_19_64', 'resident'),
(10, 3, 24, 'Dorothy Baker',    'dorothy.baker@yahoo.com',   'registered', NOW() - INTERVAL '3 days', false, NULL, 'senior_65_plus', 'resident'),
(11, 3, 51, 'Elizabeth Clark',  'patron51@example.com',      'registered', NOW() - INTERVAL '2 days', false, NULL, 'adult_19_64', 'resident'),
(12, 3, 61, 'Grace Torres',     'patron61@example.com',      'registered', NOW() - INTERVAL '1 day',  false, NULL, 'adult_19_64', 'resident'),
(13, 3, 77, 'Eleanor Evans',    'patron77@example.com',      'registered', NOW() - INTERVAL '1 day',  false, NULL, 'senior_65_plus', 'resident'),

-- Program 4: Tech Help Tuesdays (upcoming)
(14, 4, 17, 'Robert Schneider', 'robert.schneider@yahoo.com','registered', NOW() - INTERVAL '3 days', false, NULL, 'senior_65_plus', 'resident'),
(15, 4, 25, 'Charles Reed',     'charles.reed@gmail.com',    'registered', NOW() - INTERVAL '2 days', false, NULL, 'senior_65_plus', 'resident'),
(16, 4, 21, 'William Thompson', 'william.thompson@yahoo.com','registered', NOW() - INTERVAL '1 day',  false, NULL, 'adult_19_64', 'resident'),

-- Program 5: STEM Saturdays (upcoming)
(17, 5, 27, 'Olivia Williams',  'patron27@example.com',      'registered', NOW() - INTERVAL '5 days', false, NULL, 'children_6_12', 'resident'),
(18, 5, 28, 'Liam Brown',       'patron28@example.com',      'registered', NOW() - INTERVAL '4 days', false, NULL, 'children_6_12', 'resident'),
(19, 5, 29, 'Ava Jones',        'patron29@example.com',      'registered', NOW() - INTERVAL '3 days', false, NULL, 'children_6_12', 'resident'),
(20, 5, 30, 'Lucas Garcia',     'patron30@example.com',      'registered', NOW() - INTERVAL '2 days', false, NULL, 'children_6_12', 'resident'),
(21, 5, 32, 'Mason Davis',      'patron32@example.com',      'registered', NOW() - INTERVAL '2 days', false, NULL, 'children_6_12', 'resident'),
(22, 5, 33, 'Isabella Rodriguez','patron33@example.com',     'registered', NOW() - INTERVAL '1 day',  false, NULL, 'children_6_12', 'resident'),
(23, 5, 34, 'Ethan Martinez',   'patron34@example.com',      'registered', NOW() - INTERVAL '1 day',  false, NULL, 'children_6_12', 'resident'),

-- Program 6: Craft Club (upcoming)
(24, 6, 20, 'Linda Martinez',   'linda.martinez@gmail.com',  'registered', NOW() - INTERVAL '6 days', false, NULL, 'adult_19_64', 'resident'),
(25, 6, 22, 'Susan Abadi',      'susan.abadi@gmail.com',     'registered', NOW() - INTERVAL '5 days', false, NULL, 'adult_19_64', 'resident'),
(26, 6, 24, 'Dorothy Baker',    'dorothy.baker@yahoo.com',   'registered', NOW() - INTERVAL '4 days', false, NULL, 'senior_65_plus', 'resident'),
(27, 6, 31, 'Sophia Miller',    'patron31@example.com',      'registered', NOW() - INTERVAL '3 days', false, NULL, 'adult_19_64', 'resident'),
(28, 6, 73, 'Nora Carter',      'patron73@example.com',      'registered', NOW() - INTERVAL '2 days', false, NULL, 'adult_19_64', 'non_resident');

-- ============================================================
-- Reset sequences to max(id) + 1
-- ============================================================
SELECT setval('events_id_seq', (SELECT COALESCE(MAX(id), 0) FROM events));
SELECT setval('event_registrations_id_seq', (SELECT COALESCE(MAX(id), 0) FROM event_registrations));
SELECT setval('programs_id_seq', (SELECT COALESCE(MAX(id), 0) FROM programs));
SELECT setval('program_registrations_id_seq', (SELECT COALESCE(MAX(id), 0) FROM program_registrations));

COMMIT;
