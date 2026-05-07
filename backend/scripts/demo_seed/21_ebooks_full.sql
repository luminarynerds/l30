-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- =============================================================================
-- 21_ebooks_full.sql - Full Ebook Ecosystem: Open sources, Streaming, Access Cards
-- =============================================================================
-- Depends on: 02_users (staff: 2-15, patrons: 16-210)
-- Depends on: 03_catalog (catalog_items 1-100)
-- Depends on: 20_digital_content (streaming_service_configs 1-2)
-- =============================================================================

BEGIN;
-- Clean existing data
DELETE FROM streaming_usage_stats;
DELETE FROM streaming_checkouts;
DELETE FROM streaming_budgets;
DELETE FROM streaming_catalog_items;
DELETE FROM ebook_access_cards;
DELETE FROM ebook_card_tier_configs;
DELETE FROM digital_access_cards;
DELETE FROM digital_access_orders;
DELETE FROM collectible_cards;
DELETE FROM pod_orders;
DELETE FROM pod_title_configs;
DELETE FROM indie_ebook_versions;
DELETE FROM indie_ebook_waitlist;
DELETE FROM dmca_notices;
DELETE FROM download_anomalies;
DELETE FROM indie_ebooks;
DELETE FROM indie_authors;
DELETE FROM manybooks_favorites;
DELETE FROM manybooks_downloads;
DELETE FROM manybooks_sync_status;
DELETE FROM manybooks_books;
DELETE FROM feedbooks_favorites;
DELETE FROM feedbooks_downloads;
DELETE FROM feedbooks_sync_status;
DELETE FROM feedbooks_books;
DELETE FROM librivox_favorites;
DELETE FROM librivox_listens;
DELETE FROM librivox_sync_status;
DELETE FROM librivox_audiobooks;
DELETE FROM open_library_favorites;
DELETE FROM open_library_downloads;
DELETE FROM open_library_sync_status;
DELETE FROM open_library_books;
DELETE FROM standard_ebook_favorites;
DELETE FROM standard_ebook_downloads;
DELETE FROM standard_ebook_sync_status;
DELETE FROM standard_ebooks;
DELETE FROM gutenberg_favorites;
DELETE FROM gutenberg_downloads;
DELETE FROM gutenberg_sync_status;
DELETE FROM gutenberg_books;

-- =============================================================================
-- PROJECT GUTENBERG (10 books, downloads, favorites)
-- =============================================================================

INSERT INTO gutenberg_books (id, gutenberg_id, title, authors, subjects, bookshelves, languages, copyright_status, media_type, formats, download_count) VALUES
(1, 1342, 'Pride and Prejudice', 'Austen, Jane', 'Love stories; England -- Fiction; Social classes -- Fiction', 'Best Books Ever Listings; Harvard Classics', 'en', false, 'Text', '{"text/html": "https://www.gutenberg.org/files/1342/1342-h/1342-h.htm", "application/epub+zip": "https://www.gutenberg.org/ebooks/1342.epub.images"}', 48521),
(2, 11, 'Alice''s Adventures in Wonderland', 'Carroll, Lewis', 'Fantasy fiction; Children''s stories', 'Children''s Literature', 'en', false, 'Text', '{"text/html": "https://www.gutenberg.org/files/11/11-h/11-h.htm", "application/epub+zip": "https://www.gutenberg.org/ebooks/11.epub.images"}', 32104),
(3, 84, 'Frankenstein; Or, The Modern Prometheus', 'Shelley, Mary Wollstonecraft', 'Science fiction; Horror tales; Monsters -- Fiction', 'Gothic Fiction; Movie Books', 'en', false, 'Text', '{"text/html": "https://www.gutenberg.org/files/84/84-h/84-h.htm"}', 28934),
(4, 1661, 'The Adventures of Sherlock Holmes', 'Doyle, Arthur Conan', 'Detective and mystery stories; Holmes, Sherlock (Fictitious character) -- Fiction', 'Best Books Ever Listings; Detective Fiction', 'en', false, 'Text', '{"text/html": "https://www.gutenberg.org/files/1661/1661-h/1661-h.htm"}', 41230),
(5, 345, 'Dracula', 'Stoker, Bram', 'Horror tales; Vampires -- Fiction; Transylvania (Romania) -- Fiction', 'Gothic Fiction; Movie Books', 'en', false, 'Text', '{"text/html": "https://www.gutenberg.org/files/345/345-h/345-h.htm"}', 25678),
(6, 2701, 'Moby Dick; Or, The Whale', 'Melville, Herman', 'Whaling -- Fiction; Sea stories; Whaling ships -- Fiction', 'Best Books Ever Listings', 'en', false, 'Text', '{"text/html": "https://www.gutenberg.org/files/2701/2701-h/2701-h.htm"}', 19432),
(7, 1952, 'The Yellow Wallpaper', 'Gilman, Charlotte Perkins', 'Psychological fiction; Married women -- Psychology -- Fiction', 'Best Books Ever Listings', 'en', false, 'Text', '{"text/html": "https://www.gutenberg.org/files/1952/1952-h/1952-h.htm"}', 15890),
(8, 174, 'The Picture of Dorian Gray', 'Wilde, Oscar', 'Appearance (Philosophy) -- Fiction; Conduct of life -- Fiction', 'Best Books Ever Listings; Movie Books', 'en', false, 'Text', '{"text/html": "https://www.gutenberg.org/files/174/174-h/174-h.htm"}', 22156),
(9, 46, 'A Christmas Carol in Prose; Being a Ghost Story of Christmas', 'Dickens, Charles', 'Christmas stories; Ghost stories; Misers -- Fiction', 'Children''s Literature; Christmas', 'en', false, 'Text', '{"text/html": "https://www.gutenberg.org/files/46/46-h/46-h.htm"}', 31002),
(10, 76, 'Adventures of Huckleberry Finn', 'Twain, Mark', 'Boys -- Fiction; Race relations -- Fiction; Mississippi River -- Fiction', 'Best Books Ever Listings; Banned Books List', 'en', false, 'Text', '{"text/html": "https://www.gutenberg.org/files/76/76-h/76-h.htm"}', 27543);

SELECT setval('gutenberg_books_id_seq', 10);

INSERT INTO gutenberg_sync_status (id, last_full_sync_at, last_incremental_sync_at, total_books_synced, last_synced_page, is_syncing, sync_started_at, sync_error) VALUES
(1, '2026-04-20 02:00:00', '2026-04-23 02:00:00', 10, 1, false, NULL, NULL);

SELECT setval('gutenberg_sync_status_id_seq', 1);

