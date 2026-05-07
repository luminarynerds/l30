-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- ============================================================================
-- ROOMS & EQUIPMENT SEED: Amenities, equipment lending, checkouts, reservations
-- ============================================================================

BEGIN;

-- ============================================================================
-- ROOM AMENITIES: What's actually in each room
-- ============================================================================

INSERT INTO room_amenities (room_id, name, description, is_available) VALUES
  -- Study Room A (id 1, cap 2)
  (1, 'Whiteboard', 'Wall-mounted 4x3 whiteboard with markers', true),
  (1, 'Power Outlets', '2 wall outlets + 1 USB charging port', true),
  (1, 'Wi-Fi', 'High-speed wireless internet', true),
  -- Study Room B (id 2, cap 2)
  (2, 'Whiteboard', 'Wall-mounted 4x3 whiteboard with markers', true),
  (2, 'Power Outlets', '2 wall outlets + 1 USB charging port', true),
  (2, 'Wi-Fi', 'High-speed wireless internet', true),
  (2, 'Monitor', '24" display with HDMI cable for laptop connection', true),
  -- Study Room C (id 3, cap 4)
  (3, 'Whiteboard', 'Wall-mounted 6x4 whiteboard with markers', true),
  (3, 'Power Outlets', '4 wall outlets + 2 USB charging ports', true),
  (3, 'Wi-Fi', 'High-speed wireless internet', true),
  (3, 'TV Display', '55" TV with HDMI and wireless casting', true),
  (3, 'Conference Phone', 'Polycom speakerphone for group calls', false),  -- broken!
  -- Community Meeting Room (id 4, cap 30)
  (4, 'Projector', 'Ceiling-mounted Epson projector with HDMI', true),
  (4, 'Projection Screen', '120" motorized drop-down screen', true),
  (4, 'Sound System', 'Ceiling speakers with wireless mic', true),
  (4, 'Wireless Microphone', '2 handheld wireless mics', true),
  (4, 'Folding Tables', '10 folding tables (seat 3 each)', true),
  (4, 'Folding Chairs', '30 stackable chairs', true),
  (4, 'Kitchenette Access', 'Adjacent kitchenette with sink, microwave, mini fridge', true),
  (4, 'Wi-Fi', 'High-speed wireless internet', true),
  (4, 'Whiteboard', 'Rolling 6x4 whiteboard', true),
  -- Computer Lab (id 5, cap 12)
  (5, 'Desktop Computers', '12 Windows 11 PCs with Office 365', true),
  (5, 'Printer Access', 'Networked B&W and color laser printers', true),
  (5, 'Scanner', 'Flatbed scanner available', true),
  (5, 'Headphones', 'Disposable earbuds available at desk', true),
  (5, 'Instructor Station', 'Staff PC with screen sharing to all monitors', true),
  (5, 'Wi-Fi', 'High-speed wireless internet', true),
  -- Event Space (id 6, cap 100)
  (6, 'Stage', 'Raised platform stage (12x8 feet)', true),
  (6, 'Sound System', 'Full PA system with mixer, 4 speakers', true),
  (6, 'Projector', 'Ceiling-mounted HD projector', true),
  (6, 'Projection Screen', '150" motorized screen', true),
  (6, 'Podium', 'Wooden podium with built-in mic', true),
  (6, 'Folding Chairs', '100 stackable chairs', true),
  (6, 'Folding Tables', '20 banquet tables', true),
  (6, 'Kitchen Access', 'Full kitchen with oven, dishwasher, prep counter', true),
  (6, 'Wi-Fi', 'High-speed wireless internet', true),
  (6, 'Accessibility', 'Wheelchair accessible, hearing loop installed', true);

-- ============================================================================
-- EQUIPMENT: Library of Things lending collection
-- ============================================================================

INSERT INTO equipment (name, description, equipment_type, serial_number, barcode, asset_tag, manufacturer, model, model_year, status, condition, requires_agreement, max_checkout_days, fine_per_day, max_renewals, deposit_required, deposit_amount, deposit_refundable, return_instructions, replacement_cost, purchase_price, purchase_date, warranty_expires, location, home_location, included_accessories, notes, total_checkouts, is_high_demand, created_by_id) VALUES

