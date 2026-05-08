-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- 37_patron_engagement.sql
-- Demo seed: patron notes, messages, groups, tags, purchase requests,
--            joy jar, impact stories/metrics, household links, book challenges
-- Depends on: 02_users.sql (staff 1-15, patrons 16-210),
--             09_outreach.sql (outreach_partners, partner_organizations)

BEGIN;

-- Reset sequences
ALTER SEQUENCE patron_notes_id_seq RESTART WITH 1;
ALTER SEQUENCE patron_messages_id_seq RESTART WITH 1;
ALTER SEQUENCE patron_groups_id_seq RESTART WITH 1;
ALTER SEQUENCE patron_group_members_id_seq RESTART WITH 1;
ALTER SEQUENCE patron_tags_definitions_id_seq RESTART WITH 1;
ALTER SEQUENCE patron_tags_id_seq RESTART WITH 1;
ALTER SEQUENCE patron_purchase_requests_id_seq RESTART WITH 1;
ALTER SEQUENCE joy_jar_entries_id_seq RESTART WITH 1;
ALTER SEQUENCE impact_stories_id_seq RESTART WITH 1;
ALTER SEQUENCE partner_impact_reports_id_seq RESTART WITH 1;
ALTER SEQUENCE impact_metrics_id_seq RESTART WITH 1;
ALTER SEQUENCE household_links_id_seq RESTART WITH 1;
ALTER SEQUENCE book_challenges_id_seq RESTART WITH 1;
ALTER SEQUENCE book_challenge_notes_id_seq RESTART WITH 1;

-- Clean existing data (children first)
DELETE FROM book_challenge_notes;
DELETE FROM book_challenges;
DELETE FROM impact_metrics;
DELETE FROM partner_impact_reports;
DELETE FROM impact_stories;
DELETE FROM joy_jar_entries;
DELETE FROM patron_purchase_requests;
DELETE FROM patron_tags;
DELETE FROM patron_tags_definitions;
DELETE FROM patron_group_members;
DELETE FROM patron_groups;
DELETE FROM patron_messages;
DELETE FROM patron_notes;
DELETE FROM household_links;


-- ============================================================================
-- PATRON NOTES (8)
-- ============================================================================

INSERT INTO patron_notes (
    id, patron_id, author_id, category, content, priority,
    is_branch_shared, visible_to_branch_ids, created_at, updated_at,
    is_deleted
) VALUES
(1, 24, 2, 'accommodation_needs'::notecategory,
 'Dorothy uses a walker and prefers to have holds placed on the counter near the front entrance rather than the hold shelf in the back.',
 'high'::notepriority, true, NULL,
 '2025-11-15 09:30:00-05', '2025-11-15 09:30:00-05', false),

(2, 16, 5, 'patron_preference'::notecategory,
 'Margaret strongly prefers large print editions. If LP is unavailable, she would rather wait for ILL than take regular print.',
 'normal'::notepriority, true, NULL,
 '2025-12-02 14:15:00-05', '2025-12-02 14:15:00-05', false),

(3, 22, 2, 'accommodation_needs'::notecategory,
 'Susan is visually impaired and uses a screen reader at home. Please offer to read any printed forms aloud when she visits.',
 'high'::notepriority, true, NULL,
 '2026-01-08 10:00:00-05', '2026-01-08 10:00:00-05', false),

(4, 30, 9, 'patron_preference'::notecategory,
 'Lucas is homeschooling his kids and likes a heads-up when new nonfiction arrives in science and history for middle-grade readers.',
 'normal'::notepriority, false, NULL,
 '2026-01-20 11:30:00-05', '2026-01-20 11:30:00-05', false),

(5, 70, 1, 'follow_up'::notecategory,
 'John mentioned interest in volunteering for the summer reading program. Follow up in May.',
 'normal'::notepriority, false, NULL,
 '2026-02-14 15:45:00-05', '2026-02-14 15:45:00-05', false),

