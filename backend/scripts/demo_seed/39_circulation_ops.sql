-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- =============================================================================
-- 39_circulation_ops.sql - Circulation Operations: Payments, Check-ins, Transit,
--   Condition Tracking, Lifecycle Events, Lost/Claims, Branch Stats, Bulk Checkouts
-- =============================================================================
-- Depends on: 01_foundation (branches: 1=Main, 2=Bookmobile)
-- Depends on: 02_users (staff 1-15, patrons 16-210)
-- Depends on: 03_catalog (catalog_items 1-115, item_copies 1-150)
-- Depends on: 04_circulation (checkouts 1-52, holds 1-20, fines 1-12)
-- Depends on: 09_outreach (outreach_partners)
-- =============================================================================

BEGIN;

-- =============================================================================
-- FINE PAYMENT HISTORY (10 rows)
-- =============================================================================
-- Payments on existing fines. Fines 6,7,8 are paid; 9,10 waived; 12 partial.

DELETE FROM fine_payment_history WHERE id BETWEEN 1 AND 10;

INSERT INTO fine_payment_history (id, fine_id, user_id, amount, payment_method, notes, receipt_number, processed_by_id, created_at, updated_at) VALUES
-- Fine 6 (patron 56, $1.25 overdue, paid) -- paid in full with card
( 1,  6, 56,  1.25, 'card'::paymentmethod,   'Paid at desk',                    'RCP-2026-0401', 7, '2026-04-05 10:15:00+00', '2026-04-05 10:15:00+00'),
-- Fine 7 (patron 57, $1.50 overdue, paid) -- paid in full with cash
( 2,  7, 57,  1.50, 'cash'::paymentmethod,   'Cash payment, exact change',      'RCP-2026-0402', 8, '2026-04-08 13:45:00+00', '2026-04-08 13:45:00+00'),
-- Fine 8 (patron 59, $3.00 overdue, paid) -- paid in full with card
( 3,  8, 59,  3.00, 'card'::paymentmethod,   'Debit card payment',              'RCP-2026-0403', 7, '2026-04-10 10:00:00+00', '2026-04-10 10:00:00+00'),
-- Fine 9 (patron 58, $0.50 overdue, waived) -- first-time patron courtesy
( 4,  9, 58,  0.50, 'waiver'::paymentmethod, 'First-time patron courtesy waiver', NULL,          3, '2026-04-06 11:15:00+00', '2026-04-06 11:15:00+00'),
-- Fine 10 (patron 43, $25.00 lost_item, waived) -- item was found and returned
( 5, 10, 43, 25.00, 'waiver'::paymentmethod, 'Item found on shelf, fine reversed', NULL,         3, '2026-04-15 14:00:00+00', '2026-04-15 14:00:00+00'),
-- Fine 12 (patron 60, $0.75 overdue, partial) -- two partial payments
( 6, 12, 60,  0.25, 'cash'::paymentmethod,   'Partial payment 1 of 2',          'RCP-2026-0404', 8, '2026-04-05 14:30:00+00', '2026-04-05 14:30:00+00'),
( 7, 12, 60,  0.25, 'cash'::paymentmethod,   'Partial payment 2 of 2',          'RCP-2026-0405', 7, '2026-04-12 10:00:00+00', '2026-04-12 10:00:00+00'),
-- Fine 1 (patron 36, $2.00 overdue, unpaid) -- patron tried card, declined
( 8,  1, 36,  0.00, 'card'::paymentmethod,   'Card declined, patron to return', NULL,            7, '2026-04-18 10:30:00+00', '2026-04-18 10:30:00+00'),
-- Fine 5 (patron 40, $0.50 overdue, unpaid) -- online payment attempted
( 9,  5, 40,  0.00, 'online'::paymentmethod, 'Online payment failed, system error', NULL,        8, '2026-04-20 16:00:00+00', '2026-04-20 16:00:00+00'),
-- Fine 11 (patron 44, $18.50 lost_item, unpaid) -- patron notified
(10, 11, 44,  0.00, 'cash'::paymentmethod,   'Patron notified of replacement cost, will pay next visit', NULL, 3, '2026-04-10 09:00:00+00', '2026-04-10 09:00:00+00');

SELECT setval('fine_payment_history_id_seq', 10);

-- =============================================================================
-- CHECK-IN SESSIONS (6 rows)
-- =============================================================================
-- Staff check-in sessions at circulation desk, morning and afternoon shifts.

DELETE FROM check_in_sessions WHERE id BETWEEN 1 AND 6;