-- Patron downloads (users 20-80 are patrons)
INSERT INTO gutenberg_downloads (id, user_id, book_id, format, downloaded_at) VALUES
(1, 20, 1, 'epub', '2026-04-10 09:15:00+00'),
(2, 25, 2, 'epub', '2026-04-11 14:30:00+00'),
(3, 30, 4, 'kindle', '2026-04-12 11:00:00+00'),
(4, 35, 3, 'epub', '2026-04-13 16:45:00+00'),
(5, 40, 5, 'html', '2026-04-14 08:20:00+00'),
(6, 45, 1, 'pdf', '2026-04-15 10:30:00+00'),
(7, 50, 8, 'epub', '2026-04-16 13:15:00+00'),
(8, 55, 9, 'epub', '2026-04-17 09:00:00+00'),
(9, 60, 6, 'plain_text', '2026-04-18 15:20:00+00'),
(10, 65, 10, 'epub', '2026-04-19 11:30:00+00'),
(11, 70, 7, 'epub', '2026-04-20 14:00:00+00'),
(12, 20, 4, 'epub', '2026-04-21 09:45:00+00');

SELECT setval('gutenberg_downloads_id_seq', 12);

INSERT INTO gutenberg_favorites (id, user_id, book_id, notes, created_at) VALUES
(1, 20, 1, 'A classic for a reason', '2026-04-10 09:20:00+00'),
(2, 25, 2, NULL, '2026-04-11 14:35:00+00'),
(3, 35, 3, 'Perfect for spooky season', '2026-04-13 16:50:00+00'),
(4, 50, 8, 'Wilde is always worth rereading', '2026-04-16 13:20:00+00'),
(5, 55, 9, 'Holiday tradition', '2026-04-17 09:05:00+00'),
(6, 70, 7, 'Powerful short story', '2026-04-20 14:05:00+00');

SELECT setval('gutenberg_favorites_id_seq', 6);

-- =============================================================================
-- STANDARD EBOOKS (8 books, downloads, favorites)
-- =============================================================================

INSERT INTO standard_ebooks (id, se_identifier, title, authors, description, long_description, subjects, language, published_at, updated_at_source, word_count, reading_ease, epub_url, azw3_url, kepub_url, epub_advanced_url, cover_url, thumbnail_url, source_url, catalog_item_id) VALUES
(1, 'jane-austen/emma', 'Emma', 'Austen, Jane', 'Emma Woodhouse, handsome, clever, and rich, with a comfortable home and happy disposition.', 'A comedy of manners exploring the dangers of misconstrued romance.', 'Romance; Social satire; English literature', 'en', '1815-12-23', '2024-11-15', 160458, 'intermediate', 'https://standardebooks.org/ebooks/jane-austen/emma/downloads/jane-austen_emma.epub', 'https://standardebooks.org/ebooks/jane-austen/emma/downloads/jane-austen_emma.azw3', 'https://standardebooks.org/ebooks/jane-austen/emma/downloads/jane-austen_emma.kepub.epub', 'https://standardebooks.org/ebooks/jane-austen/emma/downloads/jane-austen_emma_advanced.epub', 'https://standardebooks.org/ebooks/jane-austen/emma/downloads/cover.jpg', 'https://standardebooks.org/ebooks/jane-austen/emma/downloads/cover-thumbnail.jpg', 'https://standardebooks.org/ebooks/jane-austen/emma', NULL),
(2, 'fyodor-dostoevsky/crime-and-punishment', 'Crime and Punishment', 'Dostoevsky, Fyodor', 'A young man commits a terrible crime and struggles with guilt and redemption.', 'One of the greatest psychological novels ever written.', 'Psychological fiction; Russian literature; Crime fiction', 'en', '1866-01-01', '2024-10-20', 211591, 'intermediate', 'https://standardebooks.org/ebooks/fyodor-dostoevsky/crime-and-punishment/downloads/crime-and-punishment.epub', NULL, NULL, NULL, 'https://standardebooks.org/ebooks/fyodor-dostoevsky/crime-and-punishment/downloads/cover.jpg', 'https://standardebooks.org/ebooks/fyodor-dostoevsky/crime-and-punishment/downloads/cover-thumbnail.jpg', 'https://standardebooks.org/ebooks/fyodor-dostoevsky/crime-and-punishment', NULL),
(3, 'charlotte-bronte/jane-eyre', 'Jane Eyre', 'Bronte, Charlotte', 'An orphaned governess finds love and independence at Thornfield Hall.', 'A groundbreaking novel of female autonomy and passion.', 'Gothic fiction; Romance; Bildungsroman', 'en', '1847-10-16', '2024-09-01', 187431, 'intermediate', 'https://standardebooks.org/ebooks/charlotte-bronte/jane-eyre/downloads/jane-eyre.epub', NULL, NULL, NULL, 'https://standardebooks.org/ebooks/charlotte-bronte/jane-eyre/downloads/cover.jpg', NULL, 'https://standardebooks.org/ebooks/charlotte-bronte/jane-eyre', NULL),
(4, 'mark-twain/the-adventures-of-tom-sawyer', 'The Adventures of Tom Sawyer', 'Twain, Mark', 'A boy grows up along the Mississippi River in the antebellum South.', 'Classic American literature about childhood, adventure, and small-town life.', 'Adventure fiction; Boys -- Fiction; Mississippi River', 'en', '1876-06-01', '2024-08-15', 70570, 'easy', 'https://standardebooks.org/ebooks/mark-twain/the-adventures-of-tom-sawyer/downloads/tom-sawyer.epub', NULL, NULL, NULL, 'https://standardebooks.org/ebooks/mark-twain/the-adventures-of-tom-sawyer/downloads/cover.jpg', NULL, 'https://standardebooks.org/ebooks/mark-twain/the-adventures-of-tom-sawyer', NULL),
(5, 'virginia-woolf/mrs-dalloway', 'Mrs Dalloway', 'Woolf, Virginia', 'A day in the life of Clarissa Dalloway as she prepares for a party in post-war London.', 'A modernist masterpiece exploring memory, time, and mental illness.', 'Modernist fiction; Stream of consciousness; London -- Fiction', 'en', '1925-05-14', '2024-07-01', 63766, 'difficult', 'https://standardebooks.org/ebooks/virginia-woolf/mrs-dalloway/downloads/mrs-dalloway.epub', NULL, NULL, NULL, 'https://standardebooks.org/ebooks/virginia-woolf/mrs-dalloway/downloads/cover.jpg', NULL, 'https://standardebooks.org/ebooks/virginia-woolf/mrs-dalloway', NULL),
(6, 'franz-kafka/the-metamorphosis', 'The Metamorphosis', 'Kafka, Franz', 'Gregor Samsa wakes one morning to find himself transformed into a monstrous insect.', 'An absurdist novella exploring alienation, guilt, and family dynamics.', 'Absurdist fiction; German literature; Novella', 'en', '1915-01-01', '2024-06-15', 21805, 'intermediate', 'https://standardebooks.org/ebooks/franz-kafka/the-metamorphosis/downloads/the-metamorphosis.epub', NULL, NULL, NULL, 'https://standardebooks.org/ebooks/franz-kafka/the-metamorphosis/downloads/cover.jpg', NULL, 'https://standardebooks.org/ebooks/franz-kafka/the-metamorphosis', NULL),
(7, 'kate-chopin/the-awakening', 'The Awakening', 'Chopin, Kate', 'Edna Pontellier begins to realize her own desires beyond her prescribed role as wife and mother.', 'A landmark novel of feminist literature set in New Orleans.', 'Feminist fiction; Domestic fiction; New Orleans -- Fiction', 'en', '1899-04-22', '2024-05-01', 50825, 'intermediate', 'https://standardebooks.org/ebooks/kate-chopin/the-awakening/downloads/the-awakening.epub', NULL, NULL, NULL, 'https://standardebooks.org/ebooks/kate-chopin/the-awakening/downloads/cover.jpg', NULL, 'https://standardebooks.org/ebooks/kate-chopin/the-awakening', NULL),
(8, 'w-e-b-du-bois/the-souls-of-black-folk', 'The Souls of Black Folk', 'Du Bois, W. E. B.', 'Seminal work on the African American experience and the concept of double consciousness.', 'A foundational text in sociology and African American studies.', 'African Americans; Race relations; Sociology', 'en', '1903-04-18', '2024-04-01', 73446, 'difficult', 'https://standardebooks.org/ebooks/w-e-b-du-bois/the-souls-of-black-folk/downloads/the-souls-of-black-folk.epub', NULL, NULL, NULL, 'https://standardebooks.org/ebooks/w-e-b-du-bois/the-souls-of-black-folk/downloads/cover.jpg', NULL, 'https://standardebooks.org/ebooks/w-e-b-du-bois/the-souls-of-black-folk', NULL);