(6, 50, 7, 'general'::notecategory,
 'Daniel is preparing for the GED. He has been using the study room Tuesdays and Thursdays. Remind him about the free practice tests on Ohio Means Jobs.',
 'normal'::notepriority, true, NULL,
 '2026-02-28 09:00:00-05', '2026-02-28 09:00:00-05', false),

(7, 100, 4, 'patron_preference'::notecategory,
 'Robert prefers audiobooks on CD rather than Libby. He does not have a smartphone.',
 'low'::notepriority, true, NULL,
 '2026-03-05 13:20:00-05', '2026-03-05 13:20:00-05', false),

(8, 35, 2, 'accommodation_needs'::notecategory,
 'Mia has requested quiet notification when holds arrive -- no phone calls, email only. She works nights and sleeps during the day.',
 'normal'::notepriority, true, NULL,
 '2026-03-12 10:45:00-05', '2026-03-12 10:45:00-05', false);

SELECT setval('patron_notes_id_seq', 8);


-- ============================================================================
-- PATRON MESSAGES (6)
-- ============================================================================

INSERT INTO patron_messages (
    id, patron_id, sender_id, message_type, channel, subject, body,
    recipient_email, recipient_phone, sent_at, delivered, delivery_error
) VALUES
(1, 20, 2, 'hold_ready'::messagetype, 'email'::messagechannel,
 'Your hold is ready for pickup',
 'Hi Linda, your hold on "The Midnight Library" is ready at the Main Library. We will hold it for 7 days. See you soon!',
 'linda.martinez@email.com', NULL,
 '2026-03-15 08:00:00-05', true, NULL),

(2, 25, 7, 'overdue_notice'::messagetype, 'email'::messagechannel,
 'Friendly reminder: items overdue',
 'Hi Charles, just a quick heads-up that 2 items are a few days past due. No worries -- we do not charge fines. Swing by when you can!',
 'charles.reed@email.com', NULL,
 '2026-03-18 08:00:00-05', true, NULL),

(3, 211, 9, 'welcome_new_patron'::messagetype, 'email'::messagechannel,
 'Welcome to the library, Emma!',
 'Hi Emma, welcome to the Little Schitt Creek Public Library! Your new library card is all set. Ask us anything -- we love helping people find their next great read.',
 'hoffman.family@email.com', NULL,
 '2026-01-10 10:30:00-05', true, NULL),

(4, 50, 1, 'custom'::messagetype, 'email'::messagechannel,
 'GED study resources update',
 'Hi Daniel, we just added new GED prep materials to our collection. Stop by the reference desk and we can walk you through what is available. Rooting for you!',
 'daniel.sanchez@email.com', NULL,
 '2026-03-01 14:00:00-05', true, NULL),

(5, 16, 5, 'hold_ready'::messagetype, 'sms'::messagechannel,
 'Hold ready at Main Library',
 'LSCPL: Margaret, your large print hold is ready at the front desk. -Janet',
 NULL, '740-555-0216',
 '2026-03-20 09:15:00-05', true, NULL),

(6, 60, 2, 'overdue_notice'::messagetype, 'email'::messagechannel,
 'Overdue items on your account',
 'Hi Oliver, you have an item that is about 2 weeks overdue. If you have lost it, just let us know and we can work something out. No stress!',
 'oliver.scott@email.com', NULL,
 '2026-03-22 08:00:00-05', false, 'mailbox full');

SELECT setval('patron_messages_id_seq', 6);


-- ============================================================================
-- PATRON GROUPS (4)
-- ============================================================================

INSERT INTO patron_groups (
    id, name, description, is_active, created_by_id, allow_self_join, max_members
) VALUES
(1, 'Seniors',
 'Patrons 60 and older. Used for senior programming outreach and large print notifications.',
 true, 1, false, NULL),

(2, 'Teens',
 'Patrons ages 13-18. Used for teen advisory board, YA events, and volunteer hour tracking.',
 true, 10, true, NULL),

