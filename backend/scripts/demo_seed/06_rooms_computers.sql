-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 6: Rooms, computers, and reservations/sessions
-- rooms, room_reservations, computers, computer_reservations, computer_sessions

BEGIN;

-- Reset sequences
ALTER SEQUENCE rooms_id_seq RESTART WITH 1;
ALTER SEQUENCE room_reservations_id_seq RESTART WITH 1;
ALTER SEQUENCE computers_id_seq RESTART WITH 1;
ALTER SEQUENCE computer_reservations_id_seq RESTART WITH 1;
ALTER SEQUENCE computer_sessions_id_seq RESTART WITH 1;

-- ============================================================
-- ROOMS (5)
-- ============================================================
INSERT INTO rooms (id, name, description, branch_id, branch_name, room_type, capacity, floor, room_number,
    amenities, available_equipment, requires_approval, max_duration_minutes, min_duration_minutes,
    advance_booking_days, min_advance_hours, is_active, walk_in_enabled, walk_in_duration_minutes,
    enable_occupancy_sensor)
VALUES
(1, 'Study Room A', 'Small quiet study room for individual or paired work',
    1, 'Main Library', 'study_room'::roomtype, 2, '1st', '101',
    ARRAY['whiteboard', 'power_outlets'], '[{"id": "whiteboard", "name": "Whiteboard", "requires_staff": false}]'::jsonb,
    false, 120, 30, 14, 1, true, true, 60, false),

(2, 'Study Room B', 'Medium study room with whiteboard and display',
    1, 'Main Library', 'study_room'::roomtype, 4, '1st', '102',
    ARRAY['whiteboard', 'display_screen', 'power_outlets'], '[{"id": "screen", "name": "Display Screen", "requires_staff": false}]'::jsonb,
    false, 180, 30, 14, 1, true, true, 60, false),

(3, 'Community Room', 'Large meeting room for community events and organization meetings',
    1, 'Main Library', 'meeting_room'::roomtype, 50, '1st', '110',
    ARRAY['projector', 'screen', 'podium', 'sound_system', 'kitchenette', 'power_outlets'],
    '[{"id": "projector", "name": "Projector", "requires_staff": false},{"id": "microphone", "name": "Wireless Mic", "requires_staff": false},{"id": "laptop", "name": "Laptop", "requires_staff": true},{"id": "screen", "name": "Screen", "requires_staff": false}]'::jsonb,
    true, 240, 60, 30, 24, true, false, null, true),

(4, 'Computer Lab', 'Public computer lab with 15 workstations',
    1, 'Main Library', 'computer_lab'::roomtype, 15, '1st', '115',
    ARRAY['computers', 'printer', 'scanner', 'power_outlets'],
    '[{"id": "projector", "name": "Projector", "requires_staff": false},{"id": "screen", "name": "Screen", "requires_staff": false}]'::jsonb,
    true, 120, 30, 14, 2, true, false, null, false),

(5, 'Story Corner', 'Flexible event space for storytimes, author visits, and programs',
    1, 'Main Library', 'event_space'::roomtype, 30, '1st', '120',
    ARRAY['projector', 'screen', 'sound_system', 'children_furniture', 'craft_supplies', 'power_outlets'],
    '[{"id": "projector", "name": "Projector", "requires_staff": false},{"id": "microphone", "name": "Wireless Mic", "requires_staff": false},{"id": "screen", "name": "Screen", "requires_staff": false}]'::jsonb,
    true, 180, 30, 30, 24, true, false, null, false);

-- ============================================================
-- ROOM RESERVATIONS (18)
-- Mix of statuses, past/current/future, patron IDs 16-50
-- ============================================================
INSERT INTO room_reservations (room_id, patron_id, start_time, end_time, status, purpose, attendee_count,
    equipment_requested, contact_name, contact_email, is_recurring, is_walkin, approved_by, approved_at,
    checked_in_at, internal_notes)
VALUES
-- Completed: past study room bookings
(1, 18, '2026-04-15 10:00:00-04', '2026-04-15 12:00:00-04',
    'completed'::reservationstatus, 'GED study session', 1,
    NULL, NULL, NULL, false, false, NULL, NULL,
    '2026-04-15 09:58:00-04', NULL),