INSERT INTO check_in_sessions (id, session_code, branch_location, workstation_id, staff_id, status, started_at, ended_at, use_backdating, total_items, successful_checkins, holds_trapped, transits_created, exceptions_count) VALUES
-- Betty Wright, morning shift April 21
(1, 'CIS-20260421-AM-BW', 'Main Circulation Desk', 'CIRC-WS-01', 7, 'completed', '2026-04-21 09:00:00+00', '2026-04-21 12:00:00+00', false, 5, 4, 1, 0, 1),
-- Carlos Garcia, afternoon shift April 21
(2, 'CIS-20260421-PM-CG', 'Main Circulation Desk', 'CIRC-WS-02', 8, 'completed', '2026-04-21 13:00:00+00', '2026-04-21 17:00:00+00', false, 4, 4, 0, 1, 0),
-- Betty Wright, morning shift April 22
(3, 'CIS-20260422-AM-BW', 'Main Circulation Desk', 'CIRC-WS-01', 7, 'completed', '2026-04-22 09:00:00+00', '2026-04-22 12:00:00+00', false, 3, 3, 0, 0, 1),
-- Carlos Garcia, afternoon shift April 22
(4, 'CIS-20260422-PM-CG', 'Main Circulation Desk', 'CIRC-WS-02', 8, 'completed', '2026-04-22 13:00:00+00', '2026-04-22 17:00:00+00', false, 2, 2, 0, 0, 1),
-- Betty Wright, morning shift April 23
(5, 'CIS-20260423-AM-BW', 'Main Circulation Desk', 'CIRC-WS-01', 7, 'active',    '2026-04-23 09:00:00+00', NULL,                      false, 1, 1, 0, 0, 0),
-- Frank Kovacs, Bookmobile returns April 22
(6, 'CIS-20260422-BM-FK', 'Bookmobile',            'BM-WS-01',   14, 'completed', '2026-04-22 15:00:00+00', '2026-04-22 16:30:00+00', false, 2, 2, 0, 1, 1);

SELECT setval('check_in_sessions_id_seq', 6);

-- =============================================================================
-- CHECK-IN RESULTS (15 rows)
-- =============================================================================
-- Individual items processed during check-in sessions.
-- Using returned checkouts (26-50) and their item_copies.

DELETE FROM check_in_results WHERE id BETWEEN 1 AND 15;

INSERT INTO check_in_results (id, session_id, barcode, item_copy_id, checkout_id, status, sort_destination, checked_in_at, was_overdue, overdue_days, fine_amount, condition_checked, condition_status, condition_notes, exception_type, exception_message) VALUES
-- Session 1 (Betty, Apr 21 morning): 5 items
( 1, 1, '30001000020', 20, 26, 'checked_in',  'reshelve',     '2026-04-21 09:15:00+00', false, 0, 0.00, true,  'good',     NULL, NULL, NULL),
( 2, 1, '30001000023', 23, 27, 'checked_in',  'reshelve',     '2026-04-21 09:22:00+00', false, 0, 0.00, true,  'good',     NULL, NULL, NULL),
( 3, 1, '30001000026', 26, 28, 'checked_in',  'reshelve',     '2026-04-21 09:35:00+00', false, 0, 0.00, true,  'fair',     'Cover slightly worn', NULL, NULL),
( 4, 1, '30001000028', 28, 29, 'checked_in',  'holds_shelf',  '2026-04-21 09:48:00+00', false, 0, 0.00, true,  'good',     NULL, 'hold_triggered', 'Item has pending hold - route to holds shelf'),
( 5, 1, '30001000030', 30, 30, 'damaged',     'repair',       '2026-04-21 10:05:00+00', false, 0, 0.00, true,  'damaged',  'Spine cracked, pages loose', 'damaged_item', 'Item needs repair before reshelving'),

-- Session 2 (Carlos, Apr 21 afternoon): 4 items
( 6, 2, '30001000034', 34, 31, 'checked_in',  'reshelve',     '2026-04-21 13:20:00+00', false, 0, 0.00, true,  'good',     NULL, NULL, NULL),
( 7, 2, '30001000037', 37, 32, 'checked_in',  'reshelve',     '2026-04-21 13:35:00+00', false, 0, 0.00, true,  'good',     NULL, NULL, NULL),
( 8, 2, '30001000040', 40, 33, 'checked_in',  'reshelve',     '2026-04-21 14:10:00+00', false, 0, 0.00, true,  'good',     NULL, NULL, NULL),
( 9, 2, '30001000043', 43, 34, 'checked_in',  'transit',      '2026-04-21 14:25:00+00', false, 0, 0.00, true,  'good',     NULL, NULL, NULL),

-- Session 3 (Betty, Apr 22 morning): 3 items
(10, 3, '30001000045', 45, 35, 'checked_in',  'reshelve',     '2026-04-22 09:10:00+00', false, 0, 0.00, true,  'good',     NULL, NULL, NULL),
(11, 3, '30001000047', 47, 36, 'checked_in',  'reshelve',     '2026-04-22 09:30:00+00', false, 0, 0.00, true,  'fair',     'Pages dog-eared', NULL, NULL),
(12, 3, '30001000050', 50, 37, 'needs_repair','repair',       '2026-04-22 09:45:00+00', false, 0, 0.00, true,  'damaged',  'DVD case cracked, disc scratched', 'damaged_item', 'DVD needs replacement case'),