(3, 'Homeschool Families',
 'Families who homeschool. Receive curriculum-aligned reading lists and early access to educational program registration.',
 true, 9, true, 50),

(4, 'Book Club Members',
 'Active members of any library-sponsored book club. Used for book club hold coordination.',
 true, 2, false, NULL);

SELECT setval('patron_groups_id_seq', 4);


-- ============================================================================
-- PATRON GROUP MEMBERS (~12)
-- ============================================================================

INSERT INTO patron_group_members (
    id, group_id, patron_id, joined_at, added_by_id, role, notes
) VALUES
-- Seniors
(1, 1, 16, '2025-10-01 10:00:00-05', 2, 'member', NULL),
(2, 1, 24, '2025-10-01 10:05:00-05', 2, 'member', 'Mobility accommodation noted'),
(3, 1, 100, '2025-11-15 14:00:00-05', 5, 'member', 'Prefers audiobook CDs'),

-- Teens
(4, 2, 110, '2026-01-05 15:30:00-05', 10, 'member', 'Teen Advisory Board'),
(5, 2, 112, '2026-01-05 15:35:00-05', 10, 'member', 'Teen Advisory Board'),
(6, 2, 114, '2026-01-12 16:00:00-05', 10, 'member', NULL),

-- Homeschool Families
(7, 3, 30, '2025-09-15 09:00:00-05', 9, 'member', 'Three kids, grades 2-6'),
(8, 3, 33, '2025-09-20 10:30:00-05', 9, 'member', 'Two kids, K and 3rd'),
(9, 3, 40, '2026-01-08 11:00:00-05', 9, 'member', NULL),

-- Book Club Members
(10, 4, 20, '2025-10-01 14:00:00-05', 2, 'member', 'Monday evening group'),
(11, 4, 25, '2025-10-01 14:05:00-05', 2, 'member', 'Monday evening group'),
(12, 4, 65, '2026-02-01 10:00:00-05', 2, 'member', 'Thursday afternoon group');

SELECT setval('patron_group_members_id_seq', 12);


-- ============================================================================
-- PATRON TAGS DEFINITIONS (6)
-- ============================================================================

INSERT INTO patron_tags_definitions (
    id, name, color, description, is_custom, is_active, created_by_id
) VALUES
(1, 'Large Print Reader', '#2196F3',
 'Patron prefers or requires large print materials',
 false, true, 1),

(2, 'Audiobook Fan', '#9C27B0',
 'Patron regularly checks out audiobooks in any format',
 false, true, 1),

(3, 'Genealogy Researcher', '#795548',
 'Patron actively uses genealogy resources and databases',
 false, true, 1),

(4, 'ESL Learner', '#FF9800',
 'Patron is learning English as a second language',
 false, true, 1),

(5, 'Homebound', '#F44336',
 'Patron receives homebound delivery service',
 false, true, 1),

(6, 'New Patron', '#4CAF50',
 'Recently registered patron, may need extra orientation',
 false, true, 1);

SELECT setval('patron_tags_definitions_id_seq', 6);


-- ============================================================================
-- PATRON TAGS (~15)
-- ============================================================================

INSERT INTO patron_tags (
    id, patron_id, tag_id, assigned_at, assigned_by_id, notes
) VALUES
-- Large Print Reader
(1, 16, 1, '2025-11-01 09:00:00-05', 5, 'Strong preference, noted on account'),
(2, 24, 1, '2025-11-15 09:30:00-05', 2, NULL),
(3, 22, 1, '2026-01-08 10:05:00-05', 2, 'Visually impaired'),

-- Audiobook Fan
(4, 100, 2, '2025-12-01 14:00:00-05', 4, 'CD format only'),
(5, 35, 2, '2026-01-15 11:00:00-05', 7, 'Uses Libby'),
(6, 70, 2, '2026-02-10 10:30:00-05', 5, NULL),

