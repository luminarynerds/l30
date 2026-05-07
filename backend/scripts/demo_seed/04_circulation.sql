-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- =============================================================================
-- 04_circulation.sql - Checkouts, Holds, Fines, Patron Activities
-- =============================================================================
-- Depends on: 02_users (users 1-221), 03_catalog (catalog_items 1-100, item_copies 1-150)
-- Depends on: 01_foundation (branches: 1=Main, 2=Bookmobile)
-- =============================================================================

BEGIN;

-- Clear existing data (order matters for FK constraints)
TRUNCATE patron_activities, fines, holds, checkouts RESTART IDENTITY CASCADE;

-- =============================================================================
-- CHECKOUTS (52 total)
-- =============================================================================
-- No checked_out_by_id column; staff tracking is done via patron_activities.
-- item_copy_id has no FK constraint but should be consistent with item_id.
-- Constraints: due_date > checked_out_at, returned_at > checked_out_at, renewal_count >= 0

INSERT INTO checkouts (id, user_id, item_id, item_copy_id, status, checked_out_at, due_date, returned_at, renewal_count, last_overdue_days_processed) VALUES

-- ACTIVE checkouts (20) - checked out 1-3 weeks ago, due in coming weeks
( 1, 16,  1,   1, 'active'::checkoutstatus,   '2026-04-09 10:15:00+00', '2026-04-30 23:59:00+00', NULL, 0, 0),
( 2, 17,  3,   6, 'active'::checkoutstatus,   '2026-04-10 14:30:00+00', '2026-05-01 23:59:00+00', NULL, 0, 0),
( 3, 18,  5,   9, 'active'::checkoutstatus,   '2026-04-11 09:45:00+00', '2026-05-02 23:59:00+00', NULL, 0, 0),
( 4, 19,  7,  13, 'active'::checkoutstatus,   '2026-04-11 11:00:00+00', '2026-05-02 23:59:00+00', NULL, 1, 0),
( 5, 20,  9,  17, 'active'::checkoutstatus,   '2026-04-12 15:20:00+00', '2026-05-03 23:59:00+00', NULL, 0, 0),
( 6, 21, 11,  19, 'active'::checkoutstatus,   '2026-04-13 10:00:00+00', '2026-05-04 23:59:00+00', NULL, 0, 0),
( 7, 22, 13,  22, 'active'::checkoutstatus,   '2026-04-13 13:45:00+00', '2026-05-04 23:59:00+00', NULL, 0, 0),
( 8, 23, 15,  25, 'active'::checkoutstatus,   '2026-04-14 09:30:00+00', '2026-05-05 23:59:00+00', NULL, 0, 0),
( 9, 24, 17,  27, 'active'::checkoutstatus,   '2026-04-14 14:00:00+00', '2026-05-05 23:59:00+00', NULL, 0, 0),
(10, 25, 19,  29, 'active'::checkoutstatus,   '2026-04-15 10:15:00+00', '2026-05-06 23:59:00+00', NULL, 0, 0),
(11, 26, 21,  31, 'active'::checkoutstatus,   '2026-04-15 11:30:00+00', '2026-05-06 23:59:00+00', NULL, 0, 0),
(12, 27, 23,  35, 'active'::checkoutstatus,   '2026-04-16 09:00:00+00', '2026-05-07 23:59:00+00', NULL, 0, 0),
(13, 28, 25,  38, 'active'::checkoutstatus,   '2026-04-16 14:45:00+00', '2026-05-07 23:59:00+00', NULL, 0, 0),
(14, 29, 27,  41, 'active'::checkoutstatus,   '2026-04-17 10:30:00+00', '2026-05-08 23:59:00+00', NULL, 0, 0),
(15, 30, 29,  44, 'active'::checkoutstatus,   '2026-04-17 13:15:00+00', '2026-05-08 23:59:00+00', NULL, 0, 0),
(16, 31, 31,  46, 'active'::checkoutstatus,   '2026-04-18 09:30:00+00', '2026-05-09 23:59:00+00', NULL, 0, 0),
(17, 32, 33,  49, 'active'::checkoutstatus,   '2026-04-18 15:00:00+00', '2026-05-09 23:59:00+00', NULL, 0, 0),
(18, 33, 35,  52, 'active'::checkoutstatus,   '2026-04-19 10:45:00+00', '2026-05-10 23:59:00+00', NULL, 0, 0),
(19, 34, 37,  56, 'active'::checkoutstatus,   '2026-04-20 11:00:00+00', '2026-05-11 23:59:00+00', NULL, 0, 0),
(20, 35, 39,  59, 'active'::checkoutstatus,   '2026-04-21 09:15:00+00', '2026-05-12 23:59:00+00', NULL, 0, 0),