SELECT setval('standard_ebooks_id_seq', 8);

INSERT INTO standard_ebook_sync_status (id, last_sync_at, total_books_synced, is_syncing, sync_started_at, sync_error) VALUES
(1, '2026-04-22 03:00:00', 8, false, NULL, NULL);

SELECT setval('standard_ebook_sync_status_id_seq', 1);

INSERT INTO standard_ebook_downloads (id, user_id, book_id, format, downloaded_at) VALUES
(1, 20, 1, 'epub', '2026-04-12 10:00:00+00'),
(2, 30, 2, 'epub', '2026-04-13 11:30:00+00'),
(3, 40, 3, 'epub', '2026-04-14 14:00:00+00'),
(4, 50, 5, 'epub', '2026-04-15 09:20:00+00'),
(5, 60, 6, 'epub', '2026-04-16 16:45:00+00'),
(6, 70, 8, 'epub', '2026-04-17 13:10:00+00'),
(7, 25, 4, 'epub', '2026-04-18 08:30:00+00'),
(8, 35, 7, 'epub', '2026-04-19 15:00:00+00');

SELECT setval('standard_ebook_downloads_id_seq', 8);

INSERT INTO standard_ebook_favorites (id, user_id, book_id, notes) VALUES
(1, 20, 1, 'Better typography than the Gutenberg version'),
(2, 40, 3, 'Beautiful cover design'),
(3, 60, 6, 'Quick read, unforgettable'),
(4, 70, 8, 'Essential reading');

SELECT setval('standard_ebook_favorites_id_seq', 4);

-- =============================================================================
-- OPEN LIBRARY (8 books, downloads, favorites)
-- =============================================================================

INSERT INTO open_library_books (id, ol_work_id, ol_edition_id, title, authors, subjects, languages, first_publish_year, publisher, isbn_13, isbn_10, has_fulltext, public_scan, cover_id, cover_url, availability, edition_count, catalog_item_id) VALUES
(1, 'OL45804W', 'OL7353617M', 'To Kill a Mockingbird', 'Harper Lee', 'American fiction; Race relations; Legal stories', 'eng', 1960, 'Harper Perennial', '9780061120084', '0061120081', true, false, 8228691, 'https://covers.openlibrary.org/b/id/8228691-L.jpg', '{"status": "borrow_available"}', 832, NULL),
(2, 'OL166894W', 'OL24364628M', 'The Great Gatsby', 'F. Scott Fitzgerald', 'American fiction; Jazz Age; Long Island -- Fiction', 'eng', 1925, 'Scribner', '9780743273565', '0743273567', true, false, 7222246, 'https://covers.openlibrary.org/b/id/7222246-L.jpg', '{"status": "borrow_available"}', 544, NULL),
(3, 'OL27516W', 'OL7950349M', '1984', 'George Orwell', 'Dystopian fiction; Political fiction; Totalitarianism', 'eng', 1949, 'Signet Classic', '9780451524935', '0451524934', true, false, 8575141, 'https://covers.openlibrary.org/b/id/8575141-L.jpg', '{"status": "borrow_available"}', 612, NULL),
(4, 'OL17930368W', 'OL26411053M', 'Educated', 'Tara Westover', 'Memoirs; Education; Family relationships', 'eng', 2018, 'Random House', '9780399590504', '0399590501', true, false, 9260928, 'https://covers.openlibrary.org/b/id/9260928-L.jpg', '{"status": "borrow_available"}', 89, NULL),
(5, 'OL82563W', 'OL22895148M', 'Their Eyes Were Watching God', 'Zora Neale Hurston', 'African American women -- Fiction; Florida -- Fiction', 'eng', 1937, 'Harper Perennial', '9780061120060', '0061120065', true, false, 8236381, 'https://covers.openlibrary.org/b/id/8236381-L.jpg', '{"status": "borrow_available"}', 187, NULL),
(6, 'OL151411W', 'OL7217084M', 'The Color Purple', 'Alice Walker', 'African American women -- Fiction; Epistolary fiction', 'eng', 1982, 'Mariner Books', '9780156028356', '0156028352', true, false, 6759146, 'https://covers.openlibrary.org/b/id/6759146-L.jpg', '{"status": "borrow_available"}', 234, NULL),
(7, 'OL5735363W', 'OL26335171M', 'Where the Crawdads Sing', 'Delia Owens', 'Murder -- Fiction; North Carolina -- Fiction; Isolation', 'eng', 2018, 'G.P. Putnam''s Sons', '9780735219106', '0735219109', true, false, 9344645, 'https://covers.openlibrary.org/b/id/9344645-L.jpg', '{"status": "borrow_available"}', 67, NULL),
(8, 'OL81588W', 'OL7826758M', 'Beloved', 'Toni Morrison', 'African Americans -- Fiction; Slavery -- Fiction; Ohio -- Fiction', 'eng', 1987, 'Vintage', '9781400033416', '1400033411', true, false, 8234512, 'https://covers.openlibrary.org/b/id/8234512-L.jpg', '{"status": "borrow_available"}', 312, NULL);

SELECT setval('open_library_books_id_seq', 8);

INSERT INTO open_library_sync_status (id, last_full_sync_at, last_incremental_sync_at, total_books_synced, last_synced_offset, is_syncing, sync_started_at, sync_error) VALUES
(1, '2026-04-19 04:00:00', '2026-04-23 04:00:00', 8, 8, false, NULL, NULL);

SELECT setval('open_library_sync_status_id_seq', 1);

