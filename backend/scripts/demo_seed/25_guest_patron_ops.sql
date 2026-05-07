-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- =============================================================================
-- 25_guest_patron_ops.sql - Guest Passes, Card Applications, Reading History,
--   Patron Preferences, Recent Searches, Donations, Newsletter, Visit Counts
-- =============================================================================
-- Depends on: 02_users (staff 1-15, patrons 16-210)
-- Depends on: 03_catalog (catalog_items 1-100)
-- =============================================================================

BEGIN;

-- Clear existing data (order matters for FK constraints)
TRUNCATE visit_counts, newsletter_subscriptions, donation_records,
         recent_searches, patron_preferences, patron_reading_history,
         library_card_applications, guest_passes RESTART IDENTITY CASCADE;

-- =============================================================================
-- GUEST PASSES (6 rows)
-- =============================================================================
-- Issued by circulation staff (IDs 7-8). Mix of active and expired.

INSERT INTO guest_passes (id, guest_name, guest_email, guest_phone, pass_code,
  max_sessions, sessions_used, max_duration_minutes_per_session,
  issued_at, valid_until, is_active, issued_by_staff_id,
  allowed_computer_types, first_used_at, last_used_at, notes) VALUES

-- Active passes
(1, 'Tom Bridges', 'tom.bridges@gmail.com', '740-555-0192', 'GP-2026-001',
   5, 1, 60,
   '2026-04-21 09:30:00-04', '2026-04-28 09:30:00-04', true, 7,
   ARRAY['public']::varchar[], '2026-04-21 10:00:00-04', '2026-04-21 10:45:00-04',
   'Visiting from Columbus, needs internet access for job applications'),

(2, 'Maria Delgado', NULL, '740-555-0234', 'GP-2026-002',
   3, 0, 120,
   '2026-04-23 14:15:00-04', '2026-04-30 14:15:00-04', true, 8,
   ARRAY['public']::varchar[], NULL, NULL,
   'New to town, considering library card'),

(3, 'Kevin Park', 'kpark88@yahoo.com', NULL, 'GP-2026-003',
   3, 2, 60,
   '2026-04-20 11:00:00-04', '2026-04-27 11:00:00-04', true, 7,
   ARRAY['public']::varchar[], '2026-04-20 11:15:00-04', '2026-04-22 09:30:00-04',
   NULL),

-- Expired passes
(4, 'Ruth Pemberton', 'rpemberton@hotmail.com', '740-555-0178', 'GP-2026-004',
   5, 5, 90,
   '2026-04-05 10:00:00-04', '2026-04-12 10:00:00-04', false, 8,
   ARRAY['public']::varchar[], '2026-04-05 10:30:00-04', '2026-04-11 14:00:00-04',
   'Used all sessions. Applied for card afterward.'),

(5, 'Daniel Yost', NULL, '740-555-0301', 'GP-2026-005',
   3, 1, 60,
   '2026-04-10 13:00:00-04', '2026-04-17 13:00:00-04', false, 7,
   ARRAY['public']::varchar[], '2026-04-10 13:20:00-04', '2026-04-10 14:10:00-04',
   'Passing through, needed to print directions'),

(6, 'Janet Cline', 'janet.cline@gmail.com', '740-555-0445', 'GP-2026-006',
   4, 3, 120,
   '2026-04-08 09:00:00-04', '2026-04-15 09:00:00-04', false, 8,
   ARRAY['public']::varchar[], '2026-04-08 09:15:00-04', '2026-04-14 10:00:00-04',
   'Visiting grandchildren in area');

SELECT setval('guest_passes_id_seq', 6);

-- =============================================================================
-- LIBRARY CARD APPLICATIONS (5 rows)
-- =============================================================================
-- Mix of approved, pending, under_review.

INSERT INTO library_card_applications (id, user_id, first_name, last_name, email,
  phone, date_of_birth, address_line1, address_line2, city, state, zip_code,
  id_type, id_number_last4, status, submitted_at, reviewed_by_id, reviewed_at,
  review_notes, denial_reason, assigned_card_number) VALUES

