-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 35: Policies, EOD operations, fine policies, checklists, safety inspections, internet acceptances
-- policies (6), policy_acknowledgments (10), eod_templates (2), eod_sessions (6),
-- eod_tasks (12), fine_policies (4), checklist_templates (3), shift_checklist_sessions (3),
-- checklist_items (15), safety_inspections (4), internet_policy_acceptances (10)

BEGIN;

-- Cleanup existing data
DELETE FROM internet_policy_acceptances;
DELETE FROM safety_inspections;
DELETE FROM checklist_items;
DELETE FROM shift_checklist_sessions;
DELETE FROM checklist_templates;
DELETE FROM fine_policies;
DELETE FROM eod_tasks;
DELETE FROM eod_sessions;
DELETE FROM eod_templates;
DELETE FROM policy_acknowledgments;
DELETE FROM policies;

-- Reset sequences
ALTER SEQUENCE policies_id_seq RESTART WITH 1;
ALTER SEQUENCE policy_acknowledgments_id_seq RESTART WITH 1;
ALTER SEQUENCE eod_templates_id_seq RESTART WITH 1;
ALTER SEQUENCE eod_sessions_id_seq RESTART WITH 1;
ALTER SEQUENCE eod_tasks_id_seq RESTART WITH 1;
ALTER SEQUENCE fine_policies_id_seq RESTART WITH 1;
ALTER SEQUENCE checklist_templates_id_seq RESTART WITH 1;
ALTER SEQUENCE shift_checklist_sessions_id_seq RESTART WITH 1;
ALTER SEQUENCE checklist_items_id_seq RESTART WITH 1;
ALTER SEQUENCE safety_inspections_id_seq RESTART WITH 1;
ALTER SEQUENCE internet_policy_acceptances_id_seq RESTART WITH 1;

-- ============================================================
-- Policies
-- ============================================================

INSERT INTO policies (id, title, description, category, content, version, is_mandatory, effective_date, supersedes_policy_id) VALUES

(1, 'Circulation Policy',
 'Governs borrowing privileges, loan periods, renewals, and fines for all library materials.',
 'circulation',
 'The Little Schitt Creek Public Library provides free borrowing privileges to all registered cardholders in good standing. Adult borrowers may check out up to 25 items with a 21-day loan period for books and 7 days for DVDs and hotspots. Juvenile cardholders may check out up to 15 items. Renewals are permitted twice unless an item has holds. Overdue fines accrue at $0.10 per day for adult materials and $0.05 per day for juvenile materials, capped at the replacement cost of the item. Items more than 45 days overdue are considered lost and the patron account will be charged replacement cost plus a $5.00 processing fee. Patrons with fines exceeding $10.00 may not borrow additional materials until the balance is reduced below that threshold.',
 '3.1', true, '2025-07-01', NULL),

(2, 'Internet and Computer Use Policy',
 'Acceptable use policy for public computers, Wi-Fi, and internet access.',
 'technology',
 'The library provides free internet access and public computers as part of its mission to provide equitable access to information. Users must accept this policy before each session. Computer sessions are limited to 60 minutes when others are waiting, with one 30-minute extension available. Users may not access obscene or illegal material, install software, or alter system settings. The library uses basic content filtering as required by CIPA for E-rate compliance but does not monitor individual browsing activity. Printing costs $0.10 per black-and-white page and $0.25 per color page. Users are responsible for their own online safety and privacy. The library is not responsible for any data loss or damage to personal devices connected to library Wi-Fi. Minors under 13 must have a parent or guardian sign a consent form on file.',
 '2.0', true, '2025-01-15', NULL),

(3, 'Meeting Room Policy',
 'Rules and procedures for reserving and using library meeting rooms.',
 'facilities',
 'The Community Room and Study Room are available free of charge to nonprofit organizations, community groups, and individuals for meetings, programs, and study purposes. Reservations may be made up to 60 days in advance through the front desk or online. The Community Room seats 40 and includes a projector and screen. The Study Room seats 8. Rooms must be left in the condition in which they were found. Food and covered beverages are permitted in the Community Room only. No alcohol is permitted on library property. The library reserves the right to cancel reservations for library programming needs with 48 hours notice. Groups using the rooms may not charge admission fees or conduct direct sales. A staff member must be present in the building during all room use.',
 '2.2', true, '2024-09-01', NULL),

