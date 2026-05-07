-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 34: Makerspace consumables/jobs/maintenance, equipment reservations/maintenance,
--           room amenities/equipment/usage stats
-- Depends on: 06_rooms_computers.sql (rooms 1-5), 18_equipment_makerspace.sql (equipment 1-8, resources 1-5)
-- Staff: Kevin Murphy (id=11) = IT, Jordan Lee (id=2), Alex Rivera (id=5)

BEGIN;

-- Reset sequences
ALTER SEQUENCE makerspace_consumables_id_seq RESTART WITH 1;
ALTER SEQUENCE makerspace_consumable_usage_id_seq RESTART WITH 1;
ALTER SEQUENCE makerspace_reservations_id_seq RESTART WITH 1;
ALTER SEQUENCE makerspace_jobs_id_seq RESTART WITH 1;
ALTER SEQUENCE makerspace_maintenance_id_seq RESTART WITH 1;
ALTER SEQUENCE equipment_reservations_id_seq RESTART WITH 1;
ALTER SEQUENCE equipment_maintenance_id_seq RESTART WITH 1;
ALTER SEQUENCE room_amenities_id_seq RESTART WITH 1;
ALTER SEQUENCE room_equipment_id_seq RESTART WITH 1;
ALTER SEQUENCE room_usage_stats_id_seq RESTART WITH 1;

-- Clean existing data (child tables first)
DELETE FROM makerspace_consumable_usage;
DELETE FROM makerspace_consumables;
DELETE FROM makerspace_reservations;
DELETE FROM makerspace_jobs;
DELETE FROM makerspace_maintenance;
DELETE FROM equipment_reservations;
DELETE FROM equipment_maintenance;
DELETE FROM room_amenities;
DELETE FROM room_equipment;
DELETE FROM room_usage_stats;

-- ============================================================================
-- MAKERSPACE CONSUMABLES (8)
-- ============================================================================

INSERT INTO makerspace_consumables (id, name, description, sku, category, material_type, color, diameter_mm, unit, quantity_in_stock, reorder_threshold, reorder_quantity, cost_per_unit, price_per_unit, supplier_name, supplier_sku, last_order_date, compatible_resources, is_active) VALUES
(1, 'PLA Filament - White',
 'Hatchbox PLA 1.75mm white filament. General-purpose 3D printing material.',
 'CON-PLA-WHT', 'filament', 'PLA', 'White', 1.75,
 'grams'::consumableunit, 1800.00, 500.00, 2000.00, 0.0300, 0.0000,
 'Hatchbox', 'HB-PLA-WHT-1KG', '2026-03-01', 'Prusa Mini+ 3D Printer', true),

(2, 'PETG Filament - Black',
 'Hatchbox PETG 1.75mm black filament. Heat-resistant, good for functional parts.',
 'CON-PETG-BLK', 'filament', 'PETG', 'Black', 1.75,
 'grams'::consumableunit, 1200.00, 500.00, 2000.00, 0.0350, 0.0000,
 'Hatchbox', 'HB-PETG-BLK-1KG', '2026-02-15', 'Prusa Mini+ 3D Printer', true),

(3, 'Adhesive Vinyl Sheets - Assorted',
 'Cricut premium vinyl sheets, assorted colors. 12x12 inch sheets for craft projects.',
 'CON-VNL-ASST', 'vinyl', 'vinyl', 'Assorted', NULL,
 'sheets'::consumableunit, 45.00, 15.00, 50.00, 0.8500, 0.5000,
 'Cricut', 'CR-VNL-ASST-50', '2026-03-10', 'Cricut Maker 3', true),

(4, 'Laser Cutter Acrylic - Clear',
 'Cast acrylic sheets 12x12x1/8 inch. Safe for laser cutting and engraving.',
 'CON-ACR-CLR', 'acrylic', 'acrylic', 'Clear', NULL,
 'sheets'::consumableunit, 18.00, 5.00, 20.00, 3.5000, 2.0000,
 'Inventables', 'INV-ACR-CLR-12', '2026-01-20', 'Glowforge Basic Laser Cutter', true),

(5, 'Sewing Thread - Assorted',
 'Gutermann polyester sewing thread, 12-spool assorted color set.',
 'CON-THR-ASST', 'thread', 'polyester', 'Assorted', NULL,
 'pieces'::consumableunit, 24.00, 6.00, 12.00, 3.2500, 0.0000,
 'Gutermann', 'GT-POLY-12PK', '2026-02-01', 'Brother CS7000X Sewing Machine', true),