-- OVERDUE checkouts (5) - due dates in the past, still out
(21, 36,  2,   3, 'overdue'::checkoutstatus,  '2026-03-25 10:00:00+00', '2026-04-15 23:59:00+00', NULL, 0, 8),
(22, 37,  4,   7, 'overdue'::checkoutstatus,  '2026-03-28 14:30:00+00', '2026-04-18 23:59:00+00', NULL, 0, 5),
(23, 38,  6,  11, 'overdue'::checkoutstatus,  '2026-03-30 09:15:00+00', '2026-04-20 23:59:00+00', NULL, 1, 3),
(24, 39,  8,  14, 'overdue'::checkoutstatus,  '2026-04-01 11:45:00+00', '2026-04-22 23:59:00+00', NULL, 0, 1),
(25, 40, 10,  18, 'overdue'::checkoutstatus,  '2026-04-02 15:00:00+00', '2026-04-23 23:59:00+00', NULL, 0, 0),

-- RETURNED checkouts (25) - returned in past month
(26, 41, 12,  20, 'returned'::checkoutstatus, '2026-03-15 10:00:00+00', '2026-04-05 23:59:00+00', '2026-04-02 14:30:00+00', 0, 0),
(27, 42, 14,  23, 'returned'::checkoutstatus, '2026-03-16 11:15:00+00', '2026-04-06 23:59:00+00', '2026-04-04 09:45:00+00', 0, 0),
(28, 43, 16,  26, 'returned'::checkoutstatus, '2026-03-17 09:30:00+00', '2026-04-07 23:59:00+00', '2026-04-07 16:00:00+00', 0, 0),
(29, 44, 18,  28, 'returned'::checkoutstatus, '2026-03-18 14:00:00+00', '2026-04-08 23:59:00+00', '2026-04-05 10:15:00+00', 0, 0),
(30, 45, 20,  30, 'returned'::checkoutstatus, '2026-03-19 10:45:00+00', '2026-04-09 23:59:00+00', '2026-04-08 13:00:00+00', 0, 0),
(31, 46, 22,  34, 'returned'::checkoutstatus, '2026-03-20 15:30:00+00', '2026-04-10 23:59:00+00', '2026-04-09 11:30:00+00', 0, 0),
(32, 47, 24,  37, 'returned'::checkoutstatus, '2026-03-21 09:00:00+00', '2026-04-11 23:59:00+00', '2026-04-10 15:45:00+00', 1, 0),
(33, 48, 26,  40, 'returned'::checkoutstatus, '2026-03-22 11:30:00+00', '2026-04-12 23:59:00+00', '2026-04-11 09:00:00+00', 0, 0),
(34, 49, 28,  43, 'returned'::checkoutstatus, '2026-03-23 13:45:00+00', '2026-04-13 23:59:00+00', '2026-04-12 14:30:00+00', 0, 0),
(35, 50, 30,  45, 'returned'::checkoutstatus, '2026-03-24 10:15:00+00', '2026-04-14 23:59:00+00', '2026-04-13 10:00:00+00', 0, 0),
(36, 16, 32,  47, 'returned'::checkoutstatus, '2026-03-25 14:30:00+00', '2026-04-15 23:59:00+00', '2026-04-14 16:15:00+00', 0, 0),
(37, 17, 34,  50, 'returned'::checkoutstatus, '2026-03-26 09:45:00+00', '2026-04-16 23:59:00+00', '2026-04-15 11:30:00+00', 0, 0),
(38, 18, 36,  53, 'returned'::checkoutstatus, '2026-03-27 11:00:00+00', '2026-04-17 23:59:00+00', '2026-04-16 09:00:00+00', 0, 0),
(39, 19, 38,  58, 'returned'::checkoutstatus, '2026-03-28 15:20:00+00', '2026-04-18 23:59:00+00', '2026-04-17 14:45:00+00', 0, 0),
(40, 20, 40,  60, 'returned'::checkoutstatus, '2026-03-29 10:00:00+00', '2026-04-19 23:59:00+00', '2026-04-18 10:30:00+00', 0, 0),
(41, 51, 42,  62, 'returned'::checkoutstatus, '2026-03-30 13:15:00+00', '2026-04-20 23:59:00+00', '2026-04-19 15:00:00+00', 0, 0),
(42, 52, 44,  65, 'returned'::checkoutstatus, '2026-03-31 09:30:00+00', '2026-04-21 23:59:00+00', '2026-04-20 11:45:00+00', 0, 0),
(43, 53, 46,  67, 'returned'::checkoutstatus, '2026-04-01 14:00:00+00', '2026-04-22 23:59:00+00', '2026-04-21 09:30:00+00', 0, 0),
(44, 54, 48,  70, 'returned'::checkoutstatus, '2026-04-02 10:45:00+00', '2026-04-23 23:59:00+00', '2026-04-22 14:00:00+00', 0, 0),
(45, 55, 50,  73, 'returned'::checkoutstatus, '2026-04-03 15:00:00+00', '2026-04-24 23:59:00+00', '2026-04-22 16:30:00+00', 0, 0),
-- Late returns (returned after due date)
(46, 56,  2,   4, 'returned'::checkoutstatus, '2026-03-10 10:00:00+00', '2026-03-31 23:59:00+00', '2026-04-05 10:00:00+00', 0, 5),
(47, 57,  4,   8, 'returned'::checkoutstatus, '2026-03-12 14:15:00+00', '2026-04-02 23:59:00+00', '2026-04-08 13:30:00+00', 0, 6),
(48, 58,  6,  12, 'returned'::checkoutstatus, '2026-03-14 09:30:00+00', '2026-04-04 23:59:00+00', '2026-04-06 11:00:00+00', 0, 2),
(49, 59,  8,  15, 'returned'::checkoutstatus, '2026-03-08 11:00:00+00', '2026-03-29 23:59:00+00', '2026-04-10 09:45:00+00', 0, 12),
(50, 60, 10,  18, 'returned'::checkoutstatus, '2026-03-10 15:30:00+00', '2026-03-31 23:59:00+00', '2026-04-03 14:00:00+00', 0, 3),

