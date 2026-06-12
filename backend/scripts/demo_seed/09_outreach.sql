-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 9: Outreach partners, volunteers, teen volunteers, and related tables
-- Depends on: branches (1-2), users (staff 1-15, patrons 16-210)

BEGIN;

-- Reset sequences
ALTER SEQUENCE outreach_partners_id_seq RESTART WITH 1;
ALTER SEQUENCE outreach_visits_id_seq RESTART WITH 1;
ALTER SEQUENCE partnership_agreements_id_seq RESTART WITH 1;
ALTER SEQUENCE volunteer_applications_id_seq RESTART WITH 1;
ALTER SEQUENCE volunteers_id_seq RESTART WITH 1;
ALTER SEQUENCE volunteer_shifts_id_seq RESTART WITH 1;
ALTER SEQUENCE general_volunteer_hour_logs_id_seq RESTART WITH 1;
ALTER SEQUENCE teen_volunteers_id_seq RESTART WITH 1;
ALTER SEQUENCE teen_volunteer_tasks_id_seq RESTART WITH 1;
ALTER SEQUENCE teen_volunteer_hour_logs_id_seq RESTART WITH 1;
ALTER SEQUENCE teen_advisory_board_members_id_seq RESTART WITH 1;

------------------------------------------------------------
-- Outreach Partners (5)
------------------------------------------------------------
INSERT INTO outreach_partners (
    id, name, partner_type, status, partnership_tier,
    address_line1, city, state, zip_code,
    primary_contact_name, primary_contact_title, primary_contact_email, primary_contact_phone,
    school_level, school_district, student_count, teacher_count,
    partnership_start_date, service_area,
    allows_bulk_checkout, allows_institutional_card, requires_deposit,
    checkout_limit, loan_period_days, notes, created_by_id
) VALUES
(1, 'Little Schitt Creek Elementary School', 'school', 'active', 'gold',
    '200 Maple Avenue', 'Little Schitt Creek', 'OH', '43701',
    'Karen Whitfield', 'Principal', 'kwhitfield@lscschools.org', '740-555-0201',
    'elementary', 'Little Schitt Creek City Schools', 320, 22,
    '2023-08-15', 'Little Schitt Creek',
    true, true, false,
    60, 21, 'Strong partnership for classroom visits and bulk checkout. Weekly storytime visits.', 1),

(2, 'Little Schitt Creek High School', 'school', 'active', 'gold',
    '500 Panther Drive', 'Little Schitt Creek', 'OH', '43701',
    'Mike Delvecchio', 'Media Specialist', 'mdelvecchio@lscschools.org', '740-555-0205',
    'high_school', 'Little Schitt Creek City Schools', 480, 35,
    '2023-08-15', 'Little Schitt Creek',
    true, true, false,
    40, 28, 'Teen volunteer pipeline. Career day participation. Research database access partnership.', 1),

(3, 'Schitt Creek Senior Center', 'community_organization', 'active', 'silver',
    '88 Oak Street', 'Little Schitt Creek', 'OH', '43701',
    'Dorothy Macklin', 'Director', 'dmacklin@schittcreekseniors.org', '740-555-0310',
    NULL, NULL, NULL, NULL,
    '2024-01-10', 'Little Schitt Creek',
    true, false, false,
    30, 28, 'Monthly large-print book delivery. Tech help sessions. Homebound patron coordination.', 2),

(4, 'Muskingum Valley Community Action', 'nonprofit', 'active', 'silver',
    '1425 Newark Road', 'Zanesville', 'OH', '43701',
    'James Hargrove', 'Program Coordinator', 'jhargrove@mvcainc.org', '740-555-0420',
    NULL, NULL, NULL, NULL,
    '2024-03-01', 'Muskingum County',
    false, false, false,
    NULL, NULL, 'Referral partner for social services. Library card signup drives at MVCA events. GED study materials.', 3),

(5, 'Little Schitt Creek Rotary Club', 'civic', 'active', 'bronze',
    '142 Main Street', 'Little Schitt Creek', 'OH', '43701',
    'Phil Esterman', 'President', 'pesterman@lscrotary.org', '740-555-0515',
    NULL, NULL, NULL, NULL,
    '2024-06-01', 'Little Schitt Creek',
    false, false, false,
    NULL, NULL, 'Summer reading program sponsor. Annual book sale co-host. Literacy initiative funding.', 1);

------------------------------------------------------------
-- Partnership Agreements (4)
------------------------------------------------------------
INSERT INTO partnership_agreements (
    id, partner_id, agreement_type, title, status,
    start_date, end_date, renewal_date,
    scope_of_work, objectives,
    financial_terms, library_signatory, partner_signatory,
    signed_at, created_by_id, approved_by_id
) VALUES
(1, 1, 'MOU', 'LSC Elementary School Library Partnership 2025-2026', 'active'::moustatus,
    '2025-08-01', '2026-06-30', '2026-05-01',
    'Provides weekly classroom visits, bulk checkout privileges for teachers, and collaborative programming including author visits and reading challenges.',
    '["Increase student reading engagement by 15%", "Provide every classroom with rotating book collections", "Host 2 joint author visits per school year"]'::jsonb,
    'No financial exchange. Library provides materials and staff time. School provides venue and scheduling support.',
    'Marlene Weldon', 'Karen Whitfield',
    '2025-07-15 10:00:00-04', 1, 1),

(2, 2, 'MOU', 'LSC High School Media Center Partnership 2025-2026', 'active'::moustatus,
    '2025-08-01', '2026-06-30', '2026-05-01',
    'Coordinates research database access, teen volunteer program pipeline, career day library representation, and collaborative college prep programming.',
    '["Maintain teen volunteer pipeline of 4-6 students per semester", "Provide research database instruction to all freshman English classes", "Host 1 college prep workshop per semester"]'::jsonb,
    'No financial exchange. Library provides database access training and volunteer coordination.',
    'Marlene Weldon', 'Mike Delvecchio',
    '2025-07-15 14:00:00-04', 1, 1),

