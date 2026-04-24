-- 07_reading.sql -- Reading programs, registrations, log entries, ambassador certifications
-- Depends on: 02_users.sql (users 1-221), 09_outreach.sql (outreach_partners 1-5)

BEGIN;

-- Clean slate
TRUNCATE reading_ambassador_certifications, reading_log_entries, reading_registrations, reading_programs RESTART IDENTITY CASCADE;

-- ============================================================
-- READING PROGRAMS (3)
-- ============================================================

INSERT INTO reading_programs (id, name, description, program_type, age_group, target_age_min, target_age_max, start_date, end_date, reading_goal_type, reading_goal_value, is_active, is_school_program, partner_id, curriculum_alignment, grade_levels, reading_levels, created_by_id) VALUES
(1, 'Summer Reading Challenge 2026',
    'Read 20 books over the summer and earn prizes along the way. Open to all ages.',
    'summer'::readingprogramtype, 'all_ages', 5, 99,
    '2026-06-01', '2026-08-31', 'books', 20,
    true, false, NULL, NULL,
    '[]'::json, '[]'::json, 1),

(2, 'Year-Round Reading Club',
    'Track your reading minutes throughout the year. Goal: 1,000 minutes. Badges at every 250-minute milestone.',
    'year_round'::readingprogramtype, 'all_ages', 5, 99,
    '2026-01-01', '2026-12-31', 'minutes', 1000,
    true, false, NULL, NULL,
    '[]'::json, '[]'::json, 2),

(3, 'School Reading Partners',
    'Collaborative reading program with Little Schitt Creek Elementary. Students read with library volunteers weekly.',
    'special'::readingprogramtype, 'children', 5, 12,
    '2025-09-01', '2026-05-31', 'books', 15,
    true, true, 1, 'Ohio ELA Standards K-5',
    '["K","1","2","3","4","5"]'::json, '["beginning","early","transitional","fluent"]'::json, 3);

SELECT setval('reading_programs_id_seq', 3);

-- ============================================================
-- READING REGISTRATIONS (25)
-- ============================================================
-- Summer Reading Challenge: patrons + children
-- Year-Round Reading Club: patrons
-- School Reading Partners: children only

INSERT INTO reading_registrations (id, user_id, program_id, registered_at, goal_target) VALUES
-- Summer Reading Challenge (program 1) -- 10 registrants
( 1,  20, 1, '2026-04-15 10:00:00-04', 20),
( 2,  35, 1, '2026-04-16 14:30:00-04', 20),
( 3,  50, 1, '2026-04-17 09:15:00-04', 25),   -- ambitious reader
( 4,  72, 1, '2026-04-18 11:00:00-04', 20),
( 5, 100, 1, '2026-04-19 16:45:00-04', 20),
( 6, 130, 1, '2026-04-20 10:30:00-04', 30),   -- very ambitious
( 7, 155, 1, '2026-04-21 13:00:00-04', 20),
( 8, 211, 1, '2026-04-22 09:00:00-04', 15),   -- child, lower goal
( 9, 212, 1, '2026-04-22 09:05:00-04', 15),   -- child
(10, 213, 1, '2026-04-23 10:00:00-04', 20),   -- child

-- Year-Round Reading Club (program 2) -- 8 registrants
(11,  25, 2, '2026-01-05 10:00:00-05', 1000),
(12,  40, 2, '2026-01-08 14:00:00-05', 1000),
(13,  65, 2, '2026-01-10 11:30:00-05', 1500), -- ambitious
(14,  90, 2, '2026-01-15 09:00:00-05', 1000),
(15, 110, 2, '2026-02-01 16:00:00-05', 1000),
(16, 145, 2, '2026-02-10 10:00:00-05', 1000),
(17, 170, 2, '2026-03-01 13:00:00-05', 750),  -- joined late, lower goal
(18, 200, 2, '2026-03-15 11:00:00-04', 500),  -- joined later

-- School Reading Partners (program 3) -- 7 registrants (children)
(19, 211, 3, '2025-09-05 08:30:00-04', 15),
(20, 212, 3, '2025-09-05 08:30:00-04', 15),
(21, 213, 3, '2025-09-05 08:35:00-04', 15),
(22, 214, 3, '2025-09-05 08:35:00-04', 12),
(23, 215, 3, '2025-09-06 08:30:00-04', 15),
(24, 216, 3, '2025-09-06 08:30:00-04', 10),
(25, 217, 3, '2025-09-08 08:30:00-04', 15);

SELECT setval('reading_registrations_id_seq', 25);

-- ============================================================
-- READING LOG ENTRIES (50)
-- ============================================================
-- Mix of books, minutes, and pages across registrations.
-- Year-Round and School programs have progress since they started earlier.
-- Summer program has early/pre-registration reading.