-- Session 4 (Carlos, Apr 22 afternoon): 2 items
(13, 4, '30001000053', 53, 38, 'checked_in',  'reshelve',     '2026-04-22 13:15:00+00', false, 0, 0.00, true,  'good',     NULL, NULL, NULL),
(14, 4, '30001000058', 58, 39, 'checked_in',  'reshelve',     '2026-04-22 14:00:00+00', false, 0, 0.00, true,  'good',     NULL, NULL, NULL),

-- Session 5 (Betty, Apr 23 morning): 1 item so far (session still active)
(15, 5, '30001000060', 60, 40, 'checked_in',  'reshelve',     '2026-04-23 09:20:00+00', false, 0, 0.00, true,  'good',     NULL, NULL, NULL);

SELECT setval('check_in_results_id_seq', 15);

-- =============================================================================
-- CHECK-IN EXCEPTIONS (4 rows)
-- =============================================================================
-- Unusual check-in situations flagged for staff attention.

DELETE FROM check_in_exceptions WHERE id BETWEEN 1 AND 4;

INSERT INTO check_in_exceptions (id, check_in_result_id, exception_type, severity, item_copy_id, patron_id, title, description, exception_data, requires_action, action_taken, resolved, resolved_by_id, resolved_at) VALUES
-- Hold triggered on returned item
(1, 4, 'hold_triggered', 'info', 28, 44, 'Hold triggered on return',
 'Item has pending hold for patron. Routed to holds shelf for pickup.',
 '{"hold_id": 9, "hold_patron_id": 44}'::jsonb,
 true, 'Placed on holds shelf, patron notified', true, 7, '2026-04-21 09:55:00+00'),

-- Damaged item found at check-in
(2, 5, 'damaged_item', 'warning', 30, 45, 'Item returned damaged',
 'Spine cracked and several pages loose. Patron denies prior damage.',
 '{"damage_type": "structural", "repair_estimate": 8.50}'::jsonb,
 true, 'Sent to repair shelf, condition note added', true, 7, '2026-04-21 10:15:00+00'),

-- Item from Bookmobile returned at Main
(3, 9, 'wrong_branch', 'info', 43, 49, 'Item belongs to Bookmobile collection',
 'Item checked out from Bookmobile returned at Main. Needs transit back.',
 '{"home_branch_id": 2, "return_branch_id": 1}'::jsonb,
 true, 'Transit request created to Bookmobile', true, 8, '2026-04-21 14:35:00+00'),

-- DVD returned with cracked case
(4, 12, 'damaged_item', 'warning', 50, 17, 'DVD case cracked on return',
 'DVD case cracked, disc has minor scratches. Playback not tested.',
 '{"damage_type": "media", "repair_estimate": 3.00}'::jsonb,
 true, NULL, false, NULL, NULL);

SELECT setval('check_in_exceptions_id_seq', 4);

-- =============================================================================
-- CHECK-IN STATISTICS (8 rows)
-- =============================================================================
-- Hourly check-in stats for recent days at Main desk.

DELETE FROM check_in_statistics WHERE id BETWEEN 1 AND 8;

INSERT INTO check_in_statistics (id, date, hour, day_of_week, branch_location, total_checkins, staff_checkins, book_drop_checkins, self_service_checkins, successful_count, holds_trapped_count, transits_count, exceptions_count, overdue_items_count, total_fines_amount, fines_waived_amount, avg_processing_time) VALUES
-- April 21 (Monday, day_of_week=1)
(1, '2026-04-21',  9, 1, 'Main Circulation Desk', 5, 5, 0, 0, 4, 1, 0, 1, 0,  0.00, 0.00, 12.5),
(2, '2026-04-21', 13, 1, 'Main Circulation Desk', 4, 4, 0, 0, 4, 0, 1, 0, 0,  0.00, 0.00, 10.8),
-- April 22 (Tuesday, day_of_week=2)
(3, '2026-04-22',  9, 2, 'Main Circulation Desk', 3, 3, 0, 0, 3, 0, 0, 1, 0,  0.00, 0.00, 14.2),
(4, '2026-04-22', 13, 2, 'Main Circulation Desk', 2, 2, 0, 0, 2, 0, 0, 1, 0,  0.00, 0.00,  9.5),
(5, '2026-04-22', 15, 2, 'Bookmobile',            2, 2, 0, 0, 2, 0, 1, 1, 0,  0.00, 0.00, 18.0),
-- April 23 (Wednesday, day_of_week=3)
(6, '2026-04-23',  9, 3, 'Main Circulation Desk', 1, 1, 0, 0, 1, 0, 0, 0, 0,  0.00, 0.00, 11.0),
-- April 19 (Saturday, day_of_week=6) -- busy weekend
(7, '2026-04-19', 10, 6, 'Main Circulation Desk', 8, 6, 2, 0, 7, 1, 0, 1, 2,  1.50, 0.00, 15.3),
(8, '2026-04-19', 14, 6, 'Main Circulation Desk', 6, 5, 1, 0, 6, 0, 0, 0, 1,  0.75, 0.00, 13.1);