(2, 22, '2026-04-16 14:00:00-04', '2026-04-16 16:00:00-04',
    'completed'::reservationstatus, 'Group project work', 3,
    ARRAY['display_screen'], NULL, NULL, false, false, NULL, NULL,
    '2026-04-16 13:55:00-04', NULL),

(1, 35, '2026-04-17 09:00:00-04', '2026-04-17 11:00:00-04',
    'completed'::reservationstatus, 'Tutoring session', 2,
    NULL, NULL, NULL, false, false, NULL, NULL,
    '2026-04-17 09:02:00-04', NULL),

-- Completed: past community room booking (required approval)
(3, 28, '2026-04-12 13:00:00-04', '2026-04-12 16:00:00-04',
    'completed'::reservationstatus, 'Garden Club monthly meeting', 22,
    ARRAY['projector', 'microphone'], 'Martha Bellweather', 'martha.b@email.com',
    false, false, 3, '2026-04-10 09:00:00-04',
    '2026-04-12 12:50:00-04', 'Regular monthly booking, good group'),

(3, 40, '2026-04-19 10:00:00-04', '2026-04-19 13:00:00-04',
    'completed'::reservationstatus, 'Friends of the Library board meeting', 12,
    ARRAY['projector', 'laptop'], 'Diane Krochta', 'diane.k@email.com',
    false, false, 3, '2026-04-17 14:00:00-04',
    '2026-04-19 09:55:00-04', NULL),

-- Completed: past story corner event
(5, 42, '2026-04-18 10:30:00-04', '2026-04-18 11:30:00-04',
    'completed'::reservationstatus, 'Homeschool co-op storytime', 18,
    ARRAY['projector', 'screen'], 'Lisa Yates', 'lisa.y@email.com',
    false, false, 5, '2026-04-16 10:00:00-04',
    '2026-04-18 10:25:00-04', NULL),

-- Cancelled: patron cancelled in advance
(2, 30, '2026-04-20 10:00:00-04', '2026-04-20 12:00:00-04',
    'cancelled'::reservationstatus, 'Study group', 4,
    NULL, NULL, NULL, false, false, NULL, NULL,
    NULL, NULL),

-- Cancelled with reason
(3, 45, '2026-04-26 14:00:00-04', '2026-04-26 17:00:00-04',
    'cancelled'::reservationstatus, 'Cub Scout pack meeting', 30,
    ARRAY['projector'], 'Jeff Harding', 'jeff.h@email.com',
    false, false, 3, '2026-04-18 11:00:00-04',
    NULL, 'Patron called to cancel - scheduling conflict'),

-- No-show
(1, 25, '2026-04-21 14:00:00-04', '2026-04-21 16:00:00-04',
    'no_show'::reservationstatus, 'Quiet study', 1,
    NULL, NULL, NULL, false, false, NULL, NULL,
    NULL, 'Called patron, no answer. Marked no-show after 15 min.'),

-- Checked-in: currently in use today
(2, 19, '2026-04-23 09:00:00-04', '2026-04-23 11:00:00-04',
    'checked_in'::reservationstatus, 'Resume writing', 1,
    ARRAY['display_screen'], NULL, NULL, false, false, NULL, NULL,
    '2026-04-23 08:58:00-04', NULL),

(5, 33, '2026-04-23 10:00:00-04', '2026-04-23 11:30:00-04',
    'checked_in'::reservationstatus, 'Toddler storytime (staff-led)', 20,
    ARRAY['projector', 'microphone'], NULL, NULL,
    false, false, 5, '2026-04-21 09:00:00-04',
    '2026-04-23 09:50:00-04', 'Weekly program'),

-- Confirmed: upcoming today
(3, 38, '2026-04-23 14:00:00-04', '2026-04-23 17:00:00-04',
    'confirmed'::reservationstatus, 'Township trustees quarterly meeting', 15,
    ARRAY['projector', 'laptop', 'microphone'], 'Roger Simmons', 'rsimmons@twp.gov',
    false, false, 3, '2026-04-15 10:00:00-04',
    NULL, NULL),

(1, 20, '2026-04-23 13:00:00-04', '2026-04-23 15:00:00-04',
    'confirmed'::reservationstatus, 'Math tutoring', 2,
    NULL, NULL, NULL, false, false, NULL, NULL,
    NULL, NULL),