INSERT INTO reading_log_entries (id, registration_id, logged_at, books_read, minutes_read, pages_read, title, author, notes, rating) VALUES
-- Year-Round Reading Club entries (registrations 11-18, started Jan 2026)
( 1, 11, '2026-01-12 19:00:00-05', 1,  90, 220, 'Demon Copperhead', 'Barbara Kingsolver', 'Incredible Appalachian voice', 5),
( 2, 11, '2026-01-25 20:00:00-05', 1, 120, 310, 'The Women', 'Kristin Hannah', NULL, 4),
( 3, 11, '2026-02-08 18:30:00-05', 1,  75, 195, 'Holly', 'Stephen King', 'Creepy but good', 4),
( 4, 11, '2026-03-01 19:00:00-05', 1, 105, 275, 'Tom Clancy: Red Winter', 'Marc Cameron', NULL, 3),
( 5, 12, '2026-01-20 20:30:00-05', 1,  60, 180, 'Iron Flame', 'Rebecca Yarros', 'Could not put it down', 5),
( 6, 12, '2026-02-14 19:00:00-05', 1,  80, 240, 'Happy Place', 'Emily Henry', 'Sweet Valentine read', 4),
( 7, 12, '2026-03-10 20:00:00-04', 1,  95, 280, 'The Heaven & Earth Grocery Store', 'James McBride', NULL, 5),
( 8, 13, '2026-01-15 21:00:00-05', 1, 150, 400, 'Fourth Wing', 'Rebecca Yarros', 'Fantasy at its best', 5),
( 9, 13, '2026-02-01 19:30:00-05', 1, 110, 320, 'Yellowface', 'R.F. Kuang', 'Sharp satire', 4),
(10, 13, '2026-02-20 20:00:00-05', 1, 130, 350, 'The Covenant of Water', 'Abraham Verghese', 'Sweeping family saga', 5),
(11, 13, '2026-03-15 19:00:00-04', 1,  90, 260, 'Starter Villain', 'John Scalzi', 'Funny and light', 4),
(12, 13, '2026-04-05 20:00:00-04', 1, 100, 290, 'System Collapse', 'Martha Wells', 'Murderbot forever', 5),
(13, 14, '2026-01-22 19:00:00-05', 1,  70, 200, 'The Berry Pickers', 'Amanda Peters', NULL, 4),
(14, 14, '2026-02-28 20:00:00-05', 1,  85, 250, 'Birnam Wood', 'Eleanor Catton', 'Tense ecological thriller', 4),
(15, 15, '2026-02-15 19:30:00-05', 1,  65, 190, 'Tomorrow and Tomorrow and Tomorrow', 'Gabrielle Zevin', 'Beautiful story about games and friendship', 5),
(16, 15, '2026-03-20 20:00:00-04', 1,  55, 175, 'Lessons in Chemistry', 'Bonnie Garmus', NULL, 4),
(17, 16, '2026-02-20 19:00:00-05', 1,  45, 140, 'Remarkably Bright Creatures', 'Shelby Van Pelt', 'Octopus POV!', 5),
(18, 16, '2026-03-25 20:00:00-04', 1,  70, 210, 'The Maid', 'Nita Prose', NULL, 3),
(19, 17, '2026-03-15 19:00:00-04', 1,  80, 230, 'The Last Thing He Told Me', 'Laura Dave', NULL, 4),
(20, 17, '2026-04-10 20:00:00-04', 1,  60, 185, 'Counterfeit', 'Kirstin Chen', 'Wild ride', 3),
(21, 18, '2026-03-22 19:00:00-04', 1,  50, 160, 'Small Things Like These', 'Claire Keegan', 'Short but powerful', 5),

