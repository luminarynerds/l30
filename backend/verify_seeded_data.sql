-- LSC Library - Seeded Data Verification Queries
-- Run these queries to verify that seeded data is present and correct

-- ============================================================================
-- 1. USER ACCOUNTS VERIFICATION
-- ============================================================================

-- Summary of all users by role
SELECT
    'User Summary' as check_name,
    COUNT(*) as total_users,
    COUNT(CASE WHEN role = 'ADMIN' THEN 1 END) as admins,
    COUNT(CASE WHEN role = 'STAFF' THEN 1 END) as staff,
    COUNT(CASE WHEN role = 'PATRON' THEN 1 END) as patrons,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_users
FROM "user";

-- Sample of seeded users
SELECT 'Sample Users' as check_name, id, email, role, is_active, created_at
FROM "user"
ORDER BY id LIMIT 10;

-- Expected: At least 5 users (1 admin, 1 staff, 3+ patrons)
-- Admin account should have email: admin@library.test


-- ============================================================================
-- 2. CATALOG ITEMS VERIFICATION
-- ============================================================================

-- Summary of catalog items by type
SELECT
    'Catalog Summary' as check_name,
    COUNT(*) as total_items,
    COUNT(CASE WHEN item_type = 'book' THEN 1 END) as books,
    COUNT(CASE WHEN item_type = 'audiobook' THEN 1 END) as audiobooks,
    COUNT(CASE WHEN item_type = 'dvd' THEN 1 END) as dvds,
    COUNT(CASE WHEN item_type = 'game' THEN 1 END) as games,
    COUNT(CASE WHEN status = 'available' THEN 1 END) as available,
    COUNT(CASE WHEN status = 'checked_out' THEN 1 END) as checked_out
FROM catalog_item;

-- Sample of seeded items
SELECT 'Sample Catalog Items' as check_name, id, title, author, item_type, status, isbn
FROM catalog_item
ORDER BY id LIMIT 10;

-- Items without ISBN (should have some)
SELECT 'Items Without ISBN' as check_name, count(*) as count
FROM catalog_item
WHERE isbn IS NULL OR isbn = '';

-- Expected: At least 20 catalog items with diverse types
-- At least 10 should be marked as 'available'
-- Items should have titles, authors, ISBNs for books


-- ============================================================================
-- 3. EVENTS VERIFICATION
-- ============================================================================

-- Summary of events by status (future/past)
SELECT
    'Events Summary' as check_name,
    COUNT(*) as total_events,
    COUNT(CASE WHEN start_time > NOW() THEN 1 END) as future_events,
    COUNT(CASE WHEN start_time <= NOW() THEN 1 END) as past_events,
    COUNT(CASE WHEN registration_required = true THEN 1 END) as requiring_registration
FROM event;

-- Sample of seeded events
SELECT 'Sample Events' as check_name, id, title, start_time, end_time, location, registration_required
FROM event
ORDER BY start_time DESC LIMIT 10;

-- Event registrations
SELECT 'Event Registrations Summary' as check_name, COUNT(*) as registrations
FROM event_registration;

-- Expected: At least 5 events
-- Some should be future events for testing
-- Some should require registration


-- ============================================================================
-- 4. LIBRARY ROOMS VERIFICATION
-- ============================================================================

-- Summary of rooms by type
SELECT
    'Rooms Summary' as check_name,
    COUNT(*) as total_rooms,
    COUNT(DISTINCT room_type) as room_types,
    MIN(capacity) as min_capacity,
    MAX(capacity) as max_capacity,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_rooms
FROM room;

-- Room breakdown by type
SELECT 'Rooms by Type' as check_name, room_type, COUNT(*) as count, AVG(capacity) as avg_capacity
FROM room
GROUP BY room_type;

-- Sample rooms
SELECT 'Sample Rooms' as check_name, id, name, room_type, capacity, floor, room_number
FROM room
ORDER BY id LIMIT 10;

