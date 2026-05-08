-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 28: Event feedback/reviews, discussion guides, knowledge base, FAQ, homepage, tutorials, recommendations
-- Depends on: 02_users.sql (staff 1-15, patrons 16-210), 05_events_programs.sql (events 1-18),
--             22_book_clubs_community.sql (book_club_meetings 1-15), 03_catalog.sql (catalog_items 1-100)
-- Tables: event_marketing_campaigns (prerequisite), event_feedback, event_reviews,
--         discussion_guides, knowledge_entries, faq_patterns, seasonal_faqs,
--         homepage_quick_links, video_tutorials, curated_recommendations

BEGIN;

-- Reset sequences
ALTER SEQUENCE event_marketing_campaigns_id_seq RESTART WITH 1;
ALTER SEQUENCE event_feedback_id_seq RESTART WITH 1;
ALTER SEQUENCE event_reviews_id_seq RESTART WITH 1;
ALTER SEQUENCE discussion_guides_id_seq RESTART WITH 1;
ALTER SEQUENCE knowledge_entries_id_seq RESTART WITH 1;
ALTER SEQUENCE faq_patterns_id_seq RESTART WITH 1;
ALTER SEQUENCE seasonal_faqs_id_seq RESTART WITH 1;
ALTER SEQUENCE homepage_quick_links_id_seq RESTART WITH 1;
ALTER SEQUENCE video_tutorials_id_seq RESTART WITH 1;
ALTER SEQUENCE curated_recommendations_id_seq RESTART WITH 1;

-- Clean existing data (child tables first)
DELETE FROM faq_patterns;
DELETE FROM seasonal_faqs;
DELETE FROM event_feedback;
DELETE FROM event_reviews;
DELETE FROM discussion_guides;
DELETE FROM curated_recommendations;
DELETE FROM video_tutorials;
DELETE FROM homepage_quick_links;
DELETE FROM knowledge_entries;
DELETE FROM event_marketing_campaigns;

-- ============================================================================
-- EVENT MARKETING CAMPAIGNS (6) -- prerequisite for event_feedback FK
-- Campaigns for past events that collected feedback
-- ============================================================================

INSERT INTO event_marketing_campaigns (id, event_id, campaign_name, short_description, channels, archive_status, feedback_requested_at, feedback_deadline, created_by_id) VALUES
(1, 1, 'Toddler Storytime - Winter Session',
 'Promote winter toddler storytime series',
 '{"social": true, "email": true, "flyer": true}'::jsonb,
 'archived', '2026-01-15 09:00:00-05', '2026-01-31 23:59:00-05', 9),
(2, 3, 'Adult Book Club: Demon Copperhead',
 'Monthly book club promotion',
 '{"social": true, "email": true}'::jsonb,
 'archived', '2026-02-05 09:00:00-05', '2026-02-20 23:59:00-05', 5),
(3, 5, 'Movie Night: Finding Nemo',
 'Family movie night promotion',
 '{"social": true, "flyer": true}'::jsonb,
 'archived', '2026-02-10 09:00:00-05', '2026-02-28 23:59:00-05', 10),
(4, 6, 'Spring Watercolors Craft Club',
 'Craft club spring session promotion',
 '{"social": true, "email": true, "flyer": true}'::jsonb,
 'archived', '2026-03-01 09:00:00-05', '2026-03-15 23:59:00-04', 12),
(5, 7, 'Genealogy Workshop: Ohio Census',
 'Workshop on using Ohio census records',
 '{"social": true, "email": true}'::jsonb,
 'archived', '2026-03-10 09:00:00-04', '2026-03-25 23:59:00-04', 5),
(6, 16, 'Friends Book Sale - Spring',
 'Annual Friends of the Library spring book sale',
 '{"social": true, "email": true, "flyer": true, "newspaper": true}'::jsonb,
 'archived', '2026-04-01 09:00:00-04', '2026-04-15 23:59:00-04', 2);

-- ============================================================================
-- EVENT FEEDBACK (~12)
-- Patron feedback collected through post-event surveys
-- ============================================================================

