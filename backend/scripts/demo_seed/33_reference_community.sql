-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 33: Reference desk, community archive, conversation circles, ESL,
--           cultural programs, multilingual resources, citizenship resources
-- Depends on: 02_users.sql (staff 1-15, patrons 16-210)
-- Staff: Janet Ruiz (id=5), Tom Nguyen (id=6) = reference librarians

BEGIN;

-- Reset sequences
ALTER SEQUENCE reference_questions_id_seq RESTART WITH 1;
ALTER SEQUENCE reference_statistics_id_seq RESTART WITH 1;
ALTER SEQUENCE community_archive_submissions_id_seq RESTART WITH 1;
ALTER SEQUENCE esl_classes_id_seq RESTART WITH 1;
ALTER SEQUENCE esl_enrollments_id_seq RESTART WITH 1;
ALTER SEQUENCE conversation_circles_id_seq RESTART WITH 1;
ALTER SEQUENCE conversation_circle_sessions_id_seq RESTART WITH 1;
ALTER SEQUENCE conversation_circle_participants_id_seq RESTART WITH 1;
ALTER SEQUENCE cultural_programs_id_seq RESTART WITH 1;
ALTER SEQUENCE cultural_program_registrations_id_seq RESTART WITH 1;
ALTER SEQUENCE multilingual_resources_id_seq RESTART WITH 1;
ALTER SEQUENCE citizenship_resources_id_seq RESTART WITH 1;

-- Clean existing data (child tables first)
DELETE FROM conversation_circle_participants;
DELETE FROM conversation_circle_sessions;
DELETE FROM conversation_circles;
DELETE FROM esl_enrollments;
DELETE FROM esl_classes;
DELETE FROM cultural_program_registrations;
DELETE FROM cultural_programs;
DELETE FROM reference_questions;
DELETE FROM reference_statistics;
DELETE FROM community_archive_submissions;
DELETE FROM multilingual_resources;
DELETE FROM citizenship_resources;

-- ============================================================================
-- REFERENCE QUESTIONS (15)
-- ============================================================================

INSERT INTO reference_questions (id, asked_at, branch_location, question_type, contact_method, duration_minutes, patron_type, subject_area, was_referred, referred_to, answered_by_id, notes) VALUES
(1,  '2026-01-07 10:15:00-05', 'Main',   'research',      'in_person',  45, 'adult',   'genealogy',        false, NULL,
 5,  'Patron looking for Civil War-era land records for Schitt County. Pulled census microfilm and showed them how to search FamilySearch.org.'),
(2,  '2026-01-09 14:30:00-05', 'Main',   'research',      'in_person',  30, 'teen',    'homework',         false, NULL,
 6,  'High school junior working on AP History paper about the Underground Railroad in Ohio. Pointed to Ohio Memory and our local history vertical file.'),
(3,  '2026-01-14 11:00:00-05', 'Main',   'directional',   'in_person',   5, 'adult',   'general',          false, NULL,
 5,  'Where are the tax forms? Directed to the display near the front desk. Reminded them about our free tax prep sessions.'),
(4,  '2026-01-16 09:45:00-05', 'Main',   'research',      'phone',      20, 'adult',   'legal',            true,  'Schitt County Legal Aid Society',
 6,  'Patron asked about filing a small claims case. Provided court forms from Ohio Supreme Court website. Referred to Legal Aid for actual legal advice.'),
(5,  '2026-01-21 15:00:00-05', 'Main',   'readers_advisory', 'in_person', 15, 'adult',  'fiction',         false, NULL,
 5,  'Patron finished all the Louise Penny mysteries and wants something similar. Suggested Elly Griffiths, Julia Spencer-Fleming, and Donna Leon.'),
(6,  '2026-01-23 10:30:00-05', 'Main',   'research',      'email',      35, 'adult',   'local_history',    false, NULL,
 6,  'Email from Schitt Creek Historical Society asking about the old creamery building on Main Street. Scanned three photos from our archive and sent dates from the 1923 Sanborn map.'),
(7,  '2026-02-04 13:15:00-05', 'Main',   'research',      'in_person',  40, 'adult',   'business',         true,  'SCORE Columbus',
 5,  'Patron wants to open a bakery downtown. Helped with demographics from Census Business Builder. Referred to SCORE for business plan mentoring.'),
(8,  '2026-02-06 16:00:00-05', 'Main',   'technology',    'in_person',  25, 'senior',  'technology',       false, NULL,
 6,  'Patron needed help setting up email on a new tablet. Walked them through Gmail setup and added their library card to the Libby app.'),
(9,  '2026-02-11 10:00:00-05', 'Main',   'research',      'in_person',  20, 'child',   'homework',         false, NULL,
 5,  'Fourth grader doing state report on Ohio. Helped find books in juvenile nonfiction and showed them the Ohio History Connection kids page.'),
(10, '2026-02-13 14:45:00-05', 'Main',   'research',      'phone',      15, 'adult',   'genealogy',        false, NULL,
 6,  'Phone call asking how to get a copy of a 1952 birth certificate. Explained Ohio vital records request process and gave them the ODH website.'),
(11, '2026-02-20 11:30:00-05', 'Main',   'readers_advisory', 'in_person', 10, 'teen',   'fiction',         false, NULL,
 5,  'Teen looking for books like the Hunger Games. Recommended Divergent, Red Rising, and The Maze Runner. They left with all three.'),
(12, '2026-03-03 09:30:00-05', 'Main',   'research',      'in_person',  50, 'adult',   'genealogy',        false, NULL,
 6,  'Patron brought in a box of old family photos. Helped identify locations using our Schitt Creek postcard collection. Patron donated scans to the community archive.'),