(4, 'Collection Development Policy',
 'Guidelines for selection, acquisition, weeding, and maintenance of library materials.',
 'collection',
 'The library selects materials to meet the informational, educational, recreational, and cultural needs of the Little Schitt Creek community. Selection is based on professional reviews, patron requests, community demographics, budget constraints, and collection balance. The library does not exclude materials based on the origin, background, or views of the creator. Challenges to materials are handled through the formal reconsideration process outlined in the appendix. The collection is reviewed annually using the CREW method, with items evaluated for condition, relevance, and usage. Donated materials are accepted with the understanding that they become library property and may be added to the collection, used in book sales, or recycled at the library''s discretion.',
 '4.0', true, '2025-03-01', NULL),

(5, 'Patron Conduct Policy',
 'Expected behavior standards for all library visitors.',
 'conduct',
 'The library welcomes all community members and strives to maintain a safe, comfortable environment for everyone. Patrons are expected to respect library property, staff, and other visitors. Disruptive behavior including loud conversations in quiet areas, harassment of any kind, damage to materials or property, and consumption of alcohol or illegal substances is prohibited. Patrons may be asked to leave for the day for policy violations. Repeated violations may result in suspension of library privileges for up to 90 days, with appeal available to the Director. Cell phone conversations should be taken to the lobby. Children under 8 must be accompanied by a responsible person age 14 or older. Service animals are welcome; emotional support animals are not permitted. The library is not responsible for unattended personal belongings.',
 '3.0', true, '2025-06-01', NULL),

(6, 'Privacy and Confidentiality Policy',
 'Protection of patron records and personally identifiable information.',
 'privacy',
 'The library protects the privacy of all patron records in accordance with Ohio Revised Code Section 149.432. Circulation records, registration information, and internet use logs are confidential and will not be disclosed to third parties except pursuant to a valid court order or subpoena. Staff will verify patron identity before discussing account details. The library retains circulation history for 6 months after return for statistical purposes, then purges individual identifying information. Patron registration data is retained for 3 years after last activity. The library does not sell or share patron data with any commercial entity. Patrons may request a copy of their personal data or request deletion of their account at any time.',
 '2.1', true, '2025-01-01', NULL);

-- ============================================================
-- Policy Acknowledgments
-- Staff onboarding IDs 1-3 map to users 8, 13, 10
-- ============================================================

INSERT INTO policy_acknowledgments (id, onboarding_id, policy_id, acknowledged_at, acknowledged_by_id, ip_address, notes) VALUES
(1,  1, 1, '2026-01-15 09:30:00-05', 8,  '192.168.1.10', NULL),
(2,  1, 2, '2026-01-15 09:32:00-05', 8,  '192.168.1.10', NULL),
(3,  1, 5, '2026-01-15 09:35:00-05', 8,  '192.168.1.10', NULL),
(4,  1, 6, '2026-01-15 09:37:00-05', 8,  '192.168.1.10', NULL),
(5,  2, 1, '2026-02-10 10:00:00-05', 13, '192.168.1.12', NULL),
(6,  2, 2, '2026-02-10 10:02:00-05', 13, '192.168.1.12', NULL),
(7,  2, 5, '2026-02-10 10:05:00-05', 13, '192.168.1.12', NULL),
(8,  3, 1, '2026-03-05 09:15:00-05', 10, '192.168.1.11', 'Reviewed during orientation with Maria'),
(9,  3, 2, '2026-03-05 09:18:00-05', 10, '192.168.1.11', NULL),
(10, 3, 5, '2026-03-05 09:20:00-05', 10, '192.168.1.11', NULL);

-- ============================================================
-- EOD Templates
-- ============================================================

INSERT INTO eod_templates (id, name, description, branch_location, is_active, estimated_duration_minutes, task_configs, created_by_id) VALUES
(1, 'Closing Checklist Main Floor',
 'End-of-day closing procedures for the main library floor including circulation, public areas, and building security.',
 'Main Library', true, 30,
 '{"sections": ["circulation", "public_areas", "security", "systems"]}',
 1),
(2, 'Closing Checklist Children''s',
 'End-of-day closing procedures for the children''s area including toy cleanup, program materials, and display maintenance.',
 'Main Library', true, 20,
 '{"sections": ["play_area", "program_materials", "displays", "safety"]}',
 9);

-- ============================================================
-- EOD Sessions
-- ============================================================

