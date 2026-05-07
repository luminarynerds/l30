-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- ============================================================================
-- CHILDREN'S BOOKS WITH DIVERSE PROTAGONISTS (10)
-- Supports demo narrative: Rachel Kim's equity story from the podcast
-- ============================================================================

BEGIN;

INSERT INTO catalog_items (
    id, title, author, item_type, status, isbn, publisher, publication_year,
    description, subjects, call_number, dewey_decimal, page_count,
    cataloging_status, sensitivity_level, share_count, total_checkouts,
    director, actors, runtime_minutes, media_format, content_rating, disc_count, studio,
    artist, track_count, music_genre,
    platform, player_count, game_genre,
    brand, model_number, dimensions, kit_contents,
    cataloged_by_id, cataloged_at
) VALUES

(101, 'Rocket Girl: Mae Among the Stars', 'Ayana Prescott', 'book'::itemtype, 'available'::itemstatus,
 '978-0-555-01001-3', 'Firefly Press', 2024,
 'A picture book about Mae, a young Black girl who dreams of becoming an astronaut. Inspired by Mae Jemison.',
 'Children, Picture book, Astronauts, Black protagonists, STEM, Biography', 'JP PRE', NULL, 36,
 'cataloged'::catalogingstatus, 'public'::sensitivitylevel, 0, 12,
 NULL, NULL, NULL, NULL, NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL, NULL,
 5, '2024-08-15 10:00:00-04'),

(102, 'The Fastest Wheelchair in School', 'Tomoko Hayashi', 'book'::itemtype, 'available'::itemstatus,
 '978-0-555-01002-0', 'Willow Books', 2024,
 'Zara uses a wheelchair and is determined to win the school relay race. A story about speed, teamwork, and never giving up.',
 'Children, Chapter book, Disability, Wheelchair, Sports, Determination', 'JF HAY', NULL, 128,
 'cataloged'::catalogingstatus, 'public'::sensitivitylevel, 0, 8,
 NULL, NULL, NULL, NULL, NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL, NULL,
 5, '2024-08-15 10:05:00-04'),

(103, E'Abuela\'s Magic Kitchen', 'Sofia Reyes-Morales', 'book'::itemtype, 'available'::itemstatus,
 '978-0-555-01003-7', 'Marigold Press', 2023,
 'When Lucia visits her grandmother in Mexico, she discovers that recipes carry family history and a kind of magic.',
 'Children, Picture book, Hispanic, Family, Cooking, Culture, Bilingual', 'JP REY', NULL, 40,
 'cataloged'::catalogingstatus, 'public'::sensitivitylevel, 0, 15,
 NULL, NULL, NULL, NULL, NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL, NULL,
 5, '2024-07-20 10:00:00-04'),

(104, 'Two Dads and a Dinosaur', 'Chris Kellerman', 'book'::itemtype, 'available'::itemstatus,
 '978-0-555-01004-4', 'Rainbow Shelf', 2024,
 'Oliver and his two dads find a mysterious egg in the backyard. A warm, funny story about family and imagination.',
 'Children, Picture book, LGBTQ families, Two dads, Humor, Family', 'JP KEL', NULL, 32,
 'cataloged'::catalogingstatus, 'public'::sensitivitylevel, 0, 10,
 NULL, NULL, NULL, NULL, NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL, NULL,
 5, '2024-09-01 10:00:00-04'),

(105, 'Stargazer: A Navajo Sky Story', 'Yazzie Begay', 'book'::itemtype, 'available'::itemstatus,
 '978-0-555-01005-1', 'Canyon Light', 2023,
 'Kai learns to read the night sky with his grandfather, connecting Navajo star knowledge to modern astronomy.',
 'Children, Chapter book, Native American, Navajo, Astronomy, Grandparents', 'JF BEG', NULL, 96,
 'cataloged'::catalogingstatus, 'public'::sensitivitylevel, 0, 6,
 NULL, NULL, NULL, NULL, NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL, NULL,
 5, '2024-07-10 10:00:00-04'),

(106, 'My Name Is Not Hey You', 'Priya Anand', 'book'::itemtype, 'available'::itemstatus,
 '978-0-555-01006-8', 'Mango Tree Books', 2024,
 'When Ananya starts at a new school, nobody can pronounce her name. A story about identity, patience, and pride.',
 'Children, Picture book, Indian American, Names, Identity, Immigration', 'JP ANA', NULL, 40,
 'cataloged'::catalogingstatus, 'public'::sensitivitylevel, 0, 9,
 NULL, NULL, NULL, NULL, NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL, NULL,
 5, '2024-08-20 10:00:00-04'),

(107, 'The Quiet Readers Club', 'Min-Ji Park', 'book'::itemtype, 'available'::itemstatus,
 '978-0-555-01007-5', 'Gentle Pages', 2023,
 'Soo-jin starts a library club for kids who prefer quiet activities. Perfect for introverted readers.',
 'Children, Chapter book, Korean American, Libraries, Introversion, Friendship', 'JF PAR', NULL, 112,
 'cataloged'::catalogingstatus, 'public'::sensitivitylevel, 0, 11,
 NULL, NULL, NULL, NULL, NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL, NULL,
 5, '2024-06-15 10:00:00-04'),

(108, E'Benny\'s Hearing Aids Are Super Powers', 'Darren Okafor', 'book'::itemtype, 'available'::itemstatus,
 '978-0-555-01008-2', 'Bright Ear Press', 2024,
 'Benny discovers his hearing aids give him secret abilities -- or do they? A playful story about deaf pride.',
 'Children, Picture book, Deaf, Hearing aids, Disability, Superheroes', 'JP OKA', NULL, 36,
 'cataloged'::catalogingstatus, 'public'::sensitivitylevel, 0, 7,
 NULL, NULL, NULL, NULL, NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL, NULL,
 5, '2024-09-10 10:00:00-04'),

(109, 'Sisters of the Crescent Moon', 'Fatima Hassan', 'book'::itemtype, 'available'::itemstatus,
 '978-0-555-01009-9', 'Olive Branch', 2023,
 'Three Muslim sisters navigate Ramadan, school, and growing up in small-town Ohio.',
 'Children, Chapter book, Muslim, Ramadan, Sisters, Ohio, Small town', 'JF HAS', NULL, 144,
 'cataloged'::catalogingstatus, 'public'::sensitivitylevel, 0, 13,
 NULL, NULL, NULL, NULL, NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL, NULL,
 5, '2024-07-25 10:00:00-04'),

(110, 'Wheels, Wings, and Wonderful Things', 'Jordan Ellis', 'book'::itemtype, 'available'::itemstatus,
 '978-0-555-01010-5', 'Kaleidoscope Kids', 2024,
 'An anthology of short stories featuring kids with different disabilities on everyday adventures.',
 'Children, Short stories, Disability, Wheelchair, Autism, Blind, Anthology, Diverse', 'JF ELL', NULL, 180,
 'cataloged'::catalogingstatus, 'public'::sensitivitylevel, 0, 14,
 NULL, NULL, NULL, NULL, NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL, NULL,
 5, '2024-08-01 10:00:00-04');

-- Mark large print editions
UPDATE catalog_items SET is_large_print = true
WHERE title IN ('The Last Lantern on Birch Street', 'Murder at the Maple Festival');

-- Reset sequence
SELECT setval('catalog_items_id_seq', (SELECT MAX(id) FROM catalog_items));

COMMIT;
