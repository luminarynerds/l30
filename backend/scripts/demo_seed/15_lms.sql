-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 15: Learning Management System
-- courses, modules, lessons, enrollments, lesson_progress, certificates,
-- certificate_templates, completion_certificates, learning_badges, learning_user_badges

BEGIN;

-- Reset sequences
ALTER SEQUENCE courses_id_seq RESTART WITH 1;
ALTER SEQUENCE modules_id_seq RESTART WITH 1;
ALTER SEQUENCE lessons_id_seq RESTART WITH 1;
ALTER SEQUENCE enrollments_id_seq RESTART WITH 1;
ALTER SEQUENCE lesson_progress_id_seq RESTART WITH 1;
ALTER SEQUENCE certificates_id_seq RESTART WITH 1;
ALTER SEQUENCE certificate_templates_id_seq RESTART WITH 1;
ALTER SEQUENCE completion_certificates_id_seq RESTART WITH 1;
ALTER SEQUENCE learning_badges_id_seq RESTART WITH 1;
ALTER SEQUENCE learning_user_badges_id_seq RESTART WITH 1;

-- Clear existing data (idempotent)
DELETE FROM learning_user_badges;
DELETE FROM learning_badges;
DELETE FROM completion_certificates;
DELETE FROM certificate_templates;
DELETE FROM certificates;
DELETE FROM lesson_progress;
DELETE FROM enrollments;
DELETE FROM lessons;
DELETE FROM modules;
DELETE FROM courses;

-- ============================================================
-- COURSES
-- ============================================================

INSERT INTO courses (id, title, description, access_level, is_published, estimated_minutes, difficulty, sensory_warning, quiz_passing_threshold, xp_reward, prerequisite_course_ids) VALUES
(1, 'Digital Literacy Basics', 'Learn essential computer and internet skills for everyday life. Covers email, web browsing, online safety, and basic troubleshooting.', 'patron', true, 120, 'beginner', NULL, 70, 100, '[]'),
(2, 'Customer Service Excellence', 'Staff training on delivering outstanding patron experiences. Covers communication, de-escalation, and inclusive service practices.', 'staff', true, 90, 'intermediate', NULL, 80, 150, '[]'),
(3, 'Cataloging Fundamentals', 'Introduction to library cataloging standards including MARC records, RDA, and subject headings for staff.', 'staff', true, 150, 'intermediate', NULL, 75, 200, '[]'),
(4, 'Library Safety & Emergency Procedures', 'Required training on emergency protocols, first aid basics, and maintaining a safe library environment.', 'staff', true, 60, 'beginner', 'Contains images of emergency scenarios that some may find distressing.', 80, 150, '[]'),
(5, 'Intro to 3D Printing', 'Hands-on introduction to 3D printing in the library makerspace. Learn design basics, slicing software, and safe printer operation.', 'patron', true, 90, 'beginner', 'Makerspace equipment may produce loud sounds and strong odors from heated filament.', 70, 100, '[]');

-- ============================================================
-- MODULES (2-3 per course)
-- ============================================================

-- Course 1: Digital Literacy Basics
INSERT INTO modules (id, course_id, title, description, sort_order) VALUES
(1, 1, 'Getting Started with Computers', 'Mouse, keyboard, and basic navigation skills.', 1),
(2, 1, 'Using the Internet Safely', 'Web browsing, search engines, and online safety.', 2),
(3, 1, 'Email & Communication', 'Setting up and using email, video calls, and messaging.', 3);

-- Course 2: Customer Service Excellence
INSERT INTO modules (id, course_id, title, description, sort_order) VALUES
(4, 2, 'Communication Fundamentals', 'Active listening, clear communication, and reading body language.', 1),
(5, 2, 'Handling Difficult Situations', 'De-escalation techniques and conflict resolution.', 2),
(6, 2, 'Inclusive Service Practices', 'Serving diverse populations with empathy and cultural awareness.', 3);

-- Course 3: Cataloging Fundamentals
INSERT INTO modules (id, course_id, title, description, sort_order) VALUES
(7, 3, 'MARC Records & Metadata', 'Understanding MARC21 format and bibliographic records.', 1),
(8, 3, 'RDA & Descriptive Cataloging', 'Resource Description and Access standards for modern cataloging.', 2);

