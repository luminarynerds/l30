-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 13: Staff HR & Scheduling
-- Staff bios, certifications, shifts, scheduling profiles, PTO, training, professional development, check-in meetings

BEGIN;

-- ============================================================
-- Staff Bios (all 15 staff)
-- ============================================================
INSERT INTO staff_bios (user_id, staff_name, role, bio, fun_fact, favorite_book, years_of_service, is_visible, sort_order) VALUES
(1,  'Marlene Weldon',   'Director',                'Marlene leads the Little Schitt Creek Public Library with vision and heart. After 25 years in libraries, she has learned that the best strategic plans are the ones that put people first. She is passionate about community partnerships and accessible services.',                  'Once organized a 24-hour read-a-thon that raised $12,000 for new children''s books.',                  'Parable of the Sower by Octavia Butler',              8,  true,  1),
(2,  'Stevie Leigh',     'Assistant Director',      'Stevie oversees technology infrastructure, AI projects, digital collections, and the Makerspace. She is all about bringing libraries into the future with approachable, patron-centered tech.',                                                                                                                       'Speaks four languages fluently.',                                         'The House on Mango Street by Sandra Cisneros',       15, true,  2),
(3,  'David Brooks',    'Head of Circulation',     'David manages circulation operations including checkout, returns, holds, and interlibrary loan. He is known for resolving patron issues with patience.',                                                                                                                       'Has visited every county library in Ohio.',                               'The Hitchhiker''s Guide to the Galaxy by Douglas Adams', 12, true,  3),
(4,  'Lisa Patel',      'Head of Tech Services',   'Lisa manages cataloging, acquisitions, and collection maintenance. She implemented the library''s current ILS migration and maintains data integrity standards.',                                                                                                               'Built her first computer at age 11.',                                     'Coders by Clive Thompson',                           10, true,  4),
(5,  'Janet Ruiz',      'Reference Librarian',     'Janet specializes in genealogy, local history, and government documents. She leads the library''s community research assistance program.',                                                                                                                                      'Traced her family tree back to 1640.',                                    'Cien anos de soledad by Gabriel Garcia Marquez',     18, true,  5),
(6,  'Tom Nguyen',      'Reference Librarian',     'Tom focuses on digital literacy, business resources, and job seeking assistance. He coordinates the library''s technology help desk and digital inclusion programs.',                                                                                                            'Former software developer turned librarian.',                             'Snow Crash by Neal Stephenson',                       6, true,  6),
(7,  'Betty Wright',    'Circulation Clerk',       'Betty is a cornerstone of the circulation desk, greeting every patron by name. She handles daily operations with warmth and efficiency.',                                                                                                                                       'Has worked at the library longer than any other staff member.',           'To Kill a Mockingbird by Harper Lee',                25, true,  7),
(8,  'Carlos Garcia',   'Circulation Clerk',       'Carlos manages holds processing and shelving operations. He also assists with bilingual outreach to the Spanish-speaking community.',                                                                                                                                           'Coaches the local youth soccer team.',                                    'Don Quixote by Miguel de Cervantes',                  3, true,  8),
(9,  'Rachel Kim',      'Children''s Librarian',    'Rachel designs and leads all children''s programming including storytime, summer reading, and STEM activities. She creates inclusive programs for neurodiverse children.',                                                                                                       'Has a collection of over 200 picture books at home.',                     'Where the Wild Things Are by Maurice Sendak',         7, true,  9),
(10, 'Marcus Jackson',  'Teen Librarian',          'Marcus runs teen programming including the gaming club, creative writing workshops, and college prep sessions. He built strong connections with local schools.',                                                                                                                 'Won the regional library trivia championship twice.',                     'The Absolutely True Diary of a Part-Time Indian by Sherman Alexie', 4, true, 10),
(11, 'Kevin Murphy',    'IT & Systems',            'Kevin maintains the library''s technology infrastructure including the ILS, public computers, Wi-Fi, and 3D printing lab. He handles all system administration.',                                                                                                               'Built the library''s first Raspberry Pi lending kit.',                     'The Pragmatic Programmer by Hunt and Thomas',         5, true, 11),
(12, 'Ashley Taylor',   'Page',                    'Ashley shelves materials, maintains collection order, and assists with program setup. Currently studying library science at Kent State.',                                                                                                                                        'Can shelve a full cart in under 20 minutes.',                             'Six of Crows by Leigh Bardugo',                       2, true, 12),
(13, 'Jordan Hall',     'Page',                    'Jordan handles shelving, shelf reading, and helps maintain the children''s and teen areas. Plans to pursue a career in public libraries.',                                                                                                                                       'Designed the teen area bulletin board display.',                          'Percy Jackson and the Lightning Thief by Rick Riordan', 1, true, 13),
(14, 'Frank Kovacs',    'Bookmobile Driver',       'Frank drives and operates the bookmobile, bringing library services to underserved areas of the county. He also manages the homebound delivery program.',                                                                                                                       'Has driven over 50,000 miles on bookmobile routes.',                      'On the Road by Jack Kerouac',                        20, true, 14),
(15, 'Diana Osei',      'Outreach Coordinator',    'Diana coordinates community partnerships, outreach events, and the homebound delivery program. She builds relationships with schools, nursing homes, and community organizations.',                                                                                             'Organized the library''s first outdoor summer concert series.',           'Americanah by Chimamanda Ngozi Adichie',              4, true, 15);