INSERT INTO open_library_downloads (id, user_id, book_id, access_type, accessed_at) VALUES
(1, 20, 1, 'borrow', '2026-04-10 10:00:00+00'),
(2, 30, 3, 'borrow', '2026-04-11 14:20:00+00'),
(3, 40, 4, 'borrow', '2026-04-12 09:30:00+00'),
(4, 50, 2, 'borrow', '2026-04-13 16:00:00+00'),
(5, 60, 7, 'borrow', '2026-04-14 11:15:00+00'),
(6, 25, 5, 'borrow', '2026-04-15 13:45:00+00'),
(7, 35, 8, 'borrow', '2026-04-16 08:30:00+00'),
(8, 45, 6, 'borrow', '2026-04-17 15:20:00+00'),
(9, 55, 1, 'borrow', '2026-04-18 10:00:00+00'),
(10, 65, 3, 'borrow', '2026-04-19 14:30:00+00');

SELECT setval('open_library_downloads_id_seq', 10);

INSERT INTO open_library_favorites (id, user_id, book_id, notes) VALUES
(1, 20, 1, 'Required reading that actually deserves it'),
(2, 40, 4, 'Incredible memoir'),
(3, 60, 7, 'Could not put it down'),
(4, 35, 8, 'Morrison at her best'),
(5, 25, 5, NULL);

SELECT setval('open_library_favorites_id_seq', 5);

-- =============================================================================
-- LIBRIVOX AUDIOBOOKS (8 audiobooks, listens, favorites)
-- =============================================================================

INSERT INTO librivox_audiobooks (id, librivox_id, title, authors, description, genres, language, book_type, total_time, num_sections, copyright_year, url_librivox, url_project, url_rss, url_zip, sections, readers, totaltime_secs, gutenberg_id, catalog_item_id) VALUES
(1, 728, 'Pride and Prejudice', 'Jane Austen', 'A sparkling comedy of manners about five sisters and the entail on their estate.', 'Romance; Satire', 'English', 'solo', '11:35:38', 61, 1813, 'https://librivox.org/pride-and-prejudice-by-jane-austen/', 'https://www.gutenberg.org/ebooks/1342', 'https://librivox.org/rss/728', 'https://www.archive.org/download/pride_and_prejudice_0711_librivox/pride_and_prejudice_0711_librivox_64kb_mp3.zip', NULL, 'Karen Savage', 41738, 1342, NULL),
(2, 5765, 'Frankenstein', 'Mary Wollstonecraft Shelley', 'Victor Frankenstein creates a sapient creature in an unorthodox scientific experiment.', 'Horror; Science Fiction; Gothic', 'English', 'solo', '08:23:12', 29, 1818, 'https://librivox.org/frankenstein-by-mary-shelley/', 'https://www.gutenberg.org/ebooks/84', 'https://librivox.org/rss/5765', NULL, NULL, 'Various', 30192, 84, NULL),
(3, 219, 'The Adventures of Sherlock Holmes', 'Arthur Conan Doyle', 'Twelve short stories featuring the legendary detective and his companion Dr. Watson.', 'Detective Fiction; Mystery; Short Stories', 'English', 'solo', '11:31:38', 12, 1892, 'https://librivox.org/the-adventures-of-sherlock-holmes-by-sir-arthur-conan-doyle/', 'https://www.gutenberg.org/ebooks/1661', 'https://librivox.org/rss/219', NULL, NULL, 'Mark Nelson', 41498, 1661, NULL),
(4, 8042, 'Moby Dick', 'Herman Melville', 'The voyage of the whaling ship Pequod, commanded by Captain Ahab.', 'Adventure; Sea Stories; American Literature', 'English', 'group', '24:15:42', 135, 1851, 'https://librivox.org/moby-dick-by-herman-melville/', 'https://www.gutenberg.org/ebooks/2701', 'https://librivox.org/rss/8042', NULL, NULL, 'Various', 87342, 2701, NULL),
(5, 153, 'A Christmas Carol', 'Charles Dickens', 'Ebenezer Scrooge is visited by three ghosts on Christmas Eve.', 'Christmas; Ghost Stories; Classic', 'English', 'solo', '03:26:01', 5, 1843, 'https://librivox.org/a-christmas-carol-by-charles-dickens/', 'https://www.gutenberg.org/ebooks/46', 'https://librivox.org/rss/153', NULL, NULL, 'Various', 12361, 46, NULL),
(6, 2957, 'The Yellow Wallpaper', 'Charlotte Perkins Gilman', 'A woman descends into psychosis while confined to her room as a rest cure.', 'Psychological Fiction; Feminist Literature; Short Stories', 'English', 'solo', '00:48:22', 1, 1892, 'https://librivox.org/the-yellow-wallpaper-by-charlotte-perkins-gilman/', 'https://www.gutenberg.org/ebooks/1952', 'https://librivox.org/rss/2957', NULL, NULL, 'Various', 2902, 1952, NULL),
(7, 412, 'The Picture of Dorian Gray', 'Oscar Wilde', 'A beautiful young man sells his soul for eternal youth while his portrait ages.', 'Gothic; Philosophical Fiction; Victorian', 'English', 'solo', '08:05:30', 20, 1890, 'https://librivox.org/the-picture-of-dorian-gray-by-oscar-wilde/', 'https://www.gutenberg.org/ebooks/174', 'https://librivox.org/rss/412', NULL, NULL, 'Various', 29130, 174, NULL),
(8, 7684, 'The Souls of Black Folk', 'W. E. B. Du Bois', 'Fourteen essays on the African American experience at the turn of the twentieth century.', 'Sociology; African American Studies; Essays', 'English', 'group', '07:45:18', 14, 1903, 'https://librivox.org/the-souls-of-black-folk-by-w-e-b-du-bois/', 'https://www.gutenberg.org/ebooks/408', 'https://librivox.org/rss/7684', NULL, NULL, 'Various', 27918, 408, NULL);

SELECT setval('librivox_audiobooks_id_seq', 8);

INSERT INTO librivox_sync_status (id, last_sync_at, total_audiobooks_synced, last_synced_offset, is_syncing, sync_started_at, sync_error) VALUES
(1, '2026-04-21 05:00:00', 8, 8, false, NULL, NULL);

SELECT setval('librivox_sync_status_id_seq', 1);

INSERT INTO librivox_listens (id, user_id, audiobook_id, section_number, listened_at) VALUES
(1, 20, 1, 1, '2026-04-10 08:00:00+00'),
(2, 20, 1, 2, '2026-04-10 09:00:00+00'),
(3, 25, 3, 1, '2026-04-11 14:00:00+00'),
(4, 30, 5, 1, '2026-04-12 10:30:00+00'),
(5, 30, 5, 2, '2026-04-12 11:00:00+00'),
(6, 35, 2, 1, '2026-04-13 16:00:00+00'),
(7, 40, 4, 1, '2026-04-14 08:00:00+00'),
(8, 45, 6, 1, '2026-04-15 12:30:00+00'),
(9, 50, 7, 1, '2026-04-16 09:15:00+00'),
(10, 55, 8, 1, '2026-04-17 15:00:00+00'),
(11, 60, 1, 1, '2026-04-18 11:00:00+00'),
(12, 65, 3, 1, '2026-04-19 13:45:00+00'),
(13, 65, 3, 2, '2026-04-19 14:30:00+00'),
(14, 70, 5, 1, '2026-04-20 08:00:00+00'),
(15, 70, 5, 2, '2026-04-20 08:30:00+00');

