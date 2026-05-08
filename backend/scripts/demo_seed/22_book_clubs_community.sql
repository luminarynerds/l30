-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 22: Book clubs, community features, positivity, and joy capture
-- Depends on: 02_users.sql (staff 1-15, patrons 16-80), 03_catalog.sql (catalog_items 1-100)
-- Tables: book_clubs, book_club_members, book_club_meetings,
--         cookie_of_week, ernie_sightings, positivity_entries, patron_thank_yous

BEGIN;

-- Reset sequences
ALTER SEQUENCE book_clubs_id_seq RESTART WITH 1;
ALTER SEQUENCE book_club_members_id_seq RESTART WITH 1;
ALTER SEQUENCE book_club_meetings_id_seq RESTART WITH 1;
ALTER SEQUENCE cookie_of_week_id_seq RESTART WITH 1;
ALTER SEQUENCE ernie_sightings_id_seq RESTART WITH 1;
ALTER SEQUENCE positivity_entries_id_seq RESTART WITH 1;
ALTER SEQUENCE patron_thank_yous_id_seq RESTART WITH 1;

-- Clean existing data
DELETE FROM book_club_members;
DELETE FROM book_club_meetings;
DELETE FROM book_clubs;
DELETE FROM cookie_of_week;
DELETE FROM ernie_sightings;
DELETE FROM positivity_entries;
DELETE FROM patron_thank_yous;

-- ============================================================================
-- BOOK CLUBS (5)
-- ============================================================================

INSERT INTO book_clubs (id, name, description, created_by_id, status, max_members, is_public, meeting_frequency) VALUES
(1, 'Mystery Lovers',
 'Whodunits, cozies, and thrillers. We meet the first Tuesday of each month to discuss our latest pick and argue about who the killer was.',
 5, 'active', 12, true, 'Monthly - First Tuesday'),
(2, 'Page Turners',
 'General fiction for readers who just love a good story. No genre snobbery allowed. If it kept you up past bedtime, bring it.',
 6, 'active', 15, true, 'Monthly - Second Thursday'),
(3, 'Non-Fiction Nerds',
 'History, science, memoir, true crime -- if it really happened, we want to talk about it. Spirited debate encouraged.',
 5, 'active', 10, true, 'Monthly - Third Wednesday'),
(4, 'YA Readers',
 'Young adult lit for readers of all ages. Teens and adults welcome. We take YA seriously because it IS serious literature.',
 10, 'active', 12, true, 'Monthly - Last Saturday'),
(5, 'Classics Club',
 'Working through the canon one book at a time. Currently on a kick of books we were supposed to read in high school but definitely did not.',
 6, 'inactive', 8, true, 'Bimonthly - First Saturday');

-- ============================================================================
-- BOOK CLUB MEMBERS (~30)
-- ============================================================================
-- Each club: 1 admin (staff who created it), 1 facilitator, 4-6 regular members

INSERT INTO book_club_members (id, book_club_id, user_id, role, joined_at) VALUES
-- Mystery Lovers (club 1) - 7 members
(1,  1, 5,  'admin',       '2025-09-01 10:00:00-04'),  -- Janet Ruiz (reference librarian, created it)
(2,  1, 16, 'facilitator', '2025-09-05 14:00:00-04'),  -- Margaret Hoffman
(3,  1, 20, 'member',      '2025-09-08 11:30:00-04'),
(4,  1, 24, 'member',      '2025-09-10 16:00:00-04'),
(5,  1, 30, 'member',      '2025-10-01 09:15:00-04'),
(6,  1, 35, 'member',      '2025-10-15 13:45:00-04'),
(7,  1, 42, 'member',      '2025-11-03 10:00:00-05'),

-- Page Turners (club 2) - 8 members
(8,  2, 6,  'admin',       '2025-08-15 09:00:00-04'),  -- Tom Nguyen (reference librarian)
(9,  2, 17, 'facilitator', '2025-08-20 15:00:00-04'),  -- Robert Schneider
(10, 2, 18, 'member',      '2025-08-22 11:00:00-04'),
(11, 2, 22, 'member',      '2025-08-25 14:30:00-04'),
(12, 2, 28, 'member',      '2025-09-01 10:00:00-04'),
(13, 2, 33, 'member',      '2025-09-12 16:15:00-04'),
(14, 2, 45, 'member',      '2025-10-03 11:00:00-04'),
(15, 2, 50, 'member',      '2025-10-20 09:30:00-04'),