(13, '2026-03-10 15:30:00-04', 'Main',   'research',      'in_person',  30, 'adult',   'government',       true,  'Schitt County Job and Family Services',
 5,  'Patron needed help understanding Medicaid renewal paperwork. Helped them read the letter and find their caseworker contact. Referred to JFS for the actual application.'),
(14, '2026-03-18 10:15:00-04', 'Main',   'technology',    'in_person',  20, 'adult',   'technology',       false, NULL,
 6,  'Patron needed to scan and email documents for a rental application. Showed them the public scanner and helped attach files in their email.'),
(15, '2026-04-01 14:00:00-04', 'Main',   'readers_advisory', 'in_person', 15, 'senior', 'fiction',         false, NULL,
 5,  'Regular patron looking for large print mysteries. Set up a hold list for the new Craig Johnson and C.J. Box titles in large print.');

-- ============================================================================
-- REFERENCE STATISTICS (12) -- Monthly stats, May 2025 through April 2026
-- ============================================================================

INSERT INTO reference_statistics (id, period_start, period_end, period_type, branch_location, total_questions, questions_by_type, questions_by_method, questions_by_patron_type, questions_by_subject, avg_duration_minutes, total_referrals, generated_at, generated_by_id, notes) VALUES
(1,  '2025-05-01', '2025-05-31', 'monthly', 'Main', 87,
 '{"research": 42, "directional": 18, "readers_advisory": 15, "technology": 12}',
 '{"in_person": 62, "phone": 15, "email": 10}',
 '{"adult": 55, "teen": 12, "child": 10, "senior": 10}',
 '{"general": 15, "genealogy": 10, "homework": 8, "fiction": 12, "technology": 10, "local_history": 5, "business": 4, "legal": 3, "government": 5, "other": 15}',
 18.50, 8, '2025-06-02 09:00:00-04', 5, 'Summer reading prep drove a spike in readers advisory questions.'),
(2,  '2025-06-01', '2025-06-30', 'monthly', 'Main', 112,
 '{"research": 48, "directional": 25, "readers_advisory": 22, "technology": 17}',
 '{"in_person": 85, "phone": 18, "email": 9}',
 '{"adult": 50, "teen": 20, "child": 28, "senior": 14}',
 '{"general": 20, "genealogy": 8, "homework": 15, "fiction": 22, "technology": 12, "local_history": 6, "business": 3, "legal": 2, "government": 4, "other": 20}',
 16.25, 10, '2025-07-01 09:00:00-04', 5, 'Summer reading program in full swing. Lots of kids and teens at the desk.'),
(3,  '2025-07-01', '2025-07-31', 'monthly', 'Main', 125,
 '{"research": 52, "directional": 30, "readers_advisory": 25, "technology": 18}',
 '{"in_person": 95, "phone": 20, "email": 10}',
 '{"adult": 52, "teen": 22, "child": 35, "senior": 16}',
 '{"general": 25, "genealogy": 9, "homework": 18, "fiction": 25, "technology": 14, "local_history": 7, "business": 3, "legal": 2, "government": 5, "other": 17}',
 15.75, 12, '2025-08-01 09:00:00-04', 6, 'Busiest month of the year. July 4th week was quieter but the rest was nonstop.'),
(4,  '2025-08-01', '2025-08-31', 'monthly', 'Main', 98,
 '{"research": 45, "directional": 22, "readers_advisory": 18, "technology": 13}',
 '{"in_person": 72, "phone": 16, "email": 10}',
 '{"adult": 52, "teen": 18, "child": 15, "senior": 13}',
 '{"general": 18, "genealogy": 10, "homework": 12, "fiction": 18, "technology": 10, "local_history": 6, "business": 5, "legal": 3, "government": 4, "other": 12}',
 17.00, 9, '2025-09-02 09:00:00-04', 6, 'Back-to-school rush at the end of the month. Homework help picks up.'),
(5,  '2025-09-01', '2025-09-30', 'monthly', 'Main', 92,
 '{"research": 44, "directional": 20, "readers_advisory": 16, "technology": 12}',
 '{"in_person": 68, "phone": 14, "email": 10}',
 '{"adult": 55, "teen": 15, "child": 10, "senior": 12}',
 '{"general": 16, "genealogy": 12, "homework": 10, "fiction": 16, "technology": 8, "local_history": 8, "business": 4, "legal": 3, "government": 5, "other": 10}',
 19.00, 7, '2025-10-01 09:00:00-04', 5, 'Genealogy questions up -- fall is always big for family history research.'),
(6,  '2025-10-01', '2025-10-31', 'monthly', 'Main', 85,
 '{"research": 40, "directional": 18, "readers_advisory": 15, "technology": 12}',
 '{"in_person": 60, "phone": 15, "email": 10}',
 '{"adult": 50, "teen": 14, "child": 10, "senior": 11}',
 '{"general": 15, "genealogy": 11, "homework": 9, "fiction": 15, "technology": 10, "local_history": 5, "business": 4, "legal": 2, "government": 4, "other": 10}',
 18.25, 6, '2025-11-03 09:00:00-05', 5, 'Steady month. Nothing unusual.'),
(7,  '2025-11-01', '2025-11-30', 'monthly', 'Main', 72,
 '{"research": 32, "directional": 16, "readers_advisory": 14, "technology": 10}',
 '{"in_person": 50, "phone": 12, "email": 10}',
 '{"adult": 42, "teen": 10, "child": 8, "senior": 12}',
 '{"general": 12, "genealogy": 8, "homework": 7, "fiction": 14, "technology": 8, "local_history": 4, "business": 3, "legal": 2, "government": 6, "other": 8}',
 19.50, 5, '2025-12-01 09:00:00-05', 6, 'Quieter due to Thanksgiving week. Government questions up -- benefits renewal season.'),