SELECT setval('check_in_statistics_id_seq', 8);

-- =============================================================================
-- CONDITION CHANGES (6 rows)
-- =============================================================================
-- Item condition changes noted at check-in or during processing.

DELETE FROM condition_changes WHERE id BETWEEN 1 AND 6;

INSERT INTO condition_changes (id, item_copy_id, previous_condition, new_condition, damage_type, damage_description, repair_cost, repair_notes, repaired_at, reported_by_id, created_at) VALUES
-- Spine cracked on return (checkout 30, item_copy 30)
(1, 30, 'good', 'damaged', 'structural', 'Spine cracked, several pages loose from binding', 8.50, NULL, NULL, 7, '2026-04-21 10:05:00+00'),
-- DVD case cracked (checkout 37, item_copy 50)
(2, 50, 'good', 'damaged', 'media', 'DVD case cracked, disc has minor surface scratches', 3.00, NULL, NULL, 7, '2026-04-22 09:45:00+00'),
-- Pages water damaged -- older item discovered during shelf read
(3, 75, 'good', 'fair', 'water', 'Pages slightly wavy, possible water exposure during patron use', NULL, 'Dried flat under weight, usable but cosmetically affected', '2026-04-20 14:00:00+00', 8, '2026-04-18 10:00:00+00'),
-- Cover worn from heavy use
(4, 26, 'good', 'fair', 'wear', 'Cover corners bumped, spine faded from sun exposure', NULL, NULL, NULL, 7, '2026-04-21 09:35:00+00'),
-- Repaired item back in circulation
(5, 82, 'damaged', 'good', 'structural', 'Previous spine repair held up well, glue reinforced', 4.00, 'Re-glued spine, reinforced with book tape', '2026-04-19 11:00:00+00', 8, '2026-04-15 09:00:00+00'),
-- Crayon marks in childrens book
(6, 95, 'good', 'fair', 'cosmetic', 'Crayon marks on pages 12-15, does not affect readability', NULL, 'Attempted erasure, faint marks remain', NULL, 7, '2026-04-22 11:00:00+00');

SELECT setval('condition_changes_id_seq', 6);

-- =============================================================================
-- ITEM LIFECYCLE EVENTS (15 rows)
-- =============================================================================
-- Full lifecycle tracking for items. event_type values are free-form varchar.
-- Avoid weeding event types since they require related_weeding_id.

DELETE FROM item_lifecycle_events WHERE id BETWEEN 1 AND 15;

INSERT INTO item_lifecycle_events (id, item_copy_id, event_type, description, event_metadata, performed_by_id, related_checkout_id, event_timestamp, created_at) VALUES
-- Item 20: acquired -> cataloged -> checked_out -> checked_in
( 1, 20, 'acquired',    'Received from Baker & Taylor order',       '{"po_number": "PO-2026-0012", "vendor": "Baker & Taylor"}'::jsonb,    3, NULL, '2026-02-01 10:00:00+00', '2026-02-01 10:00:00+00'),
( 2, 20, 'cataloged',   'Cataloged and spine-labeled',              '{"call_number": "FIC HOL"}'::jsonb,                                   3, NULL, '2026-02-03 09:00:00+00', '2026-02-03 09:00:00+00'),
( 3, 20, 'checked_out', 'First checkout to patron',                 '{"patron_id": 41}'::jsonb,                                            7, 26,   '2026-03-15 10:30:00+00', '2026-03-15 10:30:00+00'),
( 4, 20, 'checked_in',  'Returned in good condition',               NULL,                                                                  7, 26,   '2026-04-21 09:15:00+00', '2026-04-21 09:15:00+00'),

-- Item 30: checked_out -> checked_in (damaged) -> sent_to_repair
( 5, 30, 'checked_out', 'Checked out to patron',                    '{"patron_id": 45}'::jsonb,                                            8, 30,   '2026-03-20 14:00:00+00', '2026-03-20 14:00:00+00'),
( 6, 30, 'checked_in',  'Returned with damaged spine',              '{"condition": "damaged", "damage_type": "structural"}'::jsonb,        7, 30,   '2026-04-21 10:05:00+00', '2026-04-21 10:05:00+00'),
( 7, 30, 'sent_to_repair', 'Sent to repair shelf for spine re-glue','{"repair_type": "binding", "estimated_cost": 8.50}'::jsonb,           7, NULL, '2026-04-21 10:20:00+00', '2026-04-21 10:20:00+00'),

-- Item 50: checked_out -> checked_in (damaged DVD)
( 8, 50, 'checked_out', 'DVD checkout',                             '{"patron_id": 17}'::jsonb,                                            8, 37,   '2026-03-25 11:00:00+00', '2026-03-25 11:00:00+00'),
( 9, 50, 'checked_in',  'DVD returned, case cracked',               '{"condition": "damaged", "damage_type": "media"}'::jsonb,             7, 37,   '2026-04-22 09:45:00+00', '2026-04-22 09:45:00+00'),