-- Non-Fiction Nerds (club 3) - 6 members
(16, 3, 5,  'admin',       '2025-10-01 08:00:00-04'),  -- Janet Ruiz
(17, 3, 19, 'facilitator', '2025-10-05 13:00:00-04'),  -- James Kowalski
(18, 3, 21, 'member',      '2025-10-08 10:30:00-04'),
(19, 3, 25, 'member',      '2025-10-12 15:00:00-04'),
(20, 3, 40, 'member',      '2025-10-20 09:00:00-04'),
(21, 3, 55, 'member',      '2025-11-01 14:00:00-05'),

-- YA Readers (club 4) - 5 members
(22, 4, 10, 'admin',       '2025-09-15 10:00:00-04'),  -- Marcus Jackson (teen librarian)
(23, 4, 60, 'facilitator', '2025-09-20 16:00:00-04'),
(24, 4, 62, 'member',      '2025-09-25 11:30:00-04'),
(25, 4, 65, 'member',      '2025-10-01 14:00:00-04'),
(26, 4, 70, 'member',      '2025-10-10 09:45:00-04'),

-- Classics Club (club 5) - 4 members (smaller, inactive)
(27, 5, 6,  'admin',       '2025-06-01 09:00:00-04'),  -- Tom Nguyen
(28, 5, 16, 'facilitator', '2025-06-05 14:00:00-04'),  -- Margaret Hoffman
(29, 5, 21, 'member',      '2025-06-10 10:30:00-04'),
(30, 5, 38, 'member',      '2025-06-15 15:00:00-04');

-- ============================================================================
-- BOOK CLUB MEETINGS (~15)
-- ============================================================================
-- Mix of completed (past), in_progress, planned (future), and one cancelled

INSERT INTO book_club_meetings (id, book_club_id, title, description, catalog_item_id, status, meeting_date, location, notes) VALUES
-- Mystery Lovers
(1,  1, 'February Pick: The Thursday Murder Club',
 'Richard Osman''s cozy mystery about four retirees who meet weekly to investigate cold cases.',
 3, 'completed', '2026-02-03 18:30:00-05', 'Community Room, Main Library',
 'Great turnout! Margaret brought her famous lemon bars. Group voted 4-1 that the twist was too obvious but everyone loved the characters.'),
(2,  1, 'March Pick: The Maid',
 'Nita Prose''s debut about a hotel maid who discovers a dead body. Discuss neurodivergent representation in mystery fiction.',
 8, 'completed', '2026-03-03 18:30:00-05', 'Community Room, Main Library',
 'Thoughtful discussion about how Molly''s character was written. Dorothy brought up some great points about representation.'),
(3,  1, 'April Pick: Holly',
 'Stephen King''s return to the Holly Gibney character. Is it horror or mystery? We''ll fight about it.',
 15, 'planned', '2026-05-06 18:30:00-04', 'Community Room, Main Library',
 NULL),

-- Page Turners
(4,  2, 'February Pick: Tomorrow, and Tomorrow, and Tomorrow',
 'Gabrielle Zevin''s novel about two friends and the video games they create together over decades.',
 26, 'completed', '2026-02-13 19:00:00-05', 'Community Room, Main Library',
 'Best discussion we''ve had in months. Robert got emotional talking about childhood friendships. Snacks were excellent.'),
(5,  2, 'March Pick: Demon Copperhead',
 'Barbara Kingsolver''s Pulitzer winner retelling David Copperfield in Appalachian Virginia.',
 31, 'completed', '2026-03-13 19:00:00-04', 'Community Room, Main Library',
 'Heavy but important. Patricia pointed out parallels to local opioid crisis. Several members said it changed their perspective.'),
(6,  2, 'April Pick: The Great Alone',
 'Kristin Hannah''s novel set in 1970s Alaska. Survival, family, and resilience.',
 38, 'in_progress', '2026-04-10 19:00:00-04', 'Community Room, Main Library',
 NULL),
(7,  2, 'May Pick: Lessons in Chemistry',
 'Bonnie Garmus''s debut about a 1960s female chemist turned cooking show host.',
 42, 'planned', '2026-05-08 19:00:00-04', 'Community Room, Main Library',
 NULL),

-- Non-Fiction Nerds
(8,  3, 'February Pick: Educated',
 'Tara Westover''s memoir of growing up in a survivalist family and finding her way to education.',
 47, 'completed', '2026-02-18 18:00:00-05', 'Study Room B, Main Library',
 'Intense discussion. James facilitated beautifully. Several members shared their own education journeys.'),