(8,  '2025-12-01', '2025-12-31', 'monthly', 'Main', 65,
 '{"research": 28, "directional": 14, "readers_advisory": 13, "technology": 10}',
 '{"in_person": 45, "phone": 12, "email": 8}',
 '{"adult": 38, "teen": 8, "child": 7, "senior": 12}',
 '{"general": 12, "genealogy": 6, "homework": 5, "fiction": 13, "technology": 8, "local_history": 3, "business": 2, "legal": 2, "government": 6, "other": 8}',
 20.00, 4, '2026-01-02 09:00:00-05', 6, 'Holiday slowdown. Gift book recommendations kept readers advisory busy.'),
(9,  '2026-01-01', '2026-01-31', 'monthly', 'Main', 78,
 '{"research": 38, "directional": 16, "readers_advisory": 14, "technology": 10}',
 '{"in_person": 55, "phone": 13, "email": 10}',
 '{"adult": 48, "teen": 10, "child": 8, "senior": 12}',
 '{"general": 14, "genealogy": 10, "homework": 8, "fiction": 14, "technology": 8, "local_history": 5, "business": 4, "legal": 3, "government": 4, "other": 8}',
 18.75, 6, '2026-02-02 09:00:00-05', 5, 'Tax season starting. Lots of questions about where to find forms and free filing options.'),
(10, '2026-02-01', '2026-02-28', 'monthly', 'Main', 82,
 '{"research": 40, "directional": 17, "readers_advisory": 14, "technology": 11}',
 '{"in_person": 58, "phone": 14, "email": 10}',
 '{"adult": 50, "teen": 12, "child": 8, "senior": 12}',
 '{"general": 15, "genealogy": 10, "homework": 9, "fiction": 14, "technology": 10, "local_history": 5, "business": 4, "legal": 3, "government": 4, "other": 8}',
 18.50, 7, '2026-03-02 09:00:00-05', 5, 'Black History Month displays drove some good conversations and research questions.'),
(11, '2026-03-01', '2026-03-31', 'monthly', 'Main', 90,
 '{"research": 44, "directional": 18, "readers_advisory": 16, "technology": 12}',
 '{"in_person": 65, "phone": 15, "email": 10}',
 '{"adult": 52, "teen": 14, "child": 10, "senior": 14}',
 '{"general": 16, "genealogy": 12, "homework": 10, "fiction": 16, "technology": 10, "local_history": 6, "business": 4, "legal": 2, "government": 5, "other": 9}',
 18.00, 8, '2026-04-01 09:00:00-04', 6, 'Spring break bump. Genealogy always picks up when the weather warms and people start digging in attics.'),
(12, '2026-04-01', '2026-04-25', 'monthly', 'Main', 68,
 '{"research": 34, "directional": 14, "readers_advisory": 12, "technology": 8}',
 '{"in_person": 50, "phone": 10, "email": 8}',
 '{"adult": 42, "teen": 10, "child": 8, "senior": 8}',
 '{"general": 12, "genealogy": 8, "homework": 8, "fiction": 12, "technology": 6, "local_history": 5, "business": 3, "legal": 2, "government": 4, "other": 8}',
 17.50, 5, '2026-04-25 09:00:00-04', 5, 'Month in progress. Earth Day displays generating interest. Summer reading planning underway.');

-- ============================================================================
-- COMMUNITY ARCHIVE SUBMISSIONS (6)
-- ============================================================================

INSERT INTO community_archive_submissions (id, user_id, submitter_name, submitter_email, submitter_phone, submitter_relationship, material_type, title, description, date_or_period, location, people_involved, historical_significance, is_public, access_level, restriction_notes, submitter_owns_material, has_permission, permission_details, creative_commons_license, file_url, file_type, file_size, status, review_notes, reviewed_by, reviewed_at) VALUES
(1, 16, 'Margaret Hoffman', 'mhoffman@example.com', '740-555-0112', 'family_descendant',
 'photograph', 'Main Street Looking North, circa 1935',
 'Black and white photograph showing Main Street with the old Schitt Creek Hotel, Rexall Drug Store, and the original Carnegie library building. Two Model A Fords are parked in front of the hotel. A hand-painted sign for the Schitt Creek Creamery is visible on the right.',
 '1935-1938', 'Main Street, Schitt Creek, OH',
 'Unknown photographer. Building identifications confirmed by Dorothy Baker.',
 'Shows the original Carnegie library building before the 1962 expansion. The Rexall and Creamery are both gone now. One of the few photos showing all three buildings together.',
 true, 'public', NULL,
 true, true, 'Submitter inherited photo from grandmother Edith Hoffman.',
 'CC BY-NC 4.0', NULL, 'image/jpeg', 4200000,
 'approved', 'Excellent condition. Cross-referenced with 1936 city directory. Buildings confirmed.', 5, '2026-01-15 10:00:00-05'),

(2, 19, 'James Kowalski', 'jkowalski@example.com', '740-555-0119', 'community_member',
 'oral_history', 'Oral History: Working at the Schitt Creek Glass Factory, 1968-1985',
 'Audio recording (47 minutes) of Earl Puckett describing his years at the Schitt Creek Glass Factory. Covers daily work life, the 1972 strike, the factory closing, and what happened to the workers afterward. Recorded at the library on a Saturday afternoon.',
 '1968-1985', 'Schitt Creek Glass Factory, Industrial Road',
 'Earl Puckett (narrator), James Kowalski (interviewer)',
 'The glass factory was the largest employer in Schitt Creek for decades. This is one of only three oral histories we have from former workers.',
 true, 'public', NULL,
 false, true, 'Earl Puckett signed a release form. Copy on file.',
 'CC BY-NC-ND 4.0', NULL, 'audio/mp3', 68000000,
 'approved', 'Transcription completed by volunteer. Audio quality is good. Important addition to the industrial history collection.', 6, '2026-02-10 14:00:00-05'),