SELECT setval('librivox_listens_id_seq', 15);

INSERT INTO librivox_favorites (id, user_id, audiobook_id, notes) VALUES
(1, 20, 1, 'Karen Savage does an incredible reading'),
(2, 30, 5, 'Perfect for the holidays'),
(3, 45, 6, 'Chilling performance'),
(4, 65, 3, 'Great commute listening'),
(5, 70, 5, NULL);

SELECT setval('librivox_favorites_id_seq', 5);

-- =============================================================================
-- FEEDBOOKS (6 books, downloads, favorites)
-- =============================================================================

INSERT INTO feedbooks_books (id, feedbooks_id, title, authors, summary, content, categories, language, published_at, publisher, rights, epub_url, mobi_url, pdf_url, cover_url, thumbnail_url, source_url, catalog_item_id) VALUES
(1, 'FB-12345', 'The Art of War', 'Sun Tzu', 'An ancient Chinese military treatise on warfare and strategy.', NULL, 'Philosophy; Military; Strategy', 'en', NULL, NULL, 'Public domain', 'https://www.feedbooks.com/book/the-art-of-war.epub', NULL, NULL, 'https://www.feedbooks.com/book/the-art-of-war/cover.jpg', 'https://www.feedbooks.com/book/the-art-of-war/thumb.jpg', 'https://www.feedbooks.com/book/the-art-of-war', NULL),
(2, 'FB-12346', 'Meditations', 'Marcus Aurelius', 'Personal writings of the Roman Emperor reflecting Stoic philosophy.', NULL, 'Philosophy; Stoicism; Self-Help', 'en', NULL, NULL, 'Public domain', 'https://www.feedbooks.com/book/meditations.epub', NULL, NULL, 'https://www.feedbooks.com/book/meditations/cover.jpg', NULL, 'https://www.feedbooks.com/book/meditations', NULL),
(3, 'FB-12347', 'The Republic', 'Plato', 'A Socratic dialogue concerning justice, the just city-state, and the just man.', NULL, 'Philosophy; Political Science; Classical', 'en', NULL, NULL, 'Public domain', 'https://www.feedbooks.com/book/the-republic.epub', NULL, NULL, 'https://www.feedbooks.com/book/the-republic/cover.jpg', NULL, 'https://www.feedbooks.com/book/the-republic', NULL),
(4, 'FB-12348', 'Walden', 'Henry David Thoreau', 'Reflections on simple living in natural surroundings by Walden Pond.', NULL, 'Nature; Philosophy; Transcendentalism', 'en', '1854-08-09', NULL, 'Public domain', 'https://www.feedbooks.com/book/walden.epub', NULL, 'https://www.feedbooks.com/book/walden.pdf', 'https://www.feedbooks.com/book/walden/cover.jpg', NULL, 'https://www.feedbooks.com/book/walden', NULL),
(5, 'FB-12349', 'The Prince', 'Niccolo Machiavelli', 'A treatise on political power and the nature of statecraft.', NULL, 'Political Science; Philosophy; History', 'en', '1532-01-01', NULL, 'Public domain', 'https://www.feedbooks.com/book/the-prince.epub', NULL, NULL, 'https://www.feedbooks.com/book/the-prince/cover.jpg', NULL, 'https://www.feedbooks.com/book/the-prince', NULL),
(6, 'FB-12350', 'Common Sense', 'Thomas Paine', 'A pamphlet advocating independence from Great Britain to the people in the Thirteen Colonies.', NULL, 'Political Science; American History; Revolution', 'en', '1776-01-10', NULL, 'Public domain', 'https://www.feedbooks.com/book/common-sense.epub', NULL, 'https://www.feedbooks.com/book/common-sense.pdf', 'https://www.feedbooks.com/book/common-sense/cover.jpg', NULL, 'https://www.feedbooks.com/book/common-sense', NULL);

SELECT setval('feedbooks_books_id_seq', 6);

INSERT INTO feedbooks_sync_status (id, last_sync_at, total_books_synced, is_syncing, sync_started_at, sync_error) VALUES
(1, '2026-04-20 06:00:00', 6, false, NULL, NULL);

SELECT setval('feedbooks_sync_status_id_seq', 1);

INSERT INTO feedbooks_downloads (id, user_id, book_id, format, downloaded_at) VALUES
(1, 25, 1, 'epub', '2026-04-11 10:00:00+00'),
(2, 35, 2, 'epub', '2026-04-12 14:30:00+00'),
(3, 45, 4, 'epub', '2026-04-13 09:15:00+00'),
(4, 55, 3, 'epub', '2026-04-14 16:00:00+00'),
(5, 65, 5, 'epub', '2026-04-15 11:30:00+00'),
(6, 20, 6, 'epub', '2026-04-16 08:45:00+00'),
(7, 30, 1, 'epub', '2026-04-17 13:20:00+00');

SELECT setval('feedbooks_downloads_id_seq', 7);

INSERT INTO feedbooks_favorites (id, user_id, book_id, notes) VALUES
(1, 25, 1, 'Timeless strategy'),
(2, 35, 2, 'Daily wisdom'),
(3, 45, 4, 'Made me want to go camping');

SELECT setval('feedbooks_favorites_id_seq', 3);

-- =============================================================================
-- MANYBOOKS (6 books, downloads, favorites)
-- =============================================================================