-- Confirmed: future dates
(2, 47, '2026-04-25 10:00:00-04', '2026-04-25 12:00:00-04',
    'confirmed'::reservationstatus, 'Book club discussion', 4,
    NULL, NULL, NULL, false, false, NULL, NULL,
    NULL, NULL),

(3, 16, '2026-04-28 18:00:00-04', '2026-04-28 20:00:00-04',
    'confirmed'::reservationstatus, 'Historical society lecture', 35,
    ARRAY['projector', 'laptop', 'microphone'], 'Harold Greenberg', 'hgreenberg@lschs.org',
    false, false, 3, '2026-04-20 09:00:00-04',
    NULL, NULL),

-- Pending: awaiting approval
(3, 50, '2026-05-03 10:00:00-04', '2026-05-03 14:00:00-04',
    'pending'::reservationstatus, 'Quilt guild workshop', 25,
    ARRAY['projector'], 'Betty Orman', 'betty.o@email.com',
    false, false, NULL, NULL,
    NULL, 'First-time booking, verify insurance'),

(5, 29, '2026-05-01 15:00:00-04', '2026-05-01 17:00:00-04',
    'pending'::reservationstatus, 'Teen poetry slam', 20,
    ARRAY['microphone', 'screen'], NULL, NULL,
    false, false, NULL, NULL,
    NULL, NULL),

-- Walk-in: currently active
(1, 44, '2026-04-23 10:00:00-04', '2026-04-23 11:00:00-04',
    'checked_in'::reservationstatus, 'Quick study', 1,
    NULL, NULL, NULL, false, true, NULL, NULL,
    '2026-04-23 10:00:00-04', 'Walk-in, room was available');

-- Set cancelled_at for cancelled reservations
UPDATE room_reservations SET cancelled_at = '2026-04-19 08:00:00-04', cancelled_by = 30, cancellation_reason = 'Schedule conflict'
WHERE room_id = 2 AND patron_id = 30 AND status = 'cancelled'::reservationstatus;

UPDATE room_reservations SET cancelled_at = '2026-04-22 16:00:00-04', cancelled_by = 45, cancellation_reason = 'Scheduling conflict with school event'
WHERE room_id = 3 AND patron_id = 45 AND status = 'cancelled'::reservationstatus;

-- ============================================================
-- COMPUTERS (8)
-- ============================================================
INSERT INTO computers (id, name, computer_number, description, branch_id, branch_name, location,
    computer_type, os_type, os_version, processor, ram_gb, storage_gb,
    installed_software, has_internet, internet_type,
    has_screen_reader, has_magnifier, has_keyboard_options, accessibility_features,
    has_print_release, print_balance_required,
    max_session_minutes, is_extendable, max_extension_minutes, max_extensions_per_day,
    status, is_active, last_maintenance_at, maintenance_notes)
VALUES
-- Adult PCs
(1, 'Public PC 1', 'PC-01', 'Adult public workstation near reference desk',
    1, 'Main Library', 'Main Floor - Reference Area',
    'adult'::computertype, 'Windows', '11 Pro', 'Intel i5-13400', 16, 256,
    ARRAY['LibreOffice', 'Firefox', 'Chrome', 'Adobe Reader', 'Zoom'],
    true, 'ethernet', false, false, false, NULL,
    true, false, 60, true, 30, 2,
    'available'::computerstatus, true, '2026-04-01 08:00:00-04', 'Quarterly maintenance complete'),

(2, 'Public PC 2', 'PC-02', 'Adult public workstation near reference desk',
    1, 'Main Library', 'Main Floor - Reference Area',
    'adult'::computertype, 'Windows', '11 Pro', 'Intel i5-13400', 16, 256,
    ARRAY['LibreOffice', 'Firefox', 'Chrome', 'Adobe Reader', 'Zoom'],
    true, 'ethernet', false, false, false, NULL,
    true, false, 60, true, 30, 2,
    'in_use'::computerstatus, true, '2026-04-01 08:00:00-04', 'Quarterly maintenance complete'),