-- ============================================================
-- Staff Certifications
-- ============================================================
INSERT INTO staff_certifications (user_id, organization_id, certification_type, certification_name, issuing_organization, obtained_date, expiration_date, is_active, renewal_required, renewal_frequency_months, credential_number, verified, verified_by_id, verified_date, notes) VALUES
-- CPR / First Aid -- required for public-facing staff
(1,  1, 'cpr_first_aid'::certificationtype,     'CPR/First Aid',                  'American Red Cross',            '2025-06-15', '2027-06-15', true,  true,  24, 'RC-2025-44812',  true, 2, '2025-06-20', NULL),
(2,  1, 'cpr_first_aid'::certificationtype,     'CPR/First Aid',                  'American Red Cross',            '2025-06-15', '2027-06-15', true,  true,  24, 'RC-2025-44813',  true, 1, '2025-06-20', NULL),
(3,  1, 'cpr_first_aid'::certificationtype,     'CPR/First Aid',                  'American Red Cross',            '2025-03-10', '2027-03-10', true,  true,  24, 'RC-2025-31004',  true, 1, '2025-03-15', NULL),
(9,  1, 'cpr_first_aid'::certificationtype,     'CPR/First Aid',                  'American Red Cross',            '2025-06-15', '2027-06-15', true,  true,  24, 'RC-2025-44815',  true, 2, '2025-06-20', NULL),
(14, 1, 'cpr_first_aid'::certificationtype,     'CPR/First Aid',                  'American Red Cross',            '2025-01-20', '2027-01-20', true,  true,  24, 'RC-2025-10220',  true, 1, '2025-01-25', NULL),
-- Mandatory Reporter
(1,  1, 'mandatory_reporter'::certificationtype, 'Ohio Mandatory Reporter',       'Ohio Dept of Job & Family Svcs', '2025-09-01', '2027-09-01', true, true,  24, 'MR-OH-2025-001', true, 2, '2025-09-05', NULL),
(9,  1, 'mandatory_reporter'::certificationtype, 'Ohio Mandatory Reporter',       'Ohio Dept of Job & Family Svcs', '2025-09-01', '2027-09-01', true, true,  24, 'MR-OH-2025-002', true, 2, '2025-09-05', 'Required for children''s services'),
(10, 1, 'mandatory_reporter'::certificationtype, 'Ohio Mandatory Reporter',       'Ohio Dept of Job & Family Svcs', '2025-09-01', '2027-09-01', true, true,  24, 'MR-OH-2025-003', true, 2, '2025-09-05', 'Required for teen services'),
-- Background Check
(12, 1, 'background_check'::certificationtype,   'BCI Background Check',          'Ohio Bureau of Criminal ID',    '2024-01-15', '2029-01-15', true, true,  60, 'BCI-2024-88712', true, 1, '2024-01-20', NULL),
(13, 1, 'background_check'::certificationtype,   'BCI Background Check',          'Ohio Bureau of Criminal ID',    '2025-05-10', '2030-05-10', true, true,  60, 'BCI-2025-55213', true, 1, '2025-05-15', NULL),
-- Data Protection
(4,  1, 'data_protection'::certificationtype,    'Library Data Privacy Cert',     'ALA Privacy Subcommittee',      '2025-04-01', '2026-04-01', true, true,  12, 'ALA-DP-2025-04', true, 1, '2025-04-05', 'Annual renewal required'),
(11, 1, 'data_protection'::certificationtype,    'Library Data Privacy Cert',     'ALA Privacy Subcommittee',      '2025-04-01', '2026-04-01', true, true,  12, 'ALA-DP-2025-11', true, 1, '2025-04-05', 'Annual renewal required'),
-- Accessibility Training
(6,  1, 'accessibility_training'::certificationtype, 'Digital Accessibility Cert', 'WebAIM',                       '2025-08-15', '2027-08-15', true, true,  24, 'WA-2025-06',     true, 1, '2025-08-20', NULL),
-- Library MLS
(1,  1, 'library_mls'::certificationtype,        'MLIS',                          'Kent State University',         '2014-05-15', NULL,         true, false, NULL, NULL,             true, 2, '2018-06-01', NULL),
(2,  1, 'library_mls'::certificationtype,        'MLIS',                          'University of Michigan',        '2008-05-10', NULL,         true, false, NULL, NULL,             true, 1, '2011-03-01', NULL),
(5,  1, 'library_mls'::certificationtype,        'MLIS',                          'Indiana University',            '2005-12-15', NULL,         true, false, NULL, NULL,             true, 1, '2008-01-01', NULL),
(9,  1, 'library_mls'::certificationtype,        'MLIS',                          'University of Illinois',        '2016-05-20', NULL,         true, false, NULL, NULL,             true, 1, '2019-04-01', NULL),
(10, 1, 'library_mls'::certificationtype,        'MLIS',                          'University of Pittsburgh',      '2019-05-15', NULL,         true, false, NULL, NULL,             true, 2, '2022-06-01', NULL);


