-- Edge Case Test Data Seeding Script
-- Library System Database
-- Created: 2026-01-30

BEGIN;

-- ============================================================================
-- 1. MULTIPLE BRANCHES WITH ITEMS IN TRANSIT
-- ============================================================================

-- First, let's get the next available user ID
DO $$
DECLARE
    next_user_id INTEGER;
    next_catalog_id INTEGER;
    next_copy_id INTEGER;

    -- User IDs
    patron1_id INTEGER;
    patron2_id INTEGER;
    patron3_id INTEGER;
    patron4_id INTEGER;
    patron5_id INTEGER;
    staff_reader_id INTEGER;
    staff_circ_id INTEGER;
    staff_limited_id INTEGER;
    admin_test_id INTEGER;

    -- Catalog Item IDs
    item_main_id INTEGER;
    item_north_id INTEGER;
    item_south_id INTEGER;
    item_east_id INTEGER;
    item_west_id INTEGER;
    item_overdue1_id INTEGER;
    item_overdue2_id INTEGER;

    -- Copy IDs
    copy1_id INTEGER;
    copy2_id INTEGER;
    copy3_id INTEGER;
    copy4_id INTEGER;
    copy5_id INTEGER;
    copy6_id INTEGER;
    copy7_id INTEGER;

    -- Checkout IDs
    checkout1_id INTEGER;
    checkout2_id INTEGER;
    checkout3_id INTEGER;

    -- Reading Program IDs
    summer_reading_id INTEGER;
    winter_reading_id INTEGER;
    teen_challenge_id INTEGER;

    -- Event IDs
    event_full_id INTEGER;
    event_cancelled_id INTEGER;
    event_archived_id INTEGER;
    event_normal_id INTEGER;

