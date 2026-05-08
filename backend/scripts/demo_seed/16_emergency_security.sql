-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 16: Emergency contacts, evacuation, medical equipment, security systems, threat response
-- emergency_contacts (3), rally_points (2), evacuation_routes (2), aed_locations (1),
-- first_aid_kit_locations (3), security_systems (3), emergency_lights (5),
-- camera_systems (4), door_locks (5), threat_response_plans (1),
-- panic_alert_notification_preferences (staff 1-15)

BEGIN;

-- Reset sequences
ALTER SEQUENCE emergency_contacts_id_seq RESTART WITH 1;
ALTER SEQUENCE rally_points_id_seq RESTART WITH 1;
ALTER SEQUENCE evacuation_routes_id_seq RESTART WITH 1;
ALTER SEQUENCE aed_locations_id_seq RESTART WITH 1;
ALTER SEQUENCE first_aid_kit_locations_id_seq RESTART WITH 1;
ALTER SEQUENCE security_systems_id_seq RESTART WITH 1;
ALTER SEQUENCE emergency_lights_id_seq RESTART WITH 1;
ALTER SEQUENCE camera_systems_id_seq RESTART WITH 1;
ALTER SEQUENCE door_locks_id_seq RESTART WITH 1;
ALTER SEQUENCE threat_response_plans_id_seq RESTART WITH 1;
ALTER SEQUENCE panic_alert_notification_preferences_id_seq RESTART WITH 1;

-- ============================================================
-- Emergency Contacts
-- ============================================================

INSERT INTO emergency_contacts (id, contact_type, name, phone_number, email, title, organization, user_id, is_active, available_24h, escalation_level, notes, created_at, updated_at) VALUES
(1, 'police_dispatch'::contacttype, 'Schitt Creek Police Department', '555-867-5309', 'dispatch@schittcreekpd.gov', 'Dispatch', 'Schitt Creek Police Department', NULL, true, true, 1, 'Primary law enforcement contact. Non-emergency line: 555-867-5300.', NOW(), NOW()),
(2, 'facilities'::contacttype, 'Schitt Creek Fire & Rescue', '555-867-5311', 'admin@schittcreekfire.gov', 'Station Dispatch', 'Schitt Creek Fire & Rescue', NULL, true, true, 1, 'Station 1 on Elm St, 3 minute response time.', NOW(), NOW()),
(3, 'facilities'::contacttype, 'Elmdale Regional Hospital', '555-842-7000', 'info@elmdalehospital.org', 'Emergency Department', 'Elmdale Regional Hospital', NULL, true, true, 1, '15 minutes by ambulance. Nearest trauma center.', NOW(), NOW());

-- ============================================================
-- Rally Points (insert before evacuation_routes due to FK)
-- ============================================================

INSERT INTO rally_points (id, branch_id, name, description, latitude, longitude, address, max_capacity, covered, assembly_instructions, is_primary, is_active, created_at, updated_at) VALUES
(1, 1, 'Main Parking Lot', 'Front parking lot at 142 Main St. Gather near the far end away from the building.', 44.7280, -79.8720, '142 Main St, Schitt Creek', 150, false, 'Move to the far end of the lot, away from the building entrance. Department heads take roll call. Do not re-enter until all-clear is given.', true, true, NOW(), NOW()),
(2, 1, 'St. Andrew Church Lot', 'Church parking lot directly across Main St from the library.', 44.7282, -79.8718, '139 Main St, Schitt Creek', 100, true, 'Cross Main St at the crosswalk. Assemble in the covered pavilion area. Wait for department heads to take attendance.', false, true, NOW(), NOW());

-- ============================================================
-- Evacuation Routes
-- ============================================================

INSERT INTO evacuation_routes (id, branch_id, route_name, description, starting_point, exit_point, rally_point_id, waypoints, estimated_duration_seconds, capacity, is_active, last_tested, created_at, updated_at) VALUES
(1, 1, 'Front Door Primary', 'Main evacuation route through front entrance to parking lot.', 'Main lobby', 'Front entrance at 142 Main St', 1, '["Proceed to main lobby", "Exit through front double doors", "Cross sidewalk to parking lot", "Assemble at far end of lot"]', 90, 100, true, '2026-03-15 10:00:00-04', NOW(), NOW()),
(2, 1, 'Rear Exit Secondary', 'Secondary route through staff corridor to rear exit, then around building to church lot.', 'Staff corridor near break room', 'Rear emergency exit', 2, '["Proceed to staff corridor", "Exit through rear emergency door", "Follow sidewalk around building to Main St", "Cross at crosswalk to church lot"]', 120, 60, true, '2026-03-15 10:00:00-04', NOW(), NOW());