-- ============================================================
-- Staff Scheduling Profiles (all 15 staff)
-- ============================================================
INSERT INTO staff_scheduling_profiles (staff_id, branch_id, employment_type, contracted_hours_per_week, min_hours_per_week, max_hours_per_week, skills, hire_date, seniority_level, max_consecutive_days, min_hours_between_shifts, max_weekend_shifts_per_month, max_closing_shifts_per_week, desirable_shift_score, is_active) VALUES
(1,  1, 'full_time'::employmenttype,  40, 36, 44, '["administration","reference","technology","cataloging"]'::json,    '2018-06-01', 10, 6, 10, 2, 2, 5.0, true),
(2,  1, 'full_time'::employmenttype,  40, 36, 44, '["administration","reference","training","multilingual"]'::json,    '2011-08-15', 9,  6, 10, 2, 2, 4.8, true),
(3,  1, 'full_time'::employmenttype,  40, 36, 44, '["circulation","ill","holds","customer_service"]'::json,            '2014-03-01', 8,  6, 10, 2, 3, 4.5, true),
(4,  1, 'full_time'::employmenttype,  40, 36, 44, '["cataloging","acquisitions","systems","data_management"]'::json,   '2016-07-10', 7,  6, 10, 2, 2, 4.3, true),
(5,  1, 'full_time'::employmenttype,  40, 36, 44, '["reference","genealogy","government_docs","research"]'::json,      '2008-02-01', 9,  5, 10, 2, 2, 4.7, true),
(6,  1, 'full_time'::employmenttype,  40, 36, 44, '["reference","digital_literacy","technology","training"]'::json,    '2020-09-01', 5,  6, 10, 2, 3, 4.0, true),
(7,  1, 'full_time'::employmenttype,  40, 36, 44, '["circulation","customer_service","shelving"]'::json,               '2001-05-15', 10, 5, 10, 2, 3, 4.9, true),
(8,  1, 'full_time'::employmenttype,  40, 36, 44, '["circulation","holds","bilingual_spanish","shelving"]'::json,      '2023-04-01', 3,  6, 10, 3, 3, 3.5, true),
(9,  1, 'full_time'::employmenttype,  40, 36, 44, '["childrens","storytime","stem","programming"]'::json,              '2019-08-15', 6,  5, 10, 2, 2, 4.2, true),
(10, 1, 'full_time'::employmenttype,  40, 36, 44, '["teen_services","gaming","college_prep","programming"]'::json,     '2022-06-01', 4,  6, 10, 2, 3, 3.8, true),
(11, 1, 'full_time'::employmenttype,  40, 36, 44, '["it","systems_admin","networking","3d_printing"]'::json,           '2021-03-15', 5,  6, 10, 1, 2, 4.0, true),
(12, 1, 'part_time'::employmenttype,  20, 12, 24, '["shelving","shelf_reading","program_setup"]'::json,                '2024-08-15', 1,  4,  8, 2, 2, 2.5, true),
(13, 1, 'part_time'::employmenttype,  20, 12, 24, '["shelving","shelf_reading","childrens_area"]'::json,               '2025-06-01', 1,  4,  8, 2, 2, 2.5, true),
(14, 2, 'full_time'::employmenttype,  40, 36, 44, '["bookmobile","driving","outreach","homebound"]'::json,             '2006-10-01', 9,  5, 10, 2, 0, 4.6, true),
(15, 1, 'full_time'::employmenttype,  40, 36, 44, '["outreach","partnerships","programming","marketing"]'::json,       '2022-09-01', 4,  6, 10, 2, 2, 3.8, true);


-- ============================================================
-- Staff Shifts (Mon-Sat schedule, week of 2026-04-20)
-- Library hours: Mon-Thu 9am-8pm, Fri 9am-6pm, Sat 10am-4pm
-- ============================================================
INSERT INTO staff_shifts (branch_id, staff_id, shift_date, shift_type, status, scheduled_start, scheduled_end, scheduled_hours, is_overtime, is_holiday, is_weekend, notes) VALUES
-- Monday 2026-04-20
(1, 1,  '2026-04-20', 'full_day'::shifttype, 'completed'::shiftstatus, '08:30', '17:00', 8.0,  false, false, false, NULL),
(1, 2,  '2026-04-20', 'full_day'::shifttype, 'completed'::shiftstatus, '08:30', '17:00', 8.0,  false, false, false, NULL),
(1, 3,  '2026-04-20', 'opening'::shifttype,  'completed'::shiftstatus, '08:30', '17:00', 8.0,  false, false, false, NULL),
(1, 5,  '2026-04-20', 'full_day'::shifttype, 'completed'::shiftstatus, '09:00', '17:30', 8.0,  false, false, false, NULL),
(1, 7,  '2026-04-20', 'opening'::shifttype,  'completed'::shiftstatus, '08:30', '17:00', 8.0,  false, false, false, NULL),
(1, 9,  '2026-04-20', 'full_day'::shifttype, 'completed'::shiftstatus, '09:00', '17:30', 8.0,  false, false, false, 'Storytime prep'),
(1, 11, '2026-04-20', 'full_day'::shifttype, 'completed'::shiftstatus, '08:00', '16:30', 8.0,  false, false, false, NULL),
(1, 12, '2026-04-20', 'partial'::shifttype,  'completed'::shiftstatus, '15:00', '19:00', 4.0,  false, false, false, NULL),
(2, 14, '2026-04-20', 'full_day'::shifttype, 'completed'::shiftstatus, '08:00', '16:30', 8.0,  false, false, false, 'Route: north county'),

-- Tuesday 2026-04-21
(1, 1,  '2026-04-21', 'full_day'::shifttype, 'completed'::shiftstatus, '08:30', '17:00', 8.0,  false, false, false, NULL),
(1, 3,  '2026-04-21', 'full_day'::shifttype, 'completed'::shiftstatus, '09:00', '17:30', 8.0,  false, false, false, NULL),
(1, 4,  '2026-04-21', 'full_day'::shifttype, 'completed'::shiftstatus, '08:30', '17:00', 8.0,  false, false, false, NULL),
(1, 6,  '2026-04-21', 'closing'::shifttype,  'completed'::shiftstatus, '12:00', '20:30', 8.0,  false, false, false, NULL),
(1, 8,  '2026-04-21', 'closing'::shifttype,  'completed'::shiftstatus, '12:00', '20:30', 8.0,  false, false, false, NULL),
(1, 10, '2026-04-21', 'closing'::shifttype,  'completed'::shiftstatus, '12:00', '20:30', 8.0,  false, false, false, 'Teen gaming night'),
(1, 13, '2026-04-21', 'partial'::shifttype,  'completed'::shiftstatus, '15:00', '19:00', 4.0,  false, false, false, NULL),
(1, 15, '2026-04-21', 'full_day'::shifttype, 'completed'::shiftstatus, '09:00', '17:30', 8.0,  false, false, false, 'School visit planning'),

