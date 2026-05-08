-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- =============================================================================
-- 23_printing_tech.sql - Printers, print jobs, pricing, tech classes, support tickets
-- =============================================================================
-- Depends on: 02_users (staff: 1-15, patrons: 16-210)
-- Depends on: 06_rooms_computers (rooms, locations)
-- Staff ref: Kevin Murphy id=11 (IT), organization_id=1
-- =============================================================================

BEGIN;

-- Reset sequences
-- Clean up existing data
DELETE FROM print_refunds;
DELETE FROM print_jobs;
DELETE FROM print_release_stations;
DELETE FROM print_pricing;
DELETE FROM printers;
DELETE FROM tech_classes;
DELETE FROM support_tickets;
ALTER SEQUENCE printers_id_seq RESTART WITH 1;
ALTER SEQUENCE print_release_stations_id_seq RESTART WITH 1;
ALTER SEQUENCE print_jobs_id_seq RESTART WITH 1;
ALTER SEQUENCE print_pricing_id_seq RESTART WITH 1;
ALTER SEQUENCE tech_classes_id_seq RESTART WITH 1;
ALTER SEQUENCE support_tickets_id_seq RESTART WITH 1;

-- ============================================================
-- PRINTERS (4)
-- ============================================================
INSERT INTO printers (id, name, device_id, printer_type, model, status, location, notes,
    cups_printer_name, ipp_endpoint, ip_address, snmp_community,
    supports_color, supports_double_sided, supports_paper_sizes,
    black_toner_level, color_toner_level, paper_level,
    low_toner_threshold, low_paper_threshold, has_low_toner_alert, has_low_paper_alert,
    last_alert_sent_at, total_jobs, total_pages_printed, total_color_pages, total_revenue,
    last_maintenance_date, next_maintenance_due, is_enabled, added_at)
VALUES
(1, 'Main Floor BW', 'PRN-001', 'laser', 'HP LaserJet Pro M404dn',
    'online'::printerstatus, 'Main Floor - Near Circulation Desk',
    'Primary black-and-white printer for patron use',
    'MainFloorBW', 'ipp://192.168.1.50/ipp/print', '192.168.1.50', 'public',
    false, true, '["letter", "legal"]'::json,
    72.0, NULL, 85.0,
    15.0, 20.0, false, false,
    NULL, 1842, 14736, 0, 1473.60,
    '2026-03-15 09:00:00-04', '2026-06-15 09:00:00-04', true, '2025-08-01 09:00:00-04'),

(2, 'Main Floor Color', 'PRN-002', 'laser', 'HP Color LaserJet Pro M454dw',
    'online'::printerstatus, 'Main Floor - Near Circulation Desk',
    'Color printer for patron use, beside the BW printer',
    'MainFloorColor', 'ipp://192.168.1.51/ipp/print', '192.168.1.51', 'public',
    true, true, '["letter", "legal", "a4"]'::json,
    65.0, 58.0, 70.0,
    15.0, 20.0, false, false,
    NULL, 643, 3858, 3858, 964.50,
    '2026-03-15 09:30:00-04', '2026-06-15 09:00:00-04', true, '2025-08-01 09:00:00-04'),

(3, 'Reference Area BW', 'PRN-003', 'laser', 'Brother HL-L5200DW',
    'online'::printerstatus, 'Reference Area - 2nd Floor',
    'Black-and-white printer near the reference computers',
    'RefAreaBW', 'ipp://192.168.1.52/ipp/print', '192.168.1.52', 'public',
    false, true, '["letter", "legal"]'::json,
    48.0, NULL, 60.0,
    15.0, 20.0, false, false,
    NULL, 924, 5544, 0, 554.40,
    '2026-02-20 10:00:00-05', '2026-05-20 10:00:00-04', true, '2025-08-01 09:00:00-04'),

(4, 'Children''s Area', 'PRN-004', 'laser', 'HP LaserJet Pro M404n',
    'online'::printerstatus, 'Children''s Area - 1st Floor',
    'Black-and-white printer for children''s area, lower counter height',
    'ChildrensBW', 'ipp://192.168.1.53/ipp/print', '192.168.1.53', 'public',
    false, false, '["letter"]'::json,
    80.0, NULL, 90.0,
    15.0, 20.0, false, false,
    NULL, 312, 1248, 0, 124.80,
    '2026-03-15 10:00:00-04', '2026-06-15 10:00:00-04', true, '2025-09-15 09:00:00-04');

