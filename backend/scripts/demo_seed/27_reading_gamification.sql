-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- =============================================================================
-- 27_reading_gamification.sql - Achievements, Leaderboards, Goals, Milestones,
--   Reading Stats, Reading Progress, Reading Achievements, Collectible Cards
-- =============================================================================
-- Depends on: 02_users (staff 1-15, patrons 16-210)
-- Depends on: 03_catalog (catalog_items 1-100)
-- Depends on: 07_reading (reading_programs 1-3)
-- Depends on: 21_ebooks_full (indie_ebooks 1-6)
-- =============================================================================

BEGIN;

-- Clear existing data (order matters for FK constraints)
DELETE FROM collectible_cards;
DELETE FROM reading_progress;
DELETE FROM reading_stats;
DELETE FROM reading_achievements;
DELETE FROM reading_milestones;
DELETE FROM reading_goals;
DELETE FROM leaderboard_entries;
DELETE FROM leaderboards;
DELETE FROM user_achievements;
DELETE FROM achievements;

-- =============================================================================
-- ACHIEVEMENTS (10)
-- =============================================================================
-- Unlockable achievements for the gamification system.
-- Fun, approachable milestones for a small-town library.

INSERT INTO achievements (id, slug, name, description, icon, xp_value, is_secret, category) VALUES
( 1, 'first-checkout',   'First Checkout',    'Checked out your very first book. Welcome to the adventure!',                     'book-open',       10,  false, 'reading'),
( 2, 'ten-books-read',   '10 Books Read',     'You have read 10 books. Double digits!',                                          'books',           50,  false, 'reading'),
( 3, 'genre-explorer',   'Genre Explorer',    'Checked out books from at least 5 different genres. Variety is the spice of life!', 'compass',         30,  false, 'reading'),
( 4, 'night-owl',        'Night Owl',         'Returned a book fashionably late. We still love you.',                             'moon',            5,   true,  'humor'),
( 5, 'book-club-joiner', 'Book Club Joiner',  'Joined a book club at the library. Reading is better together.',                   'users',           20,  false, 'social'),
( 6, 'summer-reader',    'Summer Reader',     'Completed the Summer Reading Challenge. You beat the heat with books!',             'sun',            100,  false, 'programs'),
( 7, 'hundred-pages',    '100 Pages',         'Read 100 pages total. Every page counts.',                                         'file-text',       15,  false, 'reading'),
( 8, 'storytimer',       'Storytimer',        'Attended a Storytime session. The best stories are shared out loud.',               'mic',             15,  false, 'events'),
( 9, 'digital-explorer', 'Digital Explorer',  'Checked out a digital resource. The future is now!',                                'tablet',          20,  false, 'digital'),
(10, 'community-helper', 'Community Helper',  'Volunteered at the library or helped with a community event. You rock.',            'heart-handshake', 25,  false, 'community');

SELECT setval('achievements_id_seq', 10);

-- =============================================================================
-- USER_ACHIEVEMENTS (~22)
-- =============================================================================
-- Achievements earned by patrons 16-50.

INSERT INTO user_achievements (id, user_id, achievement_id, earned_at) VALUES
( 1, 16, 1, '2025-09-15 10:30:00-04'),  -- First Checkout
( 2, 16, 2, '2026-02-20 14:00:00-05'),  -- 10 Books Read
( 3, 16, 7, '2025-10-01 11:00:00-04'),  -- 100 Pages
( 4, 17, 1, '2025-10-05 09:15:00-04'),  -- First Checkout
( 5, 17, 3, '2026-01-18 16:00:00-05'),  -- Genre Explorer
( 6, 18, 1, '2025-11-01 10:00:00-04'),  -- First Checkout
( 7, 18, 7, '2025-11-20 14:30:00-05'),  -- 100 Pages
( 8, 18, 8, '2026-01-10 10:30:00-05'),  -- Storytimer
( 9, 20, 1, '2025-09-10 09:00:00-04'),  -- First Checkout
(10, 20, 2, '2026-03-15 11:00:00-04'),  -- 10 Books Read
(11, 20, 3, '2026-04-01 15:00:00-04'),  -- Genre Explorer
(12, 20, 5, '2026-02-01 18:00:00-05'),  -- Book Club Joiner
(13, 25, 1, '2025-09-20 10:00:00-04'),  -- First Checkout
(14, 25, 9, '2026-01-05 13:00:00-05'),  -- Digital Explorer
(15, 30, 1, '2025-10-15 11:30:00-04'),  -- First Checkout
(16, 30, 10,'2026-03-22 09:00:00-04'),  -- Community Helper
(17, 35, 1, '2025-11-10 14:00:00-05'),  -- First Checkout
(18, 35, 7, '2025-12-01 16:00:00-05'),  -- 100 Pages
(19, 40, 1, '2026-01-15 10:00:00-05'),  -- First Checkout
(20, 40, 4, '2026-04-10 09:30:00-04'),  -- Night Owl (late return)
(21, 45, 1, '2025-12-05 11:00:00-05'),  -- First Checkout
(22, 50, 1, '2025-10-20 15:00:00-04');  -- First Checkout

