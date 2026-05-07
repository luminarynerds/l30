-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 36: Comics series, issues, creators, reading lists, patron tracking
-- Depends on: 03_catalog.sql (catalog_items 1-100), 07_reading.sql (reading_programs 1-3),
--             09_outreach.sql (outreach_partners 1-9), 02_users.sql (staff 1-15, patrons 16-210)

BEGIN;

-- ============================================================
-- CATALOG ITEMS for comic issues (101-115)
-- ============================================================
-- These are the physical items the library owns; comic_issues references them

DELETE FROM catalog_items WHERE id BETWEEN 101 AND 115;

INSERT INTO catalog_items (id, title, author, item_type, status, isbn, publisher, publication_year, description, subjects, series_name, series_number, page_count, call_number, cataloging_status, sensitivity_level, share_count, is_large_print, total_checkouts, created_at, updated_at) VALUES
-- Saga (Image Comics)
(101, 'Saga, Vol. 1',                'Brian K. Vaughan',  'book', 'available',   '978-1-60706-601-9', 'Image Comics',   2012, 'Two soldiers from opposite sides of a galactic war fall in love and struggle to survive with their newborn daughter.', 'Comics; Science Fiction; Fantasy', 'Saga', '1', 160, 'GN VAU', 'cataloged', 'public', 0, false, 22, NOW(), NOW()),
(102, 'Saga, Vol. 2',                'Brian K. Vaughan',  'book', 'checked_out', '978-1-60706-692-7', 'Image Comics',   2013, 'Marko and Alana continue their flight across the universe with baby Hazel.', 'Comics; Science Fiction; Fantasy', 'Saga', '2', 144, 'GN VAU', 'cataloged', 'public', 0, false, 18, NOW(), NOW()),
(103, 'Saga, Vol. 3',                'Brian K. Vaughan',  'book', 'available',   '978-1-60706-931-7', 'Image Comics',   2014, 'The family faces new threats as both sides of the war close in.', 'Comics; Science Fiction; Fantasy', 'Saga', '3', 144, 'GN VAU', 'cataloged', 'public', 0, false, 15, NOW(), NOW()),

-- Maus (Pantheon)
(104, 'Maus I: A Survivor''s Tale',  'Art Spiegelman',    'book', 'available',   '978-0-394-74723-1', 'Pantheon Books', 1986, 'A son interviews his father about surviving the Holocaust, depicting Jews as mice and Nazis as cats.', 'Comics; Holocaust; Memoir; History', 'Maus', '1', 296, 'GN SPI', 'cataloged', 'public', 0, false, 31, NOW(), NOW()),
(105, 'Maus II: And Here My Troubles Began', 'Art Spiegelman', 'book', 'available', '978-0-679-72977-8', 'Pantheon Books', 1991, 'The story continues through Auschwitz and the aftermath of survival.', 'Comics; Holocaust; Memoir; History', 'Maus', '2', 144, 'GN SPI', 'cataloged', 'public', 0, false, 28, NOW(), NOW()),
(106, 'The Complete Maus',            'Art Spiegelman',    'book', 'on_hold',     '978-0-679-40641-9', 'Pantheon Books', 1996, 'The complete two-volume Pulitzer Prize-winning graphic novel in one edition.', 'Comics; Holocaust; Memoir; History', 'Maus', NULL, 296, 'GN SPI', 'cataloged', 'public', 0, false, 35, NOW(), NOW()),

-- Sandman (DC/Vertigo)
(107, 'The Sandman, Vol. 1: Preludes & Nocturnes', 'Neil Gaiman', 'book', 'available', '978-1-4012-2575-6', 'DC/Vertigo', 1989, 'Morpheus, the King of Dreams, is captured and held prisoner for decades before escaping to rebuild his realm.', 'Comics; Fantasy; Horror; Mythology', 'The Sandman', '1', 240, 'GN GAI', 'cataloged', 'public', 0, false, 19, NOW(), NOW()),
(108, 'The Sandman, Vol. 2: The Doll''s House', 'Neil Gaiman', 'book', 'available', '978-1-4012-2599-2', 'DC/Vertigo', 1990, 'Dream discovers that during his imprisonment, several dreams escaped into the waking world.', 'Comics; Fantasy; Horror; Mythology', 'The Sandman', '2', 232, 'GN GAI', 'cataloged', 'public', 0, false, 16, NOW(), NOW()),
(109, 'The Sandman, Vol. 3: Dream Country', 'Neil Gaiman', 'book', 'checked_out', '978-1-4012-2935-8', 'DC/Vertigo', 1991, 'Four standalone stories exploring the nature of dreams and storytelling.', 'Comics; Fantasy; Mythology', 'The Sandman', '3', 160, 'GN GAI', 'cataloged', 'public', 0, false, 14, NOW(), NOW()),