-- Course 4: Library Safety & Emergency
INSERT INTO modules (id, course_id, title, description, sort_order) VALUES
(9, 4, 'Emergency Protocols', 'Fire, severe weather, and evacuation procedures.', 1),
(10, 4, 'First Aid & AED Basics', 'Basic first aid, AED use, and when to call 911.', 2);

-- Course 5: Intro to 3D Printing
INSERT INTO modules (id, course_id, title, description, sort_order) VALUES
(11, 5, 'Design Basics', 'Introduction to Tinkercad and basic 3D modeling concepts.', 1),
(12, 5, 'Slicing & Printing', 'Preparing models in slicing software and operating the printer.', 2),
(13, 5, 'Troubleshooting & Best Practices', 'Common print failures and how to fix them.', 3);

-- ============================================================
-- LESSONS (2-3 per module)
-- ============================================================

-- Module 1: Getting Started with Computers
INSERT INTO lessons (id, module_id, title, lesson_type, content, estimated_minutes, sensory_notes, xp_reward, sort_order) VALUES
(1, 1, 'Parts of a Computer', 'article', '{"body": "Learn to identify the monitor, keyboard, mouse, and system unit. Understand what each component does and how they connect together.", "key_points": ["Monitor displays information", "Keyboard for typing", "Mouse for pointing and clicking", "USB ports for connecting devices"]}', 15, NULL, 10, 1),
(2, 1, 'Using a Mouse & Keyboard', 'article', '{"body": "Practice clicking, double-clicking, right-clicking, and scrolling. Learn common keyboard shortcuts like Ctrl+C, Ctrl+V, and Ctrl+Z.", "key_points": ["Left click to select", "Right click for options", "Scroll wheel to move up/down", "Ctrl+Z to undo"]}', 20, NULL, 10, 2),
(3, 1, 'Navigating Your Desktop', 'video', '{"video_url": "/media/lessons/desktop-navigation.mp4", "transcript": "This video walks you through the Windows desktop, taskbar, start menu, and file explorer.", "duration_seconds": 480}', 10, NULL, 10, 3);

-- Module 2: Using the Internet Safely
INSERT INTO lessons (id, module_id, title, lesson_type, content, estimated_minutes, sensory_notes, xp_reward, sort_order) VALUES
(4, 2, 'Web Browsers & Search Engines', 'article', '{"body": "Learn how to open a web browser, type a URL, and use Google to find information. Understand the difference between a browser and a search engine.", "key_points": ["Address bar vs search bar", "Bookmarking pages", "Using tabs", "Evaluating search results"]}', 15, NULL, 10, 1),
(5, 2, 'Staying Safe Online', 'article', '{"body": "Recognize phishing emails, create strong passwords, and understand privacy settings. Learn what information is safe to share online.", "key_points": ["Never share passwords", "Look for https://", "Recognize scam emails", "Use strong unique passwords"]}', 20, NULL, 10, 2);

-- Module 3: Email & Communication
INSERT INTO lessons (id, module_id, title, lesson_type, content, estimated_minutes, sensory_notes, xp_reward, sort_order) VALUES
(6, 3, 'Setting Up Email', 'article', '{"body": "Step-by-step guide to creating a free Gmail account. Learn to compose, send, reply, and organize emails.", "key_points": ["Creating a Gmail account", "Composing and sending", "Replying and forwarding", "Using folders and labels"]}', 20, NULL, 10, 1),
(7, 3, 'Video Calls & Messaging', 'video', '{"video_url": "/media/lessons/video-calls-intro.mp4", "transcript": "Learn how to join a Zoom meeting, use Google Meet, and send text messages from your computer.", "duration_seconds": 600}', 15, NULL, 10, 2);

-- Module 4: Communication Fundamentals
INSERT INTO lessons (id, module_id, title, lesson_type, content, estimated_minutes, sensory_notes, xp_reward, sort_order) VALUES
(8, 4, 'Active Listening Skills', 'article', '{"body": "Active listening means fully concentrating on what the patron is saying. This lesson covers techniques for showing engagement and understanding patron needs.", "key_points": ["Maintain eye contact", "Paraphrase to confirm understanding", "Avoid interrupting", "Ask clarifying questions"]}', 15, NULL, 15, 1),
(9, 4, 'Clear & Professional Communication', 'article', '{"body": "Learn to communicate clearly in person, on the phone, and via email. Covers tone, word choice, and avoiding jargon with patrons.", "key_points": ["Avoid library jargon with patrons", "Match tone to situation", "Be concise and clear", "Follow up when needed"]}', 15, NULL, 15, 2);