INSERT INTO manybooks_books (id, manybooks_id, title, authors, summary, categories, language, publication_year, rating, rating_count, formats, cover_url, source_url, gutenberg_id, catalog_item_id) VALUES
(1, 'MB-pride-prejudice', 'Pride and Prejudice', 'Jane Austen', 'The turbulent relationship between Elizabeth Bennet and Fitzwilliam Darcy.', 'Romance; Classic; British Literature', 'en', 1813, 4.5, 12840, '["epub", "mobi", "pdf", "txt"]', 'https://manybooks.net/covers/pride-prejudice.jpg', 'https://manybooks.net/titles/austenjaneetext98pride.html', 1342, NULL),
(2, 'MB-great-expectations', 'Great Expectations', 'Charles Dickens', 'The story of orphan Pip and his journey from poverty to gentleman.', 'Classic; British Literature; Bildungsroman', 'en', 1861, 4.2, 8932, '["epub", "mobi", "pdf"]', 'https://manybooks.net/covers/great-expectations.jpg', 'https://manybooks.net/titles/dickencharletext98great.html', 1400, NULL),
(3, 'MB-wuthering-heights', 'Wuthering Heights', 'Emily Bronte', 'A tale of passion and revenge on the Yorkshire moors.', 'Romance; Gothic; Classic', 'en', 1847, 4.1, 7654, '["epub", "mobi", "pdf"]', 'https://manybooks.net/covers/wuthering-heights.jpg', 'https://manybooks.net/titles/bronteemetext98wuthering.html', 768, NULL),
(4, 'MB-count-monte-cristo', 'The Count of Monte Cristo', 'Alexandre Dumas', 'A man wrongly imprisoned escapes and enacts elaborate revenge.', 'Adventure; Classic; French Literature', 'en', 1844, 4.6, 9123, '["epub", "mobi", "pdf"]', 'https://manybooks.net/covers/count-monte-cristo.jpg', 'https://manybooks.net/titles/dumasaletext04count.html', 1184, NULL),
(5, 'MB-war-and-peace', 'War and Peace', 'Leo Tolstoy', 'Epic chronicle of Russian society during the Napoleonic Wars.', 'Epic; Historical Fiction; Russian Literature', 'en', 1869, 4.3, 6789, '["epub", "mobi", "pdf"]', 'https://manybooks.net/covers/war-and-peace.jpg', 'https://manybooks.net/titles/tolstolntext01warandpeace.html', 2600, NULL),
(6, 'MB-tale-two-cities', 'A Tale of Two Cities', 'Charles Dickens', 'A story of love and sacrifice set during the French Revolution.', 'Historical Fiction; Classic; British Literature', 'en', 1859, 4.0, 7321, '["epub", "mobi", "pdf"]', 'https://manybooks.net/covers/tale-two-cities.jpg', 'https://manybooks.net/titles/dickencharletext98tale.html', 98, NULL);

SELECT setval('manybooks_books_id_seq', 6);

INSERT INTO manybooks_sync_status (id, last_sync_at, total_books_synced, last_synced_page, is_syncing, sync_started_at, sync_error) VALUES
(1, '2026-04-21 06:00:00', 6, 1, false, NULL, NULL);

SELECT setval('manybooks_sync_status_id_seq', 1);

INSERT INTO manybooks_downloads (id, user_id, book_id, format, downloaded_at) VALUES
(1, 20, 4, 'epub', '2026-04-10 11:00:00+00'),
(2, 30, 1, 'mobi', '2026-04-11 09:30:00+00'),
(3, 40, 3, 'epub', '2026-04-12 14:15:00+00'),
(4, 50, 5, 'pdf', '2026-04-13 10:45:00+00'),
(5, 60, 2, 'epub', '2026-04-14 16:30:00+00'),
(6, 70, 6, 'epub', '2026-04-15 08:00:00+00');

SELECT setval('manybooks_downloads_id_seq', 6);

INSERT INTO manybooks_favorites (id, user_id, book_id, notes) VALUES
(1, 20, 4, 'Best revenge story ever written'),
(2, 50, 5, 'Worth every page'),
(3, 40, 3, NULL);

SELECT setval('manybooks_favorites_id_seq', 3);

-- =============================================================================
-- INDIE AUTHORS & EBOOKS (MetisLib integration)
-- =============================================================================

INSERT INTO indie_authors (id) VALUES
(1), (2), (3), (4), (5);

SELECT setval('indie_authors_id_seq', 5);

INSERT INTO indie_ebooks (id, metislib_ebook_id) VALUES
(1, 1001), (2, 1002), (3, 1003), (4, 1004), (5, 1005), (6, 1006);

SELECT setval('indie_ebooks_id_seq', 6);

-- INSERT INTO indie_ebook_borrows (id, ebook_id, user_id, created_at) VALUES
-- (1, 1, 20, '2026-04-10 09:00:00+00'),
-- (2, 2, 25, '2026-04-11 14:00:00+00'),
-- (3, 3, 30, '2026-04-12 10:30:00+00'),
-- (4, 4, 35, '2026-04-13 16:00:00+00'),
-- (5, 1, 40, '2026-04-14 08:20:00+00'),
-- (6, 5, 45, '2026-04-15 11:00:00+00'),
-- (7, 6, 50, '2026-04-16 13:15:00+00'),
-- (8, 3, 55, '2026-04-17 09:45:00+00');
-- 
-- SELECT setval('indie_ebook_borrows_id_seq', 8);

-- =============================================================================
-- DIGITAL ACCESS ORDERS & CARDS (MetisLib direct purchase)
-- =============================================================================

INSERT INTO digital_access_orders (id, order_number, user_id, ebook_id, amount, currency, status, stripe_payment_intent_id, stripe_fee, author_share, library_share, approved_by_id, approved_at, notes) VALUES
(1, 'ORD-2026-0001', 20, 1, 12.99, 'USD', 'completed', 'pi_demo_001', 0.67, 9.09, 3.23, 2, '2026-04-10 09:05:00+00', NULL),
(2, 'ORD-2026-0002', 25, 3, 9.99,  'USD', 'completed', 'pi_demo_002', 0.59, 6.99, 2.41, 2, '2026-04-11 14:10:00+00', NULL),
(3, 'ORD-2026-0003', 30, 4, 14.99, 'USD', 'completed', 'pi_demo_003', 0.73, 10.49, 3.77, 2, '2026-04-12 10:35:00+00', NULL),
(4, 'ORD-2026-0004', 35, 2, 11.99, 'USD', 'completed', 'pi_demo_004', 0.65, 8.39, 2.95, 2, '2026-04-13 16:05:00+00', NULL),
(5, 'ORD-2026-0005', 40, 5, 8.99,  'USD', 'pending',   NULL,          NULL, NULL,  NULL, NULL, NULL, 'Awaiting payment'),
(6, 'ORD-2026-0006', 45, 6, 10.99, 'USD', 'completed', 'pi_demo_006', 0.62, 7.69, 2.68, 2, '2026-04-15 11:10:00+00', NULL);

SELECT setval('digital_access_orders_id_seq', 6);

INSERT INTO digital_access_cards (id, card_number, order_id, user_id, ebook_id, status, issued_at, expires_at, last_accessed_at, access_count) VALUES
(1, 'DAC-2026-0001', 1, 20, 1, 'active',  '2026-04-10 09:05:00+00', '2027-04-10 09:05:00+00', '2026-04-22 08:30:00+00', 5),
(2, 'DAC-2026-0002', 2, 25, 3, 'active',  '2026-04-11 14:10:00+00', '2027-04-11 14:10:00+00', '2026-04-20 10:15:00+00', 3),
(3, 'DAC-2026-0003', 3, 30, 4, 'active',  '2026-04-12 10:35:00+00', '2027-04-12 10:35:00+00', '2026-04-21 16:00:00+00', 2),
(4, 'DAC-2026-0004', 4, 35, 2, 'active',  '2026-04-13 16:05:00+00', '2027-04-13 16:05:00+00', '2026-04-19 14:45:00+00', 4),
(5, 'DAC-2026-0005', 6, 45, 6, 'active',  '2026-04-15 11:10:00+00', '2027-04-15 11:10:00+00', '2026-04-23 09:00:00+00', 1);

SELECT setval('digital_access_cards_id_seq', 5);

-- =============================================================================
-- EBOOK ACCESS CARDS (MetisLib subscription cards)
-- =============================================================================

