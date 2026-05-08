-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 18: Equipment lending and makerspace
-- equipment (8), equipment_checkouts (5), makerspace_resources (5),
-- makerspace_certification_types (3), makerspace_certifications (10),
-- makerspace_workshops (4), makerspace_workshop_registrations (18)

BEGIN;

-- Reset sequences
ALTER SEQUENCE equipment_id_seq RESTART WITH 1;
ALTER SEQUENCE equipment_checkouts_id_seq RESTART WITH 1;
ALTER SEQUENCE equipment_reservations_id_seq RESTART WITH 1;
ALTER SEQUENCE makerspace_resources_id_seq RESTART WITH 1;
ALTER SEQUENCE makerspace_certification_types_id_seq RESTART WITH 1;
ALTER SEQUENCE makerspace_certifications_id_seq RESTART WITH 1;
ALTER SEQUENCE makerspace_reservations_id_seq RESTART WITH 1;
ALTER SEQUENCE makerspace_workshops_id_seq RESTART WITH 1;
ALTER SEQUENCE makerspace_workshop_registrations_id_seq RESTART WITH 1;

-- ============================================================
-- Equipment (8 items)
-- ============================================================

INSERT INTO equipment (id, name, description, equipment_type, serial_number, barcode, asset_tag, manufacturer, model, model_year, status, condition, requires_agreement, max_checkout_days, fine_per_day, max_renewals, deposit_required, deposit_amount, deposit_refundable, return_instructions, replacement_cost, purchase_price, purchase_date, location, home_location, included_accessories, notes, total_checkouts, is_high_demand, created_by_id) VALUES

-- 1: Chromebook laptop (checked out)
(1, 'Chromebook Laptop #1', 'HP Chromebook 14 for patron use. Pre-loaded with accessibility tools.', 'laptop', 'HP-CB14-2024-001', 'EQ-LAP-001', 'L30-EQ-001', 'HP', 'Chromebook 14 G7', 2024, 'checked_out', 'good', true, 14, 1.00, 1, false, NULL, false,
 'Power off. Return laptop, charger, and case to circulation desk.',
 350.00, 289.99, '2024-08-15', 'Checked out', 'Circulation Desk', 'Charger, carrying case', NULL, 12, true, 1),

-- 2: Chromebook laptop (available)
(2, 'Chromebook Laptop #2', 'HP Chromebook 14 for patron use. Pre-loaded with accessibility tools.', 'laptop', 'HP-CB14-2024-002', 'EQ-LAP-002', 'L30-EQ-002', 'HP', 'Chromebook 14 G7', 2024, 'available', 'good', true, 14, 1.00, 1, false, NULL, false,
 'Power off. Return laptop, charger, and case to circulation desk.',
 350.00, 289.99, '2024-08-15', 'Circulation Desk', 'Circulation Desk', 'Charger, carrying case', NULL, 8, true, 1),

-- 3: Projector (available)
(3, 'Portable Projector', 'Epson portable projector for meeting rooms and community events.', 'projector', 'EPS-PJ-2023-001', 'EQ-PRJ-001', 'L30-EQ-003', 'Epson', 'PowerLite X49', 2023, 'available', 'good', true, 3, 5.00, 0, true, 25.00, true,
 'Return projector, HDMI cable, power cable, and remote in padded case. Report any bulb issues.',
 650.00, 549.99, '2023-11-10', 'AV Closet', 'AV Closet', 'HDMI cable, power cable, remote, padded carrying case', NULL, 5, false, 1),

-- 4: WiFi Hotspot (checked out)
(4, 'WiFi Hotspot #1', 'T-Mobile 5G hotspot. Unlimited data plan for patron checkout.', 'hotspot', 'TM-HS-2024-001', 'EQ-HOT-001', 'L30-EQ-004', 'T-Mobile', 'Inseego 5G MiFi M2000', 2024, 'checked_out', 'good', true, 21, 1.00, 1, false, NULL, false,
 'Power off hotspot. Return device and charger to circulation desk.',
 200.00, 0.00, '2024-03-01', 'Checked out', 'Circulation Desk', 'USB-C charger, quick start guide', 'Monthly data plan billed to library.', 18, true, 1),