SELECT setval('user_achievements_id_seq', 22);

-- =============================================================================
-- LEADERBOARDS (3)
-- =============================================================================
-- Monthly Reading, Summer Challenge, All-Time Pages.

INSERT INTO leaderboards (id, name, description, leaderboard_type, period, program_id, branch_id, metric, period_start, period_end, is_active, is_public, min_entries_to_rank, show_top_n, created_by_id) VALUES
(1, 'Monthly Reading Stars',
   'Top readers each month by books completed. Keep turning those pages!',
   'competitive', 'monthly', NULL, 1,
   'books_read', '2026-04-01', '2026-04-30',
   true, true, 1, 10, 1),

(2, 'Summer Reading Challenge 2026',
   'Who can read the most books this summer? Sign up and find out!',
   'challenge', 'seasonal', 1, 1,
   'books_read', '2026-06-01', '2026-08-31',
   true, true, 3, 20, 1),

(3, 'All-Time Pages Read',
   'Lifetime pages read across all programs. The long game.',
   'cumulative', 'all_time', NULL, 1,
   'pages_read', '2025-01-01', '2030-12-31',
   true, true, 1, 25, 2);

SELECT setval('leaderboards_id_seq', 3);

-- =============================================================================
-- LEADERBOARD_ENTRIES (~15)
-- =============================================================================
-- Patron entries on the three leaderboards.

INSERT INTO leaderboard_entries (id, leaderboard_id, user_id, rank, score, percentile, is_tied, is_new_entry, previous_rank, rank_change, is_top_10, is_top_50, is_top_100, is_champion, entries_count, last_entry_at) VALUES
-- Monthly Reading Stars (leaderboard 1) -- April 2026
( 1, 1, 20, 1,  6, 95, false, false, 2,  1, true, true, true, true,   6, '2026-04-20 19:00:00-04'),
( 2, 1, 16, 2,  5, 88, false, false, 1, -1, true, true, true, false,  5, '2026-04-18 20:00:00-04'),
( 3, 1, 17, 3,  4, 80, false, false, 3,  0, true, true, true, false,  4, '2026-04-19 14:00:00-04'),
( 4, 1, 35, 4,  3, 70, false, true,  NULL, NULL, true, true, true, false, 3, '2026-04-21 11:00:00-04'),
( 5, 1, 25, 5,  3, 70, true,  false, 4, -1, true, true, true, false,  3, '2026-04-15 16:30:00-04'),

-- All-Time Pages Read (leaderboard 3)
( 6, 3, 20,  1, 4200, 99, false, false, 1, 0, true, true, true, true,  42, '2026-04-20 19:00:00-04'),
( 7, 3, 16,  2, 3800, 95, false, false, 2, 0, true, true, true, false, 38, '2026-04-18 20:00:00-04'),
( 8, 3, 17,  3, 3100, 90, false, false, 4, 1, true, true, true, false, 31, '2026-04-19 14:00:00-04'),
( 9, 3, 50,  4, 2900, 85, false, false, 3,-1, true, true, true, false, 29, '2026-04-17 15:00:00-04'),
(10, 3, 25,  5, 2400, 80, false, false, 5, 0, true, true, true, false, 24, '2026-04-15 16:30:00-04'),
(11, 3, 30,  6, 2100, 75, false, false, 6, 0, true, true, true, false, 21, '2026-04-14 10:00:00-04'),
(12, 3, 35,  7, 1800, 70, false, false, 7, 0, true, true, true, false, 18, '2026-04-13 11:00:00-04'),
(13, 3, 40,  8, 1500, 65, false, false, 8, 0, true, true, true, false, 15, '2026-04-12 14:00:00-04'),
(14, 3, 45,  9, 1200, 60, false, true,  NULL, NULL, true, true, true, false, 12, '2026-04-10 16:00:00-04'),
(15, 3, 18, 10,  900, 55, false, false, 9,-1, true, true, true, false,  9, '2026-04-08 13:00:00-04');