-- March (Top Shelf)
(110, 'March: Book One',              'John Lewis',        'book', 'available',   '978-1-60309-300-2', 'Top Shelf Productions', 2013, 'Congressman John Lewis recounts his childhood in rural Alabama and his early involvement in the civil rights movement.', 'Comics; Civil Rights; Memoir; History', 'March', '1', 128, 'GN LEW', 'cataloged', 'public', 0, false, 24, NOW(), NOW()),
(111, 'March: Book Two',              'John Lewis',        'book', 'available',   '978-1-60309-400-9', 'Top Shelf Productions', 2015, 'The movement intensifies with Freedom Rides, lunch counter sit-ins, and the March on Washington.', 'Comics; Civil Rights; Memoir; History', 'March', '2', 192, 'GN LEW', 'cataloged', 'public', 0, false, 20, NOW(), NOW()),
(112, 'March: Book Three',            'John Lewis',        'book', 'available',   '978-1-60309-402-3', 'Top Shelf Productions', 2016, 'From the bombing of the 16th Street Baptist Church to the passage of the Voting Rights Act.', 'Comics; Civil Rights; Memoir; History', 'March', '3', 256, 'GN LEW', 'cataloged', 'public', 0, false, 18, NOW(), NOW()),

-- Persepolis (Pantheon)
(113, 'Persepolis: The Story of a Childhood', 'Marjane Satrapi', 'book', 'available', '978-0-375-71457-3', 'Pantheon Books', 2003, 'A girl grows up during the Islamic Revolution in Iran, told through stark black-and-white art.', 'Comics; Memoir; Iran; Coming of Age', 'Persepolis', '1', 160, 'GN SAT', 'cataloged', 'public', 0, false, 26, NOW(), NOW()),
(114, 'Persepolis 2: The Story of a Return', 'Marjane Satrapi', 'book', 'checked_out', '978-0-375-71466-5', 'Pantheon Books', 2004, 'Marjane leaves Iran for Vienna as a teenager, then returns to a changed homeland.', 'Comics; Memoir; Iran; Coming of Age', 'Persepolis', '2', 192, 'GN SAT', 'cataloged', 'public', 0, false, 21, NOW(), NOW()),
(115, 'The Complete Persepolis',       'Marjane Satrapi',   'book', 'available',   '978-0-375-71483-2', 'Pantheon Books', 2007, 'The complete edition of the acclaimed autobiographical graphic novel.', 'Comics; Memoir; Iran; Coming of Age', 'Persepolis', NULL, 352, 'GN SAT', 'cataloged', 'public', 0, false, 30, NOW(), NOW());

SELECT setval('catalog_items_id_seq', 115);

-- ============================================================
-- BIBFRAME WORKS for comic series (21-25)
-- ============================================================
-- Needed as FK targets for series_reading_order

DELETE FROM bibframe_works WHERE id BETWEEN 21 AND 25;

INSERT INTO bibframe_works (id, title, work_type, language) VALUES
(21, 'Saga',       'text', 'en'),
(22, 'Maus',       'text', 'en'),
(23, 'The Sandman','text', 'en'),
(24, 'March',      'text', 'en'),
(25, 'Persepolis', 'text', 'en');

SELECT setval('bibframe_works_id_seq', 25);

-- ============================================================
-- COMIC PUBLISHER IMPRINTS (4)
-- ============================================================

DELETE FROM comic_publisher_imprints WHERE id BETWEEN 1 AND 4;

INSERT INTO comic_publisher_imprints (id, imprint_name, parent_publisher, description, target_audience, founded_year) VALUES
(1, 'Image Comics',            'Image Comics',         'Creator-owned publisher known for Saga, Walking Dead, and Spawn.',                          'adults',       1992),
(2, 'Pantheon Graphic Novels', 'Penguin Random House', 'Literary graphic novel imprint; published Maus and Persepolis.',                             'adults',       1942),
(3, 'Vertigo',                 'DC Comics',            'Mature-readers imprint home to Sandman, Preacher, and Transmetropolitan. Closed 2020.',      'adults',       1993),
(4, 'Top Shelf Productions',   'IDW Publishing',      'Independent publisher specializing in literary comics and graphic novels.',                   'all ages',     1997);

SELECT setval('comic_publisher_imprints_id_seq', 4);

-- ============================================================
-- COMIC SERIES (5)
-- ============================================================

DELETE FROM comic_series WHERE id BETWEEN 1 AND 5;

INSERT INTO comic_series (id, title, sort_title, description, publisher, publisher_imprint, original_language, comic_format, is_ongoing, first_publication_year, last_publication_year, total_issues_published, total_volumes, genres, characters, is_crossover_series) VALUES
(1, 'Saga',
    'saga',
    'Epic space opera about two soldiers from warring alien races who fall in love and become fugitives. Created by Brian K. Vaughan and Fiona Staples.',
    'Image Comics', 'Image Comics', 'en', 'trade_paperback', false, 2012, 2024, 66, 11,
    ARRAY['science fiction','fantasy','romance','drama'], ARRAY['Marko','Alana','Hazel','The Will','Lying Cat'], false),

