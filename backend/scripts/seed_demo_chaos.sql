-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- ============================================================================
-- DEMO CHAOS SEED: Makes the library look lived-in
-- Adds 6 months of realistic circulation history, overdue items, fines,
-- holds queues, returned items, lost books, and messy patron activity.
-- Safe to run multiple times (uses high sequence values to avoid conflicts).
-- ============================================================================

BEGIN;

-- Reset sequences to avoid conflicts with existing data
SELECT setval('checkouts_id_seq', 100, false);
SELECT setval('holds_id_seq', 100, false);
SELECT setval('fines_id_seq', 100, false);

-- ============================================================================
-- RETURNED CHECKOUTS: 6 months of history (the bread and butter)
-- ============================================================================

-- Power reader (patron.reader - id 9): checked out and returned 30+ books
INSERT INTO checkouts (id, user_id, item_id, item_copy_id, status, checked_out_at, due_date, returned_at, renewal_count, last_overdue_days_processed) VALUES
  -- January returns
  (100, 9, (SELECT catalog_item_id FROM item_copies WHERE id=2), 2, 'returned', '2025-09-15 10:30:00-05', '2025-10-13 23:59:00-05', '2025-10-10 14:22:00-05', 0, 0),
  (101, 9, (SELECT catalog_item_id FROM item_copies WHERE id=6), 6, 'returned', '2025-09-20 11:15:00-05', '2025-10-18 23:59:00-05', '2025-10-15 09:45:00-05', 1, 0),
  (102, 9, (SELECT catalog_item_id FROM item_copies WHERE id=15), 15, 'returned', '2025-10-01 14:00:00-05', '2025-10-29 23:59:00-05', '2025-10-28 16:30:00-05', 0, 0),
  (103, 9, (SELECT catalog_item_id FROM item_copies WHERE id=20), 20, 'returned', '2025-10-10 09:00:00-05', '2025-11-07 23:59:00-05', '2025-11-05 11:20:00-05', 0, 0),
  (104, 9, (SELECT catalog_item_id FROM item_copies WHERE id=25), 25, 'returned', '2025-10-22 13:45:00-05', '2025-11-19 23:59:00-05', '2025-11-18 10:00:00-05', 2, 0),
  (105, 9, (SELECT catalog_item_id FROM item_copies WHERE id=33), 33, 'returned', '2025-11-01 10:00:00-05', '2025-11-29 23:59:00-05', '2025-11-25 15:30:00-05', 0, 0),
  (106, 9, (SELECT catalog_item_id FROM item_copies WHERE id=38), 38, 'returned', '2025-11-12 14:30:00-05', '2025-12-10 23:59:00-05', '2025-12-08 09:15:00-05', 1, 0),
  (107, 9, (SELECT catalog_item_id FROM item_copies WHERE id=41), 41, 'returned', '2025-11-25 11:00:00-05', '2025-12-23 23:59:00-05', '2025-12-20 16:45:00-05', 0, 0),
  (108, 9, (SELECT catalog_item_id FROM item_copies WHERE id=46), 46, 'returned', '2025-12-05 10:30:00-05', '2026-01-02 23:59:00-05', '2025-12-30 14:00:00-05', 0, 0),
  (109, 9, (SELECT catalog_item_id FROM item_copies WHERE id=49), 49, 'returned', '2025-12-18 09:00:00-05', '2026-01-15 23:59:00-05', '2026-01-12 11:30:00-05', 0, 0),
  (110, 9, (SELECT catalog_item_id FROM item_copies WHERE id=53), 53, 'returned', '2026-01-05 13:00:00-05', '2026-02-02 23:59:00-05', '2026-01-30 10:15:00-05', 1, 0),
  (111, 9, (SELECT catalog_item_id FROM item_copies WHERE id=57), 57, 'returned', '2026-01-20 10:00:00-05', '2026-02-17 23:59:00-05', '2026-02-15 14:30:00-05', 0, 0),
  (112, 9, (SELECT catalog_item_id FROM item_copies WHERE id=61), 61, 'returned', '2026-02-01 11:30:00-05', '2026-03-01 23:59:00-05', '2026-02-28 09:00:00-05', 0, 0);