(3, 3, 'Service Agreement', 'Senior Center Large-Print Delivery Program', 'active'::moustatus,
    '2025-01-01', '2025-12-31', '2025-11-01',
    'Monthly delivery of large-print books and audiobooks to the Senior Center. Quarterly tech help sessions for seniors. Coordination for homebound patron services.',
    '["Deliver 40+ large-print items monthly", "Conduct 4 tech help sessions annually", "Identify and serve 10+ homebound patrons"]'::jsonb,
    'Senior Center provides meeting space for tech sessions at no cost.',
    'Stevie Leigh', 'Dorothy Macklin',
    '2024-12-20 11:00:00-05', 2, 1),

(4, 5, 'Sponsorship Agreement', 'Rotary Club Summer Reading Sponsorship 2025', 'active'::moustatus,
    '2025-05-01', '2025-09-30', NULL,
    'Rotary Club sponsors prizes and materials for the Summer Reading Program. Library acknowledges sponsorship in all SRP materials.',
    '["Fund $2,000 in reading prizes", "Co-host summer kickoff event", "Provide 10 volunteer readers for storytime sessions"]'::jsonb,
    'Rotary Club provides $2,000 sponsorship. Library provides recognition in all program materials and signage.',
    'Marlene Weldon', 'Phil Esterman',
    '2025-04-10 09:00:00-04', 1, 1);

------------------------------------------------------------
-- Outreach Visits (12)
------------------------------------------------------------
INSERT INTO outreach_visits (
    id, partner_id, visit_type, status, title, description,
    scheduled_date, scheduled_start_time, scheduled_end_time,
    actual_start_time, actual_end_time,
    location_name, location_room, location_address,
    expected_attendees, actual_attendees, age_group, grade_levels,
    lead_staff_id, items_delivered, items_picked_up,
    outcome_notes, new_cards_issued, books_checked_out,
    follow_up_needed, next_visit_date, is_recurring, recurrence_pattern, created_by_id
) VALUES
-- Elementary school visits (completed)
(1, 1, 'classroom_visit', 'completed', 'K-2 Storytime & Book Exchange',
    'Weekly storytime session with book exchange for kindergarten through 2nd grade classrooms.',
    '2025-10-07', '09:30', '11:00',
    '2025-10-07 09:30:00-04', '2025-10-07 11:05:00-04',
    'LSC Elementary School', 'Library', '200 Maple Avenue, Little Schitt Creek, OH 43701',
    60, 55, 'children', '["K", "1", "2"]'::jsonb,
    4, 45, 12,
    'Good engagement. Mrs. Patterson''s 1st grade class very enthusiastic. Three new card signups.', 3, 45,
    false, '2025-10-14', true, 'weekly', 4),

(2, 1, 'classroom_visit', 'completed', '3-5 Book Talks & Research Skills',
    'Book talks for upper elementary with intro to library research resources.',
    '2025-10-09', '10:00', '11:30',
    '2025-10-09 10:00:00-04', '2025-10-09 11:25:00-04',
    'LSC Elementary School', 'Media Center', '200 Maple Avenue, Little Schitt Creek, OH 43701',
    75, 68, 'children', '["3", "4", "5"]'::jsonb,
    3, 30, 8,
    'Students engaged with nonfiction recommendations. Several asked about makerspace access.', 2, 30,
    false, '2025-10-16', true, 'biweekly', 3),

(3, 1, 'bulk_delivery', 'completed', 'October Classroom Collection Rotation',
    'Monthly rotation of classroom book collections for all grade levels.',
    '2025-10-01', '08:00', '09:00',
    '2025-10-01 08:05:00-04', '2025-10-01 08:55:00-04',
    'LSC Elementary School', 'Main Office', '200 Maple Avenue, Little Schitt Creek, OH 43701',
    NULL, NULL, 'children', NULL,
    6, 120, 115,
    'Swapped 120 books across 15 classrooms. Returned items in good condition.', 0, 0,
    false, '2025-11-01', true, 'monthly', 4),

-- High school visits (completed and upcoming)
(4, 2, 'classroom_visit', 'completed', 'Freshman Research Database Orientation',
    'Instruction session for all freshman English classes on using library research databases.',
    '2025-09-15', '09:00', '10:30',
    '2025-09-15 09:00:00-04', '2025-09-15 10:35:00-04',
    'LSC High School', 'Computer Lab B', '500 Panther Drive, Little Schitt Creek, OH 43701',
    30, 28, 'teens', '["9"]'::jsonb,
    3, 0, 0,
    'Good session. Students practiced searching OhioLINK and EBSCO. Handed out research guides.', 5, 0,
    false, NULL, false, NULL, 3),

(5, 2, 'classroom_visit', 'completed', 'AP English Research Workshop',
    'Advanced research methods for AP English students working on term papers.',
    '2025-10-03', '13:00', '14:30',
    '2025-10-03 13:00:00-04', '2025-10-03 14:25:00-04',
    'LSC High School', 'Library', '500 Panther Drive, Little Schitt Creek, OH 43701',
    22, 20, 'teens', '["11", "12"]'::jsonb,
    3, 0, 0,
    'Productive session. Students used interlibrary loan for the first time. Follow up on ILL requests.', 0, 0,
    true, '2025-11-07', false, NULL, 3),

(6, 2, 'event', 'scheduled', 'Career Day - Library & Information Science',
    'Presentation on library careers and information science pathways at annual career day.',
    '2025-11-14', '10:00', '14:00',
    NULL, NULL,
    'LSC High School', 'Gymnasium', '500 Panther Drive, Little Schitt Creek, OH 43701',
    200, NULL, 'teens', '["9", "10", "11", "12"]'::jsonb,
    1, 0, 0,
    NULL, NULL, NULL,
    false, NULL, false, NULL, 1),