INSERT INTO ebook_card_tier_configs (id, tier, display_name, description, annual_fee, max_concurrent_borrows, max_monthly_borrows, is_available, author_royalty_share_pct) VALUES
(1, 'basic',     'Basic Reader',     'Access to the MetisLib catalog with limited borrows.',         24.99, 1, 3,  true, 70.0),
(2, 'standard',  'Standard Reader',  'Full access to the MetisLib catalog with generous limits.',    49.99, 3, 10, true, 70.0),
(3, 'unlimited', 'Unlimited Reader', 'Unlimited access to the entire MetisLib catalog.',            99.99, 5, 99, true, 70.0);

SELECT setval('ebook_card_tier_configs_id_seq', 3);

INSERT INTO ebook_access_cards (id, user_id, card_number, tier, status, annual_fee, fee_paid_at, stripe_payment_intent_id, stripe_subscription_id, starts_at, expires_at, max_concurrent_borrows, max_monthly_borrows, borrows_this_month, month_reset_at, total_borrows, home_state, home_zip, notes, approved_by_id, auto_renew, cancelled_at, cancellation_reason) VALUES
(1, 20, 'EAC-2026-0001', 'standard',  'active', 49.99, '2026-01-05 10:00:00+00', 'pi_sub_001', 'sub_001', '2026-01-05 10:00:00+00', '2027-01-05 10:00:00+00', 3, 10, 4, '2026-05-01 00:00:00+00', 22, 'OH', '43021', NULL, 2, true, NULL, NULL),
(2, 25, 'EAC-2026-0002', 'basic',     'active', 24.99, '2026-02-10 14:30:00+00', 'pi_sub_002', 'sub_002', '2026-02-10 14:30:00+00', '2027-02-10 14:30:00+00', 1, 3,  2, '2026-05-01 00:00:00+00', 8,  'OH', '43015', NULL, 2, true, NULL, NULL),
(3, 30, 'EAC-2026-0003', 'unlimited', 'active', 99.99, '2026-01-15 09:00:00+00', 'pi_sub_003', 'sub_003', '2026-01-15 09:00:00+00', '2027-01-15 09:00:00+00', 5, 99, 7, '2026-05-01 00:00:00+00', 35, 'OH', '43017', 'Power reader', 2, true, NULL, NULL),
(4, 35, 'EAC-2026-0004', 'standard',  'active', 49.99, '2026-03-01 11:00:00+00', 'pi_sub_004', 'sub_004', '2026-03-01 11:00:00+00', '2027-03-01 11:00:00+00', 3, 10, 3, '2026-05-01 00:00:00+00', 12, 'OH', '43016', NULL, 2, true, NULL, NULL),
(5, 40, 'EAC-2026-0005', 'basic',     'expired', 24.99, '2025-04-01 08:00:00+00', 'pi_sub_005', 'sub_005', '2025-04-01 08:00:00+00', '2026-04-01 08:00:00+00', 1, 3, 0, '2026-04-01 00:00:00+00', 15, 'OH', '43021', 'Did not renew', 2, false, NULL, NULL),
(6, 45, 'EAC-2026-0006', 'standard',  'cancelled', 49.99, '2025-06-15 10:00:00+00', 'pi_sub_006', 'sub_006', '2025-06-15 10:00:00+00', '2026-06-15 10:00:00+00', 3, 10, 0, '2026-05-01 00:00:00+00', 18, 'IN', '47374', NULL, 2, false, '2026-03-20 14:00:00+00', 'Moving out of area'),
(7, 50, 'EAC-2026-0007', 'unlimited', 'active', 99.99, '2026-02-01 16:00:00+00', 'pi_sub_007', 'sub_007', '2026-02-01 16:00:00+00', '2027-02-01 16:00:00+00', 5, 99, 12, '2026-05-01 00:00:00+00', 48, 'OH', '43017', 'Library staff member', 2, true, NULL, NULL),
(8, 55, 'EAC-2026-0008', 'basic',     'pending_payment', 24.99, NULL, NULL, NULL, NULL, NULL, 1, 3, 0, NULL, 0, 'OH', '43021', 'Awaiting first payment', NULL, true, NULL, NULL);

SELECT setval('ebook_access_cards_id_seq', 8);

-- =============================================================================
-- STREAMING CATALOG ITEMS (12 items across Palace + Kanopy)
-- =============================================================================

-- Palace Project items (ebooks/audiobooks -- cost_per_checkout = $0)
INSERT INTO streaming_catalog_items (id, service_config_id, external_id, title, author, description, content_type, isbn, duration_minutes, release_year, genres, cover_url, rating, is_available, available_until, catalog_item_id) VALUES
(1,  1, 'palace-001', 'The Midnight Library',     'Matt Haig',         'Between life and death there is a library.', 'ebook',     '9780525559474', NULL, 2020, 'Fiction; Fantasy; Philosophical', 'https://covers.palace.io/midnight-library.jpg', '4.2', true, '2026-12-31', NULL),
(2,  1, 'palace-002', 'Klara and the Sun',        'Kazuo Ishiguro',    'An Artificial Friend observes the world from a store.', 'ebook', '9780593318171', NULL, 2021, 'Fiction; Science Fiction; Literary', 'https://covers.palace.io/klara-sun.jpg', '3.9', true, '2026-12-31', NULL),
(3,  1, 'palace-003', 'Project Hail Mary',        'Andy Weir',         'A lone astronaut must save the earth.', 'ebook',        '9780593135204', NULL, 2021, 'Science Fiction; Adventure; Humor', 'https://covers.palace.io/hail-mary.jpg', '4.6', true, '2026-12-31', NULL),
(4,  1, 'palace-004', 'The Vanishing Half',       'Brit Bennett',      'Twin sisters choose to live in two very different worlds.', 'audiobook', '9780525536291', 560, 2020, 'Fiction; Historical; Literary', 'https://covers.palace.io/vanishing-half.jpg', '4.3', true, '2026-12-31', NULL),
(5,  1, 'palace-005', 'Piranesi',                 'Susanna Clarke',    'A man lives in a house with an infinite number of halls.', 'ebook', '9781635575996', NULL, 2020, 'Fantasy; Mystery; Literary', 'https://covers.palace.io/piranesi.jpg', '4.0', true, '2026-12-31', NULL),
(6,  1, 'palace-006', 'The Lincoln Highway',      'Amor Towles',       'A cross-country adventure in 1950s America.', 'audiobook',  '9780735222359', 780, 2021, 'Fiction; Historical; Adventure', 'https://covers.palace.io/lincoln-highway.jpg', '4.1', true, '2026-12-31', NULL),