-- Approved
(1, 200, 'Angela', 'Whitmore', 'a.whitmore@gmail.com',
   '740-555-0612', '1985-06-14 00:00:00-04',
   '412 Elm St', NULL, 'Schitts Creek', 'OH', '43701',
   'drivers_license', '4829', 'approved'::cardapplicationstatus,
   '2026-04-15 10:30:00-04', 7, '2026-04-15 11:00:00-04',
   'Verified address, photo ID matches', NULL, 'LSC-2026-0200'),

(2, 201, 'Derek', 'Hollis', 'derek.hollis@yahoo.com',
   '740-555-0718', '1992-11-03 00:00:00-05',
   '88 Maple Ave', 'Apt B', 'Schitts Creek', 'OH', '43701',
   'state_id', '1157', 'approved'::cardapplicationstatus,
   '2026-04-17 14:00:00-04', 8, '2026-04-17 15:30:00-04',
   'Utility bill provided as proof of address', NULL, 'LSC-2026-0201'),

-- Pending
(3, NULL, 'Tamika', 'Ross', 'tamika.ross@outlook.com',
   '740-555-0833', '2000-03-22 00:00:00-05',
   '1501 County Rd 40', NULL, 'Schitts Creek', 'OH', '43701',
   'drivers_license', '6044', 'pending'::cardapplicationstatus,
   '2026-04-24 09:15:00-04', NULL, NULL,
   NULL, NULL, NULL),

(4, NULL, 'Earl', 'Stump', 'earl.stump@gmail.com',
   NULL, '1958-08-30 00:00:00-04',
   '27 Birch Hollow Rd', NULL, 'Schitts Creek', 'OH', '43701',
   'state_id', '2201', 'pending'::cardapplicationstatus,
   '2026-04-25 08:45:00-04', NULL, NULL,
   NULL, NULL, NULL),

-- Under review
(5, NULL, 'Priya', 'Nair', 'priya.nair@gmail.com',
   '740-555-0955', '1997-01-10 00:00:00-05',
   '305 W Main St', 'Unit 2', 'Schitts Creek', 'OH', '43701',
   'passport', '8812', 'under_review'::cardapplicationstatus,
   '2026-04-22 16:00:00-04', 8, NULL,
   'Address is outside normal service area, checking reciprocal agreement', NULL, NULL);

SELECT setval('library_card_applications_id_seq', 5);

-- =============================================================================
-- BIBFRAME WORKS (20 rows) - needed for patron_reading_history FK
-- =============================================================================
-- Minimal works linked to existing catalog_items for reading history support.

DELETE FROM patron_reading_history;
DELETE FROM bibframe_works WHERE id <= 20;
INSERT INTO bibframe_works (id, title, work_type, language, catalog_item_id) VALUES
( 1, 'The Last Lantern on Birch Street', 'text'::worktype, 'en',  1),
( 2, 'Murder at the Maple Festival',     'text'::worktype, 'en',  2),
( 3, 'A Thief Among the Stacks',         'text'::worktype, 'en',  3),
( 4, 'Cold River Crossing',              'text'::worktype, 'en',  4),
( 5, 'The Quiet Neighbor',               'text'::worktype, 'en',  5),
( 6, 'Wildflower Season',                'text'::worktype, 'en',  6),
( 7, 'Second Chance at Starlight',        'text'::worktype, 'en',  7),
( 8, 'The Bakery on Vine',               'text'::worktype, 'en',  8),
( 9, 'Letters Unsent',                    'text'::worktype, 'en',  9),
(10, 'Harbor Lights',                     'text'::worktype, 'en', 10),
(11, 'The Last Signal',                   'text'::worktype, 'en', 11),
(12, 'Rust and Ruin',                     'text'::worktype, 'en', 12),
(13, 'The Memory Market',                 'text'::worktype, 'en', 13),
(14, 'Orbital Decay',                     'text'::worktype, 'en', 14),
(15, 'Seedbank',                          'text'::worktype, 'en', 15),
(16, 'The Weight of Ordinary Things',     'text'::worktype, 'en', 16),
(17, 'Still Life with Bread Crumbs',      'text'::worktype, 'en', 17),
(18, 'Borderlands of Belonging',          'text'::worktype, 'en', 18),
(19, 'The Glass Hours',                   'text'::worktype, 'en', 19),
(20, 'What the River Carries',            'text'::worktype, 'en', 20);