-- Item 82: repaired and returned to shelf
(10, 82, 'sent_to_repair', 'Spine loose, sent for re-glue',         '{"repair_type": "binding"}'::jsonb,                                   8, NULL, '2026-04-15 09:00:00+00', '2026-04-15 09:00:00+00'),
(11, 82, 'repaired',    'Spine re-glued, reinforced with book tape', '{"repair_cost": 4.00, "repair_type": "binding"}'::jsonb,              8, NULL, '2026-04-19 11:00:00+00', '2026-04-19 11:00:00+00'),
(12, 82, 'reshelved',   'Returned to circulation after repair',      NULL,                                                                  8, NULL, '2026-04-19 14:00:00+00', '2026-04-19 14:00:00+00'),

-- Item 61: lost by patron
(13, 61, 'checked_out', 'Checked out to patron',                    '{"patron_id": 43}'::jsonb,                                            7, 51,   '2026-02-15 10:00:00+00', '2026-02-15 10:00:00+00'),
(14, 61, 'declared_lost', 'Item declared lost after 24 days overdue','{"overdue_days": 24, "replacement_cost": 25.00}'::jsonb,              3, 51,   '2026-04-01 10:00:00+00', '2026-04-01 10:00:00+00'),

-- Item 64: lost by patron, still unresolved
(15, 64, 'declared_lost', 'Item declared lost after 23 days overdue','{"overdue_days": 23, "replacement_cost": 18.50}'::jsonb,              3, 52,   '2026-04-05 10:00:00+00', '2026-04-05 10:00:00+00');

SELECT setval('item_lifecycle_events_id_seq', 15);

-- =============================================================================
-- CLAIMS RETURNED DISPUTES (3 rows)
-- =============================================================================
-- Patrons claiming they returned items that are still checked out.

DELETE FROM claims_returned_disputes WHERE id BETWEEN 1 AND 3;

INSERT INTO claims_returned_disputes (id, item_copy_id, checkout_id, patron_id, status, patron_statement, claimed_return_date, claimed_return_location, investigation_notes, search_locations, resolution, resolution_reason, patron_previous_claims_count, patron_checkout_history_reviewed, filed_at, reviewed_at, resolved_at, filed_by_id, reviewed_by_id, resolved_by_id) VALUES
-- Resolved: item found on shelf, patron was correct
(1, 3, 21, 36, 'resolved',
 'I returned this book two weeks ago, dropped it in the book drop on a Saturday morning.',
 '2026-04-12', 'Main Library book drop',
 'Searched shelving area and book drop. Found item misshelved in 800s section.',
 '["circulation desk", "book drop", "shelving cart", "800s section"]'::jsonb,
 'Item found misshelved in 800s. Patron claim verified. Fine removed.',
 'item_found',
 0, true,
 '2026-04-20 10:00:00+00', '2026-04-20 14:00:00+00', '2026-04-21 09:00:00+00',
 7, 3, 3),

-- Pending investigation: item not yet found
(2, 7, 22, 37, 'under_review',
 'I am sure I returned this last week. I always return my books on time.',
 '2026-04-18', 'Main Circulation Desk',
 'Searched desk area and shelving carts. Item not found yet. Will check Bookmobile returns.',
 '["circulation desk", "shelving cart", "sorting area"]'::jsonb,
 NULL, NULL,
 0, true,
 '2026-04-22 11:00:00+00', '2026-04-22 15:00:00+00', NULL,
 8, 3, NULL),

-- Denied: patron has history, item not found
(3, 14, 24, 39, 'denied',
 'My kid must have returned it. I gave it to them to drop off at the library.',
 '2026-04-20', 'Main Library book drop',
 'Thorough search of all locations. Item not found. Patron has 2 previous claims in past year.',
 '["book drop", "circulation desk", "childrens section", "lost and found"]'::jsonb,
 'Item not located after exhaustive search. Patron has prior claims history.',
 'not_found',
 2, true,
 '2026-04-23 09:30:00+00', '2026-04-23 14:00:00+00', '2026-04-24 10:00:00+00',
 7, 3, 3);

SELECT setval('claims_returned_disputes_id_seq', 3);

-- =============================================================================
-- LOST ITEM RECORDS (4 rows)
-- =============================================================================
-- Items declared lost. Checkouts 51 and 52 are already status='lost'.

DELETE FROM lost_item_records WHERE id BETWEEN 1 AND 4;

INSERT INTO lost_item_records (id, item_copy_id, checkout_id, catalog_item_id, patron_id, status, lost_type, item_price, processing_fee, replacement_cost, fine_id, days_overdue_at_loss, report_notes, resolution_notes, reported_at, confirmed_at, charged_at, found_at, written_off_at, reported_by_id, confirmed_by_id, resolved_by_id, last_known_location, search_notes) VALUES
-- Lost item for checkout 51 (patron 43, item_copy 61) -- fine waived because item found later
(1, 61, 51, 41, 43, 'found', 'patron_lost', 22.00, 3.00, 25.00, 10, 24,
 'Patron reported item could not be found at home after multiple reminders.',
 'Item found on sorting shelf behind circulation desk. Fine waived.',
 '2026-04-01 10:00:00+00', '2026-04-01 10:30:00+00', '2026-04-01 11:00:00+00', '2026-04-15 13:30:00+00', NULL,
 7, 3, 3, 'Patron home', 'Three overdue notices sent. Patron searched home thoroughly.'),

