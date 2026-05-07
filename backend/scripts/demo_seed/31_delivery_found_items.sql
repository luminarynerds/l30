-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 31: Delivery, found items, homebound, and damaged items
-- Depends on: users (staff 1-15, patrons 16-210), branches (1-2), catalog_items, item_copies

BEGIN;

-- Reset sequences
ALTER SEQUENCE delivery_volunteers_id_seq RESTART WITH 1;
ALTER SEQUENCE delivery_routes_id_seq RESTART WITH 1;
ALTER SEQUENCE delivery_requests_id_seq RESTART WITH 1;
ALTER SEQUENCE delivery_items_id_seq RESTART WITH 1;
ALTER SEQUENCE deliveries_id_seq RESTART WITH 1;
ALTER SEQUENCE found_item_storage_locations_id_seq RESTART WITH 1;
ALTER SEQUENCE found_items_id_seq RESTART WITH 1;
ALTER SEQUENCE homebound_applications_id_seq RESTART WITH 1;
ALTER SEQUENCE homebound_enrollments_id_seq RESTART WITH 1;
ALTER SEQUENCE homebound_item_requests_id_seq RESTART WITH 1;
ALTER SEQUENCE collection_recovery_projects_id_seq RESTART WITH 1;
ALTER SEQUENCE damaged_items_id_seq RESTART WITH 1;

-- Cleanup
DELETE FROM damaged_items;
DELETE FROM collection_recovery_projects;
DELETE FROM homebound_item_requests;
DELETE FROM deliveries;
DELETE FROM delivery_items;
DELETE FROM homebound_enrollments;
DELETE FROM homebound_applications;
DELETE FROM delivery_requests;
DELETE FROM delivery_routes;
DELETE FROM found_items;
DELETE FROM found_item_storage_locations;
DELETE FROM delivery_volunteers;

-- ============================================================================
-- DELIVERY VOLUNTEERS (3)
-- Patrons who volunteer to drive homebound deliveries
-- ============================================================================

INSERT INTO delivery_volunteers (
    id, user_id, status, phone,
    emergency_contact_name, emergency_contact_phone,
    has_vehicle, vehicle_type, can_transport_large_items,
    background_check_completed, background_check_date, background_check_expiry,
    training_completed, training_date,
    available_days, available_time_start, available_time_end,
    max_deliveries_per_day, max_deliveries_per_week,
    preferred_areas, max_driving_distance,
    total_deliveries, total_volunteer_hours,
    recognition_level, approved_at, approved_by_id, last_active_at
) VALUES
(1, 38, 'active', '740-555-0338',
    'Karen Wilson', '740-555-0339',
    true, 'Sedan', false,
    true, '2025-09-15', '2027-09-15',
    true, '2025-10-01',
    ARRAY['tuesday','thursday'], '09:00', '14:00',
    4, 8,
    ARRAY['North Side','Senior Homes'], 15,
    12, 24.0,
    'silver', '2025-10-01 10:00:00-04', 15, '2026-04-22 11:30:00-04'),

(2, 54, 'active', '740-555-0354',
    'Lisa Robinson', '740-555-0355',
    true, 'SUV', true,
    true, '2025-11-01', '2027-11-01',
    true, '2025-11-15',
    ARRAY['wednesday','friday'], '10:00', '15:00',
    3, 6,
    ARRAY['South Side','Rural Routes'], 20,
    8, 18.5,
    'bronze', '2025-11-15 09:00:00-05', 15, '2026-04-18 14:00:00-04'),

(3, 66, 'active', '740-555-0366',
    'Nancy Adams', '740-555-0367',
    true, 'Pickup Truck', true,
    true, '2026-01-10', '2028-01-10',
    true, '2026-01-20',
    ARRAY['tuesday','wednesday','thursday'], '08:00', '12:00',
    5, 10,
    ARRAY['School Route','North Side'], 25,
    6, 14.0,
    'bronze', '2026-01-20 11:00:00-05', 15, '2026-04-20 10:00:00-04');