SELECT setval('printers_id_seq', 4);

-- ============================================================
-- PRINT RELEASE STATIONS (2)
-- ============================================================
INSERT INTO print_release_stations (id, name, location, notes,
    card_reader_type, has_display, has_touchscreen, has_cash_payment, has_card_payment,
    is_active, is_online, last_heartbeat,
    use_pin_code, pin_length, pin_expiration_minutes, require_payment_before_release,
    total_jobs_released, total_payments_collected, added_at)
VALUES
(1, 'Main Floor Release Station', 'Main Floor - Between BW and Color printers',
    'Primary release station, handles most print traffic',
    'barcode', true, true, false, true,
    true, true, '2026-04-25 09:45:00-04',
    true, 4, 30, true,
    2485, 2992.50, '2025-08-01 09:00:00-04'),

(2, 'Reference Area Release Station', 'Reference Area - 2nd Floor near printer',
    'Secondary station for reference and quiet study area',
    'barcode', true, false, false, true,
    true, true, '2026-04-25 09:40:00-04',
    true, 4, 30, true,
    924, 554.40, '2025-08-01 09:00:00-04');

SELECT setval('print_release_stations_id_seq', 2);

-- ============================================================
-- PRINT PRICING (4)
-- ============================================================
INSERT INTO print_pricing (id, blackwhite_price_per_page, color_price_per_page,
    discount_percentage_for_bulk, bulk_threshold_pages,
    minimum_charge, double_sided_discount_percentage, copy_machine_surcharge_percentage,
    is_active, effective_from, effective_to, notes, created_by_id)
VALUES
-- Historical pricing (expired)
(1, 0.0800, 0.2000, 10, 50, 0.10, 10, 5,
    false, '2025-08-01 00:00:00-04', '2025-12-31 23:59:59-05',
    'Original launch pricing', 1),

-- Current standard pricing
(2, 0.1000, 0.2500, 10, 50, 0.10, 10, 5,
    true, '2026-01-01 00:00:00-05', NULL,
    'Standard patron pricing effective Jan 2026', 1),

-- Staff pricing (internal)
(3, 0.0000, 0.0000, 0, 1, 0.00, 0, 0,
    true, '2025-08-01 00:00:00-04', NULL,
    'Staff printing - no charge', 1),

-- Bulk/nonprofit pricing
(4, 0.0800, 0.2000, 15, 25, 0.10, 15, 0,
    true, '2026-01-01 00:00:00-05', NULL,
    'Nonprofit and community organization rate', 1);

SELECT setval('print_pricing_id_seq', 4);

-- ============================================================
-- PRINT JOBS (20)
-- ============================================================
INSERT INTO print_jobs (id, user_id, device_id, device_name, device_type,
    job_name, job_uid, status, color_mode, pages, copies, paper_size, double_sided,
    printer_id, printer_name, cost, cost_breakdown, file_path, file_size_bytes, file_mime_type,
    preview_image_path, payment_method, payment_processed, payment_reference,
    payment_amount_charged, account_balance_used, release_station_id, release_code,
    card_number_scanned, release_timestamp,
    submitted_at, sent_to_printer_at, printing_started_at, completed_at,
    released_at, failed_at, cancelled_at, failure_reason, last_error,
    ip_address, user_agent, notes)
VALUES
-- Completed jobs
(1, 20, NULL, NULL, NULL,
    'Resume_Draft_Final.pdf', 'PJ-2026-0001',
    'completed'::printjobstatus, 'blackwhite'::colormode, 2, 1, 'letter'::papersize, false,
    1, 'Main Floor BW', 0.20, '{"pages": 2, "rate": 0.10, "subtotal": 0.20}'::json,
    NULL, 45200, 'application/pdf', NULL,
    'account_balance', true, 'PAY-0001', 0.20, 0.20,
    1, 'R1001', NULL, '2026-04-01 10:05:00-04',
    '2026-04-01 10:00:00-04', '2026-04-01 10:03:00-04', '2026-04-01 10:04:00-04', '2026-04-01 10:05:00-04',
    '2026-04-01 10:05:00-04', NULL, NULL, NULL, NULL,
    '192.168.1.100', 'Mozilla/5.0', NULL),