-- LOST checkouts (2)
(51, 43, 41,  61, 'lost'::checkoutstatus,     '2026-02-15 10:00:00+00', '2026-03-08 23:59:00+00', NULL, 0, 46),
(52, 44, 43,  64, 'lost'::checkoutstatus,     '2026-02-20 14:30:00+00', '2026-03-13 23:59:00+00', NULL, 0, 41);

SELECT setval('checkouts_id_seq', 52);

-- =============================================================================
-- HOLDS (20 total)
-- =============================================================================

INSERT INTO holds (id, user_id, item_id, pickup_location_id, status, position, notified_at, expires_at, reminder_sent_at, cancelled_at, cancellation_reason, cancelled_by, shelf_slot, patron_on_way, patron_on_way_at, no_show_count, qr_pickup_code, created_at, updated_at) VALUES

-- PENDING holds (8) - placed recently, waiting in queue
( 1, 36,  1, 1, 'pending'::holdstatus,   1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, NULL, 0, NULL, '2026-04-20 10:00:00+00', '2026-04-20 10:00:00+00'),
( 2, 37,  3, 1, 'pending'::holdstatus,   1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, NULL, 0, NULL, '2026-04-20 14:30:00+00', '2026-04-20 14:30:00+00'),
( 3, 38,  5, 1, 'pending'::holdstatus,   2, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, NULL, 0, NULL, '2026-04-21 09:15:00+00', '2026-04-21 09:15:00+00'),
( 4, 39,  7, 1, 'pending'::holdstatus,   1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, NULL, 0, NULL, '2026-04-21 11:00:00+00', '2026-04-21 11:00:00+00'),
( 5, 40, 15, 1, 'pending'::holdstatus,   1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, NULL, 0, NULL, '2026-04-22 10:30:00+00', '2026-04-22 10:30:00+00'),
( 6, 41, 20, 1, 'pending'::holdstatus,   1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, NULL, 0, NULL, '2026-04-22 13:00:00+00', '2026-04-22 13:00:00+00'),
( 7, 42, 25, 1, 'pending'::holdstatus,   1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, NULL, 0, NULL, '2026-04-22 15:45:00+00', '2026-04-22 15:45:00+00'),
( 8, 43, 30, 1, 'pending'::holdstatus,   1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, NULL, 0, NULL, '2026-04-23 09:00:00+00', '2026-04-23 09:00:00+00'),

-- READY holds (3) - on hold shelf, patron notified
( 9, 44, 32, 1, 'ready'::holdstatus,     1, '2026-04-21 10:00:00+00', '2026-04-28 23:59:00+00', NULL, NULL, NULL, NULL, 'A-3', false, NULL, 0, 'QR-HOLD-009', '2026-04-18 09:30:00+00', '2026-04-21 10:00:00+00'),
(10, 45, 34, 1, 'ready'::holdstatus,     1, '2026-04-22 09:00:00+00', '2026-04-29 23:59:00+00', NULL, NULL, NULL, NULL, 'B-1', false, NULL, 0, 'QR-HOLD-010', '2026-04-19 14:00:00+00', '2026-04-22 09:00:00+00'),
(11, 46, 36, 1, 'ready'::holdstatus,     1, '2026-04-22 14:30:00+00', '2026-04-29 23:59:00+00', '2026-04-23 09:00:00+00', NULL, NULL, NULL, 'B-2', false, NULL, 0, 'QR-HOLD-011', '2026-04-20 11:15:00+00', '2026-04-23 09:00:00+00'),

-- FULFILLED holds (5) - patron picked up the item
(12, 47, 24, 1, 'fulfilled'::holdstatus, NULL, '2026-04-10 10:00:00+00', '2026-04-17 23:59:00+00', NULL, NULL, NULL, NULL, NULL, false, NULL, 0, NULL, '2026-04-07 09:00:00+00', '2026-04-12 11:00:00+00'),
(13, 48, 26, 1, 'fulfilled'::holdstatus, NULL, '2026-04-11 09:30:00+00', '2026-04-18 23:59:00+00', NULL, NULL, NULL, NULL, NULL, false, NULL, 0, NULL, '2026-04-08 14:30:00+00', '2026-04-13 10:15:00+00'),
(14, 49, 28, 1, 'fulfilled'::holdstatus, NULL, '2026-04-12 14:00:00+00', '2026-04-19 23:59:00+00', NULL, NULL, NULL, NULL, NULL, false, NULL, 0, NULL, '2026-04-09 10:00:00+00', '2026-04-14 09:30:00+00'),
(15, 50, 30, 1, 'fulfilled'::holdstatus, NULL, '2026-04-13 10:15:00+00', '2026-04-20 23:59:00+00', NULL, NULL, NULL, NULL, NULL, false, NULL, 0, NULL, '2026-04-10 15:00:00+00', '2026-04-15 11:45:00+00'),
(16, 51, 42, 1, 'fulfilled'::holdstatus, NULL, '2026-04-14 09:00:00+00', '2026-04-21 23:59:00+00', NULL, NULL, NULL, NULL, NULL, false, NULL, 0, NULL, '2026-04-11 11:30:00+00', '2026-04-16 10:00:00+00'),