(3, 25, 'Helen Okafor', 'hokafor@example.com', '740-555-0125', 'family_descendant',
 'document', 'Schitt Creek Consolidated School Yearbook, 1951',
 'Complete yearbook for Schitt Creek Consolidated School, 1951. Includes class photos, sports teams, faculty, and senior superlatives. Cover is worn but all pages are intact.',
 '1951', 'Schitt Creek Consolidated School',
 'All students and faculty of the 1951 graduating class',
 'Pre-consolidation with the county school district. We have a gap in our yearbook collection from 1948 to 1955, so this fills an important hole.',
 true, 'public', NULL,
 true, true, 'Submitter''s mother was in the class of 1952.',
 'CC BY-NC 4.0', NULL, 'application/pdf', 125000000,
 'approved', 'Scanned at 300 DPI. Added to the yearbook finding aid. Cross-referenced three names with our genealogy database.', 5, '2026-02-28 11:00:00-05'),

(4, NULL, 'Pastor David Chen', 'pastorchen@schittcreekumc.org', '740-555-0199', 'organization_representative',
 'document', 'Schitt Creek United Methodist Church Records, 1890-1920',
 'Baptism, marriage, and burial records from Schitt Creek UMC covering 1890 to 1920. Original leather-bound ledger with handwritten entries. Some water damage to pages 45-52 but text is still legible.',
 '1890-1920', 'Schitt Creek United Methodist Church',
 'Various pastors and congregation members',
 'Oldest continuous church records in the county. Essential for genealogy research in the pre-vital-records era.',
 true, 'public', NULL,
 false, true, 'Church board voted unanimously to donate. Letter from board chair on file.',
 'CC BY-NC-ND 4.0', NULL, 'application/pdf', 89000000,
 'approved', 'Handled with archival gloves. Scanned on flatbed at 600 DPI. Originals returned to church with preservation recommendations.', 6, '2026-03-05 10:00:00-05'),

(5, 30, 'Patricia Weber', 'pweber@example.com', '740-555-0130', 'community_member',
 'photograph', 'Schitt Creek Bicentennial Parade, July 4, 1976',
 'Collection of 24 color photographs from the 1976 Bicentennial parade down Main Street. Includes the high school marching band, volunteer fire department, 4-H floats, and the mayor riding in a convertible. Some fading but faces are identifiable.',
 '1976-07-04', 'Main Street, Schitt Creek, OH',
 'Numerous community members. Some identified on backs of photos.',
 'Only known color photographs of the Bicentennial celebration. The Schitt Creek Gazette coverage from that week is missing from our microfilm.',
 true, 'public', NULL,
 true, true, 'Submitter took the photographs herself.',
 'CC BY 4.0', NULL, 'image/jpeg', 52000000,
 'pending', NULL, NULL, NULL),

(6, 40, 'Robert Schneider', 'rschneider@example.com', '740-555-0140', 'family_descendant',
 'ephemera', 'Schitt Creek Creamery Advertising Materials, 1940s',
 'Assorted advertising materials from the Schitt Creek Creamery including a menu from their lunch counter, two newspaper ad clippings, a delivery route map, and a promotional calendar from 1947 with a hand-tinted photo of the building.',
 '1940-1949', 'Schitt Creek Creamery, Main Street',
 'Schneider family (former owners)',
 'The Creamery was a Main Street institution from 1912 to 1968. These are the only known surviving advertising materials.',
 true, 'public', NULL,
 true, true, 'Family-owned materials. Robert''s grandfather was the last owner.',
 'CC BY-NC 4.0', NULL, 'image/jpeg', 18000000,
 'under_review', 'Materials received 2026-04-10. Awaiting digitization.', 5, NULL);

-- ============================================================================
-- ESL CLASSES (3) -- must come before conversation_circles (FK dependency)
-- ============================================================================

INSERT INTO esl_classes (id, title, description, level, status, instructor_name, instructor_email, instructor_phone, location, virtual_link, start_date, end_date, start_time, end_time, day_of_week, max_capacity, current_enrollment, tuition_cost, tuition_notes, prerequisites, skills_covered, certifications_offered, registration_deadline, contact_email, contact_phone, is_virtual, is_in_person, custom_metadata) VALUES
(1, 'English for Beginners',
 'Foundational English class for new speakers. Covers basic greetings, numbers, common vocabulary, and simple sentence structures. Taught at a comfortable pace with lots of practice time. Bilingual support available in Spanish and Somali.',
 'beginner', 'active',
 'Maria Santos', 'msantos@example.com', '740-555-0201',
 'Community Room A', NULL,
 '2026-01-13', '2026-05-29',
 '10:00 AM', '11:30 AM',
 ARRAY['Monday', 'Wednesday']::varchar[],
 12, 8, 0.00,
 'Free. Funded by Ohio Literacy Network grant.',
 NULL,
 ARRAY['basic_conversation', 'numbers', 'greetings', 'daily_vocabulary']::varchar[],
 NULL,
 '2026-01-10',
 'reference@schittcreeklibrary.org', '740-555-0100',
 false, true, NULL),

