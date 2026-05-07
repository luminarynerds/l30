-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- =============================================================================
-- 30_learning_paths.sql - Learning Paths, Enrollments, Milestones, Objectives,
--   Streaks, User Interests, Labs, Study Sessions, Checkpoints
-- =============================================================================
-- Depends on: 02_users (staff 1-15, patrons 16-210)
-- Depends on: 15_lms (courses 1-5, modules 1-13, lessons 1-29, badges 1-4)
-- =============================================================================

BEGIN;

-- Clear existing data (order matters for FK constraints)
DELETE FROM learning_user_checkpoints;
DELETE FROM learning_study_sessions;
DELETE FROM learning_user_interests;
DELETE FROM learning_streaks;
DELETE FROM learning_objectives;
DELETE FROM learning_milestones;
DELETE FROM path_enrollments;
DELETE FROM path_courses;
DELETE FROM learning_labs;
DELETE FROM learning_progress_checkpoints WHERE id >= 1;
DELETE FROM learning_paths;

-- Reset sequences
ALTER SEQUENCE learning_paths_id_seq RESTART WITH 1;
ALTER SEQUENCE path_courses_id_seq RESTART WITH 1;
ALTER SEQUENCE path_enrollments_id_seq RESTART WITH 1;
ALTER SEQUENCE learning_milestones_id_seq RESTART WITH 1;
ALTER SEQUENCE learning_objectives_id_seq RESTART WITH 1;
ALTER SEQUENCE learning_streaks_id_seq RESTART WITH 1;
ALTER SEQUENCE learning_user_interests_id_seq RESTART WITH 1;
ALTER SEQUENCE learning_labs_id_seq RESTART WITH 1;
ALTER SEQUENCE learning_study_sessions_id_seq RESTART WITH 1;
ALTER SEQUENCE learning_user_checkpoints_id_seq RESTART WITH 1;
ALTER SEQUENCE learning_progress_checkpoints_id_seq RESTART WITH 1;

-- =============================================================================
-- LEARNING PATHS (4)
-- =============================================================================

INSERT INTO learning_paths (id, title, description, thumbnail_url, status, is_public, estimated_hours, difficulty, tags, enforce_prerequisites, created_by_id) VALUES
(1, 'Digital Literacy Basics', 'A guided path for patrons new to computers and the internet. Covers everything from using a mouse to staying safe online.', '/media/paths/digital-literacy.jpg', 'active', true, 4, 'beginner', '["technology", "digital_literacy", "patron"]', false, 1),
(2, 'Job Seeker Toolkit', 'Essential skills for job searching in the digital age. Includes computer basics, email, and practical application skills.', '/media/paths/job-seeker.jpg', 'active', true, 6, 'beginner', '["career", "digital_literacy", "patron"]', true, 1),
(3, 'Creative Writing Workshop', 'Explore creative writing techniques through guided lessons and hands-on exercises using library resources and the makerspace.', '/media/paths/creative-writing.jpg', 'active', true, 5, 'intermediate', '["writing", "arts", "patron"]', false, 2),
(4, 'Ohio History Explorer', 'Discover the rich history of Ohio and the Little Schitt Creek area through curated lessons and local primary sources.', '/media/paths/ohio-history.jpg', 'draft', true, 3, 'beginner', '["history", "local_history", "patron"]', false, 3);

SELECT setval('learning_paths_id_seq', 4);

-- =============================================================================
-- PATH COURSES (8)
-- Links courses to learning paths with ordering.
-- Courses: 1=Digital Literacy, 2=Customer Service, 3=Cataloging,
--          4=Safety, 5=3D Printing
-- =============================================================================