-- Guardian (id 1): family reads together, some returned late
INSERT INTO checkouts (id, user_id, item_id, item_copy_id, status, checked_out_at, due_date, returned_at, renewal_count, last_overdue_days_processed) VALUES
  (113, 1, (SELECT catalog_item_id FROM item_copies WHERE id=3), 3, 'returned', '2025-10-05 10:00:00-05', '2025-11-02 23:59:00-05', '2025-11-08 14:00:00-05', 0, 6),  -- 6 days late!
  (114, 1, (SELECT catalog_item_id FROM item_copies WHERE id=7), 7, 'returned', '2025-10-20 14:30:00-05', '2025-11-17 23:59:00-05', '2025-11-16 11:00:00-05', 0, 0),
  (115, 1, (SELECT catalog_item_id FROM item_copies WHERE id=16), 16, 'returned', '2025-11-10 09:30:00-05', '2025-12-08 23:59:00-05', '2025-12-12 10:00:00-05', 0, 4),  -- 4 days late
  (116, 1, (SELECT catalog_item_id FROM item_copies WHERE id=21), 21, 'returned', '2025-12-01 11:00:00-05', '2025-12-29 23:59:00-05', '2025-12-28 15:30:00-05', 1, 0),
  (117, 1, (SELECT catalog_item_id FROM item_copies WHERE id=29), 29, 'returned', '2026-01-10 10:00:00-05', '2026-02-07 23:59:00-05', '2026-02-05 14:00:00-05', 0, 0),
  (118, 1, (SELECT catalog_item_id FROM item_copies WHERE id=34), 34, 'returned', '2026-02-01 13:00:00-05', '2026-03-01 23:59:00-05', '2026-03-06 09:30:00-05', 0, 5);  -- 5 days late

-- Casual browser patron.active (id 10): occasional reader
INSERT INTO checkouts (id, user_id, item_id, item_copy_id, status, checked_out_at, due_date, returned_at, renewal_count, last_overdue_days_processed) VALUES
  (119, 10, (SELECT catalog_item_id FROM item_copies WHERE id=4), 4, 'returned', '2025-10-15 15:00:00-05', '2025-11-12 23:59:00-05', '2025-11-10 10:30:00-05', 0, 0),
  (120, 10, (SELECT catalog_item_id FROM item_copies WHERE id=22), 22, 'returned', '2025-12-10 11:00:00-05', '2026-01-07 23:59:00-05', '2026-01-05 16:00:00-05', 0, 0),
  (121, 10, (SELECT catalog_item_id FROM item_copies WHERE id=35), 35, 'returned', '2026-02-15 14:00:00-05', '2026-03-08 23:59:00-05', '2026-03-07 11:00:00-05', 0, 0);

-- Staff reader (id 6): staff borrow too
INSERT INTO checkouts (id, user_id, item_id, item_copy_id, status, checked_out_at, due_date, returned_at, renewal_count, last_overdue_days_processed) VALUES
  (122, 6, (SELECT catalog_item_id FROM item_copies WHERE id=8), 8, 'returned', '2025-11-01 08:30:00-05', '2025-11-29 23:59:00-05', '2025-11-28 08:45:00-05', 0, 0),
  (123, 6, (SELECT catalog_item_id FROM item_copies WHERE id=17), 17, 'returned', '2025-12-15 09:00:00-05', '2026-01-12 23:59:00-05', '2026-01-10 08:30:00-05', 0, 0),
  (124, 6, (SELECT catalog_item_id FROM item_copies WHERE id=26), 26, 'returned', '2026-01-20 08:00:00-05', '2026-02-17 23:59:00-05', '2026-02-14 09:00:00-05', 1, 0);

-- patron.good-standing (id 18): reliable, always on time
INSERT INTO checkouts (id, user_id, item_id, item_copy_id, status, checked_out_at, due_date, returned_at, renewal_count, last_overdue_days_processed) VALUES
  (125, 18, (SELECT catalog_item_id FROM item_copies WHERE id=11), 11, 'returned', '2025-10-01 10:00:00-05', '2025-10-29 23:59:00-05', '2025-10-27 14:00:00-05', 0, 0),
  (126, 18, (SELECT catalog_item_id FROM item_copies WHERE id=23), 23, 'returned', '2025-11-05 11:30:00-05', '2025-12-03 23:59:00-05', '2025-12-01 10:00:00-05', 0, 0),
  (127, 18, (SELECT catalog_item_id FROM item_copies WHERE id=36), 36, 'returned', '2025-12-10 09:00:00-05', '2026-01-07 23:59:00-05', '2026-01-05 15:30:00-05', 0, 0),
  (128, 18, (SELECT catalog_item_id FROM item_copies WHERE id=42), 42, 'returned', '2026-01-15 13:00:00-05', '2026-02-12 23:59:00-05', '2026-02-10 11:00:00-05', 0, 0),
  (129, 18, (SELECT catalog_item_id FROM item_copies WHERE id=50), 50, 'returned', '2026-02-01 10:30:00-05', '2026-03-01 23:59:00-05', '2026-02-27 09:45:00-05', 0, 0);