-- Module 5: Handling Difficult Situations
INSERT INTO lessons (id, module_id, title, lesson_type, content, estimated_minutes, sensory_notes, xp_reward, sort_order) VALUES
(10, 5, 'De-escalation Techniques', 'article', '{"body": "When a patron is upset, these techniques help reduce tension. Stay calm, acknowledge their feelings, and offer solutions.", "key_points": ["Stay calm and speak softly", "Acknowledge the patron''s feelings", "Offer concrete solutions", "Know when to involve a supervisor"]}', 20, NULL, 15, 1),
(11, 5, 'Scenario Practice', 'quiz', '{"instructions": "Read each scenario and choose the best response.", "passing_score": 80}', 15, NULL, 20, 2);

-- Module 6: Inclusive Service Practices
INSERT INTO lessons (id, module_id, title, lesson_type, content, estimated_minutes, sensory_notes, xp_reward, sort_order) VALUES
(12, 6, 'Serving Diverse Communities', 'article', '{"body": "Our community includes people of all backgrounds, abilities, and needs. Learn to provide equitable service to everyone who walks through our doors.", "key_points": ["Use person-first language", "Ask, don''t assume", "Provide accommodations proactively", "Respect cultural differences"]}', 20, NULL, 15, 1),
(13, 6, 'Accessibility at the Desk', 'article', '{"body": "Practical tips for making the service desk accessible to patrons with disabilities, including visual, hearing, mobility, and cognitive considerations.", "key_points": ["Offer large print alternatives", "Face patrons who read lips", "Keep pathways clear", "Allow extra time without rushing"]}', 15, NULL, 15, 2);

-- Module 7: MARC Records & Metadata
INSERT INTO lessons (id, module_id, title, lesson_type, content, estimated_minutes, sensory_notes, xp_reward, sort_order) VALUES
(14, 7, 'Introduction to MARC21', 'article', '{"body": "MARC (Machine-Readable Cataloging) is the standard format for bibliographic records. Learn the structure of MARC records including leaders, tags, indicators, and subfields.", "key_points": ["MARC has been the standard since 1999", "Tags are 3-digit numbers", "Common tags: 100 (author), 245 (title), 260/264 (publication)", "Indicators modify tag meaning"]}', 30, NULL, 20, 1),
(15, 7, 'Reading & Editing MARC Records', 'sandbox', '{"instructions": "Practice reading MARC records in the ILS sandbox. Identify the title, author, subject headings, and call number fields.", "sandbox_url": "/sandbox/marc-editor", "sample_records": ["978-0-06-112008-4", "978-0-13-468599-1"]}', 30, NULL, 25, 2);

-- Module 8: RDA & Descriptive Cataloging
INSERT INTO lessons (id, module_id, title, lesson_type, content, estimated_minutes, sensory_notes, xp_reward, sort_order) VALUES
(16, 8, 'RDA Basics', 'article', '{"body": "Resource Description and Access (RDA) replaced AACR2 as the cataloging standard. Learn the FRBR model, WEMI entities, and how RDA structures bibliographic description.", "key_points": ["Work, Expression, Manifestation, Item (WEMI)", "RDA is more flexible than AACR2", "Focuses on relationships between entities", "Supports linked data"]}', 30, NULL, 20, 1),
(17, 8, 'Subject Headings & Classification', 'article', '{"body": "Learn to assign Library of Congress Subject Headings (LCSH) and Dewey Decimal Classification numbers. Understand the difference between controlled vocabulary and free-text.", "key_points": ["LCSH provides controlled vocabulary", "Dewey organizes by subject", "Use established headings when possible", "Check authority files"]}', 25, NULL, 20, 2),
(18, 8, 'Cataloging Quiz', 'quiz', '{"instructions": "Test your knowledge of MARC, RDA, and subject headings.", "passing_score": 75}', 20, NULL, 25, 3);