(2, 'Intermediate English Conversation',
 'For learners who can handle basic conversation and want to improve fluency, reading comprehension, and writing skills. Focuses on practical situations like doctor visits, school meetings, and workplace communication.',
 'intermediate', 'active',
 'Maria Santos', 'msantos@example.com', '740-555-0201',
 'Community Room A', NULL,
 '2026-01-14', '2026-05-28',
 '10:00 AM', '11:30 AM',
 ARRAY['Tuesday', 'Thursday']::varchar[],
 10, 6, 0.00,
 'Free. Funded by Ohio Literacy Network grant.',
 'Basic English conversation ability or completion of English for Beginners.',
 ARRAY['reading_comprehension', 'writing', 'workplace_english', 'medical_vocabulary', 'school_communication']::varchar[],
 NULL,
 '2026-01-10',
 'reference@schittcreeklibrary.org', '740-555-0100',
 false, true, NULL),

(3, 'Citizenship English Preparation',
 'English language preparation specifically for the U.S. citizenship test. Covers civics vocabulary, reading and writing portions of the naturalization test, and interview practice. Class includes mock interviews.',
 'upper_intermediate', 'active',
 'Tom Nguyen', 'tnguyen@schittcreeklibrary.org', '740-555-0106',
 'Study Room 2', NULL,
 '2026-02-01', '2026-05-31',
 '2:00 PM', '3:30 PM',
 ARRAY['Saturday']::varchar[],
 8, 4, 0.00,
 'Free. Materials provided by USCIS.',
 'Intermediate English proficiency recommended.',
 ARRAY['civics_vocabulary', 'reading_test_prep', 'writing_test_prep', 'interview_skills']::varchar[],
 ARRAY['citizenship_test_readiness']::varchar[],
 '2026-01-25',
 'reference@schittcreeklibrary.org', '740-555-0106',
 false, true, NULL);

-- ============================================================================
-- CONVERSATION CIRCLES (3)
-- ============================================================================

INSERT INTO conversation_circles (id, title, description, circle_type, facilitator_name, facilitator_email, facilitator_phone, location, virtual_link, schedule_description, start_date, end_date, start_time, end_time, day_of_week, max_capacity, languages_discussed, target_age_group, is_free, is_active, esl_class_id, custom_metadata) VALUES
(1, 'English Practice Circle',
 'Relaxed weekly conversation group for English language learners at any level. No textbooks, no tests -- just friendly conversation practice. Native English-speaking volunteers join to keep things flowing. Coffee and tea provided.',
 'language_practice',
 'Janet Ruiz', 'jruiz@schittcreeklibrary.org', '740-555-0105',
 'Community Room B', NULL,
 'Every Friday, 10:00 AM - 11:30 AM',
 '2025-09-05', NULL,
 '10:00 AM', '11:30 AM',
 ARRAY['Friday']::varchar[],
 15,
 ARRAY['English', 'Spanish', 'Somali', 'Chinese']::varchar[],
 'adults', true, true, 1, NULL),

(2, 'Book Talk Tuesday',
 'Informal book discussion circle. No assigned reading -- just bring whatever you are reading and tell us about it. All genres welcome. A good way to discover your next favorite book without the commitment of a traditional book club.',
 'social_integration',
 'Tom Nguyen', 'tnguyen@schittcreeklibrary.org', '740-555-0106',
 'Reading Alcove', NULL,
 'First and third Tuesday, 6:30 PM - 7:30 PM',
 '2025-10-07', NULL,
 '6:30 PM', '7:30 PM',
 ARRAY['Tuesday']::varchar[],
 12,
 ARRAY['English']::varchar[],
 'adults', true, true, NULL, NULL),

(3, 'Current Events Discussion',
 'Weekly discussion of local and national news. We provide newspapers and a few discussion prompts. All viewpoints welcome as long as they are expressed respectfully. Ground rules posted and enforced.',
 'social_integration',
 'Janet Ruiz', 'jruiz@schittcreeklibrary.org', '740-555-0105',
 'Community Room A', NULL,
 'Every Wednesday, 1:00 PM - 2:00 PM',
 '2025-11-05', NULL,
 '1:00 PM', '2:00 PM',
 ARRAY['Wednesday']::varchar[],
 20,
 ARRAY['English']::varchar[],
 'adults', true, true, NULL, NULL);

-- ============================================================================
-- CONVERSATION CIRCLE SESSIONS (6)
-- ============================================================================

INSERT INTO conversation_circle_sessions (id, circle_id, session_date, session_time, topic, attendance_count, notes, was_held) VALUES
(1, 1, '2026-04-04', '10:00 AM', 'Talking about food and recipes',
 9, 'Great session. Two new Somali-speaking participants. Volunteer Maria brought a recipe card activity that worked really well.', true),
(2, 1, '2026-04-11', '10:00 AM', 'Navigating the grocery store',
 7, 'Practiced reading labels, asking for help, and using coupons. Brought real grocery circulars.', true),
(3, 1, '2026-04-18', '10:00 AM', 'Describing your neighborhood',
 10, 'Biggest group yet. Participants drew maps of their neighborhoods and described them to partners.', true),
(4, 2, '2026-04-01', '6:30 PM', 'Open sharing -- bring your current read',
 8, 'Lively group. One patron recommended Demon Copperhead so convincingly three others put it on hold that night.', true),
(5, 2, '2026-04-15', '6:30 PM', 'Poetry month special -- favorite poems',
 6, 'Quieter group but very engaged. Tom read a Langston Hughes poem. One patron brought a Vietnamese poem and read it in both languages.', true),
(6, 3, '2026-04-23', '1:00 PM', 'Local levy and school board elections',
 14, 'Good turnout before the May election. Kept it factual. Distributed voter guides from the League of Women Voters.', true);

-- ============================================================================
-- CONVERSATION CIRCLE PARTICIPANTS (15)
-- ============================================================================