(3, 'Public PC 3', 'PC-03', 'Adult public workstation by windows',
    1, 'Main Library', 'Main Floor - Window Bay',
    'adult'::computertype, 'Windows', '11 Pro', 'Intel i5-13400', 16, 256,
    ARRAY['LibreOffice', 'Firefox', 'Chrome', 'Adobe Reader', 'Zoom'],
    true, 'ethernet', false, false, false, NULL,
    true, false, 60, true, 30, 2,
    'available'::computerstatus, true, '2026-04-01 08:00:00-04', 'Quarterly maintenance complete'),

(4, 'Public PC 4', 'PC-04', 'Adult public workstation by windows',
    1, 'Main Library', 'Main Floor - Window Bay',
    'adult'::computertype, 'Windows', '11 Pro', 'Intel i5-13400', 16, 256,
    ARRAY['LibreOffice', 'Firefox', 'Chrome', 'Adobe Reader', 'Zoom'],
    true, 'ethernet', false, false, false, NULL,
    true, false, 60, true, 30, 2,
    'in_use'::computerstatus, true, '2026-04-01 08:00:00-04', 'Quarterly maintenance complete'),

-- Kids PCs
(5, 'Kids Computer 1', 'KIDS-01', 'Children''s area computer with educational software',
    1, 'Main Library', 'Children''s Room',
    'kids'::computertype, 'Windows', '11 Pro', 'Intel i5-13400', 8, 256,
    ARRAY['LibreOffice', 'Firefox', 'ABCmouse', 'Scratch', 'Typing Club'],
    true, 'ethernet', false, true, false, NULL,
    false, false, 30, true, 15, 1,
    'available'::computerstatus, true, '2026-04-01 08:00:00-04', 'Quarterly maintenance complete'),

(6, 'Kids Computer 2', 'KIDS-02', 'Children''s area computer with educational software',
    1, 'Main Library', 'Children''s Room',
    'kids'::computertype, 'Windows', '11 Pro', 'Intel i5-13400', 8, 256,
    ARRAY['LibreOffice', 'Firefox', 'ABCmouse', 'Scratch', 'Typing Club'],
    true, 'ethernet', false, true, false, NULL,
    false, false, 30, true, 15, 1,
    'available'::computerstatus, true, '2026-04-01 08:00:00-04', 'Quarterly maintenance complete'),

-- Teen PC
(7, 'Teen Computer 1', 'TEEN-01', 'Teen area workstation',
    1, 'Main Library', 'Teen Zone',
    'teen'::computertype, 'Windows', '11 Pro', 'Intel i5-13400', 16, 512,
    ARRAY['LibreOffice', 'Firefox', 'Chrome', 'Adobe Reader', 'Scratch', 'Blender', 'Audacity'],
    true, 'ethernet', false, false, false, NULL,
    true, false, 60, true, 30, 2,
    'available'::computerstatus, true, '2026-04-01 08:00:00-04', 'Quarterly maintenance complete'),

-- Accessible PC
(8, 'Accessible Workstation', 'ADA-01', 'ADA-compliant workstation with assistive technology',
    1, 'Main Library', 'Main Floor - Accessible Station',
    'accessible'::computertype, 'Windows', '11 Pro', 'Intel i7-13700', 32, 512,
    ARRAY['LibreOffice', 'Firefox', 'Chrome', 'Adobe Reader', 'JAWS', 'ZoomText', 'Dragon NaturallySpeaking'],
    true, 'ethernet', true, true, true,
    ARRAY['screen_reader', 'magnification', 'voice_recognition', 'adjustable_desk', 'trackball_mouse', 'large_print_keyboard'],
    true, false, 90, true, 30, 3,
    'maintenance'::computerstatus, true, '2026-04-22 08:00:00-04', 'JAWS update in progress, back online by EOD 4/23');

-- ============================================================
-- COMPUTER RESERVATIONS (12)
-- computationreservationstatus: pending, confirmed, in_session, completed, cancelled, no_show, extended
-- ============================================================
INSERT INTO computer_reservations (computer_id, patron_id, reserved_start_time, reserved_end_time, status,
    session_duration_minutes, is_guest_pass, checked_in_at, actual_start_time, actual_end_time,
    extensions_used, cancelled_at, cancelled_by, cancellation_reason,
    internal_notes, print_jobs_count)
