-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- =============================================================================
-- L30 Demo Seed Data
-- =============================================================================
-- Populates the database with realistic library data for demo mode.
-- Run via psql when a user clicks "Explore Demo" on first boot.
--
-- Includes:
--   - 1 library system (Community Library)
--   - 2 branches (Main + Westside)
--   - System settings
--   - 2 staff users (admin + staff)
--   - 50 patrons (35 adults, 10 juveniles, 5 staff-patron hybrids)
--   - 120+ catalog items (books, DVDs, audiobooks, magazines)
--   - Active checkouts
--   - 10 events (6 upcoming, 4 past)
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- Library System
-- ---------------------------------------------------------------------------

INSERT INTO library_systems (
    code, name, legal_name,
    email, phone,
    address_line1, city, state, zip_code, country,
    is_active
) VALUES (
    'CL', 'Community Library', 'Community Library District',
    'info@communitylibrary.org', '(555) 400-1000',
    '100 Main Street', 'Lakewood', 'OH', '44107', 'USA',
    true
) ON CONFLICT (code) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Branches
-- ---------------------------------------------------------------------------

INSERT INTO branches (
    library_system_id, code, name, short_name,
    branch_type, status,
    phone, email,
    address_line1, city, state, zip_code
)
SELECT
    ls.id, b.code, b.name, b.short_name,
    b.branch_type, b.status,
    b.phone, b.email,
    b.address_line1, b.city, b.state, b.zip_code
FROM library_systems ls
CROSS JOIN (VALUES
    ('MAIN',  'Main Branch',     'Main',     'main',   'active', '(555) 400-1001', 'main@communitylibrary.org',     '100 Main Street',     'Lakewood', 'OH', '44107'),
    ('WEST',  'Westside Branch', 'Westside', 'branch', 'active', '(555) 400-1002', 'westside@communitylibrary.org', '800 Westwood Avenue', 'Lakewood', 'OH', '44111')
) AS b(code, name, short_name, branch_type, status, phone, email, address_line1, city, state, zip_code)
WHERE ls.code = 'CL'
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- System Settings
-- ---------------------------------------------------------------------------

INSERT INTO system_settings (
    library_system_id,
    default_loan_period_days,
    default_renewal_limit,
    default_hold_limit,
    default_checkout_limit,
    default_overdue_fine_per_day,
    default_max_fine,
    grace_period_days,
    fine_free_juvenile,
    lost_item_threshold_days,
    default_replacement_cost,
    processing_fee,
    hold_pickup_days,
    allow_hold_on_available,
    transit_time_estimate_days,
    auto_approve_transit,
    setup_complete
)
SELECT
    ls.id,
    21, 2, 10, 50,
    0.25, 10.00,
    1, true,
    30, 25.00, 5.00,
    7, true,
    2, true,
    false