(2, 'Maus',
    'maus',
    'Pulitzer Prize-winning graphic novel depicting the Holocaust through the lens of mice (Jews) and cats (Nazis). Art Spiegelman''s masterwork.',
    'Pantheon Books', 'Pantheon Graphic Novels', 'en', 'graphic_novel', false, 1986, 1991, 2, 2,
    ARRAY['memoir','history','holocaust','biographical'], ARRAY['Vladek Spiegelman','Art Spiegelman','Anja Spiegelman'], false),

(3, 'The Sandman',
    'sandman',
    'Neil Gaiman''s landmark fantasy series following Morpheus, the Lord of Dreams, through mythology, history, and the human subconscious.',
    'DC Comics', 'Vertigo', 'en', 'trade_paperback', false, 1989, 1996, 75, 10,
    ARRAY['fantasy','horror','mythology','literary fiction'], ARRAY['Morpheus','Death','Lucien','Lucifer','Delirium'], false),

(4, 'March',
    'march',
    'Congressman John Lewis''s autobiographical trilogy chronicling the civil rights movement. Illustrated by Nate Powell, co-written with Andrew Aydin.',
    'Top Shelf Productions', 'Top Shelf Productions', 'en', 'graphic_novel', false, 2013, 2016, 3, 3,
    ARRAY['memoir','history','civil rights','biographical'], ARRAY['John Lewis','Martin Luther King Jr.','Diane Nash'], false),

(5, 'Persepolis',
    'persepolis',
    'Marjane Satrapi''s autobiographical graphic novel about growing up in Iran during and after the Islamic Revolution.',
    'Pantheon Books', 'Pantheon Graphic Novels', 'fr', 'graphic_novel', false, 2000, 2003, 4, 2,
    ARRAY['memoir','autobiography','iran','coming of age'], ARRAY['Marjane Satrapi','Ebi Satrapi','Taji Satrapi'], false);

SELECT setval('comic_series_id_seq', 5);

-- ============================================================
-- COMIC ISSUES (15)
-- ============================================================

DELETE FROM comic_issues WHERE id BETWEEN 1 AND 15;

INSERT INTO comic_issues (id, series_id, catalog_item_id, issue_number, issue_title, is_annual, is_special, volume_number, publication_date, isbn, story_synopsis, writers, artists, colorists, letterers, page_count, is_color, content_warnings, rating, has_variant_covers, is_part_of_crossover) VALUES
-- Saga Vols 1-3
(1, 1, 101, 'Vol. 1', 'Saga, Vol. 1', false, false, 1, '2012-10-10 00:00:00-04', '978-1-60706-601-9',
    'Alana and Marko flee with newborn Hazel as bounty hunters and armies pursue them across the galaxy.',
    ARRAY['Brian K. Vaughan'], ARRAY['Fiona Staples'], ARRAY['Fiona Staples'], ARRAY['Fonografiks'],
    160, true, ARRAY['violence','sexual content','language'], 'mature', true, false),

(2, 1, 102, 'Vol. 2', 'Saga, Vol. 2', false, false, 2, '2013-07-03 00:00:00-04', '978-1-60706-692-7',
    'The family seeks refuge while The Will and his companions track them across the cosmos.',
    ARRAY['Brian K. Vaughan'], ARRAY['Fiona Staples'], ARRAY['Fiona Staples'], ARRAY['Fonografiks'],
    144, true, ARRAY['violence','sexual content','language'], 'mature', false, false),

(3, 1, 103, 'Vol. 3', 'Saga, Vol. 3', false, false, 3, '2014-03-26 00:00:00-04', '978-1-60706-931-7',
    'Marko''s mother joins the fugitive family as new enemies emerge.',
    ARRAY['Brian K. Vaughan'], ARRAY['Fiona Staples'], ARRAY['Fiona Staples'], ARRAY['Fonografiks'],
    144, true, ARRAY['violence','sexual content','language'], 'mature', false, false),

-- Maus I, II, Complete
(4, 2, 104, 'Vol. 1', 'My Father Bleeds History', false, false, 1, '1986-06-12 00:00:00-04', '978-0-394-74723-1',
    'Vladek Spiegelman recounts his experiences as a Polish Jew leading up to and during the early years of the Holocaust.',
    ARRAY['Art Spiegelman'], ARRAY['Art Spiegelman'], NULL, ARRAY['Art Spiegelman'],
    296, false, ARRAY['violence','holocaust','genocide'], 'teen plus', false, false),