INSERT INTO eod_sessions (id, session_code, template_id, branch_location, closing_date, staff_id, assisted_by_ids, status, started_at, completed_at, total_duration_seconds, total_tasks, completed_tasks, failed_tasks, skipped_tasks, backup_status, backup_completed_at, backup_error_message, security_checks, statistics_summary, issues, notes, auto_logout_at, auto_logout_performed) VALUES
(1, 'EOD-2026-04-21-MAIN', 1, 'Main Library', '2026-04-21', 3, '[7]', 'completed',
 '2026-04-21 19:45:00-04', '2026-04-21 20:12:00-04', 1620, 6, 6, 0, 0,
 'completed', '2026-04-21 20:10:00-04', NULL,
 '{"doors_locked": true, "alarm_set": true, "lights_off": true}',
 '{"items_checked_in": 47, "holds_processed": 12}',
 NULL, 'Quiet Monday evening. All clear.', '2026-04-21 20:15:00-04', true),

(2, 'EOD-2026-04-21-KIDS', 2, 'Main Library', '2026-04-21', 9, NULL, 'completed',
 '2026-04-21 19:30:00-04', '2026-04-21 19:48:00-04', 1080, 4, 4, 0, 0,
 NULL, NULL, NULL,
 '{"play_area_clear": true, "supplies_stored": true}',
 '{"toys_sanitized": 15}',
 NULL, 'Storytime craft supplies put away. Puppet theater reset.', NULL, NULL),

(3, 'EOD-2026-04-22-MAIN', 1, 'Main Library', '2026-04-22', 7, '[8]', 'completed',
 '2026-04-22 19:50:00-04', '2026-04-22 20:18:00-04', 1680, 6, 5, 0, 1,
 'completed', '2026-04-22 20:15:00-04', NULL,
 '{"doors_locked": true, "alarm_set": true, "lights_off": true}',
 '{"items_checked_in": 63, "holds_processed": 8}',
 '["Restroom soap dispenser empty -- reported to maintenance"]',
 'Heavy traffic day. Book drop was overflowing.', '2026-04-22 20:20:00-04', true),

(4, 'EOD-2026-04-23-MAIN', 1, 'Main Library', '2026-04-23', 3, NULL, 'completed',
 '2026-04-23 19:48:00-04', '2026-04-23 20:15:00-04', 1620, 6, 6, 0, 0,
 'completed', '2026-04-23 20:12:00-04', NULL,
 '{"doors_locked": true, "alarm_set": true, "lights_off": true}',
 '{"items_checked_in": 38, "holds_processed": 15}',
 NULL, NULL, '2026-04-23 20:18:00-04', true),

(5, 'EOD-2026-04-23-KIDS', 2, 'Main Library', '2026-04-23', 9, '[12]', 'completed',
 '2026-04-23 19:35:00-04', '2026-04-23 19:52:00-04', 1020, 4, 4, 0, 0,
 NULL, NULL, NULL,
 '{"play_area_clear": true, "supplies_stored": true}',
 '{"toys_sanitized": 22}',
 NULL, 'Ashley helped reset the reading nook after teen study group.', NULL, NULL),

(6, 'EOD-2026-04-24-MAIN', 1, 'Main Library', '2026-04-24', 7, '[3]', 'completed',
 '2026-04-24 19:47:00-04', '2026-04-24 20:14:00-04', 1620, 6, 6, 0, 0,
 'completed', '2026-04-24 20:11:00-04', NULL,
 '{"doors_locked": true, "alarm_set": true, "lights_off": true}',
 '{"items_checked_in": 55, "holds_processed": 10}',
 NULL, 'David stayed to help with a large donation drop-off sorting.', '2026-04-24 20:17:00-04', true);

-- ============================================================
-- EOD Tasks (linked to sessions above)
-- ============================================================