(2, 25, NULL, NULL, NULL,
    'Science_Fair_Poster.pdf', 'PJ-2026-0002',
    'completed'::printjobstatus, 'color'::colormode, 4, 1, 'letter'::papersize, false,
    2, 'Main Floor Color', 1.00, '{"pages": 4, "rate": 0.25, "subtotal": 1.00}'::json,
    NULL, 2340000, 'application/pdf', NULL,
    'account_balance', true, 'PAY-0002', 1.00, 1.00,
    1, 'R1002', NULL, '2026-04-02 14:22:00-04',
    '2026-04-02 14:15:00-04', '2026-04-02 14:18:00-04', '2026-04-02 14:20:00-04', '2026-04-02 14:22:00-04',
    '2026-04-02 14:22:00-04', NULL, NULL, NULL, NULL,
    '192.168.1.101', 'Mozilla/5.0', NULL),

(3, 30, NULL, NULL, NULL,
    'Tax_Return_2025.pdf', 'PJ-2026-0003',
    'completed'::printjobstatus, 'blackwhite'::colormode, 12, 1, 'letter'::papersize, true,
    1, 'Main Floor BW', 1.08, '{"pages": 12, "rate": 0.10, "double_sided_discount": 10, "subtotal": 1.08}'::json,
    NULL, 198000, 'application/pdf', NULL,
    'account_balance', true, 'PAY-0003', 1.08, 1.08,
    1, 'R1003', NULL, '2026-04-03 11:20:00-04',
    '2026-04-03 11:10:00-04', '2026-04-03 11:15:00-04', '2026-04-03 11:18:00-04', '2026-04-03 11:20:00-04',
    '2026-04-03 11:20:00-04', NULL, NULL, NULL, NULL,
    '192.168.1.102', 'Mozilla/5.0', NULL),

(4, 35, NULL, NULL, NULL,
    'Book_Club_Flyer.pdf', 'PJ-2026-0004',
    'completed'::printjobstatus, 'color'::colormode, 1, 3, 'letter'::papersize, false,
    2, 'Main Floor Color', 0.75, '{"pages": 1, "copies": 3, "rate": 0.25, "subtotal": 0.75}'::json,
    NULL, 512000, 'application/pdf', NULL,
    'account_balance', true, 'PAY-0004', 0.75, 0.75,
    1, 'R1004', NULL, '2026-04-04 15:35:00-04',
    '2026-04-04 15:30:00-04', '2026-04-04 15:32:00-04', '2026-04-04 15:34:00-04', '2026-04-04 15:35:00-04',
    '2026-04-04 15:35:00-04', NULL, NULL, NULL, NULL,
    '192.168.1.103', 'Mozilla/5.0', NULL),

(5, 40, NULL, NULL, NULL,
    'Directions_to_DMV.pdf', 'PJ-2026-0005',
    'completed'::printjobstatus, 'blackwhite'::colormode, 1, 1, 'letter'::papersize, false,
    3, 'Reference Area BW', 0.10, '{"pages": 1, "rate": 0.10, "subtotal": 0.10}'::json,
    NULL, 28000, 'application/pdf', NULL,
    'account_balance', true, 'PAY-0005', 0.10, 0.10,
    2, 'R2001', NULL, '2026-04-05 09:50:00-04',
    '2026-04-05 09:45:00-04', '2026-04-05 09:47:00-04', '2026-04-05 09:49:00-04', '2026-04-05 09:50:00-04',
    '2026-04-05 09:50:00-04', NULL, NULL, NULL, NULL,
    '192.168.1.110', 'Mozilla/5.0', NULL),

(6, 45, NULL, NULL, NULL,
    'Homework_Chapter5.docx', 'PJ-2026-0006',
    'completed'::printjobstatus, 'blackwhite'::colormode, 6, 1, 'letter'::papersize, true,
    4, 'Children''s Area', 0.60, '{"pages": 6, "rate": 0.10, "subtotal": 0.60}'::json,
    NULL, 82000, 'application/pdf', NULL,
    'account_balance', true, 'PAY-0006', 0.60, 0.60,
    1, 'R1005', NULL, '2026-04-07 15:10:00-04',
    '2026-04-07 15:00:00-04', '2026-04-07 15:05:00-04', '2026-04-07 15:08:00-04', '2026-04-07 15:10:00-04',
    '2026-04-07 15:10:00-04', NULL, NULL, NULL, NULL,
    '192.168.1.120', 'Mozilla/5.0', NULL),