-- Lost item for checkout 52 (patron 44, item_copy 64) -- still lost, unpaid fine
(2, 64, 52, 43, 44, 'charged', 'patron_lost', 15.50, 3.00, 18.50, 11, 23,
 'Item 23 days overdue, patron unresponsive to notices.',
 NULL,
 '2026-04-05 10:00:00+00', '2026-04-05 10:30:00+00', '2026-04-05 11:00:00+00', NULL, NULL,
 8, 3, NULL, 'Unknown', 'Four overdue notices sent. Patron contacted by phone, said they would look.'),

-- Lost item found in book drop -- never checked out, just went missing from shelf
(3, 100, NULL, 76, NULL, 'found', 'missing_from_shelf', 14.99, 0.00, 14.99, NULL, 0,
 'Item missing from shelf during inventory check.',
 'Found in outdoor book drop with no checkout record. Likely misshelved patron return from years ago.',
 '2026-04-10 09:00:00+00', '2026-04-10 09:30:00+00', NULL, '2026-04-18 09:00:00+00', NULL,
 8, 3, 3, 'Shelf 305.8', 'Not checked out to any patron. Last seen during March inventory.'),

-- Lost in transit between Main and Bookmobile
(4, 73, NULL, 55, NULL, 'searching', 'lost_in_transit', 12.00, 3.00, 15.00, NULL, 0,
 'Item packed for Bookmobile transit but not received.',
 NULL,
 '2026-04-16 10:00:00+00', NULL, NULL, NULL, NULL,
 14, NULL, NULL, 'Transit bin - Main to Bookmobile', 'Checked transit manifest. Item listed as packed but not in received shipment.');

SELECT setval('lost_item_records_id_seq', 4);

-- =============================================================================
-- BRANCH STATISTICS (12 rows)
-- =============================================================================
-- Monthly stats per branch for recent months.

DELETE FROM branch_statistics WHERE id BETWEEN 1 AND 12;

INSERT INTO branch_statistics (id, branch_id, period_start, period_end, total_checkouts, total_renewals, total_checkins, total_holds_placed, total_holds_filled, items_owned, items_added, items_withdrawn, items_sent_to_other_branches, items_received_from_other_branches, active_patrons, new_registrations, fines_assessed, fines_collected, fines_waived, door_count, generated_at) VALUES
-- Main Library - January 2026
( 1, 1, '2026-01-01', '2026-01-31', 245, 38, 230, 42, 35, 4200, 15, 3, 8, 5, 185, 12,  45.50,  32.00, 8.50,  2850, '2026-02-01 06:00:00+00'),
-- Main Library - February 2026
( 2, 1, '2026-02-01', '2026-02-28', 268, 42, 255, 48, 40, 4212, 18, 6, 10, 7, 192, 8,  52.75,  41.25, 6.00,  3120, '2026-03-01 06:00:00+00'),
-- Main Library - March 2026
( 3, 1, '2026-03-01', '2026-03-31', 312, 51, 290, 55, 45, 4224, 22, 4, 12, 8, 198, 14,  61.00,  48.50, 12.50, 3450, '2026-04-01 06:00:00+00'),
-- Main Library - April 2026 (partial month, through Apr 23)
( 4, 1, '2026-04-01', '2026-04-23', 198, 28, 175, 35, 22, 4240, 20, 2, 6, 4, 178, 10,  38.25,  25.75, 25.50, 2680, '2026-04-24 06:00:00+00'),

-- Bookmobile - January 2026
( 5, 2, '2026-01-01', '2026-01-31',  62,  8,  55, 10,  8,  350, 5, 1, 5, 8,  45, 3,   8.00,   5.50,  2.50,   NULL, '2026-02-01 06:00:00+00'),
-- Bookmobile - February 2026
( 6, 2, '2026-02-01', '2026-02-28',  71, 10,  64, 12, 10,  354, 6, 2, 7, 10,  48, 4,  10.25,   7.00,  3.25,   NULL, '2026-03-01 06:00:00+00'),
-- Bookmobile - March 2026
( 7, 2, '2026-03-01', '2026-03-31',  85, 12,  78, 15, 12,  358, 8, 3, 8, 12,  52, 6,  12.50,   9.00,  3.50,   NULL, '2026-04-01 06:00:00+00'),
-- Bookmobile - April 2026 (partial)
( 8, 2, '2026-04-01', '2026-04-23',  54,  7,  48, 8,  6,   363, 7, 2, 4, 6,   42, 3,   6.75,   4.50,  2.25,   NULL, '2026-04-24 06:00:00+00'),

