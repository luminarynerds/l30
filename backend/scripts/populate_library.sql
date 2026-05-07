-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- L30 Library Data Population: Catalog Items
-- Idempotent: safe to run multiple times
BEGIN;

-- ============================================================================
-- CATALOG ITEMS (100 total)
-- ============================================================================

-- ---------------------------------------------------------------------------
-- ADULT FICTION (40 books)
-- ---------------------------------------------------------------------------

-- Literary Fiction (10)
INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-001', 'The Great Gatsby', 'F. Scott Fitzgerald', '978-0743273565', 'book', 1925, '813.52', 'FIC FITZGERALD', 'available', 'cataloged', 'public', NULL, 42, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-002', 'Beloved', 'Toni Morrison', '978-1400033416', 'book', 1987, '813.54', 'FIC MORRISON', 'available', 'cataloged', 'public', NULL, 38, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-003', 'The Goldfinch', 'Donna Tartt', '978-0316055437', 'book', 2013, '813.54', 'FIC TARTT', 'checked_out', 'cataloged', 'public', NULL, 31, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-004', 'A Little Life', 'Hanya Yanagihara', '978-0385539258', 'book', 2015, '813.6', 'FIC YANAGIHARA', 'available', 'cataloged', 'public', NULL, 22, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-005', 'Gilead', 'Marilynne Robinson', '978-0312424404', 'book', 2004, '813.54', 'FIC ROBINSON', 'available', 'cataloged', 'public', NULL, 18, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-006', 'The Road', 'Cormac McCarthy', '978-0307387899', 'book', 2006, '813.54', 'FIC MCCARTHY', 'available', 'cataloged', 'public', NULL, 35, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-007', 'Americanah', 'Chimamanda Ngozi Adichie', '978-0307455925', 'book', 2013, '823.92', 'FIC ADICHIE', 'checked_out', 'cataloged', 'public', NULL, 27, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-008', 'The Namesake', 'Jhumpa Lahiri', '978-0618485222', 'book', 2003, '813.54', 'FIC LAHIRI', 'available', 'cataloged', 'public', NULL, 29, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-009', 'Demon Copperhead', 'Barbara Kingsolver', '978-0063251922', 'book', 2022, '813.54', 'FIC KINGSOLVER', 'available', 'cataloged', 'public', NULL, 14, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-010', 'Lessons in Chemistry', 'Bonnie Garmus', '978-0385547345', 'book', 2022, '813.6', 'FIC GARMUS', 'on_hold', 'cataloged', 'public', NULL, 19, 0)
ON CONFLICT DO NOTHING;

-- Mystery (10)
INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-011', 'The Girl with the Dragon Tattoo', 'Stieg Larsson', '978-0307454546', 'book', 2005, '839.738', 'FIC LARSSON', 'available', 'cataloged', 'public', NULL, 47, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-012', 'Big Little Lies', 'Liane Moriarty', '978-0399167065', 'book', 2014, '823.92', 'FIC MORIARTY', 'available', 'cataloged', 'public', NULL, 33, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-013', 'In the Woods', 'Tana French', '978-0143113492', 'book', 2007, '823.92', 'FIC FRENCH', 'checked_out', 'cataloged', 'public', NULL, 26, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-014', 'And Then There Were None', 'Agatha Christie', '978-0062073488', 'book', 1939, '823.912', 'FIC CHRISTIE', 'available', 'cataloged', 'public', NULL, 50, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-015', 'The Woman in the Window', 'A.J. Finn', '978-0062678416', 'book', 2018, '813.6', 'FIC FINN', 'available', 'cataloged', 'public', NULL, 21, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-016', 'The Thursday Murder Club', 'Richard Osman', '978-1984880987', 'book', 2020, '823.92', 'FIC OSMAN', 'available', 'cataloged', 'public', NULL, 16, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-017', 'Still Life', 'Louise Penny', '978-0312541538', 'book', 2005, '813.6', 'FIC PENNY', 'available', 'cataloged', 'public', NULL, 24, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-018', 'The Maid', 'Nita Prose', '978-0593356159', 'book', 2022, '813.6', 'FIC PROSE', 'checked_out', 'cataloged', 'public', NULL, 12, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-019', 'The Silent Patient', 'Alex Michaelides', '978-1250301697', 'book', 2019, '823.92', 'FIC MICHAELIDES', 'available', 'cataloged', 'public', NULL, 39, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-020', 'One of Us Is Lying', 'Karen M. McManus', '978-1524714680', 'book', 2017, '813.6', 'FIC MCMANUS', 'available', 'cataloged', 'public', NULL, 28, 0)
ON CONFLICT DO NOTHING;

-- Romance (8)
INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-021', 'Beach Read', 'Emily Henry', '978-1984806734', 'book', 2020, '813.6', 'FIC HENRY', 'available', 'cataloged', 'public', NULL, 34, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-022', 'The Notebook', 'Nicholas Sparks', '978-1538764701', 'book', 1996, '813.54', 'FIC SPARKS', 'available', 'cataloged', 'public', NULL, 45, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-023', 'Outlander', 'Diana Gabaldon', '978-0440212560', 'book', 1991, '813.54', 'FIC GABALDON', 'checked_out', 'cataloged', 'public', NULL, 48, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-024', 'The Hating Game', 'Sally Thorne', '978-0062439598', 'book', 2016, '813.6', 'FIC THORNE', 'available', 'cataloged', 'public', NULL, 20, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-025', 'It Ends with Us', 'Colleen Hoover', '978-1501110368', 'book', 2016, '813.6', 'FIC HOOVER', 'on_hold', 'cataloged', 'public', NULL, 41, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-026', 'Pride and Prejudice', 'Jane Austen', '978-0141439518', 'book', 1813, '823.7', 'FIC AUSTEN', 'available', 'cataloged', 'public', NULL, 37, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-027', 'People We Meet on Vacation', 'Emily Henry', '978-1984806758', 'book', 2021, '813.6', 'FIC HENRY', 'available', 'cataloged', 'public', NULL, 25, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-028', 'The Rosie Project', 'Graeme Simsion', '978-1476729091', 'book', 2013, '823.92', 'FIC SIMSION', 'available', 'cataloged', 'public', NULL, 15, 0)
ON CONFLICT DO NOTHING;

-- Sci-Fi (6)
INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-029', 'Dune', 'Frank Herbert', '978-0441013593', 'book', 1965, '813.54', 'FIC HERBERT', 'available', 'cataloged', 'public', NULL, 44, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-030', 'The Martian', 'Andy Weir', '978-0553418026', 'book', 2014, '813.6', 'FIC WEIR', 'checked_out', 'cataloged', 'public', NULL, 36, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-031', 'Project Hail Mary', 'Andy Weir', '978-0593135204', 'book', 2021, '813.6', 'FIC WEIR', 'on_hold', 'cataloged', 'public', NULL, 30, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-032', 'Ender''s Game', 'Orson Scott Card', '978-0812550702', 'book', 1985, '813.54', 'FIC CARD', 'available', 'cataloged', 'public', NULL, 40, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-033', 'The Left Hand of Darkness', 'Ursula K. Le Guin', '978-0441478125', 'book', 1969, '813.54', 'FIC LE GUIN', 'available', 'cataloged', 'public', NULL, 23, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-034', 'Klara and the Sun', 'Kazuo Ishiguro', '978-0571364886', 'book', 2021, '823.914', 'FIC ISHIGURO', 'available', 'cataloged', 'public', NULL, 11, 0)
ON CONFLICT DO NOTHING;

-- Thriller (6)
INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-035', 'Gone Girl', 'Gillian Flynn', '978-0307588371', 'book', 2012, '813.6', 'FIC FLYNN', 'available', 'cataloged', 'public', NULL, 43, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-036', 'The Girl on the Train', 'Paula Hawkins', '978-1594634024', 'book', 2015, '823.92', 'FIC HAWKINS', 'checked_out', 'cataloged', 'public', NULL, 38, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-037', 'The Da Vinci Code', 'Dan Brown', '978-0307474278', 'book', 2003, '813.54', 'FIC BROWN', 'available', 'cataloged', 'public', NULL, 49, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-038', 'Where the Crawdads Sing', 'Delia Owens', '978-0735219090', 'book', 2018, '813.6', 'FIC OWENS', 'available', 'cataloged', 'public', NULL, 46, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-039', 'The Couple Next Door', 'Shari Lapena', '978-0735221109', 'book', 2016, '813.6', 'FIC LAPENA', 'available', 'cataloged', 'public', NULL, 17, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-040', 'Dark Places', 'Gillian Flynn', '978-0307341570', 'book', 2009, '813.6', 'FIC FLYNN', 'available', 'cataloged', 'public', NULL, 22, 0)
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- ADULT NONFICTION (15 books)
-- ---------------------------------------------------------------------------

-- History (3)
INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-041', 'Sapiens: A Brief History of Humankind', 'Yuval Noah Harari', '978-0062316097', 'book', 2015, '909', '909 HAR', 'available', 'cataloged', 'public', NULL, 32, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-042', 'The Devil in the White City', 'Erik Larson', '978-0375725609', 'book', 2003, '364.1523', '364.15 LAR', 'available', 'cataloged', 'public', NULL, 28, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-043', 'Team of Rivals', 'Doris Kearns Goodwin', '978-0743270755', 'book', 2005, '973.7092', '973.7 GOO', 'checked_out', 'cataloged', 'public', NULL, 19, 0)
ON CONFLICT DO NOTHING;

-- Science (3)
INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-044', 'A Short History of Nearly Everything', 'Bill Bryson', '978-0767908184', 'book', 2003, '500', '500 BRY', 'available', 'cataloged', 'public', NULL, 35, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-045', 'The Immortal Life of Henrietta Lacks', 'Rebecca Skloot', '978-1400052189', 'book', 2010, '616.027', '616.02 SKL', 'available', 'cataloged', 'public', NULL, 26, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-046', 'Cosmos', 'Carl Sagan', '978-0345539434', 'book', 1980, '520', '520 SAG', 'available', 'cataloged', 'public', NULL, 41, 0)
ON CONFLICT DO NOTHING;

-- Memoir (3)
INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-047', 'Educated', 'Tara Westover', '978-0399590504', 'book', 2018, '371.04092', '371.04 WES', 'checked_out', 'cataloged', 'public', NULL, 37, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-048', 'When Breath Becomes Air', 'Paul Kalanithi', '978-0812988406', 'book', 2016, '616.99494', '616.99 KAL', 'available', 'cataloged', 'public', NULL, 30, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-049', 'Becoming', 'Michelle Obama', '978-1524763138', 'book', 2018, '973.932092', '973.93 OBA', 'available', 'cataloged', 'public', NULL, 44, 0)
ON CONFLICT DO NOTHING;