INSERT INTO event_feedback (id, campaign_id, event_id, patron_email, patron_name, is_anonymous, overall_rating, would_attend_again, would_recommend, what_liked, what_improve, suggestions, heard_from_source) VALUES
(1, 1, 1, 'patricia.weber@gmail.com', 'Patricia Weber', false,
 5, true, true,
 'My toddler absolutely loves Miss Rachel. The songs and the puppet show are the highlight of our week.',
 'Parking can be tricky when the lot is full. Maybe a sign for overflow parking at the church next door?',
 NULL, 'library website'),
(2, 1, 1, NULL, NULL, true,
 4, true, true,
 'Good variety of books and activities. My kid was engaged the whole time.',
 'Would be nice to have a few more copies of the featured book available to check out after.',
 'Maybe a take-home craft sheet for kids who want to keep creating at home.', 'friend'),
(3, 2, 3, 'margaret.hoffman@gmail.com', 'Margaret Hoffman', false,
 5, true, true,
 'Demon Copperhead was a gut punch in the best way. The discussion was thoughtful and everyone had something to contribute.',
 NULL,
 'Would love to do more Appalachian authors. Barbara Kingsolver, Silas House, that kind of thing.', 'email newsletter'),
(4, 2, 3, 'dorothy.baker@yahoo.com', 'Dorothy Baker', false,
 4, true, true,
 'Really enjoyed hearing different perspectives. Janet does a wonderful job facilitating without dominating.',
 'The room was a bit warm. Could we open windows or adjust the thermostat?',
 NULL, 'library flyer'),
(5, 3, 5, 'linda.martinez@gmail.com', 'Linda Martinez', false,
 5, true, true,
 'My kids loved it. The popcorn was a nice touch and the projector quality was great.',
 NULL,
 'Could we do a Pixar movie series? My kids would come to every single one.', 'social media'),
(6, 3, 5, 'james.kowalski@hotmail.com', 'James Kowalski', false,
 4, true, true,
 'Fun family night out that didnt cost anything. We really appreciate free programming like this.',
 'Start time of 6:30 is a little early for families coming from dinner. 7pm would be better.',
 NULL, 'word of mouth'),
(7, 4, 6, 'susan.abadi@gmail.com', 'Susan Abadi', false,
 5, true, true,
 'I have never painted before and Ashley made it feel totally approachable. I am actually proud of what I made.',
 NULL,
 'A follow-up class for people who want to keep learning would be amazing.', 'library website'),
(8, 4, 6, NULL, NULL, true,
 3, false, true,
 'The instructor was great.',
 'The class was too crowded. Hard to get individual help with so many people. Maybe limit registration.',
 NULL, 'friend'),
(9, 5, 7, 'robert.schneider@yahoo.com', 'Robert Schneider', false,
 5, true, true,
 'Janet helped me find my great-grandparents in the 1880 census. I have been looking for years. This was life-changing.',
 NULL,
 'More sessions on immigration records and ship manifests please.', 'email newsletter'),
(10, 5, 7, 'charles.reed@gmail.com', 'Charles Reed', false,
 4, true, true,
 'Very informative. Learned a lot about census records I didnt know existed.',
 'Would have liked more time for hands-on searching. Maybe make it a two-part workshop.',
 NULL, 'library flyer'),
(11, 6, 16, 'michael.wong@gmail.com', 'Michael Wong', false,
 5, true, true,
 'Found some real gems. Picked up a whole bag of books for five dollars. Cannot beat that.',
 'The children section was picked over pretty fast. Maybe open that area 30 minutes early for families.',
 NULL, 'yard sign'),
(12, 6, 16, 'william.thompson@yahoo.com', 'William Thompson', false,
 4, true, true,
 'Good selection this year. The volunteers were helpful and friendly.',
 'Needs better signage outside. I almost drove past because I didnt see the sign until the last second.',
 'A preview night for Friends members would be a nice perk.', 'newspaper');

-- ============================================================================
-- EVENT REVIEWS (~10)
-- Public patron reviews of events
-- ============================================================================