INSERT INTO path_courses (id, learning_path_id, course_id, sort_order, is_required, prerequisite_course_ids, description) VALUES
-- Digital Literacy Basics path
(1, 1, 1, 1, true, '[]', 'Start with the fundamentals of computers and the internet.'),
-- Job Seeker Toolkit path
(2, 2, 1, 1, true, '[]', 'Build your computer skills foundation first.'),
(3, 2, 5, 2, false, '[1]', 'Optional: Learn 3D printing to explore new career interests.'),
-- Creative Writing Workshop path
(4, 3, 1, 1, true, '[]', 'Basic computer skills needed for writing and research.'),
(5, 3, 5, 2, false, '[1]', 'Optional: Create physical artifacts from your writing projects.'),
-- Ohio History Explorer path
(6, 4, 1, 1, true, '[]', 'Computer skills for navigating digital archives and databases.'),
-- Additional links for depth
(7, 2, 4, 3, false, '[]', 'Optional: Library safety awareness for frequent visitors.'),
(8, 3, 4, 3, false, '[]', 'Optional: Safety procedures for in-person workshop attendance.');

SELECT setval('path_courses_id_seq', 8);

-- =============================================================================
-- PATH ENROLLMENTS (12)
-- Patrons enrolled in learning paths.
-- Status: enrolled, in_progress, completed, dropped
-- =============================================================================

INSERT INTO path_enrollments (id, user_id, learning_path_id, status, progress_percentage, completed_course_ids, enrolled_at, started_at, completed_at, last_accessed_at) VALUES
-- Digital Literacy Basics enrollees
( 1, 20, 1, 'completed',   100, '[1]',  '2026-01-10 09:00:00-05', '2026-01-10 09:15:00-05', '2026-02-28 14:30:00-05', '2026-02-28 14:30:00-05'),
( 2, 25, 1, 'in_progress',  60, '[]',   '2026-02-15 10:00:00-05', '2026-02-15 10:30:00-05', NULL, '2026-04-20 11:00:00-04'),
( 3, 30, 1, 'in_progress',  35, '[]',   '2026-03-01 14:00:00-05', '2026-03-02 09:00:00-05', NULL, '2026-04-18 13:00:00-04'),
( 4, 45, 1, 'enrolled',      0, '[]',   '2026-04-10 10:00:00-04', NULL, NULL, NULL),
-- Job Seeker Toolkit enrollees
( 5, 22, 2, 'in_progress',  40, '[1]',  '2026-01-20 11:00:00-05', '2026-01-20 11:30:00-05', NULL, '2026-04-15 14:00:00-04'),
( 6, 28, 2, 'in_progress',  20, '[]',   '2026-03-05 09:00:00-05', '2026-03-05 09:30:00-05', NULL, '2026-04-12 10:00:00-04'),
( 7, 50, 2, 'enrolled',      0, '[]',   '2026-04-20 15:00:00-04', NULL, NULL, NULL),
-- Creative Writing Workshop enrollees
( 8, 18, 3, 'in_progress',  50, '[1]',  '2026-02-01 10:00:00-05', '2026-02-01 10:15:00-05', NULL, '2026-04-22 09:00:00-04'),
( 9, 32, 3, 'in_progress',  25, '[]',   '2026-03-10 14:00:00-04', '2026-03-10 14:30:00-04', NULL, '2026-04-19 11:00:00-04'),
(10, 40, 3, 'enrolled',      0, '[]',   '2026-04-15 13:00:00-04', NULL, NULL, NULL),
-- Ohio History Explorer enrollees
(11, 35, 4, 'in_progress',  30, '[]',   '2026-03-20 10:00:00-04', '2026-03-20 10:30:00-04', NULL, '2026-04-21 14:00:00-04'),
(12, 55, 4, 'enrolled',      0, '[]',   '2026-04-18 09:00:00-04', NULL, NULL, NULL);

SELECT setval('path_enrollments_id_seq', 12);

-- =============================================================================
-- LEARNING MILESTONES (6)
-- Milestone definitions. milestone_type is varchar, not the milestonetype enum.
-- =============================================================================