-- Module 9: Emergency Protocols
INSERT INTO lessons (id, module_id, title, lesson_type, content, estimated_minutes, sensory_notes, xp_reward, sort_order) VALUES
(19, 9, 'Fire & Evacuation Procedures', 'article', '{"body": "Know the evacuation routes, assembly points, and your role during a fire alarm. Review the locations of fire extinguishers and pull stations.", "key_points": ["Know two exit routes from every area", "Assembly point: back parking lot", "Never use elevators during fire", "Account for all patrons in your area"]}', 15, 'Contains images of fire and smoke.', 15, 1),
(20, 9, 'Severe Weather & Lockdown', 'article', '{"body": "Procedures for tornado warnings, flooding, and lockdown situations. Know the safe rooms and communication protocols.", "key_points": ["Tornado safe room: basement meeting room", "Lockdown: lock doors, lights off, stay low", "Listen for all-clear announcement", "Check on vulnerable patrons first"]}', 15, 'Discussion of emergency scenarios.', 15, 2);

-- Module 10: First Aid & AED
INSERT INTO lessons (id, module_id, title, lesson_type, content, estimated_minutes, sensory_notes, xp_reward, sort_order) VALUES
(21, 10, 'Basic First Aid', 'video', '{"video_url": "/media/lessons/first-aid-basics.mp4", "transcript": "This video covers basic first aid including treating cuts, burns, and allergic reactions. Learn what supplies are in the library first aid kit and where it is located.", "duration_seconds": 720}', 15, NULL, 15, 1),
(22, 10, 'AED Training', 'video', '{"video_url": "/media/lessons/aed-training.mp4", "transcript": "Learn to use the AED located near the main entrance. The device provides voice prompts. This video walks through the steps.", "duration_seconds": 480}', 10, NULL, 15, 2),
(23, 10, 'Emergency Response Quiz', 'quiz', '{"instructions": "Test your knowledge of emergency procedures, first aid, and AED use.", "passing_score": 80}', 10, NULL, 20, 3);

-- Module 11: Design Basics (3D Printing)
INSERT INTO lessons (id, module_id, title, lesson_type, content, estimated_minutes, sensory_notes, xp_reward, sort_order) VALUES
(24, 11, 'Introduction to Tinkercad', 'article', '{"body": "Tinkercad is a free, browser-based 3D modeling tool perfect for beginners. Learn to create an account, navigate the workspace, and combine basic shapes.", "key_points": ["Free at tinkercad.com", "Drag and drop shapes", "Group shapes to combine", "Hole shapes to cut away"]}', 20, NULL, 10, 1),
(25, 11, 'Your First 3D Model', 'lab', '{"instructions": "Follow along to create a simple keychain in Tinkercad. Export your model as an STL file when finished.", "lab_url": "/labs/tinkercad-keychain", "estimated_minutes": 25}', 25, NULL, 15, 2);

-- Module 12: Slicing & Printing
INSERT INTO lessons (id, module_id, title, lesson_type, content, estimated_minutes, sensory_notes, xp_reward, sort_order) VALUES
(26, 12, 'Using Cura Slicer', 'article', '{"body": "Cura converts your 3D model into instructions the printer can follow. Learn to import STL files, adjust print settings, and generate G-code.", "key_points": ["Import STL into Cura", "Layer height affects detail vs speed", "Infill percentage affects strength", "Always preview before printing"]}', 15, NULL, 10, 1),
(27, 12, 'Operating the Printer', 'video', '{"video_url": "/media/lessons/3d-printer-operation.mp4", "transcript": "Watch how to load filament, level the bed, start a print, and safely remove finished prints from the Ender 3 Pro.", "duration_seconds": 900}', 15, 'Printer produces mechanical sounds during operation.', 10, 2);

-- Module 13: Troubleshooting & Best Practices
INSERT INTO lessons (id, module_id, title, lesson_type, content, estimated_minutes, sensory_notes, xp_reward, sort_order) VALUES
(28, 13, 'Common Print Failures', 'article', '{"body": "Learn to identify and fix common 3D printing problems including stringing, warping, layer shifting, and adhesion failures.", "key_points": ["Stringing: increase retraction", "Warping: use brim and heated bed", "Layer shift: check belt tension", "Poor adhesion: level bed and clean surface"]}', 15, NULL, 10, 1),
(29, 13, 'Makerspace Etiquette & Safety', 'article', '{"body": "Rules for using the library makerspace safely and respectfully. Covers material costs, time limits, and prohibited items.", "key_points": ["15-cent per gram material cost", "2-hour maximum print time", "No weapons or inappropriate items", "Clean up your workspace"]}', 10, NULL, 10, 2);