(5, 2, 105, 'Vol. 2', 'And Here My Troubles Began', false, false, 2, '1991-09-01 00:00:00-04', '978-0-679-72977-8',
    'The story continues through Auschwitz, liberation, and Vladek''s life in postwar America.',
    ARRAY['Art Spiegelman'], ARRAY['Art Spiegelman'], NULL, ARRAY['Art Spiegelman'],
    144, false, ARRAY['violence','holocaust','genocide'], 'teen plus', false, false),

(6, 2, 106, 'Complete', 'The Complete Maus', false, true, NULL, '1996-11-19 00:00:00-05', '978-0-679-40641-9',
    'The complete Pulitzer Prize-winning graphic novel combining both volumes.',
    ARRAY['Art Spiegelman'], ARRAY['Art Spiegelman'], NULL, ARRAY['Art Spiegelman'],
    296, false, ARRAY['violence','holocaust','genocide'], 'teen plus', false, false),

-- Sandman Vols 1-3
(7, 3, 107, 'Vol. 1', 'Preludes & Nocturnes', false, false, 1, '1989-01-01 00:00:00-05', '978-1-4012-2575-6',
    'Morpheus escapes decades of imprisonment and must reclaim his tools of power to restore The Dreaming.',
    ARRAY['Neil Gaiman'], ARRAY['Sam Kieth','Mike Dringenberg'], ARRAY['Robbie Busch'], ARRAY['Todd Klein'],
    240, true, ARRAY['horror','violence','disturbing imagery'], 'mature', false, false),

(8, 3, 108, 'Vol. 2', 'The Doll''s House', false, false, 2, '1990-03-01 00:00:00-05', '978-1-4012-2599-2',
    'Rose Walker searches for her brother while Dream hunts escaped nightmares.',
    ARRAY['Neil Gaiman'], ARRAY['Mike Dringenberg','Malcolm Jones III'], ARRAY['Robbie Busch'], ARRAY['Todd Klein'],
    232, true, ARRAY['horror','violence','sexual content'], 'mature', false, false),

(9, 3, 109, 'Vol. 3', 'Dream Country', false, false, 3, '1991-06-01 00:00:00-04', '978-1-4012-2935-8',
    'Four standalone tales: a muse held captive, a cat who dreams of revolution, a Shakespeare performance, and a convention of serial killers.',
    ARRAY['Neil Gaiman'], ARRAY['Kelley Jones','Charles Vess','Colleen Doran'], ARRAY['Robbie Busch'], ARRAY['Todd Klein'],
    160, true, ARRAY['horror','violence'], 'mature', true, false),

-- March Books 1-3
(10, 4, 110, 'Book 1', 'March: Book One', false, false, 1, '2013-08-13 00:00:00-04', '978-1-60309-300-2',
    'Young John Lewis grows up in rural Alabama, meets Martin Luther King Jr., and begins organizing sit-ins in Nashville.',
    ARRAY['John Lewis','Andrew Aydin'], ARRAY['Nate Powell'], NULL, ARRAY['Nate Powell'],
    128, false, ARRAY['racial violence','discrimination'], 'teen', false, false),

(11, 4, 111, 'Book 2', 'March: Book Two', false, false, 2, '2015-01-20 00:00:00-05', '978-1-60309-400-9',
    'The Freedom Rides, the bombing of the 16th Street Baptist Church, and the March on Washington.',
    ARRAY['John Lewis','Andrew Aydin'], ARRAY['Nate Powell'], NULL, ARRAY['Nate Powell'],
    192, false, ARRAY['racial violence','discrimination','police brutality'], 'teen', false, false),

(12, 4, 112, 'Book 3', 'March: Book Three', false, false, 3, '2016-08-02 00:00:00-04', '978-1-60309-402-3',
    'Selma, the Voting Rights Act, and the ongoing struggle for justice.',
    ARRAY['John Lewis','Andrew Aydin'], ARRAY['Nate Powell'], NULL, ARRAY['Nate Powell'],
    256, false, ARRAY['racial violence','discrimination','police brutality'], 'teen', false, false),

-- Persepolis 1, 2, Complete
(13, 5, 113, 'Vol. 1', 'The Story of a Childhood', false, false, 1, '2003-06-01 00:00:00-04', '978-0-375-71457-3',
    'Young Marjane grows up in Tehran during the Islamic Revolution, witnessing political upheaval through a child''s eyes.',
    ARRAY['Marjane Satrapi'], ARRAY['Marjane Satrapi'], NULL, ARRAY['Marjane Satrapi'],
    160, false, ARRAY['political violence','war'], 'teen', false, false),