SELECT setval('delivery_volunteers_id_seq', 3);

-- ============================================================================
-- DELIVERY ROUTES (3)
-- ============================================================================

INSERT INTO delivery_routes (
    id, name, date, status, volunteer_id,
    estimated_duration_minutes, estimated_distance_miles,
    planned_start_time, planned_end_time,
    actual_start_time, actual_end_time,
    total_stops, completed_stops, total_items,
    created_by_id, notes
) VALUES
(1, 'North Route', '2026-04-22', 'completed', 1,
    90, 12.5,
    '09:30', '11:00',
    '2026-04-22 09:35:00-04', '2026-04-22 11:10:00-04',
    3, 3, 8,
    15, 'Senior homes along Oak Street and Maple Lane. Mrs. Hoffman prefers we ring twice.'),

(2, 'South Route', '2026-04-24', 'planned', 2,
    75, 8.3,
    '10:00', '11:30',
    NULL, NULL,
    2, 0, 5,
    15, 'Homebound patrons on the south side. Mr. Schneider has a ramp on the left side of the porch.'),

(3, 'School Route', '2026-04-23', 'completed', 3,
    60, 6.0,
    '08:30', '09:30',
    '2026-04-23 08:25:00-04', '2026-04-23 09:20:00-04',
    2, 2, 12,
    14, 'Elementary school classroom deliveries. Check in at front office first. Ask for Mrs. Whitfield.');

SELECT setval('delivery_routes_id_seq', 3);

-- ============================================================================
-- HOMEBOUND APPLICATIONS (4)
-- ============================================================================

INSERT INTO homebound_applications (
    id, patron_id, status, reason,
    medical_documentation, delivery_address, delivery_instructions,
    contact_phone, alternate_contact_name, alternate_contact_phone,
    preferred_frequency, preferred_day,
    preferred_time_start, preferred_time_end,
    submitted_at, reviewed_by_id, reviewed_at, review_notes, denial_reason
) VALUES
(1, 16, 'approved', 'Recovering from hip replacement surgery. Unable to drive for 8-12 weeks.',
    true, '415 Oak Street, Little Schitt Creek, OH 43701', 'Ring doorbell twice. May take a moment to get to the door.',
    '740-555-0216', 'Carol Hoffman', '740-555-0217',
    'biweekly', 'Tuesday',
    '10:00', '12:00',
    '2025-11-01 14:00:00-04', 15, '2025-11-03 09:30:00-04',
    'Verified with doctor note. Approved for 3-month initial enrollment.', NULL),

(2, 17, 'approved', 'Chronic mobility issues. Cannot safely navigate library steps or drive.',
    true, '720 Elm Drive, Little Schitt Creek, OH 43701', 'Use side door -- front steps are too narrow for walker. Side door has ramp.',
    '740-555-0217', 'Barbara Schneider', '740-555-0218',
    'biweekly', 'Thursday',
    '09:00', '11:00',
    '2025-10-15 10:00:00-04', 15, '2025-10-17 11:00:00-04',
    'Long-term homebound. Enrolled in ongoing service.', NULL),

(3, 24, 'approved', 'Age-related vision and mobility limitations. Daughter drives her to appointments but library trips are difficult.',
    false, '310 Birch Lane, Little Schitt Creek, OH 43701', 'Knock loudly -- hearing is not great. Daughter Ruth may answer.',
    '740-555-0224', 'Ruth Baker', '740-555-0225',
    'monthly', 'Tuesday',
    '10:00', '14:00',
    '2026-01-08 11:00:00-05', 15, '2026-01-10 10:00:00-05',
    'Prefers large print romances and mysteries. Very appreciative of service.', NULL),

(4, 20, 'pending', 'Temporarily homebound after car accident. Broken leg, cannot drive for 6 weeks.',
    true, '550 Walnut Avenue, Little Schitt Creek, OH 43701', 'Front door. Has a doorbell camera, will buzz you in.',
    '740-555-0220', NULL, NULL,
    'weekly', 'Wednesday',
    '11:00', '13:00',
    '2026-04-20 16:00:00-04', NULL, NULL,
    NULL, NULL);

