-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- 08_patron_engagement.sql
-- Demo seed: reviews, favorites, reading statuses, staff picks, reading lists
-- Depends on: 02_users.sql (users), 03_catalog.sql (catalog_items)

BEGIN;

-- ============================================================================
-- REVIEWS (15)
-- ============================================================================

INSERT INTO reviews (
    user_id, catalog_item_id, rating, title, body,
    is_staff_review, is_published, created_at, updated_at
) VALUES

-- Staff reviews
(1, 1, 5, 'A cozy gem', 'Holloway nails the small-town mystery vibe. Perfect for a rainy afternoon.',
 true, true, '2026-01-15 10:00:00-05', '2026-01-15 10:00:00-05'),

(1, 26, 4, 'Quietly powerful', 'Literary fiction that earns its emotional weight without melodrama.',
 true, true, '2026-02-03 14:30:00-05', '2026-02-03 14:30:00-05'),

(9, 51, 5, 'Kids love this one', 'We can barely keep it on the shelf. The illustrations are gorgeous.',
 true, true, '2026-01-20 09:15:00-05', '2026-01-20 09:15:00-05'),

(10, 56, 4, 'Perfect for reluctant readers', 'Graphic novel format makes this accessible. Teens devour it.',
 true, true, '2026-02-10 11:00:00-05', '2026-02-10 11:00:00-05'),

-- Patron reviews
(20, 3, 5, 'Could not put it down', 'Read it in one sitting. The twist at the end got me.',
 false, true, '2026-02-15 19:45:00-05', '2026-02-15 19:45:00-05'),

(25, 6, 4, 'Great sci-fi', 'Solid worldbuilding and the characters feel real. Looking forward to the sequel.',
 false, true, '2026-01-28 20:30:00-05', '2026-01-28 20:30:00-05'),

(30, 11, 3, 'Good but slow start', 'Takes about 80 pages to get going but finishes strong.',
 false, true, '2026-03-01 16:00:00-05', '2026-03-01 16:00:00-05'),

(35, 16, 5, 'My new favorite', 'Beautiful writing. I highlighted half the book.',
 false, true, '2026-03-10 21:15:00-05', '2026-03-10 21:15:00-05'),

(40, 21, 4, 'Learned so much', 'Accessible nonfiction that does not talk down to you.',
 false, true, '2026-02-20 08:00:00-05', '2026-02-20 08:00:00-05'),

(45, 31, 3, NULL, 'Decent read. Not my usual genre but I liked it okay.',
 false, true, '2026-03-15 12:30:00-05', '2026-03-15 12:30:00-05'),

(50, 36, 5, 'Outstanding documentary', 'Everyone should watch this. Eye-opening and well produced.',
 false, true, '2026-01-10 18:00:00-05', '2026-01-10 18:00:00-05'),

(55, 41, 4, 'Fun family movie night', 'We watched it twice in one weekend. The kids loved it.',
 false, true, '2026-03-05 20:00:00-05', '2026-03-05 20:00:00-05'),

-- Unpublished/flagged reviews
(60, 46, 1, 'Terrible', 'Worst thing I ever read. Total waste of time.',
 false, false, '2026-03-18 22:00:00-05', '2026-03-18 22:00:00-05'),

(65, 2, 2, NULL, 'Meh. Overhyped.',
 false, false, '2026-02-25 15:00:00-05', '2026-02-25 15:00:00-05'),

(70, 7, 5, 'Life changing', 'This book changed how I think about everything. A must read for all ages.',
 false, true, '2026-03-22 10:30:00-05', '2026-03-22 10:30:00-05');


-- ============================================================================
-- FAVORITES (25)
-- ============================================================================