-- CANCELLED holds (2)
(17, 52, 44, 1, 'cancelled'::holdstatus, NULL, NULL, NULL, NULL, '2026-04-18 16:00:00+00', 'No longer needed', 'patron', NULL, false, NULL, 0, NULL, '2026-04-15 09:30:00+00', '2026-04-18 16:00:00+00'),
(18, 53, 46, 1, 'cancelled'::holdstatus, NULL, '2026-04-16 10:00:00+00', '2026-04-23 23:59:00+00', NULL, '2026-04-19 11:00:00+00', 'Found it elsewhere', 'patron', NULL, false, NULL, 0, NULL, '2026-04-13 14:00:00+00', '2026-04-19 11:00:00+00'),

-- EXPIRED holds (2)
(19, 54, 48, 1, 'expired'::holdstatus,   NULL, '2026-04-08 09:00:00+00', '2026-04-15 23:59:00+00', '2026-04-13 09:00:00+00', NULL, NULL, NULL, NULL, false, NULL, 1, NULL, '2026-04-05 10:30:00+00', '2026-04-16 00:00:00+00'),
(20, 55, 50, 1, 'expired'::holdstatus,   NULL, '2026-04-09 14:00:00+00', '2026-04-16 23:59:00+00', '2026-04-14 09:00:00+00', NULL, NULL, NULL, NULL, false, NULL, 0, NULL, '2026-04-06 15:00:00+00', '2026-04-17 00:00:00+00');

SELECT setval('holds_id_seq', 20);

-- =============================================================================
-- FINES (12 total)
-- =============================================================================

INSERT INTO fines (id, user_id, checkout_id, fine_type, status, amount, amount_paid, description, notes, paid_at, waived_at, waived_by_id, created_at, updated_at) VALUES

-- UNPAID overdue fines (5) - linked to overdue and late-return checkouts
( 1, 36, 21, 'overdue'::finetype, 'unpaid'::finestatus, 2.00, 0.00, 'Overdue fine - 8 days', NULL, NULL, NULL, NULL, '2026-04-16 00:00:00+00', '2026-04-23 00:00:00+00'),
( 2, 37, 22, 'overdue'::finetype, 'unpaid'::finestatus, 1.25, 0.00, 'Overdue fine - 5 days', NULL, NULL, NULL, NULL, '2026-04-19 00:00:00+00', '2026-04-23 00:00:00+00'),
( 3, 38, 23, 'overdue'::finetype, 'unpaid'::finestatus, 0.75, 0.00, 'Overdue fine - 3 days', NULL, NULL, NULL, NULL, '2026-04-21 00:00:00+00', '2026-04-23 00:00:00+00'),
( 4, 39, 24, 'overdue'::finetype, 'unpaid'::finestatus, 0.25, 0.00, 'Overdue fine - 1 day',  NULL, NULL, NULL, NULL, '2026-04-23 00:00:00+00', '2026-04-23 00:00:00+00'),
( 5, 40, 25, 'overdue'::finetype, 'unpaid'::finestatus, 0.50, 0.00, 'Overdue fine - accruing', NULL, NULL, NULL, NULL, '2026-04-23 08:00:00+00', '2026-04-23 08:00:00+00'),

-- PAID fines (3) - linked to late-return checkouts
( 6, 56, 46, 'overdue'::finetype, 'paid'::finestatus,   1.25, 1.25, 'Overdue fine - 5 days', 'Paid at desk',        '2026-04-05 10:15:00+00', NULL, NULL, '2026-04-05 10:00:00+00', '2026-04-05 10:15:00+00'),
( 7, 57, 47, 'overdue'::finetype, 'paid'::finestatus,   1.50, 1.50, 'Overdue fine - 6 days', 'Paid at desk',        '2026-04-08 13:45:00+00', NULL, NULL, '2026-04-08 13:30:00+00', '2026-04-08 13:45:00+00'),
( 8, 59, 49, 'overdue'::finetype, 'paid'::finestatus,   3.00, 3.00, 'Overdue fine - 12 days','Paid at desk',        '2026-04-10 10:00:00+00', NULL, NULL, '2026-04-10 09:45:00+00', '2026-04-10 10:00:00+00'),

-- WAIVED fines (2) - staff waived
( 9, 58, 48, 'overdue'::finetype, 'waived'::finestatus, 0.50, 0.00, 'Overdue fine - 2 days', 'First-time patron, waived as courtesy', NULL, '2026-04-06 11:15:00+00', 3, '2026-04-06 11:00:00+00', '2026-04-06 11:15:00+00'),
(10, 43, 51, 'lost_item'::finetype,'waived'::finestatus,25.00, 0.00, 'Lost item replacement', 'Item found and returned after marked lost', NULL, '2026-04-15 14:00:00+00', 7, '2026-04-01 10:00:00+00', '2026-04-15 14:00:00+00'),