INSERT INTO learning_milestones (id, title, description, milestone_type, criteria, xp_reward, badge_id, is_active, is_hidden, icon_url, sort_order) VALUES
(1, 'First Course Completed',    'Complete your very first learning course.',                                  'course_completion', '{"courses_completed": 1}',                     50,  1,    true, false, '/media/milestones/first-course.svg',     1),
(2, 'Path Pioneer',              'Complete an entire learning path from start to finish.',                     'path_completion',   '{"paths_completed": 1}',                      100,  NULL, true, false, '/media/milestones/path-pioneer.svg',     2),
(3, 'Five Lessons Done',         'Complete five individual lessons across any courses.',                       'lesson_count',      '{"lessons_completed": 5}',                     30,  NULL, true, false, '/media/milestones/five-lessons.svg',     3),
(4, 'Quiz Whiz',                 'Score 90% or higher on three different quizzes.',                            'quiz_performance',  '{"min_score": 90, "quiz_count": 3}',           75,  NULL, true, false, '/media/milestones/quiz-whiz.svg',        4),
(5, 'Week-Long Streak',          'Maintain a learning streak for seven consecutive days.',                     'streak',            '{"streak_days": 7}',                           40,  NULL, true, false, '/media/milestones/week-streak.svg',      5),
(6, 'Digital Citizen',           'Complete the Digital Literacy Basics path and earn the Tech Savvy badge.',   'combined',          '{"path_id": 1, "badge_id": 2}',               150,  2,    true, true,  '/media/milestones/digital-citizen.svg',  6);

SELECT setval('learning_milestones_id_seq', 6);

-- =============================================================================
-- LEARNING OBJECTIVES (8)
-- Personal learning goals set by patrons.
-- Status: not_started, in_progress, completed, paused
-- =============================================================================

INSERT INTO learning_objectives (id, user_id, milestone_id, title, description, status, target_completion_date, started_at, completed_at, progress_percentage, progress_notes, course_ids, skill_ids) VALUES
(1, 20, 1, 'Learn to use email',           'Be able to send and receive email independently.',                   'completed',   '2026-03-01', '2026-01-15 09:00:00-05', '2026-02-20 14:00:00-05', 100, '["Finished email module", "Can compose and reply independently"]',       '[1]',    '[]'),
(2, 20, 6, 'Become digitally literate',    'Complete the full Digital Literacy path and earn all badges.',        'completed',   '2026-04-01', '2026-01-10 09:15:00-05', '2026-02-28 14:30:00-05', 100, '["Completed all modules", "Earned Tech Savvy badge"]',                   '[1]',    '[]'),
(3, 25, NULL, 'Get comfortable with computers', 'Use a computer without needing help from staff.',                'in_progress', '2026-06-01', '2026-02-15 10:30:00-05', NULL,                       60, '["Mouse skills improved", "Working on web browsing"]',                   '[1]',    '[]'),
(4, 22, NULL, 'Update my resume online',   'Create and save a digital resume for job applications.',             'in_progress', '2026-05-15', '2026-01-20 11:30:00-05', NULL,                       40, '["Learned basic typing", "Can use email now"]',                          '[1]',    '[]'),
(5, 18, NULL, 'Write a short story',       'Draft a complete short story using the library writing resources.',   'in_progress', '2026-06-30', '2026-02-01 10:15:00-05', NULL,                       50, '["Completed character development exercise", "Working on plot outline"]', '[1]',    '[]'),
(6, 35, NULL, 'Research family history',   'Use library databases to trace family roots in Southeast Ohio.',      'in_progress', '2026-07-01', '2026-03-20 10:30:00-04', NULL,                       30, '["Learned database navigation", "Found 1880 census records"]',           '[]',     '[]'),
(7, 28, 3, 'Complete five lessons',        'Work through at least five lessons in the Job Seeker path.',          'in_progress', '2026-05-30', '2026-03-05 09:30:00-05', NULL,                       20, '["Started computer basics"]',                                            '[1]',    '[]'),
(8, 45, NULL, 'Learn internet safety',     'Understand how to recognize scams and protect personal information.', 'not_started', '2026-07-01', NULL,                      NULL,                        0, NULL,                                                                     '[1]',    '[]');