INSERT INTO favorites (
    user_id, catalog_item_id, created_at, updated_at
) VALUES
(20, 1, '2026-01-10 08:00:00-05', '2026-01-10 08:00:00-05'),
(20, 6, '2026-01-12 09:30:00-05', '2026-01-12 09:30:00-05'),
(20, 26, '2026-02-01 14:00:00-05', '2026-02-01 14:00:00-05'),
(25, 3, '2026-01-15 11:00:00-05', '2026-01-15 11:00:00-05'),
(25, 11, '2026-01-20 16:45:00-05', '2026-01-20 16:45:00-05'),
(30, 1, '2026-01-22 10:15:00-05', '2026-01-22 10:15:00-05'),
(30, 16, '2026-02-05 13:30:00-05', '2026-02-05 13:30:00-05'),
(30, 36, '2026-02-10 19:00:00-05', '2026-02-10 19:00:00-05'),
(35, 21, '2026-02-15 08:45:00-05', '2026-02-15 08:45:00-05'),
(35, 31, '2026-02-18 12:00:00-05', '2026-02-18 12:00:00-05'),
(40, 6, '2026-02-20 15:30:00-05', '2026-02-20 15:30:00-05'),
(40, 41, '2026-02-22 20:15:00-05', '2026-02-22 20:15:00-05'),
(45, 2, '2026-01-08 09:00:00-05', '2026-01-08 09:00:00-05'),
(45, 7, '2026-01-25 17:00:00-05', '2026-01-25 17:00:00-05'),
(50, 11, '2026-02-28 11:30:00-05', '2026-02-28 11:30:00-05'),
(50, 46, '2026-03-02 14:45:00-05', '2026-03-02 14:45:00-05'),
(55, 3, '2026-03-05 10:00:00-05', '2026-03-05 10:00:00-05'),
(55, 16, '2026-03-08 16:30:00-05', '2026-03-08 16:30:00-05'),
(60, 26, '2026-03-10 08:30:00-05', '2026-03-10 08:30:00-05'),
(60, 51, '2026-03-12 13:00:00-05', '2026-03-12 13:00:00-05'),
(65, 1, '2026-03-15 09:45:00-05', '2026-03-15 09:45:00-05'),
(65, 36, '2026-03-18 18:30:00-05', '2026-03-18 18:30:00-05'),
(70, 7, '2026-03-20 11:15:00-05', '2026-03-20 11:15:00-05'),
(211, 51, '2026-03-22 15:00:00-05', '2026-03-22 15:00:00-05'),
(212, 56, '2026-03-25 10:30:00-05', '2026-03-25 10:30:00-05');


-- ============================================================================
-- READING STATUSES (25)
-- ============================================================================

INSERT INTO reading_statuses (
    user_id, catalog_item_id, status, started_at, finished_at,
    private_notes, personal_tags, created_at, updated_at
) VALUES

-- want_to_read
(20, 7, 'want_to_read'::shelfstatus, NULL, NULL,
 NULL, '[]'::json, '2026-01-05 10:00:00-05', '2026-01-05 10:00:00-05'),
(25, 16, 'want_to_read'::shelfstatus, NULL, NULL,
 'Recommended by book club', '["book-club"]'::json, '2026-01-10 14:00:00-05', '2026-01-10 14:00:00-05'),
(30, 26, 'want_to_read'::shelfstatus, NULL, NULL,
 NULL, '[]'::json, '2026-02-01 09:00:00-05', '2026-02-01 09:00:00-05'),
(35, 2, 'want_to_read'::shelfstatus, NULL, NULL,
 'Saw this on the new arrivals shelf', '["to-read"]'::json, '2026-02-15 11:30:00-05', '2026-02-15 11:30:00-05'),
(40, 31, 'want_to_read'::shelfstatus, NULL, NULL,
 NULL, '[]'::json, '2026-03-01 08:45:00-05', '2026-03-01 08:45:00-05'),
(50, 3, 'want_to_read'::shelfstatus, NULL, NULL,
 NULL, '["mystery"]'::json, '2026-03-10 16:00:00-05', '2026-03-10 16:00:00-05'),