-- Wednesday 2026-04-22
(1, 1,  '2026-04-22', 'full_day'::shifttype, 'completed'::shiftstatus, '08:30', '17:00', 8.0,  false, false, false, NULL),
(1, 2,  '2026-04-22', 'full_day'::shifttype, 'completed'::shiftstatus, '08:30', '17:00', 8.0,  false, false, false, 'Staff meeting'),
(1, 4,  '2026-04-22', 'full_day'::shifttype, 'completed'::shiftstatus, '08:30', '17:00', 8.0,  false, false, false, NULL),
(1, 5,  '2026-04-22', 'full_day'::shifttype, 'completed'::shiftstatus, '09:00', '17:30', 8.0,  false, false, false, NULL),
(1, 7,  '2026-04-22', 'closing'::shifttype,  'completed'::shiftstatus, '12:00', '20:30', 8.0,  false, false, false, NULL),
(1, 9,  '2026-04-22', 'full_day'::shifttype, 'completed'::shiftstatus, '09:00', '17:30', 8.0,  false, false, false, 'Toddler storytime'),
(1, 11, '2026-04-22', 'full_day'::shifttype, 'completed'::shiftstatus, '08:00', '16:30', 8.0,  false, false, false, 'Server maintenance window'),
(1, 12, '2026-04-22', 'partial'::shifttype,  'completed'::shiftstatus, '15:00', '19:00', 4.0,  false, false, false, NULL),
(2, 14, '2026-04-22', 'full_day'::shifttype, 'completed'::shiftstatus, '08:00', '16:30', 8.0,  false, false, false, 'Route: south county'),

-- Thursday 2026-04-23 (today)
(1, 1,  '2026-04-23', 'full_day'::shifttype, 'assigned'::shiftstatus,  '08:30', '17:00', 8.0,  false, false, false, NULL),
(1, 2,  '2026-04-23', 'full_day'::shifttype, 'assigned'::shiftstatus,  '08:30', '17:00', 8.0,  false, false, false, NULL),
(1, 3,  '2026-04-23', 'closing'::shifttype,  'assigned'::shiftstatus,  '12:00', '20:30', 8.0,  false, false, false, NULL),
(1, 6,  '2026-04-23', 'closing'::shifttype,  'assigned'::shiftstatus,  '12:00', '20:30', 8.0,  false, false, false, 'Tech help desk'),
(1, 8,  '2026-04-23', 'closing'::shifttype,  'assigned'::shiftstatus,  '12:00', '20:30', 8.0,  false, false, false, NULL),
(1, 10, '2026-04-23', 'closing'::shifttype,  'assigned'::shiftstatus,  '12:00', '20:30', 8.0,  false, false, false, NULL),
(1, 15, '2026-04-23', 'full_day'::shifttype, 'assigned'::shiftstatus,  '09:00', '17:30', 8.0,  false, false, false, 'Nursing home visit'),
(1, 13, '2026-04-23', 'partial'::shifttype,  'assigned'::shiftstatus,  '15:00', '19:00', 4.0,  false, false, false, NULL),
(2, 14, '2026-04-23', 'full_day'::shifttype, 'assigned'::shiftstatus,  '08:00', '16:30', 8.0,  false, false, false, 'Route: east county'),

-- Friday 2026-04-24
(1, 1,  '2026-04-24', 'full_day'::shifttype, 'assigned'::shiftstatus,  '08:30', '16:30', 7.5,  false, false, false, NULL),
(1, 3,  '2026-04-24', 'opening'::shifttype,  'assigned'::shiftstatus,  '08:30', '16:30', 7.5,  false, false, false, NULL),
(1, 4,  '2026-04-24', 'full_day'::shifttype, 'assigned'::shiftstatus,  '08:30', '16:30', 7.5,  false, false, false, NULL),
(1, 5,  '2026-04-24', 'full_day'::shifttype, 'assigned'::shiftstatus,  '09:00', '17:00', 7.5,  false, false, false, NULL),
(1, 7,  '2026-04-24', 'opening'::shifttype,  'assigned'::shiftstatus,  '08:30', '16:30', 7.5,  false, false, false, NULL),
(1, 9,  '2026-04-24', 'full_day'::shifttype, 'assigned'::shiftstatus,  '09:00', '17:00', 7.5,  false, false, false, 'Family storytime'),
(1, 11, '2026-04-24', 'full_day'::shifttype, 'assigned'::shiftstatus,  '08:00', '15:30', 7.0,  false, false, false, NULL),
(1, 12, '2026-04-24', 'partial'::shifttype,  'assigned'::shiftstatus,  '12:00', '16:00', 4.0,  false, false, false, NULL),

-- Saturday 2026-04-25
(1, 3,  '2026-04-25', 'full_day'::shifttype, 'assigned'::shiftstatus,  '09:30', '16:30', 6.0, false, false, true,  NULL),
(1, 6,  '2026-04-25', 'full_day'::shifttype, 'assigned'::shiftstatus,  '09:30', '16:30', 6.0, false, false, true,  'Saturday tech help'),
(1, 8,  '2026-04-25', 'full_day'::shifttype, 'assigned'::shiftstatus,  '09:30', '16:30', 6.0, false, false, true,  NULL),
(1, 10, '2026-04-25', 'full_day'::shifttype, 'assigned'::shiftstatus,  '09:30', '16:30', 6.0, false, false, true,  'Teen Saturday program'),
(1, 13, '2026-04-25', 'partial'::shifttype,  'assigned'::shiftstatus,  '09:30', '14:00', 4.0, false, false, true,  NULL);


