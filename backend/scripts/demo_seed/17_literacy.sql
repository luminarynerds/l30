-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 17: Literacy tutoring program
-- literacy_tutors (5), literacy_learners (8), literacy_tutor_matches (5),
-- literacy_session_schedules (5), literacy_session_logs (18),
-- literacy_session_notes (18), literacy_assessments (7), literacy_goals (8),
-- literacy_milestones (5), literacy_resources (7), literacy_collections (2),
-- literacy_collection_items (5)

BEGIN;

-- Reset sequences
ALTER SEQUENCE literacy_tutors_id_seq RESTART WITH 1;
ALTER SEQUENCE literacy_learners_id_seq RESTART WITH 1;
ALTER SEQUENCE literacy_tutor_matches_id_seq RESTART WITH 1;
ALTER SEQUENCE literacy_session_schedules_id_seq RESTART WITH 1;
ALTER SEQUENCE literacy_session_logs_id_seq RESTART WITH 1;
ALTER SEQUENCE literacy_session_notes_id_seq RESTART WITH 1;
ALTER SEQUENCE literacy_assessments_id_seq RESTART WITH 1;
ALTER SEQUENCE literacy_goals_id_seq RESTART WITH 1;
ALTER SEQUENCE literacy_milestones_id_seq RESTART WITH 1;
ALTER SEQUENCE literacy_resources_id_seq RESTART WITH 1;
ALTER SEQUENCE literacy_collections_id_seq RESTART WITH 1;
ALTER SEQUENCE literacy_collection_items_id_seq RESTART WITH 1;

-- Clean existing data (order respects FK constraints)
DELETE FROM literacy_collection_items;
DELETE FROM literacy_collections;
DELETE FROM literacy_resource_recommendations;
DELETE FROM literacy_resources;
DELETE FROM literacy_milestones;
DELETE FROM literacy_celebrations;
DELETE FROM literacy_goals;
DELETE FROM literacy_session_notes;
DELETE FROM literacy_session_schedules;
DELETE FROM literacy_session_logs;
DELETE FROM literacy_tutor_matches;
DELETE FROM literacy_assessments;
DELETE FROM literacy_learners;
DELETE FROM literacy_tutor_qualifications;
DELETE FROM literacy_tutor_availability;
DELETE FROM literacy_tutor_training_records;
DELETE FROM literacy_tutors;