(6, 'Cotton Fabric - Quilting Weight',
 'Fat quarter bundles, assorted prints. Pre-washed quilting cotton for sewing projects.',
 'CON-FAB-QW', 'fabric', 'cotton', 'Assorted', NULL,
 'pieces'::consumableunit, 30.00, 10.00, 20.00, 2.5000, 1.0000,
 'Missouri Star Quilt Co', 'MSQC-FQ-ASST', '2026-03-05', 'Brother CS7000X Sewing Machine', true),

(7, 'Button Making Supplies Kit',
 '1-inch button blanks, mylar covers, and pin backs. For the button press.',
 'CON-BTN-1IN', 'button supplies', 'metal/mylar', NULL, NULL,
 'pieces'::consumableunit, 150.00, 50.00, 200.00, 0.1500, 0.0000,
 'American Button Machines', 'ABM-1IN-KIT', '2026-01-15', NULL, true),

(8, 'Laminating Pouches - Letter Size',
 'Scotch thermal laminating pouches, 8.5x11 inch, 3 mil thickness.',
 'CON-LAM-LTR', 'laminating', 'polyester/adhesive', NULL, NULL,
 'pieces'::consumableunit, 85.00, 25.00, 100.00, 0.1200, 0.0000,
 'Scotch', '3M-LAM-TP3854', '2026-02-20', NULL, true);

SELECT setval('makerspace_consumables_id_seq', 8);

-- ============================================================================
-- MAKERSPACE RESERVATIONS (6)
-- ============================================================================

INSERT INTO makerspace_reservations (id, user_id, resource_id, status, start_time, end_time, checked_in_at, checked_out_at, project_name, project_description, estimated_cost, actual_cost, consumables_cost, payment_status, payment_id, approved_by_id, approved_at, cancelled_at, cancelled_by_id, cancellation_reason, notes, staff_notes, reminder_sent_at) VALUES

-- 1: Patron 25 on 3D printer (completed)
(1, 25, 1, 'completed'::reservationstatus,
 '2026-03-20 10:00:00-04', '2026-03-20 14:00:00-04',
 '2026-03-20 09:55:00-04', '2026-03-20 13:45:00-04',
 'Custom phone stand', 'Printing a phone stand designed in Tinkercad for personal use.',
 0.00, 0.00, 1.20, 'waived'::makerspacepaystatus, NULL,
 2, '2026-03-19 10:00:00-04', NULL, NULL, NULL,
 NULL, NULL, '2026-03-19 18:00:00-04'),

-- 2: Patron 30 on laser cutter (completed)
(2, 30, 2, 'completed'::reservationstatus,
 '2026-04-02 10:00:00-04', '2026-04-02 12:00:00-04',
 '2026-04-02 10:05:00-04', '2026-04-02 11:50:00-04',
 'Library bookmark gifts', 'Laser-engraved wooden bookmarks for Friends of the Library fundraiser.',
 10.00, 10.00, 7.00, 'paid'::makerspacepaystatus, NULL,
 5, '2026-04-01 09:00:00-04', NULL, NULL, NULL,
 'Making 20 bookmarks for the spring book sale.', NULL, '2026-04-01 18:00:00-04'),

-- 3: Patron 45 on 3D printer (confirmed, upcoming)
(3, 45, 1, 'confirmed'::reservationstatus,
 '2026-04-28 13:00:00-04', '2026-04-28 16:00:00-04',
 NULL, NULL,
 'Replacement cabinet knobs', 'Printing custom cabinet knobs to match discontinued hardware.',
 0.00, NULL, 0.00, 'waived'::makerspacepaystatus, NULL,
 2, '2026-04-24 11:00:00-04', NULL, NULL, NULL,
 'Patron has STL file ready from Thingiverse.', NULL, NULL),

-- 4: Patron 55 on laser cutter (confirmed, upcoming)
(4, 55, 2, 'confirmed'::reservationstatus,
 '2026-04-30 10:00:00-04', '2026-04-30 13:00:00-04',
 NULL, NULL,
 'Wedding signage', 'Cutting acrylic table numbers and a welcome sign for a wedding.',
 15.00, NULL, 0.00, 'pending'::makerspacepaystatus, NULL,
 5, '2026-04-25 14:00:00-04', NULL, NULL, NULL,
 NULL, 'Patron is certified. Double-check ventilation before session.', NULL),