INSERT INTO conversation_circle_participants (id, circle_id, patron_id, name, email, phone, join_date, status, attendance_count) VALUES
-- English Practice Circle (circle 1) -- 7 participants
(1,  1, 45,  'Fatima Hassan',     'fhassan@example.com',    '740-555-0145', '2025-09-05', 'active', 28),
(2,  1, 60,  'Rosa Gutierrez',    'rgutierrez@example.com', '740-555-0160', '2025-09-12', 'active', 25),
(3,  1, 75,  'Linh Tran',         'ltran@example.com',      '740-555-0175', '2025-10-03', 'active', 20),
(4,  1, 90,  'Amina Abdi',        'aabdi@example.com',      '740-555-0190', '2025-11-07', 'active', 15),
(5,  1, 110, 'Wei Chen',          'wchen@example.com',      '740-555-0210', '2026-01-09', 'active', 12),
(6,  1, 130, 'Guadalupe Morales', 'gmorales@example.com',   '740-555-0230', '2026-02-14', 'active', 8),
(7,  1, 150, 'Sahra Mohamed',     'smohamed@example.com',   '740-555-0250', '2026-03-21', 'active', 4),

-- Book Talk Tuesday (circle 2) -- 5 participants
(8,  2, 16,  'Margaret Hoffman',  'mhoffman@example.com',   '740-555-0112', '2025-10-07', 'active', 12),
(9,  2, 20,  'Dorothy Baker',     'dbaker@example.com',     '740-555-0120', '2025-10-07', 'active', 11),
(10, 2, 35,  'Linda Martinez',    'lmartinez@example.com',  '740-555-0135', '2025-10-21', 'active', 9),
(11, 2, 55,  'Charles Reed',      'creed@example.com',      '740-555-0155', '2025-11-04', 'active', 8),
(12, 2, 80,  'Karen Washington',  'kwashington@example.com','740-555-0180', '2026-01-07', 'active', 6),

-- Current Events Discussion (circle 3) -- 3 participants
(13, 3, 17,  'Robert Schneider',  'rschneider@example.com', '740-555-0117', '2025-11-05', 'active', 20),
(14, 3, 22,  'William Foster',    'wfoster@example.com',    '740-555-0122', '2025-11-05', 'active', 18),
(15, 3, 40,  'Susan Abadi',       'sabadi@example.com',     '740-555-0140', '2025-12-03', 'active', 14);

-- ============================================================================
-- ESL ENROLLMENTS (8)
-- ============================================================================

INSERT INTO esl_enrollments (id, esl_class_id, patron_id, enrollment_date, completion_date, status, attendance_count, certificate_earned, assessment_score, notes) VALUES
(1, 1, 45,  '2026-01-10', NULL, 'active',    22, false, NULL, 'Consistent attendance. Making excellent progress with basic vocabulary.'),
(2, 1, 60,  '2026-01-10', NULL, 'active',    20, false, NULL, 'Very motivated. Stays after class to practice with volunteers.'),
(3, 1, 130, '2026-02-14', NULL, 'active',    14, false, NULL, 'Started mid-semester. Catching up quickly.'),
(4, 1, 150, '2026-03-20', NULL, 'active',     8, false, NULL, 'Newest student. Quiet but engaged. Somali-speaking -- pairs well with Fatima for support.'),
(5, 2, 75,  '2026-01-10', NULL, 'active',    24, false, NULL, 'Ready to move to upper intermediate by fall. Strong reading skills.'),
(6, 2, 90,  '2026-01-10', NULL, 'active',    18, false, NULL, 'Good conversational skills. Working on writing.'),
(7, 2, 110, '2026-01-10', NULL, 'active',    22, false, NULL, 'Engineering background in China. English vocabulary is growing fast.'),
(8, 3, 75,  '2026-02-01', NULL, 'active',    10, false, NULL, 'Preparing for citizenship test in summer 2026. Very dedicated.');

-- ============================================================================
-- CULTURAL PROGRAMS (4)
-- ============================================================================

INSERT INTO cultural_programs (id, title, description, program_type, culture_featured, organizer_name, organizer_email, organizer_phone, event_date, event_time, location, virtual_link, is_virtual, is_in_person, expected_attendance, actual_attendance, budget, partners_involved, languages_featured, accessibility_notes, is_family_friendly, cost_notes, registration_required, registration_url, status, contact_email, contact_phone, custom_metadata) VALUES
(1, 'Heritage Month Celebration: Stories from Our Community',
 'An evening of storytelling featuring community members sharing their family heritage stories. Light refreshments reflecting different cultural traditions served. Co-sponsored by the Schitt Creek Multicultural Association.',
 'celebration', 'Multicultural',
 'Janet Ruiz', 'jruiz@schittcreeklibrary.org', '740-555-0105',
 '2026-02-22', '6:00 PM',
 'Community Room A', NULL, false, true,
 40, 35, 250.00,
 ARRAY['Schitt Creek Multicultural Association', 'Schitt Creek United Methodist Church']::varchar[],
 ARRAY['English', 'Spanish', 'Somali']::varchar[],
 'Wheelchair accessible. ASL interpreter available on request with 2 weeks notice.',
 true, 'Free. Refreshments provided.',
 false, NULL,
 'completed',
 'reference@schittcreeklibrary.org', '740-555-0100', NULL),

(2, 'International Potluck and Recipe Exchange',
 'Bring a dish from your culture and the recipe to share. The library will compile a community cookbook from all submitted recipes. A great way to meet your neighbors and try food from around the world.',
 'social_gathering', 'Multicultural',
 'Tom Nguyen', 'tnguyen@schittcreeklibrary.org', '740-555-0106',
 '2026-03-15', '12:00 PM',
 'Community Room A', NULL, false, true,
 50, 42, 100.00,
 ARRAY['Schitt Creek Multicultural Association']::varchar[],
 ARRAY['English']::varchar[],
 'Wheelchair accessible. Allergen labels required on all dishes.',
 true, 'Free. Bring a dish to share.',
 true, NULL,
 'completed',
 'reference@schittcreeklibrary.org', '740-555-0100', NULL),