(14, 5, 114, 'Vol. 2', 'The Story of a Return', false, false, 2, '2004-08-31 00:00:00-04', '978-0-375-71466-5',
    'Teenage Marjane navigates exile in Vienna before returning to post-revolution Iran.',
    ARRAY['Marjane Satrapi'], ARRAY['Marjane Satrapi'], NULL, ARRAY['Marjane Satrapi'],
    192, false, ARRAY['political violence','drug use'], 'teen', false, false),

(15, 5, 115, 'Complete', 'The Complete Persepolis', false, true, NULL, '2007-10-30 00:00:00-04', '978-0-375-71483-2',
    'The complete autobiographical graphic novel in a single volume.',
    ARRAY['Marjane Satrapi'], ARRAY['Marjane Satrapi'], NULL, ARRAY['Marjane Satrapi'],
    352, false, ARRAY['political violence','war','drug use'], 'teen', false, false);

SELECT setval('comic_issues_id_seq', 15);

-- ============================================================
-- COMIC ISSUE CREATORS (10)
-- ============================================================

DELETE FROM comic_issue_creators WHERE id BETWEEN 1 AND 10;

INSERT INTO comic_issue_creators (id, issue_id, creator_name, creator_role, display_order) VALUES
(1,  1, 'Brian K. Vaughan', 'writer',    1),
(2,  1, 'Fiona Staples',    'artist',    2),
(3,  4, 'Art Spiegelman',   'writer',    1),
(4,  4, 'Art Spiegelman',   'artist',    2),
(5,  7, 'Neil Gaiman',      'writer',    1),
(6,  7, 'Sam Kieth',        'artist',    2),
(7, 10, 'John Lewis',       'writer',    1),
(8, 10, 'Andrew Aydin',     'co-writer', 2),
(9, 10, 'Nate Powell',      'artist',    3),
(10,13, 'Marjane Satrapi',  'writer',    1);

SELECT setval('comic_issue_creators_id_seq', 10);

-- ============================================================
-- COMIC CONTENT ADVISORIES (5)
-- ============================================================

DELETE FROM comic_content_advisories WHERE id BETWEEN 1 AND 5;

INSERT INTO comic_content_advisories (id, issue_id, warning_type, severity, description, appears_in_pages, recurring, added_by_id) VALUES
(1, 1, 'sexual content',      'moderate', 'Contains explicit sexual content and nudity throughout the series.',                   NULL, true,  3),
(2, 4, 'genocide',            'high',     'Detailed depictions of the Holocaust including starvation, gas chambers, and mass death.', NULL, true,  3),
(3, 7, 'horror',              'moderate', 'Graphic horror imagery including body horror and disturbing dream sequences.',          '35-48', true, 3),
(4, 11,'racial violence',     'high',     'Depicts beatings, bombings, and murders during the civil rights era based on real events.', NULL, true, 3),
(5, 14,'substance use',       'mild',     'Depicts teenage drug experimentation during protagonist''s time in Vienna.',            '45-60', false, 3);

SELECT setval('comic_content_advisories_id_seq', 5);

-- ============================================================
-- SERIES READING ORDER (5)
-- ============================================================
-- One entry per series pointing to the recommended starting volume

DELETE FROM series_reading_order WHERE id BETWEEN 1 AND 5;

INSERT INTO series_reading_order (id, series_title, series_type, bibframe_work_id, sequence_number, book_title, publication_year, is_recommended_starting_point, created_by_id, verified, verified_by_id, verified_at) VALUES
(1, 'Saga',        'graphic_novel_series', 21, 1.0, 'Saga, Vol. 1',                           2012, true,  2, true, 3, '2026-03-01 10:00:00-05'),
(2, 'Maus',        'graphic_novel_series', 22, 1.0, 'Maus I: A Survivor''s Tale',              1986, true,  2, true, 3, '2026-03-01 10:05:00-05'),
(3, 'The Sandman', 'graphic_novel_series', 23, 1.0, 'The Sandman, Vol. 1: Preludes & Nocturnes', 1989, true, 2, true, 3, '2026-03-01 10:10:00-05'),
(4, 'March',       'graphic_novel_series', 24, 1.0, 'March: Book One',                         2013, true,  2, true, 3, '2026-03-01 10:15:00-05'),
(5, 'Persepolis',  'graphic_novel_series', 25, 1.0, 'Persepolis: The Story of a Childhood',     2003, true,  2, true, 3, '2026-03-01 10:20:00-05');

SELECT setval('series_reading_order_id_seq', 5);

-- ============================================================
-- SERIES RECOMMENDATIONS (6)
-- ============================================================
-- "If you liked X, try Y"

DELETE FROM series_recommendations WHERE id BETWEEN 1 AND 6;