SELECT setval('bibframe_works_id_seq', 20);

-- =============================================================================
-- PATRON READING HISTORY (20 rows)
-- =============================================================================
-- Links patrons to bibframe_works they have read.

INSERT INTO patron_reading_history (id, user_id, bibframe_work_id,
  started_date, completed_date, is_completed, rating, review,
  favorite, did_not_finish, format_read, source) VALUES

( 1, 16,  1, '2026-03-01 00:00:00-05', '2026-03-10 00:00:00-04', true,  4.5, 'Loved the small-town atmosphere. Reminded me of home.', true,  false, 'print', 'library'),
( 2, 16,  6, '2026-03-15 00:00:00-04', '2026-03-22 00:00:00-04', true,  4.0, NULL, false, false, 'print', 'library'),
( 3, 17,  2, '2026-02-10 00:00:00-05', '2026-02-18 00:00:00-05', true,  5.0, 'Best cozy mystery I have read in years!', true,  false, 'print', 'library'),
( 4, 18,  4, '2026-03-05 00:00:00-05', '2026-03-20 00:00:00-04', true,  3.5, 'Good but slow start.', false, false, 'print', 'library'),
( 5, 19,  5, '2026-04-01 00:00:00-04', NULL,                     false, NULL, NULL, false, false, 'ebook', 'library'),
( 6, 20, 10, '2026-03-20 00:00:00-04', '2026-04-02 00:00:00-04', true,  4.0, NULL, false, false, 'audiobook', 'library'),
( 7, 21,  7, '2026-04-05 00:00:00-04', NULL,                     false, NULL, NULL, false, false, 'print', 'library'),
( 8, 22,  8, '2026-02-28 00:00:00-05', '2026-03-08 00:00:00-05', true,  4.5, 'Sweet story. The baking descriptions made me hungry.', true, false, 'print', 'library'),
( 9, 23, 11, '2026-03-10 00:00:00-04', '2026-03-12 00:00:00-04', true,  3.0, 'Too short for my taste.', false, false, 'print', 'library'),
(10, 24,  3, '2026-04-10 00:00:00-04', NULL,                     false, NULL, NULL, false, true,  'print', 'library'),
(11, 25, 14, '2026-01-15 00:00:00-05', '2026-01-28 00:00:00-05', true,  5.0, 'Incredible world-building. Could not put it down.', true, false, 'print', 'library'),
(12, 26, 12, '2026-02-20 00:00:00-05', '2026-03-05 00:00:00-05', true,  3.5, NULL, false, false, 'ebook', 'library'),
(13, 27, 15, '2026-04-08 00:00:00-04', NULL,                     false, NULL, NULL, false, false, 'print', 'library'),
(14, 28,  9, '2026-03-25 00:00:00-04', '2026-04-05 00:00:00-04', true,  4.0, 'Beautiful and melancholy.', false, false, 'print', 'library'),
(15, 29, 13, '2026-04-01 00:00:00-04', '2026-04-15 00:00:00-04', true,  4.5, NULL, true,  false, 'audiobook', 'library'),
(16, 30, 16, '2026-03-15 00:00:00-04', '2026-03-28 00:00:00-04', true,  3.0, 'Decent but predictable.', false, false, 'print', 'library'),
(17, 31, 17, '2026-04-10 00:00:00-04', NULL,                     false, NULL, NULL, false, false, 'print', 'library'),
(18, 32, 18, '2026-02-01 00:00:00-05', '2026-02-14 00:00:00-05', true,  4.0, 'Eye-opening read about community.', false, false, 'print', 'library'),
(19, 33, 19, '2026-03-01 00:00:00-05', NULL,                     false, NULL, NULL, false, true,  'ebook', 'library'),
(20, 34, 20, '2026-04-12 00:00:00-04', '2026-04-20 00:00:00-04', true,  5.0, 'One of the best books I have ever read. Period.', true, false, 'print', 'library');