-- currently_reading
(20, 1, 'currently_reading'::shelfstatus, '2026-03-01 08:00:00-05', NULL,
 'On chapter 12', '["reading-now"]'::json, '2026-01-10 08:00:00-05', '2026-03-01 08:00:00-05'),
(25, 6, 'currently_reading'::shelfstatus, '2026-03-15 19:00:00-05', NULL,
 NULL, '[]'::json, '2026-03-15 19:00:00-05', '2026-03-15 19:00:00-05'),
(45, 11, 'currently_reading'::shelfstatus, '2026-03-20 10:00:00-05', NULL,
 'Slow start but picking up', '[]'::json, '2026-03-20 10:00:00-05', '2026-03-20 10:00:00-05'),
(55, 21, 'currently_reading'::shelfstatus, '2026-03-22 14:30:00-05', NULL,
 NULL, '["nonfiction"]'::json, '2026-03-22 14:30:00-05', '2026-03-22 14:30:00-05'),

-- finished
(20, 3, 'finished'::shelfstatus, '2026-01-05 08:00:00-05', '2026-01-20 22:00:00-05',
 'Loved the ending', '["mystery", "favorites"]'::json, '2026-01-05 08:00:00-05', '2026-01-20 22:00:00-05'),
(25, 1, 'finished'::shelfstatus, '2025-12-10 09:00:00-05', '2025-12-28 21:00:00-05',
 NULL, '[]'::json, '2025-12-10 09:00:00-05', '2025-12-28 21:00:00-05'),
(30, 6, 'finished'::shelfstatus, '2026-01-15 10:00:00-05', '2026-02-05 20:30:00-05',
 'Great sci-fi', '["sci-fi", "finished"]'::json, '2026-01-15 10:00:00-05', '2026-02-05 20:30:00-05'),
(35, 16, 'finished'::shelfstatus, '2026-02-01 08:00:00-05', '2026-02-20 19:00:00-05',
 NULL, '["favorites"]'::json, '2026-02-01 08:00:00-05', '2026-02-20 19:00:00-05'),
(40, 21, 'finished'::shelfstatus, '2026-01-20 10:00:00-05', '2026-02-15 16:00:00-05',
 'Lots of useful info', '["nonfiction"]'::json, '2026-01-20 10:00:00-05', '2026-02-15 16:00:00-05'),
(50, 36, 'finished'::shelfstatus, '2026-01-10 18:00:00-05', '2026-01-10 20:00:00-05',
 'Watched in one sitting', '[]'::json, '2026-01-10 18:00:00-05', '2026-01-10 20:00:00-05'),
(55, 41, 'finished'::shelfstatus, '2026-02-28 19:00:00-05', '2026-02-28 21:30:00-05',
 NULL, '[]'::json, '2026-02-28 19:00:00-05', '2026-02-28 21:30:00-05'),
(65, 11, 'finished'::shelfstatus, '2026-03-01 10:00:00-05', '2026-03-18 22:00:00-05',
 NULL, '["slow-burn"]'::json, '2026-03-01 10:00:00-05', '2026-03-18 22:00:00-05'),

-- did_not_finish
(60, 46, 'did_not_finish'::shelfstatus, '2026-03-01 08:00:00-05', NULL,
 'Lost interest around page 50', '[]'::json, '2026-03-01 08:00:00-05', '2026-03-18 22:00:00-05'),
(70, 31, 'did_not_finish'::shelfstatus, '2026-02-10 10:00:00-05', NULL,
 'Not for me', '[]'::json, '2026-02-10 10:00:00-05', '2026-02-25 15:00:00-05'),

-- on_hold
(45, 2, 'on_hold'::shelfstatus, '2026-02-05 09:00:00-05', NULL,
 'Will come back to this after book club', '["on-hold"]'::json, '2026-02-05 09:00:00-05', '2026-03-01 12:00:00-05'),

