-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 29: Staff board, expertise, projects, skills, welcome packets, volunteers
-- Depends on: 02_users.sql (staff 1-15, patrons 16-210), 09_outreach.sql (volunteers)
-- Tables: staff_board_posts, staff_board_replies, staff_expertise, staff_projects,
--         skills, user_skills, welcome_packets, welcome_packet_assemblies,
--         volunteer_communications, volunteer_milestones, volunteer_skills

BEGIN;

-- Clean existing data (children first)
DELETE FROM staff_board_replies;
DELETE FROM staff_board_posts;
DELETE FROM staff_expertise;
DELETE FROM staff_projects;
DELETE FROM user_skills;
DELETE FROM skills;
DELETE FROM welcome_packet_assemblies;
DELETE FROM welcome_packets;
DELETE FROM volunteer_communications;
DELETE FROM volunteer_milestones;
DELETE FROM volunteer_skills;

-- Reset sequences
ALTER SEQUENCE staff_board_posts_id_seq RESTART WITH 1;
ALTER SEQUENCE staff_board_replies_id_seq RESTART WITH 1;
ALTER SEQUENCE staff_expertise_id_seq RESTART WITH 1;
ALTER SEQUENCE staff_projects_id_seq RESTART WITH 1;
ALTER SEQUENCE skills_id_seq RESTART WITH 1;
ALTER SEQUENCE user_skills_id_seq RESTART WITH 1;
ALTER SEQUENCE welcome_packets_id_seq RESTART WITH 1;
ALTER SEQUENCE welcome_packet_assemblies_id_seq RESTART WITH 1;
ALTER SEQUENCE volunteer_communications_id_seq RESTART WITH 1;
ALTER SEQUENCE volunteer_milestones_id_seq RESTART WITH 1;
ALTER SEQUENCE volunteer_skills_id_seq RESTART WITH 1;

-- ============================================================================
-- STAFF BOARD POSTS (8)
-- ============================================================================

INSERT INTO staff_board_posts (id, title, content, category, pinned, archived, author_id, created_at, updated_at) VALUES
(1, 'Summer Hours Reminder -- Starts June 1',
 'Just a reminder that summer hours kick in June 1. We''ll be open Saturdays until 4pm instead of 2pm, and Monday evenings until 8pm. Updated schedule is posted in the break room. Please double-check your shifts and let David know ASAP if you have conflicts.',
 'memo', true, false, 3, '2026-03-15 09:00:00-04', '2026-03-15 09:00:00-04'),

(2, 'Staff Potluck -- Friday April 10',
 'It''s that time again! Spring potluck in the community room after closing on Friday April 10. Sign-up sheet is on the fridge. We already have three casseroles so maybe branch out. Carlos, I''m looking at you.',
 'general', false, false, 7, '2026-03-28 11:30:00-04', '2026-03-28 11:30:00-04'),

(3, 'Ernie Update: He Found the Bean Bag Chair',
 'For those who missed it yesterday, Ernie discovered the new bean bag chair in the children''s area. He has claimed it. Rachel tried to move him and he gave her The Look. We''re now down one bean bag chair. Attached: photo of Ernie looking extremely comfortable and not at all sorry.',
 'library_happenings', false, false, 9, '2026-04-02 14:15:00-04', '2026-04-02 14:15:00-04'),

(4, 'Book Sale Planning -- Need Volunteers',
 'Annual book sale is scheduled for May 17-18. We need to start sorting donations in the basement. I''m setting up sorting sessions on Wednesday afternoons starting April 16. If you can spare an hour here and there, please sign up. Last year we raised $2,400 and I''d love to beat that.',
 'library_happenings', true, false, 2, '2026-04-05 10:00:00-04', '2026-04-05 10:00:00-04'),

(5, 'Congrats to Janet -- 15 Years!',
 'Please join me in congratulating Janet Ruiz on 15 years at Little Schitt Creek Library. From part-time shelver to our reference wizard, Janet has helped more people find what they needed than any of us can count. There will be cake in the break room on Thursday. Janet, we''re so glad you''re here.',
 'general', false, false, 1, '2026-04-08 08:45:00-04', '2026-04-08 08:45:00-04'),

(6, 'State Library Conference -- Registration Open',
 'Ohio Library Council annual conference is July 15-17 in Columbus. We have budget for two staff members to attend. If you''re interested, send me a paragraph about which sessions you''d attend and how it would benefit our library. Deadline April 25.',
 'professional_dev', false, false, 1, '2026-04-10 09:30:00-04', '2026-04-10 09:30:00-04'),