-- Genealogy Researcher
(7, 19, 3, '2025-10-20 13:00:00-05', 3, 'Working on Kowalski family history, eastern Ohio'),
(8, 66, 3, '2026-01-25 15:00:00-05', 3, 'DAR member, researching Adams line'),

-- ESL Learner
(9, 22, 4, '2026-01-08 10:10:00-05', 2, 'Native Farsi speaker'),
(10, 203, 4, '2026-02-01 09:00:00-05', 9, 'Native Japanese speaker, strong reader'),

-- Homebound
(11, 17, 5, '2025-11-10 10:00:00-05', 5, 'Tuesday delivery route'),
(12, 24, 5, '2026-03-01 09:00:00-05', 2, 'Temporary -- recovering from hip surgery'),

-- New Patron
(13, 211, 6, '2026-01-10 10:30:00-05', 9, 'Emma Hoffman, age 8'),
(14, 212, 6, '2026-01-10 10:35:00-05', 9, 'Tyler Hoffman, age 11'),
(15, 205, 6, '2026-02-15 14:00:00-05', 2, 'Just moved to town');

SELECT setval('patron_tags_id_seq', 15);


-- ============================================================================
-- PATRON PURCHASE REQUESTS (5)
-- ============================================================================

INSERT INTO patron_purchase_requests (
    id, patron_id, title, author, isbn, material_type, publisher,
    publication_year, patron_notes, status, reviewed_by_id, reviewed_at,
    staff_notes, decline_reason, duplicate_of_catalog_id,
    duplicate_check_done, review_source_rating, review_source_data,
    review_source_checked, purchase_order_id, ordered_notified,
    received_notified, created_at, updated_at
) VALUES
(1, 20, 'Intermezzo', 'Sally Rooney', '978-0374602635', 'book',
 'Farrar, Straus and Giroux', 2024,
 'Our book club wants to read this. Could we get a couple copies?',
 'approved', 1, '2026-02-20 10:00:00-05',
 'High demand title. Ordering 2 copies plus 1 LP.',
 NULL, NULL, true, 4.2, NULL, true, NULL, false, false,
 '2026-02-18 14:30:00-05', '2026-02-20 10:00:00-05'),

(2, 30, 'The Atlas of World History', 'DK Publishing', '978-0744060218', 'book',
 'DK', 2023,
 'Would be great for homeschool families. My kids loved the DK Eyewitness books.',
 'approved', 9, '2026-03-05 09:00:00-05',
 'Good fit for juvenile nonfiction. Checking if we can get a library binding.',
 NULL, NULL, true, NULL, NULL, false, NULL, false, false,
 '2026-03-01 10:15:00-05', '2026-03-05 09:00:00-05'),

(3, 65, 'James', 'Percival Everett', '978-0385550369', 'book',
 'Doubleday', 2024,
 'Heard great things about this. Would love to read it for book club.',
 'approved', 1, '2026-03-10 14:00:00-05',
 'Won the Pulitzer. Definitely ordering.',
 NULL, NULL, true, 4.5, NULL, true, NULL, true, false,
 '2026-03-08 11:00:00-05', '2026-03-10 14:00:00-05'),

(4, 110, 'House of Flame and Shadow', 'Sarah J. Maas', '978-1635574104', 'book',
 'Bloomsbury', 2024,
 'All my friends have read it. Please get it!',
 'pending', NULL, NULL,
 NULL, NULL, NULL, false, NULL, NULL, false, NULL, false, false,
 '2026-03-22 15:30:00-05', '2026-03-22 15:30:00-05'),

(5, 50, 'GED Test Prep 2025-2026', 'Kaplan', '978-1506290423', 'book',
 'Kaplan Publishing', 2024,
 'The one we have is a couple years old. Could use the newest edition.',
 'approved', 1, '2026-03-15 09:00:00-05',
 'Current edition is 2023. Updated version will help. Ordering.',
 NULL, NULL, true, NULL, NULL, false, NULL, true, false,
 '2026-03-12 09:45:00-05', '2026-03-15 09:00:00-05');