INSERT INTO event_reviews (id, event_id, patron_email, rating, comment, moderation_status, moderated_by, moderated_at, moderation_reason, is_removed, removal_reason, removed_by, removed_at) VALUES
(1, 1, 'patricia.weber@gmail.com', 5,
 'Best storytime in the county. Miss Rachel has a gift with little ones. My daughter asks to go to the library every single day now.',
 'approved', 'Rachel Kim', '2026-01-20 10:00:00-05', NULL, 0, NULL, NULL, NULL),
(2, 3, 'margaret.hoffman@gmail.com', 5,
 'The book club discussions here are thoughtful and welcoming. No pretension, just genuine love of reading. Janet keeps things moving without being pushy.',
 'approved', 'Janet Ruiz', '2026-02-10 14:30:00-05', NULL, 0, NULL, NULL, NULL),
(3, 5, 'linda.martinez@gmail.com', 5,
 'Free family movie night with popcorn? Yes please. My three kids were in heaven. We will be back for every one.',
 'approved', 'Marcus Jackson', '2026-02-15 09:00:00-05', NULL, 0, NULL, NULL, NULL),
(4, 6, 'susan.abadi@gmail.com', 4,
 'Really fun craft class. I was nervous because I am not artistic but Ashley made everyone feel comfortable. Left with a painting I actually like.',
 'approved', 'Ashley Taylor', '2026-03-05 11:00:00-05', NULL, 0, NULL, NULL, NULL),
(5, 7, 'robert.schneider@yahoo.com', 5,
 'Janet found my great-grandparents. Forty years of searching and she did it in one workshop. I cried right there in the library. Cannot recommend this enough.',
 'approved', 'Janet Ruiz', '2026-03-15 10:00:00-04', NULL, 0, NULL, NULL, NULL),
(6, 9, 'patron30@example.com', 5,
 'My son built a bridge that held 47 pennies. He talked about it for a week straight. STEM Saturday is the best thing this library does for kids.',
 'approved', 'Marcus Jackson', '2026-03-20 14:00:00-04', NULL, 0, NULL, NULL, NULL),
(7, 16, 'michael.wong@gmail.com', 4,
 'Great book sale. Wide selection and everything was priced to move. The Friends group does a fantastic job organizing this.',
 'approved', 'Stevie Leigh', '2026-04-05 10:00:00-04', NULL, 0, NULL, NULL, NULL),
(8, 4, 'patron35@example.com', 5,
 'Kevin helped me set up my new phone and transfer all my photos. I was so stressed about losing them. He made it easy and was incredibly patient.',
 'approved', 'Kevin Murphy', '2026-02-20 15:00:00-05', NULL, 0, NULL, NULL, NULL),
(9, 8, 'patron40@example.com', 4,
 'The ESL circle is the reason my English has improved so much. The volunteers are kind and patient. I look forward to it every week.',
 'approved', 'Lisa Patel', '2026-03-10 09:30:00-04', NULL, 0, NULL, NULL, NULL),
(10, 2, 'patron28@example.com', 3,
 'Game night is fun but it can get pretty loud. Maybe a quieter corner for board games and the video games in the main area?',
 'approved', 'Marcus Jackson', '2026-02-25 16:00:00-05', NULL, 0, NULL, NULL, NULL);

-- ============================================================================
-- DISCUSSION GUIDES (5)
-- Guides for book club meetings (book_club_meetings 1-15)
-- ============================================================================

INSERT INTO discussion_guides (id, book_club_meeting_id, catalog_item_id, title, file_url, file_size_bytes, mime_type, author, version, is_official, auto_generated_questions_count) VALUES
(1, 1, 3, 'Discussion Guide: A Thief Among the Stacks',
 '/uploads/discussion-guides/thief-among-stacks-guide.pdf', 245000, 'application/pdf',
 'Janet Ruiz', 1, false, 5),
(2, 4, 26, 'Discussion Guide: Iron and Fire',
 '/uploads/discussion-guides/iron-and-fire-guide.pdf', 312000, 'application/pdf',
 'Tom Nguyen', 1, false, 6),