-- 5: Patron 60 on Cricut (completed)
(5, 60, 3, 'completed'::reservationstatus,
 '2026-04-10 14:00:00-04', '2026-04-10 16:00:00-04',
 '2026-04-10 14:00:00-04', '2026-04-10 15:40:00-04',
 'Fundraiser stickers', 'Vinyl stickers for the 4-H club fundraiser at the county fair.',
 0.00, 0.00, 4.25, 'waived'::makerspacepaystatus, NULL,
 2, '2026-04-09 09:00:00-04', NULL, NULL, NULL,
 NULL, NULL, '2026-04-09 18:00:00-04'),

-- 6: Patron 40 on sewing machine (cancelled)
(6, 40, 4, 'cancelled'::reservationstatus,
 '2026-04-15 10:00:00-04', '2026-04-15 14:00:00-04',
 NULL, NULL,
 'Tote bag project', 'Sewing a canvas tote bag for farmers market.',
 0.00, NULL, 0.00, 'waived'::makerspacepaystatus, NULL,
 NULL, NULL, '2026-04-14 08:30:00-04', 40, 'Schedule conflict -- will rebook.',
 NULL, NULL, NULL);

SELECT setval('makerspace_reservations_id_seq', 6);

-- ============================================================================
-- MAKERSPACE JOBS (8)
-- ============================================================================

INSERT INTO makerspace_jobs (id, job_number, user_id, resource_id, status, priority, queue_position, project_name, project_description, file_name, file_path, file_size_bytes, file_format, material_type, material_color, infill_percentage, layer_height, supports_needed, estimated_print_time_minutes, estimated_material_grams, actual_print_time_minutes, actual_material_grams, estimated_cost, actual_cost, material_cost, machine_time_cost, payment_status, payment_id, reviewed_by_id, reviewed_at, review_notes, rejection_reason, started_at, completed_at, failed_at, failure_reason, ready_for_pickup_at, pickup_notified_at, picked_up_at, picked_up_by_id, contact_email, contact_phone, notes, staff_notes) VALUES

-- 1: Completed 3D print job
(1, 'MK-2026-001', 25, 1, 'picked_up'::jobstatus, 'normal'::jobpriority, NULL,
 'Custom phone stand', 'Adjustable phone stand for desk use.',
 'phone_stand_v2.stl', '/uploads/makerspace/phone_stand_v2.stl', 245000, 'STL',
 'PLA', 'White', 20, 0.20, false,
 95, 38.00, 102, 40.50,
 0.00, 0.00, 0.00, 0.00, 'waived'::makerspacepaystatus, NULL,
 2, '2026-03-19 09:00:00-04', 'Good design, no issues.', NULL,
 '2026-03-20 10:15:00-04', '2026-03-20 11:57:00-04', NULL, NULL,
 '2026-03-20 12:00:00-04', '2026-03-20 12:05:00-04', '2026-03-20 13:45:00-04', 25,
 NULL, NULL, NULL, NULL),

-- 2: Completed 3D print job
(2, 'MK-2026-002', 30, 1, 'picked_up'::jobstatus, 'normal'::jobpriority, NULL,
 'Cookie cutter set', 'Ohio-shaped cookie cutter and L30 logo cutter for library bake sale.',
 'ohio_cookie_cutter.stl', '/uploads/makerspace/ohio_cookie_cutter.stl', 182000, 'STL',
 'PETG', 'Black', 15, 0.20, false,
 45, 22.00, 48, 23.10,
 0.00, 0.00, 0.00, 0.00, 'waived'::makerspacepaystatus, NULL,
 2, '2026-03-25 10:00:00-04', 'Food-safe PETG requested. Good to go.', NULL,
 '2026-03-26 10:00:00-04', '2026-03-26 10:48:00-04', NULL, NULL,
 '2026-03-26 11:00:00-04', '2026-03-26 11:10:00-04', '2026-03-26 15:30:00-04', 30,
 NULL, NULL, 'Used PETG for food safety.', NULL),