-- Cooking (3)
INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-050', 'Salt, Fat, Acid, Heat', 'Samin Nosrat', '978-1476753836', 'book', 2017, '641.5', '641.5 NOS', 'available', 'cataloged', 'public', NULL, 29, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-051', 'The Joy of Cooking', 'Irma S. Rombauer', '978-1501169717', 'book', 2019, '641.5973', '641.59 ROM', 'available', 'cataloged', 'public', NULL, 33, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-052', 'Plenty', 'Yotam Ottolenghi', '978-1452101248', 'book', 2011, '641.5636', '641.56 OTT', 'on_hold', 'cataloged', 'public', NULL, 18, 0)
ON CONFLICT DO NOTHING;

-- Self-Help (3)
INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-053', 'Atomic Habits', 'James Clear', '978-0735211292', 'book', 2018, '158.1', '158.1 CLE', 'available', 'cataloged', 'public', NULL, 46, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-054', 'Thinking, Fast and Slow', 'Daniel Kahneman', '978-0374533557', 'book', 2011, '153.42', '153.42 KAH', 'available', 'cataloged', 'public', NULL, 24, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-055', 'The Body Keeps the Score', 'Bessel van der Kolk', '978-0143127741', 'book', 2014, '616.8521', '616.85 VAN', 'checked_out', 'cataloged', 'public', NULL, 39, 0)
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- CHILDREN'S BOOKS (15)
-- ---------------------------------------------------------------------------

-- Picture Books (8)
INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-056', 'Goodnight Moon', 'Margaret Wise Brown', '978-0694003617', 'book', 1947, 'E', 'E BROWN', 'available', 'cataloged', 'public', NULL, 50, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-057', 'Where the Wild Things Are', 'Maurice Sendak', '978-0064431781', 'book', 1963, 'E', 'E SENDAK', 'available', 'cataloged', 'public', NULL, 48, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-058', 'The Very Hungry Caterpillar', 'Eric Carle', '978-0399226908', 'book', 1969, 'E', 'E CARLE', 'available', 'cataloged', 'public', NULL, 47, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-059', 'The Snowy Day', 'Ezra Jack Keats', '978-0140501827', 'book', 1962, 'E', 'E KEATS', 'available', 'cataloged', 'public', NULL, 36, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-060', 'Last Stop on Market Street', 'Matt de la Pena', '978-0399257742', 'book', 2015, 'E', 'E DE LA PENA', 'checked_out', 'cataloged', 'public', NULL, 22, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-061', 'The Day the Crayons Quit', 'Drew Daywalt', '978-0399255373', 'book', 2013, 'E', 'E DAYWALT', 'available', 'cataloged', 'public', NULL, 31, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-062', 'Dragons Love Tacos', 'Adam Rubin', '978-0803736801', 'book', 2012, 'E', 'E RUBIN', 'available', 'cataloged', 'public', NULL, 34, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-063', 'Ada Twist, Scientist', 'Andrea Beaty', '978-1419721373', 'book', 2016, 'E', 'E BEATY', 'available', 'cataloged', 'public', NULL, 27, 0)
ON CONFLICT DO NOTHING;

-- Chapter Books (7)
INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-064', 'Charlotte''s Web', 'E.B. White', '978-0061124952', 'book', 1952, '813.52', 'J FIC WHITE', 'available', 'cataloged', 'public', NULL, 43, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-065', 'Matilda', 'Roald Dahl', '978-0142410370', 'book', 1988, '823.914', 'J FIC DAHL', 'available', 'cataloged', 'public', NULL, 39, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-066', 'Diary of a Wimpy Kid', 'Jeff Kinney', '978-0810993136', 'book', 2007, '813.6', 'J FIC KINNEY', 'checked_out', 'cataloged', 'public', NULL, 50, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-067', 'Harry Potter and the Sorcerer''s Stone', 'J.K. Rowling', '978-0590353427', 'book', 1997, '823.914', 'J FIC ROWLING', 'available', 'cataloged', 'public', NULL, 50, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-068', 'Percy Jackson and the Lightning Thief', 'Rick Riordan', '978-0786838653', 'book', 2005, '813.54', 'J FIC RIORDAN', 'available', 'cataloged', 'public', NULL, 42, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-069', 'A Wrinkle in Time', 'Madeleine L''Engle', '978-0312367541', 'book', 1962, '813.54', 'J FIC L''ENGLE', 'available', 'cataloged', 'public', NULL, 33, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-070', 'The One and Only Ivan', 'Katherine Applegate', '978-0061992278', 'book', 2012, '813.54', 'J FIC APPLEGATE', 'on_hold', 'cataloged', 'public', NULL, 25, 0)
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- YA NOVELS (10)
-- ---------------------------------------------------------------------------

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-071', 'The Hunger Games', 'Suzanne Collins', '978-0439023481', 'book', 2008, '813.6', 'YA FIC COLLINS', 'available', 'cataloged', 'public', NULL, 49, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-072', 'The Fault in Our Stars', 'John Green', '978-0142424179', 'book', 2012, '813.6', 'YA FIC GREEN', 'available', 'cataloged', 'public', NULL, 40, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-073', 'The Hate U Give', 'Angie Thomas', '978-0062498533', 'book', 2017, '813.6', 'YA FIC THOMAS', 'checked_out', 'cataloged', 'public', NULL, 35, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-074', 'Children of Blood and Bone', 'Tomi Adeyemi', '978-1250170972', 'book', 2018, '813.6', 'YA FIC ADEYEMI', 'available', 'cataloged', 'public', NULL, 23, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-075', 'Six of Crows', 'Leigh Bardugo', '978-1627792127', 'book', 2015, '813.6', 'YA FIC BARDUGO', 'available', 'cataloged', 'public', NULL, 28, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-076', 'Speak', 'Laurie Halse Anderson', '978-0312674397', 'book', 1999, '813.54', 'YA FIC ANDERSON', 'available', 'cataloged', 'public', NULL, 31, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-077', 'The Maze Runner', 'James Dashner', '978-0385737951', 'book', 2009, '813.6', 'YA FIC DASHNER', 'available', 'cataloged', 'public', NULL, 34, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-078', 'An Ember in the Ashes', 'Sabaa Tahir', '978-1595148032', 'book', 2015, '813.6', 'YA FIC TAHIR', 'available', 'cataloged', 'public', NULL, 16, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-079', 'Divergent', 'Veronica Roth', '978-0062024039', 'book', 2011, '813.6', 'YA FIC ROTH', 'checked_out', 'cataloged', 'public', NULL, 38, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-080', 'Legendborn', 'Tracy Deonn', '978-1534441606', 'book', 2020, '813.6', 'YA FIC DEONN', 'available', 'cataloged', 'public', NULL, 13, 0)
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- DVDs (10)
-- ---------------------------------------------------------------------------

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, content_rating, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-081', 'The Wizard of Oz', 'Victor Fleming', NULL, 'dvd', 'dvd', 'pg', 1939, '791.4372', 'DVD WIZARD', 'available', 'cataloged', 'public', NULL, 38, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, content_rating, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-082', 'Finding Nemo', 'Andrew Stanton', NULL, 'dvd', 'dvd', 'g', 2003, '791.4334', 'DVD FINDING', 'available', 'cataloged', 'public', NULL, 44, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, content_rating, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-083', 'The Princess Bride', 'Rob Reiner', NULL, 'dvd', 'dvd', 'pg', 1987, '791.4372', 'DVD PRINCESS', 'available', 'cataloged', 'public', NULL, 35, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, content_rating, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-084', 'Toy Story', 'John Lasseter', NULL, 'dvd', 'dvd', 'g', 1995, '791.4334', 'DVD TOY', 'available', 'cataloged', 'public', NULL, 42, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, content_rating, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-085', 'The Sound of Music', 'Robert Wise', NULL, 'dvd', 'dvd', 'g', 1965, '791.4372', 'DVD SOUND', 'available', 'cataloged', 'public', NULL, 30, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, content_rating, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-086', 'Coco', 'Lee Unkrich', NULL, 'dvd', 'dvd', 'pg', 2017, '791.4334', 'DVD COCO', 'available', 'cataloged', 'public', NULL, 27, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, content_rating, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-087', 'E.T. the Extra-Terrestrial', 'Steven Spielberg', NULL, 'dvd', 'dvd', 'pg', 1982, '791.4372', 'DVD ET', 'available', 'cataloged', 'public', NULL, 33, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, content_rating, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-088', 'Inside Out', 'Pete Docter', NULL, 'dvd', 'dvd', 'pg', 2015, '791.4334', 'DVD INSIDE', 'checked_out', 'cataloged', 'public', NULL, 36, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, content_rating, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-089', 'The Shawshank Redemption', 'Frank Darabont', NULL, 'dvd', 'dvd', 'r', 1994, '791.4372', 'DVD SHAWSHANK', 'available', 'cataloged', 'public', NULL, 29, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, content_rating, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-090', 'Spirited Away', 'Hayao Miyazaki', NULL, 'dvd', 'dvd', 'pg', 2001, '791.4334', 'DVD SPIRITED', 'available', 'cataloged', 'public', NULL, 25, 0)
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- AUDIOBOOKS (10)
-- ---------------------------------------------------------------------------

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-091', 'Becoming', 'Michelle Obama', '978-1524774240', 'audiobook', 'cd', 2018, '973.932092', 'AB 973.93 OBA', 'available', 'cataloged', 'public', NULL, 31, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-092', 'Where the Crawdads Sing', 'Delia Owens', '978-0593105429', 'audiobook', 'cd', 2018, '813.6', 'AB FIC OWENS', 'available', 'cataloged', 'public', NULL, 28, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-093', 'Educated', 'Tara Westover', '978-0525589983', 'audiobook', 'cd', 2018, '371.04092', 'AB 371.04 WES', 'available', 'cataloged', 'public', NULL, 33, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-094', 'The Midnight Library', 'Matt Haig', '978-0593346396', 'audiobook', 'cd', 2020, '823.92', 'AB FIC HAIG', 'available', 'cataloged', 'public', NULL, 19, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-095', 'Atomic Habits', 'James Clear', '978-0593215081', 'audiobook', 'cd', 2018, '158.1', 'AB 158.1 CLE', 'available', 'cataloged', 'public', NULL, 37, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-096', 'Circe', 'Madeline Miller', '978-0316556354', 'audiobook', 'cd', 2018, '813.6', 'AB FIC MILLER', 'available', 'cataloged', 'public', NULL, 24, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-097', 'Born a Crime', 'Trevor Noah', '978-1549150470', 'audiobook', 'cd', 2016, '791.4502', 'AB 791.45 NOA', 'available', 'cataloged', 'public', NULL, 40, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-098', 'Daisy Jones & The Six', 'Taylor Jenkins Reid', '978-1984825490', 'audiobook', 'cd', 2019, '813.6', 'AB FIC REID', 'available', 'cataloged', 'public', NULL, 22, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-099', 'The House in the Cerulean Sea', 'TJ Klune', '978-1250217318', 'audiobook', 'cd', 2020, '813.6', 'AB FIC KLUNE', 'available', 'cataloged', 'public', NULL, 17, 0)
ON CONFLICT DO NOTHING;