INSERT INTO eod_tasks (id, session_id, task_type, display_name, status, task_data, started_at, completed_at, duration_seconds, assigned_to_id, completed_by_id, skip_reason, error_message) VALUES
-- Session 1 tasks (2026-04-21 Main)
(1,  1, 'circulation',  'Empty book drop and check in returns',   'completed', NULL, '2026-04-21 19:45:00-04', '2026-04-21 19:55:00-04', 600, 3, 3, NULL, NULL),
(2,  1, 'circulation',  'Process holds shelf',                    'completed', NULL, '2026-04-21 19:55:00-04', '2026-04-21 20:00:00-04', 300, 7, 7, NULL, NULL),
(3,  1, 'public_areas', 'Check and tidy restrooms',               'completed', NULL, '2026-04-21 20:00:00-04', '2026-04-21 20:03:00-04', 180, 7, 7, NULL, NULL),
(4,  1, 'public_areas', 'Straighten shelves and pick up loose items', 'completed', NULL, '2026-04-21 20:03:00-04', '2026-04-21 20:06:00-04', 180, 3, 3, NULL, NULL),
(5,  1, 'security',     'Lock all exterior doors and set alarm',  'completed', NULL, '2026-04-21 20:06:00-04', '2026-04-21 20:09:00-04', 180, 3, 3, NULL, NULL),
(6,  1, 'systems',      'Shut down public computers and printers','completed', NULL, '2026-04-21 20:09:00-04', '2026-04-21 20:12:00-04', 180, 7, 7, NULL, NULL),

-- Session 3 tasks (2026-04-22 Main -- one skipped)
(7,  3, 'circulation',  'Empty book drop and check in returns',   'completed', NULL, '2026-04-22 19:50:00-04', '2026-04-22 20:02:00-04', 720, 7, 7, NULL, NULL),
(8,  3, 'circulation',  'Process holds shelf',                    'completed', NULL, '2026-04-22 20:02:00-04', '2026-04-22 20:08:00-04', 360, 8, 8, NULL, NULL),
(9,  3, 'public_areas', 'Check and tidy restrooms',               'completed', NULL, '2026-04-22 20:08:00-04', '2026-04-22 20:11:00-04', 180, 8, 8, NULL, NULL),
(10, 3, 'public_areas', 'Straighten shelves and pick up loose items', 'skipped', NULL, '2026-04-22 20:11:00-04', NULL, NULL, 7, NULL, 'Ran late due to heavy book drop volume', NULL),
(11, 3, 'security',     'Lock all exterior doors and set alarm',  'completed', NULL, '2026-04-22 20:11:00-04', '2026-04-22 20:14:00-04', 180, 7, 7, NULL, NULL),
(12, 3, 'systems',      'Shut down public computers and printers','completed', NULL, '2026-04-22 20:14:00-04', '2026-04-22 20:18:00-04', 240, 7, 7, NULL, NULL);

-- ============================================================
-- Fine Policies
-- ============================================================

INSERT INTO fine_policies (id, name, description, policy_type, applies_to_item_types, applies_to_user_roles, fine_per_day, progressive_increase_percent, tiered_configuration, maximum_cap, grace_period_hours, minimum_fine_amount, maximum_daily_fine, is_active, applies_on_weekends, applies_on_holidays, created_by_id, created_at, updated_at) VALUES
(1, 'Adult Overdue - Standard',
 'Daily overdue fine for adult patrons on standard loan materials (books, audiobooks, magazines).',
 'daily_rate', 'book,audiobook,magazine', 'adult',
 0.10, 0.00, NULL, 5.00, 24, 0.10, 0.10,
 true, false, false, 1, '2025-07-01 09:00:00-04', '2025-07-01 09:00:00-04'),

(2, 'Juvenile Overdue - Standard',
 'Daily overdue fine for juvenile patrons. Reduced rate to encourage youth borrowing.',
 'daily_rate', 'book,audiobook,magazine', 'juvenile',
 0.05, 0.00, NULL, 3.00, 24, 0.05, 0.05,
 true, false, false, 1, '2025-07-01 09:00:00-04', '2025-07-01 09:00:00-04'),

(3, 'Lost Item Replacement',
 'Flat replacement cost assessed when an item is 45+ days overdue or reported lost by patron.',
 'maximum_cap', 'book,audiobook,dvd,magazine,equipment', 'adult,juvenile',
 0.00, 0.00, NULL, 50.00, 0, 5.00, 0.00,
 true, true, true, 1, '2025-07-01 09:00:00-04', '2025-07-01 09:00:00-04'),

(4, 'Damaged Item Fee',
 'Assessment for items returned with damage beyond normal wear. Amount varies by damage severity.',
 'tiered', 'book,audiobook,dvd,equipment', 'adult,juvenile',
 0.00, 0.00,
 '{"minor": 5.00, "moderate": 15.00, "severe": "replacement_cost"}',
 50.00, 0, 5.00, 0.00,
 true, true, true, 1, '2025-07-01 09:00:00-04', '2025-07-01 09:00:00-04');