FROM library_systems ls
WHERE ls.code = 'CL'
ON CONFLICT (library_system_id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Staff Users
-- Demo password for all users: demo1234
-- Hash: $2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK
-- ---------------------------------------------------------------------------

INSERT INTO users (
    email, password_hash, first_name, last_name,
    role, staff_role, is_active, library_card,
    phone, address_line1
) VALUES
    (
        'admin@communitylibrary.org',
        '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK',
        'Margaret', 'Chen',
        'admin', 'manager', true, 'STAFF-0001',
        '(555) 400-1010', '100 Main Street'
    ),
    (
        'staff@communitylibrary.org',
        '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK',
        'James', 'Rivera',
        'staff', 'front_desk', true, 'STAFF-0002',
        '(555) 400-1011', '100 Main Street'
    )
ON CONFLICT (email) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Adult Patrons (35)
-- ---------------------------------------------------------------------------

INSERT INTO users (
    email, password_hash, first_name, last_name,
    role, is_active, library_card, phone
) VALUES
    ('alice.johnson@email.com',   '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Alice',   'Johnson',   'patron', true, 'P-00001', '(555) 201-0001'),
    ('bob.smith@email.com',       '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Bob',     'Smith',     'patron', true, 'P-00002', '(555) 201-0002'),
    ('carol.davis@email.com',     '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Carol',   'Davis',     'patron', true, 'P-00003', '(555) 201-0003'),
    ('david.wilson@email.com',    '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'David',   'Wilson',    'patron', true, 'P-00004', '(555) 201-0004'),
    ('elena.martinez@email.com',  '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Elena',   'Martinez',  'patron', true, 'P-00005', '(555) 201-0005'),
    ('frank.lee@email.com',       '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Frank',   'Lee',       'patron', true, 'P-00006', '(555) 201-0006'),
    ('grace.taylor@email.com',    '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Grace',   'Taylor',    'patron', true, 'P-00007', '(555) 201-0007'),
    ('henry.anderson@email.com',  '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Henry',   'Anderson',  'patron', true, 'P-00008', '(555) 201-0008'),
    ('iris.thomas@email.com',     '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Iris',    'Thomas',    'patron', true, 'P-00009', '(555) 201-0009'),
    ('jason.jackson@email.com',   '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Jason',   'Jackson',   'patron', true, 'P-00010', '(555) 201-0010'),
    ('karen.white@email.com',     '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Karen',   'White',     'patron', true, 'P-00011', '(555) 201-0011'),
    ('liam.harris@email.com',     '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Liam',    'Harris',    'patron', true, 'P-00012', '(555) 201-0012'),
    ('mia.clark@email.com',       '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Mia',     'Clark',     'patron', true, 'P-00013', '(555) 201-0013'),
    ('noah.lewis@email.com',      '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Noah',    'Lewis',     'patron', true, 'P-00014', '(555) 201-0014'),
    ('olivia.robinson@email.com', '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Olivia',  'Robinson',  'patron', true, 'P-00015', '(555) 201-0015'),
    ('paul.walker@email.com',     '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Paul',    'Walker',    'patron', true, 'P-00016', '(555) 201-0016'),
    ('quinn.hall@email.com',      '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Quinn',   'Hall',      'patron', true, 'P-00017', '(555) 201-0017'),
    ('rose.allen@email.com',      '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Rose',    'Allen',     'patron', true, 'P-00018', '(555) 201-0018'),
    ('sam.young@email.com',       '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Sam',     'Young',     'patron', true, 'P-00019', '(555) 201-0019'),
    ('tina.king@email.com',       '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Tina',    'King',      'patron', true, 'P-00020', '(555) 201-0020'),
    ('ursula.wright@email.com',   '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Ursula',  'Wright',    'patron', true, 'P-00021', '(555) 201-0021'),
    ('victor.scott@email.com',    '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Victor',  'Scott',     'patron', true, 'P-00022', '(555) 201-0022'),
    ('wendy.green@email.com',     '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Wendy',   'Green',     'patron', true, 'P-00023', '(555) 201-0023'),
    ('xander.adams@email.com',    '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Xander',  'Adams',     'patron', true, 'P-00024', '(555) 201-0024'),
    ('yolanda.baker@email.com',   '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Yolanda', 'Baker',     'patron', true, 'P-00025', '(555) 201-0025'),
    ('zach.gonzalez@email.com',   '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Zach',    'Gonzalez',  'patron', true, 'P-00026', '(555) 201-0026'),
    ('anna.nelson@email.com',     '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Anna',    'Nelson',    'patron', true, 'P-00027', '(555) 201-0027'),
    ('brian.carter@email.com',    '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Brian',   'Carter',    'patron', true, 'P-00028', '(555) 201-0028'),
    ('claire.mitchell@email.com', '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Claire',  'Mitchell',  'patron', true, 'P-00029', '(555) 201-0029'),
    ('derek.perez@email.com',     '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Derek',   'Perez',     'patron', true, 'P-00030', '(555) 201-0030'),
    ('emma.roberts@email.com',    '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Emma',    'Roberts',   'patron', true, 'P-00031', '(555) 201-0031'),
    ('felix.turner@email.com',    '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Felix',   'Turner',    'patron', true, 'P-00032', '(555) 201-0032'),
    ('gina.phillips@email.com',   '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Gina',    'Phillips',  'patron', true, 'P-00033', '(555) 201-0033'),
    ('hector.campbell@email.com', '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Hector',  'Campbell',  'patron', true, 'P-00034', '(555) 201-0034'),
    ('ingrid.parker@email.com',   '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Ingrid',  'Parker',    'patron', true, 'P-00035', '(555) 201-0035')
ON CONFLICT (email) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Juvenile Patrons (10)
-- ---------------------------------------------------------------------------

INSERT INTO users (
    email, password_hash, first_name, last_name,
    role, is_active, library_card, phone
) VALUES
    ('kid.johnson1@email.com',  '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Lily',    'Johnson',  'child', true, 'J-00001', '(555) 202-0001'),
    ('kid.smith2@email.com',    '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Oliver',  'Smith',    'child', true, 'J-00002', '(555) 202-0002'),
    ('kid.davis3@email.com',    '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Sophia',  'Davis',    'child', true, 'J-00003', '(555) 202-0003'),
    ('kid.wilson4@email.com',   '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Ethan',   'Wilson',   'child', true, 'J-00004', '(555) 202-0004'),
    ('kid.martinez5@email.com', '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Ava',     'Martinez', 'child', true, 'J-00005', '(555) 202-0005'),
    ('kid.lee6@email.com',      '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Luca',    'Lee',      'child', true, 'J-00006', '(555) 202-0006'),
    ('kid.taylor7@email.com',   '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Emma',    'Taylor',   'child', true, 'J-00007', '(555) 202-0007'),
    ('kid.anderson8@email.com', '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Noah',    'Anderson', 'child', true, 'J-00008', '(555) 202-0008'),
    ('kid.thomas9@email.com',   '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Mia',     'Thomas',   'child', true, 'J-00009', '(555) 202-0009'),
    ('kid.jackson10@email.com', '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Aiden',   'Jackson',  'child', true, 'J-00010', '(555) 202-0010')
ON CONFLICT (email) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Staff Patron Hybrids (5) -- patron accounts for staff (community use)
-- ---------------------------------------------------------------------------

INSERT INTO users (
    email, password_hash, first_name, last_name,
    role, is_active, library_card, phone
) VALUES
    ('patron.garcia@email.com',   '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Rosa',    'Garcia',    'patron', true, 'P-00036', '(555) 203-0001'),
    ('patron.hernandez@email.com','$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Marco',   'Hernandez', 'patron', true, 'P-00037', '(555) 203-0002'),
    ('patron.nguyen@email.com',   '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Linh',    'Nguyen',    'patron', true, 'P-00038', '(555) 203-0003'),
    ('patron.patel@email.com',    '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Priya',   'Patel',     'patron', true, 'P-00039', '(555) 203-0004'),
    ('patron.okonkwo@email.com',  '$2b$12$LQv3c1yqBo9SkvXS7P4cSe1VOoXiLkniCTLlYS5E9GEYdA9x8mHZK', 'Chidi',   'Okonkwo',   'patron', true, 'P-00040', '(555) 203-0005')
ON CONFLICT (email) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Catalog Items
-- ---------------------------------------------------------------------------

-- Books (80 titles)
INSERT INTO catalog_items (
    title, author, item_type, status, isbn,
    publisher, publication_year, description, subjects
) VALUES
    -- Classics
    ('The Great Gatsby',               'F. Scott Fitzgerald', 'book', 'available',     '978-0743273565', 'Scribner',                  1925, 'A story of the fabulously wealthy Jay Gatsby and his obsession with Daisy Buchanan.',      'Fiction, Classic Literature'),
    ('To Kill a Mockingbird',          'Harper Lee',          'book', 'checked_out',   '978-0061935466', 'HarperCollins',             1960, 'The conscience of a town is tested when a Black man is falsely accused of a crime.',       'Fiction, Classic Literature, Social Justice'),
    ('1984',                           'George Orwell',       'book', 'available',     '978-0451524935', 'Signet Classic',            1949, 'A dystopian novel about totalitarian surveillance and control.',                           'Fiction, Dystopia, Classic Literature'),
    ('Brave New World',                'Aldous Huxley',       'book', 'available',     '978-0060850524', 'Harper Perennial',          1932, 'A futuristic society engineered for stability at the cost of freedom.',                    'Fiction, Dystopia, Classic Literature'),
    ('Of Mice and Men',                'John Steinbeck',      'book', 'available',     '978-0140177398', 'Penguin Books',             1937, 'The story of two migrant ranch workers and their dreams during the Great Depression.',     'Fiction, Classic Literature'),
    ('The Catcher in the Rye',         'J.D. Salinger',       'book', 'on_hold',       '978-0316769174', 'Little, Brown',             1951, 'Holden Caulfield narrates his days wandering New York after being expelled from school.',  'Fiction, Classic Literature'),
    ('Lord of the Flies',              'William Golding',     'book', 'available',     '978-0571191475', 'Faber & Faber',             1954, 'Stranded boys descend into savagery on a deserted island.',                               'Fiction, Classic Literature, Survival'),
    ('Fahrenheit 451',                 'Ray Bradbury',        'book', 'available',     '978-1451673319', 'Simon & Schuster',          1953, 'A fireman in a future America burns books and questions his society.',                    'Fiction, Dystopia, Classic Literature'),
    ('Their Eyes Were Watching God',   'Zora Neale Hurston',  'book', 'available',     '978-0061120060', 'HarperCollins',             1937, 'A Black woman in the South searches for identity and love across three marriages.',       'Fiction, Classic Literature, African American Literature'),
    ('The Color Purple',               'Alice Walker',        'book', 'checked_out',   '978-0156028356', 'Harcourt',                  1982, 'An epistolary novel about Celie, a Black woman in the rural American South.',            'Fiction, Classic Literature, African American Literature'),
    -- Contemporary Fiction
    ('The Midnight Library',           'Matt Haig',           'book', 'available',     '978-0525559474', 'Viking',                    2020, 'Between life and death, Nora finds a library that lets her undo past regrets.',           'Fiction, Contemporary, Fantasy'),
    ('Demon Copperhead',               'Barbara Kingsolver',  'book', 'checked_out',   '978-0063144071', 'HarperCollins',             2022, 'A modern Appalachian retelling of David Copperfield through the opioid crisis.',          'Fiction, Contemporary, Literary Fiction'),
    ('Lessons in Chemistry',           'Bonnie Garmus',       'book', 'on_hold',       '978-0385547345', 'Doubleday',                 2022, 'A female chemist becomes the star of a 1960s cooking show and inspires a movement.',      'Fiction, Contemporary, Humor'),
    ('Tomorrow, and Tomorrow, and Tomorrow', 'Gabrielle Zevin', 'book', 'available',   '978-0593321201', 'Knopf',                     2022, 'Two lifelong friends create video games together across three decades.',                  'Fiction, Contemporary, Literary Fiction'),
    ('Intermezzo',                     'Sally Rooney',        'book', 'available',     '978-0374611996', 'Farrar, Straus and Giroux', 2024, 'Two brothers navigate grief and love after their father dies.',                          'Fiction, Contemporary, Literary Fiction'),
    ('The Women',                      'Kristin Hannah',      'book', 'checked_out',   '978-1250178602', 'St. Martin''s Press',       2024, 'A young woman joins the Army Nurse Corps during the Vietnam War.',                       'Fiction, Historical Fiction, War'),
    ('James',                          'Percival Everett',    'book', 'available',     '978-0385550369', 'Doubleday',                 2024, 'Huckleberry Finn retold from the perspective of Jim, the enslaved man.',                  'Fiction, Literary Fiction, Historical Fiction'),
    ('All Fours',                      'Miranda July',        'book', 'available',     '978-0593535356', 'Riverhead Books',           2024, 'A road trip that never quite begins becomes a radical transformation.',                   'Fiction, Contemporary'),
    ('The God of the Woods',           'Lauren Fox',          'book', 'on_hold',       '978-0593534533', 'Knopf',                     2024, 'A girl goes missing from a Adirondacks summer camp in 1978.',                            'Fiction, Mystery, Thriller'),
    ('Orbital',                        'Samantha Harvey',     'book', 'available',     '978-0802164803', 'Grove Press',               2023, 'Six astronauts orbit Earth for twenty-four hours on the International Space Station.',    'Fiction, Literary Fiction, Science Fiction'),
    -- Mystery & Thriller
    ('The Thursday Murder Club',       'Richard Osman',       'book', 'available',     '978-1984880567', 'Pamela Dorman Books',       2020, 'Four unlikely friends in a retirement village meet weekly to solve cold cases.',          'Mystery, Fiction'),
    ('Vera Wong''s Unsolicited Advice for Murderers', 'Jesse Q. Sutanto', 'book', 'available', '978-0593546253', 'Berkley',          2023, 'A nosy Chinatown tea shop owner witnesses a death and decides to solve the case.',        'Mystery, Fiction, Cozy Mystery'),
    ('Holly',                          'Stephen King',        'book', 'checked_out',   '978-1668016138', 'Scribner',                  2023, 'Holly Gibney investigates a string of disappearances in a college town.',                 'Mystery, Horror, Thriller'),
    ('In a Dark, Dark Wood',           'Ruth Ware',           'book', 'available',     '978-1501112317', 'Gallery Books',             2016, 'A bachelorette weekend in the woods takes a terrifying turn.',                           'Mystery, Thriller, Suspense'),
    ('The Hound of the Baskervilles',  'Arthur Conan Doyle',  'book', 'available',     '978-1853260896', 'Wordsworth Editions',       1902, 'Sherlock Holmes investigates a deadly phantom hound haunting the Baskerville family.',   'Mystery, Classic Literature, Fiction'),
    -- Science Fiction & Fantasy
    ('Dune',                           'Frank Herbert',       'book', 'available',     '978-0441013593', 'Ace Books',                 1965, 'A feudal interstellar society and the desert planet Arrakis and its spice.',             'Science Fiction, Fantasy, Classic Literature'),
    ('The Left Hand of Darkness',      'Ursula K. Le Guin',   'book', 'on_hold',       '978-1250040091', 'Ace Books',                 1969, 'A lone human envoy visits a planet of people who have no fixed gender.',                 'Science Fiction, Classic Literature'),
    ('Kindred',                        'Octavia E. Butler',   'book', 'available',     '978-0807083697', 'Beacon Press',              1979, 'A modern Black woman is repeatedly transported to the antebellum South.',               'Science Fiction, Historical Fiction, African American Literature'),
    ('The Long Way to a Small, Angry Planet', 'Becky Chambers', 'book', 'available',  '978-1473619814', 'Hodder & Stoughton',        2014, 'The crew of a wormhole tunneling ship takes a long and eventful journey.',              'Science Fiction, Space Opera'),
    ('Piranesi',                       'Susanna Clarke',      'book', 'checked_out',   '978-1635575637', 'Bloomsbury Publishing',     2020, 'A man lives in a labyrinthine house filled with statues and tides.',                    'Fantasy, Mystery, Literary Fiction'),
    ('The House in the Cerulean Sea',  'TJ Klune',            'book', 'available',     '978-1250217318', 'Tor Books',                 2020, 'A caseworker for magical children is sent to investigate a dangerous orphanage.',        'Fantasy, Romance, Cozy Fantasy'),
    ('A Memory Called Empire',         'Arkady Martine',      'book', 'available',     '978-1250186430', 'Tor Books',                 2019, 'An ambassador from a small space station investigates a disappearance in a vast empire.', 'Science Fiction, Space Opera'),
    ('The Priory of the Orange Tree',  'Samantha Shannon',    'book', 'available',     '978-1635570298', 'Bloomsbury Publishing',     2019, 'A feminist epic fantasy about queens, dragonriders, and an ancient war.',               'Fantasy, Epic Fantasy'),
    -- Nonfiction
    ('Becoming',                       'Michelle Obama',      'book', 'checked_out',   '978-1524763138', 'Crown Publishing',          2018, 'The memoir of the former First Lady of the United States.',                              'Memoir, Biography, Nonfiction'),
    ('Educated',                       'Tara Westover',       'book', 'on_hold',       '978-0399590504', 'Random House',              2018, 'A woman raised by survivalist parents gains an education against all odds.',             'Memoir, Nonfiction, Education'),
    ('Sapiens: A Brief History of Humankind', 'Yuval Noah Harari', 'book', 'available', '978-0062316097', 'Harper',                   2015, 'A sweeping narrative of humanity''s history from the Stone Age to modernity.',          'Nonfiction, History, Anthropology'),
    ('The Body: A Guide for Occupants', 'Bill Bryson',        'book', 'available',     '978-0767908184', 'Doubleday',                 2019, 'A tour of the human body and all of its remarkable workings.',                         'Nonfiction, Science, Health'),
    ('Just Kids',                      'Patti Smith',         'book', 'available',     '978-0060936228', 'Ecco',                      2010, 'Patti Smith recounts her formative years in New York City with Robert Mapplethorpe.',    'Memoir, Nonfiction, Art'),
    ('Say Nothing',                    'Patrick Radden Keefe','book', 'available',     '978-0307279279', 'Doubleday',                 2019, 'The story of a murder during the Troubles in Northern Ireland.',                        'Nonfiction, History, True Crime'),
    ('The Wright Brothers',            'David McCullough',    'book', 'available',     '978-1476728742', 'Simon & Schuster',          2015, 'The dramatic story-behind-the-story of the Wright brothers and powered flight.',         'Nonfiction, History, Biography'),
    ('Hidden Figures',                 'Margot Lee Shetterly','book', 'checked_out',   '978-0062363602', 'William Morrow',            2016, 'The Black female mathematicians at NASA who helped launch America into space.',          'Nonfiction, History, Science'),
    -- More Fiction
    ('Normal People',                  'Sally Rooney',        'book', 'available',     '978-1984822185', 'Hogarth',                   2018, 'Two Irish teenagers navigate their complicated relationship from high school to college.',  'Fiction, Contemporary, Literary Fiction'),
    ('The Kite Runner',                'Khaled Hosseini',     'book', 'available',     '978-1594631931', 'Riverhead Books',           2003, 'A man''s journey from Kabul to California and back, haunted by a childhood betrayal.',   'Fiction, Literary Fiction, Historical Fiction'),
    ('A Little Life',                  'Hanya Yanagihara',    'book', 'available',     '978-0804172707', 'Doubleday',                 2015, 'Four friends navigate life in New York over the course of decades.',                    'Fiction, Contemporary, Literary Fiction'),
    ('The Secret History',             'Donna Tartt',         'book', 'on_hold',       '978-1400031702', 'Vintage',                   1992, 'A group of classics students at a small New England college commit a terrible act.',     'Fiction, Mystery, Literary Fiction'),
    ('Giovanni''s Room',               'James Baldwin',       'book', 'available',     '978-0345806567', 'Vintage',                   1956, 'An American in Paris is torn between his fiancee and a male lover.',                    'Fiction, Classic Literature, LGBTQ+'),
    ('The Namesake',                   'Jhumpa Lahiri',       'book', 'available',     '978-0618485222', 'Houghton Mifflin',          2003, 'The Ganguli family navigates American life while preserving their Bengali heritage.',    'Fiction, Literary Fiction, Immigrant Experience'),
    ('Things Fall Apart',              'Chinua Achebe',       'book', 'available',     '978-0385474542', 'Anchor Books',              1958, 'A Nigerian clan leader faces the arrival of European colonizers.',                       'Fiction, Classic Literature, African Literature'),
    ('One Hundred Years of Solitude',  'Gabriel Garcia Marquez', 'book', 'available', '978-0060883287', 'Harper Perennial',          1967, 'The multigenerational story of the Buendia family in the fictional town of Macondo.',   'Fiction, Classic Literature, Magical Realism'),
    ('Pachinko',                       'Min Jin Lee',         'book', 'checked_out',   '978-1455563937', 'Grand Central Publishing',  2017, 'Four generations of a Korean family navigate discrimination and resilience.',            'Fiction, Historical Fiction, Literary Fiction'),
    -- Young Adult
    ('The Hate U Give',                'Angie Thomas',        'book', 'available',     '978-0062498533', 'Balzer + Bray',             2017, 'A teenager witnesses the fatal shooting of her unarmed childhood friend by police.',     'Young Adult, Fiction, Social Justice'),
    ('Six of Crows',                   'Leigh Bardugo',       'book', 'checked_out',   '978-1627792127', 'Henry Holt',                2015, 'A crew of dangerous outcasts plan an impossible heist.',                                'Young Adult, Fantasy, Fiction'),
    ('The Poet X',                     'Elizabeth Acevedo',   'book', 'available',     '978-0062662804', 'HarperTeen',                2018, 'A Dominican-American teen uses slam poetry to make sense of her world.',                'Young Adult, Fiction, Poetry'),
    ('Children of Blood and Bone',     'Tomi Adeyemi',        'book', 'available',     '978-1250170972', 'Henry Holt',                2018, 'A West African-inspired fantasy about a girl who must restore magic to her land.',      'Young Adult, Fantasy, Fiction'),
    ('The House on Mango Street',      'Sandra Cisneros',     'book', 'available',     '978-0679734772', 'Vintage Contemporaries',    1984, 'Esperanza Cordero grows up in the Hispanic quarter of Chicago.',                        'Fiction, Classic Literature, Coming of Age'),
    -- More Nonfiction
    ('The New Jim Crow',               'Michelle Alexander',  'book', 'available',     '978-1595586438', 'New Press',                 2010, 'A landmark critique of mass incarceration in the United States.',                       'Nonfiction, Social Justice, Law'),
    ('Being Mortal',                   'Atul Gawande',        'book', 'available',     '978-0805095159', 'Metropolitan Books',        2014, 'A surgeon examines how medicine can better care for the elderly and dying.',            'Nonfiction, Health, Medicine'),
    ('Braiding Sweetgrass',            'Robin Wall Kimmerer', 'book', 'on_hold',       '978-1571313560', 'Milkweed Editions',         2013, 'A botanist and member of Citizen Potawatomi Nation weaves together science and Indigenous wisdom.', 'Nonfiction, Nature, Indigenous Studies'),
    ('Just Mercy',                     'Bryan Stevenson',     'book', 'available',     '978-0812984965', 'Spiegel & Grau',            2014, 'A young lawyer''s work defending those wrongly condemned or trapped in unjust systems.', 'Nonfiction, Social Justice, Law, Memoir'),
    ('The Warmth of Other Suns',       'Isabel Wilkerson',    'book', 'available',     '978-0679444329', 'Random House',              2010, 'The story of America''s Great Migration of Black citizens from the South.',             'Nonfiction, History, African American Literature'),
    ('I Know Why the Caged Bird Sings','Maya Angelou',        'book', 'checked_out',   '978-0345514400', 'Ballantine Books',          1969, 'Maya Angelou''s memoir of her childhood in the American South.',                       'Memoir, Nonfiction, Classic Literature'),
    ('Lab Girl',                       'Hope Jahren',         'book', 'available',     '978-1101873724', 'Knopf',                     2016, 'A scientist''s memoir about life in the lab and her passion for plants.',               'Memoir, Nonfiction, Science'),
    ('When Breath Becomes Air',        'Paul Kalanithi',      'book', 'available',     '978-0812988406', 'Random House',              2016, 'A neurosurgeon faces his own mortality after a terminal cancer diagnosis.',             'Memoir, Nonfiction, Health'),
    ('The Immortal Life of Henrietta Lacks', 'Rebecca Skloot','book', 'available',    '978-1400052189', 'Crown Publishing',          2010, 'The story of the woman whose cancer cells became one of the most important tools in medicine.', 'Nonfiction, Science, Biography'),
    ('Between the World and Me',       'Ta-Nehisi Coates',    'book', 'available',     '978-0812993547', 'Spiegel & Grau',            2015, 'A letter to his son about race in America.',                                           'Nonfiction, Social Justice, Memoir'),
    ('The Sixth Extinction',           'Elizabeth Kolbert',   'book', 'available',     '978-0805092998', 'Henry Holt',                2014, 'A journalist traces the history of extinction events and the current human-driven crisis.','Nonfiction, Science, Environment'),
    -- More novels
    ('Station Eleven',                 'Emily St. John Mandel','book', 'available',    '978-0385353304', 'Knopf',                     2014, 'A pandemic collapses civilization; a group of performers travel the Great Lakes.',      'Fiction, Science Fiction, Post-Apocalyptic'),
    ('Never Let Me Go',                'Kazuo Ishiguro',      'book', 'available',     '978-1400078776', 'Knopf',                     2005, 'Three friends raised at an English boarding school face their uncertain futures.',      'Fiction, Science Fiction, Literary Fiction'),
    ('The Road',                       'Cormac McCarthy',     'book', 'on_hold',       '978-0307387899', 'Vintage',                   2006, 'A father and son journey through a post-apocalyptic American landscape.',               'Fiction, Literary Fiction, Post-Apocalyptic'),
    ('Lincoln in the Bardo',           'George Saunders',     'book', 'available',     '978-0812985405', 'Random House',              2017, 'President Lincoln visits his son''s crypt as ghosts grapple with their unfinished lives.','Fiction, Historical Fiction, Literary Fiction'),
    ('Homegoing',                      'Yaa Gyasi',           'book', 'available',     '978-1101947135', 'Knopf',                     2016, 'Two half-sisters in Ghana have vastly different lives; their descendants follow seven generations.', 'Fiction, Historical Fiction, Literary Fiction'),
    ('The Underground Railroad',       'Colson Whitehead',    'book', 'checked_out',   '978-0385542364', 'Doubleday',                 2016, 'A slave girl discovers the Underground Railroad is a literal railroad in an alternate America.','Fiction, Historical Fiction, Science Fiction'),
    ('Circe',                          'Madeline Miller',     'book', 'available',     '978-0316388680', 'Little, Brown',             2018, 'The sorceress Circe from Greek mythology discovers her powers and forges her own path.', 'Fiction, Fantasy, Mythology'),
    ('The Song of Achilles',           'Madeline Miller',     'book', 'available',     '978-0062060624', 'Ecco',                      2011, 'The story of Achilles and Patroclus retold from Patroclus''s perspective.',            'Fiction, Fantasy, Mythology, LGBTQ+'),
    ('Daisy Jones and The Six',        'Taylor Jenkins Reid', 'book', 'available',     '978-1524798628', 'Ballantine Books',          2019, 'The rise and fall of an iconic 1970s rock band told in oral history format.',           'Fiction, Contemporary, Music'),
    ('The Seven Husbands of Evelyn Hugo', 'Taylor Jenkins Reid', 'book', 'checked_out', '978-1501161933', 'Atria Books',             2017, 'A reclusive Hollywood legend finally tells her story to an unknown journalist.',        'Fiction, Contemporary, Historical Fiction')
ON CONFLICT DO NOTHING;

-- DVDs (30 titles)
INSERT INTO catalog_items (
    title, author, item_type, status,
    publisher, publication_year, description, subjects,
    director, runtime_minutes
) VALUES
    ('The Shawshank Redemption', NULL, 'dvd', 'available',    'Columbia TriStar', 1994, 'Two imprisoned men bond over a number of years, finding solace and redemption.',      'Drama, Classic Film', 'Frank Darabont', 142),
    ('Schindler''s List',        NULL, 'dvd', 'available',    'Universal',         1993, 'Oskar Schindler saves more than a thousand Polish Jews during the Holocaust.',        'Drama, War, Historical', 'Steven Spielberg', 195),
    ('The Godfather',            NULL, 'dvd', 'checked_out',  'Paramount',         1972, 'The patriarch of an organized crime dynasty transfers control of his empire.',        'Drama, Crime, Classic Film', 'Francis Ford Coppola', 175),
    ('Interstellar',             NULL, 'dvd', 'available',    'Paramount',         2014, 'A team of explorers travel through a wormhole in space to ensure humanity''s survival.','Science Fiction, Drama, Adventure', 'Christopher Nolan', 169),
    ('Parasite',                 NULL, 'dvd', 'on_hold',      'CJ Entertainment',  2019, 'A poor family schemes to become employed by a wealthy family.',                       'Drama, Thriller, Korean Cinema', 'Bong Joon-ho', 132),
    ('Moonlight',                NULL, 'dvd', 'available',    'A24',               2016, 'A young Black man''s journey of self-discovery in Miami.',                            'Drama, LGBTQ+', 'Barry Jenkins', 111),
    ('Roma',                     NULL, 'dvd', 'available',    'Netflix',           2018, 'A year in the life of a middle-class family and their live-in housekeeper in Mexico.','Drama, Foreign Film', 'Alfonso Cuaron', 135),
    ('Get Out',                  NULL, 'dvd', 'checked_out',  'Universal',         2017, 'A young African-American man visits his white girlfriend''s family estate.',          'Horror, Thriller, Social Commentary', 'Jordan Peele', 104),
    ('Arrival',                  NULL, 'dvd', 'available',    'Paramount',         2016, 'A linguist works with the military to communicate with alien lifeforms.',             'Science Fiction, Drama', 'Denis Villeneuve', 116),
    ('Coco',                     NULL, 'dvd', 'available',    'Disney/Pixar',      2017, 'A young boy is transported to the Land of the Dead during Dia de los Muertos.',      'Animation, Family, Adventure', 'Lee Unkrich', 105),
    ('Everything Everywhere All at Once', NULL, 'dvd', 'on_hold', 'A24',          2022, 'A Chinese-American woman discovers she must connect with parallel universe versions of herself.',  'Science Fiction, Action, Comedy', 'Daniel Kwan & Daniel Scheinert', 139),
    ('CODA',                     NULL, 'dvd', 'available',    'Apple TV+',         2021, 'A child of deaf adults discovers her passion for singing.',                           'Drama, Family, Music', 'Sian Heder', 111),
    ('The Power of the Dog',     NULL, 'dvd', 'available',    'Netflix',           2021, 'A charismatic rancher torments his brother''s new wife and her son.',                 'Drama, Western, Psychological Thriller', 'Jane Campion', 126),
    ('Nomadland',                NULL, 'dvd', 'available',    'Searchlight',       2020, 'A woman embarks on a journey through the American West after losing her job.',       'Drama, Documentary', 'Chloe Zhao', 108),
    ('Knives Out',               NULL, 'dvd', 'checked_out',  'Lionsgate',         2019, 'A detective investigates the death of a famous crime novelist.',                     'Mystery, Comedy, Drama', 'Rian Johnson', 130),
    ('Lady Bird',                NULL, 'dvd', 'available',    'A24',               2017, 'A headstrong teenage girl navigates her senior year in Sacramento.',                  'Drama, Coming of Age', 'Greta Gerwig', 94),
    ('Whiplash',                 NULL, 'dvd', 'available',    'Sony',              2014, 'A young jazz drummer is pushed to his limits by an abusive instructor.',             'Drama, Music', 'Damien Chazelle', 107),
    ('The Martian',              NULL, 'dvd', 'available',    'Fox',               2015, 'An astronaut is stranded on Mars and must find a way to survive.',                   'Science Fiction, Adventure, Drama', 'Ridley Scott', 144),
    ('Hidden Figures',           NULL, 'dvd', 'on_hold',      'Fox',               2016, 'The story of Black female mathematicians at NASA during the space race.',            'Drama, Historical, Biographical', 'Theodore Melfi', 127),
    ('Selma',                    NULL, 'dvd', 'available',    'Paramount',         2014, 'The story of the 1965 Selma to Montgomery voting rights marches.',                   'Drama, Historical, Biographical', 'Ava DuVernay', 128),
    ('Clueless',                 NULL, 'dvd', 'available',    'Paramount',         1995, 'A rich high school student in Beverly Hills tries to navigate life and love.',        'Comedy, Romance, Coming of Age', 'Amy Heckerling', 97),
    ('Spirited Away',            NULL, 'dvd', 'checked_out',  'Studio Ghibli',     2001, 'A young girl wanders into a world of spirits and must find a way to free her parents.','Animation, Fantasy, Adventure', 'Hayao Miyazaki', 125),
    ('Princess Mononoke',        NULL, 'dvd', 'available',    'Studio Ghibli',     1997, 'A young warrior defends his village from a curse and finds himself caught between warring factions.','Animation, Fantasy, Adventure', 'Hayao Miyazaki', 134),
    ('The Incredibles',          NULL, 'dvd', 'available',    'Disney/Pixar',      2004, 'A family of undercover superheroes tries to live a quiet suburban life.',            'Animation, Action, Family', 'Brad Bird', 115),
    ('Mad Max: Fury Road',       NULL, 'dvd', 'available',    'Warner Bros',       2015, 'In a post-apocalyptic wasteland, Max and Furiosa fight back against a tyrant.',      'Action, Science Fiction, Thriller', 'George Miller', 120),
    ('Blade Runner 2049',        NULL, 'dvd', 'available',    'Sony',              2017, 'A young blade runner discovers a secret that threatens to destabilize society.',      'Science Fiction, Drama, Thriller', 'Denis Villeneuve', 163),
    ('Portrait of a Lady on Fire', NULL, 'dvd', 'on_hold',    'Pyramide Films',    2019, 'A painter falls in love with the woman she is commissioned to paint in 18th century France.','Drama, Romance, Historical, LGBTQ+', 'Celine Sciamma', 122),
    ('Inside Out',               NULL, 'dvd', 'available',    'Disney/Pixar',      2015, 'A girl navigates a big move; her emotions must work together inside her mind.',      'Animation, Family, Drama', 'Pete Docter', 95),
    ('Hunt for the Wilderpeople',NULL, 'dvd', 'available',    'Piki Films',        2016, 'A rebellious city kid and a grumpy foster uncle are hunted by authorities in the New Zealand wilderness.','Comedy, Adventure, Drama', 'Taika Waititi', 101),
    ('The Florida Project',      NULL, 'dvd', 'available',    'A24',               2017, 'A six-year-old girl and her ragtag friends spend a summer at a cheap Orlando motel.','Drama, Indie', 'Sean Baker', 111)
ON CONFLICT DO NOTHING;

-- Audiobooks (20 titles)
INSERT INTO catalog_items (
    title, author, item_type, status,
    publisher, publication_year, description, subjects
) VALUES
    ('Becoming',                         'Michelle Obama',          'audiobook', 'available',   'Crown Publishing',          2018, 'The memoir of the former First Lady of the United States. Read by the author.',       'Memoir, Biography, Nonfiction'),
    ('Educated',                         'Tara Westover',           'audiobook', 'checked_out', 'Random House',              2018, 'A woman raised by survivalist parents gains an education. Read by Julia Whelan.',     'Memoir, Nonfiction, Education'),
    ('Born a Crime',                     'Trevor Noah',             'audiobook', 'available',   'Spiegel & Grau',            2016, 'Stories from Trevor Noah''s childhood in apartheid South Africa. Read by the author.','Memoir, Nonfiction, Comedy'),
    ('The Year of Magical Thinking',     'Joan Didion',             'audiobook', 'available',   'Knopf',                     2005, 'A memoir about grief after the sudden death of the author''s husband.',               'Memoir, Nonfiction, Grief'),
    ('In the Body of the World',         'Eve Ensler',              'audiobook', 'available',   'Metropolitan Books',        2013, 'Eve Ensler reflects on illness and the violence done to women and the earth.',         'Memoir, Nonfiction, Women''s Studies'),
    ('Crying in H Mart',                 'Michelle Zauner',         'audiobook', 'on_hold',     'Knopf',                     2021, 'A musician grieves her Korean mother through the medium of food and memory.',          'Memoir, Nonfiction, Food'),
    ('The Hitchhiker''s Guide to the Galaxy', 'Douglas Adams',      'audiobook', 'available',   'Macmillan Audio',           1979, 'An ordinary man is whisked off on an extraordinary journey through space. Read by Stephen Fry.','Science Fiction, Comedy, Classic Literature'),
    ('Harry Potter and the Sorcerer''s Stone', 'J.K. Rowling',     'audiobook', 'checked_out', 'Scholastic',                1997, 'A young wizard begins his education at Hogwarts School of Witchcraft and Wizardry. Read by Jim Dale.','Fantasy, Young Adult, Children'),
    ('Good Omens',                       'Terry Pratchett & Neil Gaiman', 'audiobook', 'available', 'HarperAudio',          1990, 'An angel and a demon try to prevent the apocalypse. Read by a full cast.',             'Fantasy, Comedy, Satire'),
    ('Project Hail Mary',                'Andy Weir',               'audiobook', 'on_hold',     'Ballantine Books',          2021, 'An astronaut wakes alone in deep space with no memory. Read by Ray Porter.',            'Science Fiction, Adventure'),
    ('The Midnight Library',             'Matt Haig',               'audiobook', 'available',   'Viking',                    2020, 'Between life and death, Nora finds a library of infinite possibilities. Read by Carey Mulligan.','Fiction, Contemporary, Fantasy'),
    ('Untamed',                          'Glennon Doyle',           'audiobook', 'available',   'Dial Press',                2020, 'A woman discovers she can build a more authentic life. Read by the author.',           'Memoir, Nonfiction, Self-Help'),
    ('A Promised Land',                  'Barack Obama',            'audiobook', 'checked_out', 'Crown Publishing',          2020, 'President Obama''s account of his political journey. Read by the author.',             'Memoir, Biography, Politics'),
    ('The Power of Now',                 'Eckhart Tolle',           'audiobook', 'available',   'New World Library',         1997, 'A guide to spiritual enlightenment focused on present-moment awareness.',              'Nonfiction, Self-Help, Spirituality'),
    ('The Warmth of Other Suns',         'Isabel Wilkerson',        'audiobook', 'available',   'Random House',              2010, 'The epic story of America''s Great Migration. Read by Robin Miles.',                   'Nonfiction, History, African American Literature'),
    ('Sapiens',                          'Yuval Noah Harari',       'audiobook', 'available',   'Harper',                    2015, 'A brief history of humankind from the Stone Age to modernity.',                        'Nonfiction, History, Anthropology'),
    ('Where the Crawdads Sing',          'Delia Owens',             'audiobook', 'checked_out', 'Putnam',                    2018, 'A young woman raised in the marshes of the Carolinas is suspected of murder. Read by Cassandra Campbell.','Fiction, Mystery, Literary Fiction'),
    ('Normal People',                    'Sally Rooney',            'audiobook', 'available',   'Macmillan Audio',           2018, 'Two Irish teenagers navigate a complicated relationship. Read by Aoife McMahon.',      'Fiction, Contemporary, Literary Fiction'),
    ('Piranesi',                         'Susanna Clarke',          'audiobook', 'available',   'Bloomsbury Publishing',     2020, 'A man lives in a labyrinthine house filled with statues and tides. Read by Chibuikem Uche.','Fantasy, Mystery, Literary Fiction'),
    ('The Thursday Murder Club',         'Richard Osman',           'audiobook', 'on_hold',     'Pamela Dorman Books',       2020, 'Four friends in a retirement village solve cold cases. Read by Lesley Manville.',      'Mystery, Fiction')
ON CONFLICT DO NOTHING;

-- Magazines (10 titles)
INSERT INTO catalog_items (
    title, author, item_type, status,
    publisher, publication_year, description, subjects
) VALUES
    ('National Geographic',        NULL, 'magazine', 'available', 'National Geographic Society', 2024, 'Science, geography, history, and world culture. May 2024 issue.',         'Science, Geography, Nature, Current Events'),
    ('The New Yorker',             NULL, 'magazine', 'available', 'Conde Nast',                  2024, 'Fiction, poetry, criticism, and commentary. April 29, 2024 issue.',       'Literature, Arts, Culture, Current Events'),
    ('Scientific American',        NULL, 'magazine', 'available', 'Scientific American',         2024, 'The latest developments in science and technology. May 2024.',            'Science, Technology, Research'),
    ('Consumer Reports',           NULL, 'magazine', 'available', 'Consumers Union',             2024, 'Independent product testing and ratings. Spring 2024.',                  'Consumer Affairs, Product Reviews'),
    ('Time',                       NULL, 'magazine', 'checked_out', 'Time Inc.',                 2024, 'News and current events. April 2024 issue.',                             'Current Events, News, Politics'),
    ('Smithsonian',                NULL, 'magazine', 'available', 'Smithsonian Institution',     2024, 'History, science, arts, and nature. May 2024.',                          'History, Science, Arts, Culture'),
    ('The Atlantic',               NULL, 'magazine', 'available', 'The Atlantic',                2024, 'Long-form journalism on politics, culture, and ideas. May 2024.',        'Culture, Politics, Current Events'),
    ('Popular Mechanics',          NULL, 'magazine', 'available', 'Hearst',                      2024, 'Technology, science, automotive, and home improvement.',                 'Technology, Science, Engineering'),
    ('Bon Appetit',                NULL, 'magazine', 'available', 'Conde Nast',                  2024, 'Recipes, food culture, and restaurants. May 2024.',                      'Food, Cooking, Culture'),
    ('Wired',                      NULL, 'magazine', 'available', 'Conde Nast',                  2024, 'Technology, culture, and how the digital world intersects with society.','Technology, Culture, Current Events')
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- Active Checkouts
-- Link patrons to items. Patrons 1-6 have active checkouts.
-- Items with status 'checked_out' must have matching checkout records.
-- ---------------------------------------------------------------------------

INSERT INTO checkouts (user_id, item_id, status, checked_out_at, due_date)
SELECT
    u.id,
    ci.id,
    'active',
    NOW() - interval '10 days',
    NOW() + interval '11 days'
FROM users u, catalog_items ci
WHERE u.email = 'alice.johnson@email.com'
  AND ci.title = 'To Kill a Mockingbird'
ON CONFLICT DO NOTHING;

INSERT INTO checkouts (user_id, item_id, status, checked_out_at, due_date)
SELECT
    u.id,
    ci.id,
    'active',
    NOW() - interval '7 days',
    NOW() + interval '14 days'
FROM users u, catalog_items ci
WHERE u.email = 'bob.smith@email.com'
  AND ci.title = 'The Color Purple'
ON CONFLICT DO NOTHING;

INSERT INTO checkouts (user_id, item_id, status, checked_out_at, due_date)
SELECT
    u.id,
    ci.id,
    'active',
    NOW() - interval '5 days',
    NOW() + interval '16 days'
FROM users u, catalog_items ci
WHERE u.email = 'carol.davis@email.com'
  AND ci.title = 'Demon Copperhead'
ON CONFLICT DO NOTHING;

INSERT INTO checkouts (user_id, item_id, status, checked_out_at, due_date)
SELECT
    u.id,
    ci.id,
    'active',
    NOW() - interval '14 days',
    NOW() + interval '7 days'
FROM users u, catalog_items ci
WHERE u.email = 'david.wilson@email.com'
  AND ci.title = 'The Godfather'
ON CONFLICT DO NOTHING;

INSERT INTO checkouts (user_id, item_id, status, checked_out_at, due_date)
SELECT
    u.id,
    ci.id,
    'active',
    NOW() - interval '3 days',
    NOW() + interval '18 days'
FROM users u, catalog_items ci
WHERE u.email = 'elena.martinez@email.com'
  AND ci.title = 'Becoming'
ON CONFLICT DO NOTHING;

INSERT INTO checkouts (user_id, item_id, status, checked_out_at, due_date)
SELECT
    u.id,
    ci.id,
    'active',
    NOW() - interval '18 days',
    NOW() + interval '3 days'
FROM users u, catalog_items ci
WHERE u.email = 'frank.lee@email.com'
  AND ci.title = 'The Women'
ON CONFLICT DO NOTHING;

-- A recently returned item (historical record)
INSERT INTO checkouts (user_id, item_id, status, checked_out_at, due_date, returned_at)
SELECT
    u.id,
    ci.id,
    'returned',
    NOW() - interval '30 days',
    NOW() - interval '9 days',
    NOW() - interval '10 days'
FROM users u, catalog_items ci
WHERE u.email = 'grace.taylor@email.com'
  AND ci.title = 'Sapiens: A Brief History of Humankind'
ON CONFLICT DO NOTHING;

-- A slightly overdue item
INSERT INTO checkouts (user_id, item_id, status, checked_out_at, due_date)
SELECT
    u.id,
    ci.id,
    'overdue',
    NOW() - interval '25 days',
    NOW() - interval '4 days'
FROM users u, catalog_items ci
WHERE u.email = 'henry.anderson@email.com'
  AND ci.title = 'Hidden Figures'
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- Events (6 upcoming, 4 past)
-- ---------------------------------------------------------------------------

INSERT INTO events (
    title, description,
    start_time, end_time,
    location,
    audience, category,
    max_attendees, registration_required,
    is_published, is_featured
) VALUES
    -- Upcoming events
    (
        'Summer Reading Kickoff',
        'Celebrate the start of summer reading with activities, crafts, and prizes for all ages. Pick up your reading log and join the fun!',
        NOW() + interval '3 days',
        NOW() + interval '3 days' + interval '2 hours',
        'Main Branch - Community Room A',
        'All ages', 'Community',
        100, false, true, true
    ),
    (
        'Mystery Book Club',
        'This month we discuss "The Thursday Murder Club" by Richard Osman. New members welcome — no RSVP required, just show up!',
        NOW() + interval '7 days',
        NOW() + interval '7 days' + interval '90 minutes',
        'Main Branch - Meeting Room',
        'Adults', 'Book Club',
        20, false, true, false
    ),
    (
        'STEM Saturday: Robotics for Kids',
        'Kids ages 8-14 learn basic robotics concepts with hands-on building challenges using LEGO Mindstorms kits.',
        NOW() + interval '10 days',
        NOW() + interval '10 days' + interval '2 hours',
        'Main Branch - Maker Space',
        'Children', 'STEM',
        16, true, true, false
    ),
    (
        'Digital Literacy Workshop: Using AI Tools Safely',
        'A practical introduction to AI tools for everyday tasks, with emphasis on privacy, accuracy, and critical thinking.',
        NOW() + interval '14 days',
        NOW() + interval '14 days' + interval '90 minutes',
        'Westside Branch - Computer Lab',
        'Adults', 'Workshop',
        20, true, true, false
    ),
    (
        'Toddler Story Time',
        'Songs, stories, and movement for children ages 2-5 and their caregivers. Every Tuesday and Thursday morning.',
        NOW() + interval '2 days',
        NOW() + interval '2 days' + interval '45 minutes',
        'Westside Branch - Story Room',
        'Children', 'Story Time',
        30, false, true, false
    ),
    (
        'Author Talk: Local Writers Panel',
        'Three local authors discuss their writing process, publishing paths, and what inspires them. Q&A to follow.',
        NOW() + interval '21 days',
        NOW() + interval '21 days' + interval '2 hours',
        'Main Branch - Auditorium',
        'Adults', 'Author Event',
        80, true, true, true
    ),
    -- Past events
    (
        'Tax Help Workshop',
        'Certified volunteers helped community members prepare and file their tax returns at no cost. Presented by AARP Tax-Aide.',
        NOW() - interval '14 days',
        NOW() - interval '14 days' + interval '3 hours',
        'Main Branch - Community Room A',
        'Adults', 'Workshop',
        40, true, true, false
    ),
    (
        'Winter Reading Celebration',
        'Celebrated the end of our winter reading program with a party, crafts, and certificates for participants.',
        NOW() - interval '30 days',
        NOW() - interval '30 days' + interval '2 hours',
        'Main Branch - Auditorium',
        'All ages', 'Community',
        150, false, true, false
    ),
    (
        'Job Search Skills Workshop',
        'Resume writing, LinkedIn tips, and interview preparation for job seekers. Presented in partnership with the County Workforce Development Center.',
        NOW() - interval '10 days',
        NOW() - interval '10 days' + interval '2 hours',
        'Westside Branch - Computer Lab',
        'Adults', 'Workshop',
        20, true, true, false
    ),
    (
        'Teen Advisory Board Meeting',
        'Monthly meeting of the Teen Advisory Board to plan upcoming programs and share feedback on library services.',
        NOW() - interval '7 days',
        NOW() - interval '7 days' + interval '60 minutes',
        'Main Branch - Teen Zone',
        'Teens', 'Planning',
        15, true, true, false
    )
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- Reset sequences
-- ---------------------------------------------------------------------------

SELECT setval(pg_get_serial_sequence('library_systems', 'id'), (SELECT COALESCE(MAX(id), 0) FROM library_systems));
SELECT setval(pg_get_serial_sequence('branches', 'id'),        (SELECT COALESCE(MAX(id), 0) FROM branches));
SELECT setval(pg_get_serial_sequence('system_settings', 'id'), (SELECT COALESCE(MAX(id), 0) FROM system_settings));
SELECT setval(pg_get_serial_sequence('users', 'id'),           (SELECT COALESCE(MAX(id), 0) FROM users));
SELECT setval(pg_get_serial_sequence('catalog_items', 'id'),   (SELECT COALESCE(MAX(id), 0) FROM catalog_items));
SELECT setval(pg_get_serial_sequence('checkouts', 'id'),       (SELECT COALESCE(MAX(id), 0) FROM checkouts));
SELECT setval(pg_get_serial_sequence('events', 'id'),          (SELECT COALESCE(MAX(id), 0) FROM events));

COMMIT;