INSERT INTO catalog_items (barcode, title, author, isbn, item_type, media_format, publication_year, dewey_decimal, call_number, status, cataloging_status, sensitivity_level, cover_url, total_checkouts, share_count)
VALUES ('L30-100', 'A Promised Land', 'Barack Obama', '978-0593294185', 'audiobook', 'cd', 2020, '973.932092', 'AB 973.93 OBA', 'available', 'cataloged', 'public', NULL, 26, 0)
ON CONFLICT DO NOTHING;


-- ============================================================================
-- ITEM COPIES (~150 total)
-- ============================================================================
-- Distribution: most items get 1-2 copies, popular items get 3
-- Locations: Main Branch, Elmdale Branch, Jamie Chick Community Annex

-- L30-001: The Great Gatsby (3 copies - classic, high demand)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-001'), 'L30-001-001', 1, 'good', '2022-03-15', 'Main Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-001'), 'L30-001-002', 2, 'fair', '2021-08-20', 'Elmdale Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-001'), 'L30-001-003', 3, 'new', '2024-01-10', 'Jamie Chick Community Annex', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-002: Beloved (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-002'), 'L30-002-001', 1, 'good', '2021-06-01', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-002'), 'L30-002-002', 2, 'good', '2023-02-14', 'Elmdale Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-003: The Goldfinch (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-003'), 'L30-003-001', 1, 'good', '2022-09-10', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-004: A Little Life (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-004'), 'L30-004-001', 1, 'new', '2024-03-22', 'Main Branch', 19.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-005: Gilead (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-005'), 'L30-005-001', 1, 'fair', '2021-01-15', 'Main Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-006: The Road (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-006'), 'L30-006-001', 1, 'good', '2022-05-18', 'Main Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-006'), 'L30-006-002', 2, 'fair', '2021-11-03', 'Jamie Chick Community Annex', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-007: Americanah (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-007'), 'L30-007-001', 1, 'good', '2023-04-07', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-008: The Namesake (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-008'), 'L30-008-001', 1, 'fair', '2021-07-22', 'Elmdale Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-009: Demon Copperhead (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-009'), 'L30-009-001', 1, 'new', '2023-11-15', 'Main Branch', 30.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-009'), 'L30-009-002', 2, 'new', '2024-02-01', 'Elmdale Branch', 30.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-010: Lessons in Chemistry (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-010'), 'L30-010-001', 1, 'new', '2023-06-20', 'Main Branch', 28.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-010'), 'L30-010-002', 2, 'good', '2024-01-05', 'Jamie Chick Community Annex', 28.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-011: The Girl with the Dragon Tattoo (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-011'), 'L30-011-001', 1, 'fair', '2021-04-12', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-011'), 'L30-011-002', 2, 'good', '2023-01-08', 'Elmdale Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-012: Big Little Lies (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-012'), 'L30-012-001', 1, 'good', '2022-08-30', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-013: In the Woods (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-013'), 'L30-013-001', 1, 'good', '2022-02-17', 'Main Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-014: And Then There Were None (3 copies - all-time classic)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-014'), 'L30-014-001', 1, 'fair', '2021-02-10', 'Main Branch', 15.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-014'), 'L30-014-002', 2, 'good', '2022-07-25', 'Elmdale Branch', 15.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-014'), 'L30-014-003', 3, 'new', '2024-06-01', 'Jamie Chick Community Annex', 15.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-015: The Woman in the Window (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-015'), 'L30-015-001', 1, 'good', '2023-03-11', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-016: The Thursday Murder Club (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-016'), 'L30-016-001', 1, 'new', '2024-04-15', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-017: Still Life (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-017'), 'L30-017-001', 1, 'fair', '2021-09-22', 'Elmdale Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-018: The Maid (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-018'), 'L30-018-001', 1, 'new', '2023-08-05', 'Main Branch', 27.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-019: The Silent Patient (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-019'), 'L30-019-001', 1, 'good', '2022-01-20', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-019'), 'L30-019-002', 2, 'good', '2023-05-12', 'Jamie Chick Community Annex', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-020: One of Us Is Lying (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-020'), 'L30-020-001', 1, 'good', '2022-10-08', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-021: Beach Read (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-021'), 'L30-021-001', 1, 'good', '2022-06-15', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-021'), 'L30-021-002', 2, 'new', '2024-05-20', 'Elmdale Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-022: The Notebook (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-022'), 'L30-022-001', 1, 'fair', '2021-03-08', 'Main Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-022'), 'L30-022-002', 2, 'good', '2023-07-19', 'Jamie Chick Community Annex', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-023: Outlander (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-023'), 'L30-023-001', 1, 'fair', '2021-05-30', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-023'), 'L30-023-002', 2, 'good', '2023-09-14', 'Elmdale Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-024: The Hating Game (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-024'), 'L30-024-001', 1, 'good', '2022-04-25', 'Main Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-025: It Ends with Us (3 copies - very popular)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-025'), 'L30-025-001', 1, 'fair', '2021-10-12', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-025'), 'L30-025-002', 2, 'good', '2023-02-28', 'Elmdale Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-025'), 'L30-025-003', 3, 'new', '2024-07-01', 'Jamie Chick Community Annex', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-026: Pride and Prejudice (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-026'), 'L30-026-001', 1, 'good', '2022-11-10', 'Main Branch', 15.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-026'), 'L30-026-002', 2, 'fair', '2021-06-18', 'Elmdale Branch', 15.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-027: People We Meet on Vacation (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-027'), 'L30-027-001', 1, 'new', '2024-02-14', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-028: The Rosie Project (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-028'), 'L30-028-001', 1, 'good', '2022-07-05', 'Jamie Chick Community Annex', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-029: Dune (3 copies - perennial classic)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-029'), 'L30-029-001', 1, 'fair', '2021-01-25', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-029'), 'L30-029-002', 2, 'good', '2022-12-01', 'Elmdale Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-029'), 'L30-029-003', 3, 'new', '2024-03-15', 'Jamie Chick Community Annex', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-030: The Martian (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-030'), 'L30-030-001', 1, 'good', '2022-03-20', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-030'), 'L30-030-002', 2, 'good', '2023-06-10', 'Elmdale Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-031: Project Hail Mary (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-031'), 'L30-031-001', 1, 'new', '2023-09-01', 'Main Branch', 28.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-031'), 'L30-031-002', 2, 'new', '2024-01-20', 'Jamie Chick Community Annex', 28.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-032: Ender's Game (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-032'), 'L30-032-001', 1, 'fair', '2021-08-14', 'Main Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-032'), 'L30-032-002', 2, 'good', '2023-04-22', 'Elmdale Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-033: The Left Hand of Darkness (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-033'), 'L30-033-001', 1, 'good', '2022-06-28', 'Main Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-034: Klara and the Sun (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-034'), 'L30-034-001', 1, 'new', '2024-05-10', 'Main Branch', 27.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-035: Gone Girl (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-035'), 'L30-035-001', 1, 'fair', '2021-05-15', 'Main Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-035'), 'L30-035-002', 2, 'good', '2023-08-20', 'Elmdale Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-036: The Girl on the Train (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-036'), 'L30-036-001', 1, 'good', '2022-04-10', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-037: The Da Vinci Code (3 copies - blockbuster)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-037'), 'L30-037-001', 1, 'fair', '2021-02-28', 'Main Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-037'), 'L30-037-002', 2, 'fair', '2021-07-15', 'Elmdale Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-037'), 'L30-037-003', 3, 'good', '2023-03-05', 'Jamie Chick Community Annex', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-038: Where the Crawdads Sing (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-038'), 'L30-038-001', 1, 'good', '2022-01-15', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-038'), 'L30-038-002', 2, 'good', '2023-10-08', 'Elmdale Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-039: The Couple Next Door (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-039'), 'L30-039-001', 1, 'good', '2023-01-22', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-040: Dark Places (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-040'), 'L30-040-001', 1, 'good', '2022-09-30', 'Jamie Chick Community Annex', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-041: Sapiens (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-041'), 'L30-041-001', 1, 'good', '2022-02-08', 'Main Branch', 22.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-041'), 'L30-041-002', 2, 'good', '2023-07-15', 'Elmdale Branch', 22.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-042: The Devil in the White City (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-042'), 'L30-042-001', 1, 'good', '2022-05-05', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-043: Team of Rivals (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-043'), 'L30-043-001', 1, 'fair', '2021-09-10', 'Main Branch', 20.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-044: A Short History of Nearly Everything (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-044'), 'L30-044-001', 1, 'good', '2022-03-25', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-044'), 'L30-044-002', 2, 'fair', '2021-11-18', 'Jamie Chick Community Annex', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-045: The Immortal Life of Henrietta Lacks (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-045'), 'L30-045-001', 1, 'good', '2022-08-12', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-046: Cosmos (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-046'), 'L30-046-001', 1, 'fair', '2021-04-05', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-047: Educated (3 copies - very popular)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-047'), 'L30-047-001', 1, 'good', '2022-01-10', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-047'), 'L30-047-002', 2, 'good', '2023-04-18', 'Elmdale Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-047'), 'L30-047-003', 3, 'new', '2024-06-22', 'Jamie Chick Community Annex', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-048: When Breath Becomes Air (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-048'), 'L30-048-001', 1, 'good', '2022-10-20', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-049: Becoming (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-049'), 'L30-049-001', 1, 'good', '2022-06-01', 'Main Branch', 20.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-049'), 'L30-049-002', 2, 'new', '2024-03-08', 'Elmdale Branch', 20.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-050: Salt, Fat, Acid, Heat (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-050'), 'L30-050-001', 1, 'good', '2023-02-05', 'Main Branch', 35.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-051: The Joy of Cooking (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-051'), 'L30-051-001', 1, 'good', '2022-04-18', 'Main Branch', 35.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-051'), 'L30-051-002', 2, 'new', '2024-08-10', 'Elmdale Branch', 35.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-052: Plenty (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-052'), 'L30-052-001', 1, 'good', '2023-05-28', 'Main Branch', 30.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-053: Atomic Habits (3 copies - very popular)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-053'), 'L30-053-001', 1, 'fair', '2021-07-12', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-053'), 'L30-053-002', 2, 'good', '2023-01-30', 'Elmdale Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-053'), 'L30-053-003', 3, 'new', '2024-09-01', 'Jamie Chick Community Annex', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-054: Thinking, Fast and Slow (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-054'), 'L30-054-001', 1, 'good', '2022-11-25', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-055: The Body Keeps the Score (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-055'), 'L30-055-001', 1, 'good', '2022-07-18', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-055'), 'L30-055-002', 2, 'new', '2024-04-25', 'Elmdale Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-056: Goodnight Moon (3 copies - children's classic)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-056'), 'L30-056-001', 1, 'fair', '2021-03-15', 'Main Branch', 15.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-056'), 'L30-056-002', 2, 'good', '2023-02-20', 'Elmdale Branch', 15.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-056'), 'L30-056-003', 3, 'new', '2024-07-12', 'Jamie Chick Community Annex', 15.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-057: Where the Wild Things Are (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-057'), 'L30-057-001', 1, 'good', '2022-02-14', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-057'), 'L30-057-002', 2, 'fair', '2021-10-28', 'Elmdale Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-058: The Very Hungry Caterpillar (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-058'), 'L30-058-001', 1, 'good', '2022-08-05', 'Main Branch', 15.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-058'), 'L30-058-002', 2, 'new', '2024-02-18', 'Jamie Chick Community Annex', 15.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-059: The Snowy Day (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-059'), 'L30-059-001', 1, 'good', '2023-01-12', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-060: Last Stop on Market Street (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-060'), 'L30-060-001', 1, 'good', '2023-06-05', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-061: The Day the Crayons Quit (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-061'), 'L30-061-001', 1, 'good', '2022-05-22', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-061'), 'L30-061-002', 2, 'new', '2024-03-30', 'Elmdale Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-062: Dragons Love Tacos (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-062'), 'L30-062-001', 1, 'good', '2022-09-15', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-062'), 'L30-062-002', 2, 'good', '2023-11-05', 'Jamie Chick Community Annex', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-063: Ada Twist, Scientist (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-063'), 'L30-063-001', 1, 'new', '2024-01-15', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-064: Charlotte's Web (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-064'), 'L30-064-001', 1, 'fair', '2021-06-20', 'Main Branch', 15.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-064'), 'L30-064-002', 2, 'good', '2023-08-10', 'Elmdale Branch', 15.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-065: Matilda (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-065'), 'L30-065-001', 1, 'good', '2022-04-02', 'Main Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-065'), 'L30-065-002', 2, 'fair', '2021-12-15', 'Jamie Chick Community Annex', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-066: Diary of a Wimpy Kid (3 copies - kids favorite)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-066'), 'L30-066-001', 1, 'fair', '2021-04-25', 'Main Branch', 15.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-066'), 'L30-066-002', 2, 'good', '2023-03-18', 'Elmdale Branch', 15.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-066'), 'L30-066-003', 3, 'new', '2024-08-20', 'Jamie Chick Community Annex', 15.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-067: Harry Potter and the Sorcerer's Stone (3 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-067'), 'L30-067-001', 1, 'fair', '2021-01-05', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-067'), 'L30-067-002', 2, 'good', '2022-11-30', 'Elmdale Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-067'), 'L30-067-003', 3, 'new', '2024-05-01', 'Jamie Chick Community Annex', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-068: Percy Jackson and the Lightning Thief (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-068'), 'L30-068-001', 1, 'good', '2022-07-10', 'Main Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-068'), 'L30-068-002', 2, 'good', '2023-10-22', 'Elmdale Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-069: A Wrinkle in Time (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-069'), 'L30-069-001', 1, 'good', '2022-12-18', 'Main Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-070: The One and Only Ivan (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-070'), 'L30-070-001', 1, 'new', '2024-02-28', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-071: The Hunger Games (3 copies - massive demand)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-071'), 'L30-071-001', 1, 'fair', '2021-02-18', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-071'), 'L30-071-002', 2, 'good', '2023-05-25', 'Elmdale Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-071'), 'L30-071-003', 3, 'new', '2024-09-15', 'Jamie Chick Community Annex', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-072: The Fault in Our Stars (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-072'), 'L30-072-001', 1, 'good', '2022-03-05', 'Main Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-072'), 'L30-072-002', 2, 'good', '2023-09-28', 'Elmdale Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-073: The Hate U Give (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-073'), 'L30-073-001', 1, 'good', '2022-06-10', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-073'), 'L30-073-002', 2, 'new', '2024-04-05', 'Jamie Chick Community Annex', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-074: Children of Blood and Bone (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-074'), 'L30-074-001', 1, 'good', '2023-02-10', 'Main Branch', 19.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-075: Six of Crows (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-075'), 'L30-075-001', 1, 'good', '2023-04-15', 'Elmdale Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-076: Speak (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-076'), 'L30-076-001', 1, 'fair', '2021-08-30', 'Main Branch', 16.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-077: The Maze Runner (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-077'), 'L30-077-001', 1, 'good', '2022-10-12', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-077'), 'L30-077-002', 2, 'good', '2023-12-08', 'Elmdale Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-078: An Ember in the Ashes (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-078'), 'L30-078-001', 1, 'new', '2024-06-10', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-079: Divergent (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-079'), 'L30-079-001', 1, 'good', '2022-05-08', 'Main Branch', 17.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-079'), 'L30-079-002', 2, 'fair', '2021-11-22', 'Jamie Chick Community Annex', 17.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-080: Legendborn (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-080'), 'L30-080-001', 1, 'new', '2024-03-01', 'Main Branch', 19.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-081: The Wizard of Oz (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-081'), 'L30-081-001', 1, 'good', '2022-12-05', 'Main Branch', 20.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-082: Finding Nemo (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-082'), 'L30-082-001', 1, 'good', '2022-07-22', 'Main Branch', 20.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-082'), 'L30-082-002', 2, 'good', '2023-11-18', 'Elmdale Branch', 20.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-083: The Princess Bride (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-083'), 'L30-083-001', 1, 'good', '2023-01-25', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-084: Toy Story (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-084'), 'L30-084-001', 1, 'fair', '2021-05-10', 'Main Branch', 20.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-084'), 'L30-084-002', 2, 'good', '2023-07-30', 'Jamie Chick Community Annex', 20.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-085: The Sound of Music (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-085'), 'L30-085-001', 1, 'good', '2022-09-20', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-086: Coco (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-086'), 'L30-086-001', 1, 'new', '2024-01-28', 'Main Branch', 22.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-087: E.T. the Extra-Terrestrial (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-087'), 'L30-087-001', 1, 'good', '2022-06-22', 'Elmdale Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-088: Inside Out (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-088'), 'L30-088-001', 1, 'good', '2022-11-05', 'Main Branch', 22.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-088'), 'L30-088-002', 2, 'new', '2024-06-15', 'Jamie Chick Community Annex', 22.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-089: The Shawshank Redemption (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-089'), 'L30-089-001', 1, 'good', '2023-03-28', 'Main Branch', 18.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-090: Spirited Away (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-090'), 'L30-090-001', 1, 'good', '2023-08-15', 'Main Branch', 22.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-091: Becoming (audiobook) (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-091'), 'L30-091-001', 1, 'good', '2022-08-18', 'Main Branch', 30.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-092: Where the Crawdads Sing (audiobook) (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-092'), 'L30-092-001', 1, 'good', '2023-02-15', 'Main Branch', 32.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-093: Educated (audiobook) (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-093'), 'L30-093-001', 1, 'good', '2023-05-10', 'Main Branch', 30.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-094: The Midnight Library (audiobook) (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-094'), 'L30-094-001', 1, 'new', '2024-04-20', 'Main Branch', 28.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-095: Atomic Habits (audiobook) (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-095'), 'L30-095-001', 1, 'good', '2022-10-30', 'Main Branch', 28.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-096: Circe (audiobook) (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-096'), 'L30-096-001', 1, 'good', '2023-06-28', 'Elmdale Branch', 30.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-097: Born a Crime (audiobook) (2 copies)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-097'), 'L30-097-001', 1, 'good', '2022-04-15', 'Main Branch', 30.00, false, NULL)
ON CONFLICT DO NOTHING;
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-097'), 'L30-097-002', 2, 'new', '2024-07-25', 'Elmdale Branch', 30.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-098: Daisy Jones & The Six (audiobook) (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-098'), 'L30-098-001', 1, 'good', '2023-03-15', 'Main Branch', 32.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-099: The House in the Cerulean Sea (audiobook) (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-099'), 'L30-099-001', 1, 'new', '2024-05-18', 'Main Branch', 28.00, false, NULL)
ON CONFLICT DO NOTHING;

-- L30-100: A Promised Land (audiobook) (1 copy)
INSERT INTO item_copies (catalog_item_id, barcode, copy_number, condition, acquisition_date, location, replacement_cost, is_fragile, notes)
VALUES ((SELECT id FROM catalog_items WHERE barcode = 'L30-100'), 'L30-100-001', 1, 'good', '2023-09-08', 'Main Branch', 35.00, false, NULL)
ON CONFLICT DO NOTHING;

COMMIT;
-- L30 Library Data Population: Circulation (Checkouts, Holds, Fines)
-- Depends on: catalog_items, item_copies, users
BEGIN;

-- ============================================================
-- CHECKOUTS (15 total)
-- ============================================================

-- 10 active checkouts (due in future)
INSERT INTO checkouts (user_id, item_id, item_copy_id, status, checked_out_at, due_date, renewal_count, last_overdue_days_processed)
VALUES
  (50, (SELECT id FROM catalog_items WHERE barcode='L30-001'), (SELECT id FROM item_copies WHERE barcode='L30-001-001'), 'active', now() - interval '7 days', now() + interval '14 days', 0, 0),
  (51, (SELECT id FROM catalog_items WHERE barcode='L30-003'), (SELECT id FROM item_copies WHERE barcode='L30-003-001'), 'active', now() - interval '10 days', now() + interval '11 days', 0, 0),
  (52, (SELECT id FROM catalog_items WHERE barcode='L30-005'), (SELECT id FROM item_copies WHERE barcode='L30-005-001'), 'active', now() - interval '5 days', now() + interval '16 days', 0, 0),
  (53, (SELECT id FROM catalog_items WHERE barcode='L30-010'), (SELECT id FROM item_copies WHERE barcode='L30-010-001'), 'active', now() - interval '12 days', now() + interval '9 days', 1, 0),
  (54, (SELECT id FROM catalog_items WHERE barcode='L30-015'), (SELECT id FROM item_copies WHERE barcode='L30-015-001'), 'active', now() - interval '3 days', now() + interval '18 days', 0, 0),
  (55, (SELECT id FROM catalog_items WHERE barcode='L30-020'), (SELECT id FROM item_copies WHERE barcode='L30-020-001'), 'active', now() - interval '14 days', now() + interval '7 days', 0, 0),
  (56, (SELECT id FROM catalog_items WHERE barcode='L30-025'), (SELECT id FROM item_copies WHERE barcode='L30-025-001'), 'active', now() - interval '8 days', now() + interval '13 days', 0, 0),
  (57, (SELECT id FROM catalog_items WHERE barcode='L30-030'), (SELECT id FROM item_copies WHERE barcode='L30-030-001'), 'active', now() - interval '2 days', now() + interval '19 days', 0, 0),
  (58, (SELECT id FROM catalog_items WHERE barcode='L30-091'), (SELECT id FROM item_copies WHERE barcode='L30-091-001'), 'active', now() - interval '6 days', now() + interval '15 days', 0, 0),
  (59, (SELECT id FROM catalog_items WHERE barcode='L30-095'), (SELECT id FROM item_copies WHERE barcode='L30-095-001'), 'active', now() - interval '9 days', now() + interval '12 days', 0, 0)
ON CONFLICT DO NOTHING;

-- 3 overdue checkouts (due in past)
INSERT INTO checkouts (user_id, item_id, item_copy_id, status, checked_out_at, due_date, renewal_count, last_overdue_days_processed)
VALUES
  (60, (SELECT id FROM catalog_items WHERE barcode='L30-035'), (SELECT id FROM item_copies WHERE barcode='L30-035-001'), 'overdue', now() - interval '28 days', now() - interval '7 days', 0, 7),
  (61, (SELECT id FROM catalog_items WHERE barcode='L30-040'), (SELECT id FROM item_copies WHERE barcode='L30-040-001'), 'overdue', now() - interval '35 days', now() - interval '14 days', 1, 14),
  (62, (SELECT id FROM catalog_items WHERE barcode='L30-045'), (SELECT id FROM item_copies WHERE barcode='L30-045-001'), 'overdue', now() - interval '25 days', now() - interval '4 days', 0, 4)
ON CONFLICT DO NOTHING;

-- 2 returned today
INSERT INTO checkouts (user_id, item_id, item_copy_id, status, checked_out_at, due_date, returned_at, renewal_count, last_overdue_days_processed)
VALUES
  (63, (SELECT id FROM catalog_items WHERE barcode='L30-050'), (SELECT id FROM item_copies WHERE barcode='L30-050-001'), 'returned', now() - interval '18 days', now() + interval '3 days', now(), 0, 0),
  (64, (SELECT id FROM catalog_items WHERE barcode='L30-055'), (SELECT id FROM item_copies WHERE barcode='L30-055-001'), 'returned', now() - interval '20 days', now() + interval '1 day', now(), 0, 0)
ON CONFLICT DO NOTHING;

-- ============================================================
-- HOLDS (10 total)
-- ============================================================

-- 5 pending holds
INSERT INTO holds (user_id, item_id, pickup_location_id, status, position, patron_on_way, no_show_count)
VALUES
  (65, (SELECT id FROM catalog_items WHERE barcode='L30-002'), 1, 'pending', 1, false, 0),
  (66, (SELECT id FROM catalog_items WHERE barcode='L30-002'), 2, 'pending', 2, false, 0),
  (67, (SELECT id FROM catalog_items WHERE barcode='L30-004'), 1, 'pending', 1, false, 0),
  (50, (SELECT id FROM catalog_items WHERE barcode='L30-008'), 1, 'pending', 1, false, 0),
  (51, (SELECT id FROM catalog_items WHERE barcode='L30-012'), 3, 'pending', 1, false, 0)
ON CONFLICT DO NOTHING;

-- 3 ready holds (notified, expires in 7 days)
INSERT INTO holds (user_id, item_id, pickup_location_id, status, position, notified_at, expires_at, shelf_slot, patron_on_way, no_show_count)
VALUES
  (52, (SELECT id FROM catalog_items WHERE barcode='L30-006'), 1, 'ready', 1, now() - interval '1 day', now() + interval '6 days', 'A-12', false, 0),
  (53, (SELECT id FROM catalog_items WHERE barcode='L30-009'), 1, 'ready', 1, now() - interval '2 days', now() + interval '5 days', 'B-03', false, 0),
  (54, (SELECT id FROM catalog_items WHERE barcode='L30-014'), 2, 'ready', 1, now(), now() + interval '7 days', 'C-07', false, 0)
ON CONFLICT DO NOTHING;

-- 2 fulfilled holds
INSERT INTO holds (user_id, item_id, pickup_location_id, status, position, notified_at, patron_on_way, no_show_count)
VALUES
  (55, (SELECT id FROM catalog_items WHERE barcode='L30-018'), 1, 'fulfilled', 1, now() - interval '5 days', false, 0),
  (56, (SELECT id FROM catalog_items WHERE barcode='L30-022'), 1, 'fulfilled', 1, now() - interval '3 days', false, 0)
ON CONFLICT DO NOTHING;

-- ============================================================
-- FINES (5 total)
-- ============================================================

-- 3 unpaid fines
INSERT INTO fines (user_id, fine_type, status, amount, amount_paid, description)
VALUES
  (60, 'overdue', 'unpaid', 2.50, 0, 'Overdue: 7 days at $0.25/day'),
  (61, 'overdue', 'unpaid', 5.00, 0, 'Overdue: 14 days at $0.25/day, 1 renewal'),
  (62, 'lost_item', 'unpaid', 15.00, 0, 'Lost item replacement cost')
ON CONFLICT DO NOTHING;

-- 1 paid fine
INSERT INTO fines (user_id, fine_type, status, amount, amount_paid, description)
VALUES
  (63, 'overdue', 'paid', 1.75, 1.75, 'Overdue: 7 days - paid in full')
ON CONFLICT DO NOTHING;

-- 1 waived fine
INSERT INTO fines (user_id, fine_type, status, amount, amount_paid, description, waived_by_id)
VALUES
  (64, 'damaged_item', 'waived', 8.00, 0, 'Minor water damage to cover - waived (first offense)', 47)
ON CONFLICT DO NOTHING;

COMMIT;
BEGIN;

-- =============================================================================
-- EVENTS (20 total)
-- 5 past (last 30 days), 3 this-week, 10 upcoming (next 30 days)
-- =============================================================================

INSERT INTO events (
    title, description, start_time, end_time, location,
    is_virtual, audience, category, max_attendees,
    registration_required, is_published, is_featured, event_type, share_count
) VALUES

-- ── Past events (5) ─────────────────────────────────────────────────────────

('Toddler Story Time',
 'Join us for stories, songs, and a simple craft for little ones ages 0-5. Caregivers welcome!',
 (now() - interval '25 days')::date + time '10:00',
 (now() - interval '25 days')::date + time '10:45',
 'Main Branch - Community Room', false, 'Children (0-5)', 'Story Time',
 20, false, true, false, 'standard', 0),

('Main Street Reads Monthly Meeting',
 'This month we discuss "Demon Copperhead" by Barbara Kingsolver. New members always welcome.',
 (now() - interval '20 days')::date + time '18:30',
 (now() - interval '20 days')::date + time '20:00',
 'Elmdale Branch - Meeting Room', false, 'Adults', 'Book Club',
 15, true, true, false, 'standard', 0),

('Resume Writing Workshop',
 'Learn how to craft a standout resume. Bring a laptop or use one of ours. Printed handouts provided.',
 (now() - interval '15 days')::date + time '14:00',
 (now() - interval '15 days')::date + time '15:30',
 'Main Branch - Community Room', false, 'Adults', 'Workshop',
 12, true, true, false, 'standard', 0),

('Family Movie Friday: Encanto',
 'Popcorn and drinks provided. Rated PG. Doors open at 5:30.',
 (now() - interval '10 days')::date + time '18:00',
 (now() - interval '10 days')::date + time '20:00',
 'Main Branch - Community Room', false, 'All Ages', 'Movie Night',
 50, false, true, false, 'standard', 0),

('Tech Tuesday: Smartphone Basics',
 'Bring your phone and learn the essentials -- calls, texts, apps, and staying safe online.',
 (now() - interval '5 days')::date + time '10:00',
 (now() - interval '5 days')::date + time '11:30',
 'Elmdale Branch - Meeting Room', false, 'Seniors', 'Tech Help',
 10, true, true, false, 'standard', 0),

-- ── This-week events (3) ────────────────────────────────────────────────────

('Bilingual Story Hour',
 'Stories read in English and Spanish. Perfect for bilingual families and language learners.',
 (now())::date + time '10:00',
 (now())::date + time '10:45',
 'Main Branch - Community Room', false, 'Children (0-5)', 'Story Time',
 25, false, true, true, 'standard', 0),

('Teen Game Night',
 'Board games, card games, and video games. Snacks provided. Grades 6-12.',
 (now() + interval '1 day')::date + time '17:00',
 (now() + interval '1 day')::date + time '19:00',
 'Main Branch - Community Room', false, 'Teens', 'Teen',
 30, false, true, false, 'standard', 0),

('ESL Conversation Circle',
 'Practice English in a friendly, supportive group. All levels welcome. Free childcare available.',
 (now() + interval '2 days')::date + time '12:00',
 (now() + interval '2 days')::date + time '13:00',
 'Elmdale Branch - Meeting Room', false, 'Adults', 'Community',
 15, false, true, false, 'standard', 0),

-- ── Upcoming events (10) ────────────────────────────────────────────────────

('Local Author: Sarah Chen',
 'Sarah Chen reads from her debut novel "The Mapmaker''s Daughter" and signs copies. Books available for purchase.',
 (now() + interval '5 days')::date + time '18:00',
 (now() + interval '5 days')::date + time '19:30',
 'Main Branch - Community Room', false, 'Adults', 'Author Visit',
 40, true, true, true, 'standard', 0),

('Seed Library Exchange',
 'Swap seeds, share gardening tips, and pick up free seed packets. Master Gardener on hand for questions.',
 (now() + interval '7 days')::date + time '10:00',
 (now() + interval '7 days')::date + time '12:00',
 'Jamie Chick Community Annex', false, 'All Ages', 'Community',
 30, false, true, false, 'standard', 0),

('Intro to 3D Printing',
 'Hands-on workshop using the library''s 3D printer. Design a keychain and take it home. No experience needed.',
 (now() + interval '9 days')::date + time '14:00',
 (now() + interval '9 days')::date + time '16:00',
 'Main Branch - Community Room', false, 'Teens', 'Workshop',
 8, true, true, false, 'standard', 0),

('Manga Drawing Workshop',
 'Learn basic manga illustration techniques with local artist Kenji Watanabe. Materials provided.',
 (now() + interval '12 days')::date + time '15:00',
 (now() + interval '12 days')::date + time '17:00',
 'Main Branch - Community Room', false, 'Teens', 'Teen',
 15, true, true, false, 'standard', 0),

('Toddler Story Time',
 'Weekly stories, songs, and a simple craft for ages 0-5. No registration required.',
 (now() + interval '14 days')::date + time '10:00',
 (now() + interval '14 days')::date + time '10:45',
 'Main Branch - Community Room', false, 'Children (0-5)', 'Story Time',
 20, false, true, false, 'standard', 0),

('Tech Tuesday: Email & Video Calls',
 'Set up and use email, Zoom, and FaceTime. Bring your device or use one of ours.',
 (now() + interval '16 days')::date + time '10:00',
 (now() + interval '16 days')::date + time '11:30',
 'Elmdale Branch - Meeting Room', false, 'Seniors', 'Tech Help',
 10, true, true, false, 'standard', 0),

('Main Street Reads Monthly Meeting',
 'This month we discuss "Tomorrow, and Tomorrow, and Tomorrow" by Gabrielle Zevin.',
 (now() + interval '18 days')::date + time '18:30',
 (now() + interval '18 days')::date + time '20:00',
 'Elmdale Branch - Meeting Room', false, 'Adults', 'Book Club',
 15, true, true, false, 'standard', 0),

('Family Movie Friday: Turning Red',
 'Popcorn and drinks provided. Rated PG. Doors open at 5:30.',
 (now() + interval '20 days')::date + time '18:00',
 (now() + interval '20 days')::date + time '20:00',
 'Main Branch - Community Room', false, 'All Ages', 'Movie Night',
 50, false, true, false, 'standard', 0),

('Summer Reading Kickoff Party',
 'Sign up for the Summer Reading Challenge, enjoy crafts, face painting, and a visit from the Bookmobile.',
 (now() + interval '24 days')::date + time '11:00',
 (now() + interval '24 days')::date + time '14:00',
 'Main Branch - Community Room', false, 'All Ages', 'Community',
 100, false, true, false, 'standard', 0),

('ESL Conversation Circle',
 'Practice English in a friendly, supportive group. All levels welcome. Free childcare available.',
 (now() + interval '26 days')::date + time '12:00',
 (now() + interval '26 days')::date + time '13:00',
 'Elmdale Branch - Meeting Room', true, 'Adults', 'Community',
 20, false, true, false, 'standard', 0),

('Children''s Craft Hour: Paper Mache Animals',
 'Get messy and creative making paper mache animals. Smocks provided. Ages 6-12.',
 (now() + interval '28 days')::date + time '14:00',
 (now() + interval '28 days')::date + time '15:30',
 'Main Branch - Community Room', false, 'Children (6-12)', 'Workshop',
 15, true, true, false, 'standard', 0)

ON CONFLICT DO NOTHING;


-- =============================================================================
-- PROGRAMS (10 sessions)
-- =============================================================================

INSERT INTO programs (
    title, description, program_type, audience, program_date,
    start_time, end_time, branch_id, location_name,
    is_virtual, max_capacity, registration_required, status,
    facilitator_id, created_by_id,
    actual_attendance, registered_count, attended_count
) VALUES

-- ── Past sessions (5) ───────────────────────────────────────────────────────

('Toddler Story Time',
 'Weekly interactive story time with songs, fingerplays, and a take-home craft.',
 'storytime', 'Children (0-5)',
 (now() - interval '21 days')::date,
 '10:00', '10:45',
 1, 'Community Room', false, 20, false, 'completed', 47, 44, 15, 0, 15),

('Resume Building Basics',
 'Hands-on workshop covering resume formats, action verbs, and common mistakes.',
 'workshop', 'Adults',
 (now() - interval '14 days')::date,
 '14:00', '15:30',
 1, 'Community Room', false, 12, true, 'completed', 48, 44, 10, 10, 8),

('Intro to Library Databases',
 'Learn to search EBSCO, Gale, and other databases for research and personal interest.',
 'class', 'Adults',
 (now() - interval '10 days')::date,
 '11:00', '12:00',
 2, 'Meeting Room', false, 10, true, 'completed', 49, 44, 8, 8, 7),

('Friends of the Library Meeting',
 'Monthly business meeting of the Friends group. Open to all members.',
 'meeting', 'Adults',
 (now() - interval '7 days')::date,
 '17:30', '18:30',
 1, 'Community Room', false, 25, false, 'completed', 47, 44, 18, 0, 18),

('Bilingual Story Hour',
 'Stories read in English and Spanish with bilingual songs and rhymes.',
 'storytime', 'Children (0-5)',
 (now() - interval '3 days')::date,
 '10:00', '10:45',
 1, 'Community Room', false, 25, false, 'completed', 48, 44, 22, 0, 22),

-- ── Upcoming sessions (5) ───────────────────────────────────────────────────

('Toddler Story Time',
 'Weekly interactive story time with songs, fingerplays, and a take-home craft.',
 'storytime', 'Children (0-5)',
 (now() + interval '3 days')::date,
 '10:00', '10:45',
 1, 'Community Room', false, 20, false, 'scheduled', 47, 44, 0, 0, 0),

('Digital Literacy for Seniors',
 'Navigating the internet safely: passwords, scams, and privacy settings.',
 'class', 'Seniors',
 (now() + interval '8 days')::date,
 '10:00', '11:30',
 2, 'Meeting Room', false, 10, true, 'scheduled', 49, 44, 0, 5, 0),

('3D Printing Lab',
 'Design and print a small object using TinkerCAD and the library 3D printer.',
 'workshop', 'Teens',
 (now() + interval '12 days')::date,
 '14:00', '16:00',
 1, 'Community Room', false, 8, true, 'scheduled', 48, 44, 0, 6, 0),

('Friends of the Library Meeting',
 'Monthly business meeting of the Friends group. Open to all members.',
 'meeting', 'Adults',
 (now() + interval '21 days')::date,
 '17:30', '18:30',
 1, 'Community Room', false, 25, false, 'scheduled', 47, 44, 0, 0, 0),

('Summer Craft Workshop: Tie-Dye Totes',
 'Make a tie-dye tote bag to carry your summer reading. All materials provided.',
 'workshop', 'Children (6-12)',
 (now() + interval '25 days')::date,
 '14:00', '15:30',
 1, 'Community Room', false, 15, true, 'scheduled', 48, 44, 0, 8, 0)

ON CONFLICT DO NOTHING;


-- =============================================================================
-- READING PROGRAMS (5)
-- =============================================================================

INSERT INTO reading_programs (
    name, description, program_type, age_group,
    target_age_min, target_age_max,
    start_date, end_date,
    reading_goal_type, reading_goal_value,
    is_active, is_school_program, grade_levels, reading_levels,
    created_by_id
) VALUES

('Summer Reading Challenge 2026',
 'Read 20 books this summer and earn prizes along the way. All ages welcome!',
 'summer', 'All Ages',
 0, 99,
 '2026-06-01', '2026-08-31',
 'books', 20,
 true, false, '[]'::json, '[]'::json, 44),

('Winter Reading Bingo 2026',
 'Complete a bingo card of reading challenges during winter break. Ages 5-18.',
 'winter', 'Youth',
 5, 18,
 '2026-12-01', '2027-02-28',
 'books', 10,
 false, false, '[]'::json, '[]'::json, 44),

('1000 Books Before Kindergarten',
 'Track every book you read with your child from birth to kindergarten. It adds up faster than you think!',
 'year_round', 'Early Childhood',
 0, 5,
 '2026-01-01', '2030-12-31',
 'books', 1000,
 true, false, '[]'::json, '[]'::json, 44),

('Teen Book-to-Screen Challenge',
 'Read 5 books that have been adapted into movies or TV shows, then watch the adaptations. Compare and discuss!',
 'special', 'Teens',
 13, 18,
 '2026-04-01', '2026-09-30',
 'books', 5,
 true, false, '[]'::json, '[]'::json, 44),

('Read Across America 2026',
 'Celebrate reading with Dr. Seuss birthday week activities and a reading goal for ages 5-12.',
 'special', 'Children',
 5, 12,
 '2026-03-01', '2026-03-31',
 'books', 3,
 false, false, '[]'::json, '[]'::json, 44)

ON CONFLICT DO NOTHING;

COMMIT;
BEGIN;

-- ============================================================
-- Book Clubs
-- ============================================================
INSERT INTO book_clubs (name, description, created_by_id, status, max_members, is_public, meeting_frequency)
VALUES
  ('Main Street Reads',
   'A general fiction book club exploring contemporary and classic novels. Open to all adult readers looking for lively discussion and diverse perspectives.',
   47, 'active', 15, true, 'monthly'),
  ('Mystery & Suspense Circle',
   'For fans of whodunits, thrillers, and psychological suspense. We read one mystery novel per month and try to solve it before the last chapter.',
   48, 'active', 12, true, 'monthly'),
  ('Nonfiction Explorers',
   'Dive into the real world with biweekly discussions of history, science, memoir, and current affairs. All nonfiction genres welcome.',
   49, 'active', 10, true, 'biweekly'),
  ('Teen Page Turners',
   'A YA book club for readers ages 13-18. We tackle the best in young adult fiction, graphic novels, and genre-bending reads every two weeks.',
   47, 'active', 12, true, 'biweekly')
ON CONFLICT DO NOTHING;

-- ============================================================
-- Book Club Members
-- ============================================================

-- Main Street Reads: staff 47 facilitator, patrons 50-57
INSERT INTO book_club_members (book_club_id, user_id, role)
VALUES
  ((SELECT id FROM book_clubs WHERE name = 'Main Street Reads'), 47, 'facilitator'),
  ((SELECT id FROM book_clubs WHERE name = 'Main Street Reads'), 50, 'member'),
  ((SELECT id FROM book_clubs WHERE name = 'Main Street Reads'), 51, 'member'),
  ((SELECT id FROM book_clubs WHERE name = 'Main Street Reads'), 52, 'member'),
  ((SELECT id FROM book_clubs WHERE name = 'Main Street Reads'), 53, 'member'),
  ((SELECT id FROM book_clubs WHERE name = 'Main Street Reads'), 54, 'member'),
  ((SELECT id FROM book_clubs WHERE name = 'Main Street Reads'), 55, 'member'),
  ((SELECT id FROM book_clubs WHERE name = 'Main Street Reads'), 56, 'member'),
  ((SELECT id FROM book_clubs WHERE name = 'Main Street Reads'), 57, 'member')
ON CONFLICT DO NOTHING;

-- Mystery & Suspense Circle: staff 48 facilitator, patrons 58-62
INSERT INTO book_club_members (book_club_id, user_id, role)
VALUES
  ((SELECT id FROM book_clubs WHERE name = 'Mystery & Suspense Circle'), 48, 'facilitator'),
  ((SELECT id FROM book_clubs WHERE name = 'Mystery & Suspense Circle'), 58, 'member'),
  ((SELECT id FROM book_clubs WHERE name = 'Mystery & Suspense Circle'), 59, 'member'),
  ((SELECT id FROM book_clubs WHERE name = 'Mystery & Suspense Circle'), 60, 'member'),
  ((SELECT id FROM book_clubs WHERE name = 'Mystery & Suspense Circle'), 61, 'member'),
  ((SELECT id FROM book_clubs WHERE name = 'Mystery & Suspense Circle'), 62, 'member')
ON CONFLICT DO NOTHING;

-- Nonfiction Explorers: staff 49 facilitator, patrons 63-66
INSERT INTO book_club_members (book_club_id, user_id, role)
VALUES
  ((SELECT id FROM book_clubs WHERE name = 'Nonfiction Explorers'), 49, 'facilitator'),
  ((SELECT id FROM book_clubs WHERE name = 'Nonfiction Explorers'), 63, 'member'),
  ((SELECT id FROM book_clubs WHERE name = 'Nonfiction Explorers'), 64, 'member'),
  ((SELECT id FROM book_clubs WHERE name = 'Nonfiction Explorers'), 65, 'member'),
  ((SELECT id FROM book_clubs WHERE name = 'Nonfiction Explorers'), 66, 'member')
ON CONFLICT DO NOTHING;

-- Teen Page Turners: staff 47 facilitator, patrons 67-69, 50, 51
INSERT INTO book_club_members (book_club_id, user_id, role)
VALUES
  ((SELECT id FROM book_clubs WHERE name = 'Teen Page Turners'), 47, 'facilitator'),
  ((SELECT id FROM book_clubs WHERE name = 'Teen Page Turners'), 67, 'member'),
  ((SELECT id FROM book_clubs WHERE name = 'Teen Page Turners'), 68, 'member'),
  ((SELECT id FROM book_clubs WHERE name = 'Teen Page Turners'), 69, 'member'),
  ((SELECT id FROM book_clubs WHERE name = 'Teen Page Turners'), 50, 'member'),
  ((SELECT id FROM book_clubs WHERE name = 'Teen Page Turners'), 51, 'member')
ON CONFLICT DO NOTHING;

-- ============================================================
-- Database Subscriptions
-- ============================================================
INSERT INTO database_subscriptions
  (name, short_name, description, category, access_url,
   subscription_start, subscription_end, status, is_active,
   is_featured, display_order, annual_cost, simultaneous_users)
VALUES
  ('Ancestry Library Edition', 'ancestry',
   'Access billions of genealogy records including census data, vital records, immigration documents, and family trees. In-library use only.',
   'Genealogy', 'https://ancestry.example.com/l30',
   '2026-01-01', '2026-12-31', 'active', true,
   true, 1, 3500.00, 5),

  ('EBSCO Academic Search', 'ebsco',
   'Comprehensive academic database with full-text articles from thousands of peer-reviewed journals across all major subject areas.',
   'Research', 'https://ebsco.example.com/l30',
   '2026-01-01', '2026-12-31', 'active', true,
   false, 2, 8500.00, 10),

  ('Gale OneFile', 'gale',
   'General reference database covering news, magazines, academic journals, and primary sources. Ideal for school projects and everyday research.',
   'General Reference', 'https://gale.example.com/l30',
   '2026-01-01', '2026-12-31', 'active', true,
   true, 3, 6000.00, 15),

  ('Hoopla Digital', 'hoopla',
   'Stream and download movies, TV shows, music albums, ebooks, audiobooks, and comics with your library card. No waitlists.',
   'Streaming Media', 'https://hoopla.example.com/l30',
   '2026-01-01', '2026-12-31', 'active', true,
   true, 4, 12000.00, NULL),

  ('Libby/OverDrive', 'libby',
   'Borrow ebooks and audiobooks on your phone, tablet, or computer. The most popular digital lending platform in public libraries.',
   'Ebooks & Audiobooks', 'https://libby.example.com/l30',
   '2026-01-01', '2026-12-31', 'active', true,
   true, 5, 15000.00, NULL),

  ('Kanopy', 'kanopy',
   'Stream award-winning documentaries, indie films, classic cinema, and educational videos. Up to 10 play credits per month per patron.',
   'Streaming Films', 'https://kanopy.example.com/l30',
   '2026-01-01', '2026-12-31', 'active', true,
   false, 6, 7500.00, NULL),

  ('LinkedIn Learning', 'linkedin-learning',
   'On-demand video courses in business, technology, and creative skills taught by industry experts. Certificates of completion available.',
   'Professional Development', 'https://linkedin-learning.example.com/l30',
   '2026-01-01', '2026-12-31', 'active', true,
   false, 7, 5000.00, NULL),

  ('Mango Languages', 'mango',
   'Learn over 70 languages through interactive lessons with native-speaker audio, grammar notes, and cultural context.',
   'Language Learning', 'https://mango.example.com/l30',
   '2026-01-01', '2026-12-31', 'active', true,
   false, 8, 2500.00, NULL),

  ('NoveList Plus', 'novelist',
   'Find your next great read with personalized reading recommendations, read-alikes, series information, and book discussion guides.',
   'Reading Recommendations', 'https://novelist.example.com/l30',
   '2026-01-01', '2026-12-31', 'active', true,
   false, 9, 1800.00, 10),

  ('Consumer Reports', 'consumer-reports',
   'Unbiased product ratings, reviews, and buying guides for electronics, appliances, cars, and more. No advertising influence.',
   'Product Reviews', 'https://consumer-reports.example.com/l30',
   '2026-01-01', '2026-12-31', 'active', true,
   false, 10, 1200.00, 5),

  ('Chilton Library', 'chilton',
   'Detailed auto repair manuals and maintenance guides for most domestic and imported vehicles from 1940 to present.',
   'Auto Repair', 'https://chilton.example.com/l30',
   '2026-01-01', '2026-12-31', 'active', true,
   false, 11, 900.00, 3),

  ('LearningExpress Library', 'learningexpress',
   'Practice tests and tutorials for GED, SAT, ACT, civil service exams, U.S. citizenship, and professional licensing preparation.',
   'Test Prep', 'https://learningexpress.example.com/l30',
   '2026-01-01', '2026-12-31', 'active', true,
   false, 12, 1500.00, 10),

  ('TumbleBooks', 'tumblebooks',
   'Animated, talking picture books and chapter books for children. Includes read-along narration, puzzles, and games.',
   'Children''s Ebooks', 'https://tumblebooks.example.com/l30',
   '2026-01-01', '2026-12-31', 'active', true,
   true, 13, 800.00, NULL),

  ('PressReader', 'pressreader',
   'Full digital editions of over 7,000 newspapers and magazines from 120 countries in 60 languages. Updated daily.',
   'Newspapers & Magazines', 'https://pressreader.example.com/l30',
   '2026-01-01', '2026-12-31', 'active', true,
   false, 14, 4200.00, NULL),

  ('Pronunciator', 'pronunciator',
   'Self-paced language learning in over 160 languages with personalized courses, conversation practice, and cultural notes.',
   'Language Learning', 'https://pronunciator.example.com/l30',
   '2026-01-01', '2026-12-31', 'active', true,
   false, 15, 500.00, NULL)
ON CONFLICT DO NOTHING;

-- ============================================================
-- Announcements
-- ============================================================
INSERT INTO announcements
  (title, content, summary, category, priority, status, active, pinned,
   starts_at, ends_at, published_at,
   show_on_homepage, show_banner, dismissible,
   target_audience, created_by_id, created_by_name)
VALUES
  ('Summer Reading Program Registration Opens June 1',
   'Get ready for our biggest summer yet! The 2026 Summer Reading Program is open to all ages -- babies through adults. Register starting June 1 at the front desk or online through your library account. This year''s theme is "Read Beyond the Beaten Path." Earn prizes for every 5 hours of reading logged. Programs run June 1 through August 15.',
   'Register for the 2026 Summer Reading Program starting June 1. Open to all ages with prizes for reading milestones.',
   'programs', 'normal', 'published', true, false,
   '2026-05-15', '2026-06-15', now(),
   true, false, true,
   'all', 45, 'Admin'),

  ('Main Branch Closed Memorial Day (May 25)',
   'The Main Branch will be closed on Monday, May 25 in observance of Memorial Day. The book drop will remain open. All holds and due dates falling on May 25 will be extended to May 26. Regular hours resume Tuesday, May 26 at 9:00 AM.',
   'Library closed May 25 for Memorial Day. Regular hours resume May 26.',
   'closures', 'important', 'published', true, true,
   '2026-05-18', '2026-05-26', now(),
   true, true, false,
   'all', 45, 'Admin'),

  ('New Self-Checkout Kiosks Now Available',
   'We have installed two new self-checkout kiosks near the main entrance for faster checkouts. The kiosks accept library cards and the L30 mobile app barcode. Staff are available to help you get started. Express pickup shelves are located next to the kiosks for even quicker visits.',
   'Two new self-checkout kiosks are available near the main entrance for faster service.',
   'services', 'low', 'published', true, false,
   '2026-04-20', '2026-06-30', now(),
   true, false, true,
   'all', 45, 'Admin')
ON CONFLICT DO NOTHING;

COMMIT;
BEGIN;

-- ============================================================================
-- reading_lists
-- ============================================================================

INSERT INTO reading_lists (user_id, name, description, is_public, share_token, share_count)
VALUES
  (47, 'Staff Picks: Spring 2026', 'Our favorite reads this season', true, 'sp2026abc', 5),
  (48, 'Local History Collection', 'Books about our town and region', true, 'lhc2026def', 3),
  (49, 'Award Winners 2025', 'Pulitzer, National Book Award, and more', true, 'aw2025ghi', 4),
  (47, 'Beach Reads', 'Light and fun for summer', true, 'br2026jkl', 1),
  (48, 'New in Nonfiction', 'Recent nonfiction arrivals', true, 'nnf2026mno', 0)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- list_items
-- ============================================================================

-- Staff Picks: Spring 2026 (8 items)
INSERT INTO list_items (list_id, catalog_item_id, personal_tags)
VALUES
  ((SELECT id FROM reading_lists WHERE name = 'Staff Picks: Spring 2026'), (SELECT id FROM catalog_items WHERE barcode = 'L30-001'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Staff Picks: Spring 2026'), (SELECT id FROM catalog_items WHERE barcode = 'L30-005'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Staff Picks: Spring 2026'), (SELECT id FROM catalog_items WHERE barcode = 'L30-009'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Staff Picks: Spring 2026'), (SELECT id FROM catalog_items WHERE barcode = 'L30-013'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Staff Picks: Spring 2026'), (SELECT id FROM catalog_items WHERE barcode = 'L30-017'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Staff Picks: Spring 2026'), (SELECT id FROM catalog_items WHERE barcode = 'L30-021'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Staff Picks: Spring 2026'), (SELECT id FROM catalog_items WHERE barcode = 'L30-025'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Staff Picks: Spring 2026'), (SELECT id FROM catalog_items WHERE barcode = 'L30-029'), '[]'::json)
ON CONFLICT DO NOTHING;

-- Local History Collection (6 items)
INSERT INTO list_items (list_id, catalog_item_id, personal_tags)
VALUES
  ((SELECT id FROM reading_lists WHERE name = 'Local History Collection'), (SELECT id FROM catalog_items WHERE barcode = 'L30-002'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Local History Collection'), (SELECT id FROM catalog_items WHERE barcode = 'L30-006'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Local History Collection'), (SELECT id FROM catalog_items WHERE barcode = 'L30-010'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Local History Collection'), (SELECT id FROM catalog_items WHERE barcode = 'L30-014'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Local History Collection'), (SELECT id FROM catalog_items WHERE barcode = 'L30-018'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Local History Collection'), (SELECT id FROM catalog_items WHERE barcode = 'L30-022'), '[]'::json)
ON CONFLICT DO NOTHING;

-- Award Winners 2025 (7 items)
INSERT INTO list_items (list_id, catalog_item_id, personal_tags)
VALUES
  ((SELECT id FROM reading_lists WHERE name = 'Award Winners 2025'), (SELECT id FROM catalog_items WHERE barcode = 'L30-003'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Award Winners 2025'), (SELECT id FROM catalog_items WHERE barcode = 'L30-007'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Award Winners 2025'), (SELECT id FROM catalog_items WHERE barcode = 'L30-011'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Award Winners 2025'), (SELECT id FROM catalog_items WHERE barcode = 'L30-015'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Award Winners 2025'), (SELECT id FROM catalog_items WHERE barcode = 'L30-019'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Award Winners 2025'), (SELECT id FROM catalog_items WHERE barcode = 'L30-023'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Award Winners 2025'), (SELECT id FROM catalog_items WHERE barcode = 'L30-027'), '[]'::json)
ON CONFLICT DO NOTHING;

-- Beach Reads (5 items)
INSERT INTO list_items (list_id, catalog_item_id, personal_tags)
VALUES
  ((SELECT id FROM reading_lists WHERE name = 'Beach Reads'), (SELECT id FROM catalog_items WHERE barcode = 'L30-004'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Beach Reads'), (SELECT id FROM catalog_items WHERE barcode = 'L30-008'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Beach Reads'), (SELECT id FROM catalog_items WHERE barcode = 'L30-012'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Beach Reads'), (SELECT id FROM catalog_items WHERE barcode = 'L30-016'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'Beach Reads'), (SELECT id FROM catalog_items WHERE barcode = 'L30-020'), '[]'::json)
ON CONFLICT DO NOTHING;

-- New in Nonfiction (6 items)
INSERT INTO list_items (list_id, catalog_item_id, personal_tags)
VALUES
  ((SELECT id FROM reading_lists WHERE name = 'New in Nonfiction'), (SELECT id FROM catalog_items WHERE barcode = 'L30-030'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'New in Nonfiction'), (SELECT id FROM catalog_items WHERE barcode = 'L30-032'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'New in Nonfiction'), (SELECT id FROM catalog_items WHERE barcode = 'L30-034'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'New in Nonfiction'), (SELECT id FROM catalog_items WHERE barcode = 'L30-036'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'New in Nonfiction'), (SELECT id FROM catalog_items WHERE barcode = 'L30-038'), '[]'::json),
  ((SELECT id FROM reading_lists WHERE name = 'New in Nonfiction'), (SELECT id FROM catalog_items WHERE barcode = 'L30-040'), '[]'::json)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- board_members
-- ============================================================================

INSERT INTO board_members (user_id, full_name, email, phone, position, term_start_date, term_end_date, is_current, bio, public_email, office_hours)
VALUES
  (44, 'Patricia Chen', 'p.chen@littleschittcreek.gov', '555-0201', 'Chair',
   '2024-07-01'::timestamptz, '2027-06-30'::timestamptz, true,
   'Retired educator with 30 years in public schools. Active in community planning and historic preservation.',
   'p.chen@littleschittcreek.gov', 'First Monday of each month, 10am-12pm'),

  (45, 'Robert Williams', 'r.williams@littleschittcreek.gov', '555-0202', 'Vice Chair',
   '2024-07-01'::timestamptz, '2027-06-30'::timestamptz, true,
   'Local business owner and longtime advocate for literacy programs in underserved neighborhoods.',
   'r.williams@littleschittcreek.gov', 'By appointment'),

  (46, 'Margaret Park', 'm.park@littleschittcreek.gov', '555-0203', 'Secretary',
   '2024-07-01'::timestamptz, '2027-06-30'::timestamptz, true,
   'Attorney specializing in nonprofit law. Volunteers with the county legal aid society.',
   'm.park@littleschittcreek.gov', 'Wednesdays 2pm-4pm'),

  (47, 'David Fitzgerald', 'd.fitzgerald@littleschittcreek.gov', '555-0204', 'Treasurer',
   '2024-07-01'::timestamptz, '2027-06-30'::timestamptz, true,
   'CPA and former city auditor. Serves on the county budget advisory committee.',
   'd.fitzgerald@littleschittcreek.gov', 'By appointment'),

  (48, 'Lisa Santos', 'l.santos@littleschittcreek.gov', '555-0205', 'Member',
   '2024-07-01'::timestamptz, '2027-06-30'::timestamptz, true,
   'Parent of three and PTA president. Passionate about children''s programming and early literacy.',
   'l.santos@littleschittcreek.gov', NULL),

  (49, 'James Whitfield', 'j.whitfield@littleschittcreek.gov', '555-0206', 'Member',
   '2024-07-01'::timestamptz, '2027-06-30'::timestamptz, true,
   'Retired librarian from the state university system. Brings decades of collection development experience.',
   'j.whitfield@littleschittcreek.gov', NULL),

  (50, 'Catherine Brooks', 'c.brooks@littleschittcreek.gov', '555-0207', 'Member',
   '2024-07-01'::timestamptz, '2027-06-30'::timestamptz, true,
   'Technology consultant who helps small organizations with digital strategy. Chairs the Friends of the Library.',
   'c.brooks@littleschittcreek.gov', NULL)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- board_meetings
-- ============================================================================

-- 6 past monthly meetings (Oct 2025 - Mar 2026) + 1 upcoming (May 2026)
INSERT INTO board_meetings (meeting_type, title, description, scheduled_date, start_time, end_time, location, is_virtual, is_cancelled, quorum_met, minutes_approved, public_comment_enabled)
VALUES
  ('regular', 'Regular Board Meeting - October 2025',
   'Monthly regular meeting of the Library Board of Trustees.',
   '2025-10-14 18:00:00-04'::timestamptz,
   '2025-10-14 18:00:00-04'::timestamptz,
   '2025-10-14 19:30:00-04'::timestamptz,
   'Main Branch - Board Room', false, false, true, true, true),

  ('regular', 'Regular Board Meeting - November 2025',
   'Monthly regular meeting of the Library Board of Trustees.',
   '2025-11-11 18:00:00-05'::timestamptz,
   '2025-11-11 18:00:00-05'::timestamptz,
   '2025-11-11 19:45:00-05'::timestamptz,
   'Main Branch - Board Room', false, false, true, true, true),

  ('regular', 'Regular Board Meeting - December 2025',
   'Monthly regular meeting of the Library Board of Trustees.',
   '2025-12-09 18:00:00-05'::timestamptz,
   '2025-12-09 18:00:00-05'::timestamptz,
   '2025-12-09 19:15:00-05'::timestamptz,
   'Main Branch - Board Room', false, false, true, true, true),

  ('regular', 'Regular Board Meeting - January 2026',
   'Monthly regular meeting of the Library Board of Trustees.',
   '2026-01-13 18:00:00-05'::timestamptz,
   '2026-01-13 18:00:00-05'::timestamptz,
   '2026-01-13 19:30:00-05'::timestamptz,
   'Main Branch - Board Room', false, false, true, true, true),

  ('regular', 'Regular Board Meeting - February 2026',
   'Monthly regular meeting of the Library Board of Trustees.',
   '2026-02-10 18:00:00-05'::timestamptz,
   '2026-02-10 18:00:00-05'::timestamptz,
   '2026-02-10 20:00:00-05'::timestamptz,
   'Main Branch - Board Room', false, false, true, true, true),

  ('regular', 'Regular Board Meeting - March 2026',
   'Monthly regular meeting of the Library Board of Trustees.',
   '2026-03-10 18:00:00-04'::timestamptz,
   '2026-03-10 18:00:00-04'::timestamptz,
   '2026-03-10 19:30:00-04'::timestamptz,
   'Main Branch - Board Room', false, false, true, true, true),

  ('regular', 'Regular Board Meeting - May 2026',
   'Monthly regular meeting of the Library Board of Trustees.',
   '2026-05-12 18:00:00-04'::timestamptz,
   NULL,
   NULL,
   'Main Branch - Board Room', false, false, NULL, false, true)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- meeting_attendance
-- ============================================================================

-- October 2025: all present except user 49 (excused)
INSERT INTO meeting_attendance (meeting_id, user_id, rsvp_status, attendance_status, is_voting_member, is_guest, attended_remotely)
VALUES
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - October 2025'), 44, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - October 2025'), 45, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - October 2025'), 46, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - October 2025'), 47, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - October 2025'), 48, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - October 2025'), 49, 'not_attending', 'excused', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - October 2025'), 50, 'attending', 'present', true, false, false)
ON CONFLICT DO NOTHING;

-- November 2025: all present except user 50 (excused)
INSERT INTO meeting_attendance (meeting_id, user_id, rsvp_status, attendance_status, is_voting_member, is_guest, attended_remotely)
VALUES
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - November 2025'), 44, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - November 2025'), 45, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - November 2025'), 46, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - November 2025'), 47, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - November 2025'), 48, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - November 2025'), 49, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - November 2025'), 50, 'not_attending', 'excused', true, false, false)
ON CONFLICT DO NOTHING;

-- December 2025: all present except users 48 and 49 (excused)
INSERT INTO meeting_attendance (meeting_id, user_id, rsvp_status, attendance_status, is_voting_member, is_guest, attended_remotely)
VALUES
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - December 2025'), 44, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - December 2025'), 45, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - December 2025'), 46, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - December 2025'), 47, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - December 2025'), 48, 'not_attending', 'excused', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - December 2025'), 49, 'not_attending', 'excused', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - December 2025'), 50, 'attending', 'present', true, false, false)
ON CONFLICT DO NOTHING;