SELECT setval('patron_purchase_requests_id_seq', 5);


-- ============================================================================
-- JOY JAR ENTRIES (8)
-- ============================================================================

INSERT INTO joy_jar_entries (
    id, organization_id, user_id, entry_text, is_anonymous, mood, created_at
) VALUES
(1, 1, 9,
 'A little girl got her very first library card today. She held it up and said, "This is the most important card in the whole world." Her mom teared up. I teared up. We all teared up.',
 false, 'heartwarming'::moodtype, '2026-01-15 16:00:00-05'),

(2, 1, 2,
 'Mr. Schneider found his great-grandmother in the 1900 census today after searching for two years. He actually whooped in the genealogy room. Everyone clapped.',
 false, 'delightful'::moodtype, '2026-01-28 14:30:00-05'),

(3, 1, 7,
 'A patron returned a book 11 years overdue with a handwritten apology note and a plate of homemade cookies. The note said, "I am so sorry. It was under the couch the whole time."',
 false, 'funny'::moodtype, '2026-02-05 10:00:00-05'),

(4, 1, 10,
 'One of our teen regulars who barely spoke when she first started coming in gave a presentation at Teen Advisory Board tonight. She was confident and funny. This is why we do this work.',
 false, 'inspiring'::moodtype, '2026-02-18 19:30:00-05'),

(5, 1, NULL,
 'Thank you for the quiet study room. I passed my GED because of this library.',
 true, 'grateful'::moodtype, '2026-03-01 12:00:00-05'),

(6, 1, 5,
 'Delivered books to Mrs. Schneider on the homebound route. She had set out tea and cookies and asked me to stay for a visit. Best part of my week.',
 false, 'heartwarming'::moodtype, '2026-03-08 15:45:00-05'),

(7, 1, 9,
 'A dad brought in his three homeschool kids and they each checked out the maximum 50 items. He said the library is the best part of their curriculum. 150 items out the door!',
 false, 'delightful'::moodtype, '2026-03-15 11:00:00-05'),

(8, 1, 1,
 'Board member stopped by unannounced during storytime. Saw 30 kids packed into the children''s area, all completely engaged. She said, "I will never question the programming budget again."',
 false, 'inspiring'::moodtype, '2026-03-22 10:30:00-05');

SELECT setval('joy_jar_entries_id_seq', 8);


-- ============================================================================
-- IMPACT STORIES (4)
-- ============================================================================

INSERT INTO impact_stories (
    id, title, summary, full_story, author_name, author_email,
    author_role, submitted_date, status, publication_date,
    featured_on_website, featured_on_social_media, language, themes,
    related_program, partner_organization_id, immigrant_experience_years,
    photo_url, video_url, consent_to_publish, consent_to_attribute,
    reach_count, reviewer_name, review_date, review_notes,
    custom_metadata, created_at, updated_at
) VALUES
(1, 'From GED to Community College',
 'A patron used library resources to earn his GED and enroll in community college.',
 'Daniel started coming to the library two years ago, looking for a quiet place to study. He had dropped out of high school and was working two part-time jobs. Staff connected him with GED prep materials, free practice tests through Ohio Means Jobs, and a dedicated study room slot on Tuesdays and Thursdays. After months of consistent work, he passed all four sections of the GED. Last month he enrolled at Zane State College. He told us the library was the only place that felt like it was rooting for him.',
 'Marlene Weldon', NULL, 'Library Director',
 '2026-03-15', 'published'::impactstorystatus, '2026-03-20',
 true, true, 'English',
 ARRAY['education', 'workforce_development', 'equity'],
 'GED Study Support', NULL, NULL,
 NULL, NULL, true, false,
 450, 'Stevie Leigh', '2026-03-18', 'Strong story. Patron gave verbal consent.',
 NULL, '2026-03-15 10:00:00-05', '2026-03-20 09:00:00-05'),