-- 5: WiFi Hotspot (available)
(5, 'WiFi Hotspot #2', 'T-Mobile 5G hotspot. Unlimited data plan for patron checkout.', 'hotspot', 'TM-HS-2024-002', 'EQ-HOT-002', 'L30-EQ-005', 'T-Mobile', 'Inseego 5G MiFi M2000', 2024, 'available', 'good', true, 21, 1.00, 1, false, NULL, false,
 'Power off hotspot. Return device and charger to circulation desk.',
 200.00, 0.00, '2024-03-01', 'Circulation Desk', 'Circulation Desk', 'USB-C charger, quick start guide', 'Monthly data plan billed to library.', 14, true, 1),

-- 6: Telescope (checked out)
(6, 'Library Telescope', 'Orion StarBlast 4.5 reflector telescope. Great for beginners.', 'telescope', 'ORN-SB45-2023-001', 'EQ-TEL-001', 'L30-EQ-006', 'Orion', 'StarBlast 4.5', 2023, 'checked_out', 'good', true, 7, 5.00, 0, true, 50.00, true,
 'Return telescope, eyepieces, and finder scope in original case. Handle with care -- optics are fragile.',
 300.00, 249.99, '2023-06-20', 'Checked out', 'Reference Desk', 'Two eyepieces, finder scope, star chart, carrying case', 'Part of the Library Telescope Program.', 9, false, 1),

-- 7: Metal Detector (available)
(7, 'Metal Detector', 'Garrett ACE 300 metal detector for patron checkout.', 'metal_detector', 'GAR-ACE300-2024-001', 'EQ-MET-001', 'L30-EQ-007', 'Garrett', 'ACE 300', 2024, 'available', 'excellent', true, 7, 2.00, 1, false, NULL, false,
 'Clean off any dirt. Return detector, headphones, and carry bag to circulation desk.',
 250.00, 229.99, '2024-05-10', 'Storage Room B', 'Storage Room B', 'Headphones, carry bag, getting started guide', NULL, 3, false, 1),

-- 8: Kill-A-Watt Meter (available)
(8, 'Kill-A-Watt Electricity Monitor', 'P3 Kill A Watt EZ meter. Monitor energy usage of household appliances.', 'meter', 'P3-KAW-2024-001', 'EQ-KAW-001', 'L30-EQ-008', 'P3 International', 'Kill A Watt EZ P4460', 2024, 'available', 'excellent', false, 14, 0.50, 2, false, NULL, false,
 'Return meter and instruction card to circulation desk.',
 35.00, 29.99, '2024-01-15', 'Circulation Desk', 'Circulation Desk', 'Instruction card', 'Popular for energy audits. No agreement needed.', 6, false, 1);


-- ============================================================
-- Equipment Checkouts (5: 3 active, 2 returned)
-- ============================================================

INSERT INTO equipment_checkouts (id, equipment_id, user_id, status, checked_out_at, due_date, returned_at, renewal_count, condition_at_checkout, condition_at_return, checkout_notes, return_notes, checked_out_by_id, returned_to_id, fine_amount, fine_paid, deposit_amount, deposit_collected, deposit_refunded) VALUES

-- 1: Chromebook #1 checked out to patron 20 (active)
(1, 1, 20, 'active'::equipment_checkout_status_enum,
 '2026-04-18 10:30:00-04', '2026-05-02 17:00:00-04', NULL,
 0, 'good', NULL, 'Patron needs laptop for online job applications.', NULL,
 3, NULL, 0.00, false, 0.00, false, false),

-- 2: Hotspot #1 checked out to patron 35 (active)
(2, 4, 35, 'active'::equipment_checkout_status_enum,
 '2026-04-10 14:15:00-04', '2026-05-01 17:00:00-04', NULL,
 0, 'good', NULL, 'No internet at home -- needs for remote work.', NULL,
 5, NULL, 0.00, false, 0.00, false, false),

-- 3: Telescope checked out to patron 50 (active)
(3, 6, 50, 'active'::equipment_checkout_status_enum,
 '2026-04-20 11:00:00-04', '2026-04-27 17:00:00-04', NULL,
 0, 'good', NULL, 'First time borrower. Showed patron how to set up.', NULL,
 2, NULL, 0.00, false, 50.00, true, false),

-- 4: Chromebook #2 returned by patron 42 (returned)
(4, 2, 42, 'returned'::equipment_checkout_status_enum,
 '2026-03-25 09:45:00-04', '2026-04-08 17:00:00-04', '2026-04-07 16:30:00-04',
 0, 'good', 'good', 'GED study prep.', 'Returned on time, good condition.',
 3, 5, 0.00, false, 0.00, false, false),