-- LAPTOPS (high demand)
('Chromebook #1', 'HP Chromebook for patron use. Great for job applications, email, and web browsing.', 'laptop', 'HP-CB-2024-001', 'EQ-LAP-001', 'AT-2024-001', 'HP', 'Chromebook 14a', 2024, 'available', 'good', true, 7, 1.00, 1, false, NULL, true, 'Return to circulation desk. Include charger in bag.', 249.99, 229.99, '2024-03-15', '2025-03-15', 'Circulation Desk', 'Circulation Desk', 'Charger, carrying case', NULL, 42, true, 3),

('Chromebook #2', 'HP Chromebook for patron use. Great for job applications, email, and web browsing.', 'laptop', 'HP-CB-2024-002', 'EQ-LAP-002', 'AT-2024-002', 'HP', 'Chromebook 14a', 2024, 'checked_out', 'good', true, 7, 1.00, 1, false, NULL, true, 'Return to circulation desk. Include charger in bag.', 249.99, 229.99, '2024-03-15', '2025-03-15', 'Patron - checked out', 'Circulation Desk', 'Charger, carrying case', NULL, 38, true, 3),

('Chromebook #3', 'HP Chromebook for patron use. Great for job applications, email, and web browsing.', 'laptop', 'HP-CB-2024-003', 'EQ-LAP-003', 'AT-2024-003', 'HP', 'Chromebook 14a', 2024, 'in_maintenance', 'needs_repair', true, 7, 1.00, 1, false, NULL, true, 'Return to circulation desk. Include charger in bag.', 249.99, 229.99, '2024-03-15', '2025-03-15', 'IT Office', 'Circulation Desk', 'Charger, carrying case', 'Screen flickering issue - sent for repair 3/5', 35, true, 3),

('MacBook Air Lender', 'MacBook Air for creative projects. Pre-loaded with GarageBand, iMovie, Pages.', 'laptop', 'APL-MBA-2023-001', 'EQ-LAP-004', 'AT-2023-010', 'Apple', 'MacBook Air M2', 2023, 'available', 'excellent', true, 3, 2.00, 0, true, 50.00, true, 'Return to circulation desk with charger. Wipe personal files.', 1099.00, 999.00, '2023-09-01', '2024-09-01', 'Circulation Desk', 'Circulation Desk', 'MagSafe charger, USB-C adapter', 'Popular with teens for music production', 28, true, 3),

-- HOTSPOTS (critical for digital equity)
('Wi-Fi Hotspot #1', 'T-Mobile 5G hotspot. Connects up to 15 devices. Unlimited data.', 'hotspot', 'TM-HS-2024-001', 'EQ-HOT-001', 'AT-2024-020', 'T-Mobile', 'T-Mobile 5G Hotspot', 2024, 'available', 'good', true, 21, 0.50, 1, false, NULL, true, 'Return to circulation desk. Include charging cable.', 150.00, 0.00, '2024-01-15', NULL, 'Circulation Desk', 'Circulation Desk', 'USB-C charging cable', 'Grant-funded (ARPA)', 31, true, 3),

('Wi-Fi Hotspot #2', 'T-Mobile 5G hotspot. Connects up to 15 devices. Unlimited data.', 'hotspot', 'TM-HS-2024-002', 'EQ-HOT-002', 'AT-2024-021', 'T-Mobile', 'T-Mobile 5G Hotspot', 2024, 'checked_out', 'good', true, 21, 0.50, 1, false, NULL, true, 'Return to circulation desk. Include charging cable.', 150.00, 0.00, '2024-01-15', NULL, 'Patron - checked out', 'Circulation Desk', 'USB-C charging cable', 'Grant-funded (ARPA)', 27, true, 3),

('Wi-Fi Hotspot #3', 'T-Mobile 5G hotspot. Connects up to 15 devices. Unlimited data.', 'hotspot', 'TM-HS-2024-003', 'EQ-HOT-003', 'AT-2024-022', 'T-Mobile', 'T-Mobile 5G Hotspot', 2024, 'checked_out', 'fair', true, 21, 0.50, 1, false, NULL, true, 'Return to circulation desk. Include charging cable.', 150.00, 0.00, '2024-01-15', NULL, 'Patron - checked out', 'Circulation Desk', 'USB-C charging cable', 'Grant-funded (ARPA). Battery life shorter than expected.', 33, true, 3),