-- Kanopy items (movies/documentaries -- cost_per_checkout = $2)
(7,  2, 'kanopy-001', 'RBG',                      NULL,                'The life and career of Supreme Court Justice Ruth Bader Ginsburg.', 'documentary', NULL, 98, 2018, 'Documentary; Biography; Law', 'https://covers.kanopy.com/rbg.jpg', '4.5', true, '2026-12-31', NULL),
(8,  2, 'kanopy-002', 'Moonlight',                NULL,                'A young man deals with his identity and place in the world.', 'movie', NULL, 111, 2016, 'Drama; Coming of Age; LGBTQ+', 'https://covers.kanopy.com/moonlight.jpg', '4.7', true, '2026-12-31', NULL),
(9,  2, 'kanopy-003', '13th',                     NULL,                'Explores the intersection of race, justice, and mass incarceration.', 'documentary', NULL, 100, 2016, 'Documentary; Social Justice; History', 'https://covers.kanopy.com/13th.jpg', '4.8', true, '2026-12-31', NULL),
(10, 2, 'kanopy-004', 'The Great Hack',           NULL,                'Explores how data is exploited in the digital age.', 'documentary', NULL, 114, 2019, 'Documentary; Technology; Privacy', 'https://covers.kanopy.com/great-hack.jpg', '4.0', true, '2026-12-31', NULL),
(11, 2, 'kanopy-005', 'Lady Bird',                NULL,                'A teenager navigates family, love, and the college application process.', 'movie', NULL, 94, 2017, 'Comedy; Drama; Coming of Age', 'https://covers.kanopy.com/lady-bird.jpg', '4.4', true, '2026-12-31', NULL),
(12, 2, 'kanopy-006', 'I Am Not Your Negro',      NULL,                'James Baldwin''s unfinished manuscript on race in America.', 'documentary', NULL, 93, 2017, 'Documentary; History; Race', 'https://covers.kanopy.com/not-your-negro.jpg', '4.6', true, '2026-12-31', NULL);

SELECT setval('streaming_catalog_items_id_seq', 12);

-- =============================================================================
-- STREAMING BUDGETS
-- =============================================================================

INSERT INTO streaming_budgets (id, service_config_id, fiscal_year, fiscal_month, allocated_amount, spent_amount, max_checkouts, current_checkouts) VALUES
-- Palace annual (free per-checkout, budget is license fee)
(1, 1, 2026, NULL, 3500.00, 3500.00, NULL, 0),
-- Kanopy monthly budgets (pay-per-view at $2/checkout)
(2, 2, 2026, 1, 200.00, 156.00, 100, 78),
(3, 2, 2026, 2, 200.00, 180.00, 100, 90),
(4, 2, 2026, 3, 200.00, 168.00, 100, 84),
(5, 2, 2026, 4, 250.00, 84.00,  125, 42);

SELECT setval('streaming_budgets_id_seq', 5);

-- =============================================================================
-- STREAMING CHECKOUTS
-- =============================================================================

INSERT INTO streaming_checkouts (id, user_id, service_config_id, streaming_item_id, external_checkout_id, status, checked_out_at, expires_at, returned_at, cost, item_title, item_content_type) VALUES
-- Palace checkouts (free)
(1,  20, 1, 1,  'pal-chk-001', 'active',  '2026-04-18 09:00:00+00', '2026-05-09', NULL,           0.00, 'The Midnight Library', 'ebook'),
(2,  25, 1, 3,  'pal-chk-002', 'active',  '2026-04-19 14:00:00+00', '2026-05-10', NULL,           0.00, 'Project Hail Mary',   'ebook'),
(3,  30, 1, 5,  'pal-chk-003', 'returned','2026-04-05 10:00:00+00', '2026-04-26', '2026-04-15',   0.00, 'Piranesi',            'ebook'),
(4,  35, 1, 4,  'pal-chk-004', 'active',  '2026-04-20 16:00:00+00', '2026-05-11', NULL,           0.00, 'The Vanishing Half',  'audiobook'),
(5,  40, 1, 2,  'pal-chk-005', 'returned','2026-04-01 08:00:00+00', '2026-04-22', '2026-04-18',   0.00, 'Klara and the Sun',   'ebook'),
(6,  45, 1, 6,  'pal-chk-006', 'active',  '2026-04-21 11:00:00+00', '2026-05-12', NULL,           0.00, 'The Lincoln Highway', 'audiobook'),
-- Kanopy checkouts ($2 each)
(7,  50, 2, 7,  'kan-chk-001', 'active',  '2026-04-20 19:00:00+00', '2026-04-23', NULL,           2.00, 'RBG',                 'documentary'),
(8,  55, 2, 8,  'kan-chk-002', 'expired', '2026-04-10 20:00:00+00', '2026-04-13', NULL,           2.00, 'Moonlight',           'movie'),
(9,  60, 2, 9,  'kan-chk-003', 'active',  '2026-04-22 18:30:00+00', '2026-04-25', NULL,           2.00, '13th',                'documentary'),
(10, 65, 2, 11, 'kan-chk-004', 'expired', '2026-04-08 21:00:00+00', '2026-04-11', NULL,           2.00, 'Lady Bird',           'movie'),
(11, 70, 2, 12, 'kan-chk-005', 'active',  '2026-04-23 19:15:00+00', '2026-04-26', NULL,           2.00, 'I Am Not Your Negro', 'documentary'),
(12, 20, 2, 10, 'kan-chk-006', 'returned','2026-04-05 20:00:00+00', '2026-04-08', '2026-04-07',   2.00, 'The Great Hack',      'documentary');

SELECT setval('streaming_checkouts_id_seq', 12);

-- =============================================================================
-- STREAMING USAGE STATS (monthly summary)
-- =============================================================================

INSERT INTO streaming_usage_stats (id, service_config_id, stat_date, total_checkouts, unique_patrons, total_cost, checkouts_by_type, top_items) VALUES
(1, 1, '2026-01-01', 45, 32, 0.00,   '{"ebook": 30, "audiobook": 15}', '["The Midnight Library", "Project Hail Mary", "Piranesi"]'),
(2, 1, '2026-02-01', 52, 38, 0.00,   '{"ebook": 35, "audiobook": 17}', '["Project Hail Mary", "Klara and the Sun", "The Lincoln Highway"]'),
(3, 1, '2026-03-01', 48, 35, 0.00,   '{"ebook": 32, "audiobook": 16}', '["The Midnight Library", "The Vanishing Half", "Piranesi"]'),
(4, 1, '2026-04-01', 38, 28, 0.00,   '{"ebook": 25, "audiobook": 13}', '["Project Hail Mary", "The Midnight Library", "The Lincoln Highway"]'),
(5, 2, '2026-01-01', 78, 45, 156.00, '{"documentary": 42, "movie": 36}', '["RBG", "13th", "Moonlight"]'),
(6, 2, '2026-02-01', 90, 52, 180.00, '{"documentary": 48, "movie": 42}', '["13th", "I Am Not Your Negro", "Lady Bird"]'),
(7, 2, '2026-03-01', 84, 48, 168.00, '{"documentary": 44, "movie": 40}', '["Moonlight", "RBG", "The Great Hack"]'),
(8, 2, '2026-04-01', 42, 30, 84.00,  '{"documentary": 24, "movie": 18}', '["13th", "RBG", "I Am Not Your Negro"]');

SELECT setval('streaming_usage_stats_id_seq', 8);

COMMIT;