-- Senior center visits (completed)
(7, 3, 'bulk_delivery', 'completed', 'October Large-Print Book Delivery',
    'Monthly delivery of large-print books and audiobooks.',
    '2025-10-08', '10:00', '11:00',
    '2025-10-08 10:00:00-04', '2025-10-08 10:45:00-04',
    'Schitt Creek Senior Center', 'Front Desk', '88 Oak Street, Little Schitt Creek, OH 43701',
    NULL, NULL, 'seniors', NULL,
    6, 42, 38,
    'Delivered 42 large-print titles and 8 audiobooks. Picked up 38 returns. Mrs. Pruitt requested more westerns.', 0, 42,
    false, '2025-11-05', true, 'monthly', 6),

(8, 3, 'program', 'completed', 'Tablet & Smartphone Help Session',
    'Quarterly tech help for seniors covering e-reader apps, email, and video calling.',
    '2025-09-24', '14:00', '16:00',
    '2025-09-24 14:00:00-04', '2025-09-24 16:10:00-04',
    'Schitt Creek Senior Center', 'Activity Room', '88 Oak Street, Little Schitt Creek, OH 43701',
    15, 12, 'seniors', NULL,
    9, 0, 0,
    'Helped 12 seniors with Libby app setup (4), email basics (5), and video calling (3). Very positive feedback.', 0, 0,
    false, '2025-12-10', true, 'quarterly', 9),

-- MVCA visits
(9, 4, 'outreach_event', 'completed', 'Library Card Signup at MVCA Resource Fair',
    'Library card signups and information at MVCA quarterly resource fair.',
    '2025-09-20', '10:00', '14:00',
    '2025-09-20 10:00:00-04', '2025-09-20 14:15:00-04',
    'Muskingum Valley Community Action', 'Community Room', '1425 Newark Road, Zanesville, OH 43701',
    100, 85, 'adults', NULL,
    2, 0, 0,
    'Signed up 18 new patrons. Distributed 85 program flyers. Strong interest in GED study materials.', 18, 0,
    true, '2025-12-13', true, 'quarterly', 2),

(10, 4, 'program', 'completed', 'GED Study Group Materials Drop-off',
    'Delivery of GED prep materials and practice tests for MVCA study group.',
    '2025-10-06', '09:00', '09:30',
    '2025-10-06 09:00:00-04', '2025-10-06 09:25:00-04',
    'Muskingum Valley Community Action', 'Classroom 2', '1425 Newark Road, Zanesville, OH 43701',
    NULL, NULL, 'adults', NULL,
    6, 15, 10,
    'Dropped off 15 updated GED prep books and picked up 10 returns.', 0, 0,
    false, '2025-11-03', true, 'monthly', 6),

-- Rotary visits
(11, 5, 'meeting', 'completed', 'Rotary Club Monthly Meeting - SRP Update',
    'Presentation on Summer Reading Program results at monthly Rotary meeting.',
    '2025-09-18', '12:00', '13:00',
    '2025-09-18 12:00:00-04', '2025-09-18 12:55:00-04',
    'Little Schitt Creek Community Center', 'Banquet Hall', '300 Elm Street, Little Schitt Creek, OH 43701',
    35, 32, 'adults', NULL,
    1, 0, 0,
    'Presented SRP results: 245 participants, 3,200 books logged. Rotary very pleased with outcomes. Discussed 2026 funding.', 0, 0,
    false, NULL, false, NULL, 1),

(12, 5, 'event', 'scheduled', 'Rotary Book Sale Planning Meeting',
    'Planning session for annual Rotary/Library book sale.',
    '2025-11-06', '18:00', '19:30',
    NULL, NULL,
    'Main Library', 'Meeting Room A', '142 Main Street, Little Schitt Creek, OH 43701',
    12, NULL, 'adults', NULL,
    1, 0, 0,
    NULL, NULL, NULL,
    false, NULL, false, NULL, 1);

------------------------------------------------------------
-- Volunteer Applications (8 approved)
------------------------------------------------------------
INSERT INTO volunteer_applications (
    id, user_id, status, preferred_roles, why_volunteer,
    previous_volunteer_experience, preferred_days, availability_hours_per_week,
    volunteer_start_date, expected_duration_months,
    can_drive, has_vehicle, background_check_consent, references_provided,
    submitted_at, reviewed_by_id, reviewed_at, review_notes
) VALUES
-- Adult volunteer applications (all approved)
(1, 21, 'approved'::volunteerapplicationstatus, ARRAY['shelving', 'patron_services'],
    'Retired teacher. Want to give back to the community and stay active.',
    'Volunteered at church food pantry for 5 years.', ARRAY['monday', 'wednesday', 'friday'], 8,
    '2025-01-15', 12,
    true, true, true, true,
    '2025-01-02 10:00:00-05', 1, '2025-01-05 09:00:00-05', 'Excellent candidate. Former teacher with great people skills.'),

(2, 24, 'approved'::volunteerapplicationstatus, ARRAY['delivery', 'shelving'],
    'Love the library and want to help with the homebound delivery program.',
    'Meals on Wheels volunteer for 3 years.', ARRAY['tuesday', 'thursday'], 6,
    '2025-02-01', NULL,
    true, true, true, true,
    '2025-01-18 14:30:00-05', 2, '2025-01-20 11:00:00-05', 'Perfect fit for delivery program. Has reliable vehicle.'),

(3, 25, 'approved'::volunteerapplicationstatus, ARRAY['tech_support'],
    'IT professional who wants to help seniors learn technology.',
    'Taught computer classes at community college.', ARRAY['saturday'], 4,
    '2025-03-01', 6,
    false, false, true, true,
    '2025-02-15 09:00:00-05', 1, '2025-02-18 10:00:00-05', 'Great tech skills. Will pair with senior center outreach.'),