-- 5: Kill-A-Watt returned by patron 68 (returned)
(5, 8, 68, 'returned'::equipment_checkout_status_enum,
 '2026-03-15 13:00:00-04', '2026-03-29 17:00:00-04', '2026-03-28 10:00:00-04',
 0, 'excellent', 'excellent', 'Energy audit for home.', 'Returned clean, works great.',
 2, 3, 0.00, false, 0.00, false, false);


-- ============================================================
-- Makerspace Certification Types (3)
-- ============================================================

INSERT INTO makerspace_certification_types (id, name, description, training_duration_hours, requires_safety_quiz, passing_score, validity_months, renewal_training_hours, certification_fee, renewal_fee, prerequisites, is_active) VALUES

(1, '3D Printer Certification',
 'Required to use the Prusa Mini 3D printer independently. Covers bed leveling, filament loading, slicer software basics, and safety protocols.',
 2.00, true, 80, 12, 1.00, 0.00, 0.00, NULL, true),

(2, 'Laser Cutter Certification',
 'Required to operate the laser cutter. Covers material safety, ventilation, focus adjustment, and emergency procedures.',
 3.00, true, 85, 12, 1.50, 0.00, 0.00, NULL, true),

(3, 'Soldering Certification',
 'Required to use the soldering station independently. Covers iron safety, fume extraction, proper technique, and cleanup.',
 1.50, true, 75, 24, 0.50, 0.00, 0.00, NULL, true);


-- ============================================================
-- Makerspace Resources (5)
-- ============================================================

INSERT INTO makerspace_resources (id, name, description, resource_type, location, asset_tag, serial_number, manufacturer, model, status, requires_certification, certification_type_id, minimum_age, hourly_cost, setup_fee, max_reservation_hours, min_reservation_hours, advance_booking_days, buffer_minutes, available_from, available_until, available_days, specifications, build_volume_x, build_volume_y, build_volume_z, supported_materials, supported_file_formats, total_reservations, total_hours_used, total_revenue, last_maintenance_date, next_maintenance_date, maintenance_interval_days, is_active, created_by_id) VALUES

-- 1: 3D Printer
(1, 'Prusa Mini+ 3D Printer', 'Compact FDM 3D printer. Great for prototyping and small projects. PLA filament provided.',
 'printer_3d'::resourcetype, 'Makerspace Room A', 'L30-MK-001', 'PM-2024-0847', 'Prusa Research', 'Mini+',
 'available'::resourcestatus, true, 1, 14, 0.00, 0.00, 4, 1, 14, 15,
 '10:00', '18:00', '{1,2,3,4,5,6}',
 'Build volume 180x180x180mm, heated bed, auto bed leveling',
 180, 180, 180, 'PLA, PETG', 'STL, 3MF, OBJ',
 42, 126.00, 0.00, '2026-04-01', '2026-05-01', 30, true, 1),

-- 2: Laser Cutter
(2, 'Glowforge Basic Laser Cutter', 'CO2 laser cutter/engraver for wood, acrylic, leather, and more.',
 'laser_cutter'::resourcetype, 'Makerspace Room A', 'L30-MK-002', 'GF-2024-3291', 'Glowforge', 'Basic',
 'available'::resourcestatus, true, 2, 16, 5.00, 0.00, 3, 1, 14, 30,
 '10:00', '17:00', '{1,2,3,4,5}',
 'Cutting area 19.5x11 inches, 40W CO2 laser, camera alignment',
 NULL, NULL, NULL, 'Wood, acrylic, leather, cardboard, fabric', 'SVG, PNG, PDF',
 28, 56.00, 280.00, '2026-04-10', '2026-05-10', 30, true, 1),

-- 3: Cricut
(3, 'Cricut Maker 3', 'Versatile cutting machine for vinyl, paper, fabric, and more. No certification required.',
 'vinyl_cutter'::resourcetype, 'Makerspace Room B', 'L30-MK-003', 'CR-2024-1155', 'Cricut', 'Maker 3',
 'available'::resourcestatus, false, NULL, 12, 0.00, 0.00, 3, 1, 7, 15,
 '10:00', '18:00', '{1,2,3,4,5,6}',
 'Cuts 300+ materials, compatible with Cricut Design Space',
 NULL, NULL, NULL, 'Vinyl, paper, cardstock, fabric, leather', 'SVG, PNG, JPG, DXF',
 35, 70.00, 0.00, '2026-03-15', '2026-06-15', 90, true, 1),