(3, 8, 47, 'Discussion Guide: Boundaries for Real Life',
 '/uploads/discussion-guides/boundaries-real-life-guide.pdf', 198000, 'application/pdf',
 'Janet Ruiz', 2, false, 4),
(4, 11, 61, 'Discussion Guide: Echoes of Home',
 '/uploads/discussion-guides/echoes-of-home-guide.pdf', 276000, 'application/pdf',
 'Marcus Jackson', 1, false, 5),
(5, 13, 85, 'Discussion Guide: Scientific American - Climate Issue',
 '/uploads/discussion-guides/sci-am-climate-guide.pdf', 189000, 'application/pdf',
 'Tom Nguyen', 1, true, 3);

-- ============================================================================
-- KNOWLEDGE ENTRIES (10)
-- Staff knowledge base articles for internal procedures
-- ============================================================================

INSERT INTO knowledge_entries (id, category, title, content, entry_type, summary, tags, is_featured, added_by_id, added_by_name, view_count, helpful_count, source_type, persona_domain, location_id, version, review_status) VALUES
(1, 'circulation', 'How to Process ILL Returns',
 'When an ILL item is returned: 1) Check the item against the ILL request slip in the blue folder behind the circ desk. 2) Remove any Little Schitt Creek bookmarks or due date slips. 3) Scan the item in the ILL module under Circulation > Interlibrary Loan > Returns. 4) Print the return shipping label from the ILL screen. 5) Pack the item in a padded mailer -- use the supply closet stock, not the USPS flat rate boxes. 6) Place in the outgoing mail bin. 7) Mark the request as "returned" in the ILL system. If the lending library requires tracking, use the USPS media mail with tracking option. Cost comes from the ILL budget line.',
 'procedure', 'Step-by-step process for returning interlibrary loan materials to lending libraries.',
 'ill,interlibrary loan,returns,shipping,circulation', true,
 3, 'David Brooks', 45, 12, 'staff', 'circulation', 1, 2, 'approved'),
(2, 'technology', 'Printer Troubleshooting Guide',
 'Common printer issues and fixes: PAPER JAM: Open the front panel, pull the green lever, remove paper gently (never yank). Close panel firmly until it clicks. OFFLINE STATUS: Check the network cable on the back of the printer (blue cable, left port). Unplug and replug. If still offline, restart the printer using the power button on the right side (hold 3 seconds). Wait 60 seconds for it to reconnect. TONER LOW: Replacement toner is in the supply closet, second shelf. HP 26A for the black and white printer, HP 410A set for the color printer. See the laminated card taped to the supply closet door for replacement instructions. PRINT QUEUE STUCK: On the staff PC, open Services > Print Spooler > Restart. This clears all queued jobs.',
 'troubleshooting', 'Quick fixes for the most common printer problems patrons and staff encounter.',
 'printer,troubleshooting,technology,paper jam,toner', true,
 11, 'Kevin Murphy', 89, 34, 'staff', 'technology', 1, 3, 'approved'),
(3, 'youth services', 'Storytime Setup Checklist',
 'Storytime prep (start 30 min before): 1) Unlock the children''s program room and turn on all lights including the reading lamp. 2) Set out the storytime rug and arrange floor cushions in a semicircle. 3) Set up the flannel board on the easel (stored behind the puppet stage). 4) Prepare craft supplies on the back table -- cover the table with butcher paper first. 5) Test the Bluetooth speaker and queue the welcome song playlist (iPad, Storytime folder). 6) Place the featured books on the display easel at the front. 7) Put out the sign-in sheet and name tag stickers at the door. 8) Set out the hand sanitizer station. After storytime: fold rug, wipe tables, restock craft supplies, update attendance count in the program tracker.',
 'procedure', 'Complete setup and teardown checklist for toddler and preschool storytime sessions.',
 'storytime,youth services,setup,children,programming', true,
 9, 'Rachel Kim', 67, 28, 'staff', 'youth services', 1, 2, 'approved'),