(9,  3, 'March Pick: Killers of the Flower Moon',
 'David Grann''s account of the Osage murders. History, true crime, and systemic injustice.',
 52, 'completed', '2026-03-18 18:00:00-04', 'Study Room B, Main Library',
 'Compared book to the Scorsese film. William brought a map of Osage territory. Best-attended meeting yet.'),
(10, 3, 'April Pick: Say Nothing',
 'Patrick Radden Keefe''s account of The Troubles in Northern Ireland.',
 58, 'planned', '2026-04-15 18:00:00-04', 'Study Room B, Main Library',
 NULL),

-- YA Readers
(11, 4, 'March Pick: The Hunger Games (Reread)',
 'Revisiting Collins'' classic. How does it hold up? What did we miss the first time?',
 61, 'completed', '2026-03-29 14:00:00-04', 'Teen Zone, Main Library',
 'Fun energy. Two teen members hadn''t read it before. Everyone agreed Katniss holds up better than most YA protagonists.'),
(12, 4, 'April Pick: House of Salt and Sorrows',
 'Erin A. Craig''s gothic YA retelling of The Twelve Dancing Princesses.',
 67, 'planned', '2026-04-26 14:00:00-04', 'Teen Zone, Main Library',
 NULL),

-- Classics Club
(13, 5, 'January: The Great Gatsby',
 'F. Scott Fitzgerald. The American Dream, jazz, and a really bad party host.',
 85, 'completed', '2026-01-10 13:00:00-05', 'Community Room, Main Library',
 'Small but mighty discussion. Margaret declared Gatsby "a fool" and nobody could argue. Tom brought a cocktail recipe book for reference.'),
(14, 5, 'March: To Kill a Mockingbird',
 'Harper Lee. Justice, childhood, and small-town Alabama. Cancelled due to ice storm.',
 88, 'cancelled', '2026-03-07 13:00:00-05', 'Community Room, Main Library',
 'Ice storm cancelled meeting. Rescheduling TBD. Club currently on hiatus.'),
(15, 5, 'May: Their Eyes Were Watching God',
 'Zora Neale Hurston. A woman''s journey to self-discovery in early 20th century Florida.',
 92, 'planned', '2026-05-03 13:00:00-04', 'Community Room, Main Library',
 NULL);

-- ============================================================================
-- COOKIE OF THE WEEK (8)
-- ============================================================================
-- Betty Wright (staff 7, circulation) runs the Friday cookie tradition

INSERT INTO cookie_of_week (id, flavor, description, week_of, next_friday, set_by, set_by_id, recipe_url, is_classic_recipe) VALUES
(1, 'Snickerdoodle',
 'Grandma Wright''s recipe with extra cinnamon and a soft, chewy center. The one that started it all.',
 '2026-03-02', '2026-03-06', 'Betty Wright', 7, NULL, true),
(2, 'Chocolate Chip',
 'Classic Toll House with a twist -- brown butter and a sprinkle of sea salt. Kids go through these like water.',
 '2026-03-09', '2026-03-13', 'Betty Wright', 7, NULL, false),
(3, 'Oatmeal Raisin',
 'Don''t knock it. These are the sleeper hit of the cookie lineup. Chewy oats, plump raisins, touch of molasses.',
 '2026-03-16', '2026-03-20', 'Betty Wright', 7, NULL, true),
(4, 'Peanut Butter Blossom',
 'Peanut butter cookies with a Hershey''s Kiss pressed in the center. The kids fight over who gets to press them.',
 '2026-03-23', '2026-03-27', 'Betty Wright', 7, NULL, false),
(5, 'Lemon Sugar Cookie',
 'Spring is here! Bright lemon zest in a soft sugar cookie with lemon glaze. Rachel brought the lemons from her tree.',
 '2026-03-30', '2026-04-03', 'Betty Wright', 7, NULL, false),
(6, 'Double Chocolate Fudge',
 'For the serious chocolate people. Cocoa powder AND chocolate chips. Frank ate four before anyone noticed.',
 '2026-04-06', '2026-04-10', 'Betty Wright', 7, NULL, false),
(7, 'Maple Pecan Shortbread',
 'Ohio maple syrup from the Kovacs farm stand. Buttery shortbread with toasted pecans. Gone in 20 minutes.',
 '2026-04-13', '2026-04-17', 'Betty Wright', 7, NULL, true),