(7, 'New Self-Checkout Kiosk Tips',
 'The new self-checkout kiosk is live as of Monday. A few things I''ve noticed: patrons need to place items one at a time on the scanner pad, the receipt printer jams if you pull the paper too fast, and the "help" button actually works now (it pages the circ desk). Please walk patrons through it the first time rather than just pointing at it.',
 'tips_tricks', true, false, 4, '2026-04-12 13:00:00-04', '2026-04-12 13:00:00-04'),

(8, 'Bookmobile Route Change -- Maple Street Detour',
 'Heads up: Maple Street is closed for water main work through the end of April. I''m rerouting through Oak Avenue, which adds about 10 minutes. If anyone gets calls from Maple Street patrons wondering where I am, please let them know about the detour. I''ve posted signs at the usual stops.',
 'memo', false, false, 14, '2026-04-14 07:30:00-04', '2026-04-14 07:30:00-04');

SELECT setval('staff_board_posts_id_seq', 8);

-- ============================================================================
-- STAFF BOARD REPLIES (~12)
-- ============================================================================

INSERT INTO staff_board_replies (id, content, post_id, author_id, created_at, updated_at) VALUES
-- Replies to post 2 (potluck)
(1, 'I''m bringing my abuela''s empanadas. You''re all welcome.',
 2, 8, '2026-03-28 12:15:00-04', '2026-03-28 12:15:00-04'),
(2, 'In my defense, people LIKE my casserole. But fine, I''ll bring a salad.',
 2, 8, '2026-03-28 12:45:00-04', '2026-03-28 12:45:00-04'),
(3, 'I can bring plates and cups. Also Carlos, your casserole is great, ignore Betty.',
 2, 12, '2026-03-28 14:00:00-04', '2026-03-28 14:00:00-04'),

-- Replies to post 3 (Ernie bean bag)
(4, 'I did NOT give him The Look. He gave ME The Look. There is a difference and it is important.',
 3, 9, '2026-04-02 14:30:00-04', '2026-04-02 14:30:00-04'),
(5, 'Can confirm. I witnessed The Look. It was devastating.',
 3, 10, '2026-04-02 15:00:00-04', '2026-04-02 15:00:00-04'),
(6, 'I''ll order another bean bag. That one belongs to Ernie now.',
 3, 1, '2026-04-02 16:00:00-04', '2026-04-02 16:00:00-04'),

-- Replies to post 4 (book sale)
(7, 'I can do Wednesdays starting the 23rd. Should I bring my label maker?',
 4, 15, '2026-04-05 11:30:00-04', '2026-04-05 11:30:00-04'),
(8, 'Yes to the label maker. Also, whoever donated the 47 Danielle Steel novels -- thank you, I think.',
 4, 2, '2026-04-05 13:00:00-04', '2026-04-05 13:00:00-04'),

-- Replies to post 5 (Janet congrats)
(9, 'Thank you Sam. And thank you all. I still remember my first day shelving and putting the Dewey 800s in the 600s. David very kindly did not fire me.',
 5, 5, '2026-04-08 09:15:00-04', '2026-04-08 09:15:00-04'),
(10, 'I considered it. Briefly. Happy 15 years, Janet.',
 5, 3, '2026-04-08 09:30:00-04', '2026-04-08 09:30:00-04'),

-- Replies to post 6 (conference)
(11, 'I''d love to go. There''s a session on genealogy digitization that would help our local history project.',
 6, 6, '2026-04-10 10:45:00-04', '2026-04-10 10:45:00-04'),

-- Replies to post 7 (self-checkout)
(12, 'The receipt printer tip is clutch. I''ve already unjammed it three times today.',
 7, 7, '2026-04-12 15:30:00-04', '2026-04-12 15:30:00-04');

SELECT setval('staff_board_replies_id_seq', 12);

-- ============================================================================
-- STAFF EXPERTISE (10)
-- ============================================================================

INSERT INTO staff_expertise (id, staff_id, organization_id, domain, description, level, relevant_credentials, years_experience, willing_to_mentor, willing_to_train, willing_to_consult, is_public) VALUES
(1, 9, 1, 'Early Literacy',
 'Designing and delivering storytime programs for ages 0-5. Familiar with Every Child Ready to Read framework and early literacy milestones.',
 'expert', '["Ohio Early Literacy Specialist Certificate"]', 8, true, true, true, true),