(7, 50, NULL, NULL, NULL,
    'Rental_Application.pdf', 'PJ-2026-0007',
    'completed'::printjobstatus, 'blackwhite'::colormode, 8, 1, 'letter'::papersize, true,
    1, 'Main Floor BW', 0.72, '{"pages": 8, "rate": 0.10, "double_sided_discount": 10, "subtotal": 0.72}'::json,
    NULL, 156000, 'application/pdf', NULL,
    'account_balance', true, 'PAY-0007', 0.72, 0.72,
    1, 'R1006', NULL, '2026-04-08 13:25:00-04',
    '2026-04-08 13:15:00-04', '2026-04-08 13:20:00-04', '2026-04-08 13:23:00-04', '2026-04-08 13:25:00-04',
    '2026-04-08 13:25:00-04', NULL, NULL, NULL, NULL,
    '192.168.1.100', 'Mozilla/5.0', NULL),

(8, 55, NULL, NULL, NULL,
    'Church_Newsletter_April.pdf', 'PJ-2026-0008',
    'completed'::printjobstatus, 'blackwhite'::colormode, 4, 2, 'letter'::papersize, true,
    1, 'Main Floor BW', 0.72, '{"pages": 4, "copies": 2, "rate": 0.10, "double_sided_discount": 10, "subtotal": 0.72}'::json,
    NULL, 340000, 'application/pdf', NULL,
    'account_balance', true, 'PAY-0008', 0.72, 0.72,
    1, 'R1007', NULL, '2026-04-09 10:40:00-04',
    '2026-04-09 10:30:00-04', '2026-04-09 10:35:00-04', '2026-04-09 10:38:00-04', '2026-04-09 10:40:00-04',
    '2026-04-09 10:40:00-04', NULL, NULL, NULL, NULL,
    '192.168.1.104', 'Mozilla/5.0', NULL),

(9, 60, NULL, NULL, NULL,
    'Legal_Brief_Summary.pdf', 'PJ-2026-0009',
    'completed'::printjobstatus, 'blackwhite'::colormode, 15, 1, 'legal'::papersize, true,
    3, 'Reference Area BW', 1.35, '{"pages": 15, "rate": 0.10, "double_sided_discount": 10, "subtotal": 1.35}'::json,
    NULL, 287000, 'application/pdf', NULL,
    'account_balance', true, 'PAY-0009', 1.35, 1.35,
    2, 'R2002', NULL, '2026-04-10 14:55:00-04',
    '2026-04-10 14:40:00-04', '2026-04-10 14:48:00-04', '2026-04-10 14:52:00-04', '2026-04-10 14:55:00-04',
    '2026-04-10 14:55:00-04', NULL, NULL, NULL, NULL,
    '192.168.1.111', 'Mozilla/5.0', NULL),

(10, 22, NULL, NULL, NULL,
    'Family_Photo_Collage.jpg', 'PJ-2026-0010',
    'completed'::printjobstatus, 'color'::colormode, 1, 2, 'letter'::papersize, false,
    2, 'Main Floor Color', 0.50, '{"pages": 1, "copies": 2, "rate": 0.25, "subtotal": 0.50}'::json,
    NULL, 4800000, 'image/jpeg', NULL,
    'account_balance', true, 'PAY-0010', 0.50, 0.50,
    1, 'R1008', NULL, '2026-04-11 11:15:00-04',
    '2026-04-11 11:05:00-04', '2026-04-11 11:10:00-04', '2026-04-11 11:13:00-04', '2026-04-11 11:15:00-04',
    '2026-04-11 11:15:00-04', NULL, NULL, NULL, NULL,
    '192.168.1.105', 'Mozilla/5.0', NULL),

(11, 28, NULL, NULL, NULL,
    'Recipe_Collection.pdf', 'PJ-2026-0011',
    'completed'::printjobstatus, 'blackwhite'::colormode, 5, 1, 'letter'::papersize, false,
    1, 'Main Floor BW', 0.50, '{"pages": 5, "rate": 0.10, "subtotal": 0.50}'::json,
    NULL, 92000, 'application/pdf', NULL,
    'account_balance', true, 'PAY-0011', 0.50, 0.50,
    1, 'R1009', NULL, '2026-04-12 16:30:00-04',
    '2026-04-12 16:20:00-04', '2026-04-12 16:25:00-04', '2026-04-12 16:28:00-04', '2026-04-12 16:30:00-04',
    '2026-04-12 16:30:00-04', NULL, NULL, NULL, NULL,
    '192.168.1.106', 'Mozilla/5.0', NULL),