SELECT setval('homebound_applications_id_seq', 4);

-- ============================================================================
-- HOMEBOUND ENROLLMENTS (3)
-- From approved applications
-- ============================================================================

INSERT INTO homebound_enrollments (
    id, patron_id, application_id, status,
    delivery_address, delivery_instructions,
    contact_phone, alternate_contact_name, alternate_contact_phone,
    delivery_frequency, preferred_day,
    preferred_time_start, preferred_time_end,
    next_scheduled_delivery, assigned_volunteer_id,
    enrolled_at, enrolled_by_id,
    total_deliveries, last_delivery_date
) VALUES
(1, 16, 1, 'active',
    '415 Oak Street, Little Schitt Creek, OH 43701', 'Ring doorbell twice. May take a moment to get to the door.',
    '740-555-0216', 'Carol Hoffman', '740-555-0217',
    'biweekly', 'Tuesday',
    '10:00', '12:00',
    '2026-05-06', 1,
    '2025-11-03 10:00:00-04', 15,
    11, '2026-04-22'),

(2, 17, 2, 'active',
    '720 Elm Drive, Little Schitt Creek, OH 43701', 'Use side door -- front steps are too narrow for walker. Side door has ramp.',
    '740-555-0217', 'Barbara Schneider', '740-555-0218',
    'biweekly', 'Thursday',
    '09:00', '11:00',
    '2026-05-08', 2,
    '2025-10-17 14:00:00-04', 15,
    13, '2026-04-10'),

(3, 24, 3, 'active',
    '310 Birch Lane, Little Schitt Creek, OH 43701', 'Knock loudly -- hearing is not great. Daughter Ruth may answer.',
    '740-555-0224', 'Ruth Baker', '740-555-0225',
    'monthly', 'Tuesday',
    '10:00', '14:00',
    '2026-05-13', 1,
    '2026-01-10 11:00:00-05', 15,
    3, '2026-04-08');

SELECT setval('homebound_enrollments_id_seq', 3);

-- ============================================================================
-- DELIVERIES (6)
-- Completed and scheduled deliveries tied to enrollments and routes
-- ============================================================================

INSERT INTO deliveries (
    id, enrollment_id, route_id, route_order, status,
    scheduled_date, scheduled_time_start, scheduled_time_end,
    delivery_address, delivery_instructions,
    packed_at, packed_by_id,
    out_for_delivery_at, delivered_at,
    pickup_requested, picked_up_at,
    items_count, items_delivered, items_picked_up,
    staff_notes, patron_notes, volunteer_notes
) VALUES
-- Margaret Hoffman - completed delivery
(1, 1, 1, 1, 'delivered',
    '2026-04-22', '09:30', '10:00',
    '415 Oak Street, Little Schitt Creek, OH 43701', 'Ring doorbell twice.',
    '2026-04-22 08:30:00-04', 15,
    '2026-04-22 09:35:00-04', '2026-04-22 09:50:00-04',
    true, '2026-04-22 09:52:00-04',
    3, 3, 2,
    'Packed 2 large print mysteries and 1 audiobook.', 'Loved the last batch! More Agatha Christie if you have any.', 'Margaret was in good spirits. Returned 2 books from last delivery.'),

-- Robert Schneider - completed delivery
(2, 2, 1, 2, 'delivered',
    '2026-04-10', '10:00', '10:30',
    '720 Elm Drive, Little Schitt Creek, OH 43701', 'Use side door with ramp.',
    '2026-04-10 08:45:00-04', 15,
    '2026-04-10 10:05:00-04', '2026-04-10 10:20:00-04',
    true, '2026-04-10 10:22:00-04',
    3, 3, 1,
    'Westerns and WWII history per usual.', 'Need more Louis L''Amour if the library has any.', 'Mr. Schneider asked about audiobooks. Mentioned he has trouble reading small print now.'),