-- ============================================================
-- AED Locations
-- ============================================================

INSERT INTO aed_locations (id, branch_id, location_description, room_number, floor, latitude, longitude, access_instructions, visible_signage, directional_signage, last_inspection_date, battery_installed, pads_installed, in_service) VALUES
(1, 1, 'Main entrance hallway, mounted on wall to the right of front doors', NULL, '1', 44.7280, -79.8720, 'Wall-mounted cabinet with break-glass cover. No code required.', true, true, '2026-04-01 09:00:00-04', '2025-10-01 00:00:00-04', '2025-10-01 00:00:00-04', true);

-- ============================================================
-- First Aid Kit Locations
-- ============================================================

INSERT INTO first_aid_kit_locations (id, branch_id, location_description, room_number, floor, access_instructions, visible_signage, staff_trained, kit_type, last_checked_date, in_service) VALUES
(1, 1, 'Behind circulation desk, lower cabinet', NULL, '1', 'Open bottom cabinet door behind circ desk. White case with red cross.', true, true, 'comprehensive', '2026-04-01 09:00:00-04', true),
(2, 1, 'Staff break room, wall-mounted cabinet', 'B102', '1', 'Wall cabinet next to microwave. Clearly labeled.', true, true, 'standard', '2026-04-01 09:00:00-04', true),
(3, 1, 'Makerspace workbench area', 'M201', '2', 'Red bag hanging on pegboard near laser cutter. Includes burn treatment supplies.', true, true, 'comprehensive', '2026-04-01 09:00:00-04', true);

-- ============================================================
-- Security Systems (parent records for cameras, locks, lights)
-- ============================================================

INSERT INTO security_systems (id, system_type, system_name, description, location, zone, area, status, is_connected, last_heartbeat, connection_timeout_seconds) VALUES
(1, 'camera', 'Verkada CCTV System', 'IP camera system covering entrances, public areas, and parking', '142 Main St', 'Building-wide', 'All areas', 'active', true, NOW(), 30),
(2, 'door_lock', 'Salto Access Control', 'Electronic door lock system with keycard and remote control', '142 Main St', 'Building-wide', 'All doors', 'active', true, NOW(), 30),
(3, 'emergency_lighting', 'Emergency Lighting Network', 'Battery-backed emergency and exit lighting throughout facility', '142 Main St', 'Building-wide', 'All areas', 'active', true, NOW(), 60);

-- ============================================================
-- Camera Systems
-- ============================================================

INSERT INTO camera_systems (id, security_system_id, camera_id, camera_name, location, angle, stream_url, recording_enabled, recording_storage, auto_record_on_alert, retention_days) VALUES
(1, 1, 'CAM-ENTRANCE-01', 'Front Entrance Camera', 'Main entrance exterior', 'overhead', NULL, true, 'local', true, 30),
(2, 1, 'CAM-CIRC-01', 'Circulation Desk Camera', 'Above circulation desk', 'overhead', NULL, true, 'local', true, 30),
(3, 1, 'CAM-PARKING-01', 'Parking Lot Camera', 'Front parking lot, pole-mounted', 'wide', NULL, true, 'local', true, 30),
(4, 1, 'CAM-REAR-01', 'Rear Door Camera', 'Rear emergency exit exterior', 'front', NULL, true, 'local', true, 30);

-- ============================================================
-- Door Locks
-- ============================================================

INSERT INTO door_locks (id, security_system_id, lock_id, lock_name, location, door_name, is_locked, is_accessible, last_state_change, can_control_remotely, lock_on_alert, unlock_on_alert) VALUES
(1, 2, 'LOCK-FRONT-01', 'Front Entrance Lock', 'Main entrance', 'Front Double Doors', false, true, NOW(), true, true, false),
(2, 2, 'LOCK-REAR-01', 'Rear Exit Lock', 'Rear hallway', 'Rear Emergency Exit', true, true, NOW(), true, true, false),
(3, 2, 'LOCK-STAFF-01', 'Staff Room Lock', 'Staff corridor', 'Staff Room Door', true, true, NOW(), true, true, false),
(4, 2, 'LOCK-SERVER-01', 'Server Room Lock', 'Staff corridor', 'Server Room Door', true, false, NOW(), true, true, false),
(5, 2, 'LOCK-MAKER-01', 'Makerspace Lock', 'Second floor', 'Makerspace Entry Door', false, true, NOW(), true, true, false);