(4, 17, 'approved'::volunteerapplicationstatus, ARRAY['shelving', 'cataloging'],
    'Recently retired, looking for a regular volunteer commitment.',
    'No formal volunteer experience but very organized.', ARRAY['monday', 'tuesday', 'wednesday', 'thursday', 'friday'], 10,
    '2025-03-15', NULL,
    false, true, true, true,
    '2025-03-01 11:00:00-05', 2, '2025-03-05 14:00:00-05', 'Very dedicated. Available most weekdays.'),

(5, 22, 'approved'::volunteerapplicationstatus, ARRAY['programming', 'reader_advisory'],
    'Book club enthusiast. Would love to help with programming and readers advisory.',
    'Led book clubs at local bookstore for 2 years.', ARRAY['wednesday', 'saturday'], 4,
    '2025-04-01', 12,
    false, true, true, true,
    '2025-03-20 16:00:00-04', 3, '2025-03-22 09:00:00-04', 'Excellent reader with broad taste. Asset for RA.'),

(6, 23, 'approved'::volunteerapplicationstatus, ARRAY['tech_support', 'makerspace'],
    'Engineer who wants to help with the makerspace and tech programs.',
    'Mentored robotics club at high school.', ARRAY['saturday', 'sunday'], 6,
    '2025-05-01', NULL,
    false, true, true, true,
    '2025-04-12 08:00:00-04', 1, '2025-04-14 10:00:00-04', 'Perfect for makerspace. Knows 3D printing, electronics.'),

(7, 18, 'approved'::volunteerapplicationstatus, ARRAY['community_outreach', 'programming'],
    'Social worker interested in connecting library with underserved communities.',
    'Case worker at county DJF for 12 years.', ARRAY['tuesday', 'thursday'], 4,
    '2025-06-01', 12,
    true, true, true, true,
    '2025-05-15 13:00:00-04', 2, '2025-05-18 11:00:00-04', 'Valuable community connections. Approved for outreach role.'),

(8, 30, 'approved'::volunteerapplicationstatus, ARRAY['shelving', 'patron_services'],
    'College student home for the year. Want to build resume and help out.',
    'Worked in college library work-study program.', ARRAY['monday', 'wednesday', 'friday'], 8,
    '2025-08-01', 10,
    false, false, true, true,
    '2025-07-10 10:00:00-04', 3, '2025-07-12 14:00:00-04', 'Good library experience from work-study. Available mornings.');

------------------------------------------------------------
-- Volunteers (8)
------------------------------------------------------------
INSERT INTO volunteers (
    id, user_id, status, primary_role_category, secondary_role_categories,
    phone, emergency_contact_name, emergency_contact_phone, emergency_contact_relationship,
    preferred_frequency, max_hours_per_week, start_date, expected_end_date,
    total_hours, total_shifts, last_active_at,
    driving_required, has_vehicle, background_check_required,
    approved_at, approved_by_id
) VALUES
(1, 21, 'active'::volunteerstatus, 'shelving'::volunteerrolecategory, ARRAY['patron_services'],
    '740-555-1021', 'Betty Thompson', '740-555-1022', 'spouse',
    'weekly', 8, '2025-01-15', NULL,
    87.5, 35, '2025-10-09 12:00:00-04',
    false, true, true,
    '2025-01-05 09:00:00-05', 1),

(2, 24, 'active'::volunteerstatus, 'delivery'::volunteerrolecategory, ARRAY['shelving'],
    '740-555-1024', 'Henry Baker', '740-555-1025', 'spouse',
    'weekly', 6, '2025-02-01', NULL,
    72.0, 30, '2025-10-08 11:00:00-04',
    true, true, true,
    '2025-01-20 11:00:00-05', 2),

(3, 25, 'active'::volunteerstatus, 'tech_support'::volunteerrolecategory, ARRAY[]::varchar[],
    '740-555-1025', 'Nancy Reed', '740-555-1026', 'spouse',
    'weekly', 4, '2025-03-01', '2025-09-01',
    32.0, 16, '2025-10-11 16:00:00-04',
    false, false, true,
    '2025-02-18 10:00:00-05', 1),

(4, 17, 'active'::volunteerstatus, 'shelving'::volunteerrolecategory, ARRAY['cataloging'],
    '740-555-1017', 'Patricia Schneider', '740-555-1018', 'wife',
    'daily', 10, '2025-03-15', NULL,
    140.0, 56, '2025-10-10 16:00:00-04',
    false, true, true,
    '2025-03-05 14:00:00-05', 2),

(5, 22, 'active'::volunteerstatus, 'reader_advisory'::volunteerrolecategory, ARRAY['programming'],
    '740-555-1022', 'Ali Abadi', '740-555-1023', 'spouse',
    'weekly', 4, '2025-04-01', '2026-04-01',
    28.0, 14, '2025-10-05 14:00:00-04',
    false, true, true,
    '2025-03-22 09:00:00-04', 3),

(6, 23, 'active'::volunteerstatus, 'makerspace'::volunteerrolecategory, ARRAY['tech_support'],
    '740-555-1023', 'Lisa Wong', '740-555-1024', 'spouse',
    'weekly', 6, '2025-05-01', NULL,
    36.0, 18, '2025-10-12 15:00:00-04',
    false, true, true,
    '2025-04-14 10:00:00-04', 1),

(7, 18, 'active'::volunteerstatus, 'community_outreach'::volunteerrolecategory, ARRAY['programming'],
    '740-555-1018', 'James Weber', '740-555-1019', 'husband',
    'weekly', 4, '2025-06-01', '2026-06-01',
    20.0, 10, '2025-10-07 16:00:00-04',
    true, true, true,
    '2025-05-18 11:00:00-04', 2),

(8, 30, 'active'::volunteerstatus, 'shelving'::volunteerrolecategory, ARRAY['patron_services'],
    '740-555-1030', 'Maria Garcia', '740-555-1031', 'mother',
    'weekly', 8, '2025-08-01', '2026-06-01',
    24.0, 12, '2025-10-10 12:00:00-04',
    false, false, true,
    '2025-07-12 14:00:00-04', 3);