-- ============================================================
-- PTO Balances (all 15 staff, year 2026)
-- ============================================================
INSERT INTO pto_balance (user_id, pto_type, annual_allotment, accrued_days, used_days, pending_days, carryover_days, carryover_limit, year, last_accrual_date) VALUES
-- Vacation
(1,  'vacation'::ptotype, 20, 20, 3,  0, 2, 5, 2026, '2026-04-01'),
(2,  'vacation'::ptotype, 20, 20, 5,  2, 3, 5, 2026, '2026-04-01'),
(3,  'vacation'::ptotype, 18, 18, 2,  0, 1, 5, 2026, '2026-04-01'),
(4,  'vacation'::ptotype, 18, 18, 1,  0, 0, 5, 2026, '2026-04-01'),
(5,  'vacation'::ptotype, 20, 20, 4,  0, 5, 5, 2026, '2026-04-01'),
(6,  'vacation'::ptotype, 15, 15, 2,  3, 0, 5, 2026, '2026-04-01'),
(7,  'vacation'::ptotype, 22, 22, 6,  0, 5, 5, 2026, '2026-04-01'),
(8,  'vacation'::ptotype, 12, 12, 0,  0, 0, 5, 2026, '2026-04-01'),
(9,  'vacation'::ptotype, 18, 18, 3,  0, 2, 5, 2026, '2026-04-01'),
(10, 'vacation'::ptotype, 15, 15, 1,  0, 0, 5, 2026, '2026-04-01'),
(11, 'vacation'::ptotype, 15, 15, 2,  0, 1, 5, 2026, '2026-04-01'),
(12, 'vacation'::ptotype,  5,  5, 0,  0, 0, 2, 2026, '2026-04-01'),
(13, 'vacation'::ptotype,  5,  5, 0,  0, 0, 2, 2026, '2026-04-01'),
(14, 'vacation'::ptotype, 22, 22, 4,  0, 5, 5, 2026, '2026-04-01'),
(15, 'vacation'::ptotype, 15, 15, 1,  0, 0, 5, 2026, '2026-04-01'),
-- Sick
(1,  'sick'::ptotype, 12, 12, 1, 0, 0, 0, 2026, '2026-04-01'),
(2,  'sick'::ptotype, 12, 12, 2, 0, 0, 0, 2026, '2026-04-01'),
(3,  'sick'::ptotype, 12, 12, 0, 0, 0, 0, 2026, '2026-04-01'),
(4,  'sick'::ptotype, 12, 12, 1, 0, 0, 0, 2026, '2026-04-01'),
(5,  'sick'::ptotype, 12, 12, 3, 0, 0, 0, 2026, '2026-04-01'),
(6,  'sick'::ptotype, 12, 12, 0, 0, 0, 0, 2026, '2026-04-01'),
(7,  'sick'::ptotype, 12, 12, 2, 0, 0, 0, 2026, '2026-04-01'),
(8,  'sick'::ptotype, 12, 12, 0, 0, 0, 0, 2026, '2026-04-01'),
(9,  'sick'::ptotype, 12, 12, 1, 0, 0, 0, 2026, '2026-04-01'),
(10, 'sick'::ptotype, 12, 12, 0, 0, 0, 0, 2026, '2026-04-01'),
(11, 'sick'::ptotype, 12, 12, 1, 0, 0, 0, 2026, '2026-04-01'),
(12, 'sick'::ptotype,  6,  6, 0, 0, 0, 0, 2026, '2026-04-01'),
(13, 'sick'::ptotype,  6,  6, 0, 0, 0, 0, 2026, '2026-04-01'),
(14, 'sick'::ptotype, 12, 12, 1, 0, 0, 0, 2026, '2026-04-01'),
(15, 'sick'::ptotype, 12, 12, 0, 0, 0, 0, 2026, '2026-04-01'),
-- Personal
(1,  'personal'::ptotype, 3, 3, 0, 0, 0, 0, 2026, '2026-04-01'),
(2,  'personal'::ptotype, 3, 3, 1, 0, 0, 0, 2026, '2026-04-01'),
(3,  'personal'::ptotype, 3, 3, 0, 0, 0, 0, 2026, '2026-04-01'),
(4,  'personal'::ptotype, 3, 3, 0, 0, 0, 0, 2026, '2026-04-01'),
(5,  'personal'::ptotype, 3, 3, 1, 0, 0, 0, 2026, '2026-04-01'),
(6,  'personal'::ptotype, 3, 3, 0, 0, 0, 0, 2026, '2026-04-01'),
(7,  'personal'::ptotype, 3, 3, 1, 0, 0, 0, 2026, '2026-04-01'),
(8,  'personal'::ptotype, 3, 3, 0, 0, 0, 0, 2026, '2026-04-01'),
(9,  'personal'::ptotype, 3, 3, 1, 0, 0, 0, 2026, '2026-04-01'),
(10, 'personal'::ptotype, 3, 3, 0, 0, 0, 0, 2026, '2026-04-01'),
(11, 'personal'::ptotype, 3, 3, 0, 0, 0, 0, 2026, '2026-04-01'),
(12, 'personal'::ptotype, 1, 1, 0, 0, 0, 0, 2026, '2026-04-01'),
(13, 'personal'::ptotype, 1, 1, 0, 0, 0, 0, 2026, '2026-04-01'),
(14, 'personal'::ptotype, 3, 3, 0, 0, 0, 0, 2026, '2026-04-01'),
(15, 'personal'::ptotype, 3, 3, 0, 0, 0, 0, 2026, '2026-04-01')
ON CONFLICT (user_id) DO NOTHING;