-- Additional lost item fine (unpaid)
(11, 44, 52, 'lost_item'::finetype,'unpaid'::finestatus,18.50, 0.00, 'Lost item replacement cost', NULL, NULL, NULL, NULL, '2026-04-05 10:00:00+00', '2026-04-05 10:00:00+00'),

-- Partial payment
(12, 60, 50, 'overdue'::finetype, 'partial'::finestatus, 0.75, 0.50, 'Overdue fine - 3 days', 'Partial payment accepted', '2026-04-03 14:15:00+00', NULL, NULL, '2026-04-03 14:00:00+00', '2026-04-03 14:15:00+00');

SELECT setval('fines_id_seq', 12);

-- =============================================================================
-- PATRON ACTIVITIES (65 total)
-- =============================================================================
-- Activity log entries corresponding to circulation events above.
-- staff_id: 3 (circ desk), 7 (circ desk), 8 (circ desk)
-- item_title and item_author from catalog_items for context

INSERT INTO patron_activities (id, patron_id, staff_id, activity_type, description, item_id, item_title, item_author, fine_id, fine_amount, checkout_id, hold_id, metadata_json, created_at, updated_at) VALUES

-- Checkout activities (for active checkouts 1-10)
( 1, 16, 3, 'checkout'::patronactivitytype, 'Checked out item', 1, 'The Last Lantern on Birch Street', 'Margaret Holloway', NULL, NULL, 1, NULL, NULL, '2026-04-09 10:15:00+00', '2026-04-09 10:15:00+00'),
( 2, 17, 7, 'checkout'::patronactivitytype, 'Checked out item', 3, 'A Thief Among the Stacks', 'Patricia Yuen', NULL, NULL, 2, NULL, NULL, '2026-04-10 14:30:00+00', '2026-04-10 14:30:00+00'),
( 3, 18, 8, 'checkout'::patronactivitytype, 'Checked out item', 5, 'The Quiet Neighbor', 'Sandra Blake', NULL, NULL, 3, NULL, NULL, '2026-04-11 09:45:00+00', '2026-04-11 09:45:00+00'),
( 4, 19, 3, 'checkout'::patronactivitytype, 'Checked out item', 7, 'Second Chance at Starlight', 'Kim Trevino', NULL, NULL, 4, NULL, NULL, '2026-04-11 11:00:00+00', '2026-04-11 11:00:00+00'),
( 5, 20, 7, 'checkout'::patronactivitytype, 'Checked out item', 9, 'Letters Unsent', 'Claire Ashwood', NULL, NULL, 5, NULL, NULL, '2026-04-12 15:20:00+00', '2026-04-12 15:20:00+00'),
( 6, 21, 8, 'checkout'::patronactivitytype, 'Checked out item', 11, 'The Last Signal', 'Victor Chen', NULL, NULL, 6, NULL, NULL, '2026-04-13 10:00:00+00', '2026-04-13 10:00:00+00'),
( 7, 22, 3, 'checkout'::patronactivitytype, 'Checked out item', 13, 'The Memory Market', 'Owen Park', NULL, NULL, 7, NULL, NULL, '2026-04-13 13:45:00+00', '2026-04-13 13:45:00+00'),
( 8, 23, 7, 'checkout'::patronactivitytype, 'Checked out item', 15, 'Seedbank', 'Lena Volkov', NULL, NULL, 8, NULL, NULL, '2026-04-14 09:30:00+00', '2026-04-14 09:30:00+00'),
( 9, 24, 8, 'checkout'::patronactivitytype, 'Checked out item', 17, 'Still Life with Bread Crumbs', 'Daniel Reeves', NULL, NULL, 9, NULL, NULL, '2026-04-14 14:00:00+00', '2026-04-14 14:00:00+00'),
(10, 25, 3, 'checkout'::patronactivitytype, 'Checked out item', 19, 'The Glass Hours', 'Martin Keller', NULL, NULL, 10, NULL, NULL, '2026-04-15 10:15:00+00', '2026-04-15 10:15:00+00'),

-- Checkout activities (for overdue checkouts 21-25)
(11, 36, 7, 'checkout'::patronactivitytype, 'Checked out item', 2, 'Murder at the Maple Festival', 'Dennis Kurtz', NULL, NULL, 21, NULL, NULL, '2026-03-25 10:00:00+00', '2026-03-25 10:00:00+00'),
(12, 37, 8, 'checkout'::patronactivitytype, 'Checked out item', 4, 'Cold River Crossing', 'James Whitfield', NULL, NULL, 22, NULL, NULL, '2026-03-28 14:30:00+00', '2026-03-28 14:30:00+00'),
(13, 38, 3, 'checkout'::patronactivitytype, 'Checked out item', 6, 'Wildflower Season', 'Allison Hart', NULL, NULL, 23, NULL, NULL, '2026-03-30 09:15:00+00', '2026-03-30 09:15:00+00'),
(14, 39, 7, 'checkout'::patronactivitytype, 'Checked out item', 8, 'The Bakery on Vine', 'Rosa Delgado', NULL, NULL, 24, NULL, NULL, '2026-04-01 11:45:00+00', '2026-04-01 11:45:00+00'),
(15, 40, 8, 'checkout'::patronactivitytype, 'Checked out item', 10, 'Harbor Lights', 'Nadia Okonkwo', NULL, NULL, 25, NULL, NULL, '2026-04-02 15:00:00+00', '2026-04-02 15:00:00+00'),