(2, 9, 1, 'Storytime Programming',
 'Planning and executing interactive storytimes including flannel boards, puppets, songs, and movement activities.',
 'advanced', null, 8, true, true, false, true),

(3, 6, 1, 'Local History & Genealogy',
 'Schitt Creek township history, land records, and census research. Built our local history vertical file system.',
 'expert', '["Genealogical Research Certificate - National Genealogical Society"]', 12, true, true, true, true),

(4, 6, 1, 'Genealogy Research Methods',
 'Census records, vital statistics, church records, immigration documents. Comfortable with Ancestry, FamilySearch, and newspaper archives.',
 'advanced', null, 12, true, true, true, true),

(5, 11, 1, 'Network Administration',
 'Library network infrastructure including patron WiFi, staff network, print server, and firewall management.',
 'advanced', '["CompTIA Network+"]', 5, false, true, true, false),

(6, 11, 1, '3D Printing & Makerspace',
 'Operating and maintaining FDM 3D printers. Teaching patrons basic CAD and slicing software. Troubleshooting print failures.',
 'proficient', null, 3, true, true, false, true),

(7, 5, 1, 'Reference Interview Techniques',
 'Skilled at helping patrons articulate what they actually need, especially when they start with "I''m looking for that book with the blue cover."',
 'expert', '["MLS - Kent State University"]', 15, true, true, true, true),

(8, 10, 1, 'Teen Programming',
 'Developing programs that teens actually want to attend. Gaming nights, maker activities, creative writing workshops.',
 'advanced', null, 6, true, true, false, true),

(9, 4, 1, 'ILS Administration',
 'System administration for our integrated library system. Patron record management, report generation, and troubleshooting.',
 'expert', null, 10, false, true, true, false),

(10, 14, 1, 'Bookmobile Operations',
 'Route planning, vehicle maintenance coordination, outreach scheduling, and mobile collection management.',
 'proficient', '["CDL Class B"]', 4, false, false, true, true);

SELECT setval('staff_expertise_id_seq', 10);

-- ============================================================================
-- STAFF PROJECTS (4)
-- ============================================================================

INSERT INTO staff_projects (id, organization_id, title, description, expected_impact, resources_needed, lead_id, team_member_ids, status, approved_by_id, approved_date, approval_notes, budget_requested, budget_approved, budget_spent, proposed_start_date, proposed_end_date, actual_start_date, actual_end_date, outcomes_summary, lessons_learned, is_innovation_project, tags) VALUES
(1, 1, 'Summer Reading Program 2026',
 'Annual summer reading program for all ages. Theme: "Read Around the World." Includes reading logs, weekly prizes, performer visits, and a grand finale party.',
 'Increase summer circulation by 15%. Engage at least 200 participants across all age groups. Reduce summer slide in elementary readers.',
 'Programming budget for performers, prize supplies, printing for reading logs, staff time for weekly events',
 9, '[2, 10, 15]', 'in_progress', 1, '2026-02-15 10:00:00-05', 'Approved. Great theme choice.',
 3500.00, 3200.00, 1100.00,
 '2026-06-01 00:00:00-04', '2026-08-15 00:00:00-04', '2026-03-01 00:00:00-05', null,
 null, null, false, '["summer reading", "youth", "programming"]'),

(2, 1, 'Website Redesign',
 'Complete overhaul of the library website. Current site is from 2019 and is not mobile-friendly. New site will include online catalog search, event calendar, and room booking.',
 'Improve patron self-service. Reduce phone calls for basic info by 30%. Make all services accessible on mobile devices.',
 'Web hosting upgrade, staff training time, possible contract with local web developer for accessibility audit',
 4, '[11, 1]', 'approved', 1, '2026-03-20 14:00:00-04', 'Approved. Prioritize mobile and accessibility.',
 2000.00, 1800.00, 0.00,
 '2026-05-01 00:00:00-04', '2026-09-30 00:00:00-04', null, null,
 null, null, false, '["technology", "website", "accessibility"]'),