------------------------------------------------------------
-- Volunteer Shifts (6)
------------------------------------------------------------
INSERT INTO volunteer_shifts (
    id, title, description, role_category, shift_date,
    start_time, end_time, duration_hours,
    location, volunteers_needed, volunteers_signed_up,
    required_training, required_skills,
    is_recurring, recurring_pattern, created_by_id
) VALUES
(1, 'Morning Shelving - Main', 'Shelve returned items and shelf-read fiction section.',
    'shelving'::volunteerrolecategory, '2025-10-13',
    '09:00', '12:00', 3.0,
    'Main Library', 2, 2,
    ARRAY[]::varchar[], ARRAY[]::varchar[],
    true, 'weekly', 4),

(2, 'Afternoon Shelving - Main', 'Shelve returned items and shelf-read nonfiction.',
    'shelving'::volunteerrolecategory, '2025-10-13',
    '13:00', '16:00', 3.0,
    'Main Library', 2, 1,
    ARRAY[]::varchar[], ARRAY[]::varchar[],
    true, 'weekly', 4),

(3, 'Homebound Delivery Route', 'Deliver and pick up materials for homebound patrons.',
    'delivery'::volunteerrolecategory, '2025-10-14',
    '09:00', '12:00', 3.0,
    'Delivery Route', 1, 1,
    ARRAY['delivery_orientation']::varchar[], ARRAY['driving']::varchar[],
    true, 'weekly', 2),

(4, 'Saturday Tech Help', 'Drop-in tech support for patrons.',
    'tech_support'::volunteerrolecategory, '2025-10-11',
    '10:00', '14:00', 4.0,
    'Main Library - Computer Lab', 2, 2,
    ARRAY['tech_orientation']::varchar[], ARRAY['computers']::varchar[],
    true, 'weekly', 9),

(5, 'Makerspace Open Hours', 'Assist patrons with 3D printing, laser cutter, and electronics.',
    'makerspace'::volunteerrolecategory, '2025-10-12',
    '10:00', '14:00', 4.0,
    'Main Library - Makerspace', 1, 1,
    ARRAY['makerspace_safety']::varchar[], ARRAY['3d_printing', 'electronics']::varchar[],
    true, 'weekly', 1),

(6, 'Book Club Facilitation', 'Lead Wednesday evening adult book club discussion.',
    'reader_advisory'::volunteerrolecategory, '2025-10-08',
    '18:00', '19:30', 1.5,
    'Main Library - Meeting Room A', 1, 1,
    ARRAY[]::varchar[], ARRAY['facilitation']::varchar[],
    true, 'biweekly', 3);

------------------------------------------------------------
-- General Volunteer Hour Logs (16 entries across volunteers)
------------------------------------------------------------
INSERT INTO general_volunteer_hour_logs (
    id, volunteer_id, log_date, hours, activity_type,
    status, description, verified_by_id, verified_at
) VALUES
-- William Thompson (vol 1) - shelving
(1, 1, '2025-10-06', 2.5, 'shelving', 'verified'::hourlogstatus,
    'Shelved 3 carts of returns. Shelf-read fiction A-D.', 4, '2025-10-06 16:00:00-04'),
(2, 1, '2025-10-08', 2.5, 'shelving', 'verified'::hourlogstatus,
    'Shelved returns and helped patron find materials.', 4, '2025-10-08 16:00:00-04'),
(3, 1, '2025-10-10', 2.5, 'shelving', 'verified'::hourlogstatus,
    'Shelved 4 carts. Noticed damaged spine on item, flagged for repair.', 4, '2025-10-10 16:00:00-04'),

-- Dorothy Baker (vol 2) - delivery
(4, 2, '2025-10-07', 3.0, 'delivery', 'verified'::hourlogstatus,
    'Delivered 12 items to 4 homebound patrons. Picked up 8 returns.', 6, '2025-10-07 13:00:00-04'),
(5, 2, '2025-10-08', 3.0, 'delivery', 'verified'::hourlogstatus,
    'Senior Center large-print delivery. 42 items out, 38 returns.', 6, '2025-10-08 12:00:00-04'),

-- Charles Reed (vol 3) - tech support
(6, 3, '2025-10-04', 4.0, 'tech_support', 'verified'::hourlogstatus,
    'Saturday tech help: assisted 6 patrons with printing, email, Libby.', 9, '2025-10-04 15:00:00-04'),
(7, 3, '2025-10-11', 4.0, 'tech_support', 'submitted'::hourlogstatus,
    'Saturday tech help: 8 patrons. Two Libby setups, three printing issues.', NULL, NULL),

-- Robert Schneider (vol 4) - shelving/cataloging
(8, 4, '2025-10-06', 3.0, 'shelving', 'verified'::hourlogstatus,
    'Morning shelving shift. 5 carts processed.', 4, '2025-10-06 16:00:00-04'),
(9, 4, '2025-10-07', 2.5, 'cataloging', 'verified'::hourlogstatus,
    'Helped catalog donated books. 25 items processed.', 3, '2025-10-07 16:00:00-04'),
(10, 4, '2025-10-08', 3.0, 'shelving', 'verified'::hourlogstatus,
    'Morning shelving and shelf-reading nonfiction 500s.', 4, '2025-10-08 16:00:00-04'),
(11, 4, '2025-10-09', 2.5, 'shelving', 'verified'::hourlogstatus,
    'Shelved returns and processed book drop.', 4, '2025-10-09 16:00:00-04'),
(12, 4, '2025-10-10', 3.0, 'shelving', 'verified'::hourlogstatus,
    'Morning shift. Shelf-read nonfiction 600s and 700s.', 4, '2025-10-10 16:00:00-04'),

-- Susan Abadi (vol 5) - reader advisory
(13, 5, '2025-10-08', 2.0, 'reader_advisory', 'verified'::hourlogstatus,
    'Led book club discussion of "The Heaven & Earth Grocery Store."', 3, '2025-10-08 20:00:00-04'),