-- More finished to round out
(70, 1, 'finished'::shelfstatus, '2026-01-08 08:00:00-05', '2026-01-25 21:00:00-05',
 NULL, '[]'::json, '2026-01-08 08:00:00-05', '2026-01-25 21:00:00-05'),
(60, 7, 'finished'::shelfstatus, '2026-02-01 10:00:00-05', '2026-02-18 19:30:00-05',
 'Better than expected', '[]'::json, '2026-02-01 10:00:00-05', '2026-02-18 19:30:00-05'),

-- Children reading
(211, 51, 'finished'::shelfstatus, '2026-03-01 15:00:00-05', '2026-03-05 15:00:00-05',
 NULL, '["picture-book"]'::json, '2026-03-01 15:00:00-05', '2026-03-05 15:00:00-05'),
(212, 56, 'currently_reading'::shelfstatus, '2026-03-20 16:00:00-05', NULL,
 NULL, '["graphic-novel"]'::json, '2026-03-20 16:00:00-05', '2026-03-20 16:00:00-05');


-- ============================================================================
-- STAFF PICKS LISTS (3)
-- ============================================================================

INSERT INTO staff_picks_lists (
    id, title, description, created_by_id, is_active, display_order,
    created_at, updated_at
) VALUES
(1, 'Marlene''s Summer Picks', 'Director Marlene''s favorite reads for the season.',
 1, true, 1, '2026-03-01 10:00:00-05', '2026-03-01 10:00:00-05'),
(2, 'Children''s Favorites', 'Our young patrons'' most-loved titles this quarter.',
 9, true, 2, '2026-03-05 09:00:00-05', '2026-03-05 09:00:00-05'),
(3, 'Teen Must-Reads', 'Titles our teen patrons cannot stop talking about.',
 10, true, 3, '2026-03-10 11:00:00-05', '2026-03-10 11:00:00-05');

SELECT setval('staff_picks_lists_id_seq', 3);


-- ============================================================================
-- STAFF PICKS ITEMS (14)
-- ============================================================================

INSERT INTO staff_picks_items (
    list_id, catalog_item_id, staff_notes, mood_slug, display_order,
    added_at, added_by_id
) VALUES

-- Marlene's Summer Picks (5 items)
(1, 1, 'The mystery that started it all for me this year.', 'cozy', 1,
 '2026-03-01 10:15:00-05', 1),
(1, 6, 'Ambitious sci-fi that delivers on every promise.', 'adventurous', 2,
 '2026-03-01 10:20:00-05', 1),
(1, 16, 'Gorgeous prose. Take your time with this one.', 'reflective', 3,
 '2026-03-01 10:25:00-05', 1),
(1, 26, 'Literary fiction at its finest.', 'thoughtful', 4,
 '2026-03-01 10:30:00-05', 1),
(1, 21, 'Nonfiction that reads like a novel.', 'curious', 5,
 '2026-03-01 10:35:00-05', 1),

-- Children's Favorites (5 items)
(2, 51, 'Read-aloud gold. Parents love it too.', 'joyful', 1,
 '2026-03-05 09:15:00-05', 9),
(2, 52, 'Bright illustrations and a heartwarming story.', 'warm', 2,
 '2026-03-05 09:20:00-05', 9),
(2, 53, 'Perfect for early readers building confidence.', 'encouraging', 3,
 '2026-03-05 09:25:00-05', 9),
(2, 54, 'A classroom staple that never gets old.', 'classic', 4,
 '2026-03-05 09:30:00-05', 9),
(2, 55, 'Silly enough to get giggles, smart enough to teach.', 'playful', 5,
 '2026-03-05 09:35:00-05', 9),

-- Teen Must-Reads (4 items)
(3, 56, 'The graphic novel teens keep asking about.', 'gripping', 1,
 '2026-03-10 11:15:00-05', 10),