(3, 'Language Exchange Night',
 'Informal language exchange pairing native speakers of different languages for conversation practice. Structured activities for the first 30 minutes, then open conversation. All languages and levels welcome.',
 'workshop', 'Multicultural',
 'Janet Ruiz', 'jruiz@schittcreeklibrary.org', '740-555-0105',
 '2026-05-10', '6:00 PM',
 'Community Room B', NULL, false, true,
 25, NULL, 50.00,
 NULL,
 ARRAY['English', 'Spanish', 'Somali', 'Chinese', 'Vietnamese']::varchar[],
 'Wheelchair accessible.',
 true, 'Free.',
 true, NULL,
 'planned',
 'reference@schittcreeklibrary.org', '740-555-0100', NULL),

(4, 'Cultural Film Series: Stories from Home',
 'Monthly film screenings featuring international films with English subtitles. Each screening followed by a brief discussion. April: "Capernaum" (Lebanon). May: "Minari" (Korean-American). June: "Roma" (Mexico).',
 'showcase', 'Multicultural',
 'Tom Nguyen', 'tnguyen@schittcreeklibrary.org', '740-555-0106',
 '2026-04-19', '2:00 PM',
 'Community Room A', NULL, false, true,
 30, 18, 75.00,
 NULL,
 ARRAY['English', 'Arabic', 'Korean', 'Spanish']::varchar[],
 'Wheelchair accessible. Subtitles on all films.',
 false, 'Free. Popcorn provided.',
 false, NULL,
 'active',
 'reference@schittcreeklibrary.org', '740-555-0100', NULL);

-- ============================================================================
-- CULTURAL PROGRAM REGISTRATIONS (10)
-- ============================================================================

INSERT INTO cultural_program_registrations (id, program_id, patron_id, name, email, phone, registration_date, party_size, dietary_restrictions, accessibility_needs, status, notes) VALUES
(1,  1, 45,  'Fatima Hassan',     'fhassan@example.com',    '740-555-0145', '2026-02-10', 2, 'Halal', NULL, 'attended', 'Brought daughter. Shared a story about her family in Somalia.'),
(2,  1, 60,  'Rosa Gutierrez',    'rgutierrez@example.com', '740-555-0160', '2026-02-12', 3, NULL,    NULL, 'attended', 'Brought husband and son. Made tamales for the refreshment table.'),
(3,  1, 16,  'Margaret Hoffman',  'mhoffman@example.com',   '740-555-0112', '2026-02-15', 1, NULL,    NULL, 'attended', NULL),
(4,  2, 45,  'Fatima Hassan',     'fhassan@example.com',    '740-555-0145', '2026-03-01', 2, 'Halal', NULL, 'attended', 'Brought sambusa. Recipe was a highlight of the cookbook.'),
(5,  2, 75,  'Linh Tran',         'ltran@example.com',      '740-555-0175', '2026-03-02', 1, NULL,    NULL, 'attended', 'Made pho. Six people asked for the recipe.'),
(6,  2, 110, 'Wei Chen',          'wchen@example.com',      '740-555-0210', '2026-03-05', 2, NULL,    NULL, 'attended', 'Brought mapo tofu and hand-pulled noodles.'),
(7,  2, 17,  'Robert Schneider',  'rschneider@example.com', '740-555-0117', '2026-03-08', 1, NULL,    NULL, 'attended', 'Brought his grandmother''s sauerkraut recipe. Said it was the best event the library has ever done.'),
(8,  3, 45,  'Fatima Hassan',     'fhassan@example.com',    '740-555-0145', '2026-04-20', 1, NULL,    NULL, 'registered', NULL),
(9,  3, 90,  'Amina Abdi',        'aabdi@example.com',      '740-555-0190', '2026-04-21', 1, NULL,    NULL, 'registered', NULL),
(10, 4, 80,  'Karen Washington',  'kwashington@example.com','740-555-0180', '2026-04-10', 2, NULL,    NULL, 'attended', 'Stayed for the discussion. Asked if we could do this monthly.');

-- ============================================================================
-- MULTILINGUAL RESOURCES (6)
-- ============================================================================

INSERT INTO multilingual_resources (id, title, description, language, resource_type, author_translator, publication_year, original_language, proficiency_level, subject_areas, isbn, url, format, availability, cultural_relevance, community_request, acquisition_date, is_active, custom_metadata) VALUES
(1, 'Bilingual Picture Book Collection (Spanish/English)',
 'Rotating collection of 30 bilingual picture books for children and families. Titles include "Alma and How She Got Her Name," "Islandborn," and "My Shoes and I." Shelved in the children''s area with a dedicated bilingual display.',
 'Spanish', 'book_collection', NULL, NULL, NULL,
 'beginner',
 ARRAY['children', 'bilingual_literacy', 'family']::varchar[],
 NULL, NULL, 'print', 'available',
 'Supports Spanish-speaking families and bilingual literacy development.',
 true, '2025-08-15', true, NULL),

(2, 'Somali Language Learning Kit',
 'Self-study kit with phrasebook, audio CD, and cultural guide. Designed for community volunteers, social workers, and neighbors who want to learn basic Somali greetings and phrases.',
 'Somali', 'learning_kit', 'Indiana University African Studies', 2019, 'Somali',
 'beginner',
 ARRAY['language_learning', 'community_building']::varchar[],
 NULL, NULL, 'mixed', 'available',
 'Created in response to requests from volunteers working with our Somali-speaking community members.',
 true, '2025-10-01', true, NULL),