-- 3: Completed laser cut job
(3, 'MK-2026-003', 55, 2, 'picked_up'::jobstatus, 'normal'::jobpriority, NULL,
 'Engraved coasters', 'Set of 4 wooden coasters with Schitt Creek landmark designs.',
 'coasters_landmarks.svg', '/uploads/makerspace/coasters_landmarks.svg', 95000, 'SVG',
 'Wood', NULL, NULL, NULL, false,
 NULL, NULL, NULL, NULL,
 10.00, 10.00, 3.50, 6.50, 'paid'::makerspacepaystatus, NULL,
 5, '2026-04-05 09:00:00-04', 'Nice designs. Approved.', NULL,
 '2026-04-06 10:00:00-04', '2026-04-06 10:35:00-04', NULL, NULL,
 '2026-04-06 10:40:00-04', '2026-04-06 10:45:00-04', '2026-04-07 14:00:00-04', 55,
 NULL, NULL, NULL, NULL),

-- 4: Failed 3D print job (re-queued as job 5)
(4, 'MK-2026-004', 60, 1, 'failed'::jobstatus, 'normal'::jobpriority, NULL,
 'Desk organizer', 'Multi-compartment desk organizer for pens and supplies.',
 'desk_organizer.3mf', '/uploads/makerspace/desk_organizer.3mf', 310000, '3MF',
 'PLA', 'White', 25, 0.20, true,
 180, 85.00, NULL, NULL,
 0.00, 0.00, 0.00, 0.00, 'waived'::makerspacepaystatus, NULL,
 2, '2026-04-08 11:00:00-04', 'Large print. Watch for adhesion.', NULL,
 '2026-04-09 10:00:00-04', NULL, '2026-04-09 11:15:00-04',
 'Print detached from bed at layer 22. Bed adhesion failure.',
 NULL, NULL, NULL, NULL,
 NULL, NULL, NULL, 'Need to re-level bed before retry.'),

-- 5: Re-queued print of failed job 4 (completed)
(5, 'MK-2026-005', 60, 1, 'picked_up'::jobstatus, 'high'::jobpriority, NULL,
 'Desk organizer (retry)', 'Re-print of MK-2026-004 after bed adhesion fix.',
 'desk_organizer.3mf', '/uploads/makerspace/desk_organizer.3mf', 310000, '3MF',
 'PLA', 'White', 25, 0.20, true,
 180, 85.00, 192, 88.20,
 0.00, 0.00, 0.00, 0.00, 'waived'::makerspacepaystatus, NULL,
 2, '2026-04-10 08:00:00-04', 'Re-leveled bed. Glue stick applied. Should be fine.', NULL,
 '2026-04-10 10:00:00-04', '2026-04-10 13:12:00-04', NULL, NULL,
 '2026-04-10 13:15:00-04', '2026-04-10 13:20:00-04', '2026-04-11 10:00:00-04', 60,
 NULL, NULL, 'Retry of MK-2026-004.', 'Applied glue stick for adhesion. Print successful.'),

-- 6: In progress 3D print
(6, 'MK-2026-006', 45, 1, 'in_progress'::jobstatus, 'normal'::jobpriority, NULL,
 'Plant pot with drainage', 'Self-watering plant pot for office desk.',
 'plant_pot_self_water.stl', '/uploads/makerspace/plant_pot_self_water.stl', 198000, 'STL',
 'PETG', 'Black', 20, 0.20, false,
 120, 55.00, NULL, NULL,
 0.00, 0.00, 0.00, 0.00, 'waived'::makerspacepaystatus, NULL,
 2, '2026-04-24 14:00:00-04', 'Looks good. Queue it up.', NULL,
 '2026-04-25 10:00:00-04', NULL, NULL, NULL,
 NULL, NULL, NULL, NULL,
 NULL, NULL, 'Currently printing. ETA 2 hours.', NULL),

-- 7: Queued laser cut job
(7, 'MK-2026-007', 30, 2, 'queued'::jobstatus, 'normal'::jobpriority, 1,
 'Garden plant markers', 'Laser-cut wooden plant markers with herb names for community garden.',
 'herb_markers.svg', '/uploads/makerspace/herb_markers.svg', 72000, 'SVG',
 'Wood', NULL, NULL, NULL, false,
 NULL, NULL, NULL, NULL,
 5.00, NULL, 2.00, 3.00, 'paid'::makerspacepaystatus, NULL,
 5, '2026-04-24 16:00:00-04', 'Simple cut job. Approved.', NULL,
 NULL, NULL, NULL, NULL,
 NULL, NULL, NULL, NULL,
 NULL, NULL, 'Waiting for 3D printer job to finish, then laser cutter available.', NULL),

