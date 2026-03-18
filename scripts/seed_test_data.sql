-- Seed test data for Little Schitt Creek Library
-- Creates test patron accounts and sample checkouts
-- Test password for all accounts: "password"

-- Test patron accounts
INSERT INTO users (
    email, password_hash, first_name, last_name, role, is_active,
    library_card, phone, address,
    reading_minutes_owed, reading_minutes_logged,
    failed_login_attempts, email_verified, track_reading_history
) VALUES
('alice.wilson@test.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2', 'Alice', 'Wilson', 'PATRON', true, 'LSC100001', '(613) 555-1001', '123 Main St, Little Schitt Creek, ON', 0, 0, 0, true, true),
('bob.chen@test.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2', 'Bob', 'Chen', 'PATRON', true, 'LSC100002', '(613) 555-1002', '456 Oak Ave, Little Schitt Creek, ON', 0, 0, 0, true, true),
('carol.rodriguez@test.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2', 'Carol', 'Rodriguez', 'PATRON', true, 'LSC100003', '(613) 555-1003', '789 Maple Dr, Little Schitt Creek, ON', 0, 0, 0, true, true),
('david.kim@test.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2', 'David', 'Kim', 'PATRON', true, 'LSC100004', '(613) 555-1004', '321 Pine St, Little Schitt Creek, ON', 0, 0, 0, true, true),
('emma.johnson@test.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2', 'Emma', 'Johnson', 'PATRON', true, 'LSC100005', '(613) 555-1005', '654 Elm Rd, Little Schitt Creek, ON', 0, 0, 0, true, true),
('frank.patel@test.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2', 'Frank', 'Patel', 'PATRON', true, 'LSC100006', '(613) 555-1006', '987 Cedar Ln, Little Schitt Creek, ON', 0, 0, 0, true, true),
('grace.thompson@test.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2', 'Grace', 'Thompson', 'PATRON', true, 'LSC100007', '(613) 555-1007', '147 Birch Way, Little Schitt Creek, ON', 0, 0, 0, true, true),
('henry.martinez@test.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2', 'Henry', 'Martinez', 'PATRON', true, 'LSC100008', '(613) 555-1008', '258 Spruce Ct, Little Schitt Creek, ON', 0, 0, 0, true, true),
('iris.lee@test.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2', 'Iris', 'Lee', 'PATRON', true, 'LSC100009', '(613) 555-1009', '369 Willow Pl, Little Schitt Creek, ON', 0, 0, 0, true, true),
('jack.anderson@test.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lk3v8oj/BQB2', 'Jack', 'Anderson', 'PATRON', true, 'LSC100010', '(613) 555-1010', '741 Ash Blvd, Little Schitt Creek, ON', 0, 0, 0, true, true)
ON CONFLICT (email) DO NOTHING;

-- Create some sample checkouts (books currently checked out)
WITH test_users AS (
    SELECT id FROM users WHERE email LIKE '%@test.com' AND role = 'PATRON' LIMIT 5
),
available_books AS (
    SELECT id FROM catalog_items WHERE status = 'available' LIMIT 5
)
INSERT INTO checkouts (user_id, item_id, status, checked_out_at, due_date)
SELECT
    tu.id,
    ab.id,
    'active',
    NOW() - (ROW_NUMBER() OVER () || ' days')::INTERVAL,
    NOW() + INTERVAL '14 days'
FROM (SELECT id, ROW_NUMBER() OVER () as rn FROM test_users) tu
CROSS JOIN (SELECT id, ROW_NUMBER() OVER () as rn FROM available_books) ab
WHERE tu.rn = ab.rn
ON CONFLICT DO NOTHING;

-- Update checked out items to reflect their status
UPDATE catalog_items
SET status = 'checked_out'
WHERE id IN (SELECT item_id FROM checkouts WHERE returned_at IS NULL AND status = 'active');

-- Create some holds (waiting list for checked out books)
WITH test_users_for_holds AS (
    SELECT id FROM users WHERE email LIKE '%@test.com' AND role = 'PATRON' OFFSET 5 LIMIT 3
),
checked_out_books AS (
    SELECT id FROM catalog_items WHERE status = 'checked_out' LIMIT 3
)
INSERT INTO holds (user_id, item_id, status, position, created_at, expires_at)
SELECT
    tuh.id,
    cob.id,
    'pending',
    ROW_NUMBER() OVER (PARTITION BY cob.id ORDER BY tuh.id),
    NOW(),
    NOW() + INTERVAL '7 days'
FROM (SELECT id, ROW_NUMBER() OVER () as rn FROM test_users_for_holds) tuh
CROSS JOIN (SELECT id, ROW_NUMBER() OVER () as rn FROM checked_out_books) cob
WHERE tuh.rn = cob.rn
ON CONFLICT DO NOTHING;

-- Summary report
\echo ''
\echo '==================================================='
\echo '     L30 LIBRARY TEST DATA SUMMARY'
\echo '==================================================='
\echo ''

SELECT
    'Total Users (test accounts): ' || COUNT(*) as summary
FROM users WHERE email LIKE '%@test.com';

SELECT
    'Total Catalog Items: ' || COUNT(*) as summary
FROM catalog_items;

SELECT
    'Available: ' || COUNT(*) || ', Checked Out: ' || (SELECT COUNT(*) FROM catalog_items WHERE status = 'checked_out') as summary
FROM catalog_items WHERE status = 'available';

SELECT
    'Active Checkouts: ' || COUNT(*) as summary
FROM checkouts WHERE returned_at IS NULL AND status = 'active';

SELECT
    'Active Holds: ' || COUNT(*) as summary
FROM holds WHERE status = 'pending';

\echo ''
\echo 'Test Patron Accounts (password: "password"):'
\echo '---------------------------------------------'

SELECT
    email,
    first_name || ' ' || last_name as name,
    library_card
FROM users
WHERE email LIKE '%@test.com' AND role = 'PATRON'
ORDER BY email;

\echo ''
\echo '==================================================='
\echo ''