-- ============================================================
-- Checklist Templates
-- ============================================================

INSERT INTO checklist_templates (id, organization_id, name, description, is_active, items, created_at, updated_at) VALUES
(1, 1, 'New Hire Orientation',
 'Onboarding checklist for new staff members covering policies, systems access, and facility orientation.',
 true,
 '[{"title": "Review employee handbook", "required": true}, {"title": "Complete policy acknowledgments", "required": true}, {"title": "ILS login and training", "required": true}, {"title": "Building tour and key assignment", "required": true}, {"title": "Emergency procedures review", "required": true}]',
 '2025-06-01 09:00:00-04', '2025-06-01 09:00:00-04'),

(2, 1, 'Opening Procedures',
 'Daily opening checklist for staff opening the library.',
 true,
 '[{"title": "Disarm alarm and unlock doors", "required": true}, {"title": "Boot public computers", "required": true}, {"title": "Check book drop", "required": true}, {"title": "Review daily calendar", "required": false}, {"title": "Verify cash drawer", "required": true}]',
 '2025-06-01 09:00:00-04', '2025-06-01 09:00:00-04'),

(3, 1, 'Event Setup',
 'Preparation checklist for library events and programs.',
 true,
 '[{"title": "Set up chairs and tables", "required": true}, {"title": "Test A/V equipment", "required": true}, {"title": "Post directional signage", "required": false}, {"title": "Prepare handouts and materials", "required": false}, {"title": "Verify refreshments", "required": false}]',
 '2025-06-01 09:00:00-04', '2025-06-01 09:00:00-04');

-- ============================================================
-- Shift Checklist Sessions (required FK target for checklist_items)
-- ============================================================

INSERT INTO shift_checklist_sessions (id, organization_id, staff_id, shift_date, shift_end_time, items_completed, total_items, is_completed, completed_at, notes) VALUES
(1, 1, 3,  '2026-04-21 09:00:00', '2026-04-21 09:25:00-04', 5, 5, true, '2026-04-21 09:25:00-04', 'Monday morning open. All systems go.'),
(2, 1, 7,  '2026-04-22 09:00:00', '2026-04-22 09:30:00-04', 5, 5, true, '2026-04-22 09:30:00-04', 'Book drop was full from weekend. Took extra time.'),
(3, 1, 15, '2026-04-23 14:00:00', '2026-04-23 14:40:00-04', 5, 5, true, '2026-04-23 14:40:00-04', 'Event setup for genealogy workshop.');

-- ============================================================
-- Checklist Items (linked to shift_checklist_sessions above)
-- ============================================================

INSERT INTO checklist_items (id, session_id, category, title, description, status, "order", required, completed_at, notes) VALUES
-- Session 1: Opening procedures (David, Mon 4/21)
(1,  1, 'wrap_up',      'Disarm alarm and unlock front doors', 'Use staff code to disarm. Unlock main entrance and side door.', 'completed', 1, true,  '2026-04-21 09:02:00-04', NULL),
(2,  1, 'wrap_up',      'Boot public computers and printers',  'Power on all 6 public PCs and both printers. Verify network.', 'completed', 2, true,  '2026-04-21 09:10:00-04', 'PC4 slow to boot, ran fine after startup'),
(3,  1, 'wrap_up',      'Check book drop and sort returns',    'Empty exterior book drop. Sort into check-in and shelving carts.', 'completed', 3, true,  '2026-04-21 09:18:00-04', NULL),
(4,  1, 'tomorrow',     'Review daily calendar and events',    'Check for scheduled programs, room reservations, deliveries.',     'completed', 4, false, '2026-04-21 09:20:00-04', 'Board meeting prep at 5pm'),
(5,  1, 'wrap_up',      'Verify cash drawer and receipt paper','Count opening cash, confirm receipt paper in printer.',            'completed', 5, true,  '2026-04-21 09:25:00-04', NULL),