(2, 'Homebound Service Keeps Seniors Connected',
 'Weekly book deliveries provide vital social connection for isolated seniors.',
 'When Robert Schneider broke his hip last fall, he thought he would have to give up reading until he recovered. Janet from the library showed up at his door with a bag of large print mysteries and a smile. That weekly visit became the highlight of his week. "She does not just bring books," Robert says. "She brings the outside world." The homebound delivery program now serves 12 households across the township, and for some of those patrons, the library volunteer is the only person they see all week.',
 'Janet Ruiz', NULL, 'Circulation Manager',
 '2026-02-20', 'published'::impactstorystatus, '2026-02-28',
 true, false, 'English',
 ARRAY['seniors', 'outreach', 'social_connection'],
 'Homebound Delivery Service', NULL, NULL,
 NULL, NULL, true, true,
 200, 'Marlene Weldon', '2026-02-25', 'Great for annual report.',
 NULL, '2026-02-20 14:00:00-05', '2026-02-28 10:00:00-05'),

(3, 'Teen Advisory Board Builds Leaders',
 'Teens gain confidence and leadership skills through library program.',
 'The Teen Advisory Board started small -- just four kids who wanted more say in what the library offered. Two years later, TAB has 15 members who plan events, curate displays, and mentor younger patrons. Marcus Jackson, our teen services coordinator, says the transformation is remarkable. "These kids come in shy and leave as leaders. They learn to run meetings, manage budgets, and advocate for their peers." One TAB member, who struggled with social anxiety, recently gave a public presentation to the library board requesting funding for a teen gaming night. The board approved it unanimously.',
 'Marcus Jackson', NULL, 'Teen Services',
 '2026-03-01', 'reviewed'::impactstorystatus, NULL,
 false, false, 'English',
 ARRAY['youth', 'leadership', 'community_building'],
 'Teen Advisory Board', NULL, NULL,
 NULL, NULL, true, false,
 NULL, 'Marlene Weldon', '2026-03-10', 'Good draft. Needs one more patron quote before publishing.',
 NULL, '2026-03-01 11:00:00-05', '2026-03-10 14:00:00-05'),

(4, 'New Americans Find a Home at the Library',
 'ESL programs and welcoming staff help immigrant families settle into the community.',
 'When the Abadi family arrived in Little Schitt Creek from Iran, Susan did not speak much English. The library became her classroom and her community center. Staff helped her navigate online forms, find ESL conversation groups at the senior center, and get library cards for her children. Eighteen months later, Susan volunteers at the library one afternoon a week, helping other newcomers feel welcome the way she was welcomed. "The library did not just give me books," she says. "It gave me a place to belong."',
 'Stevie Leigh', NULL, 'Assistant Director',
 '2026-01-15', 'draft'::impactstorystatus, NULL,
 false, false, 'English',
 ARRAY['immigration', 'esl', 'community', 'equity'],
 'ESL Support Services', 3, 2,
 NULL, NULL, false, false,
 NULL, NULL, NULL, 'Awaiting patron consent to publish.',
 NULL, '2026-01-15 09:00:00-05', '2026-01-15 09:00:00-05');

SELECT setval('impact_stories_id_seq', 4);


-- ============================================================================
-- PARTNER IMPACT REPORTS (2 -- needed as FK for impact_metrics)
-- ============================================================================

INSERT INTO partner_impact_reports (
    id, partner_id, reporting_period_start, reporting_period_end,
    programs_delivered, program_sessions, total_participants,
    unique_people_served, impact_summary, created_by_id
) VALUES
(1, 1, '2026-01-01', '2026-03-31', 8, 24, 340, 185,
 'Strong Q1 partnership with the elementary school. After-school homework help and storytime visits well attended.',
 1),
(2, 3, '2026-01-01', '2026-03-31', 4, 16, 120, 45,
 'Senior center programming continues to grow. Large print book club and tech help sessions are most popular.',
 1);