-- Return activities (for returned checkouts 26-35)
(16, 41, 3, 'return'::patronactivitytype, 'Returned item', 12, 'Rust and Ruin', 'Tanya Morrison', NULL, NULL, 26, NULL, NULL, '2026-04-02 14:30:00+00', '2026-04-02 14:30:00+00'),
(17, 42, 7, 'return'::patronactivitytype, 'Returned item', 14, 'Orbital Decay', 'Priya Sharma', NULL, NULL, 27, NULL, NULL, '2026-04-04 09:45:00+00', '2026-04-04 09:45:00+00'),
(18, 43, 8, 'return'::patronactivitytype, 'Returned item', 16, 'The Weight of Ordinary Things', 'Helen Marsh', NULL, NULL, 28, NULL, NULL, '2026-04-07 16:00:00+00', '2026-04-07 16:00:00+00'),
(19, 44, 3, 'return'::patronactivitytype, 'Returned item', 18, 'Borderlands of Belonging', 'Amara Osei', NULL, NULL, 29, NULL, NULL, '2026-04-05 10:15:00+00', '2026-04-05 10:15:00+00'),
(20, 45, 7, 'return'::patronactivitytype, 'Returned item', 20, 'What the River Carries', 'June Hargrove', NULL, NULL, 30, NULL, NULL, '2026-04-08 13:00:00+00', '2026-04-08 13:00:00+00'),
(21, 46, 8, 'return'::patronactivitytype, 'Returned item', 22, 'No Safe Distance', 'Rachel Nguyen', NULL, NULL, 31, NULL, NULL, '2026-04-09 11:30:00+00', '2026-04-09 11:30:00+00'),
(22, 47, 3, 'return'::patronactivitytype, 'Returned item', 24, 'The Fourth Witness', 'Angela Morris', NULL, NULL, 32, NULL, NULL, '2026-04-10 15:45:00+00', '2026-04-10 15:45:00+00'),
(23, 48, 7, 'return'::patronactivitytype, 'Returned item', 26, 'Iron and Fire: The Rise of Ohio Industry', 'Robert Garrison', NULL, NULL, 33, NULL, NULL, '2026-04-11 09:00:00+00', '2026-04-11 09:00:00+00'),
(24, 49, 8, 'return'::patronactivitytype, 'Returned item', 28, 'Crossroads of Empire', 'Thomas Halverson', NULL, NULL, 34, NULL, NULL, '2026-04-12 14:30:00+00', '2026-04-12 14:30:00+00'),
(25, 50, 3, 'return'::patronactivitytype, 'Returned item', 30, 'The Flood That Changed Everything', 'Paul Steinberg', NULL, NULL, 35, NULL, NULL, '2026-04-13 10:00:00+00', '2026-04-13 10:00:00+00'),

-- Late return activities (checkouts 46-50)
(26, 56, 7, 'return'::patronactivitytype, 'Returned item (late)', 2, 'Murder at the Maple Festival', 'Dennis Kurtz', NULL, NULL, 46, NULL, NULL, '2026-04-05 10:00:00+00', '2026-04-05 10:00:00+00'),
(27, 57, 8, 'return'::patronactivitytype, 'Returned item (late)', 4, 'Cold River Crossing', 'James Whitfield', NULL, NULL, 47, NULL, NULL, '2026-04-08 13:30:00+00', '2026-04-08 13:30:00+00'),
(28, 58, 3, 'return'::patronactivitytype, 'Returned item (late)', 6, 'Wildflower Season', 'Allison Hart', NULL, NULL, 48, NULL, NULL, '2026-04-06 11:00:00+00', '2026-04-06 11:00:00+00'),
(29, 59, 7, 'return'::patronactivitytype, 'Returned item (late)', 8, 'The Bakery on Vine', 'Rosa Delgado', NULL, NULL, 49, NULL, NULL, '2026-04-10 09:45:00+00', '2026-04-10 09:45:00+00'),
(30, 60, 8, 'return'::patronactivitytype, 'Returned item (late)', 10, 'Harbor Lights', 'Nadia Okonkwo', NULL, NULL, 50, NULL, NULL, '2026-04-03 14:00:00+00', '2026-04-03 14:00:00+00'),