-- ============================================================
-- PTO Requests (8 requests, mix of statuses)
-- ============================================================
INSERT INTO pto_requests (user_id, start_date, end_date, pto_type, status, partial_day_type, reason, approved_by, approval_date, denial_reason, has_conflicts, is_recurring) VALUES
-- Approved: Betty took a week in March
(7,  '2026-03-16', '2026-03-20', 'vacation'::ptotype, 'approved'::ptorequeststatus, 'full_day'::partialdaytype, 'Family vacation to Hocking Hills',    1, '2026-02-20 10:00:00', NULL,                                    false, false),
-- Approved: Janet sick days in February
(5,  '2026-02-10', '2026-02-12', 'sick'::ptotype,     'approved'::ptorequeststatus, 'full_day'::partialdaytype, 'Flu recovery',                        2, '2026-02-10 08:00:00', NULL,                                    false, false),
-- Approved: Maria vacation coming up in May
(2,  '2026-05-18', '2026-05-22', 'vacation'::ptotype, 'approved'::ptorequeststatus, 'full_day'::partialdaytype, 'Anniversary trip',                    1, '2026-03-15 14:00:00', NULL,                                    false, false),
-- Pending: Tom requests July vacation
(6,  '2026-07-06', '2026-07-10', 'vacation'::ptotype, 'submitted'::ptorequeststatus, 'full_day'::partialdaytype, 'Summer trip with family',            NULL, NULL,                NULL,                                    false, false),
-- Pending: Sam personal day
(1,  '2026-05-01', '2026-05-01', 'personal'::ptotype, 'submitted'::ptorequeststatus, 'full_day'::partialdaytype, 'Appointment',                       NULL, NULL,                NULL,                                    false, false),
-- Denied: Carlos wanted same week as Maria
(8,  '2026-05-18', '2026-05-20', 'vacation'::ptotype, 'denied'::ptorequeststatus,    'full_day'::partialdaytype, 'Family event',                       1,   '2026-03-20 09:00:00', 'Insufficient circulation coverage -- Maria already approved for same dates', true, false),
-- Approved: Diana half-day for conference prep
(15, '2026-04-15', '2026-04-15', 'personal'::ptotype, 'approved'::ptorequeststatus,  'morning_off'::partialdaytype, 'OLC conference prep at home',    2,   '2026-04-10 11:00:00', NULL,                                    false, false),
-- Approved: Kevin sick day
(11, '2026-03-05', '2026-03-05', 'sick'::ptotype,     'approved'::ptorequeststatus,  'full_day'::partialdaytype, 'Migraine',                           2,   '2026-03-05 07:30:00', NULL,                                    false, false);


-- ============================================================
-- Training Types
-- ============================================================
INSERT INTO training_types (id, name, description, required_for_roles, duration_hours, recurrence_months) VALUES
(1, 'Customer Service Excellence',   'Patron interaction, de-escalation, and inclusive service techniques',                          ARRAY['circulation','reference_librarian','childrens_librarian','teen_librarian'], 4.0,  12),
(2, 'Cataloging Standards',          'MARC records, RDA, subject headings, and authority control',                                   ARRAY['head_tech_services','circulation'],                                        6.0,  24),
(3, 'Technology & Digital Literacy',  'Public computer support, printer troubleshooting, digital resource navigation',               ARRAY['it_systems','reference_librarian','circulation'],                           3.0,  12),
(4, 'Workplace Safety',              'Emergency procedures, ergonomics, active threat response, and first aid basics',               ARRAY['director','assistant_director','circulation','bookmobile_driver'],          2.0,  12),
(5, 'Diversity Equity & Inclusion',  'Cultural competency, inclusive language, accessibility awareness, and bias recognition',        ARRAY['director','assistant_director','reference_librarian','childrens_librarian','teen_librarian','outreach_coordinator'], 3.0, 12);

SELECT setval('training_types_id_seq', (SELECT MAX(id) FROM training_types));


-- ============================================================
-- Training Records (for existing volunteers)
-- Note: training_records.volunteer_id references volunteers(id), not users(id)
-- Existing volunteers: 1-8
-- ============================================================
INSERT INTO training_records (volunteer_id, training_type_id, status, assigned_at, started_at, completed_at, due_at, score, renewal_required, completion_notes) VALUES
-- Volunteer 1 (user 21) -- completed customer service and safety
(1, 1, 'completed'::trainingstatus, '2025-11-01 09:00:00+00', '2025-11-05 10:00:00+00', '2025-11-05 14:00:00+00', '2025-12-01 09:00:00+00', 92.0, true,  'Strong interpersonal skills'),
(1, 4, 'completed'::trainingstatus, '2025-11-01 09:00:00+00', '2025-11-10 13:00:00+00', '2025-11-10 15:00:00+00', '2025-12-01 09:00:00+00', 88.0, true,  NULL),
-- Volunteer 2 (user 24) -- completed customer service, in progress on DEI
(2, 1, 'completed'::trainingstatus,  '2025-10-15 09:00:00+00', '2025-10-20 10:00:00+00', '2025-10-20 14:00:00+00', '2025-11-15 09:00:00+00', 95.0, true, NULL),
(2, 5, 'in_progress'::trainingstatus, '2026-03-01 09:00:00+00', '2026-03-15 10:00:00+00', NULL,                     '2026-05-01 09:00:00+00', NULL, true, NULL),
-- Volunteer 3 (user 25) -- completed all three required
(3, 1, 'completed'::trainingstatus, '2025-09-01 09:00:00+00', '2025-09-05 10:00:00+00', '2025-09-05 14:00:00+00', '2025-10-01 09:00:00+00', 90.0, true, NULL),
(3, 4, 'completed'::trainingstatus, '2025-09-01 09:00:00+00', '2025-09-12 13:00:00+00', '2025-09-12 15:00:00+00', '2025-10-01 09:00:00+00', 85.0, true, NULL),
(3, 5, 'completed'::trainingstatus, '2025-09-01 09:00:00+00', '2025-09-19 10:00:00+00', '2025-09-19 13:00:00+00', '2025-10-01 09:00:00+00', 91.0, true, NULL),
-- Volunteer 4 (user 17) -- not started yet
(4, 1, 'not_started'::trainingstatus, '2026-04-01 09:00:00+00', NULL, NULL, '2026-06-01 09:00:00+00', NULL, true, NULL),
(4, 4, 'not_started'::trainingstatus, '2026-04-01 09:00:00+00', NULL, NULL, '2026-06-01 09:00:00+00', NULL, true, NULL),
-- Volunteer 5 (user 22) -- completed customer service
(5, 1, 'completed'::trainingstatus, '2025-12-01 09:00:00+00', '2025-12-10 10:00:00+00', '2025-12-10 14:00:00+00', '2026-01-01 09:00:00+00', 87.0, true, NULL),
-- Volunteer 6 (user 23) -- overdue on safety
(6, 4, 'overdue'::trainingstatus, '2025-08-01 09:00:00+00', NULL, NULL, '2025-10-01 09:00:00+00', NULL, true, 'Multiple reminders sent'),
-- Volunteer 7 (user 18) -- completed customer service and DEI
(7, 1, 'completed'::trainingstatus, '2025-10-01 09:00:00+00', '2025-10-08 10:00:00+00', '2025-10-08 14:00:00+00', '2025-11-01 09:00:00+00', 93.0, true, NULL),
(7, 5, 'completed'::trainingstatus, '2025-10-01 09:00:00+00', '2025-10-15 10:00:00+00', '2025-10-15 13:00:00+00', '2025-11-01 09:00:00+00', 89.0, true, NULL),
-- Volunteer 8 (user 30) -- in progress on customer service
(8, 1, 'in_progress'::trainingstatus, '2026-03-15 09:00:00+00', '2026-04-01 10:00:00+00', NULL, '2026-05-15 09:00:00+00', NULL, true, NULL);