SELECT setval('learning_objectives_id_seq', 8);

-- =============================================================================
-- LEARNING STREAKS (10)
-- One row per user tracking consecutive daily learning activity.
-- =============================================================================

INSERT INTO learning_streaks (id, user_id, current_streak, longest_streak, last_activity_date, freeze_count, max_freezes, last_freeze_used, streak_history, total_active_days) VALUES
( 1, 20, 0,  14, '2026-02-28', 0, 3, NULL,             '{"2026-02": 14}',                                           28),
( 2, 25, 5,   8, '2026-04-20', 1, 3, '2026-04-05',     '{"2026-03": 12, "2026-04": 15}',                            27),
( 3, 30, 3,   5, '2026-04-18', 0, 3, NULL,             '{"2026-03": 8, "2026-04": 10}',                              18),
( 4, 22, 7,  10, '2026-04-15', 0, 3, NULL,             '{"2026-02": 15, "2026-03": 18, "2026-04": 12}',              45),
( 5, 28, 2,   4, '2026-04-12', 2, 3, '2026-04-08',     '{"2026-03": 6, "2026-04": 8}',                              14),
( 6, 18, 4,  12, '2026-04-22', 0, 3, NULL,             '{"2026-02": 10, "2026-03": 14, "2026-04": 16}',              40),
( 7, 32, 1,   3, '2026-04-19', 0, 3, NULL,             '{"2026-03": 5, "2026-04": 7}',                               12),
( 8, 35, 6,   6, '2026-04-21', 0, 3, NULL,             '{"2026-03": 4, "2026-04": 10}',                              14),
( 9, 50, 0,   0, NULL,         0, 3, NULL,             '{}',                                                           0),
(10, 45, 0,   0, NULL,         0, 3, NULL,             '{}',                                                           0);

SELECT setval('learning_streaks_id_seq', 10);

-- =============================================================================
-- LEARNING USER INTERESTS (15)
-- Patron interest areas.
-- interest_level: high, medium, low
-- source: self_reported, inferred, course_activity, browsing
-- =============================================================================

INSERT INTO learning_user_interests (id, user_id, topic, interest_level, source, confidence_score, related_skills, related_courses, last_engaged_at, engagement_count) VALUES
( 1, 20, 'computers',        'high',   'course_activity', 0.95, '["typing", "web browsing", "email"]',       '[1]',    '2026-02-28 14:30:00-05', 28),
( 2, 20, 'internet safety',  'high',   'course_activity', 0.90, '["password management", "scam detection"]', '[1]',    '2026-02-28 14:30:00-05', 15),
( 3, 25, 'computers',        'medium', 'self_reported',   0.70, '["typing", "mouse skills"]',                '[1]',    '2026-04-20 11:00:00-04',  8),
( 4, 22, 'job searching',    'high',   'self_reported',   0.85, '["resume writing", "email", "typing"]',     '[1]',    '2026-04-15 14:00:00-04', 20),
( 5, 22, 'career skills',    'high',   'inferred',        0.80, '["interviewing", "professional email"]',    '[1]',    '2026-04-15 14:00:00-04', 12),
( 6, 18, 'creative writing', 'high',   'self_reported',   0.95, '["fiction", "poetry", "storytelling"]',      '[]',    '2026-04-22 09:00:00-04', 30),
( 7, 18, 'local history',    'medium', 'browsing',        0.60, '["research", "genealogy"]',                  '[]',    '2026-03-15 10:00:00-04',  5),
( 8, 32, 'creative writing', 'medium', 'course_activity', 0.65, '["fiction", "character development"]',       '[]',    '2026-04-19 11:00:00-04',  7),
( 9, 35, 'local history',    'high',   'self_reported',   0.90, '["genealogy", "ohio history", "archives"]',  '[]',    '2026-04-21 14:00:00-04', 14),
(10, 35, '3d printing',      'medium', 'course_activity', 0.75, '["tinkercad", "modeling", "slicing"]',      '[5]',    '2026-04-01 16:00:00-04', 10),
(11, 28, 'computers',        'medium', 'self_reported',   0.60, '["typing", "mouse skills"]',                '[1]',    '2026-04-12 10:00:00-04',  6),
(12, 30, 'internet safety',  'high',   'self_reported',   0.80, '["passwords", "privacy"]',                  '[1]',    '2026-04-18 13:00:00-04',  8),
(13, 40, 'creative writing', 'high',   'self_reported',   0.85, '["poetry", "memoir"]',                       '[]',    '2026-04-15 13:00:00-04',  3),
(14, 50, 'career skills',    'medium', 'self_reported',   0.70, '["resume", "applications"]',                '[1]',    '2026-04-20 15:00:00-04',  1),
(15, 55, 'local history',    'medium', 'self_reported',   0.65, '["ohio history", "research"]',               '[]',    '2026-04-18 09:00:00-04',  2);