(4, 'patron services', 'Handling Difficult Patron Situations',
 'General approach: Stay calm, use a low steady voice, and never argue. Listen first. Most upset patrons want to be heard. Step 1: Acknowledge their frustration ("I understand this is frustrating. Let me see what I can do."). Step 2: Move to a semi-private area if possible -- the reference alcove or the small meeting room works well. Step 3: Focus on what you CAN do, not what you cannot. Step 4: If the patron becomes verbally abusive or threatening, calmly state: "I want to help you, but I need us to speak respectfully to continue." Step 5: If behavior escalates, contact the director (ext. 101) or assistant director (ext. 102). Do not physically intervene. Step 6: Document the incident in the patron incident log (staff intranet > Forms > Incident Report) within 24 hours.',
 'policy', 'De-escalation techniques and procedures for handling upset or difficult patrons.',
 'patron services,difficult patrons,de-escalation,policy,safety', true,
 1, 'Marlene Weldon', 52, 19, 'staff', 'patron services', 1, 1, 'approved'),
(5, 'circulation', 'Cash Register Procedures',
 'Opening: 1) Count the starting drawer ($50 in mixed bills and coins). Record the count on the daily cash sheet. 2) Log in to the register using your staff PIN (same as your computer login PIN). 3) Verify the receipt paper roll has enough paper for the day. Closing: 1) Run the end-of-day report from the register menu (Reports > Daily Summary). 2) Count the drawer. The total should match the opening amount plus the day''s transactions. 3) Place excess cash in the deposit envelope, seal, sign, and date it. 4) Put the deposit envelope in the safe (combination posted in the locked cabinet behind the circ desk -- ask a supervisor if you don''t have access). 5) Return the drawer to the starting $50 float. 6) File the daily cash sheet in the binder.',
 'procedure', 'Daily opening and closing procedures for the circulation desk cash register.',
 'cash register,circulation,money,procedures,closing', false,
 2, 'Stevie Leigh', 38, 15, 'staff', 'circulation', 1, 2, 'approved'),
(6, 'facilities', 'Opening and Closing the Building',
 'Opening (arrive 30 min before open): 1) Disarm the alarm -- enter code on the panel inside the staff entrance (code is in the emergency binder). 2) Do a walkthrough of all public areas. Check restrooms for issues. 3) Turn on all public area lights (panel by the staff workroom). 4) Boot up all public computers (power strip switches, not individual machines). 5) Unlock the front doors at exactly opening time. Closing: 1) Make a 15-minute warning announcement. 2) Do a walkthrough -- check study rooms, restrooms, and the children''s area for remaining patrons. 3) Shut down public computers. 4) Lock front doors. 5) Turn off public area lights. 6) Set the alarm (you have 60 seconds to exit through the staff door). 7) Check that the staff entrance locks behind you.',
 'procedure', 'Complete building opening and closing procedures for all staff.',
 'facilities,opening,closing,building,alarm,security', true,
 1, 'Marlene Weldon', 71, 22, 'staff', 'facilities', 1, 1, 'approved'),
(7, 'cataloging', 'Processing New Materials',
 'When new materials arrive: 1) Check the packing slip against the order in the acquisitions module. Note any discrepancies. 2) Stamp the library name on the inside front cover and the top edge. 3) Apply the barcode label on the inside back cover, bottom right. 4) Apply the spine label at the bottom of the spine, 1/4 inch from the base. 5) Apply the date due slip inside the back cover. 6) For paperbacks: apply a clear protective cover. 7) Create the catalog record or import from OCLC. Add local call number and item record. 8) Set the item status to "available" and shelve in the new materials display for two weeks before moving to permanent shelving.',
 'procedure', 'Step-by-step processing workflow for new books and materials entering the collection.',
 'cataloging,processing,new materials,barcodes,spine labels', false,
 4, 'Lisa Patel', 33, 11, 'staff', 'cataloging', 1, 2, 'approved'),