(12, 33, NULL, NULL, NULL,
    'Meeting_Agenda_April.pdf', 'PJ-2026-0012',
    'completed'::printjobstatus, 'blackwhite'::colormode, 3, 1, 'letter'::papersize, false,
    3, 'Reference Area BW', 0.30, '{"pages": 3, "rate": 0.10, "subtotal": 0.30}'::json,
    NULL, 55000, 'application/pdf', NULL,
    'account_balance', true, 'PAY-0012', 0.30, 0.30,
    2, 'R2003', NULL, '2026-04-14 09:15:00-04',
    '2026-04-14 09:05:00-04', '2026-04-14 09:10:00-04', '2026-04-14 09:13:00-04', '2026-04-14 09:15:00-04',
    '2026-04-14 09:15:00-04', NULL, NULL, NULL, NULL,
    '192.168.1.112', 'Mozilla/5.0', NULL),

(13, 38, NULL, NULL, NULL,
    'Coloring_Pages_Animals.pdf', 'PJ-2026-0013',
    'completed'::printjobstatus, 'blackwhite'::colormode, 8, 1, 'letter'::papersize, false,
    4, 'Children''s Area', 0.80, '{"pages": 8, "rate": 0.10, "subtotal": 0.80}'::json,
    NULL, 620000, 'application/pdf', NULL,
    'account_balance', true, 'PAY-0013', 0.80, 0.80,
    1, 'R1010', NULL, '2026-04-15 14:40:00-04',
    '2026-04-15 14:30:00-04', '2026-04-15 14:35:00-04', '2026-04-15 14:38:00-04', '2026-04-15 14:40:00-04',
    '2026-04-15 14:40:00-04', NULL, NULL, NULL, NULL,
    '192.168.1.121', 'Mozilla/5.0', NULL),

(14, 42, NULL, NULL, NULL,
    'Insurance_Claim_Form.pdf', 'PJ-2026-0014',
    'completed'::printjobstatus, 'blackwhite'::colormode, 4, 1, 'legal'::papersize, false,
    1, 'Main Floor BW', 0.40, '{"pages": 4, "rate": 0.10, "subtotal": 0.40}'::json,
    NULL, 73000, 'application/pdf', NULL,
    'account_balance', true, 'PAY-0014', 0.40, 0.40,
    1, 'R1011', NULL, '2026-04-16 10:50:00-04',
    '2026-04-16 10:40:00-04', '2026-04-16 10:45:00-04', '2026-04-16 10:48:00-04', '2026-04-16 10:50:00-04',
    '2026-04-16 10:50:00-04', NULL, NULL, NULL, NULL,
    '192.168.1.100', 'Mozilla/5.0', NULL),

(15, 48, NULL, NULL, NULL,
    'Graduation_Invitation.pdf', 'PJ-2026-0015',
    'completed'::printjobstatus, 'color'::colormode, 2, 3, 'letter'::papersize, false,
    2, 'Main Floor Color', 1.50, '{"pages": 2, "copies": 3, "rate": 0.25, "subtotal": 1.50}'::json,
    NULL, 1800000, 'application/pdf', NULL,
    'account_balance', true, 'PAY-0015', 1.50, 1.50,
    1, 'R1012', NULL, '2026-04-18 13:10:00-04',
    '2026-04-18 13:00:00-04', '2026-04-18 13:05:00-04', '2026-04-18 13:08:00-04', '2026-04-18 13:10:00-04',
    '2026-04-18 13:10:00-04', NULL, NULL, NULL, NULL,
    '192.168.1.107', 'Mozilla/5.0', NULL),

(16, 52, NULL, NULL, NULL,
    'Job_Application_Cover_Letter.pdf', 'PJ-2026-0016',
    'completed'::printjobstatus, 'blackwhite'::colormode, 1, 1, 'letter'::papersize, false,
    1, 'Main Floor BW', 0.10, '{"pages": 1, "rate": 0.10, "subtotal": 0.10}'::json,
    NULL, 32000, 'application/pdf', NULL,
    'account_balance', true, 'PAY-0016', 0.10, 0.10,
    1, 'R1013', NULL, '2026-04-20 09:30:00-04',
    '2026-04-20 09:25:00-04', '2026-04-20 09:27:00-04', '2026-04-20 09:29:00-04', '2026-04-20 09:30:00-04',
    '2026-04-20 09:30:00-04', NULL, NULL, NULL, NULL,
    '192.168.1.100', 'Mozilla/5.0', NULL),