SELECT setval('learning_user_interests_id_seq', 15);

-- =============================================================================
-- LEARNING LABS (3)
-- Physical or virtual lab spaces for hands-on learning.
-- =============================================================================

INSERT INTO learning_labs (id, slug, title, description, instructions, lab_type, estimated_minutes, xp_reward, is_published, sort_order) VALUES
(1, 'computer-lab',  'Computer Lab',  'Six-station public computer lab with internet access, printing, and assistive technology. Available during library hours on a first-come basis.', '{"setup": "Log in with your library card number.", "rules": ["30-minute sessions when others are waiting", "No food or drink at workstations", "Ask staff for printing help"], "equipment": ["6 desktop PCs", "1 accessible workstation", "Headphones available at desk"]}', 'hands_on', 30, 15, true, 1),
(2, 'quiet-study',   'Quiet Study',   'Dedicated quiet study area with individual carrels, power outlets, and a whiteboard. Ideal for focused coursework and test preparation.', '{"setup": "No reservation needed. Choose any open carrel.", "rules": ["Silence please", "Phones on vibrate", "Headphones required for audio"], "equipment": ["8 study carrels", "Power outlets at each seat", "1 shared whiteboard"]}', 'study', 60, 10, true, 2),
(3, 'maker-lab',     'Maker Lab',     'Makerspace with 3D printer, vinyl cutter, button maker, and craft supplies. Staff assistance available during posted hours.', '{"setup": "Sign in at the makerspace desk. Staff orientation required for first visit.", "rules": ["Staff must be present for 3D printer use", "Clean up your workspace", "Report equipment issues immediately"], "equipment": ["Creality Ender 3 V2", "Cricut Maker", "Button press", "Craft supplies"]}', 'hands_on', 45, 25, true, 3);

SELECT setval('learning_labs_id_seq', 3);

-- =============================================================================
-- LEARNING PROGRESS CHECKPOINTS (10)
-- Must seed these before learning_user_checkpoints (FK dependency).
-- checkpoint_type: quiz, assignment, reflection, skill_demo
-- =============================================================================