-- 8: Submitted, pending review
(8, 'MK-2026-008', 32, 1, 'pending_review'::jobstatus, 'normal'::jobpriority, NULL,
 'Replacement knob for vintage radio', 'Volume knob for a 1960s Zenith table radio. Patron measured the original.',
 'radio_knob_zenith.stl', '/uploads/makerspace/radio_knob_zenith.stl', 45000, 'STL',
 'PLA', 'White', 30, 0.12, false,
 35, 8.00, NULL, NULL,
 0.00, 0.00, 0.00, 0.00, 'waived'::makerspacepaystatus, NULL,
 NULL, NULL, NULL, NULL,
 NULL, NULL, NULL, NULL,
 NULL, NULL, NULL, NULL,
 NULL, NULL, 'Patron submitted file via email. Small but detailed print.', NULL);

SELECT setval('makerspace_jobs_id_seq', 8);

-- ============================================================================
-- MAKERSPACE CONSUMABLE USAGE (10)
-- ============================================================================

INSERT INTO makerspace_consumable_usage (id, consumable_id, job_id, reservation_id, resource_id, quantity_used, cost, recorded_by_id) VALUES
-- Job 1: phone stand used PLA
(1, 1, 1, NULL, 1, 40.50, 1.22, 2),
-- Job 2: cookie cutters used PETG
(2, 2, 2, NULL, 1, 23.10, 0.81, 2),
-- Job 3: coasters on laser cutter, used acrylic test piece
(3, 4, 3, NULL, 2, 1.00, 3.50, 5),
-- Job 4: failed print wasted PLA
(4, 1, 4, NULL, 1, 18.00, 0.54, 2),
-- Job 5: desk organizer retry used PLA
(5, 1, 5, NULL, 1, 88.20, 2.65, 2),
-- Reservation 5: Cricut vinyl stickers
(6, 3, NULL, 5, 3, 10.00, 8.50, 2),
-- Sewing room general usage -- thread
(7, 5, NULL, NULL, 4, 2.00, 6.50, 5),
-- Sewing room general usage -- fabric
(8, 6, NULL, NULL, 4, 4.00, 10.00, 5),
-- Button supplies used at teen craft program
(9, 7, NULL, NULL, NULL, 25.00, 3.75, 2),
-- Laminating pouches for patron flyers
(10, 8, NULL, NULL, NULL, 12.00, 1.44, 5);

SELECT setval('makerspace_consumable_usage_id_seq', 10);

-- ============================================================================
-- MAKERSPACE MAINTENANCE (4)
-- ============================================================================

INSERT INTO makerspace_maintenance (id, resource_id, maintenance_type, status, scheduled_date, scheduled_by_id, title, description, checklist, started_at, completed_at, performed_by_id, findings, parts_replaced, parts_cost, labor_hours, next_maintenance_date, notes) VALUES

-- 1: 3D printer monthly cleaning (completed)
(1, 1, 'cleaning'::maintenancetype, 'completed'::maintenancestatus,
 '2026-04-01', 11,
 'Prusa Mini+ monthly cleaning',
 'Monthly cleaning and inspection of 3D printer per maintenance schedule.',
 'Clean nozzle, check belt tension, lubricate rods, inspect wiring, test bed leveling',
 '2026-04-01 09:00:00-04', '2026-04-01 10:30:00-04', 11,
 'Nozzle had minor buildup. Belt tension good. All rods lubricated.',
 NULL, 0.00, 1.50, '2026-05-01',
 'Printer running well after cleaning.'),

-- 2: Laser cutter ventilation check (completed)
(2, 2, 'preventive'::maintenancetype, 'completed'::maintenancestatus,
 '2026-04-10', 11,
 'Glowforge ventilation and lens cleaning',
 'Quarterly inspection of exhaust system and lens cleaning.',
 'Clean lens, inspect mirror, check exhaust hose, test ventilation fan, clean crumb tray',
 '2026-04-10 09:00:00-04', '2026-04-10 10:00:00-04', 11,
 'Exhaust hose had minor dust buildup. Lens clean. Fan operating normally.',
 NULL, 0.00, 1.00, '2026-07-10',
 NULL),