-- TABLETS
('iPad #1', 'iPad for in-library use. Pre-loaded with literacy and learning apps.', 'tablet', 'APL-IPAD-2023-001', 'EQ-TAB-001', 'AT-2023-030', 'Apple', 'iPad 10th Gen', 2023, 'available', 'good', false, 1, 0.00, 0, false, NULL, true, 'Return to children''s desk. In-library use only.', 449.00, 399.00, '2023-06-01', '2024-06-01', 'Children''s Area', 'Children''s Area', 'Lightning cable, protective case', 'In-library use only. Kids section.', 156, false, 3),

('iPad #2', 'iPad for in-library use. Pre-loaded with literacy and learning apps.', 'tablet', 'APL-IPAD-2023-002', 'EQ-TAB-002', 'AT-2023-031', 'Apple', 'iPad 10th Gen', 2023, 'available', 'fair', false, 1, 0.00, 0, false, NULL, true, 'Return to children''s desk. In-library use only.', 449.00, 399.00, '2023-06-01', '2024-06-01', 'Children''s Area', 'Children''s Area', 'Lightning cable, protective case', 'Cracked screen protector — still functional', 143, false, 3),

-- E-READERS
('Kindle Paperwhite #1', 'Pre-loaded with 50 popular titles. Great for trying e-reading.', 'e_reader', 'AMZ-KP-2024-001', 'EQ-ERD-001', 'AT-2024-040', 'Amazon', 'Kindle Paperwhite', 2024, 'available', 'excellent', false, 14, 0.50, 2, false, NULL, true, 'Return to circulation desk. Do not delete content.', 149.99, 139.99, '2024-06-01', '2025-06-01', 'Circulation Desk', 'Circulation Desk', 'USB-C cable', 'Popular with seniors. Adjustable font size.', 19, false, 3),

('Kindle Paperwhite #2', 'Pre-loaded with 50 popular titles. Great for trying e-reading.', 'e_reader', 'AMZ-KP-2024-002', 'EQ-ERD-002', 'AT-2024-041', 'Amazon', 'Kindle Paperwhite', 2024, 'lost', 'good', false, 14, 0.50, 2, false, NULL, true, 'Return to circulation desk. Do not delete content.', 149.99, 139.99, '2024-06-01', '2025-06-01', 'LOST', 'Circulation Desk', 'USB-C cable', 'Checked out 11/15, never returned. Patron billed.', 8, false, 3),

-- PROJECTOR
('Portable Projector', 'BenQ portable projector for meeting rooms or home use. 1080p, HDMI.', 'projector', 'BNQ-PJ-2023-001', 'EQ-PRJ-001', 'AT-2023-050', 'BenQ', 'GV50', 2023, 'available', 'good', true, 3, 5.00, 0, true, 100.00, true, 'Return with all cables and carrying case. Handle with care.', 799.00, 699.00, '2023-08-01', '2024-08-01', 'AV Closet', 'AV Closet', 'HDMI cable, power cable, carrying case, remote', NULL, 15, false, 3),

-- CAMERAS
('DSLR Camera Kit', 'Canon EOS Rebel T7 with 18-55mm lens. For patron creative projects.', 'camera', 'CAN-DSLR-2023-001', 'EQ-CAM-001', 'AT-2023-060', 'Canon', 'EOS Rebel T7', 2023, 'available', 'good', true, 7, 3.00, 0, true, 75.00, true, 'Return all items in padded case. Check lens cap.', 479.00, 449.00, '2023-05-01', '2024-05-01', 'AV Closet', 'AV Closet', '18-55mm lens, battery, charger, SD card, padded case, strap', 'Require brief orientation before first checkout', 22, false, 3),