-- ============================================================
-- ENROLLMENTS (15 enrollments, mix of staff and patrons)
-- ============================================================

INSERT INTO enrollments (id, user_id, course_id, enrolled_at, completed_at) VALUES
-- Patrons in Digital Literacy Basics
(1, 20, 1, '2026-01-15 10:00:00-05', '2026-02-28 14:30:00-05'),
(2, 25, 1, '2026-02-01 09:00:00-05', NULL),
(3, 30, 1, '2026-03-10 11:00:00-04', NULL),
-- Patron in Intro to 3D Printing
(4, 35, 5, '2026-02-20 13:00:00-05', '2026-04-01 16:00:00-04'),
(5, 40, 5, '2026-03-15 10:00:00-04', NULL),
-- Staff in Customer Service Excellence
(6, 5, 2, '2026-01-10 08:00:00-05', '2026-02-15 12:00:00-05'),
(7, 7, 2, '2026-01-10 08:00:00-05', '2026-03-01 10:00:00-05'),
(8, 10, 2, '2026-02-01 08:00:00-05', NULL),
-- Staff in Cataloging Fundamentals
(9, 6, 3, '2026-01-20 09:00:00-05', '2026-03-20 15:00:00-04'),
(10, 8, 3, '2026-02-10 09:00:00-05', NULL),
-- Staff in Library Safety & Emergency
(11, 5, 4, '2026-01-05 08:00:00-05', '2026-01-30 11:00:00-05'),
(12, 7, 4, '2026-01-05 08:00:00-05', '2026-02-01 09:00:00-05'),
(13, 9, 4, '2026-01-05 08:00:00-05', '2026-01-28 14:00:00-05'),
(14, 11, 4, '2026-02-01 08:00:00-05', NULL),
-- Patron also taking Customer Service (volunteer)
(15, 45, 2, '2026-03-01 10:00:00-05', NULL);

-- ============================================================
-- LESSON PROGRESS
-- ============================================================

-- User 20 completed Digital Literacy Basics (all 7 lessons)
INSERT INTO lesson_progress (id, user_id, lesson_id, status, quiz_score, started_at, completed_at) VALUES
(1, 20, 1, 'completed', NULL, '2026-01-15 10:00:00-05', '2026-01-15 10:20:00-05'),
(2, 20, 2, 'completed', NULL, '2026-01-16 09:00:00-05', '2026-01-16 09:25:00-05'),
(3, 20, 3, 'completed', NULL, '2026-01-18 14:00:00-05', '2026-01-18 14:12:00-05'),
(4, 20, 4, 'completed', NULL, '2026-01-22 10:00:00-05', '2026-01-22 10:18:00-05'),
(5, 20, 5, 'completed', NULL, '2026-01-25 11:00:00-05', '2026-01-25 11:25:00-05'),
(6, 20, 6, 'completed', NULL, '2026-02-01 09:00:00-05', '2026-02-01 09:22:00-05'),
(7, 20, 7, 'completed', NULL, '2026-02-28 14:00:00-05', '2026-02-28 14:18:00-05');

-- User 25 in progress on Digital Literacy (completed module 1, working on module 2)
INSERT INTO lesson_progress (id, user_id, lesson_id, status, quiz_score, scroll_position, started_at, completed_at) VALUES
(8, 25, 1, 'completed', NULL, NULL, '2026-02-01 09:00:00-05', '2026-02-01 09:18:00-05'),
(9, 25, 2, 'completed', NULL, NULL, '2026-02-03 10:00:00-05', '2026-02-03 10:22:00-05'),
(10, 25, 3, 'completed', NULL, NULL, '2026-02-05 14:00:00-05', '2026-02-05 14:10:00-05'),
(11, 25, 4, 'in_progress', NULL, 65.0, '2026-02-10 09:00:00-05', NULL);

-- User 5 completed Customer Service Excellence (all 6 lessons)
INSERT INTO lesson_progress (id, user_id, lesson_id, status, quiz_score, started_at, completed_at) VALUES
(12, 5, 8, 'completed', NULL, '2026-01-10 08:00:00-05', '2026-01-10 08:18:00-05'),
(13, 5, 9, 'completed', NULL, '2026-01-12 08:00:00-05', '2026-01-12 08:17:00-05'),
(14, 5, 10, 'completed', NULL, '2026-01-15 08:00:00-05', '2026-01-15 08:22:00-05'),
(15, 5, 11, 'completed', 90, '2026-01-17 08:00:00-05', '2026-01-17 08:15:00-05'),
(16, 5, 12, 'completed', NULL, '2026-01-20 08:00:00-05', '2026-01-20 08:22:00-05'),
(17, 5, 13, 'completed', NULL, '2026-02-15 11:30:00-05', '2026-02-15 11:48:00-05');