VALUES
-- Completed: past sessions
(1, 20, '2026-04-15 10:00:00-04', '2026-04-15 11:00:00-04',
    'completed'::computationreservationstatus, 60, false,
    '2026-04-15 09:58:00-04', '2026-04-15 10:00:00-04', '2026-04-15 10:55:00-04',
    0, NULL, NULL, NULL, NULL, 2),

(3, 35, '2026-04-16 14:00:00-04', '2026-04-16 15:00:00-04',
    'completed'::computationreservationstatus, 60, false,
    '2026-04-16 14:02:00-04', '2026-04-16 14:02:00-04', '2026-04-16 15:00:00-04',
    0, NULL, NULL, NULL, NULL, 0),

(2, 42, '2026-04-17 09:00:00-04', '2026-04-17 10:30:00-04',
    'completed'::computationreservationstatus, 90, false,
    '2026-04-17 08:55:00-04', '2026-04-17 09:00:00-04', '2026-04-17 10:28:00-04',
    1, NULL, NULL, NULL, 'Extended 30 min for job application', 3),

(5, 23, '2026-04-18 10:00:00-04', '2026-04-18 10:30:00-04',
    'completed'::computationreservationstatus, 30, false,
    '2026-04-18 10:00:00-04', '2026-04-18 10:00:00-04', '2026-04-18 10:30:00-04',
    0, NULL, NULL, NULL, 'Parent present', 0),

(7, 27, '2026-04-19 15:00:00-04', '2026-04-19 16:00:00-04',
    'completed'::computationreservationstatus, 60, false,
    '2026-04-19 14:58:00-04', '2026-04-19 15:00:00-04', '2026-04-19 15:50:00-04',
    0, NULL, NULL, NULL, NULL, 1),

-- Guest pass completed
(1, NULL, '2026-04-20 13:00:00-04', '2026-04-20 14:00:00-04',
    'completed'::computationreservationstatus, 60, true,
    '2026-04-20 13:00:00-04', '2026-04-20 13:00:00-04', '2026-04-20 13:58:00-04',
    0, NULL, NULL, NULL, NULL, 0),

-- Cancelled
(4, 30, '2026-04-21 10:00:00-04', '2026-04-21 11:00:00-04',
    'cancelled'::computationreservationstatus, 60, false,
    NULL, NULL, NULL,
    0, '2026-04-20 18:00:00-04', 30, 'No longer needed', NULL, 0),

-- No-show
(3, 48, '2026-04-22 11:00:00-04', '2026-04-22 12:00:00-04',
    'no_show'::computationreservationstatus, 60, false,
    NULL, NULL, NULL,
    0, NULL, NULL, NULL, 'Waited 15 min, marked no-show', 0),

-- In-session: currently active today
(2, 19, '2026-04-23 09:30:00-04', '2026-04-23 10:30:00-04',
    'in_session'::computationreservationstatus, 60, false,
    '2026-04-23 09:28:00-04', '2026-04-23 09:30:00-04', NULL,
    0, NULL, NULL, NULL, NULL, 0),

(4, 36, '2026-04-23 09:00:00-04', '2026-04-23 10:00:00-04',
    'in_session'::computationreservationstatus, 60, false,
    '2026-04-23 09:00:00-04', '2026-04-23 09:00:00-04', NULL,
    0, NULL, NULL, NULL, 'Job search assistance', 1),

-- Confirmed: upcoming today
(1, 46, '2026-04-23 14:00:00-04', '2026-04-23 15:00:00-04',
    'confirmed'::computationreservationstatus, 60, false,
    NULL, NULL, NULL,
    0, NULL, NULL, NULL, NULL, 0),

-- Pending: future
(7, 17, '2026-04-24 15:00:00-04', '2026-04-24 16:00:00-04',
    'pending'::computationreservationstatus, 60, false,
    NULL, NULL, NULL,
    0, NULL, NULL, NULL, NULL, 0);

-- Set guest pass fields for the guest reservation
UPDATE computer_reservations SET guest_pass_code = 'GP-20260420-001', guest_name = 'Visitor - Sarah Chen', guest_email = 'schen.visitor@email.com'
WHERE is_guest_pass = true AND reserved_start_time = '2026-04-20 13:00:00-04';