(3, 1, 'Collection Weeding -- Adult Nonfiction',
 'Systematic review of adult nonfiction collection, focusing on 500s (science) and 600s (technology/medicine). Many titles have outdated information that could be harmful, especially medical and computer books.',
 'Remove outdated materials. Free up shelf space for new acquisitions. Improve collection currency metrics for state report.',
 'Staff time (estimated 40 hours total), replacement budget for key subject areas',
 5, '[6, 3]', 'in_progress', 2, '2026-01-10 09:00:00-05', 'Long overdue. Please prioritize medical and tech titles.',
 500.00, 500.00, 275.00,
 '2026-02-01 00:00:00-05', '2026-05-31 00:00:00-04', '2026-02-03 00:00:00-05', null,
 null, null, false, '["collection development", "weeding", "nonfiction"]'),

(4, 1, 'Makerspace Expansion',
 'Expand makerspace offerings beyond 3D printing. Add vinyl cutter, button maker, sewing machine, and basic electronics kits. Convert storage closet adjacent to current maker area.',
 'Broaden creative programming options. Attract new patron demographics. Support local entrepreneurs and crafters.',
 'Equipment purchases, closet conversion (shelving, electrical, lighting), staff training on new equipment',
 11, '[4, 10]', 'proposed', null, null, null,
 4500.00, null, null,
 '2026-07-01 00:00:00-04', '2026-12-31 00:00:00-05', null, null,
 null, null, true, '["makerspace", "technology", "innovation"]');

SELECT setval('staff_projects_id_seq', 4);

-- ============================================================================
-- SKILLS (12)
-- ============================================================================

INSERT INTO skills (id, name, description, category, is_active, created_at, updated_at) VALUES
(1,  'Customer Service',       'Patron interaction, conflict resolution, and welcoming demeanor',  'core',          true, '2025-08-01 09:00:00-04', '2025-08-01 09:00:00-04'),
(2,  'Cataloging',             'MARC records, copy cataloging, original cataloging, and authority control', 'technical', true, '2025-08-01 09:00:00-04', '2025-08-01 09:00:00-04'),
(3,  'Reference Interview',    'Determining patron information needs through effective questioning', 'core',         true, '2025-08-01 09:00:00-04', '2025-08-01 09:00:00-04'),
(4,  'Tech Support',           'Assisting patrons with computers, printing, WiFi, and basic devices', 'technical',   true, '2025-08-01 09:00:00-04', '2025-08-01 09:00:00-04'),
(5,  'Children''s Programming', 'Planning and delivering programs for children ages 0-12',          'programming',  true, '2025-08-01 09:00:00-04', '2025-08-01 09:00:00-04'),
(6,  'Teen Programming',       'Developing and facilitating programs for ages 13-18',              'programming',  true, '2025-08-01 09:00:00-04', '2025-08-01 09:00:00-04'),
(7,  'Collection Development', 'Selection, acquisition, weeding, and collection assessment',       'technical',    true, '2025-08-01 09:00:00-04', '2025-08-01 09:00:00-04'),
(8,  'Circulation Procedures', 'Check-in/out, holds, ILL, fines, and patron account management',  'core',         true, '2025-08-01 09:00:00-04', '2025-08-01 09:00:00-04'),
(9,  'Readers Advisory',       'Matching patrons with books based on interests and reading history', 'core',        true, '2025-08-01 09:00:00-04', '2025-08-01 09:00:00-04'),
(10, 'Outreach',               'Community engagement, partnerships, and bringing library services beyond the building', 'programming', true, '2025-08-01 09:00:00-04', '2025-08-01 09:00:00-04'),
(11, 'Digital Literacy',       'Teaching basic computer skills, internet safety, and online resources', 'technical', true, '2025-08-01 09:00:00-04', '2025-08-01 09:00:00-04'),
(12, 'ILS Administration',     'Integrated library system management, reports, and configuration', 'technical',    true, '2025-08-01 09:00:00-04', '2025-08-01 09:00:00-04');

SELECT setval('skills_id_seq', 12);

-- ============================================================================
-- USER SKILLS (~20)
-- ============================================================================
-- Staff linked to their skills. current_level: 1-5 scale