SELECT setval('leaderboard_entries_id_seq', 15);

-- =============================================================================
-- READING_GOALS (10)
-- =============================================================================
-- Patrons setting annual book targets.

INSERT INTO reading_goals (id, user_id, year, target_books) VALUES
( 1, 16, 2026, 24),   -- 2 books per month
( 2, 17, 2026, 12),   -- 1 book per month
( 3, 18, 2026, 30),   -- ambitious reader
( 4, 20, 2026, 36),   -- 3 per month, power reader
( 5, 25, 2026, 20),   -- solid goal
( 6, 30, 2026, 15),   -- casual but committed
( 7, 35, 2026, 12),   -- 1 per month
( 8, 40, 2026, 10),   -- easing in
( 9, 45, 2026,  6),   -- every two months
(10, 50, 2026, 52);   -- one per week, the overachiever

SELECT setval('reading_goals_id_seq', 10);

-- =============================================================================
-- READING_MILESTONES (8)
-- =============================================================================
-- Milestone definitions earned by patrons.
-- milestone_type + milestone_key unique per user.

INSERT INTO reading_milestones (id, user_id, milestone_type, milestone_key, title, description, earned_at, dismissed) VALUES
( 1, 16, 'books_read', 'books_5',   '5 Books Read',   'You have finished 5 books. Keep it up!',                 '2025-12-10 14:00:00-05', false),
( 2, 16, 'books_read', 'books_10',  '10 Books Read',  'Double digits! You are on a roll.',                      '2026-02-20 14:00:00-05', false),
( 3, 20, 'books_read', 'books_5',   '5 Books Read',   'You have finished 5 books. Keep it up!',                 '2025-11-15 10:00:00-05', true),
( 4, 20, 'books_read', 'books_10',  '10 Books Read',  'Double digits! You are on a roll.',                      '2026-01-20 11:00:00-05', true),
( 5, 20, 'books_read', 'books_25',  '25 Books Read',  'Twenty-five books down. You are a reading machine.',     '2026-03-15 11:00:00-04', false),
( 6, 17, 'books_read', 'books_5',   '5 Books Read',   'You have finished 5 books. Keep it up!',                 '2026-01-05 16:00:00-05', false),
( 7, 50, 'books_read', 'books_5',   '5 Books Read',   'You have finished 5 books. Keep it up!',                 '2025-11-30 13:00:00-05', true),
( 8, 50, 'books_read', 'books_10',  '10 Books Read',  'Double digits! You are on a roll.',                      '2026-02-10 15:00:00-05', false);

SELECT setval('reading_milestones_id_seq', 8);

-- =============================================================================
-- READING_ACHIEVEMENTS (~15)
-- =============================================================================
-- Program-specific badges earned by patrons.
-- program_id references reading_programs (1=Summer, 2=Year-Round, 3=School).

INSERT INTO reading_achievements (id, user_id, program_id, badge_id, badge_name, badge_description, unlocked_at) VALUES
-- Year-Round Reading Club (program 2) badges
( 1, 25, 2, 'yr-250-min',   '250 Minute Mark',    'Logged 250 reading minutes in the Year-Round Club.',              '2026-02-15 10:00:00-05'),
( 2, 25, 2, 'yr-500-min',   '500 Minute Mark',    'Halfway to 1,000 minutes. You are cruising!',                     '2026-03-20 14:00:00-04'),
( 3, 40, 2, 'yr-250-min',   '250 Minute Mark',    'Logged 250 reading minutes in the Year-Round Club.',              '2026-03-01 11:00:00-05'),
( 4, 16, 2, 'yr-250-min',   '250 Minute Mark',    'Logged 250 reading minutes in the Year-Round Club.',              '2026-02-01 10:00:00-05'),
( 5, 16, 2, 'yr-500-min',   '500 Minute Mark',    'Halfway to 1,000 minutes. You are cruising!',                     '2026-03-10 14:00:00-04'),
( 6, 16, 2, 'yr-750-min',   '750 Minute Mark',    'Three-quarters of the way there. The finish line is in sight!',   '2026-04-05 16:00:00-04'),
( 7, 20, 2, 'yr-250-min',   '250 Minute Mark',    'Logged 250 reading minutes in the Year-Round Club.',              '2026-01-28 09:00:00-05'),
( 8, 20, 2, 'yr-500-min',   '500 Minute Mark',    'Halfway to 1,000 minutes. You are cruising!',                     '2026-02-25 11:00:00-05'),
( 9, 20, 2, 'yr-750-min',   '750 Minute Mark',    'Three-quarters of the way there. The finish line is in sight!',   '2026-03-22 15:00:00-04'),
(10, 20, 2, 'yr-1000-min',  '1,000 Minute Master','One thousand minutes of reading. You are legendary.',             '2026-04-12 10:00:00-04'),