INSERT INTO series_recommendations (id, user_id, series_title, first_book_bibframe_work_id, series_description, reason, confidence_score, related_books_or_series, viewed, viewed_at, clicked, clicked_at, added_to_wishlist, started_series, created_at, updated_at) VALUES
(1, 20, 'Maus',        22, 'Pulitzer-winning Holocaust memoir in graphic novel form.',
    'similar_genre', 0.92, 'Persepolis, March',
    true, '2026-03-15 14:00:00-04', true, '2026-03-15 14:01:00-04', true, true, '2026-03-10 09:00:00-04', '2026-03-15 14:01:00-04'),

(2, 35, 'Saga',        21, 'Epic sci-fi/fantasy romance spanning galaxies.',
    'popularity', 0.88, 'Paper Girls, Y: The Last Man',
    true, '2026-03-20 10:30:00-04', false, NULL, false, false, '2026-03-18 09:00:00-04', '2026-03-20 10:30:00-04'),

(3, 50, 'The Sandman', 23, 'Neil Gaiman''s mythological fantasy masterpiece.',
    'similar_genre', 0.85, 'Fables, Lucifer',
    false, NULL, false, NULL, false, false, '2026-04-01 09:00:00-04', '2026-04-01 09:00:00-04'),

(4, 72, 'March',       24, 'John Lewis''s civil rights memoir trilogy.',
    'editorial', 0.95, 'Maus, Persepolis, They Called Us Enemy',
    true, '2026-02-20 11:00:00-05', true, '2026-02-20 11:02:00-05', false, true, '2026-02-15 09:00:00-05', '2026-02-20 11:02:00-05'),

(5, 100, 'Persepolis',  25, 'Coming-of-age memoir set during the Iranian Revolution.',
    'similar_genre', 0.90, 'Maus, March, American Born Chinese',
    true, '2026-04-10 16:00:00-04', true, '2026-04-10 16:05:00-04', true, false, '2026-04-05 09:00:00-04', '2026-04-10 16:05:00-04'),

(6, 130, 'Saga',        21, 'Space opera meets family drama in this Image Comics hit.',
    'reading_history', 0.82, 'East of West, Descender',
    false, NULL, false, NULL, false, false, '2026-04-12 09:00:00-04', '2026-04-12 09:00:00-04');

SELECT setval('series_recommendations_id_seq', 6);

-- ============================================================
-- SERIES POPULARITY (5)
-- ============================================================

DELETE FROM series_popularity WHERE id BETWEEN 1 AND 5;

INSERT INTO series_popularity (id, series_title, patron_followers, patron_completion_count, average_rating, total_checkouts, unique_patrons_read, is_trending, trend_score, last_updated) VALUES
(1, 'Saga',        42, 18, 4.7, 55, 38, true,  8.5, '2026-04-20 00:00:00-04'),
(2, 'Maus',        35, 28, 4.9, 94, 52, false, 3.2, '2026-04-20 00:00:00-04'),
(3, 'The Sandman', 30, 12, 4.6, 49, 28, false, 4.1, '2026-04-20 00:00:00-04'),
(4, 'March',       38, 22, 4.8, 62, 44, true,  7.8, '2026-04-20 00:00:00-04'),
(5, 'Persepolis',  33, 25, 4.8, 77, 41, false, 5.0, '2026-04-20 00:00:00-04');

SELECT setval('series_popularity_id_seq', 5);

-- ============================================================
-- TRACKER AUTHORS (6)
-- ============================================================
-- Authors patrons follow for new release alerts

DELETE FROM tracker_authors WHERE id IN (
    'a0000001-0000-0000-0000-000000000001'::uuid,
    'a0000001-0000-0000-0000-000000000002'::uuid,
    'a0000001-0000-0000-0000-000000000003'::uuid,
    'a0000001-0000-0000-0000-000000000004'::uuid,
    'a0000001-0000-0000-0000-000000000005'::uuid,
    'a0000001-0000-0000-0000-000000000006'::uuid
);

INSERT INTO tracker_authors (id, name, bio, is_active, scan_frequency_days, created_at, updated_at) VALUES
('a0000001-0000-0000-0000-000000000001', 'Brian K. Vaughan',  'Writer of Saga, Y: The Last Man, and Paper Girls.',                  true, 30, NOW(), NOW()),
('a0000001-0000-0000-0000-000000000002', 'Art Spiegelman',    'Pulitzer Prize-winning author and artist of Maus.',                   true, 90, NOW(), NOW()),
('a0000001-0000-0000-0000-000000000003', 'Neil Gaiman',       'Author of The Sandman, American Gods, Coraline, and more.',           true, 14, NOW(), NOW()),
('a0000001-0000-0000-0000-000000000004', 'John Lewis',        'Civil rights leader, congressman, and author of the March trilogy.',   true, 90, NOW(), NOW()),
('a0000001-0000-0000-0000-000000000005', 'Marjane Satrapi',   'Iranian-French graphic novelist, author of Persepolis.',              true, 60, NOW(), NOW()),
('a0000001-0000-0000-0000-000000000006', 'Fiona Staples',     'Artist of Saga, known for her distinctive digital painting style.',   true, 30, NOW(), NOW());