SELECT setval('partner_impact_reports_id_seq', 2);


-- ============================================================================
-- IMPACT METRICS (6)
-- ============================================================================

INSERT INTO impact_metrics (
    id, report_id, metric_type, metric_name, target_value, actual_value,
    unit, notes, data_source
) VALUES
(1, 1, 'participants_served'::impactmetrictype,
 'After-school homework help attendance', 200, 215,
 'students', 'Exceeded target by 8 percent', 'program_attendance_log'),

(2, 1, 'events_hosted'::impactmetrictype,
 'Storytime visits to elementary classrooms', 12, 10,
 'visits', 'Two visits rescheduled due to snow days', 'event_calendar'),

(3, 1, 'resources_shared'::impactmetrictype,
 'Books distributed through classroom libraries', 500, 478,
 'items', 'Weeded collection items in good condition donated to classrooms', 'inventory_system'),

(4, 2, 'participants_served'::impactmetrictype,
 'Senior center program participants', 100, 120,
 'attendees', 'Large print book club driving growth', 'program_attendance_log'),

(5, 2, 'hours_contributed'::impactmetrictype,
 'Staff hours at senior center', 40, 48,
 'hours', 'Extra hours for tech help demand', 'staff_timesheets'),

(6, 2, 'community_reach'::impactmetrictype,
 'Homebound patrons served via senior center referrals', 8, 12,
 'households', 'Word of mouth growing the program', 'homebound_delivery_log');

SELECT setval('impact_metrics_id_seq', 6);


-- ============================================================================
-- HOUSEHOLD LINKS (5)
-- ============================================================================

INSERT INTO household_links (
    id, requester_id, target_parent_id, status, decline_reason, message,
    created_at, updated_at
) VALUES
(1, 211, 16, 'approved'::householdlinkstatus, NULL,
 'Emma is my daughter. She just got her first card!',
 '2026-01-10 10:30:00-05', '2026-01-10 10:45:00-05'),

(2, 212, 16, 'approved'::householdlinkstatus, NULL,
 'Tyler is my son.',
 '2026-01-10 10:35:00-05', '2026-01-10 10:45:00-05'),

(3, 200, 30, 'approved'::householdlinkstatus, NULL,
 'Cole is one of my homeschool kids.',
 '2025-09-20 11:00:00-05', '2025-09-20 11:15:00-05'),

(4, 201, 30, 'approved'::householdlinkstatus, NULL,
 'Brielle is my daughter.',
 '2025-09-20 11:05:00-05', '2025-09-20 11:15:00-05'),

(5, 204, 33, 'pending'::householdlinkstatus, NULL,
 'Silas is my child. Would like to link our accounts.',
 '2026-03-20 14:00:00-05', '2026-03-20 14:00:00-05');

SELECT setval('household_links_id_seq', 5);


-- ============================================================================
-- BOOK CHALLENGES (3)
-- ============================================================================

INSERT INTO book_challenges (
    id, catalog_item_id, title, author, isbn, status, primary_reason,
    additional_reasons, challenger_complaint, challenger_name,
    challenger_is_patron, challenger_contact, date_received, date_resolved,
    outcome, resolution_summary, committee_notes, is_public, public_title,
    public_summary, lessons_learned, assigned_staff_id, resolved_by_id,
    created_at, updated_at
) VALUES
(1, NULL, 'Gender Queer: A Memoir', 'Maia Kobabe', '978-1549304002',
 'resolved_retained'::challengestatus, 'lgbtq_content'::challengereason,
 'Challenger also cited sexual content and age appropriateness.',
 'This book contains graphic sexual imagery and should not be available to minors in a public library.',
 'Anonymous', true, NULL,
 '2025-10-15 09:00:00-05', '2025-12-10 14:00:00-05',
 'retained'::challengeoutcome,
 'The reconsideration committee reviewed the title against the collection development policy. The book is shelved in the adult graphic novel section and is not part of the juvenile or YA collection. The committee voted unanimously to retain the title.',
 'Committee reviewed ALA Office for Intellectual Freedom guidance. Title is age-appropriately shelved. No changes warranted.',
 true, 'Graphic Novel Challenge -- Retained',
 'A patron challenged a graphic memoir in the adult collection. After review, the committee retained the title in its current location.',
 'Strengthen signage distinguishing adult and YA graphic novel sections.',
 1, 1,
 '2025-10-15 09:00:00-05', '2025-12-10 14:00:00-05'),