-- TELESCOPE
('Telescope', 'Orion StarBlast 4.5" reflector telescope. Perfect for beginners.', 'telescope', 'ORN-TEL-2024-001', 'EQ-TEL-001', 'AT-2024-070', 'Orion', 'StarBlast 4.5', 2024, 'available', 'excellent', true, 7, 2.00, 0, true, 50.00, true, 'Return to circulation desk. Handle optics with care.', 249.99, 229.99, '2024-04-01', '2025-04-01', 'Circulation Desk', 'Circulation Desk', 'Eyepieces (2), star chart, carrying case', 'Very popular in summer. Waitlist common.', 14, true, 3),

-- GAMING
('Nintendo Switch', 'Nintendo Switch console with selection of games. In-library use only.', 'gaming_console', 'NIN-SW-2023-001', 'EQ-GAM-001', 'AT-2023-080', 'Nintendo', 'Switch OLED', 2023, 'available', 'fair', false, 1, 0.00, 0, false, NULL, true, 'Return to teen area desk with all controllers and dock.', 349.99, 329.99, '2023-07-01', '2024-07-01', 'Teen Area', 'Teen Area', 'Dock, 2 Joy-Con controllers, HDMI cable, 5 game cartridges', 'In-library use only. Very popular after school.', 203, false, 3),

-- HEADPHONES
('Noise-Canceling Headphones #1', 'Sony WH-1000XM5. For in-library use with computers or personal devices.', 'headphones', 'SNY-HP-2024-001', 'EQ-HDP-001', 'AT-2024-090', 'Sony', 'WH-1000XM5', 2024, 'available', 'good', false, 1, 0.00, 0, false, NULL, true, 'Return to circulation desk. Wipe ear cups.', 349.99, 299.99, '2024-02-01', '2025-02-01', 'Circulation Desk', 'Circulation Desk', 'USB-C cable, 3.5mm cable, carrying case', 'In-library only. Staff cleans between uses.', 89, false, 3),

('Noise-Canceling Headphones #2', 'Sony WH-1000XM5. For in-library use with computers or personal devices.', 'headphones', 'SNY-HP-2024-002', 'EQ-HDP-002', 'AT-2024-091', 'Sony', 'WH-1000XM5', 2024, 'damaged', 'needs_repair', false, 1, 0.00, 0, false, NULL, true, 'Return to circulation desk. Wipe ear cups.', 349.99, 299.99, '2024-02-01', '2025-02-01', 'IT Office', 'Circulation Desk', 'USB-C cable, 3.5mm cable, carrying case', 'Right ear cup cushion detached. Replacement ordered.', 76, false, 3),

-- MICROPHONE (podcasting/recording)
('USB Podcast Microphone', 'Blue Yeti USB microphone for recording or video calls.', 'microphone', 'BLU-MIC-2023-001', 'EQ-MIC-001', 'AT-2023-100', 'Blue', 'Yeti', 2023, 'available', 'good', false, 7, 1.00, 1, false, NULL, true, 'Return with stand and USB cable.', 129.99, 109.99, '2023-09-01', '2024-09-01', 'Makerspace', 'Makerspace', 'USB cable, desk stand, pop filter', NULL, 17, false, 3),

-- VR HEADSET
('VR Headset', 'Meta Quest 3 for in-library virtual reality experiences.', 'vr_headset', 'META-VR-2024-001', 'EQ-VR-001', 'AT-2024-110', 'Meta', 'Quest 3', 2024, 'available', 'excellent', true, 1, 0.00, 0, false, NULL, true, 'Return to teen area. Wipe lenses with included cloth.', 499.99, 499.99, '2024-01-15', '2025-01-15', 'Teen Area', 'Teen Area', 'Charging cable, lens cloth, controllers (2)', 'In-library only. Staff supervision required for under-13.', 67, true, 3);

-- ============================================================================
-- EQUIPMENT CHECKOUTS: Current and historical
-- ============================================================================