(3, 57, 'Fantasy with real emotional depth.', 'epic', 2,
 '2026-03-10 11:20:00-05', 10),
(3, 58, 'Contemporary fiction that speaks to this generation.', 'relatable', 3,
 '2026-03-10 11:25:00-05', 10),
(3, 7, 'Crossover pick. Teens and adults both love this.', 'thought-provoking', 4,
 '2026-03-10 11:30:00-05', 10);


-- ============================================================================
-- READING LISTS (6 patron-created)
-- ============================================================================

INSERT INTO reading_lists (
    id, user_id, name, description, is_public, share_token, share_count,
    created_at, updated_at
) VALUES
(1, 20, 'My Book Club Reads', 'Titles from our monthly book club meetings.',
 true, 'abc123bookclub', 3, '2026-01-05 10:00:00-05', '2026-03-15 10:00:00-05'),
(2, 25, 'Beach Reads', 'Light and fun for summer vacation.',
 true, 'beach2026reads', 1, '2026-02-01 14:00:00-05', '2026-03-01 14:00:00-05'),
(3, 30, 'For Dad', 'Gift ideas and recommendations for my father.',
 false, NULL, 0, '2026-02-10 09:00:00-05', '2026-03-05 09:00:00-05'),
(4, 35, 'Rainy Day Stack', 'Comfort reads for when the weather is terrible.',
 true, 'rainystack2026', 2, '2026-01-20 16:00:00-05', '2026-03-20 16:00:00-05'),
(5, 40, 'Nonfiction Deep Dives', 'Serious nonfiction I want to work through.',
 true, 'nfdeep40', 0, '2026-03-01 08:00:00-05', '2026-03-15 08:00:00-05'),
(6, 211, 'My Favorites', 'Books I really really liked.',
 false, NULL, 0, '2026-03-10 15:00:00-05', '2026-03-22 15:00:00-05');

SELECT setval('reading_lists_id_seq', 6);


-- ============================================================================
-- LIST ITEMS (18)
-- ============================================================================

INSERT INTO list_items (
    list_id, catalog_item_id, added_at, personal_tags
) VALUES

-- My Book Club Reads (4 items)
(1, 1, '2026-01-05 10:15:00-05', '["january"]'::json),
(1, 3, '2026-02-01 10:00:00-05', '["february"]'::json),
(1, 11, '2026-03-01 10:00:00-05', '["march"]'::json),
(1, 16, '2026-03-15 10:00:00-05', '["april-pick"]'::json),

-- Beach Reads (3 items)
(2, 1, '2026-02-01 14:15:00-05', '["cozy"]'::json),
(2, 6, '2026-02-05 09:00:00-05', '["sci-fi"]'::json),
(2, 7, '2026-02-10 11:00:00-05', '[]'::json),

-- For Dad (3 items)
(3, 21, '2026-02-10 09:15:00-05', '["nonfiction"]'::json),
(3, 31, '2026-02-15 12:00:00-05', '[]'::json),
(3, 36, '2026-03-05 09:00:00-05', '["documentary"]'::json),

-- Rainy Day Stack (3 items)
(4, 1, '2026-01-20 16:15:00-05', '["mystery"]'::json),
(4, 16, '2026-02-01 08:00:00-05', '["literary"]'::json),
(4, 26, '2026-02-20 14:00:00-05', '[]'::json),

-- Nonfiction Deep Dives (3 items)
(5, 21, '2026-03-01 08:15:00-05', '["priority"]'::json),
(5, 22, '2026-03-05 10:00:00-05', '[]'::json),
(5, 23, '2026-03-10 14:00:00-05', '["science"]'::json),

-- My Favorites - child list (2 items)
(6, 51, '2026-03-10 15:15:00-05', '["picture-book"]'::json),
(6, 56, '2026-03-22 15:00:00-05', '["graphic-novel"]'::json);


COMMIT;