-- Queued jobs (waiting for release)
(17, 65, NULL, NULL, NULL,
    'Lease_Agreement_Review.pdf', 'PJ-2026-0017',
    'queued'::printjobstatus, 'blackwhite'::colormode, 10, 1, 'letter'::papersize, true,
    1, 'Main Floor BW', 0.90, '{"pages": 10, "rate": 0.10, "double_sided_discount": 10, "subtotal": 0.90}'::json,
    NULL, 178000, 'application/pdf', NULL,
    'account_balance', false, NULL, NULL, 0.00,
    NULL, NULL, NULL, NULL,
    '2026-04-25 09:15:00-04', NULL, NULL, NULL,
    NULL, NULL, NULL, NULL, NULL,
    '192.168.1.108', 'Mozilla/5.0', NULL),

(18, 70, NULL, NULL, NULL,
    'Garden_Club_Brochure.pdf', 'PJ-2026-0018',
    'queued'::printjobstatus, 'color'::colormode, 2, 2, 'letter'::papersize, false,
    2, 'Main Floor Color', 1.00, '{"pages": 2, "copies": 2, "rate": 0.25, "subtotal": 1.00}'::json,
    NULL, 3200000, 'application/pdf', NULL,
    'account_balance', false, NULL, NULL, 0.00,
    NULL, NULL, NULL, NULL,
    '2026-04-25 09:30:00-04', NULL, NULL, NULL,
    NULL, NULL, NULL, NULL, NULL,
    '192.168.1.109', 'Mozilla/5.0', NULL),

-- Held job (needs staff review -- large job)
(19, 75, NULL, NULL, NULL,
    'Family_History_Binder.pdf', 'PJ-2026-0019',
    'held'::printjobstatus, 'blackwhite'::colormode, 45, 1, 'letter'::papersize, true,
    1, 'Main Floor BW', 4.05, '{"pages": 45, "rate": 0.10, "double_sided_discount": 10, "subtotal": 4.05}'::json,
    NULL, 890000, 'application/pdf', NULL,
    'account_balance', false, NULL, NULL, 0.00,
    NULL, NULL, NULL, NULL,
    '2026-04-24 16:00:00-04', NULL, NULL, NULL,
    NULL, NULL, NULL, NULL, NULL,
    '192.168.1.113', 'Mozilla/5.0', 'Held for review -- large job exceeds 40-page threshold'),

-- Failed job
(20, 80, NULL, NULL, NULL,
    'Scanned_Document.tiff', 'PJ-2026-0020',
    'failed'::printjobstatus, 'blackwhite'::colormode, 3, 1, 'letter'::papersize, false,
    3, 'Reference Area BW', 0.30, '{"pages": 3, "rate": 0.10, "subtotal": 0.30}'::json,
    NULL, 15000000, 'image/tiff', NULL,
    'account_balance', false, NULL, NULL, 0.00,
    NULL, NULL, NULL, NULL,
    '2026-04-22 11:00:00-04', '2026-04-22 11:05:00-04', NULL, NULL,
    NULL, '2026-04-22 11:06:00-04', NULL,
    'File conversion error: TIFF format not supported by printer driver',
    'PostScript conversion failed for input file',
    '192.168.1.114', 'Mozilla/5.0', NULL);

SELECT setval('print_jobs_id_seq', 20);

-- ============================================================
-- TECH CLASSES (8)
-- ============================================================
INSERT INTO tech_classes (id, title, description, date, location, level, instructor, capacity, enrolled, is_active, created_at, updated_at)
VALUES
(1, 'Email Basics',
    'Learn to create, send, and organize email. We will cover Gmail and Outlook, including how to add attachments, manage your inbox, and spot suspicious messages.',
    '2026-05-06 10:00:00', 'Computer Lab', 'beginner'::techclasslevel,
    'Kevin Murphy', 12, 8, true, '2026-04-01 09:00:00-04', '2026-04-20 09:00:00-04'),