-- School Reading Partners entries (registrations 19-25, Sep 2025 - present)
(22, 19, '2025-09-15 15:00:00-04', 1, 30,  45, 'Dog Man: Twenty Thousand Fleas Under the Sea', 'Dav Pilkey', 'So funny!', 5),
(23, 19, '2025-10-10 15:00:00-04', 1, 25,  38, 'Wings of Fire: The Dragonet Prophecy', 'Tui T. Sutherland', NULL, 5),
(24, 19, '2025-11-12 15:00:00-05', 1, 35,  52, 'Diary of a Wimpy Kid: Hot Mess', 'Jeff Kinney', 'Read it twice', 4),
(25, 19, '2026-01-14 15:00:00-05', 1, 40,  60, 'The Wild Robot', 'Peter Brown', 'Made me cry', 5),
(26, 19, '2026-02-20 15:00:00-05', 1, 30,  42, 'Bad Guys: One Last Thing', 'Aaron Blabey', NULL, 4),
(27, 20, '2025-09-18 15:00:00-04', 1, 20,  32, 'Captain Underpants: Wrath of the Wicked Wedgie Woman', 'Dav Pilkey', NULL, 5),
(28, 20, '2025-10-22 15:00:00-04', 1, 25,  40, 'Amulet: The Stonekeeper', 'Kazu Kibuishi', 'Love the art', 5),
(29, 20, '2025-12-05 15:00:00-05', 1, 30,  48, 'Hatchet', 'Gary Paulsen', NULL, 4),
(30, 20, '2026-02-10 15:00:00-05', 1, 35,  55, 'Percy Jackson: The Lightning Thief', 'Rick Riordan', 'Want to read them all', 5),
(31, 21, '2025-09-20 15:00:00-04', 1, 20,  30, 'Junie B. Jones and the Stupid Smelly Bus', 'Barbara Park', 'Junie B is me', 5),
(32, 21, '2025-11-01 15:00:00-04', 1, 25,  35, 'Ivy + Bean', 'Annie Barrows', NULL, 4),
(33, 21, '2026-01-20 15:00:00-05', 1, 30,  44, 'The One and Only Ivan', 'Katherine Applegate', 'So sad and good', 5),
(34, 22, '2025-10-01 15:00:00-04', 1, 15,  22, 'Elephant & Piggie: I Really Like Slop!', 'Mo Willems', NULL, 5),
(35, 22, '2025-11-15 15:00:00-05', 1, 20,  28, 'Pete the Cat: I Love My White Shoes', 'James Dean', 'Groovy', 4),
(36, 22, '2026-01-28 15:00:00-05', 1, 20,  30, 'Fly Guy: Hi! Fly Guy!', 'Tedd Arnold', NULL, 4),
(37, 23, '2025-09-22 15:00:00-04', 1, 30,  48, 'Wings of Fire: The Hidden Kingdom', 'Tui T. Sutherland', NULL, 5),
(38, 23, '2025-11-08 15:00:00-05', 1, 35,  55, 'Keeper of the Lost Cities', 'Shannon Messenger', 'So many pages but worth it', 5),
(39, 23, '2026-02-05 15:00:00-05', 1, 40,  62, 'The Land of Stories: The Wishing Spell', 'Chris Colfer', NULL, 4),
(40, 23, '2026-03-18 15:00:00-04', 1, 25,  40, 'Spirit Animals: Wild Born', 'Brandon Mull', NULL, 4),
(41, 24, '2025-10-05 15:00:00-04', 1, 15,  20, 'Pete the Cat: Rocking in My School Shoes', 'James Dean', NULL, 4),
(42, 24, '2025-12-10 15:00:00-05', 1, 20,  25, 'The Bad Guys', 'Aaron Blabey', 'Mr. Wolf is the best', 5),
(43, 25, '2025-09-25 15:00:00-04', 1, 30,  46, 'Dork Diaries: Tales from a Not-So-Fabulous Life', 'Rachel Renee Russell', NULL, 4),
(44, 25, '2025-10-30 15:00:00-04', 1, 25,  38, 'Smile', 'Raina Telgemeier', 'Graphic novels count right?', 5),
(45, 25, '2025-12-15 15:00:00-05', 1, 35,  52, 'Front Desk', 'Kelly Yang', 'Really good', 5),
(46, 25, '2026-02-14 15:00:00-05', 1, 30,  44, 'Merci Suarez Changes Gears', 'Meg Medina', NULL, 4),
(47, 25, '2026-03-20 15:00:00-04', 1, 25,  38, 'New Kid', 'Jerry Craft', 'Graphic novel, loved it', 5),

-- A couple early Summer Reading entries (pre-program enthusiasm)
(48,  1, '2026-04-20 19:00:00-04', 1,  45, 150, 'The Midnight Library', 'Matt Haig', 'Getting a head start', 4),
(49,  3, '2026-04-21 20:30:00-04', 1,  60, 200, 'Piranesi', 'Susanna Clarke', 'Strange and beautiful', 5),
(50,  5, '2026-04-22 18:00:00-04', 1,  30, 110, 'Project Hail Mary', 'Andy Weir', 'Fist my bump!', 5);

SELECT setval('reading_log_entries_id_seq', 50);

-- ============================================================
-- READING AMBASSADOR CERTIFICATIONS (5)
-- ============================================================
-- Staff and teachers certified to lead reading programs.
-- partner_id references outreach_partners.

INSERT INTO reading_ambassador_certifications (id, user_id, partner_id, certification_level, certification_name, required_modules_completed, total_modules_required, certified_at, expires_at, renewal_eligible_at, is_active, certification_number) VALUES
(1, 1, 1, 'gold',   'Reading Ambassador - Gold',   6, 6, '2025-08-15 10:00:00-04', '2027-08-15 10:00:00-04', '2027-05-15 10:00:00-04', true,  'RA-001-082025'),
(2, 3, 1, 'silver', 'Reading Ambassador - Silver',  4, 6, '2025-09-01 10:00:00-04', '2027-09-01 10:00:00-04', '2027-06-01 10:00:00-04', true,  'RA-003-092025'),
(3, 5, 2, 'bronze', 'Reading Ambassador - Bronze',  2, 6, '2025-10-10 10:00:00-04', '2027-10-10 10:00:00-04', '2027-07-10 10:00:00-04', true,  'RA-005-102025'),
(4, 8, 1, 'gold',   'Reading Ambassador - Gold',   6, 6, '2025-07-20 10:00:00-04', '2027-07-20 10:00:00-04', '2027-04-20 10:00:00-04', true,  'RA-008-072025'),
(5, 12, 3, 'silver', 'Reading Ambassador - Silver', 4, 6, '2026-01-15 10:00:00-05', '2028-01-15 10:00:00-05', '2027-10-15 10:00:00-04', true,  'RA-012-012026');

SELECT setval('reading_ambassador_certifications_id_seq', 5);

COMMIT;