-- School Reading Partners (program 3) badges
(11, 204, 3, 'school-5-books',  '5 Books with a Buddy',  'Read 5 books with your reading partner.',                  '2025-11-15 14:30:00-05'),
(12, 205, 3, 'school-5-books',  '5 Books with a Buddy',  'Read 5 books with your reading partner.',                  '2025-12-01 14:30:00-05'),
(13, 206, 3, 'school-5-books',  '5 Books with a Buddy',  'Read 5 books with your reading partner.',                  '2026-01-20 14:30:00-05'),
(14, 204, 3, 'school-10-books', '10 Books with a Buddy', 'Ten books read together. What a team!',                    '2026-03-01 14:30:00-05'),
(15, 207, 3, 'school-5-books',  '5 Books with a Buddy',  'Read 5 books with your reading partner.',                  '2026-02-10 14:30:00-05');

SELECT setval('reading_achievements_id_seq', 15);

-- =============================================================================
-- READING_STATS (~20)
-- =============================================================================
-- Aggregate reading statistics per patron.

INSERT INTO reading_stats (id, user_id, current_streak, longest_streak, last_log_date, total_approved_minutes, total_submissions, unique_books, notes_written, xp) VALUES
( 1, 16,  5,  12, '2026-04-20', 1850, 38, 22, 10, 320),
( 2, 17,  3,   8, '2026-04-19',  920, 20, 14,  6, 180),
( 3, 18,  2,   6, '2026-04-15',  680, 15, 10,  4, 140),
( 4, 20,  8,  15, '2026-04-22', 2400, 52, 30, 15, 510),
( 5, 22,  0,   4, '2026-03-28',  350,  8,  6,  2,  70),
( 6, 25,  4,  10, '2026-04-18', 1200, 28, 18,  8, 250),
( 7, 28,  1,   3, '2026-04-10',  280,  7,  5,  1,  55),
( 8, 30,  3,   7, '2026-04-16',  890, 19, 13,  5, 175),
( 9, 33,  0,   2, '2026-03-15',  190,  5,  4,  0,  35),
(10, 35,  2,   5, '2026-04-14',  620, 14,  9,  3, 120),
(11, 38,  1,   4, '2026-04-08',  410, 10,  7,  2,  85),
(12, 40,  0,   6, '2026-04-05',  550, 12,  8,  4, 105),
(13, 42,  1,   3, '2026-04-12',  310,  7,  5,  1,  60),
(14, 45,  2,   5, '2026-04-17',  480, 11,  7,  3,  95),
(15, 48,  0,   2, '2026-03-20',  160,  4,  3,  0,  30),
(16, 50,  6,  14, '2026-04-21', 2100, 45, 28, 12, 450),
(17, 204, 1,   3, '2026-04-10',  250,  8,  7,  2,  65),
(18, 205, 2,   4, '2026-04-15',  310, 10,  8,  3,  80),
(19, 206, 0,   2, '2026-03-25',  180,  6,  5,  1,  40),
(20, 207, 1,   3, '2026-04-05',  220,  7,  6,  2,  55);

SELECT setval('reading_stats_id_seq', 20);

-- =============================================================================
-- READING_PROGRESS (~15)
-- =============================================================================
-- Current progress on books being read. catalog_item_id 1-100.