-- Main Library - Q4 2025 quarterly rollups
( 9, 1, '2025-10-01', '2025-12-31', 720, 98, 685, 125, 105, 4180, 45, 12, 22, 18, 210, 28, 135.00, 98.50, 22.00, 8900, '2026-01-01 06:00:00+00'),
(10, 2, '2025-10-01', '2025-12-31', 175, 22, 160,  28,  22,  340, 12,  4, 18, 22,  55,  8,  25.00, 18.00,  5.00,  NULL, '2026-01-01 06:00:00+00'),

-- Main Library - year-to-date snapshot
(11, 1, '2026-01-01', '2026-04-23', 1023, 159, 950, 180, 142, 4240, 75, 15, 36, 24, 198, 44, 197.50, 147.50, 52.50, 12100, '2026-04-24 06:00:00+00'),
(12, 2, '2026-01-01', '2026-04-23',  272,  37, 245,  45,  36,  363, 26,  8, 24, 36,  52, 16,  37.50,  26.00, 11.50,   NULL, '2026-04-24 06:00:00+00');

SELECT setval('branch_statistics_id_seq', 12);

-- =============================================================================
-- TRANSIT REQUESTS (4 rows)
-- =============================================================================
-- Items being sent between Main and Bookmobile.

DELETE FROM transit_requests WHERE id BETWEEN 1 AND 4;

INSERT INTO transit_requests (id, item_copy_id, from_branch_id, to_branch_id, reason, priority, status, requested_at, requested_by_id, approved_at, approved_by_id, shipped_at, received_at, received_by_id, expected_arrival_date, notes) VALUES
-- Hold fill: item at Main needed at Bookmobile
(1, 110, 1, 2, 'hold_fill', 'normal', 'in_transit',
 '2026-04-20 10:00:00+00', 7, '2026-04-20 10:15:00+00', 3,
 '2026-04-21 08:00:00+00', NULL, NULL,
 '2026-04-23', 'Hold for Bookmobile patron, next scheduled stop'),

-- Collection rotation: Bookmobile items returning to Main
(2, 120, 2, 1, 'collection_rotation', 'low', 'received',
 '2026-04-15 14:00:00+00', 14, '2026-04-15 14:30:00+00', 3,
 '2026-04-16 08:00:00+00', '2026-04-17 09:00:00+00', 8,
 '2026-04-18', 'Monthly Bookmobile collection swap'),

-- Patron request: Bookmobile patron wants item from Main
(3, 130, 1, 2, 'patron_request', 'normal', 'in_transit',
 '2026-04-22 11:00:00+00', 8, '2026-04-22 11:30:00+00', 3,
 '2026-04-23 08:00:00+00', NULL, NULL,
 '2026-04-25', 'Patron specifically requested this title'),

-- Wrong branch return: item returned at Main belongs to Bookmobile
(4, 43, 1, 2, 'wrong_branch_return', 'normal', 'pending',
 '2026-04-21 14:30:00+00', 8, NULL, NULL,
 NULL, NULL, NULL,
 '2026-04-25', 'Returned at Main desk, home location is Bookmobile');

SELECT setval('transit_requests_id_seq', 4);

-- =============================================================================
-- TRANSIT SHIPMENTS (3 rows)
-- =============================================================================
-- Actual shipment records between branches.

DELETE FROM transit_shipments WHERE id BETWEEN 1 AND 3;

INSERT INTO transit_shipments (id, shipment_number, from_branch_id, to_branch_id, item_count, container_count, created_by_id, shipped_at, shipped_by_id, received_at, received_by_id, carrier, notes) VALUES
-- Main -> Bookmobile, April 21
(1, 'SHP-2026-0421-01', 1, 2, 3, 1, 7, '2026-04-21 08:00:00+00', 7, NULL, NULL, 'Staff delivery', 'Regular Monday Bookmobile supply run'),
-- Bookmobile -> Main, April 16 (completed)
(2, 'SHP-2026-0416-01', 2, 1, 4, 1, 14, '2026-04-16 08:00:00+00', 14, '2026-04-17 09:00:00+00', 8, 'Staff delivery', 'Monthly collection rotation return'),
-- Main -> Bookmobile, April 23
(3, 'SHP-2026-0423-01', 1, 2, 2, 1, 8, '2026-04-23 08:00:00+00', 8, NULL, NULL, 'Staff delivery', 'Patron requests and hold fills');

SELECT setval('transit_shipments_id_seq', 3);

-- =============================================================================
-- TRANSIT SHIPMENT ITEMS (8 rows)
-- =============================================================================
-- Individual items in shipments.

DELETE FROM transit_shipment_items WHERE id BETWEEN 1 AND 8;

INSERT INTO transit_shipment_items (id, shipment_id, transit_request_id, scanned_in_at, scanned_in_by_id, received_at, received_by_id, notes) VALUES
-- Shipment 1 (Main -> Bookmobile, Apr 21): transit_request 1 + 2 extra items
(1, 1, 1, '2026-04-21 07:45:00+00', 7, NULL, NULL, 'Hold item for Bookmobile patron'),