-- Dorothy Baker - completed delivery
(3, 3, 1, 3, 'delivered',
    '2026-04-08', '10:30', '11:00',
    '310 Birch Lane, Little Schitt Creek, OH 43701', 'Knock loudly.',
    '2026-04-08 08:30:00-04', 15,
    '2026-04-08 10:35:00-04', '2026-04-08 10:50:00-04',
    false, NULL,
    2, 2, 0,
    'Large print romance and a puzzle book.', NULL, 'Daughter Ruth answered the door. Dorothy was napping. Left books with Ruth.'),

-- Margaret Hoffman - next scheduled
(4, 1, NULL, NULL, 'scheduled',
    '2026-05-06', '10:00', '12:00',
    '415 Oak Street, Little Schitt Creek, OH 43701', 'Ring doorbell twice.',
    NULL, NULL,
    NULL, NULL,
    true, NULL,
    3, 0, 0,
    'She requested Agatha Christie and any new large print mysteries.', NULL, NULL),

-- Robert Schneider - next scheduled
(5, 2, 2, 1, 'scheduled',
    '2026-04-24', '10:00', '10:30',
    '720 Elm Drive, Little Schitt Creek, OH 43701', 'Use side door with ramp.',
    NULL, NULL,
    NULL, NULL,
    true, NULL,
    3, 0, 0,
    'Try audiobooks this time per his request. Westerns preferred.', NULL, NULL),

-- Dorothy Baker - next scheduled
(6, 3, 2, 2, 'scheduled',
    '2026-05-13', '10:30', '11:00',
    '310 Birch Lane, Little Schitt Creek, OH 43701', 'Knock loudly.',
    NULL, NULL,
    NULL, NULL,
    false, NULL,
    2, 0, 0,
    'Large print romance. Check if we have any Debbie Macomber she hasn''t read.', NULL, NULL);

SELECT setval('deliveries_id_seq', 6);

-- ============================================================================
-- DELIVERY REQUESTS (8)
-- Patron-initiated requests for homebound delivery
-- ============================================================================

INSERT INTO delivery_requests (
    id, user_id, item_id, approved_by_id, status, frequency,
    delivery_address, delivery_notes, preferred_window,
    created_at, updated_at,
    approved_at, delivered_at
) VALUES
(1, 16, 1, 15, 'completed', 'biweekly',
    '415 Oak Street, Little Schitt Creek, OH 43701', 'Large print if available', 'Morning',
    '2026-04-18 09:00:00-04', '2026-04-22 10:00:00-04',
    '2026-04-18 14:00:00-04', '2026-04-22 09:50:00-04'),

(2, 16, 6, 15, 'completed', 'biweekly',
    '415 Oak Street, Little Schitt Creek, OH 43701', NULL, 'Morning',
    '2026-04-18 09:05:00-04', '2026-04-22 10:00:00-04',
    '2026-04-18 14:00:00-04', '2026-04-22 09:50:00-04'),

(3, 17, 7, 15, 'completed', 'biweekly',
    '720 Elm Drive, Little Schitt Creek, OH 43701', 'Side door please', 'Morning',
    '2026-04-06 10:00:00-04', '2026-04-10 10:30:00-04',
    '2026-04-07 09:00:00-04', '2026-04-10 10:20:00-04'),

(4, 17, 40, 15, 'completed', 'biweekly',
    '720 Elm Drive, Little Schitt Creek, OH 43701', 'Loves Ohio history', 'Morning',
    '2026-04-06 10:05:00-04', '2026-04-10 10:30:00-04',
    '2026-04-07 09:00:00-04', '2026-04-10 10:20:00-04'),

(5, 24, 11, 15, 'completed', 'monthly',
    '310 Birch Lane, Little Schitt Creek, OH 43701', 'Large print romance', 'Late morning',
    '2026-04-04 11:00:00-04', '2026-04-08 11:00:00-04',
    '2026-04-05 10:00:00-04', '2026-04-08 10:50:00-04'),