SELECT setval('patron_reading_history_id_seq', 20);

-- =============================================================================
-- PATRON PREFERENCES (10 rows)
-- =============================================================================
-- Accessibility and format preferences for patrons.

INSERT INTO patron_preferences (id, patron_id,
  prefers_large_print, prefers_audio_format, prefers_braille,
  handle_fragile_items_with_care, limited_mobility_assistance_needed,
  needs_extra_time_checkout, preference_notes, set_by_id) VALUES

( 1, 16, true,  false, false, false, false, false, 'Prefers large print when available for fiction', 7),
( 2, 20, false, true,  false, false, false, false, 'Listens to audiobooks during commute', NULL),
( 3, 24, true,  true,  false, false, true,  true,  'Uses walker, needs assistance carrying materials to car', 8),
( 4, 30, false, false, false, false, false, false, NULL, NULL),
( 5, 35, false, true,  false, false, false, false, 'Prefers Libby app for audiobooks', NULL),
( 6, 40, false, false, false, true,  false, false, 'Handles rare local history materials frequently', 7),
( 7, 45, true,  false, false, false, false, true,  'Recovering from eye surgery, temporary large print need', 8),
( 8, 50, false, false, true,  false, true,  true,  'Braille reader, guide dog accompanies', 7),
( 9, 55, false, true,  false, false, false, false, NULL, NULL),
(10, 60, false, false, false, false, false, false, 'No special preferences, just wants email reminders', NULL);

SELECT setval('patron_preferences_id_seq', 10);

-- =============================================================================
-- RECENT SEARCHES (15 rows)
-- =============================================================================
-- What patrons searched for in the catalog. Small-town Ohio flavor.

INSERT INTO recent_searches (id, user_id, query, search_type, result_count) VALUES

( 1, 16, 'gardening books',         'keyword',  12),
( 2, 17, 'ohio history',            'keyword',  8),
( 3, 18, 'audiobooks mystery',      'keyword',  15),
( 4, 19, 'dvd new releases',        'keyword',  6),
( 5, 20, 'canning and preserving',  'keyword',  4),
( 6, 21, 'james patterson',         'author',   9),
( 7, 22, 'quilting patterns',       'keyword',  3),
( 8, 23, 'graphic novels kids',     'keyword',  11),
( 9, 24, 'large print romance',     'keyword',  7),
(10, 25, 'woodworking',             'keyword',  5),
(11, 26, 'minecraft guide',         'title',    2),
(12, 27, 'cookbook instant pot',     'keyword',  4),
(13, 28, 'civil war ohio regiments','keyword',  3),
(14, 29, 'colleen hoover',          'author',   6),
(15, 30, 'fishing licking river',   'keyword',  1);

SELECT setval('recent_searches_id_seq', 15);

-- =============================================================================
-- DONATION RECORDS (8 rows)
-- =============================================================================
-- Small-town donations: monetary (estimated_value in cents) and in-kind (books).

INSERT INTO donation_records (id, donor_name, donor_email, donor_phone,
  donor_address, is_anonymous, tax_receipt_requested, tax_receipt_sent,
  title, author, isbn, material_type, quantity, condition_notes,
  estimated_value, status, received_date, received_by_id, reviewed_by_id,
  reviewed_at, decline_reason, staff_notes, catalog_item_id, item_copy_id) VALUES

-- Monetary donations (no title/author/isbn, quantity=1)
(1, 'Schitts Creek Garden Club', 'garden.club@schittscreek.org', '740-555-1001',
   'PO Box 112, Schitts Creek, OH 43701', false, true, true,
   NULL, NULL, NULL, 'monetary', 1, NULL,
   25000, 'processed'::donation_status, '2026-03-15', 7, 7,
   '2026-03-15 12:00:00', NULL, 'Annual spring donation for gardening section', NULL, NULL),