INSERT INTO reading_progress (id, user_id, catalog_item_id, current_page, total_pages, percent, note, logged_at) VALUES
( 1, 16,  1, 180, 320, 56, 'Really picking up after the slow start.',           '2026-04-20 21:00:00-04'),
( 2, 16,  5, 290, 290,100, NULL,                                                '2026-04-18 22:00:00-04'),
( 3, 17,  3, 120, 400, 30, 'Dense but rewarding.',                              '2026-04-19 20:30:00-04'),
( 4, 18, 10,  85, 250, 34, NULL,                                                '2026-04-15 19:00:00-04'),
( 5, 20,  7, 410, 410,100, 'Finished! One of my favorites this year.',          '2026-04-22 14:00:00-04'),
( 6, 20, 15,  60, 280, 21, 'Just started, hooked already.',                     '2026-04-22 21:00:00-04'),
( 7, 25, 22, 200, 350, 57, NULL,                                                '2026-04-18 18:00:00-04'),
( 8, 30, 30, 150, 300, 50, 'Halfway through. Saving the rest for the weekend.', '2026-04-16 20:00:00-04'),
( 9, 35, 42,  75, 220, 34, NULL,                                                '2026-04-14 19:30:00-04'),
(10, 40, 55, 310, 310,100, 'Done. Eh, it was okay.',                            '2026-04-05 17:00:00-04'),
(11, 50, 12, 250, 380, 66, 'Cannot put this one down.',                         '2026-04-21 22:00:00-04'),
(12, 50, 18, 180, 180,100, NULL,                                                '2026-04-19 16:00:00-04'),
(13, 204, 80,  45, 120, 38, 'The pictures are so cool!',                        '2026-04-10 16:00:00-04'),
(14, 205, 82,  90,  90,100, 'Finished it in one sitting!',                      '2026-04-15 15:30:00-04'),
(15, 207, 85,  30, 150, 20, NULL,                                               '2026-04-05 16:00:00-04');

SELECT setval('reading_progress_id_seq', 15);

-- =============================================================================
-- COLLECTIBLE_CARDS (8)
-- =============================================================================
-- Library-themed collectible cards earned by patrons.
-- ebook_id references indie_ebooks (1-6). Cards are tied to ebooks in the
-- schema but themed as fun library collectibles.

INSERT INTO collectible_cards (id, ebook_id, owner_id, order_id, serial_number, edition, is_signed, signed_at, print_count, cached_title, cached_author_name, cached_cover_url, qr_url, issued_at) VALUES
( 1, 1, 20, 1, 'LSC-2026-0001', 'standard'::card_edition, false, NULL, 1,
  'Ernie the Library Cat',      'Little Schitt Creek Library', NULL, NULL, '2026-01-15 10:00:00-05'),
( 2, 2, 16, 2, 'LSC-2026-0002', 'standard'::card_edition, false, NULL, 1,
  'Betty the Librarian',        'Little Schitt Creek Library', NULL, NULL, '2026-01-20 11:00:00-05'),
( 3, 3, 17, 3, 'LSC-2026-0003', 'limited'::card_edition,  false, NULL, 1,
  'The Book Dragon',            'Little Schitt Creek Library', NULL, NULL, '2026-02-01 10:00:00-05'),
( 4, 4, 25, 4, 'LSC-2026-0004', 'standard'::card_edition, false, NULL, 1,
  'Dewey the Decimal Wizard',   'Little Schitt Creek Library', NULL, NULL, '2026-02-14 14:00:00-05'),
( 5, 5, 50, 5, 'LSC-2026-0005', 'limited'::card_edition,  false, NULL, 1,
  'The Overdue Avenger',        'Little Schitt Creek Library', NULL, NULL, '2026-03-01 10:00:00-05'),
( 6, 6, 30, 6, 'LSC-2026-0006', 'standard'::card_edition, false, NULL, 1,
  'Storytime Steve',            'Little Schitt Creek Library', NULL, NULL, '2026-03-10 11:00:00-04'),
( 7, 1, 204, NULL, 'LSC-2026-0007', 'standard'::card_edition, false, NULL, 1,
  'Ernie the Library Cat',      'Little Schitt Creek Library', NULL, NULL, '2026-03-15 15:00:00-04'),
( 8, 2, 205, NULL, 'LSC-2026-0008', 'founders'::card_edition, true, '2026-04-01 10:00:00-04', 1,
  'Betty the Librarian',        'Little Schitt Creek Library', NULL, NULL, '2026-04-01 10:00:00-04');

SELECT setval('collectible_cards_id_seq', 8);

COMMIT;
