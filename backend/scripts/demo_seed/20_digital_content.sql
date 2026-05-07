-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- =============================================================================
-- 20_digital_content.sql - Digital Content: Ebooks, Streaming, Databases
-- =============================================================================
-- Depends on: 02_users (staff: 2-15, patrons: 16-210)
-- Depends on: 03_catalog (catalog_items 1-100)
-- =============================================================================

BEGIN;

-- Clear existing data
TRUNCATE ebook_collection_items, ebook_collections, ebook_featured,
         ebook_checkout_log, streaming_service_configs,
         database_subscriptions, database_vendors
         RESTART IDENTITY CASCADE;

-- =============================================================================
-- STREAMING SERVICE CONFIGS (2)
-- =============================================================================
-- streamingservice enum currently only has 'palace'; add 'kanopy' if missing
DO $$ BEGIN
    ALTER TYPE streamingservice ADD VALUE IF NOT EXISTS 'kanopy';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
COMMIT;

-- ADD VALUE cannot run inside a transaction; commit above, start fresh
BEGIN;

INSERT INTO streaming_service_configs (id, service, is_active, api_base_url, api_key, library_id, cost_per_checkout, app_deep_link_template, web_deep_link_template) VALUES
(1, 'palace'::streamingservice, true, 'https://api.thepalaceproject.org/v1', 'demo-api-key-palace', 'littleschittcreek-oh', 0.00, 'palace://book/{id}', 'https://thepalaceproject.org/book/{id}'),
(2, 'kanopy'::streamingservice, true, 'https://api.kanopy.com/v1', 'demo-api-key-kanopy', 'lsc-oh-001', 2.00, 'kanopy://watch/{id}', 'https://littleschittcreek.kanopy.com/video/{id}');

SELECT setval('streaming_service_configs_id_seq', 2);

-- =============================================================================
-- DATABASE VENDORS (3)
-- =============================================================================

INSERT INTO database_vendors (id, name, short_name, website, support_email, notes) VALUES
(1, 'EBSCO Information Services',  'EBSCO',    'https://www.ebsco.com',     'support@ebsco.com',    'Primary database aggregator'),
(2, 'ProQuest',                    'ProQuest',  'https://www.proquest.com',  'support@proquest.com', 'Newspapers, dissertations, historical archives'),
(3, 'Gale, a Cengage Company',     'Gale',      'https://www.gale.com',      'support@gale.com',     'Reference databases and primary sources');

SELECT setval('database_vendors_id_seq', 3);

-- =============================================================================
-- DATABASE SUBSCRIPTIONS (5)
-- =============================================================================

INSERT INTO database_subscriptions
    (id, name, short_name, description, category, vendor_id, access_url, auth_method,
     subscription_start, subscription_end, status, auto_renew, annual_cost, is_active, is_featured, display_order, created_by_id)
VALUES
(1, 'Ancestry Library Edition',   'Ancestry',    'Genealogy and family history records including census data, vital records, immigration records, and more. In-library use only.',
    'genealogy',    NULL, 'https://www.ancestrylibrary.com', 'ip_auth',
    '2026-01-01', '2026-12-31', 'active', true, 1200.00, true, true, 1, 2),
(2, 'Consumer Reports',           'ConsumerRpts','Unbiased product reviews, ratings, and buying guides for electronics, appliances, cars, and more.',
    'consumer',     NULL, 'https://www.consumerreports.org/library', 'ip_auth',
    '2026-01-01', '2026-12-31', 'active', true, 850.00, true, true, 2, 2),
(3, 'Morningstar Investment Research', 'Morningstar', 'Investment research, stock analysis, fund ratings, and portfolio management tools.',
    'finance',      NULL, 'https://library.morningstar.com', 'ip_auth',
    '2026-01-01', '2026-12-31', 'active', true, 1500.00, true, false, 3, 2),
(4, 'Mango Languages',            'Mango',       'Self-paced language learning with courses in 70+ languages. Works on desktop and mobile app.',
    'language',     NULL, 'https://connect.mangolanguages.com/littleschittcreek', 'library_card',
    '2026-01-01', '2026-12-31', 'active', true, 2400.00, true, true, 4, 2),
(5, 'EBSCOhost Academic Search',   'EBSCO',      'Full-text articles from academic journals, magazines, and newspapers across all subject areas.',
    'general',      1,    'https://search.ebscohost.com', 'ip_auth',
    '2026-01-01', '2026-12-31', 'active', true, 3200.00, true, true, 5, 2);

SELECT setval('database_subscriptions_id_seq', 5);

-- =============================================================================
-- EBOOK COLLECTIONS (3)
-- =============================================================================

INSERT INTO ebook_collections (id, title, description, status, display_order, created_by_id) VALUES
(1, 'New Releases',       'The latest ebooks added to our digital collection this month.',  'published'::collection_status_enum, 1, 2),
(2, 'Staff Picks Digital','Handpicked favorites from our librarians -- available digitally.','published'::collection_status_enum, 2, 5),
(3, 'Ohio Authors',       'Celebrating writers from the Buckeye State.',                    'published'::collection_status_enum, 3, 3);

SELECT setval('ebook_collections_id_seq', 3);

