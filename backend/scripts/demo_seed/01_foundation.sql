-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 1: Foundation tables
-- library_systems, regions, branches, library_hours, branch_hours, permissions, role_permissions

BEGIN;

-- Reset sequences
ALTER SEQUENCE library_systems_id_seq RESTART WITH 1;
ALTER SEQUENCE regions_id_seq RESTART WITH 1;
ALTER SEQUENCE branches_id_seq RESTART WITH 1;
ALTER SEQUENCE library_hours_id_seq RESTART WITH 1;
ALTER SEQUENCE branch_hours_id_seq RESTART WITH 1;
ALTER SEQUENCE permissions_id_seq RESTART WITH 1;
ALTER SEQUENCE role_permissions_id_seq RESTART WITH 1;

-- Library System
INSERT INTO library_systems (id, code, name, legal_name, website, email, phone, address_line1, city, state, zip_code, country, timezone, governance_type, fiscal_year_start_month, is_active)
VALUES (1, 'LSCPL', 'Little Schitt Creek Public Library', 'Little Schitt Creek Public Library District', 'https://l30.org', 'info@littleschitt.com', '740-555-0100', '142 Main Street', 'Little Schitt Creek', 'OH', '43701', 'US', 'America/New_York', 'library_district', 1, true);

-- Region
INSERT INTO regions (id, library_system_id, code, name, description, is_active)
VALUES (1, 1, 'MAIN', 'Main Service Area', 'Primary service area for Little Schitt Creek and surrounding communities', true);

-- Branches
INSERT INTO branches (id, library_system_id, region_id, code, name, short_name, branch_type, status, phone, email, address_line1, city, state, zip_code, country, latitude, longitude, square_footage, parking_spaces, is_ada_accessible, has_meeting_rooms, has_computer_lab, has_makerspace, has_drive_through, has_book_drop, has_self_checkout, display_order, opened_date)
VALUES
(1, 1, 1, 'MAIN', 'Main Library', 'Main', 'main', 'open', '740-555-0100', 'main@littleschitt.com', '142 Main Street', 'Little Schitt Creek', 'OH', '43701', 'US', 39.9612, -82.0015, 8500, 25, true, true, true, true, false, true, true, 1, '1962-06-15'),
(2, 1, 1, 'BOOK', 'Bookmobile', 'Bookmobile', 'bookmobile', 'open', '740-555-0102', 'bookmobile@littleschitt.com', '142 Main Street', 'Little Schitt Creek', 'OH', '43701', 'US', 39.9612, -82.0015, null, null, true, false, false, false, false, false, false, 2, '2019-03-01');

-- Library Hours (system-wide defaults)
INSERT INTO library_hours (id, day_of_week, open_time, close_time, is_closed, label) VALUES
(1, 0, '13:00', '17:00', false, 'Sunday'),
(2, 1, '09:00', '20:00', false, 'Monday'),
(3, 2, '09:00', '20:00', false, 'Tuesday'),
(4, 3, '09:00', '20:00', false, 'Wednesday'),
(5, 4, '09:00', '20:00', false, 'Thursday'),
(6, 5, '09:00', '18:00', false, 'Friday'),
(7, 6, '10:00', '16:00', false, 'Saturday');

-- Branch Hours (Main Library)
INSERT INTO branch_hours (id, branch_id, day_of_week, is_closed, open_time, close_time) VALUES
(1,  1, 'sunday',    false, '13:00', '17:00'),
(2,  1, 'monday',    false, '09:00', '20:00'),
(3,  1, 'tuesday',   false, '09:00', '20:00'),
(4,  1, 'wednesday', false, '09:00', '20:00'),
(5,  1, 'thursday',  false, '09:00', '20:00'),
(6,  1, 'friday',    false, '09:00', '18:00'),
(7,  1, 'saturday',  false, '10:00', '16:00'),
(8,  2, 'sunday',    true,  null, null),
(9,  2, 'monday',    true,  null, null),
(10, 2, 'tuesday',   false, '10:00', '15:00'),
(11, 2, 'wednesday', false, '10:00', '15:00'),
(12, 2, 'thursday',  false, '10:00', '15:00'),
(13, 2, 'friday',    true,  null, null),
(14, 2, 'saturday',  false, '10:00', '14:00');