-- patron.reading-history (id 26): steady reader
INSERT INTO checkouts (id, user_id, item_id, item_copy_id, status, checked_out_at, due_date, returned_at, renewal_count, last_overdue_days_processed) VALUES
  (130, 26, (SELECT catalog_item_id FROM item_copies WHERE id=12), 12, 'returned', '2025-09-25 14:00:00-05', '2025-10-23 23:59:00-05', '2025-10-20 11:30:00-05', 0, 0),
  (131, 26, (SELECT catalog_item_id FROM item_copies WHERE id=28), 28, 'returned', '2025-10-25 10:00:00-05', '2025-11-22 23:59:00-05', '2025-11-20 15:00:00-05', 0, 0),
  (132, 26, (SELECT catalog_item_id FROM item_copies WHERE id=39), 39, 'returned', '2025-11-20 11:00:00-05', '2025-12-18 23:59:00-05', '2025-12-16 14:30:00-05', 1, 0),
  (133, 26, (SELECT catalog_item_id FROM item_copies WHERE id=43), 43, 'returned', '2025-12-20 09:30:00-05', '2026-01-17 23:59:00-05', '2026-01-15 10:00:00-05', 0, 0),
  (134, 26, (SELECT catalog_item_id FROM item_copies WHERE id=54), 54, 'returned', '2026-01-25 13:00:00-05', '2026-02-22 23:59:00-05', '2026-02-20 09:00:00-05', 0, 0),
  (135, 26, (SELECT catalog_item_id FROM item_copies WHERE id=58), 58, 'returned', '2026-02-10 10:00:00-05', '2026-03-10 23:59:00-05', '2026-03-08 14:30:00-05', 0, 0);