-- ============================================================
-- Professional Development Plans (3 plans for 2026)
-- ============================================================
INSERT INTO professional_development_plans (id, staff_id, organization_id, title, career_goals, focus_areas, planned_activities, annual_budget, budget_used, plan_year, is_active, last_review_date, review_notes) VALUES
(1, 6,  1, 'Digital Services Leadership Track',
   'Develop expertise in emerging library technologies and digital inclusion programming to eventually lead digital services',
   '["digital_literacy","emerging_tech","program_design"]'::jsonb,
   '["OLC Annual Conference","ALA LITA webinar series","Raspberry Pi certification"]'::jsonb,
   1500.00, 350.00, 2026, true, '2026-03-15 10:00:00+00', 'On track. Conference registration completed.'),

(2, 9,  1, 'Early Literacy Specialist Development',
   'Deepen early literacy programming skills and pursue Ohio Ready to Read certification',
   '["early_literacy","inclusive_programming","sensory_storytime"]'::jsonb,
   '["Ohio Ready to Read training","Inclusive Storytime workshop","ALSC National Institute"]'::jsonb,
   1200.00, 200.00, 2026, true, '2026-02-20 14:00:00+00', 'Ready to Read training scheduled for June.'),

(3, 15, 1, 'Community Partnership & Grant Writing',
   'Build grant writing skills and expand community partnerships for outreach programming',
   '["grant_writing","community_engagement","partnership_development"]'::jsonb,
   '["Ohio Library Foundation grant writing workshop","Community engagement webinar series"]'::jsonb,
   800.00, 0.00, 2026, true, '2026-01-10 09:00:00+00', 'Grant writing workshop identified for Q3.');

SELECT setval('professional_development_plans_id_seq', (SELECT MAX(id) FROM professional_development_plans));


-- ============================================================
-- Professional Development Activities
-- ============================================================
INSERT INTO professional_development_activities (plan_id, staff_id, title, description, activity_type, category, start_date, end_date, hours_spent, cost, approved, completed, completion_date, reflection, provider, certificate_earned) VALUES
-- Tom (plan 1)
(1, 6,  'OLC Annual Conference 2026',          'Ohio Library Council annual conference in Columbus',                         'conference'::dev_activity_type,  'technical_skills'::dev_category,      '2026-10-14 08:00:00+00', '2026-10-16 17:00:00+00', NULL,  350.00, true,  false, NULL,                       NULL, 'Ohio Library Council', false),
(1, 6,  'ALA LITA Technology in Libraries',     'Monthly webinar series on library technology trends',                       'course'::dev_activity_type,      'technical_skills'::dev_category,      '2026-01-15 14:00:00+00', '2026-06-15 15:00:00+00', 6.0,   0.00,   true,  false, NULL,                       NULL, 'ALA LITA',             false),
(1, 6,  'Digital Inclusion Best Practices',     'Self-study reading on digital equity frameworks',                           'reading'::dev_activity_type,     'community_engagement'::dev_category,  '2026-02-01 09:00:00+00', NULL,                      4.0,   0.00,   true,  true,  '2026-03-10 16:00:00+00', 'Good framework for evaluating our public computer program accessibility.', NULL, false),
-- Rachel (plan 2)
(2, 9,  'Ohio Ready to Read Training',          'State certification for early literacy programming in public libraries',    'certification'::dev_activity_type, 'subject_expertise'::dev_category,  '2026-06-10 09:00:00+00', '2026-06-12 16:00:00+00', NULL,  200.00, true,  false, NULL,                       NULL, 'State Library of Ohio', true),
(2, 9,  'Inclusive Storytime Workshop',          'Techniques for sensory-friendly and neurodiverse-inclusive storytimes',      'workshop'::dev_activity_type,      'subject_expertise'::dev_category,  '2026-03-22 10:00:00+00', '2026-03-22 15:00:00+00', 5.0,   0.00,   true,  true,  '2026-03-22 15:00:00+00', 'Excellent practical techniques. Already incorporating fidget-friendly elements into Tuesday storytimes.', 'ALSC', true),
-- Diana (plan 3)
(3, 15, 'Grant Writing for Libraries Workshop', 'Hands-on workshop covering federal and state library grant applications',    'workshop'::dev_activity_type,      'leadership'::dev_category,         '2026-08-05 09:00:00+00', '2026-08-06 16:00:00+00', NULL,  150.00, true,  false, NULL,                       NULL, 'Ohio Library Foundation', false),
(3, 15, 'Community Engagement Webinar Series',  'Monthly webinars on library-community partnership models',                  'course'::dev_activity_type,        'community_engagement'::dev_category, '2026-02-01 12:00:00+00', '2026-07-01 13:00:00+00', 3.0,  0.00,   true,  false, NULL,                       NULL, 'WebJunction', false);