INSERT INTO learning_progress_checkpoints (id, course_id, module_id, title, description, checkpoint_type, sort_order, is_required, passing_criteria, xp_reward, content_url, instructions) VALUES
( 1, 1, 1,  'Mouse & Keyboard Skills Check',   'Demonstrate basic mouse clicking and keyboard typing.',                'skill_demo',  1, true,  '{"min_score": 70}',  15, NULL, 'Complete the typing exercise and click accuracy test with staff.'),
( 2, 1, 2,  'Internet Safety Quiz',            'Short quiz on recognizing phishing and creating strong passwords.',     'quiz',        2, true,  '{"min_score": 70, "max_attempts": 3}',  20, NULL, 'Answer 10 multiple-choice questions about online safety.'),
( 3, 1, 3,  'Send a Practice Email',           'Compose and send an email to the library practice address.',            'assignment',  3, true,  '{"completion_required": true}',  15, NULL, 'Send an email to practice@littleschitt.com with a subject and body.'),
( 4, 2, 4,  'Active Listening Reflection',     'Write a short reflection on active listening techniques.',              'reflection',  1, false, '{"min_words": 50}',  10, NULL, 'Describe a time you used active listening and what you learned.'),
( 5, 2, 5,  'De-escalation Role Play',         'Participate in a de-escalation scenario with a colleague.',             'skill_demo',  2, true,  '{"staff_verified": true}',  20, NULL, 'Work through the provided scenario with your training partner.'),
( 6, 3, 7,  'MARC Record Exercise',            'Create a basic MARC record for a sample book.',                         'assignment',  1, true,  '{"completion_required": true, "fields_required": 5}',  25, NULL, 'Catalog the provided sample book using the MARC template.'),
( 7, 3, 8,  'RDA Cataloging Quiz',             'Quiz on RDA descriptive cataloging rules.',                             'quiz',        2, true,  '{"min_score": 75, "max_attempts": 2}',  20, NULL, 'Answer 15 questions on RDA cataloging standards.'),
( 8, 4, 9,  'Emergency Procedures Quiz',       'Quiz covering fire, weather, and evacuation protocols.',                'quiz',        1, true,  '{"min_score": 80, "max_attempts": 3}',  25, NULL, 'Answer 12 questions about library emergency procedures.'),
( 9, 4, 10, 'First Aid Basics Check',          'Demonstrate basic first aid steps and AED pad placement.',              'skill_demo',  2, true,  '{"staff_verified": true}',  20, NULL, 'Show the trainer proper wound care and AED pad placement on the dummy.'),
(10, 5, 11, 'Design a 3D Object',              'Create a simple 3D object in Tinkercad and export the STL file.',       'assignment',  1, true,  '{"completion_required": true}',  30, NULL, 'Design a keychain or simple shape in Tinkercad and save the STL.');

SELECT setval('learning_progress_checkpoints_id_seq', 10);

-- =============================================================================
-- LEARNING STUDY SESSIONS (10)
-- Records of individual study/learning sessions by patrons.
-- =============================================================================

INSERT INTO learning_study_sessions (id, user_id, session_date, started_at, ended_at, duration_minutes, course_id, lesson_ids, lessons_completed, quizzes_taken, xp_earned, focus_mode_enabled, break_count, activities) VALUES
( 1, 20, '2026-01-15', '2026-01-15 09:00:00-05', '2026-01-15 09:45:00-05', 45, 1, '[1, 2]',    2, 0, 20, false, 0, '["read article", "practiced mouse skills"]'),
( 2, 20, '2026-01-22', '2026-01-22 10:00:00-05', '2026-01-22 11:00:00-05', 60, 1, '[3, 4]',    2, 0, 20, true,  1, '["watched video", "used search engines"]'),
( 3, 20, '2026-02-05', '2026-02-05 09:30:00-05', '2026-02-05 10:30:00-05', 60, 1, '[5, 6, 7]', 3, 1, 40, true,  1, '["completed safety quiz", "set up email account"]'),
( 4, 25, '2026-03-10', '2026-03-10 14:00:00-04', '2026-03-10 14:30:00-04', 30, 1, '[1]',       1, 0, 10, false, 0, '["read article on computer parts"]'),
( 5, 25, '2026-04-02', '2026-04-02 10:00:00-04', '2026-04-02 10:50:00-04', 50, 1, '[2, 3]',    2, 0, 20, false, 1, '["keyboard practice", "desktop navigation video"]'),
( 6, 22, '2026-02-10', '2026-02-10 11:00:00-05', '2026-02-10 12:15:00-05', 75, 1, '[1, 2, 3]', 3, 0, 30, true,  2, '["worked through first module", "took notes"]'),
( 7, 22, '2026-03-15', '2026-03-15 09:00:00-04', '2026-03-15 09:40:00-04', 40, 1, '[4, 5]',    2, 1, 30, true,  0, '["internet safety lesson", "took safety quiz"]'),
( 8, 18, '2026-02-20', '2026-02-20 10:00:00-05', '2026-02-20 11:30:00-05', 90, 1, '[1, 2, 3]', 3, 0, 30, true,  2, '["computer basics for writing", "explored word processors"]'),
( 9, 35, '2026-04-05', '2026-04-05 13:00:00-04', '2026-04-05 13:45:00-04', 45, 1, '[1, 2]',    2, 0, 20, false, 0, '["basic computer skills", "keyboard shortcuts"]'),
(10, 32, '2026-04-10', '2026-04-10 15:00:00-04', '2026-04-10 15:35:00-04', 35, 1, '[1]',       1, 0, 10, false, 0, '["started computer basics module"]');