(6, 16, 9, 15, 'approved', 'biweekly',
    '415 Oak Street, Little Schitt Creek, OH 43701', 'She liked Sandra Blake last time', 'Morning',
    '2026-04-23 08:00:00-04', '2026-04-23 14:00:00-04',
    '2026-04-23 14:00:00-04', NULL),

(7, 17, 75, 15, 'approved', 'biweekly',
    '720 Elm Drive, Little Schitt Creek, OH 43701', 'Trying audiobooks -- has a CD player', 'Morning',
    '2026-04-21 09:00:00-04', '2026-04-21 15:00:00-04',
    '2026-04-21 15:00:00-04', NULL),

(8, 20, 13, NULL, 'pending', 'weekly',
    '550 Walnut Avenue, Little Schitt Creek, OH 43701', 'Temporary homebound. Application still processing.', 'Afternoon',
    '2026-04-20 16:30:00-04', '2026-04-20 16:30:00-04',
    NULL, NULL);

SELECT setval('delivery_requests_id_seq', 8);

-- ============================================================================
-- DELIVERY ITEMS (15)
-- Items packed for specific deliveries
-- ============================================================================

INSERT INTO delivery_items (
    id, delivery_id, item_id, item_copy_id,
    item_title, item_author, item_format, item_barcode,
    status, selected_by_id, selection_reason, patron_requested
) VALUES
-- Delivery 1 (Margaret Hoffman, 2026-04-22)
(1, 1, 1, 1,
    'The Last Lantern on Birch Street', 'Margaret Holloway', 'book', '30001000001',
    'delivered', 15, 'Large print mystery, matches patron preference', true),
(2, 1, 6, 6,
    'A Thief Among the Stacks', 'Patricia Yuen', 'book', '30001000006',
    'delivered', 15, 'Mystery -- she loves library-themed stories', true),
(3, 1, 75, 75,
    'The Last Lantern on Birch Street', 'Margaret Holloway', 'audiobook', '30001000075',
    'delivered', 15, 'Audiobook version in case her eyes are tired', false),

-- Delivery 2 (Robert Schneider, 2026-04-10)
(4, 2, 7, 7,
    'Cold River Crossing', 'James Whitfield', 'book', '30001000007',
    'delivered', 15, 'Western-adjacent thriller per patron request', true),
(5, 2, 40, 40,
    'Iron and Fire: The Rise of Ohio Industry', 'Robert Garrison', 'book', '30001000040',
    'delivered', 15, 'Ohio history -- he specifically asked for this one', true),
(6, 2, 31, 31,
    'Dead Drop', 'Connor Hayes', 'book', '30001000031',
    'delivered', 15, 'Action thriller, similar to his usual reads', false),

-- Delivery 3 (Dorothy Baker, 2026-04-08)
(7, 3, 11, 11,
    'Wildflower Season', 'Allison Hart', 'book', '30001000011',
    'delivered', 15, 'Romance, large print available', true),
(8, 3, 13, 13,
    'Second Chance at Starlight', 'Kim Trevino', 'book', '30001000013',
    'delivered', 15, 'Romance, small-town setting she enjoys', false),

-- Delivery 4 (Margaret Hoffman, scheduled 2026-05-06)
(9, 4, 9, 9,
    'The Quiet Neighbor', 'Sandra Blake', 'book', '30001000009',
    'pending', 15, 'She liked Sandra Blake last time', true),
(10, 4, 3, 3,
    'Murder at the Maple Festival', 'Dennis Kurtz', 'book', '30001000003',
    'pending', 15, 'Ohio mystery, good fit for her taste', false),
(11, 4, 82, 82,
    'Murder at the Maple Festival', 'Dennis Kurtz', 'audiobook', '30001000082',
    'pending', 15, 'Audiobook backup', false),

-- Delivery 5 (Robert Schneider, scheduled 2026-04-24)
(12, 5, 75, 75,
    'The Last Lantern on Birch Street', 'Margaret Holloway', 'audiobook', '30001000075',
    'pending', 15, 'Trying audiobooks per his request', true),