-- 4: Sewing Machine
(4, 'Brother CS7000X Sewing Machine', 'Computerized sewing machine with 70 stitches. Great for beginners and intermediate sewists.',
 'sewing_machine'::resourcetype, 'Makerspace Room B', 'L30-MK-004', 'BR-2024-7722', 'Brother', 'CS7000X',
 'available'::resourcestatus, false, NULL, 12, 0.00, 0.00, 4, 1, 7, 15,
 '10:00', '18:00', '{1,2,3,4,5,6}',
 '70 built-in stitches, auto needle threader, wide table included',
 NULL, NULL, NULL, NULL, NULL,
 22, 55.00, 0.00, '2026-03-20', '2026-06-20', 90, true, 1),

-- 5: Soldering Station
(5, 'Hakko FX-888D Soldering Station', 'Digital soldering station for electronics projects. Lead-free solder provided.',
 'soldering_station'::resourcetype, 'Makerspace Room A', 'L30-MK-005', 'HK-2024-4410', 'Hakko', 'FX-888D',
 'available'::resourcestatus, true, 3, 16, 0.00, 0.00, 3, 1, 7, 15,
 '10:00', '17:00', '{1,2,3,4,5}',
 'Digital temperature control 120-899F, ESD safe, fume extractor included',
 NULL, NULL, NULL, NULL, NULL,
 15, 30.00, 0.00, '2026-04-05', '2026-05-05', 30, true, 1);


-- ============================================================
-- Makerspace Certifications (10)
-- ============================================================

INSERT INTO makerspace_certifications (id, user_id, certification_type_id, status, training_completed_at, quiz_score, quiz_attempts, certified_at, expires_at, certified_by_id, renewal_count, notes) VALUES

-- 3D Printer certs (4 patrons)
(1, 25, 1, 'active'::certificationstatus, '2025-09-15 14:00:00-04', 95, 1, '2025-09-15 16:00:00-04', '2026-09-15 16:00:00-04', 2, 0, NULL),
(2, 30, 1, 'active'::certificationstatus, '2025-10-20 10:00:00-04', 85, 1, '2025-10-20 12:00:00-04', '2026-10-20 12:00:00-04', 2, 0, NULL),
(3, 45, 1, 'active'::certificationstatus, '2026-01-12 14:00:00-05', 90, 1, '2026-01-12 16:00:00-05', '2027-01-12 16:00:00-05', 5, 0, NULL),
(4, 60, 1, 'active'::certificationstatus, '2026-03-08 10:00:00-05', 80, 2, '2026-03-08 12:00:00-05', '2027-03-08 12:00:00-05', 2, 0, 'Needed two attempts on quiz.'),

-- Laser Cutter certs (3 patrons)
(5, 25, 2, 'active'::certificationstatus, '2025-11-05 10:00:00-05', 90, 1, '2025-11-05 13:00:00-05', '2026-11-05 13:00:00-05', 5, 0, NULL),
(6, 30, 2, 'active'::certificationstatus, '2026-01-18 10:00:00-05', 88, 1, '2026-01-18 13:00:00-05', '2027-01-18 13:00:00-05', 5, 0, NULL),
(7, 55, 2, 'active'::certificationstatus, '2026-02-22 10:00:00-05', 92, 1, '2026-02-22 13:00:00-05', '2027-02-22 13:00:00-05', 2, 0, NULL),

-- Soldering certs (3 patrons)
(8, 25, 3, 'active'::certificationstatus, '2025-12-10 14:00:00-05', 88, 1, '2025-12-10 15:30:00-05', '2027-12-10 15:30:00-05', 2, 0, 'Patron 25 is certified on all three.'),
(9, 40, 3, 'active'::certificationstatus, '2026-02-05 14:00:00-05', 78, 2, '2026-02-05 15:30:00-05', '2028-02-05 15:30:00-05', 5, 0, NULL),
(10, 70, 3, 'active'::certificationstatus, '2026-03-22 14:00:00-04', 82, 1, '2026-03-22 15:30:00-04', '2028-03-22 15:30:00-04', 2, 0, NULL);