-- Fine created activities
(31, 36, NULL, 'fine_created'::patronactivitytype, 'Overdue fine assessed - 8 days', 2, 'Murder at the Maple Festival', 'Dennis Kurtz', 1, '$2.00', 21, NULL, NULL, '2026-04-16 00:00:00+00', '2026-04-16 00:00:00+00'),
(32, 37, NULL, 'fine_created'::patronactivitytype, 'Overdue fine assessed - 5 days', 4, 'Cold River Crossing', 'James Whitfield', 2, '$1.25', 22, NULL, NULL, '2026-04-19 00:00:00+00', '2026-04-19 00:00:00+00'),
(33, 38, NULL, 'fine_created'::patronactivitytype, 'Overdue fine assessed - 3 days', 6, 'Wildflower Season', 'Allison Hart', 3, '$0.75', 23, NULL, NULL, '2026-04-21 00:00:00+00', '2026-04-21 00:00:00+00'),
(34, 39, NULL, 'fine_created'::patronactivitytype, 'Overdue fine assessed - 1 day', 8, 'The Bakery on Vine', 'Rosa Delgado', 4, '$0.25', 24, NULL, NULL, '2026-04-23 00:00:00+00', '2026-04-23 00:00:00+00'),
(35, 56, NULL, 'fine_created'::patronactivitytype, 'Overdue fine assessed - 5 days', 2, 'Murder at the Maple Festival', 'Dennis Kurtz', 6, '$1.25', 46, NULL, NULL, '2026-04-05 10:00:00+00', '2026-04-05 10:00:00+00'),
(36, 57, NULL, 'fine_created'::patronactivitytype, 'Overdue fine assessed - 6 days', 4, 'Cold River Crossing', 'James Whitfield', 7, '$1.50', 47, NULL, NULL, '2026-04-08 13:30:00+00', '2026-04-08 13:30:00+00'),
(37, 58, NULL, 'fine_created'::patronactivitytype, 'Overdue fine assessed - 2 days', 6, 'Wildflower Season', 'Allison Hart', 9, '$0.50', 48, NULL, NULL, '2026-04-06 11:00:00+00', '2026-04-06 11:00:00+00'),
(38, 59, NULL, 'fine_created'::patronactivitytype, 'Overdue fine assessed - 12 days', 8, 'The Bakery on Vine', 'Rosa Delgado', 8, '$3.00', 49, NULL, NULL, '2026-04-10 09:45:00+00', '2026-04-10 09:45:00+00'),
(39, 43, NULL, 'fine_created'::patronactivitytype, 'Lost item replacement fine', 41, 'Against the Current: A Life of Harriet Tubman', 'Dr. Monica Jefferson', 10, '$25.00', 51, NULL, NULL, '2026-04-01 10:00:00+00', '2026-04-01 10:00:00+00'),
(40, 44, NULL, 'fine_created'::patronactivitytype, 'Lost item replacement fine', 43, 'Chasing the Light', 'Yuki Tanaka', 11, '$18.50', 52, NULL, NULL, '2026-04-05 10:00:00+00', '2026-04-05 10:00:00+00'),

-- Fine paid activities
(41, 56, 3, 'fine_paid'::patronactivitytype, 'Fine paid - $1.25', 2, 'Murder at the Maple Festival', 'Dennis Kurtz', 6, '$1.25', 46, NULL, NULL, '2026-04-05 10:15:00+00', '2026-04-05 10:15:00+00'),
(42, 57, 7, 'fine_paid'::patronactivitytype, 'Fine paid - $1.50', 4, 'Cold River Crossing', 'James Whitfield', 7, '$1.50', 47, NULL, NULL, '2026-04-08 13:45:00+00', '2026-04-08 13:45:00+00'),
(43, 59, 8, 'fine_paid'::patronactivitytype, 'Fine paid - $3.00', 8, 'The Bakery on Vine', 'Rosa Delgado', 8, '$3.00', 49, NULL, NULL, '2026-04-10 10:00:00+00', '2026-04-10 10:00:00+00'),

-- Fine waived activities
(44, 58, 3, 'fine_waived'::patronactivitytype, 'Fine waived - first-time patron courtesy', 6, 'Wildflower Season', 'Allison Hart', 9, '$0.50', 48, NULL, NULL, '2026-04-06 11:15:00+00', '2026-04-06 11:15:00+00'),
(45, 43, 7, 'fine_waived'::patronactivitytype, 'Fine waived - item found and returned', 41, 'Against the Current: A Life of Harriet Tubman', 'Dr. Monica Jefferson', 10, '$25.00', 51, NULL, NULL, '2026-04-15 14:00:00+00', '2026-04-15 14:00:00+00'),

-- Hold placed activities
(46, 36, NULL, 'hold_placed'::patronactivitytype, 'Hold placed', 1, 'The Last Lantern on Birch Street', 'Margaret Holloway', NULL, NULL, NULL, 1, NULL, '2026-04-20 10:00:00+00', '2026-04-20 10:00:00+00'),
(47, 37, NULL, 'hold_placed'::patronactivitytype, 'Hold placed', 3, 'A Thief Among the Stacks', 'Patricia Yuen', NULL, NULL, NULL, 2, NULL, '2026-04-20 14:30:00+00', '2026-04-20 14:30:00+00'),
(48, 38, NULL, 'hold_placed'::patronactivitytype, 'Hold placed', 5, 'The Quiet Neighbor', 'Sandra Blake', NULL, NULL, NULL, 3, NULL, '2026-04-21 09:15:00+00', '2026-04-21 09:15:00+00'),
(49, 39, NULL, 'hold_placed'::patronactivitytype, 'Hold placed', 7, 'Second Chance at Starlight', 'Kim Trevino', NULL, NULL, NULL, 4, NULL, '2026-04-21 11:00:00+00', '2026-04-21 11:00:00+00'),
(50, 44, NULL, 'hold_placed'::patronactivitytype, 'Hold placed', 32, 'Stargazing for Beginners', 'Carlos Mendez', NULL, NULL, NULL, 9, NULL, '2026-04-18 09:30:00+00', '2026-04-18 09:30:00+00'),
(51, 45, NULL, 'hold_placed'::patronactivitytype, 'Hold placed', 34, 'Backyard Birds of Ohio', 'Janet Kowalski', NULL, NULL, NULL, 10, NULL, '2026-04-19 14:00:00+00', '2026-04-19 14:00:00+00'),
(52, 46, NULL, 'hold_placed'::patronactivitytype, 'Hold placed', 36, 'The Midwestern Table', 'Sarah Lindstrom', NULL, NULL, NULL, 11, NULL, '2026-04-20 11:15:00+00', '2026-04-20 11:15:00+00'),