-- =============================================================================
-- EBOOK COLLECTION ITEMS
-- =============================================================================
-- metislib_ebook_id is an external reference (not FK'd to catalog_items)
-- Using synthetic IDs 1001-1024 to represent MetisLib ebook catalog entries

-- New Releases (10 items)
INSERT INTO ebook_collection_items (collection_id, metislib_ebook_id, display_order) VALUES
(1, 1001,  1), (1, 1002,  2), (1, 1003,  3), (1, 1004,  4), (1, 1005,  5),
(1, 1006,  6), (1, 1007,  7), (1, 1008,  8), (1, 1009,  9), (1, 1010, 10);

-- Staff Picks Digital (8 items)
INSERT INTO ebook_collection_items (collection_id, metislib_ebook_id, display_order) VALUES
(2, 1011,  1), (2, 1012,  2), (2, 1013,  3), (2, 1014,  4),
(2, 1015,  5), (2, 1016,  6), (2, 1017,  7), (2, 1018,  8);

-- Ohio Authors (6 items)
INSERT INTO ebook_collection_items (collection_id, metislib_ebook_id, display_order) VALUES
(3, 1019,  1), (3, 1020,  2), (3, 1021,  3), (3, 1022,  4), (3, 1023,  5), (3, 1024,  6);

-- =============================================================================
-- EBOOK FEATURED (5)
-- =============================================================================

INSERT INTO ebook_featured (id, metislib_ebook_id, display_order, theme_title, featured_from, featured_until, added_by_id) VALUES
(1, 1001, 1, 'Spring Reading',           '2026-04-01 00:00:00+00', '2026-04-30 23:59:00+00', 5),
(2, 1005, 2, 'Spring Reading',           '2026-04-01 00:00:00+00', '2026-04-30 23:59:00+00', 5),
(3, 1011, 3, 'Librarian Favorites',      '2026-04-01 00:00:00+00', '2026-05-31 23:59:00+00', 6),
(4, 1019, 4, 'Ohio Spotlight',           '2026-04-01 00:00:00+00', '2026-06-30 23:59:00+00', 3),
(5, 1003, 5, 'New This Week',            '2026-04-20 00:00:00+00', '2026-04-27 23:59:00+00', 7);

SELECT setval('ebook_featured_id_seq', 5);

-- =============================================================================
-- EBOOK CHECKOUT LOG (18 entries)
-- =============================================================================
-- source: 'palace' or 'metislib' (varchar, not enum)
-- action: 'checkout', 'return', 'hold', 'renew' (varchar)

INSERT INTO ebook_checkout_log (user_id, source, source_ref_id, ebook_title, ebook_author, action, recorded_at, metadata) VALUES
-- Active checkouts (still borrowed)
( 20, 'palace',   1001, 'The Memory of Water',         'Sarah Chen',        'checkout', '2026-04-18 09:12:00+00', '{"format": "epub", "loan_days": 21}'),
( 25, 'palace',   1003, 'Bright Morning Star',         'James Okonkwo',     'checkout', '2026-04-17 14:30:00+00', '{"format": "epub", "loan_days": 14}'),
( 30, 'metislib', 1011, 'Ordinary Grace',              'William Kent Krueger','checkout','2026-04-19 11:45:00+00', '{"format": "epub", "loan_days": 21}'),
( 35, 'palace',   1005, 'The Cartographers',           'Peng Shepherd',     'checkout', '2026-04-20 08:20:00+00', '{"format": "epub", "loan_days": 21}'),
( 40, 'metislib', 1019, 'Little Fires Everywhere',     'Celeste Ng',        'checkout', '2026-04-21 16:00:00+00', '{"format": "epub", "loan_days": 14}'),
( 45, 'palace',   1007, 'The Covenant of Water',       'Abraham Verghese',  'checkout', '2026-04-22 10:30:00+00', '{"format": "epub", "loan_days": 21}'),
( 50, 'metislib', 1013, 'Demon Copperhead',            'Barbara Kingsolver','checkout', '2026-04-22 13:15:00+00', '{"format": "epub", "loan_days": 21}'),

-- Returned checkouts
( 55, 'palace',   1002, 'Lessons in Chemistry',        'Bonnie Garmus',     'checkout', '2026-04-01 09:00:00+00', '{"format": "epub", "loan_days": 14}'),
( 55, 'palace',   1002, 'Lessons in Chemistry',        'Bonnie Garmus',     'return',   '2026-04-12 17:30:00+00', NULL),
( 60, 'metislib', 1014, 'Tomorrow and Tomorrow and Tomorrow', 'Gabrielle Zevin', 'checkout', '2026-04-02 14:20:00+00', '{"format": "epub", "loan_days": 21}'),
( 60, 'metislib', 1014, 'Tomorrow and Tomorrow and Tomorrow', 'Gabrielle Zevin', 'return',   '2026-04-15 09:10:00+00', NULL),
( 65, 'palace',   1004, 'The House in the Cerulean Sea','TJ Klune',         'checkout', '2026-04-05 11:00:00+00', '{"format": "epub", "loan_days": 14}'),
( 65, 'palace',   1004, 'The House in the Cerulean Sea','TJ Klune',         'return',   '2026-04-16 08:45:00+00', NULL),
( 70, 'metislib', 1020, 'Beloved',                     'Toni Morrison',     'checkout', '2026-04-08 15:30:00+00', '{"format": "epub", "loan_days": 21}'),
( 70, 'metislib', 1020, 'Beloved',                     'Toni Morrison',     'return',   '2026-04-20 10:00:00+00', NULL),

-- Holds placed
( 80, 'palace',   1001, 'The Memory of Water',         'Sarah Chen',        'hold',     '2026-04-21 09:00:00+00', '{"position": 2}'),
( 85, 'palace',   1005, 'The Cartographers',           'Peng Shepherd',     'hold',     '2026-04-22 11:30:00+00', '{"position": 1}'),

-- Renewal
( 20, 'palace',   1001, 'The Memory of Water',         'Sarah Chen',        'renew',    '2026-04-22 09:00:00+00', '{"format": "epub", "loan_days": 21, "renewal": 1}');

COMMIT;