-- ============================================================
-- Makerspace Workshops (4: 2 upcoming, 2 past)
-- ============================================================

INSERT INTO makerspace_workshops (id, title, description, short_description, is_certification_training, certification_type_id, start_time, end_time, duration_minutes, location, is_virtual, max_participants, min_participants, current_participants, allow_waitlist, waitlist_count, instructor_id, instructor_name, skill_level, age_requirement, fee, materials_fee, materials_included, registration_opens_at, registration_closes_at, registration_required, cancellation_deadline_hours, status, is_recurring, tags, created_by_id) VALUES

-- 1: Intro to 3D Printing (upcoming, certification training)
(1, 'Intro to 3D Printing', 'Learn the basics of 3D printing with our Prusa Mini+. This hands-on workshop covers slicer software, filament selection, bed preparation, and your first print. Successful completion earns your 3D Printer Certification.',
 'Hands-on 3D printing basics. Earn your certification!',
 true, 1,
 '2026-05-10 10:00:00-04', '2026-05-10 12:00:00-04', 120,
 'Makerspace Room A', false,
 8, 2, 5, true, 1,
 2, 'Jordan Lee', 'beginner'::workshoplevel, 14,
 0.00, 0.00, true,
 '2026-04-20 09:00:00-04', '2026-05-09 17:00:00-04',
 true, 24, 'published'::workshopstatus,
 false, ARRAY['3d-printing', 'certification', 'beginner']::varchar(50)[], 1),

-- 2: Laser Cutting Basics (upcoming)
(2, 'Laser Cutting Basics', 'Introduction to laser cutting and engraving. Learn material selection, design prep in Inkscape, machine operation, and safety. Certification training included.',
 'Learn laser cutting fundamentals and get certified.',
 true, 2,
 '2026-05-17 10:00:00-04', '2026-05-17 13:00:00-04', 180,
 'Makerspace Room A', false,
 6, 2, 3, true, 0,
 5, 'Alex Rivera', 'beginner'::workshoplevel, 16,
 0.00, 5.00, true,
 '2026-04-25 09:00:00-04', '2026-05-16 17:00:00-04',
 true, 24, 'published'::workshopstatus,
 false, ARRAY['laser-cutting', 'certification', 'beginner']::varchar(50)[], 1),

-- 3: Sewing 101 (past, completed)
(3, 'Sewing 101', 'Learn to use a sewing machine! Covers threading, basic stitches, seam allowances, and a simple project (tote bag). All materials provided. No experience necessary.',
 'Beginner sewing -- make your own tote bag!',
 false, NULL,
 '2026-03-15 13:00:00-04', '2026-03-15 15:30:00-04', 150,
 'Makerspace Room B', false,
 10, 3, 8, false, 0,
 8, 'Stevie Leigh', 'beginner'::workshoplevel, 12,
 0.00, 3.00, true,
 '2026-02-15 09:00:00-05', '2026-03-14 17:00:00-04',
 true, 24, 'completed'::workshopstatus,
 false, ARRAY['sewing', 'beginner', 'crafts']::varchar(50)[], 1),

-- 4: Arduino for Beginners (past, completed)
(4, 'Arduino for Beginners', 'Get started with microcontrollers! Learn basic circuits, Arduino IDE, and program your first LED blink and sensor project. Arduino kits provided -- yours to keep!',
 'Build your first Arduino project. Kit included!',
 false, NULL,
 '2026-04-05 10:00:00-04', '2026-04-05 13:00:00-04', 180,
 'Makerspace Room A', false,
 12, 3, 10, true, 0,
 2, 'Jordan Lee', 'beginner'::workshoplevel, 14,
 0.00, 15.00, true,
 '2026-03-05 09:00:00-05', '2026-04-04 17:00:00-04',
 true, 48, 'completed'::workshopstatus,
 false, ARRAY['arduino', 'electronics', 'beginner']::varchar(50)[], 1);


-- ============================================================
-- Makerspace Workshop Registrations (18)
-- ============================================================

INSERT INTO makerspace_workshop_registrations (id, workshop_id, user_id, status, waitlist_position, payment_status, amount_paid, checked_in_at, checked_in_by_id, refund_issued, confirmation_sent_at, notes) VALUES