(8, 'Strawberry Thumbprint',
 'Butter cookies with a well of homemade strawberry jam. Margaret Hoffman donated the jam from her garden.',
 '2026-04-20', '2026-04-24', 'Betty Wright', 7, NULL, false);

-- ============================================================================
-- ERNIE SIGHTINGS (12)
-- ============================================================================
-- Ernie IV, library cat since 2021. Continuing a lineage dating to 1973.

INSERT INTO ernie_sightings (id, location, activity, spotted_at, reported_by, reported_by_id, photo_url) VALUES
(1, 'Children''s Section',
 'Napping in the bean bag chair during Toddler Storytime. Three toddlers tried to use him as a pillow.',
 '2026-02-25 10:30:00-05', 'Rachel Kim', 9, NULL),
(2, 'Reference Desk',
 'Sitting on the keyboard while Janet tried to look up a patron''s hold. Typed "ffffffffff" into the search bar.',
 '2026-03-02 14:15:00-05', 'Janet Ruiz', 5, NULL),
(3, 'Director''s Chair',
 'Found occupying Sam''s office chair during a board meeting. Refused to move. Meeting proceeded around him.',
 '2026-03-05 11:00:00-05', 'Stevie Leigh', 2, NULL),
(4, 'Returns Cart',
 'Napping on top of a stack of returns. Had to carefully extract "Diary of a Wimpy Kid" from under his paw.',
 '2026-03-10 09:45:00-04', 'Carlos Garcia', 8, NULL),
(5, 'Sunny Window (East)',
 'Sunbathing in the reading nook. Approximately seven patrons detoured to pet him. Productivity dropped 40%.',
 '2026-03-14 13:00:00-04', 'Tom Nguyen', 6, NULL),
(6, 'New Books Display',
 'Sleeping on the "Staff Picks" table directly on top of Janet''s carefully arranged display. She let it go.',
 '2026-03-20 08:30:00-04', 'Ashley Taylor', 12, NULL),
(7, 'Community Room',
 'Wandered into the Mystery Lovers book club meeting. Sat in an empty chair like a voting member.',
 '2026-04-01 18:45:00-04', 'Janet Ruiz', 5, NULL),
(8, 'Circulation Desk',
 'Judging patrons'' book choices from the counter. Gave a middle-aged man checking out a diet book a very long stare.',
 '2026-04-05 15:30:00-04', 'Betty Wright', 7, NULL),
(9, 'Teen Zone',
 'Supervising homework help hour. Walked across a teen''s math textbook and sat on the answer key.',
 '2026-04-10 16:00:00-04', 'Marcus Jackson', 10, NULL),
(10, 'Book Drop (Inside)',
 'Waiting inside the book drop area for returns to come through the slot. Ambushed a copy of "Cat in the Hat."',
 '2026-04-14 08:00:00-04', 'David Brooks', 3, NULL),
(11, 'Staff Break Room',
 'Discovered sitting in the microwave (turned off). No one knows how he got in. Betty''s lunch was on the counter, untouched.',
 '2026-04-18 12:15:00-04', 'Kevin Murphy', 11, NULL),
(12, 'Front Entrance',
 'Greeting patrons at the door like a Walmart greeter. Accepted head scratches. Denied entry to a dog.',
 '2026-04-22 10:00:00-04', 'Diana Osei', 15, NULL);

-- ============================================================================
-- POSITIVITY ENTRIES (10)
-- ============================================================================

INSERT INTO positivity_entries (
    id, organization_id, user_id, entry_type, text, source,
    patron_name, patron_email,
    flagged_for_advocacy, flagged_by_id, flagged_at,
    moderation_status, moderated_by_id, moderated_at, moderation_note
) VALUES
(1, 1, 7, 'compliment',
 'Patron told Betty she''s the reason they come to the library every week. Said "You always remember what I like to read and it makes my whole day."',
 'patron', 'Dorothy Baker', NULL,
 true, 1, '2026-02-20 09:00:00-05',
 'approved', NULL, NULL, NULL),

(2, 1, 9, 'win',
 'A shy 4-year-old who wouldn''t participate in storytime for months finally sang along with the group today. Mom was in tears. I was in tears. We were all in tears.',
 'staff', NULL, NULL,
 false, NULL, NULL,
 'approved', NULL, NULL, NULL),