-- Michael Wong (vol 6) - makerspace
(14, 6, '2025-10-11', 4.0, 'tech_support', 'submitted'::hourlogstatus,
    'Makerspace open hours. Helped 3 patrons with 3D printing, 1 with laser cutter.', NULL, NULL),

-- Patricia Weber (vol 7) - outreach
(15, 7, '2025-10-07', 2.0, 'community_outreach', 'verified'::hourlogstatus,
    'Attended MVCA partner meeting. Discussed winter coat drive collaboration.', 2, '2025-10-07 17:00:00-04'),

-- Lucas Garcia (vol 8) - shelving
(16, 8, '2025-10-10', 3.0, 'shelving', 'verified'::hourlogstatus,
    'Morning shelving shift. Processed 4 carts and organized new arrivals display.', 4, '2025-10-10 13:00:00-04');

------------------------------------------------------------
-- Teen Volunteers (5)
-- Using patron users 190-196 (no DOB set, names work for teens)
------------------------------------------------------------
INSERT INTO teen_volunteers (
    id, user_id, status, date_of_birth, age_at_registration,
    school_name, school_district, grade_level,
    guardian_name, guardian_email, guardian_phone, guardian_relationship,
    emergency_contact_name, emergency_contact_phone, emergency_contact_relationship,
    has_health_restrictions, training_completed, training_date,
    safety_acknowledgment, safety_acknowledgment_date,
    interests, strengths, preferred_task_types,
    available_days, available_time_start, available_time_end, max_hours_per_week,
    total_service_hours, total_verified_hours, total_tasks_completed,
    approved_at, approved_by_id, approval_notes,
    current_recognition_level, total_achievements, is_teen_board_member,
    last_active_at, created_at, updated_at
) VALUES
-- Ryder Khan, age 16, junior
(1, 190, 'active'::teenvolunteerstatus, '2009-07-12', 16,
    'Little Schitt Creek High School', 'Little Schitt Creek City Schools', '11',
    'Amir Khan', 'akhan@email.com', '740-555-2190', 'father',
    'Farah Khan', '740-555-2191', 'mother',
    false, true, '2025-06-01',
    true, '2025-06-01 10:00:00-04',
    ARRAY['reading', 'technology', 'community_service'], ARRAY['organized', 'reliable', 'tech_savvy'],
    ARRAY['shelving', 'tech_support'],
    ARRAY['tuesday', 'thursday', 'saturday'], '15:00', '18:00', 6,
    22.5, 20.0, 8,
    '2025-06-02 09:00:00-04', 1, 'Strong application. Recommended by Mr. Delvecchio.',
    'silver', 3, true,
    '2025-10-10 17:00:00-04', '2025-05-28 10:00:00-04', '2025-10-10 17:00:00-04'),

-- Mackenzie Osei, age 15, sophomore
(2, 191, 'active'::teenvolunteerstatus, '2010-11-03', 15,
    'Little Schitt Creek High School', 'Little Schitt Creek City Schools', '10',
    'Diana Osei', 'dosei@email.com', '740-555-2191', 'mother',
    'Kwame Osei', '740-555-2192', 'father',
    false, true, '2025-06-01',
    true, '2025-06-01 10:00:00-04',
    ARRAY['art', 'reading', 'events'], ARRAY['creative', 'enthusiastic', 'people_person'],
    ARRAY['event_assistant', 'shelving'],
    ARRAY['wednesday', 'saturday'], '14:00', '17:00', 4,
    18.0, 16.0, 6,
    '2025-06-02 09:30:00-04', 1, 'Enthusiastic applicant. Interested in event planning.',
    'bronze', 2, true,
    '2025-10-09 16:00:00-04', '2025-05-28 10:30:00-04', '2025-10-09 16:00:00-04'),

-- Brayden Mensah, age 17, senior
(3, 192, 'active'::teenvolunteerstatus, '2008-04-20', 17,
    'Little Schitt Creek High School', 'Little Schitt Creek City Schools', '12',
    'Grace Mensah', 'gmensah@email.com', '740-555-2192', 'mother',
    'Eric Mensah', '740-555-2193', 'father',
    false, true, '2025-01-15',
    true, '2025-01-15 14:00:00-05',
    ARRAY['writing', 'mentoring', 'leadership'], ARRAY['leader', 'mentor', 'articulate'],
    ARRAY['mentoring', 'reading_helper', 'administrative'],
    ARRAY['monday', 'wednesday', 'friday'], '15:30', '18:00', 6,
    35.0, 32.0, 12,
    '2025-01-16 10:00:00-05', 1, 'Exceptional student. National Honor Society. Wants to mentor younger readers.',
    'gold', 5, true,
    '2025-10-10 17:30:00-04', '2025-01-10 09:00:00-05', '2025-10-10 17:30:00-04'),

-- Arianna Boateng, age 14, freshman
(4, 193, 'active'::teenvolunteerstatus, '2011-09-15', 14,
    'Little Schitt Creek High School', 'Little Schitt Creek City Schools', '9',
    'Michael Boateng', 'mboateng@email.com', '740-555-2193', 'father',
    'Sarah Boateng', '740-555-2194', 'mother',
    false, true, '2025-09-01',
    true, '2025-09-01 10:00:00-04',
    ARRAY['reading', 'animals', 'crafts'], ARRAY['detail_oriented', 'quiet', 'dependable'],
    ARRAY['shelving', 'book_curation'],
    ARRAY['saturday'], '10:00', '14:00', 4,
    8.0, 6.0, 3,
    '2025-09-02 09:00:00-04', 2, 'Good first-time volunteer. Paired with experienced shelver.',
    'bronze', 1, false,
    '2025-10-11 14:00:00-04', '2025-08-25 11:00:00-04', '2025-10-11 14:00:00-04'),