-- ============================================================
-- TRACKER BOOKS (8)
-- ============================================================
-- Books patrons are tracking / want to read

DELETE FROM tracker_books WHERE id IN (
    'b0000001-0000-0000-0000-000000000001'::uuid,
    'b0000001-0000-0000-0000-000000000002'::uuid,
    'b0000001-0000-0000-0000-000000000003'::uuid,
    'b0000001-0000-0000-0000-000000000004'::uuid,
    'b0000001-0000-0000-0000-000000000005'::uuid,
    'b0000001-0000-0000-0000-000000000006'::uuid,
    'b0000001-0000-0000-0000-000000000007'::uuid,
    'b0000001-0000-0000-0000-000000000008'::uuid
);

INSERT INTO tracker_books (id, author_id, title, normalized_title, description, release_date, is_date_exact, status, isbn_13, publisher, page_count, language, created_at, updated_at) VALUES
('b0000001-0000-0000-0000-000000000001', 'a0000001-0000-0000-0000-000000000001',
    'Saga, Vol. 11', 'saga vol 11',
    'The latest collected volume of the epic space opera.', '2024-06-26', true,
    'released', '9781534325314', 'Image Comics', 160, 'en', NOW(), NOW()),

('b0000001-0000-0000-0000-000000000002', 'a0000001-0000-0000-0000-000000000003',
    'The Sandman: The Deluxe Edition Book Five', 'sandman deluxe edition book five',
    'Deluxe hardcover collecting the final Sandman story arcs.', '2022-11-15', true,
    'released', '9781779515165', 'DC Comics', 528, 'en', NOW(), NOW()),

('b0000001-0000-0000-0000-000000000003', 'a0000001-0000-0000-0000-000000000003',
    'Anansi Boys (Graphic Novel)', 'anansi boys graphic novel',
    'Graphic novel adaptation of Neil Gaiman''s Anansi Boys.', '2026-09-15', false,
    'announced', NULL, 'Dark Horse Comics', NULL, 'en', NOW(), NOW()),

('b0000001-0000-0000-0000-000000000004', 'a0000001-0000-0000-0000-000000000001',
    'Paper Girls: The Complete Story', 'paper girls the complete story',
    'Deluxe complete edition of the time-travel adventure series.', '2023-07-18', true,
    'released', '9781534323457', 'Image Comics', 800, 'en', NOW(), NOW()),

('b0000001-0000-0000-0000-000000000005', 'a0000001-0000-0000-0000-000000000005',
    'Woman, Life, Freedom', 'woman life freedom',
    'Marjane Satrapi''s illustrated anthology about the 2022 Iranian protests.', '2024-03-12', true,
    'released', '9780593656383', 'Penguin Books', 288, 'en', NOW(), NOW()),

('b0000001-0000-0000-0000-000000000006', 'a0000001-0000-0000-0000-000000000006',
    'Mystery Project (Fiona Staples)', 'mystery project fiona staples',
    'Unannounced new series from the artist of Saga.', NULL, false,
    'announced', NULL, NULL, NULL, 'en', NOW(), NOW()),

('b0000001-0000-0000-0000-000000000007', 'a0000001-0000-0000-0000-000000000004',
    'Run: Book One', 'run book one',
    'Spiritual sequel to March, picking up where the trilogy left off.', '2021-08-03', true,
    'released', '9781419730690', 'Abrams ComicArts', 160, 'en', NOW(), NOW()),

('b0000001-0000-0000-0000-000000000008', 'a0000001-0000-0000-0000-000000000002',
    'MetaMaus', 'metamaus',
    'Art Spiegelman revisits Maus with behind-the-scenes material and interviews.', '2011-10-04', true,
    'released', '9780375423946', 'Pantheon Books', 300, 'en', NOW(), NOW());

-- ============================================================
-- SHARED READING LISTS (3)
-- ============================================================
-- These are curated lists shared with outreach partners

DELETE FROM shared_reading_lists WHERE id BETWEEN 1 AND 3;

INSERT INTO shared_reading_lists (id, name, description, partner_id, program_id, topics, is_active, created_by_id, updated_by_id, created_at, updated_at) VALUES
(1, 'Graphic Novel Essentials',
    'Core graphic novels every library should carry. Curated for readers new to the format.',
    1, NULL,
    '["graphic novels","comics","visual storytelling"]'::json,
    true, 2, 2, '2026-01-15 10:00:00-05', '2026-04-01 09:00:00-04'),

(2, 'Award Winners 2025',
    'Graphic novels and comics that won major awards in the past year, including Eisner, Harvey, and National Book Award nominees.',
    2, NULL,
    '["awards","best of","graphic novels"]'::json,
    true, 3, 3, '2025-12-01 10:00:00-05', '2026-03-15 09:00:00-04'),