-- 3: Sewing machine corrective maintenance (completed)
(3, 4, 'corrective'::maintenancetype, 'completed'::maintenancestatus,
 '2026-03-18', 11,
 'Brother sewing machine tension repair',
 'Thread tension inconsistent. Upper thread breaking during use.',
 'Check tension discs, clean bobbin area, re-thread, test with scrap fabric',
 '2026-03-18 13:00:00-04', '2026-03-18 14:30:00-04', 11,
 'Lint packed in tension discs. Cleaned and re-calibrated. Test stitches normal.',
 NULL, 0.00, 1.50, NULL,
 'Patron reported issue during reservation. Fixed same day.'),

-- 4: Soldering station calibration (scheduled, upcoming)
(4, 5, 'calibration'::maintenancetype, 'scheduled'::maintenancestatus,
 '2026-05-05', 11,
 'Hakko soldering station temperature calibration',
 'Semi-annual temperature calibration and tip inspection.',
 'Check temperature accuracy at 350F/400F/450F, inspect tips, clean station, test ESD grounding',
 NULL, NULL, NULL,
 NULL, NULL, 0.00, 0.00, '2026-11-05',
 'Last calibrated November 2025. Due for 6-month check.');

SELECT setval('makerspace_maintenance_id_seq', 4);

-- ============================================================================
-- EQUIPMENT RESERVATIONS (6)
-- ============================================================================

INSERT INTO equipment_reservations (id, equipment_id, user_id, status, start_date, end_date, position, notified_at, pickup_deadline, purpose, confirmed_by_id, confirmed_at, cancelled_at, cancelled_by_id, cancellation_reason, notes) VALUES

-- 1: Chromebook #2 reserved by patron 28 (confirmed, upcoming)
(1, 2, 28, 'confirmed', '2026-04-28', '2026-05-12', 1,
 '2026-04-24 10:00:00-04', '2026-04-28 17:00:00-04',
 'Online GED study course through Ohio Means Jobs.',
 3, '2026-04-24 10:05:00-04', NULL, NULL, NULL,
 'Patron completing GED coursework. Second checkout.'),

-- 2: Projector reserved by patron 100 (confirmed, upcoming)
(2, 3, 100, 'confirmed', '2026-05-03', '2026-05-04', 1,
 '2026-04-22 14:00:00-04', '2026-05-03 12:00:00-04',
 'Presentation for Schitt Creek Garden Club monthly meeting.',
 5, '2026-04-22 14:10:00-04', NULL, NULL, NULL,
 'Garden club meets in Community Room. Will need HDMI cable.'),

-- 3: WiFi Hotspot #2 reserved by patron 72 (confirmed, upcoming)
(3, 5, 72, 'confirmed', '2026-04-29', '2026-05-20', 1,
 '2026-04-23 11:00:00-04', '2026-04-29 17:00:00-04',
 'Remote work -- home internet outage while provider switches service.',
 3, '2026-04-23 11:15:00-04', NULL, NULL, NULL,
 NULL),

-- 4: Metal detector reserved by patron 48 (pending)
(4, 7, 48, 'pending', '2026-05-10', '2026-05-17', 1,
 NULL, NULL,
 'Family activity -- treasure hunt at the county park.',
 NULL, NULL, NULL, NULL, NULL,
 NULL),

-- 5: Chromebook #1 waitlisted by patron 65 (pending, waiting for return)
(5, 1, 65, 'pending', '2026-05-03', '2026-05-17', 2,
 NULL, NULL,
 'Job applications and resume building.',
 NULL, NULL, NULL, NULL, NULL,
 'Waitlisted behind current checkout. Will notify when available.'),

-- 6: Kill-A-Watt reserved and cancelled
(6, 8, 80, 'cancelled', '2026-04-20', '2026-05-04', 1,
 '2026-04-18 09:00:00-04', '2026-04-20 17:00:00-04',
 'Home energy audit before summer.',
 3, '2026-04-18 09:05:00-04',
 '2026-04-19 12:00:00-04', 80, 'Bought my own meter at the hardware store.',
 NULL);

SELECT setval('equipment_reservations_id_seq', 6);

-- ============================================================================
-- EQUIPMENT MAINTENANCE (4)
-- ============================================================================

INSERT INTO equipment_maintenance (id, equipment_id, maintenance_type, status, description, issues_found, work_performed, scheduled_date, started_at, completed_at, condition_before, condition_after, parts_cost, labor_cost, external_vendor, vendor_invoice, performed_by_id, requires_followup, followup_notes, followup_date) VALUES