-- ============================================================
-- COMPUTER SESSIONS (13)
-- computersessionstatus: active, ended, timed_out, terminated
-- ============================================================
INSERT INTO computer_sessions (patron_id, session_token, status, is_minor, patron_type, workstation_id,
    branch_location, content_filtering_enabled, minor_filtering_enabled,
    started_at, scheduled_end, ended_at, max_duration_minutes, extension_count,
    terminated_by_id, termination_reason, ip_address, reservation_id,
    computer_id, session_start_time, session_end_time, actual_end_time,
    auto_logout_at, auto_logout_executed, is_active, was_extended,
    warning_sent_at, user_initiated_logout, logoff_reason, print_jobs_count)
VALUES
-- Completed sessions (past)
(20, 'sess-20260415-001', 'ended'::computersessionstatus, false, 'adult', 'PC-01',
    'Main Floor - Reference Area', true, false,
    '2026-04-15 10:00:00-04', '2026-04-15 11:00:00-04', '2026-04-15 10:55:00-04',
    60, 0, NULL, NULL, '192.168.1.101', 1,
    1, '2026-04-15 10:00:00-04', '2026-04-15 11:00:00-04', '2026-04-15 10:55:00-04',
    NULL, false, false, false,
    '2026-04-15 10:50:00-04', true, 'User logged off', 2),

(35, 'sess-20260416-001', 'ended'::computersessionstatus, false, 'adult', 'PC-03',
    'Main Floor - Window Bay', true, false,
    '2026-04-16 14:02:00-04', '2026-04-16 15:00:00-04', '2026-04-16 15:00:00-04',
    60, 0, NULL, NULL, '192.168.1.103', 2,
    3, '2026-04-16 14:02:00-04', '2026-04-16 15:00:00-04', '2026-04-16 15:00:00-04',
    '2026-04-16 15:00:00-04', true, false, false,
    '2026-04-16 14:55:00-04', false, 'Session timed out', 0),

(42, 'sess-20260417-001', 'ended'::computersessionstatus, false, 'adult', 'PC-02',
    'Main Floor - Reference Area', true, false,
    '2026-04-17 09:00:00-04', '2026-04-17 10:30:00-04', '2026-04-17 10:28:00-04',
    90, 1, NULL, NULL, '192.168.1.102', 3,
    2, '2026-04-17 09:00:00-04', '2026-04-17 10:30:00-04', '2026-04-17 10:28:00-04',
    NULL, false, false, true,
    '2026-04-17 10:20:00-04', true, 'User logged off', 3),

(23, 'sess-20260418-001', 'ended'::computersessionstatus, true, 'juvenile', 'KIDS-01',
    'Children''s Room', true, true,
    '2026-04-18 10:00:00-04', '2026-04-18 10:30:00-04', '2026-04-18 10:30:00-04',
    30, 0, NULL, NULL, '192.168.1.105', 4,
    5, '2026-04-18 10:00:00-04', '2026-04-18 10:30:00-04', '2026-04-18 10:30:00-04',
    '2026-04-18 10:30:00-04', true, false, false,
    '2026-04-18 10:25:00-04', false, 'Session timed out', 0),

(27, 'sess-20260419-001', 'ended'::computersessionstatus, false, 'young_adult', 'TEEN-01',
    'Teen Zone', true, false,
    '2026-04-19 15:00:00-04', '2026-04-19 16:00:00-04', '2026-04-19 15:50:00-04',
    60, 0, NULL, NULL, '192.168.1.107', 5,
    7, '2026-04-19 15:00:00-04', '2026-04-19 16:00:00-04', '2026-04-19 15:50:00-04',
    NULL, false, false, false,
    '2026-04-19 15:50:00-04', true, 'User logged off', 1),

-- Guest session
(NULL, 'sess-20260420-guest', 'ended'::computersessionstatus, false, 'guest', 'PC-01',
    'Main Floor - Reference Area', true, false,
    '2026-04-20 13:00:00-04', '2026-04-20 14:00:00-04', '2026-04-20 13:58:00-04',
    60, 0, NULL, NULL, '192.168.1.101', 6,
    1, '2026-04-20 13:00:00-04', '2026-04-20 14:00:00-04', '2026-04-20 13:58:00-04',
    NULL, false, false, false,
    '2026-04-20 13:55:00-04', true, 'User logged off', 0),