(2, 'Anonymous', NULL, NULL,
   NULL, true, false, false,
   NULL, NULL, NULL, 'monetary', 1, NULL,
   50000, 'processed'::donation_status, '2026-04-01', 8, 8,
   '2026-04-01 10:30:00', NULL, 'Cash donation in drop box', NULL, NULL),

(3, 'Ray Pemberton', 'ray.pemberton@gmail.com', '740-555-0178',
   '220 Oak St, Schitts Creek, OH 43701', false, true, true,
   NULL, NULL, NULL, 'monetary', 1, NULL,
   10000, 'processed'::donation_status, '2026-04-10', 7, 7,
   '2026-04-10 14:00:00', NULL, 'In memory of Helen Pemberton', NULL, NULL),

-- Book donations
(4, 'Martha Yoder', 'martha.yoder@yahoo.com', '740-555-0822',
   '45 Covered Bridge Rd, Schitts Creek, OH 43701', false, true, false,
   'The Ohio Almanac', 'various', NULL, 'book', 1, 'Good condition, slight cover wear',
   1500, 'accepted'::donation_status, '2026-04-12', 8, 7,
   '2026-04-13 09:00:00', NULL, 'Added to Ohio history section', NULL, NULL),

(5, 'Dave Kowalski', NULL, '740-555-0619',
   '88 Industrial Pkwy, Schitts Creek, OH 43701', false, false, false,
   NULL, NULL, NULL, 'book', 14, 'Mixed condition, some water damage',
   4200, 'under_review'::donation_status, '2026-04-18', 7, NULL,
   NULL, NULL, 'Box of paperback westerns and mysteries. Need to sort.', NULL, NULL),

(6, 'Schitts Creek Rotary', 'rotary@schittscreek.org', '740-555-1050',
   'PO Box 88, Schitts Creek, OH 43701', false, true, true,
   NULL, NULL, NULL, 'monetary', 1, NULL,
   50000, 'processed'::donation_status, '2026-02-20', 8, 8,
   '2026-02-20 11:00:00', NULL, 'Summer reading program sponsorship', NULL, NULL),

(7, 'Linda Chen', 'lchen@gmail.com', '740-555-0390',
   '15 Riverside Dr, Schitts Creek, OH 43701', false, false, false,
   'Introduction to Watercolor Painting', 'Alwyn Crawshaw', '978-0007203789', 'book', 1, 'Like new',
   2000, 'accepted'::donation_status, '2026-04-20', 7, 8,
   '2026-04-21 10:00:00', NULL, 'Great addition to art section', NULL, NULL),

(8, 'Estate of Harold Finch', NULL, '740-555-0201',
   '300 Cemetery Rd, Schitts Creek, OH 43701', false, true, false,
   NULL, NULL, NULL, 'book', 42, 'Varied condition, mostly hardcovers',
   12600, 'pending'::donation_status, '2026-04-23', 8, NULL,
   NULL, NULL, 'Large estate donation. Family wants tax receipt. Need full inventory.', NULL, NULL);

SELECT setval('donation_records_id_seq', 8);

-- =============================================================================
-- NEWSLETTER SUBSCRIPTIONS (15 rows)
-- =============================================================================
-- Patrons subscribed to library newsletter. All active unless noted.

INSERT INTO newsletter_subscriptions (id, user_id, email, first_name, last_name,
  status, frequency, consent_given, consent_date, consent_source,
  consent_ip_address, double_optin_token, double_optin_sent_at,
  double_optin_confirmed_at, unsubscribe_token, unsubscribed_at,
  unsubscribe_reason, unsubscribe_feedback,
  mailchimp_member_id, mailchimp_sync_status, mailchimp_last_synced,
  mailchimp_error) VALUES

( 1, 16, 'margaret.hoffman@gmail.com',  'Margaret', 'Hoffman',
  'active'::subscriptionstatus, 'weekly'::newsletterfrequency,
  true, '2025-09-01 10:00:00-04', 'registration'::marketingconsentsource,
  NULL, NULL, NULL, '2025-09-01 10:05:00-04',
  'unsub_tok_001', NULL, NULL, NULL,
  NULL, 'not_applicable'::mailchimpsyncstatus, NULL, NULL),