-- Workshop 1: Intro to 3D Printing (upcoming) -- 5 registered, 1 waitlisted
(1,  1, 32, 'registered'::workshopregistrationstatus, NULL, 'waived'::makerspacepaystatus, 0.00, NULL, NULL, false, '2026-04-20 09:15:00-04', NULL),
(2,  1, 38, 'registered'::workshopregistrationstatus, NULL, 'waived'::makerspacepaystatus, 0.00, NULL, NULL, false, '2026-04-20 10:30:00-04', NULL),
(3,  1, 44, 'registered'::workshopregistrationstatus, NULL, 'waived'::makerspacepaystatus, 0.00, NULL, NULL, false, '2026-04-21 08:45:00-04', NULL),
(4,  1, 52, 'registered'::workshopregistrationstatus, NULL, 'waived'::makerspacepaystatus, 0.00, NULL, NULL, false, '2026-04-21 14:00:00-04', NULL),
(5,  1, 75, 'registered'::workshopregistrationstatus, NULL, 'waived'::makerspacepaystatus, 0.00, NULL, NULL, false, '2026-04-22 11:20:00-04', NULL),
(6,  1, 90, 'waitlisted'::workshopregistrationstatus, 1, 'pending'::makerspacepaystatus, 0.00, NULL, NULL, false, '2026-04-22 16:00:00-04', 'First on waitlist.'),

-- Workshop 2: Laser Cutting Basics (upcoming) -- 3 registered
(7,  2, 28, 'registered'::workshopregistrationstatus, NULL, 'paid'::makerspacepaystatus, 5.00, NULL, NULL, false, '2026-04-25 09:30:00-04', NULL),
(8,  2, 45, 'registered'::workshopregistrationstatus, NULL, 'paid'::makerspacepaystatus, 5.00, NULL, NULL, false, '2026-04-25 12:00:00-04', 'Already has 3D printer cert.'),
(9,  2, 62, 'registered'::workshopregistrationstatus, NULL, 'paid'::makerspacepaystatus, 5.00, NULL, NULL, false, '2026-04-26 08:00:00-04', NULL),

-- Workshop 3: Sewing 101 (past, completed) -- 8 attended
(10, 3, 22, 'attended'::workshopregistrationstatus, NULL, 'paid'::makerspacepaystatus, 3.00, '2026-03-15 12:50:00-04', 8, false, '2026-02-16 10:00:00-05', NULL),
(11, 3, 33, 'attended'::workshopregistrationstatus, NULL, 'paid'::makerspacepaystatus, 3.00, '2026-03-15 12:55:00-04', 8, false, '2026-02-17 09:30:00-05', NULL),
(12, 3, 48, 'attended'::workshopregistrationstatus, NULL, 'paid'::makerspacepaystatus, 3.00, '2026-03-15 12:48:00-04', 8, false, '2026-02-20 14:15:00-05', NULL),
(13, 3, 55, 'attended'::workshopregistrationstatus, NULL, 'paid'::makerspacepaystatus, 3.00, '2026-03-15 12:52:00-04', 8, false, '2026-02-22 11:00:00-05', NULL),
(14, 3, 65, 'attended'::workshopregistrationstatus, NULL, 'paid'::makerspacepaystatus, 3.00, '2026-03-15 12:58:00-04', 8, false, '2026-02-25 16:30:00-05', NULL),
(15, 3, 72, 'attended'::workshopregistrationstatus, NULL, 'paid'::makerspacepaystatus, 3.00, '2026-03-15 13:01:00-04', 8, false, '2026-03-01 10:00:00-05', NULL),
(16, 3, 80, 'attended'::workshopregistrationstatus, NULL, 'paid'::makerspacepaystatus, 3.00, '2026-03-15 12:45:00-04', 8, false, '2026-03-02 13:00:00-05', NULL),
(17, 3, 100, 'attended'::workshopregistrationstatus, NULL, 'paid'::makerspacepaystatus, 3.00, '2026-03-15 12:53:00-04', 8, false, '2026-03-05 09:00:00-05', 'Brought a friend who signed up for library card.'),

-- Workshop 4: Arduino for Beginners (past, completed) -- 1 registration shown
(18, 4, 25, 'attended'::workshopregistrationstatus, NULL, 'paid'::makerspacepaystatus, 15.00, '2026-04-05 09:50:00-04', 2, false, '2026-03-06 10:00:00-05', NULL);

COMMIT;