-- January 2026: all present except user 44 (excused)
INSERT INTO meeting_attendance (meeting_id, user_id, rsvp_status, attendance_status, is_voting_member, is_guest, attended_remotely)
VALUES
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - January 2026'), 44, 'not_attending', 'excused', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - January 2026'), 45, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - January 2026'), 46, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - January 2026'), 47, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - January 2026'), 48, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - January 2026'), 49, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - January 2026'), 50, 'attending', 'present', true, false, false)
ON CONFLICT DO NOTHING;

-- February 2026: all present except user 47 (excused), user 50 attended remotely
INSERT INTO meeting_attendance (meeting_id, user_id, rsvp_status, attendance_status, is_voting_member, is_guest, attended_remotely)
VALUES
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - February 2026'), 44, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - February 2026'), 45, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - February 2026'), 46, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - February 2026'), 47, 'not_attending', 'excused', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - February 2026'), 48, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - February 2026'), 49, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - February 2026'), 50, 'attending', 'present', true, false, true)
ON CONFLICT DO NOTHING;

-- March 2026: all present except user 46 (excused)
INSERT INTO meeting_attendance (meeting_id, user_id, rsvp_status, attendance_status, is_voting_member, is_guest, attended_remotely)
VALUES
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - March 2026'), 44, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - March 2026'), 45, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - March 2026'), 46, 'not_attending', 'excused', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - March 2026'), 47, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - March 2026'), 48, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - March 2026'), 49, 'attending', 'present', true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - March 2026'), 50, 'attending', 'present', true, false, false)
ON CONFLICT DO NOTHING;

-- May 2026 (upcoming): all RSVP attending, no attendance_status yet
INSERT INTO meeting_attendance (meeting_id, user_id, rsvp_status, attendance_status, is_voting_member, is_guest, attended_remotely)
VALUES
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - May 2026'), 44, 'attending', NULL, true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - May 2026'), 45, 'attending', NULL, true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - May 2026'), 46, 'attending', NULL, true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - May 2026'), 47, 'attending', NULL, true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - May 2026'), 48, 'attending', NULL, true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - May 2026'), 49, 'attending', NULL, true, false, false),
  ((SELECT id FROM board_meetings WHERE title = 'Regular Board Meeting - May 2026'), 50, 'not_attending', NULL, true, false, false)
ON CONFLICT DO NOTHING;

COMMIT;