-- Create a literacy tutoring program (id 11) if not already present
INSERT INTO programs (id, title, description, program_type, audience, program_date, start_time, end_time, branch_id, location_name, is_virtual, registration_required, actual_attendance, status, facilitator_id, registered_count, attended_count, notes, created_at, updated_at)
VALUES (11, 'Adult Literacy Tutoring', 'One-on-one and small group literacy tutoring for adults. Covers ESL, GED prep, workplace literacy, and basic reading skills.', 'educational', 'Adults', '2026-01-06', '10:00', '20:00', 1, 'Study Room B', false, true, 0, 'active', 3, 0, 0, 'Ongoing program, sessions scheduled individually with tutor-learner pairs.', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;
SELECT setval('programs_id_seq', GREATEST((SELECT MAX(id) FROM programs), 11));

-- ============================================================
-- Literacy Tutors (5 volunteers from patron pool, IDs 30-40)
-- user_id 31=Sophia Miller, 33=Isabella Rodriguez, 35=Mia Hernandez,
-- 37=Charlotte Gonzalez, 39=Amelia Anderson
-- ============================================================

INSERT INTO literacy_tutors (id, user_id, status, is_active, primary_focus, languages_spoken, specializations, can_teach_ged, can_teach_esol, can_work_with_special_needs, years_experience, previous_teaching_experience, preferred_learner_level, learner_age_preference, primary_qualification, is_certified, preferred_location, can_teach_remote, can_teach_in_person, total_learners_taught, total_hours_taught, has_completed_mandatory_training, background_check_completed, background_check_date, confidentiality_agreement_signed, confidentiality_agreement_date, bio, notes, created_at, updated_at) VALUES
(1, 31, 'active', true, 'ESL/ESOL instruction', 'English, Spanish', 'ESL conversation, pronunciation, workplace English', false, true, false, 4, 'Taught ESL classes at Elmdale Community College for 2 years. Volunteer tutor at previous library.', 'beginner', 'adult', 'certified_tutor', true, 'Study Room B', true, true, 6, 180.00, true, true, '2025-09-15', true, '2025-09-15', 'Retired bilingual educator passionate about helping newcomers build English confidence.', NULL, NOW(), NOW()),
(2, 33, 'active', true, 'GED preparation', 'English', 'GED math, GED reading comprehension, test-taking strategies', true, false, false, 7, 'Former high school teacher. 5 years tutoring adults preparing for GED at county adult ed center.', 'intermediate', 'adult', 'certified_tutor', true, 'Study Room B', false, true, 12, 420.00, true, true, '2025-08-20', true, '2025-08-20', 'Retired teacher dedicated to helping adults achieve their GED and unlock new opportunities.', NULL, NOW(), NOW()),
(3, 35, 'active', true, 'Basic reading skills', 'English, Haitian Creole', 'Phonics, sight words, reading fluency, adult basic education', false, false, true, 3, 'Literacy AmeriCorps volunteer for 2 years. Trained in Wilson Reading System.', 'beginner', 'adult', 'trained_volunteer', true, 'Study Room B', true, true, 4, 96.00, true, true, '2025-10-01', true, '2025-10-01', 'Passionate about adult literacy. Believes everyone deserves the chance to read.', NULL, NOW(), NOW()),
(4, 37, 'active', true, 'Workplace literacy', 'English', 'Job application writing, resume building, workplace communication, digital literacy', false, false, false, 2, 'HR professional for 15 years. Volunteers to help job seekers build literacy skills for the workplace.', 'intermediate', 'adult', 'trained_volunteer', false, 'Study Room B', true, true, 3, 54.00, true, true, '2025-11-10', true, '2025-11-10', 'HR background. Helps learners build practical literacy skills for employment.', NULL, NOW(), NOW()),
(5, 39, 'active', true, 'ESL/ESOL instruction', 'English, Arabic', 'ESL beginner, conversational English, cultural orientation, family literacy', false, true, false, 1, 'New volunteer. Completed 40-hour tutor training. Background in social work.', 'beginner', 'adult', 'trained_volunteer', false, 'Study Room B', false, true, 1, 18.00, true, true, '2026-01-05', true, '2026-01-05', 'Social worker who wants to support refugee and immigrant families through literacy.', NULL, NOW(), NOW());

-- ============================================================
-- Literacy Learners (8 patrons, mix of ESL and adult basic ed)
-- user_id 42=Sebastian Moore, 44=Mateo Martin, 46=Henry Perez,
-- 48=Alexander White, 50=Daniel Sanchez, 52=Michael Ramirez,
-- 54=Benjamin Robinson, 56=William Young
-- ============================================================

INSERT INTO literacy_learners (id, user_id, program_id, enrollment_date, status, native_language, languages_spoken, education_background, employment_status, barriers_to_literacy, accessibility_needs, transportation_needs, childcare_needed, current_level, total_hours_attended, total_sessions_completed, current_reading_level_wpm, primary_goal_type, referred_from, notes, created_at, updated_at) VALUES
(1, 42, 11, '2025-10-15 10:00:00-04', 'active', 'Spanish', 'Spanish, basic English', 'Completed 6th grade in Mexico', 'employed', 'Limited English proficiency, works long hours', NULL, true, false, 'beginner', 36.00, 12, 45, 'esl', 'ESL Conversation Circle program', 'Very motivated. Wants to help kids with homework in English.', NOW(), NOW()),
(2, 44, 11, '2025-11-01 10:00:00-04', 'active', 'English', 'English', 'Dropped out 10th grade', 'unemployed', 'Learning disability (dyslexia), low confidence', 'Prefers large print materials', false, false, 'intermediate', 28.00, 14, 85, 'ged', 'Schitt Creek Job Center', 'Working toward GED. Strong math skills, reading comprehension needs work.', NOW(), NOW()),
(3, 46, 11, '2025-11-15 10:00:00-04', 'active', 'Haitian Creole', 'Haitian Creole, French, basic English', 'Completed high school in Haiti', 'employed', 'New to country, limited English, works evenings', NULL, true, true, 'beginner', 24.00, 8, 30, 'esl', 'Community referral', 'Educated in Haiti, literate in Creole and French. Needs English literacy for nursing credential transfer.', NOW(), NOW()),
(4, 48, 11, '2025-12-01 10:00:00-04', 'active', 'English', 'English', 'Completed 8th grade', 'employed', 'Low reading level, embarrassment about skill level', NULL, false, false, 'beginner', 18.00, 9, 60, 'workplace', 'Self-referred', 'Works at hardware store. Wants to read safety manuals and product labels more confidently.', NOW(), NOW()),
(5, 50, 11, '2026-01-10 10:00:00-04', 'active', 'Arabic', 'Arabic, basic English', 'University degree in Syria', 'unemployed', 'Refugee resettlement, limited English, unfamiliar with Latin alphabet', NULL, true, true, 'beginner', 14.00, 7, 20, 'esl', 'Refugee Resettlement Agency', 'Highly educated in Arabic. Learning English alphabet and basic reading. Very determined.', NOW(), NOW()),
(6, 52, 11, '2026-01-15 10:00:00-04', 'active', 'English', 'English', 'Completed 11th grade', 'employed', 'Needs math and reading review for GED', NULL, false, false, 'intermediate', 12.00, 6, 110, 'ged', 'Adult Ed referral', 'Close to GED-ready. Needs focused prep on reading comprehension and essay writing.', NOW(), NOW()),
(7, 54, 11, '2026-02-01 10:00:00-04', 'active', 'Spanish', 'Spanish, conversational English', 'Completed 9th grade in Guatemala', 'employed', 'Works two jobs, limited free time', NULL, false, true, 'intermediate', 8.00, 4, 70, 'workplace', 'Employer referral', 'Restaurant worker. Wants to read menus, schedules, and workplace policies in English.', NOW(), NOW()),
(8, 56, 11, '2026-02-15 10:00:00-04', 'active', 'English', 'English', 'Completed 6th grade', 'unemployed', 'Incarceration gap in education, low confidence', NULL, false, false, 'beginner', 6.00, 3, 40, 'workplace', 'Reentry program', 'Recently released. Wants to build reading skills for job applications and daily life.', NOW(), NOW());

-- ============================================================
-- Tutor-Learner Matches (5 active pairings)
-- ============================================================

INSERT INTO literacy_tutor_matches (id, learner_id, tutor_id, match_date, status, reason, compatibility_score, start_date, sessions_completed, total_hours, match_notes, created_at, updated_at) VALUES
(1, 1, 1, '2025-10-15 10:00:00-04', 'active', 'language_match', 0.95, '2025-10-22', 12, 36.00, 'Sophia speaks Spanish -- excellent match for Sebastian. Focus on ESL conversation and reading.', NOW(), NOW()),
(2, 2, 2, '2025-11-01 10:00:00-04', 'active', 'skill_match', 0.90, '2025-11-08', 14, 28.00, 'Isabella has GED teaching experience. Good fit for Mateo GED reading prep.', NOW(), NOW()),
(3, 3, 3, '2025-11-15 10:00:00-04', 'active', 'language_match', 0.85, '2025-11-22', 8, 24.00, 'Mia speaks Haitian Creole. Paired with Henry for beginning English literacy.', NOW(), NOW()),
(4, 4, 4, '2025-12-01 10:00:00-04', 'active', 'goal_match', 0.88, '2025-12-08', 9, 18.00, 'Charlotte has HR/workplace background. Great fit for Alexander workplace literacy goals.', NOW(), NOW()),
(5, 5, 5, '2026-01-10 10:00:00-04', 'active', 'language_match', 0.92, '2026-01-17', 7, 14.00, 'Amelia speaks Arabic. Ideal match for Daniel beginning ESL and alphabet work.', NOW(), NOW());

-- ============================================================
-- Session Schedules (weekly for each pairing, upcoming weeks)
-- ============================================================

INSERT INTO literacy_session_schedules (id, match_id, scheduled_date, start_time, duration_minutes, status, location, is_remote, learner_confirmed, tutor_confirmed, notes, created_at, updated_at) VALUES
(1, 1, '2026-04-29', '14:00', 60, 'scheduled', 'Study Room B', false, true, true, 'Continue workplace English vocabulary unit.', NOW(), NOW()),
(2, 2, '2026-04-30', '10:00', 90, 'scheduled', 'Study Room B', false, true, true, 'GED practice test -- reading section.', NOW(), NOW()),
(3, 3, '2026-04-29', '16:00', 60, 'scheduled', 'Study Room B', false, true, true, 'Medical vocabulary for nursing credential prep.', NOW(), NOW()),
(4, 4, '2026-05-01', '11:00', 60, 'scheduled', 'Study Room B', false, true, true, 'Resume writing workshop -- draft review.', NOW(), NOW()),
(5, 5, '2026-04-30', '14:00', 60, 'scheduled', 'Study Room B', false, true, true, 'Alphabet review and simple sentence reading.', NOW(), NOW());

-- ============================================================
-- Session Logs (18 past sessions)
-- ============================================================

INSERT INTO literacy_session_logs (id, match_id, learner_id, tutor_id, session_date, actual_start, actual_end, actual_duration_minutes, attendance_status, learner_present, tutor_present, learner_engagement, learner_focus, progress_observed, location, is_remote, created_at, updated_at) VALUES
-- Match 1: Sophia(t1) + Sebastian(l1) -- ESL, 5 sessions
(1,  1, 1, 1, '2026-03-05', '2026-03-05 14:00:00-04', '2026-03-05 15:00:00-04', 60, 'completed', true, true, 4, 4, 3, 'Study Room B', false, NOW(), NOW()),
(2,  1, 1, 1, '2026-03-12', '2026-03-12 14:00:00-04', '2026-03-12 15:05:00-04', 65, 'completed', true, true, 5, 4, 4, 'Study Room B', false, NOW(), NOW()),
(3,  1, 1, 1, '2026-03-19', '2026-03-19 14:00:00-04', '2026-03-19 14:55:00-04', 55, 'completed', true, true, 4, 3, 3, 'Study Room B', false, NOW(), NOW()),
(4,  1, 1, 1, '2026-03-26', '2026-03-26 14:00:00-04', '2026-03-26 15:00:00-04', 60, 'completed', true, true, 5, 5, 4, 'Study Room B', false, NOW(), NOW()),
(5,  1, 1, 1, '2026-04-02', '2026-04-02 14:00:00-04', '2026-04-02 15:00:00-04', 60, 'completed', true, true, 5, 4, 4, 'Study Room B', false, NOW(), NOW()),
-- Match 2: Isabella(t2) + Mateo(l2) -- GED, 4 sessions
(6,  2, 2, 2, '2026-03-06', '2026-03-06 10:00:00-04', '2026-03-06 11:30:00-04', 90, 'completed', true, true, 4, 4, 3, 'Study Room B', false, NOW(), NOW()),
(7,  2, 2, 2, '2026-03-13', '2026-03-13 10:00:00-04', '2026-03-13 11:25:00-04', 85, 'completed', true, true, 3, 3, 3, 'Study Room B', false, NOW(), NOW()),
(8,  2, 2, 2, '2026-03-20', '2026-03-20 10:00:00-04', '2026-03-20 11:30:00-04', 90, 'completed', true, true, 4, 4, 4, 'Study Room B', false, NOW(), NOW()),
(9,  2, 2, 2, '2026-04-03', '2026-04-03 10:00:00-04', '2026-04-03 11:30:00-04', 90, 'completed', true, true, 5, 4, 4, 'Study Room B', false, NOW(), NOW()),
-- Match 3: Mia(t3) + Henry(l3) -- ESL, 3 sessions
(10, 3, 3, 3, '2026-03-07', '2026-03-07 16:00:00-04', '2026-03-07 17:00:00-04', 60, 'completed', true, true, 3, 3, 3, 'Study Room B', false, NOW(), NOW()),
(11, 3, 3, 3, '2026-03-14', '2026-03-14 16:00:00-04', '2026-03-14 17:05:00-04', 65, 'completed', true, true, 4, 4, 3, 'Study Room B', false, NOW(), NOW()),
(12, 3, 3, 3, '2026-03-28', '2026-03-28 16:00:00-04', '2026-03-28 17:00:00-04', 60, 'completed', true, true, 4, 3, 4, 'Study Room B', false, NOW(), NOW()),
-- Match 4: Charlotte(t4) + Alexander(l4) -- workplace, 3 sessions
(13, 4, 4, 4, '2026-03-08', '2026-03-08 11:00:00-04', '2026-03-08 12:00:00-04', 60, 'completed', true, true, 4, 4, 3, 'Study Room B', false, NOW(), NOW()),
(14, 4, 4, 4, '2026-03-15', '2026-03-15 11:00:00-04', '2026-03-15 12:00:00-04', 60, 'completed', true, true, 5, 4, 4, 'Study Room B', false, NOW(), NOW()),
(15, 4, 4, 4, '2026-03-29', '2026-03-29 11:00:00-04', '2026-03-29 12:05:00-04', 65, 'completed', true, true, 4, 4, 4, 'Study Room B', false, NOW(), NOW()),
-- Match 5: Amelia(t5) + Daniel(l5) -- ESL beginner, 3 sessions
(16, 5, 5, 5, '2026-03-14', '2026-03-14 14:00:00-04', '2026-03-14 15:00:00-04', 60, 'completed', true, true, 3, 3, 2, 'Study Room B', false, NOW(), NOW()),
(17, 5, 5, 5, '2026-03-21', '2026-03-21 14:00:00-04', '2026-03-21 15:00:00-04', 60, 'completed', true, true, 4, 3, 3, 'Study Room B', false, NOW(), NOW()),
(18, 5, 5, 5, '2026-04-04', '2026-04-04 14:00:00-04', '2026-04-04 15:00:00-04', 60, 'completed', true, true, 4, 4, 3, 'Study Room B', false, NOW(), NOW());

-- ============================================================
-- Session Notes (one per session log)
-- ============================================================

INSERT INTO literacy_session_notes (id, session_id, topics_covered, activities_conducted, skills_practiced, progress_notes, homework_assigned, homework_from_previous, next_lesson_focus, learner_mood, learner_feedback, resources_used, tutor_notes, created_at, updated_at) VALUES
-- Match 1 sessions (Sebastian ESL)
(1,  1,  'Greetings and introductions', 'Role-play conversations, flashcard vocabulary', 'Speaking, listening, basic greetings', 'Good first session. Sebastian is comfortable speaking Spanish but hesitant in English.', 'Practice 10 greeting phrases with family', NULL, 'Asking and answering simple questions', 'nervous', NULL, 'ESL Beginner Workbook Ch. 1', 'Build confidence first. Sebastian is eager but self-conscious.', NOW(), NOW()),
(2,  2,  'Simple questions and answers', 'Question-answer drills, listening exercises', 'Question formation, listening comprehension', 'Much more relaxed today. Completed homework. Getting more comfortable.', 'Write 5 questions to ask at the grocery store', 'Completed -- practiced greetings with daughter', 'Shopping and money vocabulary', 'confident', 'Said he practiced with his daughter and it helped.', 'ESL Beginner Workbook Ch. 2', 'Great progress on confidence. Daughter is helping at home.', NOW(), NOW()),
(3,  3,  'Shopping vocabulary and money', 'Simulated store visit, price reading practice', 'Numbers, money, transactional English', 'Solid session. Counts money confidently. Struggles with larger numbers.', 'Visit store and practice reading prices aloud', 'Partially done -- wrote 3 of 5 questions', 'Workplace vocabulary', 'positive', NULL, 'ESL Beginner Workbook Ch. 3, play money set', 'Numbers above 100 need more work. Real-world practice is key.', NOW(), NOW()),
(4,  4,  'Workplace English basics', 'Workplace scenario dialogues, vocabulary matching', 'Workplace terms, polite requests, phone English', 'Best session yet. Sebastian initiated conversation in English unprompted.', 'Practice calling library to ask about hours (in English)', 'Completed -- went to Dollar General and read prices', 'Telling time and scheduling', 'enthusiastic', 'Said reading prices at the store felt great.', 'ESL Beginner Workbook Ch. 5, workplace flashcards', 'Real breakthrough today. Confidence is growing fast.', NOW(), NOW()),
(5,  5,  'Telling time and daily schedules', 'Clock reading, daily routine descriptions', 'Time expressions, daily routine vocabulary', 'Steady progress. Can tell time and describe his workday in simple English.', 'Write out daily schedule in English', 'Completed -- called library and asked about hours', 'Reading short paragraphs', 'confident', 'Proud of calling the library. Staff said he did great.', 'ESL Beginner Workbook Ch. 6', 'Ready to start simple paragraph reading next week.', NOW(), NOW()),
-- Match 2 sessions (Mateo GED)
(6,  6,  'GED reading: main idea identification', 'Read passages, identify main ideas, practice questions', 'Reading comprehension, main idea, supporting details', 'Mateo reads at about 8th grade level. Main idea identification is shaky.', 'Read 2 passages and highlight main ideas', NULL, 'Inference and context clues', 'anxious', NULL, 'GED Ready Reading Practice Book', 'Mateo gets anxious with timed work. Will build speed gradually.', NOW(), NOW()),
(7,  7,  'Inference and context clues', 'Context clue exercises, inference practice passages', 'Inference, vocabulary in context', 'Struggled with inference questions. Context clues improving.', 'Complete inference worksheet (10 questions)', 'Done -- highlighted main ideas correctly in both passages', 'Vocabulary building for GED', 'frustrated', 'Said inference feels like guessing.', 'GED Ready Reading Practice Book, inference worksheet', 'Need to teach inference as a concrete skill, not intuition. More scaffolding.', NOW(), NOW()),
(8,  8,  'Vocabulary building strategies', 'Root word analysis, prefix/suffix exercises, GED vocab list', 'Vocabulary, word analysis, dictionary skills', 'Good session. Mateo liked the root word approach -- said it made words less scary.', 'Learn 15 GED vocabulary words using root word method', 'Completed 8 of 10 inference questions correctly', 'Practice test: reading section', 'positive', 'Said root words make vocabulary feel logical.', 'GED Ready Reading Practice Book, root word chart', 'Inference scores improving. Vocabulary is the right bridge.', NOW(), NOW()),
(9,  9,  'GED practice test: reading section', 'Full-length practice reading test, timed', 'Test-taking, time management, reading comprehension', 'Scored 155 on practice test (passing is 145). Huge confidence boost.', 'Review missed questions and identify patterns', 'Learned 12 of 15 vocabulary words', 'Essay writing basics', 'excited', 'Could not believe he passed the practice test.', 'GED Ready Official Practice Test', 'Mateo is GED-ready for reading. Moving to essay prep.', NOW(), NOW()),
-- Match 3 sessions (Henry ESL)
(10, 10, 'English alphabet and letter sounds', 'Letter recognition cards, phonics introduction', 'Letter recognition, basic phonics', 'First session. Henry knows French alphabet -- some transfer. English vowel sounds are new.', 'Practice writing English alphabet, 5 times each letter', NULL, 'Vowel sounds and simple CVC words', 'nervous', NULL, 'Phonics for Adult Learners workbook', 'Henry is highly literate in Creole and French. English phonics is the gap.', NOW(), NOW()),
(11, 11, 'Short vowel sounds and CVC words', 'Vowel sound drills, CVC word building with letter tiles', 'Short vowels, CVC decoding, blending', 'Good progress on short vowels. Can blend CVC words slowly.', 'Read 10 CVC words aloud daily', 'Completed -- beautiful handwriting, all letters correct', 'Medical vocabulary introduction', 'focused', NULL, 'Phonics for Adult Learners workbook, letter tiles', 'Handwriting is excellent. French literacy transfers well. Focus on sounds.', NOW(), NOW()),
(12, 12, 'Medical vocabulary basics', 'Medical term flashcards, reading simple health forms', 'Medical terms, form reading, health vocabulary', 'Learned 20 medical terms. Can read intake form with support.', 'Study medical term flashcards (set of 30)', 'Can read 8 of 10 CVC words fluently', 'Nursing credential vocabulary', 'motivated', 'Said this is exactly what he needs for his career.', 'Medical English workbook, sample health forms', 'Henry is highly motivated by career connection. Use medical context for all reading.', NOW(), NOW()),
-- Match 4 sessions (Alexander workplace)
(13, 13, 'Workplace safety signs and labels', 'Photo matching, safety sign vocabulary, label reading', 'Sight words, safety vocabulary, label reading', 'Alexander recognized most safety signs. Label reading needs work.', 'Photograph 5 workplace signs and practice reading them', NULL, 'Reading product descriptions', 'engaged', NULL, 'Workplace Literacy workbook, safety sign photos', 'Alexander is practical -- wants immediately useful skills. Good approach.', NOW(), NOW()),
(14, 14, 'Product descriptions and instructions', 'Reading hardware product labels, following simple instructions', 'Reading comprehension, following directions, product vocabulary', 'Great session. Read a paint can label start to finish with minimal help.', 'Read instructions on 3 household products', 'Brought photos of 7 signs -- read all correctly', 'Job application forms', 'proud', 'Said coworkers noticed he was reading labels at work.', 'Workplace Literacy workbook, real product labels', 'Coworker feedback is great reinforcement. Real-world practice working.', NOW(), NOW()),
(15, 15, 'Job application vocabulary and forms', 'Fill out sample job applications, resume vocabulary', 'Form completion, personal information writing, job vocabulary', 'Completed a full sample application independently. Some spelling support needed.', 'Fill out 2 practice applications at home', 'Read instructions on shampoo, cereal box, and cold medicine', 'Resume building', 'determined', 'Wants to apply for warehouse lead position.', 'Job application samples, resume template', 'Alexander is ready for the resume unit. Warehouse lead position is real motivation.', NOW(), NOW()),
-- Match 5 sessions (Daniel ESL beginner)
(16, 16, 'Arabic to English alphabet mapping', 'Letter comparison charts, writing practice, name writing', 'Letter formation, name writing, alphabet recognition', 'First session. Daniel can write his name in English. Learned 8 letters.', 'Practice writing first 10 English letters', NULL, 'More alphabet and simple words', 'overwhelmed', NULL, 'Alphabet for Arabic Speakers workbook', 'Daniel is university-educated. Respect his intelligence -- the barrier is script, not cognition.', NOW(), NOW()),
(17, 17, 'English alphabet continued, simple words', 'Alphabet completion, 3-letter word reading, picture-word matching', 'Full alphabet, simple decoding, picture vocabulary', 'Knows full alphabet now. Can sound out simple 3-letter words.', 'Write alphabet from memory, read 10 picture-word cards', 'Wrote first 10 letters correctly from memory', 'Sight words for daily life', 'encouraged', 'Said his children are helping him practice.', 'Alphabet for Arabic Speakers workbook, picture cards', 'Family involvement is great. Children help with pronunciation at home.', NOW(), NOW()),
(18, 18, 'Sight words: home and community', 'Sight word flashcards, community sign reading, neighborhood walk photos', 'Sight words, environmental print, community vocabulary', 'Learned 15 sight words. Can read STOP, EXIT, OPEN, CLOSED, and common store names.', 'Find and read 10 signs in the neighborhood', 'Wrote full alphabet from memory -- excellent', 'Sight words: food and shopping', 'proud', 'Read a street sign for the first time. Very emotional moment.', 'Sight word cards, community photo set', 'Powerful session. Reading his first street sign was a milestone moment.', NOW(), NOW());

-- ============================================================
-- Assessments (7 -- intake and progress)
-- ============================================================

INSERT INTO literacy_assessments (id, learner_id, assessor_id, assessment_type, assessment_date, score, percentage, level, reading_speed_wpm, comprehension_percentage, assessment_tool_used, location, notes, level_progression, recommended_next_level, created_at, updated_at) VALUES
(1, 1, 3, 'intake',    '2025-10-15 10:00:00-04', 2.00, 25.00, 'beginner',      30, 40.00, 'BEST Literacy Assessment', 'Study Room B', 'Intake assessment. Basic English skills. Can speak simple phrases but limited reading.', NULL, 'beginner', NOW(), NOW()),
(2, 2, 3, 'intake',    '2025-11-01 10:00:00-04', 5.50, 55.00, 'intermediate',  75, 60.00, 'TABE Reading Assessment',  'Study Room B', 'Intake assessment. Reads at approximately 8th grade level. Dyslexia affects fluency.', NULL, 'intermediate', NOW(), NOW()),
(3, 3, 3, 'intake',    '2025-11-15 10:00:00-04', 1.50, 15.00, 'beginner',      15, 30.00, 'BEST Literacy Assessment', 'Study Room B', 'Intake assessment. Highly literate in Creole and French. English reading at pre-literate level.', NULL, 'beginner', NOW(), NOW()),
(4, 4, 3, 'intake',    '2025-12-01 10:00:00-04', 3.50, 40.00, 'beginner',      50, 50.00, 'TABE Reading Assessment',  'Study Room B', 'Intake assessment. Can read simple words. Struggles with multi-syllable words and comprehension.', NULL, 'intermediate', NOW(), NOW()),
(5, 5, 3, 'intake',    '2026-01-10 10:00:00-04', 0.50,  5.00, 'beginner',       0, 10.00, 'BEST Literacy Assessment', 'Study Room B', 'Intake assessment. Cannot read Latin script. University-educated in Arabic. Oral English very basic.', NULL, 'beginner', NOW(), NOW()),
(6, 1, 3, 'progress',  '2026-03-15 10:00:00-04', 3.50, 45.00, 'beginner',      45, 55.00, 'BEST Literacy Assessment', 'Study Room B', 'Progress assessment. Significant improvement in spoken and transactional English. Reading improving.', 'improving', 'intermediate', NOW(), NOW()),
(7, 2, 3, 'progress',  '2026-04-03 10:00:00-04', 7.00, 72.00, 'intermediate',  85, 75.00, 'TABE Reading Assessment',  'Study Room B', 'Progress assessment. Passed GED practice reading test. Comprehension up significantly.', 'improving', 'advanced', NOW(), NOW());

-- ============================================================
-- Goals (one per learner)
-- ============================================================

INSERT INTO literacy_goals (id, learner_id, goal_type, goal_statement, target_level, target_date, status, progress_percentage, notes, created_at, updated_at) VALUES
(1, 1, 'esl',       'Build conversational English and basic reading for helping children with homework.',     'intermediate', '2026-08-01', 'in_progress', 45, 'On track. Strong spoken English progress.', NOW(), NOW()),
(2, 2, 'ged',       'Pass the GED reading and writing sections.',                                            'advanced',     '2026-06-30', 'in_progress', 70, 'Passed practice reading test. Essay writing next.', NOW(), NOW()),
(3, 3, 'esl',       'Build English literacy for nursing credential transfer application.',                    'intermediate', '2026-09-01', 'in_progress', 35, 'Medical vocabulary focus is effective.', NOW(), NOW()),
(4, 4, 'workplace', 'Read workplace safety materials and complete job applications independently.',            'intermediate', '2026-07-01', 'in_progress', 55, 'Reading labels and signs confidently. Resume unit next.', NOW(), NOW()),
(5, 5, 'esl',       'Learn English alphabet and build basic reading and speaking skills for daily life.',     'beginner',     '2026-10-01', 'in_progress', 25, 'Alphabet mastered. Sight word phase beginning.', NOW(), NOW()),
(6, 6, 'ged',       'Pass all GED sections and earn diploma.',                                                'advanced',     '2026-08-01', 'in_progress', 40, 'Reading is close to ready. Math and essay need work.', NOW(), NOW()),
(7, 7, 'workplace', 'Read English menus, schedules, and workplace policies for restaurant work.',             'intermediate', '2026-09-01', 'in_progress', 30, 'Bilingual advantage helps. Building workplace-specific vocabulary.', NOW(), NOW()),
(8, 8, 'workplace', 'Build reading skills for job applications and daily life after reentry.',                'intermediate', '2026-12-01', 'in_progress', 15, 'Early stages. Building confidence and routine.', NOW(), NOW());

-- ============================================================
-- Milestones (5 achieved)
-- ============================================================

INSERT INTO literacy_milestones (id, goal_id, description, target_date, is_completed, completed_date, notes, created_at, updated_at) VALUES
(1, 1, 'Complete ESL Beginner Workbook chapters 1-5',      '2026-03-01', true,  '2026-03-26 15:00:00-04', 'Completed ahead of schedule. Sebastian very motivated.', NOW(), NOW()),
(2, 2, 'Pass GED practice reading test (score 145+)',      '2026-04-15', true,  '2026-04-03 11:30:00-04', 'Scored 155. Well above passing. Major confidence boost.', NOW(), NOW()),
(3, 3, 'Master English alphabet and basic CVC words',      '2026-02-01', true,  '2026-01-28 17:00:00-04', 'Completed early. French literacy helped significantly.', NOW(), NOW()),
(4, 4, 'Read workplace safety signs independently',        '2026-02-15', true,  '2026-02-12 12:00:00-04', 'Can read all common safety signs. Coworkers noticed improvement.', NOW(), NOW()),
(5, 5, 'Write and recognize full English alphabet',        '2026-03-15', true,  '2026-03-21 15:00:00-04', 'Wrote full alphabet from memory. Children helped with practice.', NOW(), NOW());

-- ============================================================
-- Literacy Resources (7)
-- ============================================================

INSERT INTO literacy_resources (id, title, description, resource_type, format, min_level, max_level, subject_area, author, publisher, publication_year, is_digital, is_active, is_featured, difficulty_rating, learner_reviews, average_rating, created_at, updated_at) VALUES
(1, 'ESL Beginner Workbook: English for Everyday Life',       'Comprehensive beginner ESL workbook covering greetings, shopping, workplace, and community English.', 'workbook', 'print', 'beginner', 'intermediate', 'ESL', 'Maria Santos', 'New Readers Press', 2023, false, true, true,  2, 3, 4.50, NOW(), NOW()),
(2, 'GED Ready: Reading Practice Book',                       'Official GED practice materials for the reading/language arts section. Includes practice tests.',       'workbook', 'print', 'intermediate', 'advanced', 'GED Prep', 'GED Testing Service', 'GED Testing Service', 2024, false, true, true,  4, 2, 4.00, NOW(), NOW()),
(3, 'Phonics for Adult Learners',                             'Systematic phonics program designed for adults. Covers letter sounds through multisyllable words.',      'workbook', 'print', 'beginner', 'intermediate', 'Reading', 'Janet Bowman', 'Laubach Literacy', 2022, false, true, false, 2, 1, 4.00, NOW(), NOW()),
(4, 'Workplace Literacy: Reading for the Job',                'Practical reading exercises using real workplace materials -- labels, forms, manuals, and signs.',       'workbook', 'print', 'beginner', 'intermediate', 'Workplace', 'Tom Richards', 'Steck-Vaughn', 2023, false, true, false, 3, 2, 4.25, NOW(), NOW()),
(5, 'Alphabet for Arabic Speakers',                           'English alphabet instruction designed specifically for Arabic-literate adults learning Latin script.',    'workbook', 'print', 'beginner', 'beginner', 'ESL', 'Fatima Al-Rashidi', 'Literacy Volunteers', 2024, false, true, false, 1, 1, 5.00, NOW(), NOW()),
(6, 'USA Learns',                                              'Free online English learning platform from the US government. Video lessons, interactive exercises.',   'website',  'digital', 'beginner', 'intermediate', 'ESL', NULL, 'US Dept of Education', 2024, true, true, true,  2, 2, 4.00, NOW(), NOW()),
(7, 'Khan Academy GED Prep',                                  'Free online GED preparation courses covering all subject areas with practice exercises and videos.',    'website',  'digital', 'intermediate', 'advanced', 'GED Prep', NULL, 'Khan Academy', 2025, true, true, true,  3, 1, 4.50, NOW(), NOW());

-- ============================================================
-- Literacy Collections (2 curated sets)
-- ============================================================

INSERT INTO literacy_collections (id, curator_id, name, description, collection_type, min_level, max_level, theme, is_active, is_featured, item_count, created_at, updated_at) VALUES
(1, 3, 'ESL Starter Kit',       'Core resources for new ESL learners. Covers alphabet, basic conversation, and community English.', 'starter', 'beginner', 'intermediate', 'esl',      true, true, 3, NOW(), NOW()),
(2, 3, 'GED Reading Prep Pack', 'Materials for GED reading section preparation. Practice tests, vocabulary, and comprehension work.',  'prep',    'intermediate', 'advanced', 'ged_prep', true, true, 2, NOW(), NOW());

-- ============================================================
-- Collection Items (linking resources to collections)
-- ============================================================

INSERT INTO literacy_collection_items (id, collection_id, resource_id, position, notes, created_at, updated_at) VALUES
(1, 1, 1, 1, 'Primary workbook for ESL beginners.', NOW(), NOW()),
(2, 1, 5, 2, 'Alphabet supplement for Arabic-speaking learners.', NOW(), NOW()),
(3, 1, 6, 3, 'Online practice between sessions.', NOW(), NOW()),
(4, 2, 2, 1, 'Core GED reading practice book.', NOW(), NOW()),
(5, 2, 7, 2, 'Supplemental online practice and video lessons.', NOW(), NOW());

COMMIT;