-- Current active checkouts (Chromebook #2, Hotspot #2, Hotspot #3)
INSERT INTO equipment_checkouts (equipment_id, user_id, status, checked_out_at, due_date, returned_at, renewal_count, condition_at_checkout, checkout_notes, checked_out_by_id, fine_amount, fine_paid, deposit_amount, deposit_collected, deposit_refunded) VALUES
  -- Chromebook #2 → patron.reader (id 9)
  ((SELECT id FROM equipment WHERE barcode='EQ-LAP-002'), 9, 'active', '2026-03-07 10:30:00-05', '2026-03-14 23:59:00-05', NULL, 0, 'good', 'Patron applying for jobs this week', 6, 0.00, false, 0.00, false, false),
  -- Hotspot #2 → guardian (id 1)
  ((SELECT id FROM equipment WHERE barcode='EQ-HOT-002'), 1, 'active', '2026-02-25 14:00:00-05', '2026-03-18 23:59:00-05', NULL, 0, 'good', 'Family needs internet for kids'' homework', 6, 0.00, false, 0.00, false, false),
  -- Hotspot #3 → patron.with-overdue (id 19) — overdue!
  ((SELECT id FROM equipment WHERE barcode='EQ-HOT-003'), 19, 'active', '2026-02-10 11:00:00-05', '2026-03-03 23:59:00-05', NULL, 1, 'fair', NULL, 7, 0.00, false, 0.00, false, false);

-- Historical checkouts
INSERT INTO equipment_checkouts (equipment_id, user_id, status, checked_out_at, due_date, returned_at, renewal_count, condition_at_checkout, condition_at_return, checked_out_by_id, returned_to_id, fine_amount, fine_paid, deposit_amount, deposit_collected, deposit_refunded) VALUES
  -- Chromebook returns
  ((SELECT id FROM equipment WHERE barcode='EQ-LAP-001'), 18, 'returned', '2026-02-15 09:00:00-05', '2026-02-22 23:59:00-05', '2026-02-21 15:30:00-05', 0, 'good', 'good', 6, 7, 0.00, false, 0.00, false, false),
  ((SELECT id FROM equipment WHERE barcode='EQ-LAP-001'), 10, 'returned', '2026-01-20 10:00:00-05', '2026-01-27 23:59:00-05', '2026-01-27 11:00:00-05', 0, 'good', 'good', 7, 6, 0.00, false, 0.00, false, false),
  ((SELECT id FROM equipment WHERE barcode='EQ-LAP-004'), 26, 'returned', '2026-02-01 14:00:00-05', '2026-02-04 23:59:00-05', '2026-02-04 10:00:00-05', 0, 'excellent', 'excellent', 6, 6, 0.00, false, 50.00, true, true),
  -- Hotspot returns
  ((SELECT id FROM equipment WHERE barcode='EQ-HOT-001'), 14, 'returned', '2026-01-10 11:00:00-05', '2026-01-31 23:59:00-05', '2026-01-30 09:00:00-05', 0, 'good', 'good', 6, 7, 0.00, false, 0.00, false, false),
  ((SELECT id FROM equipment WHERE barcode='EQ-HOT-001'), 15, 'returned', '2026-02-05 14:00:00-05', '2026-02-26 23:59:00-05', '2026-02-25 16:00:00-05', 0, 'good', 'good', 7, 6, 0.00, false, 0.00, false, false),
  -- Camera checkout (with deposit)
  ((SELECT id FROM equipment WHERE barcode='EQ-CAM-001'), 9, 'returned', '2026-01-15 10:00:00-05', '2026-01-22 23:59:00-05', '2026-01-20 14:30:00-05', 0, 'good', 'good', 6, 6, 0.00, false, 75.00, true, true),
  -- Telescope (late return — fine!)
  ((SELECT id FROM equipment WHERE barcode='EQ-TEL-001'), 18, 'returned', '2025-12-10 09:00:00-05', '2025-12-17 23:59:00-05', '2025-12-20 10:00:00-05', 0, 'excellent', 'excellent', 6, 7, 6.00, true, 50.00, true, true),
  -- Lost Kindle — never returned
  ((SELECT id FROM equipment WHERE barcode='EQ-ERD-002'), 20, 'lost', '2025-11-15 14:00:00-05', '2025-11-29 23:59:00-05', NULL, 0, 'good', NULL, 7, NULL, 149.99, false, 0.00, false, false),
  -- Projector checkout
  ((SELECT id FROM equipment WHERE barcode='EQ-PRJ-001'), 4, 'returned', '2026-02-20 08:00:00-05', '2026-02-23 23:59:00-05', '2026-02-22 17:00:00-05', 0, 'good', 'good', 6, 6, 0.00, false, 100.00, true, true);

-- ============================================================================
-- EQUIPMENT RESERVATIONS: Waitlists and upcoming
-- ============================================================================

INSERT INTO equipment_reservations (equipment_id, user_id, status, start_date, end_date, position, purpose, notes) VALUES
  -- Waiting for Chromebook #1
  ((SELECT id FROM equipment WHERE barcode='EQ-LAP-001'), 26, 'pending', '2026-03-15', '2026-03-22', 1, 'Need laptop for online course homework', NULL),
  ((SELECT id FROM equipment WHERE barcode='EQ-LAP-001'), 19, 'pending', '2026-03-22', '2026-03-29', 2, 'Job applications', NULL),
  -- Waiting for telescope (spring stargazing)
  ((SELECT id FROM equipment WHERE barcode='EQ-TEL-001'), 9, 'pending', '2026-03-20', '2026-03-27', 1, 'Astronomy club star party', NULL),
  ((SELECT id FROM equipment WHERE barcode='EQ-TEL-001'), 1, 'pending', '2026-03-28', '2026-04-04', 2, 'Kids want to see the moon', NULL),
  -- Camera reservation
  ((SELECT id FROM equipment WHERE barcode='EQ-CAM-001'), 26, 'confirmed', '2026-03-14', '2026-03-21', 1, 'Photographing community garden for library display', 'Confirmed by staff 3/10');

-- Set confirmed_by for the confirmed reservation
UPDATE equipment_reservations SET confirmed_by_id = 6, confirmed_at = '2026-03-10 09:00:00-05' WHERE equipment_id = (SELECT id FROM equipment WHERE barcode='EQ-CAM-001') AND user_id = 26;

-- ============================================================================
-- MORE ROOM RESERVATIONS: Add messy reality to existing 24
-- ============================================================================

-- Upcoming reservations this week
INSERT INTO room_reservations (room_id, patron_id, start_time, end_time, status, attendee_count, purpose, contact_name) VALUES
  -- Community Meeting Room bookings
  (4, 18, '2026-03-12 18:00:00-05', '2026-03-12 20:00:00-05', 'confirmed', 15, 'HOA Board Meeting - Need projector set up', 'Good Standing Patron'),
  (4, 9, '2026-03-13 18:30:00-05', '2026-03-13 20:00:00-05', 'confirmed', 12, 'Book Club: Demon Copperhead - Monthly meeting', 'Reader Patron'),
  (4, 1, '2026-03-14 16:00:00-05', '2026-03-14 17:30:00-05', 'confirmed', 20, 'Girl Scout Troop 4127 - Badge work session', 'Guardian Parent'),
  (4, 10, '2026-03-15 10:00:00-05', '2026-03-15 11:30:00-05', 'confirmed', 8, 'ESL Conversation Circle - Weekly practice', 'Active Patron'),
  -- Study rooms
  (1, 26, '2026-03-12 15:00:00-05', '2026-03-12 17:00:00-05', 'confirmed', 2, 'Tutoring session', NULL),
  (2, 9, '2026-03-13 09:00:00-05', '2026-03-13 10:00:00-05', 'confirmed', 1, 'Video interview - Need quiet room for Zoom', 'Reader Patron'),
  (3, 18, '2026-03-12 14:00:00-05', '2026-03-12 16:00:00-05', 'confirmed', 3, 'Small group study', NULL),
  -- Event space
  (6, 4, '2026-03-16 14:00:00-05', '2026-03-16 16:00:00-05', 'confirmed', 25, 'Friends of the Library - Quarterly meeting', 'Director'),
  -- Cancelled reservation
  (4, 19, '2026-03-14 12:00:00-05', '2026-03-14 14:00:00-05', 'cancelled', 30, 'Birthday party - CANCELLED by patron 3/10', 'Overdue Patron'),
  -- No-show from last week
  (1, 20, '2026-03-08 10:00:00-05', '2026-03-08 12:00:00-05', 'no_show', 1, 'Study time', NULL);

COMMIT;