-- User 7 completed Customer Service Excellence
INSERT INTO lesson_progress (id, user_id, lesson_id, status, quiz_score, started_at, completed_at) VALUES
(18, 7, 8, 'completed', NULL, '2026-01-10 08:30:00-05', '2026-01-10 08:48:00-05'),
(19, 7, 9, 'completed', NULL, '2026-01-13 09:00:00-05', '2026-01-13 09:16:00-05'),
(20, 7, 10, 'completed', NULL, '2026-01-16 08:00:00-05', '2026-01-16 08:24:00-05'),
(21, 7, 11, 'completed', 85, '2026-01-20 08:00:00-05', '2026-01-20 08:17:00-05'),
(22, 7, 12, 'completed', NULL, '2026-01-24 09:00:00-05', '2026-01-24 09:21:00-05'),
(23, 7, 13, 'completed', NULL, '2026-03-01 09:30:00-05', '2026-03-01 09:47:00-05');

-- User 5 completed Library Safety & Emergency (all 5 lessons)
INSERT INTO lesson_progress (id, user_id, lesson_id, status, quiz_score, started_at, completed_at) VALUES
(24, 5, 19, 'completed', NULL, '2026-01-05 08:00:00-05', '2026-01-05 08:17:00-05'),
(25, 5, 20, 'completed', NULL, '2026-01-07 08:00:00-05', '2026-01-07 08:18:00-05'),
(26, 5, 21, 'completed', NULL, '2026-01-10 13:00:00-05', '2026-01-10 13:15:00-05'),
(27, 5, 22, 'completed', NULL, '2026-01-13 08:00:00-05', '2026-01-13 08:12:00-05'),
(28, 5, 23, 'completed', 95, '2026-01-30 10:30:00-05', '2026-01-30 10:42:00-05');

-- User 9 completed Library Safety & Emergency
INSERT INTO lesson_progress (id, user_id, lesson_id, status, quiz_score, started_at, completed_at) VALUES
(29, 9, 19, 'completed', NULL, '2026-01-05 09:00:00-05', '2026-01-05 09:16:00-05'),
(30, 9, 20, 'completed', NULL, '2026-01-08 08:00:00-05', '2026-01-08 08:16:00-05'),
(31, 9, 21, 'completed', NULL, '2026-01-12 14:00:00-05', '2026-01-12 14:14:00-05'),
(32, 9, 22, 'completed', NULL, '2026-01-15 08:00:00-05', '2026-01-15 08:11:00-05'),
(33, 9, 23, 'completed', 100, '2026-01-28 13:30:00-05', '2026-01-28 13:42:00-05');

-- User 6 completed Cataloging Fundamentals (all 5 lessons)
INSERT INTO lesson_progress (id, user_id, lesson_id, status, quiz_score, started_at, completed_at) VALUES
(34, 6, 14, 'completed', NULL, '2026-01-20 09:00:00-05', '2026-01-20 09:32:00-05'),
(35, 6, 15, 'completed', NULL, '2026-01-24 09:00:00-05', '2026-01-24 09:35:00-05'),
(36, 6, 16, 'completed', NULL, '2026-02-01 09:00:00-05', '2026-02-01 09:33:00-05'),
(37, 6, 17, 'completed', NULL, '2026-02-10 09:00:00-05', '2026-02-10 09:28:00-05'),
(38, 6, 18, 'completed', 88, '2026-03-20 14:30:00-04', '2026-03-20 14:52:00-04');