BEGIN
    -- Get next IDs
    SELECT COALESCE(MAX(id), 0) + 1 INTO next_user_id FROM users;
    SELECT COALESCE(MAX(id), 0) + 1 INTO next_catalog_id FROM catalog_items;
    SELECT COALESCE(MAX(id), 0) + 1 INTO next_copy_id FROM item_copies;

    -- ============================================================================
    -- 2. STAFF ACCOUNTS WITH DIFFERENT PERMISSION LEVELS
    -- ============================================================================

    -- Staff with full circulation permissions
    INSERT INTO users (
        id, email, password_hash, first_name, last_name, role, is_active,
        library_card, phone, address_status, address_returned_mail_count,
        parental_consent_given, reading_minutes_owed, reading_minutes_logged,
        failed_login_attempts, email_verified, track_reading_history,
        notice_preference, work_branch_id
    ) VALUES (
        next_user_id, 'staff.circulation@library.test',
        '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYILPgKqNKK', -- password123
        'Sarah', 'CirculationStaff', 'STAFF', true,
        'STAFF-CIRC-001', '555-0101', 'VALID', 0,
        false, 0, 0, 0, true, false, 'EMAIL', NULL
    ) RETURNING id INTO staff_circ_id;

    -- Staff with limited permissions (reader role)
    INSERT INTO users (
        id, email, password_hash, first_name, last_name, role, is_active,
        library_card, phone, address_status, address_returned_mail_count,
        parental_consent_given, reading_minutes_owed, reading_minutes_logged,
        failed_login_attempts, email_verified, track_reading_history,
        notice_preference, work_branch_id
    ) VALUES (
        next_user_id + 1, 'staff.reader@library.test',
        '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYILPgKqNKK',
        'Rachel', 'ReaderServices', 'STAFF', true,
        'STAFF-READ-001', '555-0102', 'VALID', 0,
        false, 0, 0, 0, true, false, 'EMAIL', NULL
    ) RETURNING id INTO staff_reader_id;

    -- Staff with very limited permissions
    INSERT INTO users (
        id, email, password_hash, first_name, last_name, role, is_active,
        library_card, phone, address_status, address_returned_mail_count,
        parental_consent_given, reading_minutes_owed, reading_minutes_logged,
        failed_login_attempts, email_verified, track_reading_history,
        notice_preference, work_branch_id
    ) VALUES (
        next_user_id + 2, 'staff.limited@library.test',
        '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYILPgKqNKK',
        'Lisa', 'LimitedAccess', 'STAFF', true,
        'STAFF-LIM-001', '555-0103', 'VALID', 0,
        false, 0, 0, 0, true, false, 'EMAIL', NULL
    ) RETURNING id INTO staff_limited_id;

    -- Admin for testing
    INSERT INTO users (
        id, email, password_hash, first_name, last_name, role, is_active,
        library_card, phone, address_status, address_returned_mail_count,
        parental_consent_given, reading_minutes_owed, reading_minutes_logged,
        failed_login_attempts, email_verified, track_reading_history,
        notice_preference
    ) VALUES (
        next_user_id + 3, 'admin.test@library.test',
        '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYILPgKqNKK',
        'Alex', 'AdminTest', 'ADMIN', true,
        'ADMIN-TEST-001', '555-0104', 'VALID', 0,
        false, 0, 0, 0, true, false, 'EMAIL'
    ) RETURNING id INTO admin_test_id;

    -- ============================================================================
    -- 3. PATRON ACCOUNTS FOR EDGE CASE TESTING
    -- ============================================================================

    -- Patron with multiple overdue items
    INSERT INTO users (
        id, email, password_hash, first_name, last_name, role, is_active,
        library_card, phone, address_status, address_returned_mail_count,
        parental_consent_given, reading_minutes_owed, reading_minutes_logged,
        failed_login_attempts, email_verified, track_reading_history,
        notice_preference, home_branch_id
    ) VALUES (
        next_user_id + 4, 'patron.overdue@library.test',
        '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYILPgKqNKK',
        'Oliver', 'Overdue', 'PATRON', true,
        'PAT-OVER-001', '555-0201', 'VALID', 0,
        false, 0, 0, 0, true, true, 'EMAIL', NULL
    ) RETURNING id INTO patron1_id;

    -- Patron with expired holds
    INSERT INTO users (
        id, email, password_hash, first_name, last_name, role, is_active,
        library_card, phone, address_status, address_returned_mail_count,
        parental_consent_given, reading_minutes_owed, reading_minutes_logged,
        failed_login_attempts, email_verified, track_reading_history,
        notice_preference, home_branch_id
    ) VALUES (
        next_user_id + 5, 'patron.expiredholds@library.test',
        '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYILPgKqNKK',
        'Emily', 'ExpiredHolds', 'PATRON', true,
        'PAT-HOLD-001', '555-0202', 'VALID', 0,
        false, 0, 0, 0, true, true, 'SMS', NULL
    ) RETURNING id INTO patron2_id;

    -- Patron with various fine statuses
    INSERT INTO users (
        id, email, password_hash, first_name, last_name, role, is_active,
        library_card, phone, address_status, address_returned_mail_count,
        parental_consent_given, reading_minutes_owed, reading_minutes_logged,
        failed_login_attempts, email_verified, track_reading_history,
        notice_preference, home_branch_id
    ) VALUES (
        next_user_id + 6, 'patron.fines@library.test',
        '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYILPgKqNKK',
        'Frank', 'Fines', 'PATRON', true,
        'PAT-FINE-001', '555-0203', 'VALID', 0,
        false, 0, 0, 0, true, true, 'PRINT', NULL
    ) RETURNING id INTO patron3_id;

    -- Patron active in reading programs
    INSERT INTO users (
        id, email, password_hash, first_name, last_name, role, is_active,
        library_card, phone, address_status, address_returned_mail_count,
        parental_consent_given, reading_minutes_owed, reading_minutes_logged,
        failed_login_attempts, email_verified, track_reading_history,
        notice_preference, date_of_birth
    ) VALUES (
        next_user_id + 7, 'patron.reader@library.test',
        '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYILPgKqNKK',
        'Rebecca', 'Reading', 'PATRON', true,
        'PAT-READ-001', '555-0204', 'VALID', 0,
        false, 0, 0, 0, true, true, 'EMAIL', '2010-06-15'
    ) RETURNING id INTO patron4_id;

    -- Patron for event registrations
    INSERT INTO users (
        id, email, password_hash, first_name, last_name, role, is_active,
        library_card, phone, address_status, address_returned_mail_count,
        parental_consent_given, reading_minutes_owed, reading_minutes_logged,
        failed_login_attempts, email_verified, track_reading_history,
        notice_preference
    ) VALUES (
        next_user_id + 8, 'patron.events@library.test',
        '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYILPgKqNKK',
        'Eve', 'Events', 'PATRON', true,
        'PAT-EVENT-001', '555-0205', 'VALID', 0,
        false, 0, 0, 0, true, true, 'EMAIL'
    ) RETURNING id INTO patron5_id;

    -- ============================================================================
    -- 4. CATALOG ITEMS FOR MULTIPLE BRANCHES
    -- ============================================================================

    -- Main Branch Item
    INSERT INTO catalog_items (
        id, title, author, item_type, status, isbn, publisher, publication_year,
        description, location, barcode, call_number, cataloging_status,
        cataloged_at, created_at
    ) VALUES (
        next_catalog_id, 'Database Design Fundamentals', 'John Smith', 'book',
        'available', '978-0-123456-78-9', 'Tech Publishers', 2023,
        'Comprehensive guide to database design', 'Main Branch', 'MAIN-001',
        '005.74 SMI', 'CATALOGED', NOW(), NOW()
    ) RETURNING id INTO item_main_id;

    -- North Branch Item (will be in transit)
    INSERT INTO catalog_items (
        id, title, author, item_type, status, isbn, publisher, publication_year,
        description, location, barcode, call_number, cataloging_status,
        cataloged_at, created_at
    ) VALUES (
        next_catalog_id + 1, 'Advanced SQL Queries', 'Jane Doe', 'book',
        'available', '978-0-234567-89-0', 'Data Press', 2024,
        'Master SQL optimization techniques', 'North Branch', 'NORTH-001',
        '005.75 DOE', 'CATALOGED', NOW(), NOW()
    ) RETURNING id INTO item_north_id;

    -- South Branch Item (will be in transit)
    INSERT INTO catalog_items (
        id, title, author, item_type, status, isbn, publisher, publication_year,
        description, location, barcode, call_number, cataloging_status,
        cataloged_at, created_at
    ) VALUES (
        next_catalog_id + 2, 'PostgreSQL Performance Tuning', 'Bob Johnson', 'book',
        'available', '978-0-345678-90-1', 'DB Publishers', 2023,
        'Optimize PostgreSQL for production', 'South Branch', 'SOUTH-001',
        '005.75 JOH', 'CATALOGED', NOW(), NOW()
    ) RETURNING id INTO item_south_id;

    -- East Branch Item
    INSERT INTO catalog_items (
        id, title, author, item_type, status, isbn, publisher, publication_year,
        description, location, barcode, call_number, cataloging_status,
        cataloged_at, created_at
    ) VALUES (
        next_catalog_id + 3, 'NoSQL for Beginners', 'Alice Brown', 'book',
        'available', '978-0-456789-01-2', 'Modern DB Press', 2024,
        'Introduction to NoSQL databases', 'East Branch', 'EAST-001',
        '005.74 BRO', 'CATALOGED', NOW(), NOW()
    ) RETURNING id INTO item_east_id;

    -- West Branch Item
    INSERT INTO catalog_items (
        id, title, author, item_type, status, isbn, publisher, publication_year,
        description, location, barcode, call_number, cataloging_status,
        cataloged_at, created_at
    ) VALUES (
        next_catalog_id + 4, 'Graph Databases Explained', 'Charlie Davis', 'book',
        'available', '978-0-567890-12-3', 'Graph Tech', 2023,
        'Understanding graph database concepts', 'West Branch', 'WEST-001',
        '005.74 DAV', 'CATALOGED', NOW(), NOW()
    ) RETURNING id INTO item_west_id;

    -- Overdue Item 1
    INSERT INTO catalog_items (
        id, title, author, item_type, status, isbn, publisher, publication_year,
        description, location, barcode, call_number, cataloging_status,
        cataloged_at, created_at
    ) VALUES (
        next_catalog_id + 5, 'The Mystery of Late Returns', 'L.M. Overdue', 'book',
        'checked_out', '978-0-678901-23-4', 'Fiction House', 2022,
        'A thrilling tale of overdue books', 'Main Branch', 'OVERDUE-001',
        'FIC OVE', 'CATALOGED', NOW(), NOW()
    ) RETURNING id INTO item_overdue1_id;

    -- Overdue Item 2
    INSERT INTO catalog_items (
        id, title, author, item_type, status, isbn, publisher, publication_year,
        description, location, barcode, call_number, cataloging_status,
        cataloged_at, created_at
    ) VALUES (
        next_catalog_id + 6, 'Never Returned', 'M.I. Late', 'book',
        'checked_out', '978-0-789012-34-5', 'Mystery Press', 2021,
        'The book that came back... eventually', 'Main Branch', 'OVERDUE-002',
        'FIC LAT', 'CATALOGED', NOW(), NOW()
    ) RETURNING id INTO item_overdue2_id;

    -- ============================================================================
    -- 5. ITEM COPIES WITH DIFFERENT STATUSES
    -- ============================================================================

    -- Main Branch copy
    INSERT INTO item_copies (
        id, catalog_item_id, barcode, copy_number, condition, acquisition_date,
        acquisition_source, location, replacement_cost
    ) VALUES (
        next_copy_id, item_main_id, 'COPY-MAIN-001', 1, 'good',
        '2023-01-15', 'purchase', 'Main Branch', 25.99
    ) RETURNING id INTO copy1_id;

    -- North Branch copy (in transit to South)
    INSERT INTO item_copies (
        id, catalog_item_id, barcode, copy_number, condition, acquisition_date,
        acquisition_source, location, replacement_cost
    ) VALUES (
        next_copy_id + 1, item_north_id, 'COPY-NORTH-001', 1, 'good',
        '2023-02-20', 'purchase', 'In Transit - North to South', 29.99
    ) RETURNING id INTO copy2_id;

    -- South Branch copy (in transit to East)
    INSERT INTO item_copies (
        id, catalog_item_id, barcode, copy_number, condition, acquisition_date,
        acquisition_source, location, replacement_cost
    ) VALUES (
        next_copy_id + 2, item_south_id, 'COPY-SOUTH-001', 1, 'fair',
        '2023-03-10', 'purchase', 'In Transit - South to East', 32.50
    ) RETURNING id INTO copy3_id;

    -- East Branch copy
    INSERT INTO item_copies (
        id, catalog_item_id, barcode, copy_number, condition, acquisition_date,
        acquisition_source, location, replacement_cost
    ) VALUES (
        next_copy_id + 3, item_east_id, 'COPY-EAST-001', 1, 'excellent',
        '2024-01-05', 'purchase', 'East Branch', 27.99
    ) RETURNING id INTO copy4_id;

    -- West Branch copy (in transit to Main)
    INSERT INTO item_copies (
        id, catalog_item_id, barcode, copy_number, condition, acquisition_date,
        acquisition_source, location, replacement_cost
    ) VALUES (
        next_copy_id + 4, item_west_id, 'COPY-WEST-001', 1, 'good',
        '2023-05-15', 'purchase', 'In Transit - West to Main', 28.99
    ) RETURNING id INTO copy5_id;

    -- Overdue copy 1
    INSERT INTO item_copies (
        id, catalog_item_id, barcode, copy_number, condition, acquisition_date,
        acquisition_source, location, replacement_cost
    ) VALUES (
        next_copy_id + 5, item_overdue1_id, 'COPY-OVERDUE-001', 1, 'good',
        '2022-06-01', 'purchase', 'Main Branch', 18.99
    ) RETURNING id INTO copy6_id;

    -- Overdue copy 2
    INSERT INTO item_copies (
        id, catalog_item_id, barcode, copy_number, condition, acquisition_date,
        acquisition_source, location, replacement_cost
    ) VALUES (
        next_copy_id + 6, item_overdue2_id, 'COPY-OVERDUE-002', 1, 'fair',
        '2021-08-20', 'purchase', 'Main Branch', 16.99
    ) RETURNING id INTO copy7_id;

    -- ============================================================================
    -- 6. OVERDUE CHECKOUTS WITH FINES
    -- ============================================================================

    -- Severely overdue checkout (60 days overdue)
    INSERT INTO checkouts (
        user_id, item_id, item_copy_id, status, checked_out_at, due_date,
        renewal_count, last_overdue_days_processed
    ) VALUES (
        patron1_id, item_overdue1_id, copy6_id, 'overdue',
        NOW() - INTERVAL '81 days', NOW() - INTERVAL '60 days', 0, 60
    ) RETURNING id INTO checkout1_id;

    -- Moderately overdue checkout (30 days overdue)
    INSERT INTO checkouts (
        user_id, item_id, item_copy_id, status, checked_out_at, due_date,
        renewal_count, last_overdue_days_processed
    ) VALUES (
        patron1_id, item_overdue2_id, copy7_id, 'overdue',
        NOW() - INTERVAL '51 days', NOW() - INTERVAL '30 days', 1, 30
    ) RETURNING id INTO checkout2_id;

    -- Recently overdue (5 days)
    INSERT INTO checkouts (
        user_id, item_id, item_copy_id, status, checked_out_at, due_date,
        renewal_count, last_overdue_days_processed
    ) VALUES (
        patron3_id, item_main_id, copy1_id, 'overdue',
        NOW() - INTERVAL '26 days', NOW() - INTERVAL '5 days', 0, 5
    ) RETURNING id INTO checkout3_id;

    -- ============================================================================
    -- 7. FINES WITH DIFFERENT PAYMENT STATUSES
    -- ============================================================================

    -- Unpaid overdue fine (large amount)
    INSERT INTO fines (
        user_id, checkout_id, fine_type, status, amount, amount_paid,
        description, created_at
    ) VALUES (
        patron1_id, checkout1_id, 'overdue', 'unpaid', 30.00, 0.00,
        'Overdue fine: 60 days at $0.50/day', NOW() - INTERVAL '60 days'
    );

    -- Partially paid overdue fine
    INSERT INTO fines (
        user_id, checkout_id, fine_type, status, amount, amount_paid,
        description, created_at, updated_at
    ) VALUES (
        patron1_id, checkout2_id, 'overdue', 'partial', 15.00, 7.50,
        'Overdue fine: 30 days at $0.50/day', NOW() - INTERVAL '30 days',
        NOW() - INTERVAL '10 days'
    );

    -- Small unpaid overdue fine
    INSERT INTO fines (
        user_id, checkout_id, fine_type, status, amount, amount_paid,
        description, created_at
    ) VALUES (
        patron3_id, checkout3_id, 'overdue', 'unpaid', 2.50, 0.00,
        'Overdue fine: 5 days at $0.50/day', NOW() - INTERVAL '5 days'
    );

    -- Paid lost item fine
    INSERT INTO fines (
        user_id, fine_type, status, amount, amount_paid,
        description, created_at, paid_at
    ) VALUES (
        patron3_id, 'lost_item', 'paid', 45.00, 45.00,
        'Lost item replacement cost', NOW() - INTERVAL '90 days',
        NOW() - INTERVAL '75 days'
    );

    -- Waived damaged item fine
    INSERT INTO fines (
        user_id, fine_type, status, amount, amount_paid,
        description, created_at, waived_at, waived_by_id, notes
    ) VALUES (
        patron3_id, 'damaged_item', 'waived', 12.00, 0.00,
        'Damaged item - water damage', NOW() - INTERVAL '45 days',
        NOW() - INTERVAL '40 days', staff_circ_id,
        'Waived due to accident - patron apologized and was cooperative'
    );

    -- Unpaid damaged fine
    INSERT INTO fines (
        user_id, fine_type, status, amount, amount_paid,
        description, created_at
    ) VALUES (
        patron1_id, 'damaged_item', 'unpaid', 8.50, 0.00,
        'Damaged book cover - minor wear', NOW() - INTERVAL '20 days'
    );

    -- Partial payment on other fine
    INSERT INTO fines (
        user_id, fine_type, status, amount, amount_paid,
        description, created_at, updated_at
    ) VALUES (
        patron3_id, 'other', 'partial', 20.00, 5.00,
        'Printing fees and late notice postage', NOW() - INTERVAL '15 days',
        NOW() - INTERVAL '5 days'
    );

    -- ============================================================================
    -- 8. HOLDS WITH DIFFERENT STATUSES
    -- ============================================================================

    -- Expired hold (available but patron didn't pick up)
    INSERT INTO holds (
        user_id, item_id, status, position, created_at, notified_at, expires_at
    ) VALUES (
        patron2_id, item_north_id, 'expired', NULL,
        NOW() - INTERVAL '25 days', NOW() - INTERVAL '10 days',
        NOW() - INTERVAL '3 days'
    );

    -- Another expired hold
    INSERT INTO holds (
        user_id, item_id, status, position, created_at, notified_at, expires_at
    ) VALUES (
        patron2_id, item_south_id, 'expired', NULL,
        NOW() - INTERVAL '30 days', NOW() - INTERVAL '15 days',
        NOW() - INTERVAL '8 days'
    );

    -- Ready for pickup (about to expire)
    INSERT INTO holds (
        user_id, item_id, status, position, created_at, notified_at, expires_at
    ) VALUES (
        patron2_id, item_east_id, 'ready', NULL,
        NOW() - INTERVAL '8 days', NOW() - INTERVAL '6 days',
        NOW() + INTERVAL '1 day'
    );

    -- Pending hold (in queue)
    INSERT INTO holds (
        user_id, item_id, status, position, created_at
    ) VALUES (
        patron4_id, item_overdue1_id, 'pending', 1, NOW() - INTERVAL '15 days'
    );

    -- Cancelled hold
    INSERT INTO holds (
        user_id, item_id, status, position, created_at
    ) VALUES (
        patron5_id, item_west_id, 'cancelled', NULL, NOW() - INTERVAL '5 days'
    );

    -- ============================================================================
    -- 9. READING PROGRAMS WITH VARIOUS COMPLETION STATUSES
    -- ============================================================================

    -- Active summer reading program
    INSERT INTO reading_programs (
        name, description, program_type, age_group, target_age_min, target_age_max,
        start_date, end_date, reading_goal_type, reading_goal_value, is_active,
        created_by_id
    ) VALUES (
        'Summer Reading Challenge 2026',
        'Read 10 books this summer and win prizes!',
        'summer', 'Children', 6, 12,
        '2026-06-01', '2026-08-31', 'books', 10, true,
        staff_reader_id
    ) RETURNING id INTO summer_reading_id;

    -- Completed winter reading program
    INSERT INTO reading_programs (
        name, description, program_type, age_group, target_age_min, target_age_max,
        start_date, end_date, reading_goal_type, reading_goal_value, is_active,
        created_by_id
    ) VALUES (
        'Winter Reading Wonderland 2025',
        'Read 500 minutes during winter break!',
        'winter', 'All Ages', NULL, NULL,
        '2025-12-01', '2026-01-15', 'minutes', 500, false,
        staff_reader_id
    ) RETURNING id INTO winter_reading_id;

    -- Active teen challenge
    INSERT INTO reading_programs (
        name, description, program_type, age_group, target_age_min, target_age_max,
        start_date, end_date, reading_goal_type, reading_goal_value, is_active,
        created_by_id
    ) VALUES (
        'Teen Reading Challenge Spring 2026',
        'Read 2000 pages this spring!',
        'special', 'Teens', 13, 18,
        '2026-03-01', '2026-05-31', 'pages', 2000, true,
        staff_reader_id
    ) RETURNING id INTO teen_challenge_id;

    -- ============================================================================
    -- 10. READING REGISTRATIONS WITH VARIOUS PROGRESS
    -- ============================================================================

    -- Registration 1: Completed goal
    WITH reg AS (
        INSERT INTO reading_registrations (
            user_id, program_id, registered_at, goal_target
        ) VALUES (
            patron4_id, winter_reading_id, NOW() - INTERVAL '60 days', 500
        ) RETURNING id
    )
    INSERT INTO reading_log_entries (
        registration_id, logged_at, books_read, minutes_read, pages_read,
        title, author, rating
    )
    SELECT
        reg.id,
        NOW() - (INTERVAL '1 day' * (60 - n*5)),
        1, 100, 35,
        'Book ' || n, 'Author ' || n, 4 + (n % 2)
    FROM reg, generate_series(1, 5) n;

    -- Registration 2: Partially completed (60%)
    WITH reg AS (
        INSERT INTO reading_registrations (
            user_id, program_id, registered_at, goal_target
        ) VALUES (
            patron4_id, summer_reading_id, NOW() - INTERVAL '30 days', 10
        ) RETURNING id
    )
    INSERT INTO reading_log_entries (
        registration_id, logged_at, books_read, minutes_read, pages_read,
        title, author, notes
    )
    SELECT
        reg.id,
        NOW() - (INTERVAL '1 day' * (30 - n*4)),
        1, 60, 25,
        'Summer Book ' || n, 'Summer Author ' || n,
        'Great summer reading!'
    FROM reg, generate_series(1, 6) n;

    -- Registration 3: Just started (10%)
    WITH reg AS (
        INSERT INTO reading_registrations (
            user_id, program_id, registered_at, goal_target
        ) VALUES (
            patron5_id, summer_reading_id, NOW() - INTERVAL '5 days', 10
        ) RETURNING id
    )
    INSERT INTO reading_log_entries (
        registration_id, logged_at, books_read, minutes_read, pages_read,
        title, author
    ) VALUES (
        (SELECT id FROM reg), NOW() - INTERVAL '3 days', 1, 45, 30,
        'First Summer Read', 'New Author'
    );

    -- Registration 4: Exceeded goal (120%)
    WITH reg AS (
        INSERT INTO reading_registrations (
            user_id, program_id, registered_at, goal_target
        ) VALUES (
            patron4_id, teen_challenge_id, NOW() - INTERVAL '40 days', 2000
        ) RETURNING id
    )
    INSERT INTO reading_log_entries (
        registration_id, logged_at, books_read, minutes_read, pages_read,
        title, author, rating
    )
    SELECT
        reg.id,
        NOW() - (INTERVAL '1 day' * (40 - n*3)),
        1, 180, 200,
        'Teen Novel ' || n, 'YA Author ' || n, 5
    FROM reg, generate_series(1, 12) n;

    -- ============================================================================
    -- 11. EVENTS WITH DIFFERENT REGISTRATION STATES
    -- ============================================================================

    -- Event that is FULL (max attendees reached)
    INSERT INTO events (
        title, description, start_time, end_time, location, is_virtual,
        audience, category, max_attendees, registration_required, is_published,
        is_featured
    ) VALUES (
        'Story Time Adventure - FULL',
        'Interactive story time for kids ages 3-6. This event is now full!',
        NOW() + INTERVAL '5 days' + INTERVAL '10 hours',
        NOW() + INTERVAL '5 days' + INTERVAL '11 hours',
        'Main Branch - Children''s Room', false,
        'Children', 'Storytime', 20, true, true, true
    ) RETURNING id INTO event_full_id;

    -- Fill the event with registrations
    INSERT INTO event_registrations (
        event_id, patron_name, patron_email, patron_phone, status, reminder_requested
    )
    SELECT
        event_full_id,
        'Child ' || n || ' LastName',
        'parent' || n || '@email.test',
        '555-' || LPAD(n::TEXT, 4, '0'),
        'registered',
        (n % 2 = 0)
    FROM generate_series(1, 20) n;

    -- Event that is CANCELLED
    INSERT INTO events (
        title, description, start_time, end_time, location, is_virtual,
        audience, category, max_attendees, registration_required, is_published,
        is_featured
    ) VALUES (
        'Author Meet & Greet - CANCELLED',
        'Unfortunately this event has been cancelled due to author illness.',
        NOW() + INTERVAL '10 days' + INTERVAL '18 hours',
        NOW() + INTERVAL '10 days' + INTERVAL '20 hours',
        'Main Branch - Community Room', false,
        'Adults', 'Author Event', 50, true, false, false
    ) RETURNING id INTO event_cancelled_id;

    -- Add some registrations that are now cancelled
    INSERT INTO event_registrations (
        event_id, patron_name, patron_email, patron_phone, status, reminder_requested
    ) VALUES
        (event_cancelled_id, 'John Reader', 'john@email.test', '555-1001', 'cancelled', false),
        (event_cancelled_id, 'Jane Bookworm', 'jane@email.test', '555-1002', 'cancelled', true),
        (event_cancelled_id, 'Bob Literature', 'bob@email.test', '555-1003', 'cancelled', false);

    -- Event that is ARCHIVED (past event)
    INSERT INTO events (
        title, description, start_time, end_time, location, is_virtual,
        virtual_link, audience, category, max_attendees, registration_required,
        is_published, is_featured
    ) VALUES (
        'Winter Reading Kickoff - ARCHIVED',
        'Kickoff event for our winter reading program. This event has concluded.',
        NOW() - INTERVAL '60 days' + INTERVAL '14 hours',
        NOW() - INTERVAL '60 days' + INTERVAL '16 hours',
        'Virtual Event', true,
        'https://zoom.us/j/archived123456',
        'All Ages', 'Reading Program', 100, true, true, false
    ) RETURNING id INTO event_archived_id;

    -- Add archived registrations (mix of attended and no-show)
    INSERT INTO event_registrations (
        event_id, patron_name, patron_email, patron_phone, status, reminder_requested
    )
    SELECT
        event_archived_id,
        'Patron ' || n,
        'archived' || n || '@email.test',
        '555-2' || LPAD(n::TEXT, 3, '0'),
        CASE WHEN n % 3 = 0 THEN 'no-show' ELSE 'attended' END,
        (n % 2 = 0)
    FROM generate_series(1, 45) n;

    -- Normal event with some registrations
    INSERT INTO events (
        title, description, start_time, end_time, location, is_virtual,
        audience, category, max_attendees, registration_required, is_published,
        is_featured
    ) VALUES (
        'Tech Tuesday: Introduction to Databases',
        'Learn the basics of databases and SQL in this hands-on workshop.',
        NOW() + INTERVAL '15 days' + INTERVAL '18 hours',
        NOW() + INTERVAL '15 days' + INTERVAL '20 hours',
        'Main Branch - Computer Lab', false,
        'Adults', 'Technology', 15, true, true, true
    ) RETURNING id INTO event_normal_id;

    -- Add some registrations (not full yet)
    INSERT INTO event_registrations (
        event_id, patron_name, patron_email, patron_phone, status, reminder_requested
    ) VALUES
        (event_normal_id, 'Tech Enthusiast', 'tech@email.test', '555-3001', 'registered', true),
        (event_normal_id, 'Data Curious', 'data@email.test', '555-3002', 'registered', true),
        (event_normal_id, 'SQL Learner', 'sql@email.test', '555-3003', 'registered', false),
        (event_normal_id, 'Database Dave', 'dave@email.test', '555-3004', 'registered', true),
        (event_normal_id, 'Query Quinn', 'quinn@email.test', '555-3005', 'registered', true);

    -- ============================================================================
    -- 12. PAYMENT HISTORY FOR FINES
    -- ============================================================================

    -- Payment history for partially paid fine
    INSERT INTO fine_payment_history (
        fine_id, user_id, amount, payment_method, receipt_number,
        processed_by_id, created_at
    )
    SELECT
        f.id, f.user_id, 7.50, 'card', 'RCPT-' || SUBSTR(MD5(RANDOM()::TEXT), 1, 12),
        staff_circ_id, NOW() - INTERVAL '10 days'
    FROM fines f
    WHERE f.user_id = patron1_id AND f.status = 'partial'
    LIMIT 1;

    -- Payment history for paid lost item
    INSERT INTO fine_payment_history (
        fine_id, user_id, amount, payment_method, receipt_number,
        processed_by_id, created_at
    )
    SELECT
        f.id, f.user_id, 45.00, 'cash', 'CASH-' || TO_CHAR(NOW() - INTERVAL '75 days', 'YYYYMMDD-HH24MISS'),
        staff_circ_id, NOW() - INTERVAL '75 days'
    FROM fines f
    WHERE f.user_id = patron3_id AND f.fine_type = 'lost_item'
    LIMIT 1;

    -- Multiple partial payments
    INSERT INTO fine_payment_history (
        fine_id, user_id, amount, payment_method, receipt_number,
        processed_by_id, created_at
    )
    SELECT
        f.id, f.user_id, 5.00, 'card', 'RCPT-' || SUBSTR(MD5(RANDOM()::TEXT), 1, 12),
        staff_circ_id, NOW() - INTERVAL '5 days'
    FROM fines f
    WHERE f.user_id = patron3_id AND f.fine_type = 'other'
    LIMIT 1;

    RAISE NOTICE 'Edge case test data seeded successfully!';
    RAISE NOTICE 'Created % staff accounts with different permission levels', 4;
    RAISE NOTICE 'Created % patron accounts for testing', 5;
    RAISE NOTICE 'Created % catalog items across 5 branches', 7;
    RAISE NOTICE 'Created % item copies with % in transit between branches', 7, 3;
    RAISE NOTICE 'Created % overdue checkouts', 3;
    RAISE NOTICE 'Created % fines with various payment statuses', 7;
    RAISE NOTICE 'Created % holds with different statuses', 5;
    RAISE NOTICE 'Created % reading programs', 3;
    RAISE NOTICE 'Created % reading registrations with various completion levels', 4;
    RAISE NOTICE 'Created % events (full, cancelled, archived, normal)', 4;

END $$;

COMMIT;