(8, 'programming', 'Room Setup for Public Programs',
 'Meeting Room A (capacity 40): Tables and chairs are in the storage closet off the hallway. Standard setup is 6 rectangular tables in classroom style with 30 chairs. For presentations: clear the front area, set up the podium (stored in the closet), connect the projector (HDMI cable is taped to the podium). Test audio through the ceiling speakers using the wall panel. Meeting Room B (capacity 12): Conference table is permanent. Extra chairs are stacked in the corner. The whiteboard markers are in the drawer under the TV. For virtual meetings: use the Owl camera on the TV stand, log in with the library Zoom account (credentials in the staff intranet). Always check A/V 15 minutes before any program starts.',
 'procedure', 'Room configurations and A/V setup instructions for public programming spaces.',
 'rooms,setup,programming,av,projector,meetings', false,
 10, 'Marcus Jackson', 41, 16, 'staff', 'programming', 1, 1, 'approved'),
(9, 'technology', 'Public Computer Troubleshooting',
 'FROZEN SCREEN: Hold the power button for 10 seconds to force restart. The computers are set to wipe on reboot so no patron data is lost. CANNOT PRINT: Check that the patron selected the correct printer (Main Floor BW or Main Floor Color). Verify they have print credits on their account. NO INTERNET: Check if other computers are affected. If all are down, restart the network switch in the server closet (labeled "Public Network" -- the black box on the second shelf). Wait 3 minutes. If one computer only, try a different ethernet port. USB NOT RECOGNIZED: Public computers block USB by default for security. Staff can enable USB access temporarily through the admin menu (right-click taskbar > Admin > Enable USB > enter staff password).',
 'troubleshooting', 'Common public computer issues and staff resolution steps.',
 'computers,troubleshooting,technology,internet,printing,usb', true,
 11, 'Kevin Murphy', 56, 21, 'staff', 'technology', 1, 2, 'approved'),
(10, 'patron services', 'Library Card Registration Process',
 'New card registration: 1) Patron fills out the application (paper form or online). 2) Verify photo ID and proof of address. Acceptable: driver''s license, utility bill, lease agreement, bank statement. Ohio residents get full borrowing privileges. Out-of-state visitors get a temporary card (valid 3 months, 5 item limit). 3) Enter patron info in the ILS: Patron Management > New Patron. 4) Select the correct patron type (adult, juvenile, teen, senior, temporary). For juveniles under 16, a parent/guardian must sign and their info goes in the guarantor field. 5) Print the card from the card printer (stock is in the drawer under the printer). 6) Hand the patron the welcome packet (new patron folder on the counter).',
 'procedure', 'Complete registration process for new library cards including ID verification.',
 'library card,registration,patron services,new patrons,id verification', true,
 7, 'Betty Wright', 94, 31, 'staff', 'patron services', 1, 2, 'approved');

-- ============================================================================
-- FAQ PATTERNS (10)
-- Common patron questions linked to knowledge entries
-- ============================================================================

INSERT INTO faq_patterns (id, knowledge_entry_id, pattern_text, pattern_keywords, match_type, priority, match_count, is_active) VALUES
(1, 10, 'What are your hours?',
 'hours,open,close,when,schedule', 'keyword', 1, 234, true),
(2, 10, 'How do I get a library card?',
 'library card,sign up,register,new card,get a card', 'keyword', 1, 187, true),
(3, 9, 'Do you have WiFi?',
 'wifi,internet,wireless,connection,online', 'keyword', 2, 156, true),
(4, 2, 'Can I print here?',
 'print,printer,printing,copies,copy', 'keyword', 2, 143, true),
(5, 1, 'How do I place a hold?',
 'hold,reserve,request,save,waiting list', 'keyword', 2, 128, true),
(6, 10, 'How do I renew my books?',
 'renew,renewal,extend,keep longer,due date', 'keyword', 3, 112, true),
(7, 5, 'How much are fines?',
 'fines,fees,late,overdue,cost,owe', 'keyword', 2, 98, true),
(8, 8, 'Can I reserve a meeting room?',
 'meeting room,reserve,book a room,conference,space', 'keyword', 3, 76, true),