( 2, 17, 'robert.schneider@yahoo.com',  'Robert', 'Schneider',
  'active'::subscriptionstatus, 'monthly'::newsletterfrequency,
  true, '2025-10-15 14:30:00-04', 'account_settings'::marketingconsentsource,
  NULL, NULL, NULL, '2025-10-15 14:35:00-04',
  'unsub_tok_002', NULL, NULL, NULL,
  NULL, 'not_applicable'::mailchimpsyncstatus, NULL, NULL),

( 3, 18, 'patricia.weber@gmail.com',    'Patricia', 'Weber',
  'active'::subscriptionstatus, 'weekly'::newsletterfrequency,
  true, '2025-08-20 09:00:00-04', 'newsletter_form'::marketingconsentsource,
  NULL, NULL, NULL, '2025-08-20 09:10:00-04',
  'unsub_tok_003', NULL, NULL, NULL,
  NULL, 'not_applicable'::mailchimpsyncstatus, NULL, NULL),

( 4, 19, 'james.kowalski@hotmail.com',  'James', 'Kowalski',
  'active'::subscriptionstatus, 'biweekly'::newsletterfrequency,
  true, '2025-11-01 11:00:00-04', 'registration'::marketingconsentsource,
  NULL, NULL, NULL, '2025-11-01 11:08:00-04',
  'unsub_tok_004', NULL, NULL, NULL,
  NULL, 'not_applicable'::mailchimpsyncstatus, NULL, NULL),

( 5, 20, 'linda.martinez@gmail.com',    'Linda', 'Martinez',
  'active'::subscriptionstatus, 'weekly'::newsletterfrequency,
  true, '2025-07-10 16:00:00-04', 'newsletter_form'::marketingconsentsource,
  NULL, NULL, NULL, '2025-07-10 16:05:00-04',
  'unsub_tok_005', NULL, NULL, NULL,
  NULL, 'not_applicable'::mailchimpsyncstatus, NULL, NULL),

( 6, 21, 'william.thompson@yahoo.com',  'William', 'Thompson',
  'active'::subscriptionstatus, 'monthly'::newsletterfrequency,
  true, '2026-01-05 10:30:00-05', 'account_settings'::marketingconsentsource,
  NULL, NULL, NULL, '2026-01-05 10:35:00-05',
  'unsub_tok_006', NULL, NULL, NULL,
  NULL, 'not_applicable'::mailchimpsyncstatus, NULL, NULL),

( 7, 22, 'susan.abadi@gmail.com',       'Susan', 'Abadi',
  'active'::subscriptionstatus, 'weekly'::newsletterfrequency,
  true, '2025-12-01 09:00:00-05', 'registration'::marketingconsentsource,
  NULL, NULL, NULL, '2025-12-01 09:12:00-05',
  'unsub_tok_007', NULL, NULL, NULL,
  NULL, 'not_applicable'::mailchimpsyncstatus, NULL, NULL),

( 8, 23, 'michael.wong@gmail.com',      'Michael', 'Wong',
  'active'::subscriptionstatus, 'biweekly'::newsletterfrequency,
  true, '2026-02-14 13:00:00-05', 'newsletter_form'::marketingconsentsource,
  NULL, NULL, NULL, '2026-02-14 13:04:00-05',
  'unsub_tok_008', NULL, NULL, NULL,
  NULL, 'not_applicable'::mailchimpsyncstatus, NULL, NULL),

( 9, 24, 'dorothy.baker@yahoo.com',     'Dorothy', 'Baker',
  'active'::subscriptionstatus, 'weekly'::newsletterfrequency,
  true, '2025-06-15 10:00:00-04', 'staff_assisted'::marketingconsentsource,
  NULL, NULL, NULL, '2025-06-15 10:20:00-04',
  'unsub_tok_009', NULL, NULL, NULL,
  NULL, 'not_applicable'::mailchimpsyncstatus, NULL, NULL),