-- Jordan Asante, age 16, junior
(5, 194, 'active'::teenvolunteerstatus, '2009-12-28', 16,
    'Little Schitt Creek High School', 'Little Schitt Creek City Schools', '11',
    'Angela Asante', 'aasante@email.com', '740-555-2194', 'mother',
    'David Asante', '740-555-2195', 'father',
    false, true, '2025-06-01',
    true, '2025-06-01 10:00:00-04',
    ARRAY['gaming', 'technology', 'programming'], ARRAY['tech_savvy', 'patient', 'problem_solver'],
    ARRAY['tech_support', 'program_helper'],
    ARRAY['tuesday', 'thursday'], '15:00', '18:00', 4,
    16.0, 14.0, 5,
    '2025-10-08 17:00:00-04', 1, 'Good tech skills. Will help with coding club and gaming events.',
    'bronze', 2, false,
    '2025-10-08 17:00:00-04', '2025-05-28 11:00:00-04', '2025-10-08 17:00:00-04');

------------------------------------------------------------
-- Teen Volunteer Tasks (10)
------------------------------------------------------------
INSERT INTO teen_volunteer_tasks (
    id, volunteer_id, title, description, task_type, difficulty,
    estimated_hours, assigned_date, assigned_by_id, due_date,
    completed_date, status, staff_feedback
) VALUES
-- Ryder Khan tasks
(1, 1, 'Shelf-read YA Fiction A-L', 'Check YA fiction section A through L for proper alphabetical order.',
    'shelving'::tasktype, 'beginner'::taskdifficulty,
    2.0, '2025-10-07 09:00:00-04', 4, '2025-10-11',
    '2025-10-08 16:30:00-04', 'completed', 'Thorough work. Found 8 misshelved items.'),

(2, 1, 'Help Set Up Libby on Patron Tablets', 'Assist 5 patrons with downloading and configuring the Libby app.',
    'tech_support'::tasktype, 'intermediate'::taskdifficulty,
    1.5, '2025-10-09 09:00:00-04', 9, '2025-10-12',
    '2025-10-11 15:00:00-04', 'completed', 'Patient and clear with explanations. Patrons appreciated the help.'),

-- Mackenzie Osei tasks
(3, 2, 'Create Halloween Storytime Decorations', 'Design and create decorations for the Halloween storytime event.',
    'event_assistant'::tasktype, 'beginner'::taskdifficulty,
    3.0, '2025-10-01 09:00:00-04', 4, '2025-10-25',
    NULL, 'in_progress', NULL),

(4, 2, 'Shelve Picture Books', 'Shelve returned picture books and straighten the picture book area.',
    'shelving'::tasktype, 'beginner'::taskdifficulty,
    1.5, '2025-10-09 09:00:00-04', 4, '2025-10-09',
    '2025-10-09 16:00:00-04', 'completed', 'Good work. Area looks much better.'),

-- Brayden Mensah tasks
(5, 3, 'Lead Reading Buddy Session (Grades 1-2)', 'Facilitate paired reading session with 6 elementary students.',
    'reading_helper'::tasktype, 'intermediate'::taskdifficulty,
    1.5, '2025-10-06 09:00:00-04', 3, '2025-10-06',
    '2025-10-06 16:30:00-04', 'completed', 'Excellent rapport with kids. All 6 students engaged throughout.'),

(6, 3, 'Write Teen Book Review for Newsletter', 'Write 300-word review of a recent YA title for the library newsletter.',
    'administrative'::tasktype, 'intermediate'::taskdifficulty,
    1.0, '2025-10-08 09:00:00-04', 3, '2025-10-15',
    '2025-10-10 10:00:00-04', 'completed', 'Well-written review of "The Sun Is Also a Star." Publishing in November newsletter.'),

(7, 3, 'Mentor New Teen Volunteer (Arianna)', 'Show Arianna the shelving process and answer questions during her first month.',
    'mentoring'::tasktype, 'advanced'::taskdifficulty,
    2.0, '2025-09-02 09:00:00-04', 1, '2025-10-01',
    '2025-10-01 17:00:00-04', 'completed', 'Brayden was patient and supportive. Arianna is now confident shelving independently.'),

-- Arianna Boateng tasks
(8, 4, 'Shelve Children''s Nonfiction', 'Shelve returned children''s nonfiction by Dewey number.',
    'shelving'::tasktype, 'beginner'::taskdifficulty,
    2.0, '2025-10-11 09:00:00-04', 4, '2025-10-11',
    '2025-10-11 13:00:00-04', 'completed', 'Good Dewey accuracy. Only 1 item misshelved out of 30.'),

-- Jordan Asante tasks
(9, 5, 'Assist with After-School Coding Club', 'Help run Scratch coding session for ages 8-12.',
    'program_helper'::tasktype, 'intermediate'::taskdifficulty,
    2.0, '2025-10-08 09:00:00-04', 9, '2025-10-08',
    '2025-10-08 17:00:00-04', 'completed', 'Great with the kids. Helped debug several projects and kept everyone on track.'),

(10, 5, 'Set Up Gaming Tournament', 'Help configure switches and screens for Saturday gaming tournament.',
    'tech_support'::tasktype, 'intermediate'::taskdifficulty,
    1.5, '2025-10-10 09:00:00-04', 9, '2025-10-12',
    NULL, 'in_progress', NULL);

------------------------------------------------------------
-- Teen Volunteer Hour Logs (12)
------------------------------------------------------------
INSERT INTO teen_volunteer_hour_logs (
    id, volunteer_id, service_date, hours, minutes, task_id,
    task_type, task_description, branch_id,
    items_shelved, programs_assisted, patrons_helped,
    verified, verified_by_id, verified_at, supervised_by_id
) VALUES
-- Ryder Khan hours
(1, 1, '2025-10-08', 2.0, 0, 1,
    'shelving'::tasktype, 'Shelf-read YA Fiction A-L', 1,
    8, NULL, NULL,
    true, 4, '2025-10-08 17:00:00-04', 4),