(3, 'Staff Picks: Spring 2026',
    'What our staff is reading and recommending this spring. Heavy on graphic memoirs and sci-fi comics.',
    5, NULL,
    '["staff picks","spring 2026","graphic novels","comics"]'::json,
    true, 1, 5, '2026-03-20 10:00:00-04', '2026-04-15 09:00:00-04');

SELECT setval('shared_reading_lists_id_seq', 3);

-- ============================================================
-- SHARED READING LIST ITEMS (12)
-- ============================================================

DELETE FROM shared_reading_list_items WHERE id BETWEEN 1 AND 12;

INSERT INTO shared_reading_list_items (id, reading_list_id, isbn, title, author, description, tags, librarian_notes, suggested_by_id, created_at) VALUES
-- Graphic Novel Essentials (list 1)
(1,  1, '978-0-679-40641-9', 'The Complete Maus',             'Art Spiegelman',   'The definitive Holocaust graphic novel. Pulitzer Prize winner.',
    '["memoir","holocaust","essential"]'::json, 'Always keep at least two copies in circulation.', 2, '2026-01-15 10:30:00-05'),
(2,  1, '978-1-4012-2575-6', 'The Sandman, Vol. 1',           'Neil Gaiman',      'Gateway to the Sandman universe and modern literary comics.',
    '["fantasy","mythology","essential"]'::json, 'Start here for Gaiman fans who haven''t tried comics.', 2, '2026-01-15 10:35:00-05'),
(3,  1, '978-0-375-71483-2', 'The Complete Persepolis',        'Marjane Satrapi',  'Essential memoir about growing up in revolutionary Iran.',
    '["memoir","iran","essential"]'::json, 'Great for book clubs. Pairs well with reading guides.', 2, '2026-01-15 10:40:00-05'),
(4,  1, '978-1-60309-300-2', 'March: Book One',               'John Lewis',       'Civil rights history told firsthand. National Book Award winner.',
    '["history","civil rights","essential"]'::json, 'Frequently requested by schools. Keep extra copies.', 2, '2026-01-15 10:45:00-05'),

-- Award Winners 2025 (list 2)
(5,  2, '978-1-60706-601-9', 'Saga, Vol. 1',                  'Brian K. Vaughan', 'Multiple Eisner and Harvey Award winner. The series that defined a generation of comics.',
    '["eisner","harvey","science fiction"]'::json, NULL, 3, '2025-12-01 11:00:00-05'),
(6,  2, '978-1-60309-402-3', 'March: Book Three',             'John Lewis',       'National Book Award winner 2016. Concluding volume of the trilogy.',
    '["national book award","civil rights","memoir"]'::json, NULL, 3, '2025-12-01 11:05:00-05'),
(7,  2, '978-0-394-74723-1', 'Maus I',                        'Art Spiegelman',   'Special Pulitzer Prize 1992. The first graphic novel to win.',
    '["pulitzer","holocaust","groundbreaking"]'::json, NULL, 3, '2025-12-01 11:10:00-05'),
(8,  2, '978-0-375-71457-3', 'Persepolis: The Story of a Childhood', 'Marjane Satrapi', 'Alex Award, Angouleme Coup de Coeur. International bestseller.',
    '["alex award","international","memoir"]'::json, NULL, 3, '2025-12-01 11:15:00-05'),

-- Staff Picks: Spring 2026 (list 3)
(9,  3, '978-1-60706-931-7', 'Saga, Vol. 3',                  'Brian K. Vaughan', 'Janet''s pick: "Where the series really hits its stride. Devastating cliffhanger."',
    '["staff pick","science fiction","fantasy"]'::json, NULL, 5, '2026-03-20 11:00:00-04'),
(10, 3, '978-1-4012-2599-2', 'The Sandman, Vol. 2: The Doll''s House', 'Neil Gaiman', 'Tom''s pick: "The best Sandman arc. Rose Walker''s story is unforgettable."',
    '["staff pick","fantasy","horror"]'::json, NULL, 6, '2026-03-20 11:05:00-04'),
(11, 3, '978-0-375-71466-5', 'Persepolis 2',                  'Marjane Satrapi',  'Maria''s pick: "The exile sections hit different as an adult. Essential reading."',
    '["staff pick","memoir","coming of age"]'::json, NULL, 4, '2026-03-20 11:10:00-04'),
(12, 3, '978-0-679-72977-8', 'Maus II',                       'Art Spiegelman',   'Sam''s pick: "Even more powerful than volume one. The meta-narrative is brilliant."',
    '["staff pick","memoir","holocaust"]'::json, NULL, 1, '2026-03-20 11:15:00-04');

SELECT setval('shared_reading_list_items_id_seq', 12);

COMMIT;