-- 1: Chromebook #2 cleanup after return (completed)
(1, 2, 'preventive', 'completed',
 'Standard post-return cleaning and reset for Chromebook #2.',
 'Minor scuff on lid. No functional issues.',
 'Factory reset, cleaned screen and keyboard, checked charger cable, updated ChromeOS.',
 '2026-04-08', '2026-04-08 09:00:00-04', '2026-04-08 09:45:00-04',
 'good', 'good', 0.00, 0.00, NULL, NULL, 11, false, NULL, NULL),

-- 2: Hotspot #1 battery check (completed)
(2, 4, 'preventive', 'completed',
 'Quarterly battery health check and firmware update for hotspot #1.',
 'Battery health at 94%. Firmware was one version behind.',
 'Updated firmware to latest version. Battery calibration cycle. Cleaned contacts.',
 '2026-03-15', '2026-03-15 10:00:00-04', '2026-03-15 10:30:00-04',
 'good', 'good', 0.00, 0.00, NULL, NULL, 11, false, NULL, NULL),

-- 3: Projector bulb hours check (completed)
(3, 3, 'preventive', 'completed',
 'Annual projector inspection. Check bulb hours, clean filter, test all inputs.',
 'Bulb at 1,240 hours out of 10,000 rated. Filter slightly dusty.',
 'Cleaned air filter. Tested HDMI and VGA inputs. Cleaned lens. Updated bulb hour log.',
 '2026-03-01', '2026-03-01 14:00:00-05', '2026-03-01 14:45:00-05',
 'good', 'good', 0.00, 0.00, NULL, NULL, 11, false, NULL, NULL),

-- 4: Telescope collimation (scheduled, upcoming)
(4, 6, 'corrective', 'scheduled',
 'Patron reported stars looked slightly fuzzy. Needs collimation check when returned.',
 NULL, NULL,
 '2026-04-28', NULL, NULL,
 NULL, NULL, 0.00, 0.00, NULL, NULL, NULL, true,
 'Wait for patron 50 to return telescope on 4/27. Check collimation and clean optics.',
 '2026-04-28');

SELECT setval('equipment_maintenance_id_seq', 4);

-- ============================================================================
-- ROOM AMENITIES (6)
-- ============================================================================

INSERT INTO room_amenities (id, room_id, name, description, is_available) VALUES
(1, 1, 'Whiteboard', 'Wall-mounted 4x3 foot dry-erase whiteboard with markers and eraser.', true),
(2, 2, 'Whiteboard', 'Wall-mounted 4x3 foot dry-erase whiteboard with markers and eraser.', true),
(3, 3, 'Projector and Screen', 'Ceiling-mounted Epson projector with 120-inch motorized screen. HDMI input at podium.', true),
(4, 3, 'AV System', 'Ceiling speakers, wireless microphone, and podium mic. Volume controls on wall panel.', true),
(5, 3, 'Phone (Conference)', 'Polycom conference phone for dial-in participants. Local calls only.', true),
(6, 4, 'Whiteboard', 'Wall-mounted 6x4 foot dry-erase whiteboard.', true);

SELECT setval('room_amenities_id_seq', 6);

-- ============================================================================
-- ROOM EQUIPMENT (8)
-- ============================================================================

INSERT INTO room_equipment (id, name, description, equipment_code, total_quantity, is_active, requires_staff_setup, setup_instructions) VALUES
(1, 'Folding Tables (6ft)', 'Rectangular folding tables for Community Room events.', 'RE-TBLF-6FT', 12, true, false,
 'Tables stored in closet behind stage. Wipe down after use.'),
(2, 'Folding Chairs', 'Metal folding chairs for Community Room overflow seating.', 'RE-CHRF-MTL', 50, true, false,
 'Chairs on rolling rack in storage closet. Return to rack after use.'),
(3, 'Podium', 'Wooden podium with built-in microphone jack and reading light.', 'RE-PODM-001', 1, true, true,
 'Podium stored in AV closet. Staff must connect microphone cable and test before event.'),
(4, 'Portable Whiteboard', 'Rolling double-sided whiteboard for flexible room setups.', 'RE-WBPT-001', 2, true, false,
 'Stored in hallway alcove near Community Room. Lock wheels after positioning.'),