(2, 1, '2025-10-11', 1.5, 0, 2,
    'tech_support'::tasktype, 'Helped 5 patrons set up Libby app', 1,
    NULL, NULL, 5,
    true, 9, '2025-10-11 16:00:00-04', 9),

(3, 1, '2025-10-09', 2.0, 0, NULL,
    'shelving'::tasktype, 'Regular shelving shift - YA and children''s returns', 1,
    45, NULL, NULL,
    true, 4, '2025-10-09 17:00:00-04', 4),

-- Mackenzie Osei hours
(4, 2, '2025-10-04', 3.0, 0, 3,
    'event_assistant'::tasktype, 'Worked on Halloween storytime decorations', 1,
    NULL, NULL, NULL,
    true, 4, '2025-10-04 17:00:00-04', 4),

(5, 2, '2025-10-09', 1.5, 0, 4,
    'shelving'::tasktype, 'Shelved picture books and straightened area', 1,
    35, NULL, NULL,
    true, 4, '2025-10-09 17:00:00-04', 4),

-- Brayden Mensah hours
(6, 3, '2025-10-06', 1.5, 0, 5,
    'reading_helper'::tasktype, 'Led reading buddy session with 6 students', 1,
    NULL, 1, 6,
    true, 3, '2025-10-06 17:00:00-04', 3),

(7, 3, '2025-10-08', 2.5, 0, NULL,
    'shelving'::tasktype, 'Regular shelving shift and helped patron find books', 1,
    52, NULL, 2,
    true, 4, '2025-10-08 17:00:00-04', 4),

(8, 3, '2025-10-10', 1.0, 0, 6,
    'administrative'::tasktype, 'Wrote book review for newsletter', 1,
    NULL, NULL, NULL,
    true, 3, '2025-10-10 17:00:00-04', 3),

(9, 3, '2025-10-01', 2.0, 0, 7,
    'mentoring'::tasktype, 'Final mentoring session with Arianna', 1,
    NULL, NULL, NULL,
    true, 1, '2025-10-01 17:00:00-04', 1),

-- Arianna Boateng hours
(10, 4, '2025-10-11', 2.0, 0, 8,
    'shelving'::tasktype, 'Shelved children''s nonfiction by Dewey', 1,
    30, NULL, NULL,
    true, 4, '2025-10-11 14:00:00-04', 4),

-- Jordan Asante hours
(11, 5, '2025-10-08', 2.0, 0, 9,
    'program_helper'::tasktype, 'Assisted with after-school coding club', 1,
    NULL, 1, 8,
    true, 9, '2025-10-08 17:00:00-04', 9),

(12, 5, '2025-10-10', 1.5, 30, 10,
    'tech_support'::tasktype, 'Setting up gaming tournament equipment', 1,
    NULL, NULL, NULL,
    false, NULL, NULL, 9);

------------------------------------------------------------
-- Teen Advisory Board Members (3)
------------------------------------------------------------
INSERT INTO teen_advisory_board_members (
    id, volunteer_id, joined_date, term_start, term_end,
    position, total_meetings_attended, total_meetings_held,
    attendance_percentage, initiatives_proposed, initiatives_approved,
    projects_led, has_voting_rights, votes_cast,
    is_active, performance_notes, leadership_rating
) VALUES
(1, 1, '2025-06-15 10:00:00-04', '2025-09-01', '2026-06-30',
    'Secretary', 4, 4,
    100.0, 2, 1,
    ARRAY['teen_tech_help_desk']::varchar[], true, 4,
    true, 'Reliable note-taker. Proposed and is leading the teen tech help desk initiative.', 4),

(2, 2, '2025-06-15 10:00:00-04', '2025-09-01', '2026-06-30',
    'Events Coordinator', 3, 4,
    75.0, 3, 2,
    ARRAY['halloween_storytime', 'winter_reading_challenge']::varchar[], true, 3,
    true, 'Creative and energetic. Driving force behind seasonal events programming.', 4),

(3, 3, '2025-01-20 10:00:00-05', '2025-01-20', '2026-06-30',
    'Chair', 4, 4,
    100.0, 5, 4,
    ARRAY['reading_buddies_expansion', 'teen_newsletter', 'college_prep_series']::varchar[], true, 4,
    true, 'Outstanding leader. Runs meetings effectively. Graduating senior — need succession plan.', 5);

-- Teacher user bound to the elementary school partner (id 1), so the
-- /teacher portal (professional development, reading dashboards) is testable.
-- Lives here rather than 02_users.sql because users.school_id references
-- outreach_partners, which are created in this file.
INSERT INTO users (id, email, password_hash, first_name, last_name, role, is_active, patron_status, card_type, notice_preference, address_status, address_line1, city, state, zip_code, country, ui_mode, library_card, phone, home_branch_id, home_library_system_id, date_of_birth, language_preference, email_verified, track_reading_history, discreet_receipts, allow_staff_access_to_history, notification_frequency, totp_enabled, totp_setup_dismissals, recovery_email_verified, security_alert_new_login, security_alert_changes, onboarding_skipped, show_tooltips, show_feature_highlights, estate_followup_required, parental_consent_given, address_returned_mail_count, reading_minutes_owed, reading_minutes_logged, failed_login_attempts, room_reservation_no_show_count, school_id) VALUES
(230, 'nora.alvarez@lscschools.org', '$2b$12$nTt7W3tRHZhhcoeyOjYxlOvusQprdCsQZDuxcWGn7fZ/dMWoicTJK', 'Nora', 'Alvarez', 'teacher', true, 'active', 'standard', 'email', 'valid', '88 Schoolhouse Rd', 'Little Schitt Creek', 'OH', '43701', 'US', 'standard', 'LSCPL-40001', '740-555-4001', 1, 1, '1989-04-03', 'en', true, true, false, false, 'weekly', false, 0, false, false, false, true, true, true, false, false, 0, 0, 0, 0, 0, 1)
ON CONFLICT (id) DO NOTHING;
SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));

COMMIT;