(3, 1, 5, 'gratitude',
 'Thank you to whoever left the anonymous note on the reference desk that said "You helped my mom find her birth family. We can never repay you." I think about it every hard day.',
 'staff', NULL, NULL,
 true, 1, '2026-03-05 10:30:00-05',
 'approved', NULL, NULL, NULL),

(4, 1, 14, 'compliment',
 'Family at the Glenford stop told Frank the bookmobile is the highlight of their kids'' week. They drew him a picture of the truck with "BEST BOOKS" on the side.',
 'patron', 'The Rivera Family', NULL,
 true, 2, '2026-03-10 14:00:00-04',
 'approved', NULL, NULL, NULL),

(5, 1, 10, 'win',
 'Teen who was struggling in school started coming to homework help sessions three months ago. Just told me he made honor roll for the first time. I am not okay.',
 'staff', NULL, NULL,
 true, 1, '2026-03-15 16:00:00-04',
 'approved', NULL, NULL, NULL),

(6, 1, 3, 'compliment',
 'Patron returning a stack of 12 books said "This library is the best thing about living in Little Schitt Creek and I will fight anyone who says otherwise."',
 'patron', 'James Kowalski', NULL,
 true, 2, '2026-03-20 11:00:00-04',
 'approved', NULL, NULL, NULL),

(7, 1, 15, 'win',
 'Homebound patron Edith called to say the large-print mysteries Diana delivers are "keeping her mind sharp and her spirits up." Said she looks forward to Diana''s visits more than her doctor''s.',
 'staff', NULL, NULL,
 true, 1, '2026-03-25 09:30:00-04',
 'approved', NULL, NULL, NULL),

(8, 1, 8, 'gratitude',
 'Grateful for this team. When the pipe burst in January, every single person showed up to help move books. Nobody was asked. Nobody hesitated.',
 'staff', NULL, NULL,
 false, NULL, NULL,
 'approved', NULL, NULL, NULL),

(9, 1, 12, 'compliment',
 'A grandpa told me his granddaughter asks to "go see the book lady" every Saturday. I''m the book lady. I''m 21 and I''ve never been more honored.',
 'patron', 'Harold Estep', NULL,
 false, NULL, NULL,
 'approved', NULL, NULL, NULL),

(10, 1, 6, 'win',
 'Patron who started the ESL conversation group last year just passed her citizenship test. She came straight to the library to tell us. Brought a cake.',
 'staff', NULL, NULL,
 true, 1, '2026-04-15 13:00:00-04',
 'approved', NULL, NULL, NULL);

-- ============================================================================
-- PATRON THANK YOUS (8)
-- ============================================================================

INSERT INTO patron_thank_yous (id, organization_id, staff_id, patron_name, message, can_share) VALUES
(1, 1, 5, 'Margaret Hoffman',
 'Janet, you found that out-of-print genealogy book through interlibrary loan when three other libraries said it was impossible. My family history project is complete because of you. Thank you from the bottom of my heart.',
 true),
(2, 1, 9, 'Patricia Weber',
 'Miss Rachel, my daughter used to hate reading. After six months of your storytime program, she now reads to her stuffed animals every night. You changed her whole relationship with books.',
 true),
(3, 1, 14, 'Robert Schneider',
 'Frank, thank you for always stopping the bookmobile at the end of our road even when it''s just me waiting. You make a retired guy feel like he matters.',
 true),
(4, 1, 3, 'Susan Abadi',
 'David, thank you for waiving that fine without me even asking. I was embarrassed and you handled it with such kindness. This library feels like a safe place because of people like you.',
 false),
(5, 1, 10, 'Linda Martinez',
 'Marcus, my son was getting bullied at school and your teen gaming nights gave him a place where he felt like he belonged. He has real friends now. You have no idea what that means to our family.',
 true),
(6, 1, 7, 'Dorothy Baker',
 'Betty, you''ve checked out my books every Tuesday for eleven years. You always ask about my garden and remember my grandkids'' names. That kind of care is rare and I don''t take it for granted.',
 true),
(7, 1, 15, 'Charles Reed',
 'Diana, the outreach event at the senior center was wonderful. Several of my neighbors signed up for library cards for the first time in decades. You brought the library to us and it meant the world.',
 true),
(8, 1, 11, 'James Kowalski',
 'Kevin, I know you stayed late to fix the public computers before tax season. I saw you there at 8pm on a Friday. People don''t know how much the IT guy does to keep this place running. I notice and I''m grateful.',
 false);

COMMIT;