INSERT INTO user_skills (id, user_id, skill_id, current_level, assessed_at, created_at, updated_at) VALUES
-- Marlene Weldon (1, director) -- broad skills
(1,  1, 1, 5, '2026-01-15 10:00:00-05', '2025-08-15 09:00:00-04', '2026-01-15 10:00:00-05'),
(2,  1, 7, 4, '2026-01-15 10:00:00-05', '2025-08-15 09:00:00-04', '2026-01-15 10:00:00-05'),
-- Stevie Leigh (2, asst director)
(3,  2, 1, 5, '2026-01-15 10:30:00-05', '2025-08-15 09:00:00-04', '2026-01-15 10:30:00-05'),
(4,  2, 7, 5, '2026-01-15 10:30:00-05', '2025-08-15 09:00:00-04', '2026-01-15 10:30:00-05'),
-- David Brooks (3, head circ)
(5,  3, 8, 5, '2026-01-15 11:00:00-05', '2025-08-15 09:00:00-04', '2026-01-15 11:00:00-05'),
(6,  3, 1, 4, '2026-01-15 11:00:00-05', '2025-08-15 09:00:00-04', '2026-01-15 11:00:00-05'),
-- Lisa Patel (4, head tech)
(7,  4, 12, 5, '2026-01-15 11:30:00-05', '2025-08-15 09:00:00-04', '2026-01-15 11:30:00-05'),
(8,  4, 4, 4, '2026-01-15 11:30:00-05', '2025-08-15 09:00:00-04', '2026-01-15 11:30:00-05'),
-- Janet Ruiz (5, reference)
(9,  5, 3, 5, '2026-01-15 12:00:00-05', '2025-08-15 09:00:00-04', '2026-01-15 12:00:00-05'),
(10, 5, 9, 5, '2026-01-15 12:00:00-05', '2025-08-15 09:00:00-04', '2026-01-15 12:00:00-05'),
-- Tom Nguyen (6, reference)
(11, 6, 3, 4, '2026-01-15 13:00:00-05', '2025-08-15 09:00:00-04', '2026-01-15 13:00:00-05'),
(12, 6, 9, 4, '2026-01-15 13:00:00-05', '2025-08-15 09:00:00-04', '2026-01-15 13:00:00-05'),
-- Betty Wright (7, circ)
(13, 7, 8, 4, '2026-01-15 13:30:00-05', '2025-08-15 09:00:00-04', '2026-01-15 13:30:00-05'),
(14, 7, 1, 5, '2026-01-15 13:30:00-05', '2025-08-15 09:00:00-04', '2026-01-15 13:30:00-05'),
-- Rachel Kim (9, children's)
(15, 9, 5, 5, '2026-01-15 14:00:00-05', '2025-08-15 09:00:00-04', '2026-01-15 14:00:00-05'),
-- Marcus Jackson (10, teen)
(16, 10, 6, 5, '2026-01-15 14:30:00-05', '2025-08-15 09:00:00-04', '2026-01-15 14:30:00-05'),
-- Kevin Murphy (11, IT)
(17, 11, 4, 5, '2026-01-15 15:00:00-05', '2025-08-15 09:00:00-04', '2026-01-15 15:00:00-05'),
(18, 11, 11, 4, '2026-01-15 15:00:00-05', '2025-08-15 09:00:00-04', '2026-01-15 15:00:00-05'),
-- Frank Kovacs (14, bookmobile)
(19, 14, 10, 4, '2026-01-15 15:30:00-05', '2025-08-15 09:00:00-04', '2026-01-15 15:30:00-05'),
-- Diana Osei (15, outreach)
(20, 15, 10, 5, '2026-01-15 16:00:00-05', '2025-08-15 09:00:00-04', '2026-01-15 16:00:00-05');

SELECT setval('user_skills_id_seq', 20);

-- ============================================================================
-- WELCOME PACKETS (3)
-- ============================================================================

INSERT INTO welcome_packets (id, title, packet_type, description, languages_included, components, digital_url, print_available, digital_available, target_audience, creation_date, last_updated_date, is_active, custom_metadata, created_at, updated_at) VALUES
(1, 'Welcome to Your Library -- Adult',
 'new_resident',
 'Everything a new adult patron needs to know: hours, location, services, how to use the catalog, digital resources, and upcoming programs. Includes a bookmark and a library card holder.',
 ARRAY['English', 'Spanish'], ARRAY['Welcome letter', 'Services brochure', 'Hours card', 'Bookmark', 'Digital resources guide', 'Library card holder'],
 '/packets/adult-welcome.pdf', true, true, 'Adults 18+',
 '2025-09-01', '2026-01-15', true, '{"pages": 4, "last_print_run": 200}',
 '2025-09-01 10:00:00-04', '2026-01-15 10:00:00-05'),

(2, 'Welcome to Your Library -- Youth & Family',
 'youth',
 'Kid-friendly welcome packet with a reading log, sticker sheet, program calendar, and info for parents about storytime, homework help, and summer reading. Designed to make kids excited about their first library card.',
 ARRAY['English', 'Spanish'], ARRAY['Welcome letter for parents', 'Kid activity sheet', 'Reading log', 'Sticker sheet', 'Program calendar', 'Bookmark'],
 '/packets/youth-welcome.pdf', true, true, 'Children and families',
 '2025-09-01', '2026-02-01', true, '{"pages": 6, "last_print_run": 150}',
 '2025-09-01 10:00:00-04', '2026-02-01 10:00:00-05'),

(3, 'Welcome to Your Library -- Senior',
 'senior',
 'Large-print welcome guide covering library services relevant to seniors: large print collection, audiobooks, homebound delivery, bookmobile stops, computer classes, and community programs.',
 ARRAY['English'], ARRAY['Large-print welcome letter', 'Services guide', 'Bookmobile schedule', 'Computer class schedule', 'Large-print bookmark'],
 '/packets/senior-welcome.pdf', true, true, 'Seniors 65+',
 '2025-10-01', '2026-01-15', true, '{"pages": 3, "large_print": true, "last_print_run": 100}',
 '2025-10-01 10:00:00-04', '2026-01-15 10:00:00-05');

SELECT setval('welcome_packets_id_seq', 3);

-- ============================================================================
-- WELCOME PACKET ASSEMBLIES (3)
-- ============================================================================

INSERT INTO welcome_packet_assemblies (id, packet_id, assembly_date, quantity_assembled, assembled_by, volunteer_hours, notes, created_at, updated_at) VALUES
(1, 1, '2026-01-20', 100,
 'Diana Osei and Tuesday volunteers',
 4.0, 'Assembled during Tuesday volunteer shift. Ran low on bookmarks -- need to reorder from printer.',
 '2026-01-20 15:00:00-05', '2026-01-20 15:00:00-05'),

(2, 2, '2026-02-05', 75,
 'Rachel Kim and children''s room volunteers',
 3.0, 'Kids helped fold the activity sheets. Added extra stickers because we had a surplus from summer reading.',
 '2026-02-05 14:00:00-05', '2026-02-05 14:00:00-05'),

(3, 3, '2026-02-10', 50,
 'Frank Kovacs',
 2.0, 'Assembled between bookmobile runs. All large print materials confirmed legible at 16pt.',
 '2026-02-10 11:00:00-05', '2026-02-10 11:00:00-05');

SELECT setval('welcome_packet_assemblies_id_seq', 3);

-- ============================================================================
-- VOLUNTEER COMMUNICATIONS (6)
-- ============================================================================
-- volunteer_id references volunteers table (IDs 1-8)

INSERT INTO volunteer_communications (id, volunteer_id, subject, message_body, communication_type, sent_by_id, sent_at, read_at, category, response_required, responded_at, response_content) VALUES
(1, 1, 'Welcome to the Volunteer Team!',
 'Hi! Welcome to the Little Schitt Creek Library volunteer team. We''re so glad to have you. Your first shift is Tuesday at 10am -- please come to the circulation desk and ask for David. He''ll get you set up with a nametag and show you around. Don''t hesitate to ask questions!',
 'email', 15, '2025-10-01 09:00:00-04', '2025-10-01 11:30:00-04', 'onboarding', false, null, null),

(2, 3, 'Schedule Change Request',
 'Hi there -- just checking in about your availability for March. You mentioned you might need to shift from Wednesdays to Thursdays. Let me know what works and I''ll update the schedule.',
 'email', 15, '2026-02-20 10:00:00-05', '2026-02-20 14:00:00-05', 'scheduling', true, '2026-02-21 09:00:00-05',
 'Thursdays would be great starting in March. Same time, 1-4pm. Thank you for being flexible!'),

(3, 2, 'Thank You for Book Sale Help',
 'Just wanted to say thanks for putting in those extra hours sorting donations for the book sale. You organized the entire children''s section by yourself and it looked fantastic. We really appreciate your dedication.',
 'email', 2, '2026-03-15 11:00:00-04', '2026-03-15 18:00:00-04', 'appreciation', false, null, null),

(4, 5, 'Volunteer Appreciation Dinner -- Save the Date',
 'Mark your calendar: our annual Volunteer Appreciation Dinner is April 28 at 6pm in the community room. Dinner is on us. Please RSVP by April 20 so we can get an accurate headcount for the caterer.',
 'email', 1, '2026-04-01 09:00:00-04', '2026-04-01 12:00:00-04', 'event', true, '2026-04-02 10:00:00-04',
 'I''ll be there! Can I bring my wife? She''s been hearing about the library for months and wants to see what all the fuss is about.'),

(5, 4, 'Summer Reading Volunteer Opportunity',
 'We''re looking for volunteers to help with our Summer Reading Program (June 1 - August 15). Shifts would be Tuesday and Thursday mornings, helping kids log their reading and handing out prizes. Interested?',
 'email', 9, '2026-04-10 13:00:00-04', null, 'recruitment', true, null, null),

(6, 7, 'Reminder: Volunteer Training Session',
 'Quick reminder that we have a volunteer training session this Saturday at 9am. We''ll cover the new self-checkout kiosk, updated shelving procedures, and emergency exits. Coffee and donuts provided. See you there!',
 'email', 3, '2026-04-16 08:00:00-04', '2026-04-16 08:45:00-04', 'training', false, null, null);

SELECT setval('volunteer_communications_id_seq', 6);

-- ============================================================================
-- VOLUNTEER MILESTONES (5)
-- ============================================================================

INSERT INTO volunteer_milestones (id, volunteer_id, milestone_type, achieved_at, achievement_value, celebration_message, staff_recognition, public_recognition, featured_on_social_media) VALUES
(1, 1, 'hours_25',  '2026-01-15 10:00:00-05', 25.0,
 'You''ve reached 25 volunteer hours! Thank you for being such a reliable part of our shelving team. The stacks have never looked better.',
 'Recognized by David Brooks at January staff meeting', true, false),

(2, 2, 'hours_50',  '2026-02-28 15:00:00-05', 50.0,
 'Fifty hours! You are officially one of our most dedicated volunteers. Your work on the book sale sorting was above and beyond.',
 'Certificate presented by Stevie Leigh', true, true),

(3, 4, 'hours_25',  '2026-03-10 14:00:00-04', 25.0,
 'Congratulations on 25 hours of volunteering! The teen area patrons always light up when they see you there.',
 'Acknowledged by Marcus Jackson', true, false),

(4, 6, 'hours_100', '2026-03-20 11:00:00-04', 100.0,
 'One hundred hours of service to your community library! We are so grateful for your dedication. The garden out front is your legacy.',
 'Special recognition by Marlene Weldon at board meeting. Gift card to local nursery.', true, true),

(5, 3, 'hours_50',  '2026-04-05 16:00:00-04', 50.0,
 'Half a century of volunteer hours! Your tech help sessions have made such a difference for our senior patrons. Thank you for your patience and kindness.',
 'Recognized by Diana Osei', true, false);

SELECT setval('volunteer_milestones_id_seq', 5);

-- ============================================================================
-- VOLUNTEER SKILLS (8)
-- ============================================================================

INSERT INTO volunteer_skills (id, volunteer_id, skill_name, proficiency_level, years_of_experience, description, verified) VALUES
(1, 1, 'Shelving',        'intermediate', 1.0, 'Accurate shelving in Dewey and fiction sections. Knows the difference between MC and SC prefixes.', true),
(2, 2, 'Shelving',        'advanced',     2.0, 'Can shelve any section including AV and periodicals. Trains new volunteers on shelving procedures.', true),
(3, 3, 'Tech Help',       'advanced',     3.0, 'Helps seniors with email, online banking basics, and smartphone setup. Very patient.', true),
(4, 4, 'Reading Buddies', 'intermediate', 1.0, 'Paired reading with elementary students. Completed background check and reading buddy training.', true),
(5, 5, 'Shelving',        'beginner',     0.5, 'Learning the ropes. Comfortable with fiction and easy readers. Working on nonfiction.', true),
(6, 6, 'Gardening',       'advanced',     4.0, 'Maintains the library garden beds. Plans seasonal plantings. Coordinates with local garden club.', true),
(7, 7, 'Crafts',          'intermediate', 1.5, 'Helps prep materials for children''s craft programs. Can lead simple craft activities independently.', true),
(8, 3, 'Shelving',        'intermediate', 3.0, 'Also helps with shelving when tech help desk is quiet. Reliable and thorough.', true);

SELECT setval('volunteer_skills_id_seq', 8);

COMMIT;