-- Session 2: Opening procedures (Betty, Tue 4/22)
(6,  2, 'wrap_up',      'Disarm alarm and unlock front doors', 'Use staff code to disarm. Unlock main entrance and side door.', 'completed', 1, true,  '2026-04-22 09:03:00-04', NULL),
(7,  2, 'wrap_up',      'Boot public computers and printers',  'Power on all 6 public PCs and both printers. Verify network.', 'completed', 2, true,  '2026-04-22 09:12:00-04', NULL),
(8,  2, 'wrap_up',      'Check book drop and sort returns',    'Empty exterior book drop. Sort into check-in and shelving carts.', 'completed', 3, true,  '2026-04-22 09:25:00-04', 'Very full from weekend -- 3 carts worth'),
(9,  2, 'tomorrow',     'Review daily calendar and events',    'Check for scheduled programs, room reservations, deliveries.',     'completed', 4, false, '2026-04-22 09:27:00-04', NULL),
(10, 2, 'wrap_up',      'Verify cash drawer and receipt paper','Count opening cash, confirm receipt paper in printer.',            'completed', 5, true,  '2026-04-22 09:30:00-04', NULL),

-- Session 3: Event setup (Diana, Wed 4/23 -- genealogy workshop)
(11, 3, 'wrap_up',      'Set up chairs and tables',            'Community room: 20 chairs, 5 tables in classroom layout.',        'completed', 1, true,  '2026-04-23 14:10:00-04', NULL),
(12, 3, 'wrap_up',      'Test A/V equipment',                  'Projector, screen, laptop connection, speakers.',                 'completed', 2, true,  '2026-04-23 14:20:00-04', 'HDMI adapter needed for presenter laptop'),
(13, 3, 'celebration',  'Post directional signage',            'Signs at front entrance and hallway pointing to community room.', 'completed', 3, false, '2026-04-23 14:25:00-04', NULL),
(14, 3, 'wrap_up',      'Prepare handouts and materials',      'Print 25 copies of research guide and census worksheet.',         'completed', 4, false, '2026-04-23 14:35:00-04', 'Used color printer for the cover page'),
(15, 3, 'celebration',  'Verify refreshments',                 'Coffee, water, and cookies from Elmdale Bakery.',                 'completed', 5, false, '2026-04-23 14:40:00-04', 'Friends of the Library donated the cookies');

-- ============================================================
-- Safety Inspections
-- ============================================================

INSERT INTO safety_inspections (id, organization_id, inspection_type, location, last_inspection_date, next_inspection_due, frequency_months, regulatory_requirement, inspector_name, inspector_company, inspector_license, inspector_contact, findings, passed, critical_issues, non_critical_issues, remediation_required, remediation_deadline, remediation_completed, remediation_completion_date, remediation_verified, inspection_report, photos, notes) VALUES

(1, 1, 'fire_safety', 'Main Library - 142 Main Street',
 '2026-03-15', '2026-09-15', 6, true,
 'Gary Fulton', 'Schitt Creek Fire Marshal Office', 'FM-OH-4821', '740-555-0150',
 '[{"item": "Fire extinguishers", "status": "pass", "notes": "All 4 units inspected and tagged"}, {"item": "Smoke detectors", "status": "pass", "notes": "All 8 units functional"}, {"item": "Emergency exits", "status": "pass", "notes": "Clear and properly marked"}, {"item": "Sprinkler system", "status": "minor", "notes": "Head in storage room slightly corroded, monitor next visit"}]',
 true, 0, 1, false, NULL, NULL, NULL, NULL,
 '/inspections/fire_2026-03-15.pdf', NULL,
 'Annual fire inspection passed. Minor corrosion noted on one sprinkler head in storage room -- not actionable yet but flagged for monitoring.'),

(2, 1, 'building_code', 'Main Library - 142 Main Street',
 '2026-01-20', '2027-01-20', 12, true,
 'Darlene Hicks', 'Perry County Building Department', 'BCI-OH-2290', '740-555-0160',
 '[{"item": "Structural integrity", "status": "pass"}, {"item": "Egress compliance", "status": "pass"}, {"item": "Accessibility ramps", "status": "pass"}, {"item": "Parking lot surface", "status": "minor", "notes": "Two potholes in rear lot, recommend patching before winter"}]',
 true, 0, 1, true, '2026-06-01', true, '2026-04-10', true,
 '/inspections/building_2026-01-20.pdf', NULL,
 'Parking lot potholes patched by county maintenance crew April 10. Verified by Darlene via email.'),