-- ============================================================
-- Staff Onboarding (needed for check_in_meetings FK)
-- Create onboarding records for 3 newer staff members
-- ============================================================
INSERT INTO staff_onboarding (id, user_id, status, start_date, expected_completion_date, actual_completion_date, department, position, manager_id, buddy_mentor_id, buddy_mentor_assigned_at, probation_start_date, probation_end_date, probation_status, progress_percentage, all_policies_acknowledged, all_systems_provisioned, notes) VALUES
(1, 8,  'completed'::onboardingstatus,  '2023-04-01', '2023-07-01', '2023-06-25 16:00:00+00', 'Circulation', 'Circulation Clerk',    3, 7,  '2023-04-01 09:00:00+00', '2023-04-01', '2023-07-01', 'passed'::probationstatus,  100, true,  true,  'Smooth onboarding. Betty was an excellent mentor.'),
(2, 13, 'completed'::onboardingstatus,  '2025-06-01', '2025-09-01', '2025-08-28 15:00:00+00', 'General',     'Library Page',         2, 12, '2025-06-01 09:00:00+00', '2025-06-01', '2025-09-01', 'passed'::probationstatus,  100, true,  true,  'Quick learner. Ashley mentored well.'),
(3, 10, 'completed'::onboardingstatus,  '2022-06-01', '2022-09-01', '2022-08-20 14:00:00+00', 'Youth Svcs',  'Teen Librarian',       1, 9,  '2022-06-01 09:00:00+00', '2022-06-01', '2022-09-01', 'passed'::probationstatus,  100, true,  true,  'Strong start with teen programming.');

SELECT setval('staff_onboarding_id_seq', (SELECT MAX(id) FROM staff_onboarding));


-- ============================================================
-- Check-in Meetings (5 meetings across the 3 onboarding records)
-- ============================================================
INSERT INTO check_in_meetings (onboarding_id, period, scheduled_date, scheduled_time, scheduled_with_id, topics, preparation_notes, completed_at, location, meeting_notes, feedback_from_new_hire, feedback_from_manager, action_items, next_steps) VALUES
-- Carlos (onboarding 1) -- first day and 30-day
(1, 'first_day'::checkinperiod, '2023-04-01', '2023-04-01 14:00:00+00', 3,
 ARRAY['tour','systems_access','policies','schedule'],
 'Prepare login credentials and desk assignment',
 '2023-04-01 15:00:00+00', 'Staff Break Room',
 'Completed building tour, reviewed circulation procedures, set up ILS login. Introduced to all staff.',
 'Everyone was welcoming. The ILS is different from what I used before but seems straightforward.',
 'Carlos is enthusiastic and asks good questions. Should pick up the system quickly.',
 ARRAY['Complete ILS training modules by end of week','Review circulation policy manual','Shadow Betty for first three shifts'],
 'Schedule 30-day check-in for early May'),

(1, 'thirty_day'::checkinperiod, '2023-05-01', '2023-05-01 10:00:00+00', 3,
 ARRAY['performance','questions','goals','feedback'],
 'Review first month metrics and patron feedback',
 '2023-05-01 10:45:00+00', 'David office',
 'Carlos has adapted well to circulation workflows. Patron feedback positive. Spanish bilingual skills already valuable for community.',
 'Feeling comfortable with daily operations. Would like to help more with bilingual outreach.',
 'Exceeding expectations on checkout speed and accuracy. Bilingual skills are a real asset.',
 ARRAY['Begin helping with Spanish-language collection displays','Start holds processing training'],
 'Continue mentoring with Betty through probation period'),

-- Jordan (onboarding 2) -- first day and one week
(2, 'first_day'::checkinperiod, '2025-06-01', '2025-06-01 13:00:00+00', 2,
 ARRAY['tour','shelving_procedures','safety','schedule'],
 'Prepare shelving guide and area assignments',
 '2025-06-01 14:00:00+00', 'Staff Break Room',
 'Walked through all shelving areas. Reviewed Dewey basics and fiction alphabet. Assigned children''s and teen areas as primary zones.',
 'The Dewey system makes more sense now. Ashley showed me some good shortcuts.',
 'Jordan is attentive and detail-oriented. Good fit for children''s area maintenance.',
 ARRAY['Practice shelving with Ashley for first week','Read shelf reading procedures','Learn program room setup'],
 'One-week check-in next Monday'),

(2, 'one_week'::checkinperiod, '2025-06-08', '2025-06-08 10:00:00+00', 2,
 ARRAY['shelving_accuracy','questions','comfort_level'],
 'Check shelving accuracy in assigned areas',
 '2025-06-08 10:30:00+00', 'Maria office',
 'Spot-checked shelving in children''s area -- 98% accuracy. Jordan already helping with program room setup without prompting.',
 'Feeling good about shelving. The teen area is busier than I expected on afternoons.',
 'Excellent accuracy and initiative. Already taking ownership of assigned areas.',
 ARRAY['Begin shelf reading schedule for children''s fiction','Help with summer reading program setup'],
 'Thirty-day check-in scheduled for July 1'),

-- Marcus (onboarding 3) -- 90-day final
(3, 'ninety_day'::checkinperiod, '2022-08-15', '2022-08-15 14:00:00+00', 1,
 ARRAY['probation_review','program_outcomes','goals','retention'],
 'Compile program attendance data and patron feedback from summer',
 '2022-08-15 15:00:00+00', 'Director office',
 'Marcus has launched three new teen programs with strong attendance. Gaming club averaging 12 teens per session. School partnerships established with both middle schools.',
 'This is exactly the kind of work I wanted to do. The teens are really responding to having dedicated programming.',
 'Outstanding first 90 days. Recommending probation completion. Teen engagement metrics are the highest we have seen in years.',
 ARRAY['Develop fall programming calendar','Submit budget request for gaming equipment','Connect with high school for college prep series'],
 'Probation complete. Transition to regular annual review cycle.');


COMMIT;