-- Core Permissions
INSERT INTO permissions (id, code, name, description, category) VALUES
(1,  'manage_users',        'Manage Users',          'Create, edit, deactivate user accounts', 'admin'),
(2,  'manage_catalog',      'Manage Catalog',        'Add, edit, delete catalog items', 'catalog'),
(3,  'manage_circulation',  'Manage Circulation',    'Check in/out, manage holds, fines', 'circulation'),
(4,  'manage_events',       'Manage Events',         'Create and manage events and programs', 'events'),
(5,  'manage_rooms',        'Manage Rooms',          'Manage room reservations', 'facilities'),
(6,  'manage_reports',      'Manage Reports',        'View and generate reports', 'admin'),
(7,  'manage_settings',     'Manage Settings',       'Change system settings', 'admin'),
(8,  'view_patron_info',    'View Patron Info',      'View patron account details', 'circulation'),
(9,  'manage_fines',        'Manage Fines',          'Waive and adjust fines', 'circulation'),
(10, 'manage_holds',        'Manage Holds',          'Place and manage holds', 'circulation'),
(11, 'manage_branches',     'Manage Branches',       'Edit branch info and hours', 'admin'),
(12, 'manage_volunteers',   'Manage Volunteers',     'Manage volunteer program', 'community'),
(13, 'manage_outreach',     'Manage Outreach',       'Manage outreach partnerships', 'community'),
(14, 'manage_reading_programs', 'Manage Reading Programs', 'Create and manage reading programs', 'programs'),
(15, 'manage_board',        'Manage Board',          'Board governance functions', 'admin'),
(16, 'manage_strategic',    'Manage Strategic Plan',  'Strategic planning functions', 'admin'),
(17, 'manage_staff',        'Manage Staff',          'Staff scheduling and HR', 'admin'),
(18, 'manage_legal',        'Manage Legal Clinic',   'Legal clinic management', 'community'),
(19, 'manage_makerspace',   'Manage Makerspace',     'Makerspace resources and bookings', 'facilities'),
(20, 'manage_computers',    'Manage Computers',      'Computer lab management', 'facilities'),
(21, 'checkout_items',      'Checkout Items',        'Perform checkouts', 'circulation'),
(22, 'checkin_items',       'Check In Items',        'Perform check-ins', 'circulation'),
(23, 'view_dashboard',      'View Dashboard',        'Access staff dashboard', 'admin'),
(24, 'manage_announcements','Manage Announcements',  'Create and publish announcements', 'admin'),
(25, 'manage_printing',     'Manage Printing',       'Manage print jobs and printers', 'facilities');

-- Role Permissions (map roles to permissions)
INSERT INTO role_permissions (id, role, permission_id) VALUES
-- super_admin gets everything
(1, 'super_admin', 1), (2, 'super_admin', 2), (3, 'super_admin', 3), (4, 'super_admin', 4),
(5, 'super_admin', 5), (6, 'super_admin', 6), (7, 'super_admin', 7), (8, 'super_admin', 8),
(9, 'super_admin', 9), (10, 'super_admin', 10), (11, 'super_admin', 11), (12, 'super_admin', 12),
(13, 'super_admin', 13), (14, 'super_admin', 14), (15, 'super_admin', 15), (16, 'super_admin', 16),
(17, 'super_admin', 17), (18, 'super_admin', 18), (19, 'super_admin', 19), (20, 'super_admin', 20),
(21, 'super_admin', 21), (22, 'super_admin', 22), (23, 'super_admin', 23), (24, 'super_admin', 24),
(25, 'super_admin', 25),
-- admin gets most things
(26, 'admin', 1), (27, 'admin', 2), (28, 'admin', 3), (29, 'admin', 4), (30, 'admin', 5),
(31, 'admin', 6), (32, 'admin', 8), (33, 'admin', 9), (34, 'admin', 10), (35, 'admin', 11),
(36, 'admin', 12), (37, 'admin', 13), (38, 'admin', 14), (39, 'admin', 17), (40, 'admin', 18),
(41, 'admin', 19), (42, 'admin', 20), (43, 'admin', 21), (44, 'admin', 22), (45, 'admin', 23),
(46, 'admin', 24), (47, 'admin', 25),
-- director gets admin + board + strategic
(48, 'director', 1), (49, 'director', 2), (50, 'director', 3), (51, 'director', 4), (52, 'director', 5),
(53, 'director', 6), (54, 'director', 7), (55, 'director', 8), (56, 'director', 9), (57, 'director', 10),
(58, 'director', 11), (59, 'director', 12), (60, 'director', 13), (61, 'director', 14), (62, 'director', 15),
(63, 'director', 16), (64, 'director', 17), (65, 'director', 18), (66, 'director', 19), (67, 'director', 20),
(68, 'director', 21), (69, 'director', 22), (70, 'director', 23), (71, 'director', 24), (72, 'director', 25),
-- staff gets circulation + events
(73, 'staff', 3), (74, 'staff', 4), (75, 'staff', 8), (76, 'staff', 9), (77, 'staff', 10),
(78, 'staff', 14), (79, 'staff', 20), (80, 'staff', 21), (81, 'staff', 22), (82, 'staff', 23),
(83, 'staff', 24), (84, 'staff', 25);

SELECT setval('library_systems_id_seq', (SELECT MAX(id) FROM library_systems));
SELECT setval('regions_id_seq', (SELECT MAX(id) FROM regions));
SELECT setval('branches_id_seq', (SELECT MAX(id) FROM branches));
SELECT setval('library_hours_id_seq', (SELECT MAX(id) FROM library_hours));
SELECT setval('branch_hours_id_seq', (SELECT MAX(id) FROM branch_hours));
SELECT setval('permissions_id_seq', (SELECT MAX(id) FROM permissions));
SELECT setval('role_permissions_id_seq', (SELECT MAX(id) FROM role_permissions));

COMMIT;