(3, 1, 'electrical', 'Main Library - 142 Main Street',
 '2025-11-05', '2026-11-05', 12, true,
 'Ron Meeker', 'Meeker Electric LLC', 'EC-OH-11547', '740-555-0175',
 '[{"item": "Panel inspection", "status": "pass"}, {"item": "GFCI outlets", "status": "pass"}, {"item": "Emergency lighting", "status": "pass"}, {"item": "Surge protection", "status": "pass"}]',
 true, 0, 0, false, NULL, NULL, NULL, NULL,
 '/inspections/electrical_2025-11-05.pdf', NULL,
 'Full electrical inspection passed. All circuits within rated capacity. Emergency lighting battery backup tested and functional.'),

(4, 1, 'accessibility', 'Main Library - 142 Main Street',
 '2026-02-12', '2027-02-12', 12, true,
 'Patricia Owens', 'Ohio ADA Compliance Services', 'ADA-C-0893', '614-555-0200',
 '[{"item": "Entrance ramp grade", "status": "pass"}, {"item": "Door width clearances", "status": "pass"}, {"item": "Restroom accessibility", "status": "pass"}, {"item": "Signage (Braille)", "status": "minor", "notes": "Children''s room sign missing Braille plate"}, {"item": "Service counter height", "status": "pass"}]',
 true, 0, 1, true, '2026-04-30', true, '2026-03-20', true,
 '/inspections/ada_2026-02-12.pdf', NULL,
 'Braille plate ordered and installed on children''s room sign March 20. Kevin handled the install.');

-- ============================================================
-- Internet Policy Acceptances
-- ============================================================

INSERT INTO internet_policy_acceptances (id, patron_id, session_id, policy_type, policy_version, is_minor, patron_type, accepted_at, ip_address, user_agent, workstation_id, branch_location, device_mac_hash) VALUES
(1,  20,  'CS-2026-04-21-001', 'internet_use',   '2.0', false, 'adult',    '2026-04-21 10:15:00-04', '192.168.1.101', 'Mozilla/5.0 (Windows NT 10.0)', 'PC-01', 'Main Library', NULL),
(2,  25,  'CS-2026-04-21-002', 'internet_use',   '2.0', false, 'adult',    '2026-04-21 11:30:00-04', '192.168.1.102', 'Mozilla/5.0 (Windows NT 10.0)', 'PC-02', 'Main Library', NULL),
(3,  45,  'CS-2026-04-21-003', 'internet_use',   '2.0', true,  'juvenile', '2026-04-21 15:00:00-04', '192.168.1.103', 'Mozilla/5.0 (Windows NT 10.0)', 'PC-03', 'Main Library', NULL),
(4,  NULL,'CS-2026-04-22-001', 'wifi_access',    '2.0', false, 'adult',    '2026-04-22 09:45:00-04', '192.168.1.200', 'Mozilla/5.0 (Macintosh)', NULL, 'Main Library', 'a1b2c3d4e5f6'),
(5,  30,  'CS-2026-04-22-002', 'internet_use',   '2.0', false, 'adult',    '2026-04-22 13:20:00-04', '192.168.1.104', 'Mozilla/5.0 (Windows NT 10.0)', 'PC-04', 'Main Library', NULL),
(6,  55,  'CS-2026-04-22-003', 'minor_internet', '2.0', true,  'juvenile', '2026-04-22 15:45:00-04', '192.168.1.105', 'Mozilla/5.0 (Windows NT 10.0)', 'PC-05', 'Main Library', NULL),
(7,  35,  'CS-2026-04-23-001', 'internet_use',   '2.0', false, 'adult',    '2026-04-23 10:00:00-04', '192.168.1.101', 'Mozilla/5.0 (Windows NT 10.0)', 'PC-01', 'Main Library', NULL),
(8,  NULL,'CS-2026-04-23-002', 'wifi_access',    '2.0', false, 'adult',    '2026-04-23 10:30:00-04', '192.168.1.201', 'Mozilla/5.0 (Linux; Android 13)', NULL, 'Main Library', 'f6e5d4c3b2a1'),
(9,  40,  'CS-2026-04-23-003', 'computer_lab',   '2.0', false, 'adult',    '2026-04-23 14:00:00-04', '192.168.1.106', 'Mozilla/5.0 (Windows NT 10.0)', 'PC-06', 'Main Library', NULL),
(10, 50,  'CS-2026-04-24-001', 'internet_use',   '2.0', false, 'adult',    '2026-04-24 11:15:00-04', '192.168.1.102', 'Mozilla/5.0 (Windows NT 10.0)', 'PC-02', 'Main Library', NULL);

COMMIT;