-- Timed-out session
(31, 'sess-20260421-001', 'timed_out'::computersessionstatus, false, 'adult', 'PC-04',
    'Main Floor - Window Bay', true, false,
    '2026-04-21 11:00:00-04', '2026-04-21 12:00:00-04', '2026-04-21 12:00:00-04',
    60, 0, NULL, NULL, '192.168.1.104', NULL,
    4, '2026-04-21 11:00:00-04', '2026-04-21 12:00:00-04', '2026-04-21 12:00:00-04',
    '2026-04-21 12:00:00-04', true, false, false,
    '2026-04-21 11:55:00-04', false, 'Auto-logged off at session end', 0),

-- Terminated by staff
(49, 'sess-20260422-001', 'terminated'::computersessionstatus, false, 'adult', 'PC-03',
    'Main Floor - Window Bay', true, false,
    '2026-04-22 14:00:00-04', '2026-04-22 15:00:00-04', '2026-04-22 14:25:00-04',
    60, 0, 5, 'Inappropriate use - AUP violation', '192.168.1.103', NULL,
    3, '2026-04-22 14:00:00-04', '2026-04-22 15:00:00-04', '2026-04-22 14:25:00-04',
    NULL, false, false, false,
    NULL, false, 'Terminated by staff', 0),

-- Walk-in (no reservation)
(38, 'sess-20260422-002', 'ended'::computersessionstatus, false, 'adult', 'PC-01',
    'Main Floor - Reference Area', true, false,
    '2026-04-22 15:00:00-04', '2026-04-22 16:00:00-04', '2026-04-22 15:45:00-04',
    60, 0, NULL, NULL, '192.168.1.101', NULL,
    1, '2026-04-22 15:00:00-04', '2026-04-22 16:00:00-04', '2026-04-22 15:45:00-04',
    NULL, false, false, false,
    '2026-04-22 15:40:00-04', true, 'User logged off', 1),

-- Kids session (no reservation, walk-in)
(24, 'sess-20260422-003', 'ended'::computersessionstatus, true, 'juvenile', 'KIDS-02',
    'Children''s Room', true, true,
    '2026-04-22 10:00:00-04', '2026-04-22 10:30:00-04', '2026-04-22 10:28:00-04',
    30, 0, NULL, NULL, '192.168.1.106', NULL,
    6, '2026-04-22 10:00:00-04', '2026-04-22 10:30:00-04', '2026-04-22 10:28:00-04',
    NULL, false, false, false,
    '2026-04-22 10:25:00-04', true, 'User logged off', 0),

-- Active sessions (today, currently in use -- matches computer status in_use)
(19, 'sess-20260423-001', 'active'::computersessionstatus, false, 'adult', 'PC-02',
    'Main Floor - Reference Area', true, false,
    '2026-04-23 09:30:00-04', '2026-04-23 10:30:00-04', NULL,
    60, 0, NULL, NULL, '192.168.1.102', 9,
    2, '2026-04-23 09:30:00-04', '2026-04-23 10:30:00-04', NULL,
    NULL, false, true, false,
    NULL, false, NULL, 0),

(36, 'sess-20260423-002', 'active'::computersessionstatus, false, 'adult', 'PC-04',
    'Main Floor - Window Bay', true, false,
    '2026-04-23 09:00:00-04', '2026-04-23 10:00:00-04', NULL,
    60, 0, NULL, NULL, '192.168.1.104', 10,
    4, '2026-04-23 09:00:00-04', '2026-04-23 10:00:00-04', NULL,
    NULL, false, true, false,
    NULL, false, NULL, 1),

-- Extended session: patron got a 30-min extension
(16, 'sess-20260422-004', 'ended'::computersessionstatus, false, 'adult', 'PC-02',
    'Main Floor - Reference Area', true, false,
    '2026-04-22 09:00:00-04', '2026-04-22 10:30:00-04', '2026-04-22 10:25:00-04',
    90, 1, NULL, NULL, '192.168.1.102', NULL,
    2, '2026-04-22 09:00:00-04', '2026-04-22 10:30:00-04', '2026-04-22 10:25:00-04',
    NULL, false, false, true,
    '2026-04-22 10:20:00-04', true, 'User logged off', 4);

COMMIT;