SELECT setval('learning_study_sessions_id_seq', 10);

-- =============================================================================
-- LEARNING USER CHECKPOINTS (10)
-- Patron progress on checkpoints. Requires learning_progress_checkpoints above.
-- =============================================================================

INSERT INTO learning_user_checkpoints (id, user_id, checkpoint_id, is_completed, completed_at, submission_data, score, feedback, attempt_count, best_score) VALUES
( 1, 20, 1, true,  '2026-01-20 09:30:00-05', '{"typing_wpm": 22, "click_accuracy": 85}',                          85.0, 'Good mouse control. Keep practicing typing speed.',                        1, 85.0),
( 2, 20, 2, true,  '2026-02-10 10:00:00-05', '{"answers": 9, "total": 10}',                                        90.0, 'Excellent score on internet safety. One question missed on phishing.',      1, 90.0),
( 3, 20, 3, true,  '2026-02-25 14:00:00-05', '{"email_sent": true, "subject": "Practice Email", "has_body": true}', NULL, 'Email received successfully. Good formatting.',                            1, NULL),
( 4, 25, 1, true,  '2026-03-20 10:00:00-04', '{"typing_wpm": 15, "click_accuracy": 72}',                           72.0, 'Passed. Mouse skills are developing well. Try the typing tutor for speed.', 2, 72.0),
( 5, 25, 2, false, NULL,                      NULL,                                                                  NULL, NULL,                                                                       0, NULL),
( 6, 22, 1, true,  '2026-02-15 11:30:00-05', '{"typing_wpm": 18, "click_accuracy": 78}',                           78.0, 'Solid start. Consider practicing with the typing program.',                1, 78.0),
( 7, 22, 2, true,  '2026-03-20 09:45:00-04', '{"answers": 8, "total": 10}',                                        80.0, 'Passed. Review the section on strong passwords.',                          2, 80.0),
( 8, 18, 1, true,  '2026-02-25 10:15:00-05', '{"typing_wpm": 35, "click_accuracy": 92}',                           92.0, 'Great skills. You are ready for the writing exercises.',                    1, 92.0),
( 9,  5, 8, true,  '2026-01-28 10:00:00-05', '{"answers": 11, "total": 12}',                                       91.7, 'Strong knowledge of emergency procedures.',                                1, 91.7),
(10,  7, 8, true,  '2026-01-30 09:00:00-05', '{"answers": 10, "total": 12}',                                       83.3, 'Passed. Review severe weather protocol section.',                          1, 83.3);

SELECT setval('learning_user_checkpoints_id_seq', 10);

COMMIT;