(5, 'Extension Cords (25ft)', 'Heavy-duty extension cords for events and programs.', 'RE-EXTC-25F', 4, true, false,
 'In AV closet, top shelf. Do not daisy chain. Return coiled after use.'),
(6, 'Easel', 'Adjustable aluminum easels for signage and displays.', 'RE-EASL-ALM', 3, true, false,
 'Stored flat behind folding tables in Community Room closet.'),
(7, 'Portable PA Speaker', 'Bluetooth portable PA speaker with wireless mic for outdoor events.', 'RE-SPKR-PA1', 1, true, true,
 'Charge overnight before use. Staff must test and set volume level before handing off.'),
(8, 'Projector Screen (Portable)', 'Tripod-mounted 80-inch portable projector screen for rooms without built-in screen.', 'RE-SCRN-P80', 1, true, true,
 'In AV closet. Staff must set up and adjust height. Handle screen surface with clean hands only.');

SELECT setval('room_equipment_id_seq', 8);

-- ============================================================================
-- ROOM USAGE STATS (12) -- Monthly stats, Nov 2025 through Feb 2026
-- ============================================================================

INSERT INTO room_usage_stats (id, room_id, date, total_reservations, completed_reservations, cancelled_reservations, no_show_count, total_hours_booked, total_attendees, hourly_usage) VALUES

-- Study Room A (id=1) -- small, 2-person room
(1,  1, '2025-11-01 00:00:00-04', 18, 16, 1, 1, 28, 30,
 '{"09": 2, "10": 3, "11": 2, "12": 1, "13": 3, "14": 2, "15": 3, "16": 2}'),
(2,  1, '2025-12-01 00:00:00-05', 14, 12, 1, 1, 22, 24,
 '{"09": 1, "10": 2, "11": 2, "12": 1, "13": 2, "14": 2, "15": 2, "16": 2}'),
(3,  1, '2026-01-01 00:00:00-05', 20, 18, 1, 1, 32, 34,
 '{"09": 2, "10": 3, "11": 3, "12": 2, "13": 3, "14": 3, "15": 3, "16": 1}'),
(4,  1, '2026-02-01 00:00:00-05', 16, 14, 1, 1, 24, 26,
 '{"09": 1, "10": 2, "11": 2, "12": 2, "13": 2, "14": 3, "15": 2, "16": 2}'),

-- Study Room B (id=2) -- 4-person room
(5,  2, '2025-11-01 00:00:00-04', 22, 20, 1, 1, 40, 65,
 '{"09": 2, "10": 3, "11": 3, "12": 2, "13": 4, "14": 3, "15": 3, "16": 2}'),
(6,  2, '2025-12-01 00:00:00-05', 16, 14, 2, 0, 30, 48,
 '{"09": 1, "10": 2, "11": 2, "12": 2, "13": 3, "14": 3, "15": 2, "16": 1}'),
(7,  2, '2026-01-01 00:00:00-05', 24, 22, 1, 1, 44, 72,
 '{"09": 3, "10": 3, "11": 3, "12": 2, "13": 4, "14": 4, "15": 3, "16": 2}'),
(8,  2, '2026-02-01 00:00:00-05', 20, 18, 1, 1, 36, 58,
 '{"09": 2, "10": 3, "11": 2, "12": 2, "13": 3, "14": 3, "15": 3, "16": 2}'),

-- Community Room (id=3) -- large, 50-person room
(9,  3, '2025-11-01 00:00:00-04', 8, 7, 1, 0, 22, 185,
 '{"09": 1, "10": 1, "13": 2, "14": 1, "17": 1, "18": 2}'),
(10, 3, '2025-12-01 00:00:00-05', 10, 9, 1, 0, 28, 240,
 '{"09": 1, "10": 2, "13": 2, "14": 1, "17": 2, "18": 2}'),
(11, 3, '2026-01-01 00:00:00-05', 6, 5, 1, 0, 18, 145,
 '{"09": 1, "10": 1, "13": 1, "14": 1, "17": 1, "18": 1}'),
(12, 3, '2026-02-01 00:00:00-05', 9, 8, 1, 0, 24, 210,
 '{"09": 1, "10": 1, "13": 2, "14": 1, "17": 2, "18": 2}');

SELECT setval('room_usage_stats_id_seq', 12);

COMMIT;