(10, 25, 'charles.reed@gmail.com',      'Charles', 'Reed',
  'active'::subscriptionstatus, 'monthly'::newsletterfrequency,
  true, '2026-03-01 15:00:00-05', 'registration'::marketingconsentsource,
  NULL, NULL, NULL, '2026-03-01 15:06:00-05',
  'unsub_tok_010', NULL, NULL, NULL,
  NULL, 'not_applicable'::mailchimpsyncstatus, NULL, NULL),

-- Unsubscribed
(11, 26, 'patron26@example.com',        'Noah', 'Johnson',
  'unsubscribed'::subscriptionstatus, 'weekly'::newsletterfrequency,
  true, '2025-09-10 08:00:00-04', 'registration'::marketingconsentsource,
  NULL, NULL, NULL, '2025-09-10 08:05:00-04',
  'unsub_tok_011', '2026-03-15 09:00:00-04', 'too_frequent'::unsubscribereason, 'Too many emails',
  NULL, 'not_applicable'::mailchimpsyncstatus, NULL, NULL),

(12, 27, 'patron27@example.com',        'Olivia', 'Williams',
  'unsubscribed'::subscriptionstatus, 'biweekly'::newsletterfrequency,
  true, '2025-10-01 12:00:00-04', 'newsletter_form'::marketingconsentsource,
  NULL, NULL, NULL, '2025-10-01 12:08:00-04',
  'unsub_tok_012', '2026-04-01 14:00:00-04', 'not_relevant'::unsubscribereason, NULL,
  NULL, 'not_applicable'::mailchimpsyncstatus, NULL, NULL),

-- Paused
(13, 28, 'patron28@example.com',        'Liam', 'Brown',
  'paused'::subscriptionstatus, 'weekly'::newsletterfrequency,
  true, '2025-08-01 11:00:00-04', 'registration'::marketingconsentsource,
  NULL, NULL, NULL, '2025-08-01 11:03:00-04',
  'unsub_tok_013', NULL, NULL, NULL,
  NULL, 'not_applicable'::mailchimpsyncstatus, NULL, NULL),

(14, 29, 'patron29@example.com',        'Ava', 'Jones',
  'active'::subscriptionstatus, 'weekly'::newsletterfrequency,
  true, '2026-04-10 09:00:00-04', 'newsletter_form'::marketingconsentsource,
  NULL, NULL, NULL, '2026-04-10 09:02:00-04',
  'unsub_tok_014', NULL, NULL, NULL,
  NULL, 'not_applicable'::mailchimpsyncstatus, NULL, NULL),

(15, 30, 'patron30@example.com',        'Lucas', 'Garcia',
  'active'::subscriptionstatus, 'monthly'::newsletterfrequency,
  true, '2026-04-18 16:30:00-04', 'registration'::marketingconsentsource,
  NULL, NULL, NULL, '2026-04-18 16:35:00-04',
  'unsub_tok_015', NULL, NULL, NULL,
  NULL, 'not_applicable'::mailchimpsyncstatus, NULL, NULL);

SELECT setval('newsletter_subscriptions_id_seq', 15);

-- =============================================================================
-- VISIT COUNTS (30 rows)
-- =============================================================================
-- Daily door counts for main branch, March 27 - April 25, 2026.
-- Closed Sundays. Saturdays shorter hours = lower counts.
-- Small-town library: typical 40-120 visitors/day.

INSERT INTO visit_counts (id, count_date, branch_location, door_count,
  count_source, counts_by_hour, adjustment_factor, adjusted_count,
  weather_notes, special_circumstances, recorded_by_id) VALUES

-- Week of March 27 (Fri-Sat)
( 1, '2026-03-27', 'Main',  78, 'manual', NULL, 1.000, 78, 'partly cloudy', NULL, 7),
( 2, '2026-03-28', 'Main',  52, 'manual', NULL, 1.000, 52, 'sunny', 'Saturday hours', 8),