-- ============================================================
-- Emergency Lights
-- ============================================================

INSERT INTO emergency_lights (id, security_system_id, light_id, light_name, location, zone, is_on, brightness_percent, activate_on_alert, strobe_enabled) VALUES
(1, 3, 'ELIGHT-LOBBY-01', 'Lobby Emergency Light', 'Main lobby ceiling', 'Lobby', false, 100, true, true),
(2, 3, 'ELIGHT-STACKS-01', 'Stacks Emergency Light', 'Adult stacks aisle 3', 'Stacks', false, 100, true, false),
(3, 3, 'ELIGHT-STAFF-01', 'Staff Corridor Light', 'Staff hallway', 'Staff Area', false, 100, true, false),
(4, 3, 'ELIGHT-REAR-01', 'Rear Exit Light', 'Above rear emergency exit', 'Rear Exit', false, 100, true, true),
(5, 3, 'ELIGHT-MAKER-01', 'Makerspace Emergency Light', 'Makerspace ceiling', 'Makerspace', false, 100, true, false);

-- ============================================================
-- Threat Response Plan
-- ============================================================

INSERT INTO threat_response_plans (id, branch_id, emergency_contact_name, emergency_contact_phone, emergency_contact_email, law_enforcement_liaison_name, law_enforcement_liaison_phone, law_enforcement_dispatch_center, law_enforcement_dispatch_phone, fire_department_contact, fire_department_phone, total_occupancy_capacity, main_entrance_address, alternative_entrance_address, security_personnel_assigned, access_control_enabled, cctv_enabled, last_drill_date, next_scheduled_drill, staff_trained_count, is_active, last_reviewed, reviewed_by_id, created_at, updated_at) VALUES
(1, 1, 'Marlene Weldon', '555-867-5400', 'marlene@schittcreeklibrary.org', 'Sgt. Dave Kurtz', '555-867-5305', 'Schitt Creek Police Dispatch', '555-867-5309', 'Schitt Creek Fire & Rescue', '555-867-5311', 120, '142 Main St, Schitt Creek', '144 Main St (rear entrance off alley)', 0, true, true, '2026-03-15 10:00:00-04', '2026-09-15 10:00:00-04', 12, true, '2026-04-01 14:00:00-04', 1, NOW(), NOW());

-- ============================================================
-- Panic Alert Notification Preferences (all 15 staff)
-- Directors/managers (1-3): all channels, receive alerts
-- Senior staff (4-8): email + in-app, receive alerts
-- General staff (9-15): in-app only, receive alerts
-- ============================================================

INSERT INTO panic_alert_notification_preferences (id, user_id, receive_panic_alerts, notify_via_email, notify_via_sms, notify_via_in_app, notify_for_all_branches, branch_ids, sound_enabled, vibration_enabled) VALUES
(1,  1,  true, true,  true,  true,  true, NULL, true,  true),
(2,  2,  true, true,  true,  true,  true, NULL, true,  true),
(3,  3,  true, true,  true,  true,  true, NULL, true,  true),
(4,  4,  true, true,  false, true,  true, NULL, false, true),
(5,  5,  true, true,  false, true,  true, NULL, false, true),
(6,  6,  true, true,  false, true,  true, NULL, false, true),
(7,  7,  true, true,  false, true,  true, NULL, false, true),
(8,  8,  true, true,  false, true,  true, NULL, false, true),
(9,  9,  true, false, false, true,  true, NULL, false, true),
(10, 10, true, false, false, true,  true, NULL, false, true),
(11, 11, true, false, false, true,  true, NULL, false, true),
(12, 12, true, false, false, true,  true, NULL, false, true),
(13, 13, true, false, false, true,  true, NULL, false, true),
(14, 14, true, false, false, true,  true, NULL, false, true),
(15, 15, true, false, false, true,  true, NULL, false, true);

COMMIT;