(9, 9, 'How do I use the computers?',
 'computer,computers,internet,public computer,log in', 'keyword', 3, 89, true),
(10, 1, 'Do you do interlibrary loan?',
 'interlibrary loan,ill,other library,transfer,borrow from', 'keyword', 3, 54, true);

-- ============================================================================
-- SEASONAL FAQS (6)
-- Time-sensitive FAQ entries for recurring seasonal topics
-- ============================================================================

INSERT INTO seasonal_faqs (id, knowledge_entry_id, season, start_date, end_date, is_active, priority, seasonal_note, custom_content, created_by_id) VALUES
(1, 10, 'summer', '06-01', '08-15',
 true, 1, 'Summer Reading Program signup',
 'Summer Reading Program runs June 1 through August 15. Sign up at the front desk or online at our website. All ages welcome. Read books, earn prizes, and join us for special events all summer long. This year''s theme is "Adventure Awaits." Kick-off party is the first Saturday in June.',
 1),
(2, 5, 'winter', '01-15', '04-15',
 true, 1, 'Tax season forms and assistance',
 'Free tax forms are available at the circulation desk while supplies last. We carry the most common federal and Ohio state forms. Free tax preparation assistance through VITA is available Saturdays in February and March by appointment. Call the library to schedule. We also have public computers available for e-filing.',
 2),
(3, 10, 'fall', '08-01', '09-15',
 false, 2, 'Back to school library card drive',
 'Back to School Library Card Drive -- all students K-12 can get a free library card with school ID or report card. No proof of address needed for students during the drive. Teachers can also sign up for educator cards with expanded checkout limits. Visit the circulation desk any time during regular hours.',
 7),
(4, 6, 'winter', '12-15', '01-02',
 true, 1, 'Holiday hours and closures',
 'Holiday Hours: Christmas Eve 9am-1pm. Christmas Day CLOSED. December 26 CLOSED. New Year''s Eve 9am-3pm. New Year''s Day CLOSED. Regular hours resume January 2. The book drop is always open. Items due during closures will not accrue fines.',
 1),
(5, 10, 'spring', '03-15', '04-30',
 false, 3, 'School supply and backpack drive',
 'Annual school supply drive runs March 15 through April 30. Drop off new school supplies in the collection bin near the front entrance. Supplies are distributed to students in need through the school district. Most needed items: notebooks, pencils, crayons, glue sticks, backpacks, and folders.',
 15),
(6, 8, 'summer', '06-01', '08-31',
 true, 2, 'Summer programming schedule',
 'Summer is our busiest programming season. Storytime runs Tuesday and Thursday mornings at 10:30. STEM Saturdays continue all summer. Teen events every Wednesday afternoon. Adult programs Thursday evenings. Check our online calendar for the full schedule or pick up a printed calendar at the front desk.',
 9);

-- ============================================================================
-- HOMEPAGE QUICK LINKS (5)
-- ============================================================================

INSERT INTO homepage_quick_links (id, label, icon, url, sort_order, is_active, created_by_id) VALUES
(1, 'Search the Catalog', 'search', '/catalog', 1, true, 1),
(2, 'Upcoming Events', 'calendar', '/events', 2, true, 1),
(3, 'Digital Resources', 'device', '/digital', 3, true, 11),
(4, 'Get a Library Card', 'card', '/register', 4, true, 2),
(5, 'Ask a Librarian', 'chat', '/ask', 5, true, 5);

-- ============================================================================
-- VIDEO TUTORIALS (6)
-- Staff-created help videos for patrons
-- ============================================================================

INSERT INTO video_tutorials (id, title, description, category, video_url, thumbnail_url, duration_seconds, transcript, related_article_ids, is_published, created_by_id, view_count) VALUES
(1, 'How to Search the Catalog',
 'Learn how to find books, movies, and more in our online catalog. Covers basic search, advanced filters, and checking availability.',
 'catalog', '/videos/tutorials/search-catalog.mp4', '/videos/thumbnails/search-catalog.jpg',
 185, NULL, NULL, true, 5, 342),