-- User 35 completed Intro to 3D Printing (all 6 lessons)
INSERT INTO lesson_progress (id, user_id, lesson_id, status, quiz_score, started_at, completed_at) VALUES
(39, 35, 24, 'completed', NULL, '2026-02-20 13:00:00-05', '2026-02-20 13:22:00-05'),
(40, 35, 25, 'completed', NULL, '2026-02-24 14:00:00-05', '2026-02-24 14:28:00-05'),
(41, 35, 26, 'completed', NULL, '2026-03-01 10:00:00-05', '2026-03-01 10:17:00-05'),
(42, 35, 27, 'completed', NULL, '2026-03-05 13:00:00-05', '2026-03-05 13:16:00-05'),
(43, 35, 28, 'completed', NULL, '2026-03-15 14:00:00-04', '2026-03-15 14:17:00-04'),
(44, 35, 29, 'completed', NULL, '2026-04-01 15:30:00-04', '2026-04-01 15:42:00-04');

-- User 10 in progress on Customer Service (partway through)
INSERT INTO lesson_progress (id, user_id, lesson_id, status, quiz_score, scroll_position, started_at, completed_at) VALUES
(45, 10, 8, 'completed', NULL, NULL, '2026-02-01 08:00:00-05', '2026-02-01 08:16:00-05'),
(46, 10, 9, 'in_progress', NULL, 40.0, '2026-02-05 08:00:00-05', NULL);

-- User 11 in progress on Library Safety (started first module)
INSERT INTO lesson_progress (id, user_id, lesson_id, status, started_at, completed_at) VALUES
(47, 11, 19, 'completed', '2026-02-01 08:00:00-05', '2026-02-01 08:18:00-05'),
(48, 11, 20, 'in_progress', '2026-02-05 09:00:00-05', NULL);

-- ============================================================
-- CERTIFICATES (course completion certificates)
-- ============================================================

INSERT INTO certificates (id, user_id, course_id, certificate_number, issued_at) VALUES
(1, 20, 1, 'CERT-DLB-2026-0001', '2026-02-28 14:30:00-05'),
(2, 5, 2, 'CERT-CSE-2026-0001', '2026-02-15 12:00:00-05'),
(3, 7, 2, 'CERT-CSE-2026-0002', '2026-03-01 10:00:00-05'),
(4, 5, 4, 'CERT-LSE-2026-0001', '2026-01-30 11:00:00-05'),
(5, 7, 4, 'CERT-LSE-2026-0002', '2026-02-01 09:00:00-05'),
(6, 9, 4, 'CERT-LSE-2026-0003', '2026-01-28 14:00:00-05'),
(7, 6, 3, 'CERT-CAT-2026-0001', '2026-03-20 15:00:00-04'),
(8, 35, 5, 'CERT-3DP-2026-0001', '2026-04-01 16:00:00-04');

-- ============================================================
-- CERTIFICATE TEMPLATES
-- ============================================================

INSERT INTO certificate_templates (id, name, description, title_text, congratulations_text, recognition_text, background_color, accent_color, border_style, include_logo, include_seal, is_active, is_default, created_by_id) VALUES
(1, 'Staff Training Completion', 'Standard template for staff professional development courses.', 'Certificate of Completion', 'Congratulations on completing this professional development course!', 'This certificate recognizes the successful completion of required staff training at Little Schitt Creek Public Library.', '#FFFFFF', '#1B4D3E', 'double', true, true, true, true, 1),
(2, 'Patron Achievement', 'Template for patron learning achievements and course completions.', 'Certificate of Achievement', 'Great job completing this learning course!', 'This certificate recognizes your dedication to lifelong learning at Little Schitt Creek Public Library.', '#FFFFF0', '#2E5090', 'ornate', true, false, true, false, 1);

-- ============================================================
-- COMPLETION CERTIFICATES (reading program style -- tied to reading_programs)
-- Uses program_id FK to reading_programs. Existing programs: IDs 1-3.
-- ============================================================

INSERT INTO completion_certificates (id, certificate_code, user_id, program_id, template_id, completion_date, reading_goal_achieved, reading_goal_target, is_verified, verified_by_id, verified_at, notes) VALUES
(1, 'RC-2026-SPRING-0001', 20, 1, 2, '2026-03-15', 12, 10, true, 2, '2026-03-16 09:00:00-04', 'Exceeded reading goal by 2 books.'),
(2, 'RC-2026-SPRING-0002', 25, 1, 2, '2026-03-20', 10, 10, true, 2, '2026-03-21 10:00:00-04', NULL),
(3, 'RC-2026-SPRING-0003', 30, 1, 2, '2026-04-01', 11, 10, true, 3, '2026-04-02 09:00:00-04', NULL),
(4, 'RC-2026-WINTER-0001', 35, 2, 2, '2026-02-28', 8, 5, true, 2, '2026-03-01 09:00:00-05', 'Also completed 3D printing course.'),
(5, 'RC-2026-WINTER-0002', 40, 2, 2, '2026-03-10', 5, 5, false, NULL, NULL, 'Pending verification.');