-- Hold fulfilled activities
(53, 47, 3, 'hold_fulfilled'::patronactivitytype, 'Hold fulfilled - item picked up', 24, 'The Fourth Witness', 'Angela Morris', NULL, NULL, NULL, 12, NULL, '2026-04-12 11:00:00+00', '2026-04-12 11:00:00+00'),
(54, 48, 7, 'hold_fulfilled'::patronactivitytype, 'Hold fulfilled - item picked up', 26, 'Iron and Fire: The Rise of Ohio Industry', 'Robert Garrison', NULL, NULL, NULL, 13, NULL, '2026-04-13 10:15:00+00', '2026-04-13 10:15:00+00'),
(55, 49, 8, 'hold_fulfilled'::patronactivitytype, 'Hold fulfilled - item picked up', 28, 'Crossroads of Empire', 'Thomas Halverson', NULL, NULL, NULL, 14, NULL, '2026-04-14 09:30:00+00', '2026-04-14 09:30:00+00'),
(56, 50, 3, 'hold_fulfilled'::patronactivitytype, 'Hold fulfilled - item picked up', 30, 'The Flood That Changed Everything', 'Paul Steinberg', NULL, NULL, NULL, 15, NULL, '2026-04-15 11:45:00+00', '2026-04-15 11:45:00+00'),
(57, 51, 7, 'hold_fulfilled'::patronactivitytype, 'Hold fulfilled - item picked up', 42, 'The Librarian of Congress', 'Peter Blackmore', NULL, NULL, NULL, 16, NULL, '2026-04-16 10:00:00+00', '2026-04-16 10:00:00+00'),

-- Hold cancelled activities
(58, 52, NULL, 'hold_cancelled'::patronactivitytype, 'Hold cancelled by patron', 44, 'The Quiet Radical', 'Joanne Fitzgerald', NULL, NULL, NULL, 17, NULL, '2026-04-18 16:00:00+00', '2026-04-18 16:00:00+00'),
(59, 53, NULL, 'hold_cancelled'::patronactivitytype, 'Hold cancelled by patron', 46, 'The Art of Slowing Down', 'Dr. Karen Mitchell', NULL, NULL, NULL, 18, NULL, '2026-04-19 11:00:00+00', '2026-04-19 11:00:00+00'),

-- Hold expired activities
(60, 54, NULL, 'hold_expired'::patronactivitytype, 'Hold expired - not picked up', 48, 'Financial Literacy for the Rest of Us', 'Greg Kowalski', NULL, NULL, NULL, 19, NULL, '2026-04-16 00:00:00+00', '2026-04-16 00:00:00+00'),
(61, 55, NULL, 'hold_expired'::patronactivitytype, 'Hold expired - not picked up', 50, 'The Neurodivergent Edge', 'Chris Lawson', NULL, NULL, NULL, 20, NULL, '2026-04-17 00:00:00+00', '2026-04-17 00:00:00+00'),

-- Renewal activity
(62, 19, 3, 'renewal'::patronactivitytype, 'Item renewed (1 of 3)', 7, 'Second Chance at Starlight', 'Kim Trevino', NULL, NULL, 4, NULL, NULL, '2026-04-18 10:00:00+00', '2026-04-18 10:00:00+00'),
(63, 38, 7, 'renewal'::patronactivitytype, 'Item renewed (1 of 3)', 6, 'Wildflower Season', 'Allison Hart', NULL, NULL, 23, NULL, NULL, '2026-04-13 14:00:00+00', '2026-04-13 14:00:00+00'),

-- Additional checkout activities (remaining active checkouts 11-20)
(64, 26, 7, 'checkout'::patronactivitytype, 'Checked out item', 21, 'Dead Drop', 'Connor Hayes', NULL, NULL, 11, NULL, NULL, '2026-04-15 11:30:00+00', '2026-04-15 11:30:00+00'),
(65, 27, 8, 'checkout'::patronactivitytype, 'Checked out item', 23, 'Blackout Protocol', 'Marcus Webb', NULL, NULL, 12, NULL, NULL, '2026-04-16 09:00:00+00', '2026-04-16 09:00:00+00');

SELECT setval('patron_activities_id_seq', 65);

COMMIT;