(2, 'Placing Holds Online',
 'Step-by-step guide to placing holds on items from home. Never miss a new release again.',
 'catalog', '/videos/tutorials/placing-holds.mp4', '/videos/thumbnails/placing-holds.jpg',
 142, NULL, NULL, true, 5, 278),
(3, 'Using Libby for Ebooks and Audiobooks',
 'How to download and use the Libby app to borrow free ebooks and audiobooks with your library card. Covers setup, browsing, borrowing, and returning.',
 'digital', '/videos/tutorials/libby-ebooks.mp4', '/videos/thumbnails/libby-ebooks.jpg',
 247, NULL, NULL, true, 11, 456),
(4, 'Printing from Your Phone',
 'Send documents and photos from your phone to our library printers. Works with both iPhone and Android.',
 'technology', '/videos/tutorials/mobile-printing.mp4', '/videos/thumbnails/mobile-printing.jpg',
 163, NULL, NULL, true, 11, 198),
(5, 'Reserving a Meeting Room',
 'How to check availability and reserve one of our meeting rooms online. Includes room details and policies.',
 'facilities', '/videos/tutorials/reserve-room.mp4', '/videos/thumbnails/reserve-room.jpg',
 118, NULL, NULL, true, 10, 87),
(6, 'Using the Makerspace',
 'Tour of our makerspace and how to use the 3D printer, Cricut, and button maker. Covers booking time, safety rules, and material costs.',
 'makerspace', '/videos/tutorials/makerspace-tour.mp4', '/videos/thumbnails/makerspace-tour.jpg',
 310, NULL, NULL, true, 12, 134);

-- ============================================================================
-- CURATED RECOMMENDATIONS (8)
-- Staff-curated "if you liked X, try Y" reading recommendations
-- source_item_id = the popular book, target_item_id = the recommendation
-- ============================================================================

INSERT INTO curated_recommendations (id, source_item_id, target_item_id, display_order, is_hidden, staff_note, created_by_id) VALUES
(1, 6, 7, 1, false,
 'Both are heartwarming small-town romances set in the Midwest. If Wildflower Season made you feel cozy, Second Chance at Starlight will too.',
 5),
(2, 6, 8, 2, false,
 'Another feel-good read with a strong sense of place. The bakery setting gives it that same warm community vibe.',
 5),
(3, 2, 3, 1, false,
 'Fans of Murder at the Maple Festival will love this -- another cozy mystery set in a small town with a librarian protagonist.',
 6),
(4, 2, 5, 2, false,
 'If you liked the small-town suspense of Murder at the Maple Festival, The Quiet Neighbor takes it darker. Great for readers ready to level up.',
 6),
(5, 26, 27, 1, false,
 'Both are deeply researched Ohio history. Iron and Fire covers industry, The Underground Road covers the freedom seekers. Essential Ohio reading.',
 5),
(6, 26, 30, 2, false,
 'Another pivotal moment in Ohio history told through personal stories. Pairs well with Iron and Fire for understanding how the state was shaped.',
 5),
(7, 50, 49, 1, false,
 'If The Neurodivergent Edge resonated with you, Rebuilding After Burnout is a natural next read. Practical and compassionate.',
 4),
(8, 46, 47, 1, false,
 'The Art of Slowing Down and Boundaries for Real Life are companion reads. Both are about reclaiming your time and energy without the hustle culture guilt.',
 4);

-- Update sequences to next available values
SELECT setval('event_marketing_campaigns_id_seq', 6);
SELECT setval('event_feedback_id_seq', 12);
SELECT setval('event_reviews_id_seq', 10);
SELECT setval('discussion_guides_id_seq', 5);
SELECT setval('knowledge_entries_id_seq', 10);
SELECT setval('faq_patterns_id_seq', 10);
SELECT setval('seasonal_faqs_id_seq', 6);
SELECT setval('homepage_quick_links_id_seq', 5);
SELECT setval('video_tutorials_id_seq', 6);
SELECT setval('curated_recommendations_id_seq', 8);

COMMIT;