(3, 'Chinese Newspaper and Magazine Collection',
 'Weekly delivery of World Journal (Chinese-language newspaper) and monthly subscription to Chinese Reader magazine. Available in the periodicals area.',
 'Chinese', 'periodical', NULL, NULL, 'Chinese',
 'advanced',
 ARRAY['news', 'current_events', 'culture']::varchar[],
 NULL, NULL, 'print', 'available',
 'Requested by Chinese-speaking patrons. Only Chinese-language periodicals available in the county.',
 true, '2025-09-01', true, NULL),

(4, 'Spanish-Language Health Information Pamphlets',
 'Collection of health education materials in Spanish from the Ohio Department of Health and local clinics. Topics include diabetes management, prenatal care, childhood vaccinations, and mental health resources. Updated quarterly.',
 'Spanish', 'pamphlet_collection', 'Ohio Department of Health', 2025, NULL,
 'intermediate',
 ARRAY['health', 'wellness', 'public_health']::varchar[],
 NULL, 'https://odh.ohio.gov/multilingual', 'print', 'available',
 'Essential health information for Spanish-speaking community members who may not access English-language materials.',
 true, '2025-07-01', true, NULL),

(5, 'Somali-English Dictionary and Phrasebook',
 'Comprehensive Somali-English dictionary with pronunciation guide. Includes a practical phrasebook section organized by topic: medical, legal, educational, and everyday situations.',
 'Somali', 'reference_book', 'Martin Orwin', 2020, NULL,
 'intermediate',
 ARRAY['language_learning', 'reference']::varchar[],
 '978-0-7818-0621-9', NULL, 'print', 'available',
 'Reference copy kept at the desk for staff use. Circulating copy also available.',
 false, '2025-10-15', true, NULL),

(6, 'Mango Languages Digital Access',
 'Library-funded subscription to Mango Languages, an online language learning platform. Covers 70+ languages including Spanish, Somali, Arabic, Chinese, and Vietnamese. Free with a library card.',
 'Multiple', 'digital_platform', NULL, NULL, NULL,
 'beginner',
 ARRAY['language_learning', 'self_study']::varchar[],
 NULL, 'https://connect.mangolanguages.com/schittcreek/start', 'digital', 'available',
 'Available 24/7. No waitlist. Particularly popular with ESL learners wanting additional practice outside of class.',
 false, '2025-06-01', true, NULL);

-- ============================================================================
-- CITIZENSHIP RESOURCES (4)
-- ============================================================================

INSERT INTO citizenship_resources (id, title, description, category, url, file_url, provider_name, languages_available, reading_level, is_free, phone_number, email, service_area, citizenship_type, availability_notes, tags, custom_metadata, is_active) VALUES
(1, 'USCIS Citizenship Test Study Materials',
 'Official study materials for the U.S. citizenship test including the 100 civics questions and answers, reading vocabulary list, and writing vocabulary list. Available in print at the reference desk and online. Flash card set available for checkout.',
 'citizenship',
 'https://www.uscis.gov/citizenship/find-study-materials-and-resources',
 NULL,
 'U.S. Citizenship and Immigration Services',
 ARRAY['English', 'Spanish', 'Chinese', 'Vietnamese', 'Arabic', 'Somali']::varchar[],
 'intermediate', true, NULL, NULL,
 'National',
 'naturalization',
 'Print copies at the reference desk. Flash cards check out for 2 weeks. Online materials available 24/7.',
 ARRAY['citizenship_test', 'civics', 'study_materials']::varchar[],
 NULL, true),

(2, 'English for Citizenship Practice Workbook',
 'Workbook series covering all sections of the citizenship English test. Includes practice reading passages, writing exercises, and mock interview questions. Three copies available for checkout plus one reference copy.',
 'citizenship',
 NULL, NULL,
 'New Readers Press',
 ARRAY['English']::varchar[],
 'intermediate', true, NULL, NULL,
 'Schitt Creek Public Library',
 'naturalization',
 'Three circulating copies, one reference copy. Can also be used during Saturday citizenship prep class.',
 ARRAY['english_practice', 'citizenship_test', 'workbook']::varchar[],
 NULL, true),

(3, 'Ohio Legal Aid Immigration Resources',
 'Free legal information and referral service for immigration questions in Ohio. Does not provide direct legal representation but can connect callers with pro bono immigration attorneys. Website has self-help guides in multiple languages.',
 'legal_rights',
 'https://www.ohiolegalaid.org/immigration',
 NULL,
 'Ohio Legal Aid',
 ARRAY['English', 'Spanish']::varchar[],
 'advanced', true,
 '866-529-6446', NULL,
 'Ohio',
 'family_immigration',
 'Phone line staffed Monday through Friday 9 AM to 5 PM. Website available 24/7. Referral only -- does not provide direct legal advice.',
 ARRAY['legal_aid', 'immigration', 'referral']::varchar[],
 NULL, true),

(4, 'Civics and Citizenship Toolkit for Libraries',
 'Curated collection of materials to support new Americans preparing for citizenship. Includes a study guide binder, audio CDs for listening practice, a pocket Constitution in English and Spanish, and a guide to local government in Schitt County.',
 'citizenship',
 NULL, NULL,
 'American Library Association / Local compilation',
 ARRAY['English', 'Spanish']::varchar[],
 'intermediate', true, NULL,
 'reference@schittcreeklibrary.org',
 'Schitt Creek Public Library',
 'naturalization',
 'Non-circulating kit kept at the reference desk. Individual components can be used in-library. The local government guide was compiled by library staff.',
 ARRAY['citizenship_prep', 'civics', 'toolkit', 'local_government']::varchar[],
 NULL, true);

COMMIT;