-- ============================================================
-- LEARNING BADGES
-- ============================================================

INSERT INTO learning_badges (id, name, description, badge_type, rarity, icon_url, color_hex, criteria, xp_value, is_active, is_secret, max_awards, current_awards, category) VALUES
(1, 'Bookworm', 'Awarded for completing your first learning course.', 'achievement', 'common', '/media/badges/bookworm.svg', '#4CAF50', '{"type": "course_completion", "count": 1}', 50, true, false, NULL, 6, 'learning'),
(2, 'Tech Savvy', 'Awarded for completing a technology-related course.', 'skill', 'uncommon', '/media/badges/tech-savvy.svg', '#2196F3', '{"type": "course_completion", "course_tags": ["technology", "digital_literacy"]}', 75, true, false, NULL, 2, 'technology'),
(3, 'Safety Star', 'Awarded for completing Library Safety & Emergency Procedures with a passing quiz score.', 'achievement', 'uncommon', '/media/badges/safety-star.svg', '#FF9800', '{"type": "course_completion", "course_id": 4, "min_quiz_score": 80}', 100, true, false, NULL, 3, 'safety'),
(4, 'Quick Learner', 'Awarded for completing any course in under 30 days from enrollment.', 'special', 'rare', '/media/badges/quick-learner.svg', '#9C27B0', '{"type": "fast_completion", "max_days": 30}', 150, true, false, NULL, 4, 'learning');

-- ============================================================
-- LEARNING USER BADGES
-- ============================================================

INSERT INTO learning_user_badges (id, user_id, badge_id, earned_at, earned_for, context_data, is_showcased, showcase_order) VALUES
-- User 20 earned Bookworm (completed Digital Literacy) and Tech Savvy
(1, 20, 1, '2026-02-28 14:30:00-05', 'Completed Digital Literacy Basics', '{"course_id": 1}', true, 1),
(2, 20, 2, '2026-02-28 14:30:00-05', 'Completed a technology course', '{"course_id": 1}', true, 2),
-- User 5 earned Bookworm, Safety Star, Quick Learner
(3, 5, 1, '2026-01-30 11:00:00-05', 'Completed Library Safety & Emergency Procedures', '{"course_id": 4}', false, NULL),
(4, 5, 3, '2026-01-30 11:00:00-05', 'Passed safety quiz with 95%', '{"course_id": 4, "quiz_score": 95}', true, 1),
(5, 5, 4, '2026-01-30 11:00:00-05', 'Completed safety course in 25 days', '{"course_id": 4, "days_to_complete": 25}', false, NULL),
-- User 9 earned Bookworm, Safety Star, Quick Learner
(6, 9, 1, '2026-01-28 14:00:00-05', 'Completed Library Safety & Emergency Procedures', '{"course_id": 4}', false, NULL),
(7, 9, 3, '2026-01-28 14:00:00-05', 'Passed safety quiz with 100%', '{"course_id": 4, "quiz_score": 100}', true, 1),
(8, 9, 4, '2026-01-28 14:00:00-05', 'Completed safety course in 23 days', '{"course_id": 4, "days_to_complete": 23}', false, NULL),
-- User 7 earned Bookworm, Quick Learner
(9, 7, 1, '2026-02-01 09:00:00-05', 'Completed Library Safety & Emergency Procedures', '{"course_id": 4}', false, NULL),
(10, 7, 4, '2026-02-01 09:00:00-05', 'Completed safety course in 27 days', '{"course_id": 4, "days_to_complete": 27}', false, NULL),
-- User 35 earned Bookworm, Tech Savvy
(11, 35, 1, '2026-04-01 16:00:00-04', 'Completed Intro to 3D Printing', '{"course_id": 5}', true, 1),
(12, 35, 2, '2026-04-01 16:00:00-04', 'Completed a technology course', '{"course_id": 5}', true, 2),
-- User 6 earned Bookworm
(13, 6, 1, '2026-03-20 15:00:00-04', 'Completed Cataloging Fundamentals', '{"course_id": 3}', true, 1);

COMMIT;