(2, 'Online Safety',
    'Protect yourself online. Topics include strong passwords, two-factor authentication, recognizing phishing scams, and safe browsing habits.',
    '2026-05-13 10:00:00', 'Computer Lab', 'beginner'::techclasslevel,
    'Kevin Murphy', 12, 5, true, '2026-04-01 09:00:00-04', '2026-04-20 09:00:00-04'),

(3, 'Smartphone 101',
    'Get comfortable with your smartphone. Covers basic navigation, downloading apps, taking photos, and adjusting accessibility settings. Bring your own device.',
    '2026-05-20 14:00:00', 'Meeting Room A', 'beginner'::techclasslevel,
    'Ashley Taylor', 10, 10, true, '2026-04-01 09:00:00-04', '2026-04-22 14:00:00-04'),

(4, 'Job Search Online',
    'Use the internet to find and apply for jobs. Covers Indeed, OhioMeansJobs, and LinkedIn basics. Includes help with uploading resumes and filling out online applications.',
    '2026-05-22 10:00:00', 'Computer Lab', 'beginner'::techclasslevel,
    'Kevin Murphy', 12, 7, true, '2026-04-01 09:00:00-04', '2026-04-20 09:00:00-04'),

(5, 'Video Calling',
    'Learn to make video calls with Zoom, FaceTime, and Google Meet. Practice joining meetings, using mute and camera controls, and screen sharing.',
    '2026-06-03 14:00:00', 'Meeting Room A', 'beginner'::techclasslevel,
    'Ashley Taylor', 10, 3, true, '2026-04-10 09:00:00-04', '2026-04-20 09:00:00-04'),

(6, 'Social Media Safety',
    'Understand privacy settings on Facebook, Instagram, and other platforms. Learn what to share, what not to share, and how to recognize misinformation.',
    '2026-06-10 10:00:00', 'Computer Lab', 'intermediate'::techclasslevel,
    'Kevin Murphy', 12, 2, true, '2026-04-10 09:00:00-04', '2026-04-20 09:00:00-04'),

(7, 'Using the Library Catalog',
    'Search for books, movies, and more using our online catalog. Learn to place holds, renew items, and manage your library account from home.',
    '2026-06-17 10:00:00', 'Computer Lab', 'beginner'::techclasslevel,
    'Stevie Leigh', 15, 0, true, '2026-04-15 09:00:00-04', '2026-04-20 09:00:00-04'),

(8, 'Intro to Google Docs',
    'Create and edit documents online with Google Docs. Covers typing, formatting, saving to Google Drive, and sharing documents with others.',
    '2026-06-24 10:00:00', 'Computer Lab', 'beginner'::techclasslevel,
    'Kevin Murphy', 12, 0, true, '2026-04-15 09:00:00-04', '2026-04-20 09:00:00-04');

SELECT setval('tech_classes_id_seq', 8);

-- ============================================================
-- SUPPORT TICKETS (10)
-- ============================================================
INSERT INTO support_tickets (id, ticket_number, name, email, phone, guide_title, step_number, total_steps,
    issue_description, contact_method, status, submitted_at, updated_at, resolved_at,
    assigned_to_id, internal_notes)
VALUES
(1, 'TK-2026-0001', 'Margaret Hoffman', 'mhoffman@email.com', '740-555-0142',
    'Getting Started with Email', 3, 8,
    'I followed the steps to set up my Gmail account but it keeps saying my password is wrong. I am sure I typed it correctly.',
    'visit'::supportticketcontactmethod, 'resolved'::supportticketstatus,
    '2026-02-28 10:30:00-05', '2026-03-01 09:00:00-05', '2026-03-01 09:15:00-05',
    11, 'Patron had caps lock on. Walked through password reset and wrote new password on card for her.'),

(2, 'TK-2026-0002', 'Robert Jenkins', 'rjenkins55@yahoo.com', NULL,
    NULL, NULL, NULL,
    'The computer in the reference area froze while I was typing my resume. I lost about 20 minutes of work. Can someone help me recover it?',
    'email'::supportticketcontactmethod, 'resolved'::supportticketstatus,
    '2026-03-05 14:15:00-05', '2026-03-06 10:00:00-05', '2026-03-06 11:30:00-05',
    11, 'Recovered autosave from LibreOffice temp directory. Patron emailed copy. Reminded about saving frequently.'),