-- Shipment 2 (Bookmobile -> Main, Apr 16): transit_request 2 + 3 extra items
(2, 2, 2, '2026-04-16 07:30:00+00', 14, '2026-04-17 09:05:00+00', 8, 'Collection rotation item'),

-- Shipment 3 (Main -> Bookmobile, Apr 23): transit_request 3 + 1 extra
(3, 3, 3, '2026-04-23 07:50:00+00', 8, NULL, NULL, 'Patron requested title');

SELECT setval('transit_shipment_items_id_seq', 3);

-- =============================================================================
-- BULK CHECKOUTS (2 rows)
-- =============================================================================
-- Teacher/classroom bulk checkouts. Requires outreach_partners FK.

DELETE FROM bulk_checkouts WHERE id BETWEEN 1 AND 2;

INSERT INTO bulk_checkouts (id, partner_id, checkout_name, status, requestor_name, requestor_email, requestor_phone, classroom_name, grade_level, checkout_date, due_date, returned_date, total_items, items_returned, items_lost, items_damaged, deposit_required, deposit_amount, deposit_collected, topic_requests, reading_level_min, reading_level_max, delivery_method, pickup_location, notes, processed_by_id) VALUES
-- Active classroom checkout: 3rd grade teacher
(1, 1, 'Mrs. Patterson 3rd Grade Spring Reading', 'active',
 'Linda Patterson', 'lpatterson@littleschittcreek.k12.oh.us', '740-555-0142',
 'Room 204', '3rd',
 '2026-04-14', '2026-05-12', NULL,
 6, 0, 0, 0,
 false, NULL, false,
 '["animals", "nature", "early chapter books"]'::jsonb,
 'L', 'Q', 'pickup', 'Main Circulation Desk',
 'Monthly classroom library refresh. Teacher picks up and returns.',
 7),

-- Returned classroom checkout: 5th grade science unit
(2, 2, 'Mr. Rivera 5th Grade Science Unit', 'returned',
 'Marco Rivera', 'mrivera@littleschittcreek.k12.oh.us', '740-555-0156',
 'Room 310', '5th',
 '2026-03-10', '2026-04-07', '2026-04-07',
 4, 3, 1, 0,
 false, NULL, false,
 '["earth science", "weather", "ecosystems"]'::jsonb,
 'R', 'V', 'pickup', 'Main Circulation Desk',
 'One book lost during classroom use. Fine assessed to school account.',
 8);

SELECT setval('bulk_checkouts_id_seq', 2);

-- =============================================================================
-- BULK CHECKOUT ITEMS (10 rows)
-- =============================================================================
-- Individual items in bulk checkouts.

DELETE FROM bulk_checkout_items WHERE id BETWEEN 1 AND 10;

INSERT INTO bulk_checkout_items (id, bulk_checkout_id, item_copy_id, barcode, title, call_number, status, returned_at, condition_out, condition_in, damage_notes, replacement_cost) VALUES
-- Bulk checkout 1 (Mrs. Patterson, active, 6 items)
( 1, 1, 130, '30001000130', 'Owl at Home',              'J FIC LOB',   'checked_out', NULL, 'good', NULL, NULL, NULL),
( 2, 1, 131, '30001000131', 'Owl at Home',              'J FIC LOB',   'checked_out', NULL, 'good', NULL, NULL, NULL),
( 3, 1, 132, '30001000132', 'Owl at Home',              'J FIC LOB',   'checked_out', NULL, 'good', NULL, NULL, NULL),
( 4, 1, 133, '30001000133', 'Owl at Home',              'J FIC LOB',   'checked_out', NULL, 'good', NULL, NULL, NULL),
( 5, 1, 134, '30001000134', 'Owl at Home',              'J FIC LOB',   'checked_out', NULL, 'good', NULL, NULL, NULL),
( 6, 1, 135, '30001000135', 'The Salamander Room',       'J FIC MAZ',   'checked_out', NULL, 'good', NULL, NULL, NULL),

-- Bulk checkout 2 (Mr. Rivera, returned, 4 items -- 3 returned, 1 lost)
( 7, 2, 140, '30001000140', 'The Magic School Bus: Weather', 'J 551.5 COL', 'returned', '2026-04-07 10:00:00+00', 'good', 'good', NULL, NULL),
( 8, 2, 141, '30001000141', 'Rocks and Minerals',            'J 552 GAL',   'returned', '2026-04-07 10:00:00+00', 'good', 'fair', 'Cover bent', NULL),
( 9, 2, 142, '30001000142', 'Rocks and Minerals',            'J 552 GAL',   'returned', '2026-04-07 10:00:00+00', 'good', 'good', NULL, NULL),
(10, 2, 143, '30001000143', 'Rocks and Minerals',            'J 552 GAL',   'lost',     NULL, 'good', NULL, 'Student lost book during field trip', 18.99);

SELECT setval('bulk_checkout_items_id_seq', 10);

COMMIT;