(2, NULL, 'Stamped: Racism, Antiracism, and You', 'Jason Reynolds and Ibram X. Kendi', '978-0316453691',
 'resolved_retained'::challengestatus, 'political_viewpoint'::challengereason,
 NULL,
 'This book pushes a one-sided political agenda and should not be in the teen section.',
 'Dave Millard', false, 'dmillard@email.com',
 '2026-01-20 10:30:00-05', '2026-03-05 14:00:00-05',
 'retained'::challengeoutcome,
 'The committee reviewed the title and found it meets collection development criteria for the YA nonfiction section. Multiple professional review sources gave positive reviews. The title provides a perspective relevant to the collection and represents viewpoint diversity.',
 'Challenger is not a library patron. Board policy allows non-patron challenges but they receive the same review process. Three committee members reviewed. Unanimous retain.',
 true, 'YA Nonfiction Challenge -- Retained',
 'A community member challenged a YA nonfiction title. After committee review, the title was retained.',
 'Consider adding a public FAQ about the reconsideration process to reduce confusion.',
 1, 1,
 '2026-01-20 10:30:00-05', '2026-03-05 14:00:00-05'),

(3, NULL, 'The Bluest Eye', 'Toni Morrison', '978-0307278449',
 'under_review'::challengestatus, 'sexual_content'::challengereason,
 'Challenger also noted language concerns.',
 'Contains descriptions of sexual violence that are not appropriate for a public library.',
 'Karen Marsh', true, 'kmarsh@email.com',
 '2026-03-18 11:00:00-05', NULL,
 'pending'::challengeoutcome,
 NULL,
 'Formal reconsideration form received. Assigning to committee for 60-day review per policy.',
 false, NULL, NULL, NULL,
 1, NULL,
 '2026-03-18 11:00:00-05', '2026-03-18 11:00:00-05');

SELECT setval('book_challenges_id_seq', 3);


-- ============================================================================
-- BOOK CHALLENGE NOTES (~6)
-- ============================================================================

INSERT INTO book_challenge_notes (
    id, challenge_id, note, is_internal, created_by_id, created_at, updated_at
) VALUES
(1, 1, 'Formal reconsideration request received. Acknowledged by email same day.',
 true, 1, '2025-10-15 10:00:00-05', '2025-10-15 10:00:00-05'),

(2, 1, 'Committee convened on 11/12. All three members read the title. Discussion focused on shelving location and age-appropriateness.',
 true, 1, '2025-11-12 16:00:00-05', '2025-11-12 16:00:00-05'),

(3, 1, 'Unanimous decision to retain. Written response sent to challenger on 12/10.',
 true, 1, '2025-12-10 14:30:00-05', '2025-12-10 14:30:00-05'),

(4, 2, 'Challenge submitted by non-patron. Verified identity and confirmed our policy allows community member challenges.',
 true, 2, '2026-01-20 11:00:00-05', '2026-01-20 11:00:00-05'),

(5, 2, 'Three committee members assigned. 60-day review window started 1/20.',
 true, 1, '2026-01-22 09:00:00-05', '2026-01-22 09:00:00-05'),

(6, 3, 'Reconsideration form received at front desk. Patron was polite and followed the process correctly. Form scanned and filed.',
 true, 2, '2026-03-18 11:30:00-05', '2026-03-18 11:30:00-05');

SELECT setval('book_challenge_notes_id_seq', 6);


COMMIT;