(13, 5, 77, 77,
    'Dead Drop', 'Connor Hayes', 'audiobook', '30001000077',
    'pending', 15, 'Action audiobook', false),
(14, 5, 34, 34,
    'No Safe Distance', 'Rachel Nguyen', 'book', '30001000034',
    'pending', 15, 'Thriller in case he still wants print too', false),

-- Delivery 6 (Dorothy Baker, scheduled 2026-05-13)
(15, 6, 12, 12,
    'Wildflower Season', 'Allison Hart', 'book', '30001000012',
    'pending', 15, 'Another copy -- she wants to give one to her neighbor', false);

SELECT setval('delivery_items_id_seq', 15);

-- ============================================================================
-- HOMEBOUND ITEM REQUESTS (6)
-- Requests from homebound patrons for specific items or genres
-- ============================================================================

INSERT INTO homebound_item_requests (
    id, enrollment_id, request_type, title, author, description,
    item_id, fulfilled, fulfilled_in_delivery_id, staff_notes,
    created_at
) VALUES
(1, 1, 'specific_title', 'The Quiet Neighbor', 'Sandra Blake', NULL,
    5, false, NULL, 'Patron heard about this from a friend. Checking if copy is available.',
    '2026-04-23 08:00:00-04'),

(2, 1, 'genre', NULL, NULL, 'Any Agatha Christie we have in large print. She has already read And Then There Were None.',
    NULL, false, NULL, 'Check large print shelf and ILL if needed.',
    '2026-04-23 08:05:00-04'),

(3, 2, 'genre', NULL, NULL, 'Louis L''Amour westerns, any titles. Also interested in trying audiobooks.',
    NULL, true, 2, 'Pulled Hondo and Lonesome Dove from shelves.',
    '2026-04-05 09:00:00-04'),

(4, 2, 'specific_title', 'Iron and Fire: The Rise of Ohio Industry', 'Robert Garrison', NULL,
    40, true, 2, 'Had a copy on the shelf. He was thrilled.',
    '2026-04-05 09:05:00-04'),

(5, 3, 'genre', NULL, NULL, 'Large print romance. Debbie Macomber, Robyn Carr, or similar small-town romance authors.',
    NULL, true, 3, 'Pulled Wildflower Season and Second Chance at Starlight.',
    '2026-03-25 11:00:00-04'),

(6, 3, 'specific_title', NULL, NULL, 'A puzzle book or word search -- large print if possible. Something to keep her busy between deliveries.',
    NULL, false, NULL, 'Check with Children''s for large print activity books. Adult puzzle books on order.',
    '2026-04-10 10:00:00-04');

SELECT setval('homebound_item_requests_id_seq', 6);

-- ============================================================================
-- FOUND ITEM STORAGE LOCATIONS (3)
-- ============================================================================

INSERT INTO found_item_storage_locations (
    id, location_name, location_code, description, branch,
    max_items, current_item_count, is_secure_storage,
    requires_verification, access_restricted, is_active
) VALUES
(1, 'Front Desk', 'FRONT', 'Main circulation desk lost and found bin. Visible to staff, easy patron access.', 'Main Library',
    20, 4, false, false, false, true),

(2, 'Children''s Lost & Found', 'CHILD-LF', 'Bin near the children''s room exit. Checked weekly by children''s staff.', 'Main Library',
    15, 2, false, false, false, true),

(3, 'Staff Office', 'STAFF', 'Locked cabinet in staff office. For valuables, electronics, and items held past 30 days.', 'Main Library',
    10, 2, true, true, true, true);

SELECT setval('found_item_storage_locations_id_seq', 3);

-- ============================================================================
-- FOUND ITEMS (8)
-- ============================================================================