-- Week of March 30 - April 4
( 3, '2026-03-30', 'Main',  65, 'manual', NULL, 1.000, 65, 'overcast', NULL, 7),
( 4, '2026-03-31', 'Main',  88, 'manual', NULL, 1.000, 88, 'rain', 'Storytime day - high traffic', 8),
( 5, '2026-04-01', 'Main', 102, 'manual', NULL, 1.000, 102, 'sunny', 'First of month, bill-pay rush', 7),
( 6, '2026-04-02', 'Main',  74, 'manual', NULL, 1.000, 74, 'sunny', NULL, 8),
( 7, '2026-04-03', 'Main',  81, 'manual', NULL, 1.000, 81, 'partly cloudy', NULL, 7),
( 8, '2026-04-04', 'Main',  45, 'manual', NULL, 1.000, 45, 'sunny', 'Saturday hours', 8),

-- Week of April 6 - April 11
( 9, '2026-04-06', 'Main',  71, 'manual', NULL, 1.000, 71, 'cloudy', NULL, 7),
(10, '2026-04-07', 'Main',  93, 'manual', NULL, 1.000, 93, 'rain', 'Storytime + tax help day', 8),
(11, '2026-04-08', 'Main', 110, 'manual', NULL, 1.000, 110, 'rain', 'Heavy rain drove people in', 7),
(12, '2026-04-09', 'Main',  85, 'manual', NULL, 1.000, 85, 'cloudy', NULL, 8),
(13, '2026-04-10', 'Main',  79, 'manual', NULL, 1.000, 79, 'partly cloudy', NULL, 7),
(14, '2026-04-11', 'Main',  48, 'manual', NULL, 1.000, 48, 'sunny', 'Saturday hours', 8),

-- Week of April 13 - April 18
(15, '2026-04-13', 'Main',  68, 'manual', NULL, 1.000, 68, 'sunny', NULL, 7),
(16, '2026-04-14', 'Main',  95, 'manual', NULL, 1.000, 95, 'partly cloudy', 'Tax deadline week', 8),
(17, '2026-04-15', 'Main', 118, 'manual', NULL, 1.000, 118, 'overcast', 'Tax deadline - computer lab full all day', 7),
(18, '2026-04-16', 'Main',  87, 'manual', NULL, 1.000, 87, 'sunny', NULL, 8),
(19, '2026-04-17', 'Main',  76, 'manual', NULL, 1.000, 76, 'sunny', NULL, 7),
(20, '2026-04-18', 'Main',  51, 'manual', NULL, 1.000, 51, 'partly cloudy', 'Saturday hours', 8),

-- Week of April 20 - April 25
(21, '2026-04-20', 'Main',  72, 'manual', NULL, 1.000, 72, 'sunny', NULL, 7),
(22, '2026-04-21', 'Main',  84, 'manual', NULL, 1.000, 84, 'rain', 'Storytime day', 8),
(23, '2026-04-22', 'Main',  90, 'manual', NULL, 1.000, 90, 'cloudy', 'Earth Day display drew extra visitors', 7),
(24, '2026-04-23', 'Main',  77, 'manual', NULL, 1.000, 77, 'sunny', NULL, 8),
(25, '2026-04-24', 'Main',  83, 'manual', NULL, 1.000, 83, 'partly cloudy', NULL, 7),
(26, '2026-04-25', 'Main',  69, 'manual', NULL, 1.000, 69, 'sunny', 'Saturday hours', 8),

-- Bookmobile counts (4 days in April)
(27, '2026-04-03', 'Bookmobile', 22, 'manual', NULL, 1.000, 22, 'partly cloudy', 'Route: County Rd 40, Riverside Park', 7),
(28, '2026-04-10', 'Bookmobile', 18, 'manual', NULL, 1.000, 18, 'partly cloudy', 'Route: Senior Center, Elementary School', 8),
(29, '2026-04-17', 'Bookmobile', 25, 'manual', NULL, 1.000, 25, 'sunny', 'Route: County Rd 40, Riverside Park', 7),
(30, '2026-04-24', 'Bookmobile', 20, 'manual', NULL, 1.000, 20, 'partly cloudy', 'Route: Senior Center, Elementary School', 8);

SELECT setval('visit_counts_id_seq', 30);

COMMIT;