-- Room equipment
SELECT 'Room Equipment Summary' as check_name, COUNT(*) as equipment_items
FROM room_equipment;

-- Expected: At least 4 rooms with different types (study, meeting, lab, event)
-- Each room should have a positive capacity


-- ============================================================================
-- 5. CIRCULATION DATA VERIFICATION
-- ============================================================================

-- Checkouts summary
SELECT
    'Checkouts Summary' as check_name,
    COUNT(*) as total_checkouts,
    COUNT(CASE WHEN status = 'ACTIVE' THEN 1 END) as active,
    COUNT(CASE WHEN status = 'RETURNED' THEN 1 END) as returned,
    COUNT(CASE WHEN due_date < NOW() THEN 1 END) as overdue
FROM checkout;

-- Sample checkouts with user and item info
SELECT 'Sample Checkouts' as check_name,
       c.id, u.email, ci.title, c.checkout_date, c.due_date, c.status
FROM checkout c
JOIN "user" u ON c.patron_id = u.id
JOIN catalog_item ci ON c.catalog_item_id = ci.id
ORDER BY c.id DESC LIMIT 10;

-- Holds summary
SELECT
    'Holds Summary' as check_name,
    COUNT(*) as total_holds,
    COUNT(CASE WHEN status = 'ACTIVE' THEN 1 END) as active,
    COUNT(CASE WHEN status = 'FULFILLED' THEN 1 END) as fulfilled,
    COUNT(CASE WHEN status = 'CANCELLED' THEN 1 END) as cancelled
FROM hold;

-- Fines summary
SELECT
    'Fines Summary' as check_name,
    COUNT(*) as total_fines,
    SUM(amount) as total_amount,
    COUNT(CASE WHEN paid = true THEN 1 END) as paid,
    COUNT(CASE WHEN paid = false THEN 1 END) as unpaid
FROM fine;

-- Expected: Checkouts and holds should exist if circulation data was seeded
-- Overdue items may exist for testing edge cases


-- ============================================================================
-- 6. COLLECTIONS & RESOURCES VERIFICATION
-- ============================================================================

-- Collections summary
SELECT
    'Collections Summary' as check_name,
    COUNT(*) as total_collections,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active
FROM collection;

-- Sample collections
SELECT 'Sample Collections' as check_name, id, name, description, is_active
FROM collection
ORDER BY id LIMIT 10;

-- Reading lists
SELECT
    'Reading Lists Summary' as check_name,
    COUNT(*) as total_lists,
    COUNT(CASE WHEN is_public = true THEN 1 END) as public
FROM reading_list;

-- Database subscriptions
SELECT
    'Database Subscriptions Summary' as check_name,
    COUNT(*) as total_subscriptions,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active,
    COUNT(DISTINCT provider) as unique_providers
FROM database_subscription;

-- Expected: At least 3 collections
-- At least 5 database subscriptions


-- ============================================================================
-- 7. STAFF & GOVERNANCE VERIFICATION
-- ============================================================================

-- Staff bios
SELECT
    'Staff Summary' as check_name,
    COUNT(*) as total_staff_bios
FROM staff_bio;

-- Board members
SELECT
    'Board Members Summary' as check_name,
    COUNT(*) as total_members,
    COUNT(CASE WHEN position = 'President' THEN 1 END) as presidents,
    COUNT(CASE WHEN position = 'Treasurer' THEN 1 END) as treasurers,
    COUNT(CASE WHEN position = 'Secretary' THEN 1 END) as secretaries
FROM board_member;

-- Sample board members
SELECT 'Sample Board Members' as check_name, id, name, position, start_date
FROM board_member
ORDER BY id LIMIT 10;

-- Expected: At least 1 staff bio
-- At least 3 board members


-- ============================================================================
-- 8. ANNOUNCEMENTS & MARKETING VERIFICATION
-- ============================================================================

-- Announcements
SELECT
    'Announcements Summary' as check_name,
    COUNT(*) as total_announcements,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active