INSERT INTO found_items (
    id, description, category, color, brand_or_label, size, condition,
    additional_details, location_found, location_details,
    date_found, storage_location_id, secure_storage_flag, estimated_value,
    status, retention_period_days, retention_end_date,
    disposal_method, disposed_at, disposal_notes,
    found_by_id, staff_notes, logged_by_id
) VALUES
(1, 'Reading glasses, bifocal, gold wire frame', 'eyewear', 'gold', NULL, NULL, 'good',
    'No case. Prescription lenses.',
    'Adult Reading Area', 'On table near the window seats, second floor',
    '2026-04-10 14:00:00-04', 1, false, 15.00,
    'stored', 30, '2026-05-10 14:00:00-04',
    NULL, NULL, NULL,
    NULL, 'Common item -- we get 2-3 pairs a month. Posted on bulletin board.', 3),

(2, 'Stainless steel water bottle, 32oz', 'drinkware', 'blue', 'Hydro Flask', NULL, 'good',
    'Has a sticker on it that says LSC Panthers -- probably a high school student.',
    'Teen Area', 'Left on the couch by the graphic novels',
    '2026-04-12 16:30:00-04', 1, false, 40.00,
    'stored', 30, '2026-05-12 16:30:00-04',
    NULL, NULL, NULL,
    NULL, 'Nice bottle. Likely a teen patron. Asked teen librarian to check with regulars.', 5),

(3, 'Phone charger, USB-C with wall adapter', 'electronics', 'white', 'Apple', NULL, 'good',
    '20W USB-C power adapter and cable.',
    'Computer Lab', 'Plugged into outlet by workstation 3',
    '2026-04-15 11:00:00-04', 3, true, 25.00,
    'stored', 60, '2026-06-14 11:00:00-04',
    NULL, NULL, NULL,
    NULL, 'Moved to staff office. Electronics go in locked cabinet per policy.', 7),

(4, 'Compact umbrella, automatic open', 'accessories', 'black', 'totes', NULL, 'fair',
    'Some rust on the ferrule. Well-used.',
    'Front Entrance', 'Umbrella stand by the door',
    '2026-04-08 17:00:00-04', 1, false, 10.00,
    'stored', 30, '2026-05-08 17:00:00-04',
    NULL, NULL, NULL,
    NULL, 'Rainy day -- had 3 umbrellas left behind. Two were claimed same evening.', 3),

(5, 'Stuffed animal, well-loved plush bunny', 'children''s item', 'pink', NULL, 'small', 'fair',
    'Missing one eye. Clearly a child''s comfort item. Very loved.',
    'Children''s Room', 'Found in the storytime area after Saturday morning session',
    '2026-04-13 12:00:00-04', 2, false, NULL,
    'stored', 60, '2026-06-12 12:00:00-04',
    NULL, NULL, NULL,
    NULL, 'Priority item -- a kid is probably devastated. Posted on social media and called families from Saturday storytime sign-in.', 8),

(6, 'Spiral notebook, college ruled', 'stationery', 'green', 'Five Star', NULL, 'good',
    'About half full of handwritten notes. Looks like high school history class notes.',
    'Study Room B', 'Left on the table after a tutoring session',
    '2026-04-18 19:30:00-04', 1, false, 3.00,
    'stored', 14, '2026-05-02 19:30:00-04',
    NULL, NULL, NULL,
    NULL, 'Checked room reservation log -- session was booked by Ethan Martinez. Will call.', 5),

(7, 'Baseball cap, adjustable snapback', 'clothing', 'red', NULL, NULL, 'good',
    'Ohio State Buckeyes logo. Standard adult size.',
    'DVD Browsing Area', 'Hanging on the end cap of the DVD shelves',
    '2026-04-20 15:00:00-04', 1, false, 20.00,
    'stored', 30, '2026-05-20 15:00:00-04',
    NULL, NULL, NULL,
    NULL, 'OSU cap -- could be anyone in this town.', 3),

(8, 'Wireless earbuds in charging case', 'electronics', 'black', 'Samsung', NULL, 'good',
    'Galaxy Buds. Case still has charge. Earbuds inside.',
    'Adult Nonfiction', 'On top of the 600s shelves (technology section)',
    '2026-04-22 13:45:00-04', 3, true, 80.00,
    'stored', 60, '2026-06-21 13:45:00-04',
    NULL, NULL, NULL,
    NULL, 'Valuable electronics -- locked cabinet. Will hold 60 days per policy.', 7);