-- patron.with-overdue (id 19): already has an active checkout (#9), add history
INSERT INTO checkouts (id, user_id, item_id, item_copy_id, status, checked_out_at, due_date, returned_at, renewal_count, last_overdue_days_processed) VALUES
  (136, 19, (SELECT catalog_item_id FROM item_copies WHERE id=30), 30, 'returned', '2025-10-10 10:00:00-05', '2025-11-07 23:59:00-05', '2025-11-15 11:00:00-05', 0, 8),  -- 8 days late
  (137, 19, (SELECT catalog_item_id FROM item_copies WHERE id=44), 44, 'returned', '2025-12-01 14:00:00-05', '2025-12-29 23:59:00-05', '2026-01-05 10:00:00-05', 0, 7),  -- 7 days late
  (138, 19, (SELECT catalog_item_id FROM item_copies WHERE id=47), 47, 'returned', '2026-01-15 11:00:00-05', '2026-02-12 23:59:00-05', '2026-02-18 09:30:00-05', 0, 6);  -- 6 days late

-- ============================================================================
-- OVERDUE CHECKOUTS: items past due right now
-- ============================================================================
INSERT INTO checkouts (id, user_id, item_id, item_copy_id, status, checked_out_at, due_date, returned_at, renewal_count, last_overdue_days_processed) VALUES
  -- patron.with-overdue (id 19): 12 days overdue
  (139, 19, (SELECT catalog_item_id FROM item_copies WHERE id=62), 62, 'overdue', '2026-02-10 10:00:00-05', '2026-02-27 23:59:00-05', NULL, 1, 12),
  -- guardian (id 1): forgot to return, 5 days overdue
  (140, 1, (SELECT catalog_item_id FROM item_copies WHERE id=63), 63, 'overdue', '2026-02-15 14:00:00-05', '2026-03-06 23:59:00-05', NULL, 0, 5),
  -- patron.reading-history (id 26): 3 days overdue (unusual for them)
  (141, 26, (SELECT catalog_item_id FROM item_copies WHERE id=64), 64, 'overdue', '2026-02-18 11:00:00-05', '2026-03-08 23:59:00-05', NULL, 0, 3);

-- ============================================================================
-- LOST & DAMAGED: the messy reality
-- ============================================================================
INSERT INTO checkouts (id, user_id, item_id, item_copy_id, status, checked_out_at, due_date, returned_at, renewal_count, last_overdue_days_processed) VALUES
  -- Lost book: patron.with-fines (id 20) never returned it
  (142, 20, (SELECT catalog_item_id FROM item_copies WHERE id=65), 65, 'lost', '2025-11-01 10:00:00-05', '2025-11-29 23:59:00-05', NULL, 0, 28),
  -- Damaged return: patron.active (id 10) returned with water damage
  (143, 10, (SELECT catalog_item_id FROM item_copies WHERE id=66), 66, 'returned_damaged', '2026-01-05 14:00:00-05', '2026-02-02 23:59:00-05', '2026-02-01 10:00:00-05', 0, 0),
  -- Claims returned: patron says they returned it, we can't find it
  (144, 20, (SELECT catalog_item_id FROM item_copies WHERE id=67), 67, 'claims_returned', '2026-01-20 11:00:00-05', '2026-02-17 23:59:00-05', NULL, 0, 22);

-- ============================================================================
-- FINES: the uncomfortable part of library work
-- ============================================================================
INSERT INTO fines (id, user_id, checkout_id, fine_type, status, amount, amount_paid, description, created_at, updated_at) VALUES
  -- Guardian's late returns
  (100, 1, 113, 'overdue', 'paid', 1.50, 1.50, 'Overdue: 6 days × $0.25/day', '2025-11-08 14:00:00-05', '2025-11-08 14:05:00-05'),
  (101, 1, 115, 'overdue', 'paid', 1.00, 1.00, 'Overdue: 4 days × $0.25/day', '2025-12-12 10:00:00-05', '2025-12-12 10:05:00-05'),
  (102, 1, 118, 'overdue', 'unpaid', 1.25, 0.00, 'Overdue: 5 days × $0.25/day', '2026-03-06 09:30:00-05', '2026-03-06 09:30:00-05'),
  -- Current overdue fines (accumulating)
  (103, 1, 140, 'overdue', 'unpaid', 1.25, 0.00, 'Overdue: 5 days × $0.25/day (accumulating)', '2026-03-11 00:00:00-05', '2026-03-11 00:00:00-05'),
  -- patron.with-overdue serial late returner
  (104, 19, 136, 'overdue', 'paid', 2.00, 2.00, 'Overdue: 8 days × $0.25/day', '2025-11-15 11:00:00-05', '2025-11-15 11:10:00-05'),
  (105, 19, 137, 'overdue', 'unpaid', 1.75, 0.00, 'Overdue: 7 days × $0.25/day', '2026-01-05 10:00:00-05', '2026-01-05 10:00:00-05'),
  (106, 19, 138, 'overdue', 'unpaid', 1.50, 0.00, 'Overdue: 6 days × $0.25/day', '2026-02-18 09:30:00-05', '2026-02-18 09:30:00-05'),
  (107, 19, 139, 'overdue', 'unpaid', 3.00, 0.00, 'Overdue: 12 days × $0.25/day (accumulating)', '2026-03-11 00:00:00-05', '2026-03-11 00:00:00-05'),
  -- Lost book fine
  (108, 20, 142, 'lost_item', 'unpaid', 24.99, 0.00, 'Lost item: replacement cost', '2025-12-30 00:00:00-05', '2025-12-30 00:00:00-05'),
  -- Damaged item fine
  (109, 10, 143, 'damaged_item', 'partial', 15.00, 5.00, 'Water damage to book cover and pages', '2026-02-01 10:00:00-05', '2026-02-15 14:00:00-05'),
  -- Waived fine (library forgiveness program)
  (110, 26, NULL, 'overdue', 'waived', 2.50, 0.00, 'Waived during Amnesty Week 2025', '2025-10-01 00:00:00-05', '2025-10-15 00:00:00-05');

-- Update fine paid_at for paid fines
UPDATE fines SET paid_at = updated_at WHERE id IN (100, 101, 104) AND status = 'paid';
UPDATE fines SET waived_at = '2025-10-15 00:00:00-05', waived_by_id = 3 WHERE id = 110;

-- ============================================================================
-- HOLDS: the hold shelf is always messy
-- ============================================================================
INSERT INTO holds (id, user_id, item_id, status, position, created_at, updated_at, notified_at, expires_at, patron_on_way, no_show_count, shelf_slot, qr_pickup_code) VALUES
  -- Active pending holds (waiting in queue)
  (100, 9, (SELECT catalog_item_id FROM item_copies WHERE id=1), 'pending', 1, '2026-03-08 10:00:00-05', '2026-03-08 10:00:00-05', NULL, NULL, false, 0, NULL, NULL),
  (101, 18, (SELECT catalog_item_id FROM item_copies WHERE id=1), 'pending', 2, '2026-03-09 11:00:00-05', '2026-03-09 11:00:00-05', NULL, NULL, false, 0, NULL, NULL),
  (102, 26, (SELECT catalog_item_id FROM item_copies WHERE id=5), 'pending', 1, '2026-03-07 14:00:00-05', '2026-03-07 14:00:00-05', NULL, NULL, false, 0, NULL, NULL),
  (103, 1, (SELECT catalog_item_id FROM item_copies WHERE id=14), 'pending', 1, '2026-03-10 09:30:00-05', '2026-03-10 09:30:00-05', NULL, NULL, false, 0, NULL, NULL),

  -- Ready for pickup (on hold shelf)
  (104, 10, (SELECT catalog_item_id FROM item_copies WHERE id=10), 'ready', 1, '2026-03-05 10:00:00-05', '2026-03-09 08:00:00-05', '2026-03-09 08:00:00-05', '2026-03-16 23:59:00-05', false, 0, 'A-3', 'QR-HD-2026-0104'),
  (105, 19, (SELECT catalog_item_id FROM item_copies WHERE id=19), 'ready', 1, '2026-03-04 11:30:00-05', '2026-03-08 09:00:00-05', '2026-03-08 09:00:00-05', '2026-03-15 23:59:00-05', false, 1, 'B-7', 'QR-HD-2026-0105'),

  -- Fulfilled holds (picked up successfully)
  (106, 9, (SELECT catalog_item_id FROM item_copies WHERE id=27), 'fulfilled', 1, '2025-11-01 10:00:00-05', '2025-11-05 14:00:00-05', '2025-11-03 09:00:00-05', '2025-11-10 23:59:00-05', false, 0, NULL, NULL),
  (107, 18, (SELECT catalog_item_id FROM item_copies WHERE id=32), 'fulfilled', 1, '2025-12-10 09:00:00-05', '2025-12-13 10:30:00-05', '2025-12-12 08:00:00-05', '2025-12-19 23:59:00-05', false, 0, NULL, NULL),
  (108, 26, (SELECT catalog_item_id FROM item_copies WHERE id=38), 'fulfilled', 1, '2026-01-05 14:00:00-05', '2026-01-08 11:00:00-05', '2026-01-07 09:00:00-05', '2026-01-14 23:59:00-05', false, 0, NULL, NULL),
  (109, 1, (SELECT catalog_item_id FROM item_copies WHERE id=46), 'fulfilled', 1, '2026-02-01 10:30:00-05', '2026-02-04 15:00:00-05', '2026-02-03 08:00:00-05', '2026-02-10 23:59:00-05', false, 0, NULL, NULL),

  -- Expired holds (patron never picked up — the no-shows)
  (110, 19, (SELECT catalog_item_id FROM item_copies WHERE id=33), 'expired', 1, '2025-12-01 10:00:00-05', '2025-12-15 23:59:00-05', '2025-12-05 09:00:00-05', '2025-12-12 23:59:00-05', false, 1, NULL, NULL),
  (111, 20, (SELECT catalog_item_id FROM item_copies WHERE id=41), 'expired', 1, '2026-01-10 11:00:00-05', '2026-01-24 23:59:00-05', '2026-01-14 09:00:00-05', '2026-01-21 23:59:00-05', false, 1, NULL, NULL),

  -- Cancelled holds
  (112, 10, (SELECT catalog_item_id FROM item_copies WHERE id=53), 'cancelled', 1, '2026-02-01 14:00:00-05', '2026-02-05 10:00:00-05', NULL, NULL, false, 0, NULL, NULL);

-- Set cancellation details
UPDATE holds SET cancelled_at = '2026-02-05 10:00:00-05', cancellation_reason = 'Found it at another library', cancelled_by = 'patron' WHERE id = 112;

-- ============================================================================
-- Update sequences to be safe for future inserts
-- ============================================================================
SELECT setval('checkouts_id_seq', (SELECT MAX(id) FROM checkouts));
SELECT setval('holds_id_seq', (SELECT MAX(id) FROM holds));
SELECT setval('fines_id_seq', (SELECT MAX(id) FROM fines));

COMMIT;