(3, 'TK-2026-0003', 'Dorothy Price', 'dprice@gmail.com', '740-555-0198',
    NULL, NULL, NULL,
    'I need help downloading ebooks to my Kindle. The library website says we have free ebooks but I cannot figure out how to get them on my device.',
    'phone'::supportticketcontactmethod, 'resolved'::supportticketstatus,
    '2026-03-10 11:00:00-04', '2026-03-12 14:00:00-04', '2026-03-12 14:45:00-04',
    12, 'Walked patron through Libby app installation and connecting library card. Sent follow-up email with step-by-step screenshots.'),

(4, 'TK-2026-0004', 'James Whitfield', 'jwhitfield@hotmail.com', '740-555-0267',
    NULL, NULL, NULL,
    'My library card number is not working when I try to log into the catalog from home. I can look up books but it will not let me place holds.',
    'phone'::supportticketcontactmethod, 'resolved'::supportticketstatus,
    '2026-03-18 09:45:00-04', '2026-03-18 10:30:00-04', '2026-03-18 10:30:00-04',
    2, 'Card had expired. Renewed over the phone after verifying identity. Works now.'),

(5, 'TK-2026-0005', 'Linda Kowalski', 'lindak@gmail.com', NULL,
    'Printing from Your Phone', 2, 5,
    'I am trying to print a document from my iPhone but nothing happens when I press the print button on the library website. My phone is connected to the library WiFi.',
    'email'::supportticketcontactmethod, 'in_progress'::supportticketstatus,
    '2026-04-02 13:00:00-04', '2026-04-03 09:00:00-04', NULL,
    11, 'Responded asking for iOS version and browser. Suspect Safari popup blocker issue. Waiting for reply.'),

(6, 'TK-2026-0006', 'Harold Stevens', 'hstevens@aol.com', '740-555-0311',
    NULL, NULL, NULL,
    'The printer on the second floor ate my paper and I already paid for the print job. I need a refund for 5 pages.',
    'visit'::supportticketcontactmethod, 'resolved'::supportticketstatus,
    '2026-04-08 15:20:00-04', '2026-04-08 15:45:00-04', '2026-04-08 15:45:00-04',
    11, 'Paper jam confirmed. Cleared jam and processed $0.50 refund to patron account. Checked printer rollers.'),

(7, 'TK-2026-0007', 'Nancy Chen', 'nchen.ohio@gmail.com', NULL,
    NULL, NULL, NULL,
    'Can someone help me scan a document and email it to myself? I have some papers for my landlord that need to be sent today.',
    'visit'::supportticketcontactmethod, 'resolved'::supportticketstatus,
    '2026-04-10 10:15:00-04', '2026-04-10 10:30:00-04', '2026-04-10 10:45:00-04',
    12, 'Helped patron use the flatbed scanner at reference desk. Scanned 4 pages and emailed as PDF.'),

(8, 'TK-2026-0008', 'William Torres', 'wtorres@email.com', '740-555-0388',
    NULL, NULL, NULL,
    'I signed up for the Email Basics class but now I have a doctor appointment that day. Can I switch to a different date or get on the list for the next one?',
    'phone'::supportticketcontactmethod, 'open'::supportticketstatus,
    '2026-04-18 11:30:00-04', '2026-04-18 11:30:00-04', NULL,
    13, NULL),

(9, 'TK-2026-0009', 'Patricia Dunlap', 'pdunlap@yahoo.com', NULL,
    'Online Safety Guide', 5, 10,
    'The guide says to turn on two-factor authentication but I do not understand what that means. Is it something I need to buy? I do not want anyone getting into my bank account.',
    'email'::supportticketcontactmethod, 'open'::supportticketstatus,
    '2026-04-22 08:45:00-04', '2026-04-22 08:45:00-04', NULL,
    11, NULL),

(10, 'TK-2026-0010', 'Carl Brennan', 'cbrennan@gmail.com', '740-555-0455',
    NULL, NULL, NULL,
    'I cannot connect to the WiFi. My laptop sees the network but it just says "connected, no internet." I tried restarting it twice.',
    'visit'::supportticketcontactmethod, 'in_progress'::supportticketstatus,
    '2026-04-24 14:00:00-04', '2026-04-24 14:15:00-04', NULL,
    11, 'Patron laptop connecting to guest network but DNS not resolving. Checked AP status -- main floor AP 2 showing intermittent drops. Rebooted AP, monitoring.');

SELECT setval('support_tickets_id_seq', 10);

COMMIT;