SELECT setval('found_items_id_seq', 8);

-- ============================================================================
-- COLLECTION RECOVERY PROJECT (1)
-- Needed as parent for damaged_items (project_id is NOT NULL)
-- ============================================================================

INSERT INTO collection_recovery_projects (
    id, project_name, project_description,
    disaster_type, disaster_date, affected_areas,
    estimated_items_affected, total_items_assessed, items_salvaged, items_lost,
    project_start, is_active, lead_staff_id,
    estimated_cost, actual_cost,
    assessment_procedure, treatment_procedures
) VALUES
(1, 'General Damage Assessment 2026', 'Ongoing tracking of items returned damaged by patrons or found damaged during routine shelf checks.',
    'patron_damage', '2026-01-01 00:00:00-05', '{"areas": ["Main Library - All Sections"]}',
    20, 5, 3, 1,
    '2026-01-01 00:00:00-05', true, 3,
    200.00, 85.50,
    'Visual inspection at check-in. Staff flags items using damage report form.',
    'Minor damage: repair in-house with book tape and glue. Major damage: assess replacement cost and withdraw.');

SELECT setval('collection_recovery_projects_id_seq', 1);

-- ============================================================================
-- DAMAGED ITEMS (5)
-- Items returned or found damaged
-- ============================================================================

INSERT INTO damaged_items (
    id, project_id, item_id, item_barcode, title, author,
    damage_type, damage_severity, damage_description,
    assessment_status, is_salvageable, salvage_method,
    estimated_repair_cost, replacement_cost,
    recovery_status, date_assessed, assessed_by_id,
    included_in_claim, claim_amount
) VALUES
(1, 1, 3, '30001000003', 'Murder at the Maple Festival', 'Dennis Kurtz',
    'liquid_damage', 'moderate', 'Coffee stain across pages 45-80. Pages warped and stuck together. Cover has ring stain.',
    'assessed', true, 'Interleave with wax paper and press. Cover can be cleaned.',
    5.00, 16.99,
    'in_progress', '2026-03-15 10:00:00-04', 3,
    false, NULL),

(2, 1, 85, '30001000085', 'Echoes of Home', NULL,
    'physical_damage', 'severe', 'DVD case cracked in half. Disc has deep scratches -- will not play past chapter 3. Looks like it was sat on.',
    'assessed', false, NULL,
    NULL, 19.99,
    'pending_replacement', '2026-03-22 11:00:00-04', 3,
    false, NULL),

(3, 1, 76, '30001000076', 'Wildflower Season', 'Allison Hart',
    'liquid_damage', 'severe', 'Audiobook CD case and all 8 discs water damaged. Case warped, disc labels peeling. Patron said it fell in the bathtub.',
    'assessed', false, NULL,
    NULL, 29.99,
    'withdrawn', '2026-04-01 09:00:00-04', 3,
    false, NULL),

(4, 1, 14, '30001000014', 'The Bakery on Vine', 'Rosa Delgado',
    'physical_damage', 'minor', 'Spine cracked at page 120. Front cover creased. Normal wear and tear accelerated by rough handling.',
    'assessed', true, 'Spine repair with book glue. Standard in-house repair.',
    3.00, 15.99,
    'repaired', '2026-04-05 14:00:00-04', 3,
    false, NULL),

(5, 1, 27, '30001000027', 'Still Life with Bread Crumbs', 'Daniel Reeves',
    'pest_damage', 'moderate', 'Mouse chewing on bottom edge of pages. About 15 pages affected. Patron stored it in their garage over winter.',
    'assessed', false, NULL,
    NULL, 24.99,
    'pending_replacement', '2026-04-18 10:30:00-04', 3,
    false, NULL);

SELECT setval('damaged_items_id_seq', 5);

COMMIT;