FROM announcement_banner;

-- Staff picks
SELECT
    'Staff Picks Summary' as check_name,
    COUNT(DISTINCT staff_picks_list_id) as total_lists,
    COUNT(*) as total_picks
FROM staff_pick_item;

-- Expected: At least 1 announcement
-- Staff picks lists should exist


-- ============================================================================
-- 9. FOREIGN KEY INTEGRITY CHECK
-- ============================================================================

-- Orphaned checkouts (checkouts with missing users)
SELECT 'ORPHANED RECORDS' as check_name, 'Checkouts with missing users' as issue_type, COUNT(*) as count
FROM checkout c
WHERE NOT EXISTS (SELECT 1 FROM "user" u WHERE u.id = c.patron_id);

-- Orphaned checkouts (checkouts with missing items)
SELECT 'ORPHANED RECORDS' as check_name, 'Checkouts with missing items' as issue_type, COUNT(*) as count
FROM checkout c
WHERE NOT EXISTS (SELECT 1 FROM catalog_item i WHERE i.id = c.catalog_item_id);

-- Orphaned holds (holds with missing users)
SELECT 'ORPHANED RECORDS' as check_name, 'Holds with missing users' as issue_type, COUNT(*) as count
FROM hold h
WHERE NOT EXISTS (SELECT 1 FROM "user" u WHERE u.id = h.patron_id);

-- Orphaned holds (holds with missing items)
SELECT 'ORPHANED RECORDS' as check_name, 'Holds with missing items' as issue_type, COUNT(*) as count
FROM hold h
WHERE NOT EXISTS (SELECT 1 FROM catalog_item i WHERE i.id = h.catalog_item_id);

-- Orphaned fines (fines with missing users)
SELECT 'ORPHANED RECORDS' as check_name, 'Fines with missing users' as issue_type, COUNT(*) as count
FROM fine f
WHERE NOT EXISTS (SELECT 1 FROM "user" u WHERE u.id = f.patron_id);


-- ============================================================================
-- 10. CONSTRAINTS & VALIDATION CHECK
-- ============================================================================

-- Users with invalid email
SELECT 'CONSTRAINT VIOLATIONS' as check_name, 'Users with invalid email' as issue_type, COUNT(*) as count
FROM "user"
WHERE email NOT LIKE '%@%' OR email IS NULL;

-- Catalog items with missing title
SELECT 'CONSTRAINT VIOLATIONS' as check_name, 'Catalog items without title' as issue_type, COUNT(*) as count
FROM catalog_item
WHERE title IS NULL OR title = '';

-- Events with invalid times (end before start)
SELECT 'CONSTRAINT VIOLATIONS' as check_name, 'Events with invalid times' as issue_type, COUNT(*) as count
FROM event
WHERE end_time IS NOT NULL AND end_time < start_time;

-- Rooms with invalid capacity
SELECT 'CONSTRAINT VIOLATIONS' as check_name, 'Rooms with invalid capacity' as issue_type, COUNT(*) as count
FROM room
WHERE capacity IS NULL OR capacity <= 0;


-- ============================================================================
-- SUMMARY REPORT
-- ============================================================================

SELECT 'SUMMARY: Minimum Expected Seeded Data' as report;
SELECT '  Users: At least 5 (1 admin, 1 staff, 3+ patrons)' as requirement;
SELECT '  Catalog Items: At least 20 (diverse types, 10+ available)' as requirement;
SELECT '  Events: At least 5 (some future events)' as requirement;
SELECT '  Rooms: At least 4 (different types)' as requirement;
SELECT '  Checkouts: At least a few (for testing circulation)' as requirement;
SELECT '  Collections: At least 3' as requirement;
SELECT '  Database Subscriptions: At least 5' as requirement;
SELECT '  Board Members: At least 3' as requirement;
SELECT '  Announcements: At least 1' as requirement;
SELECT '  No orphaned or constraint-violating records' as requirement;
