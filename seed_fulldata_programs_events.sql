-- ============================================
-- LSC Full Data Seed: Programs & Events
-- ============================================

-- Fix missing defaults
ALTER TABLE programs ALTER COLUMN attended_count SET DEFAULT 0;
ALTER TABLE events ALTER COLUMN share_count SET DEFAULT 0;
ALTER TABLE program_registrations ALTER COLUMN attended SET DEFAULT false;

-- Programs - upcoming and recent
INSERT INTO programs (title, description, program_type, audience, program_date, start_time, end_time, branch_id, max_capacity, registration_required, status, actual_attendance, facilitator_name, registered_count, is_virtual)
VALUES
-- Storytimes (recurring weekly)
('Toddler Storytime', 'Songs, rhymes, and short stories for ages 0-3 with caregivers. Build early literacy skills through play!', 'STORYTIME', 'CHILDREN', CURRENT_DATE + 1, '10:00', '10:30', 5, 20, false, 'SCHEDULED', 0, 'Kenji Nakamura', 0, false),
('Toddler Storytime', 'Songs, rhymes, and short stories for ages 0-3 with caregivers.', 'STORYTIME', 'CHILDREN', CURRENT_DATE + 8, '10:00', '10:30', 5, 20, false, 'SCHEDULED', 0, 'Kenji Nakamura', 0, false),
('Preschool Storytime', 'Interactive stories and crafts for ages 3-5. Explore a new theme each week!', 'STORYTIME', 'CHILDREN', CURRENT_DATE + 2, '10:30', '11:15', 5, 25, false, 'SCHEDULED', 0, 'Maria Santos', 0, false),
('Preschool Storytime', 'Interactive stories and crafts for ages 3-5.', 'STORYTIME', 'CHILDREN', CURRENT_DATE + 9, '10:30', '11:15', 5, 25, false, 'SCHEDULED', 0, 'Maria Santos', 0, false),
('Saturday Family Storytime', 'Stories, songs, and a craft for the whole family. All ages welcome!', 'STORYTIME', 'FAMILY', CURRENT_DATE + (6 - EXTRACT(DOW FROM CURRENT_DATE)::int + 7) % 7, '11:00', '11:45', 6, 30, false, 'SCHEDULED', 0, 'Kenji Nakamura', 0, false),
-- Past storytimes (completed with attendance)
('Toddler Storytime', 'Songs, rhymes, and short stories for ages 0-3 with caregivers.', 'STORYTIME', 'CHILDREN', CURRENT_DATE - 6, '10:00', '10:30', 5, 20, false, 'COMPLETED', 14, 'Kenji Nakamura', 0, false),
('Preschool Storytime', 'Interactive stories and crafts for ages 3-5.', 'STORYTIME', 'CHILDREN', CURRENT_DATE - 5, '10:30', '11:15', 5, 25, false, 'COMPLETED', 18, 'Maria Santos', 0, false),
('Saturday Family Storytime', 'Stories, songs, and a craft for the whole family.', 'STORYTIME', 'FAMILY', CURRENT_DATE - 3, '11:00', '11:45', 6, 30, false, 'COMPLETED', 22, 'Kenji Nakamura', 0, false),

-- Workshops & Classes
('Resume Writing Workshop', 'Get expert help crafting a winning resume. Bring your laptop or use ours. Individual feedback provided.', 'WORKSHOP', 'ADULT', CURRENT_DATE + 3, '14:00', '16:00', 5, 15, true, 'SCHEDULED', 0, 'Tom Bradley', 12, false),
('Intro to 3D Printing', 'Learn the basics of 3D printing: design software, printer setup, and your first print. Hands-on session.', 'TECHNOLOGY', 'TEEN', CURRENT_DATE + 5, '15:30', '17:00', 5, 10, true, 'SCHEDULED', 0, 'Priya Patel', 8, false),
('Digital Literacy for Seniors', 'Navigating email, video calls, and staying safe online. Patient, step-by-step instruction.', 'TECHNOLOGY', 'SENIOR', CURRENT_DATE + 4, '10:00', '12:00', 6, 12, true, 'SCHEDULED', 0, 'Maria Santos', 10, false),
('Tax Prep Assistance', 'Free tax preparation help from certified volunteers. Bring your documents. By appointment only.', 'EDUCATIONAL', 'ADULT', CURRENT_DATE + 7, '09:00', '16:00', 5, 20, true, 'SCHEDULED', 0, 'Community Tax Volunteers', 18, false),
('Creative Writing Circle', 'Share your work and get constructive feedback in a supportive environment. All genres welcome.', 'WORKSHOP', 'ADULT', CURRENT_DATE + 10, '18:30', '20:00', 7, 15, true, 'SCHEDULED', 0, 'Jessica Campbell (Local Author)', 9, false),
('Minecraft Build Challenge', 'Compete in themed building challenges! Ages 8-14. Laptops provided.', 'TECHNOLOGY', 'CHILDREN', CURRENT_DATE + 6, '14:00', '16:00', 5, 16, true, 'SCHEDULED', 0, 'Priya Patel', 14, false),
('ESL Conversation Group', 'Practice English in a friendly, informal setting. All levels welcome. Light refreshments served.', 'EDUCATIONAL', 'ADULT', CURRENT_DATE + 2, '18:00', '19:30', 6, 20, false, 'SCHEDULED', 0, 'Fatima Al-Rahman', 0, false),
('LEGO Build Club', 'Free-build LEGO session for ages 5-12. We supply the bricks, you supply the imagination!', 'ARTS_CRAFTS', 'CHILDREN', CURRENT_DATE + 4, '15:00', '16:30', 7, 20, false, 'SCHEDULED', 0, 'Staff', 0, false),
('Teen Advisory Board Meeting', 'Help shape the library''s teen programs and collection. Pizza provided! Ages 13-18.', 'OTHER', 'TEEN', CURRENT_DATE + 11, '16:00', '17:00', 5, 12, true, 'SCHEDULED', 0, 'Kenji Nakamura', 7, false),
('Knitting & Crochet Circle', 'Bring your project and enjoy good company. Beginners welcome - yarn and needles provided.', 'ARTS_CRAFTS', 'ADULT', CURRENT_DATE + 3, '13:00', '15:00', 6, 15, false, 'SCHEDULED', 0, NULL, 0, false),
('Seed Library Launch Party', 'Celebrate the opening of our community seed library! Learn about gardening, swap seeds, and enjoy refreshments.', 'RECREATIONAL', 'ALL_AGES', CURRENT_DATE + 14, '11:00', '14:00', 5, 50, false, 'SCHEDULED', 0, 'Local Master Gardeners', 0, false),

-- STEM Programs
('Science Saturday: Kitchen Chemistry', 'Hands-on science experiments using everyday kitchen items. Ages 6-10.', 'STEM', 'CHILDREN', CURRENT_DATE + 6, '10:00', '11:30', 5, 15, true, 'SCHEDULED', 0, 'Priya Patel', 13, false),
('Robotics Club', 'Build and program robots with Arduino and Raspberry Pi. Ages 12-17.', 'STEM', 'TEEN', CURRENT_DATE + 8, '15:30', '17:30', 5, 10, true, 'SCHEDULED', 0, 'Priya Patel', 9, false),

-- Performances & Special Events
('Author Talk: Local Writers Showcase', 'Three local authors read from their latest works and take audience questions. Book signing to follow.', 'LECTURE', 'ADULT', CURRENT_DATE + 12, '19:00', '20:30', 5, 60, true, 'SCHEDULED', 0, NULL, 35, false),
('Family Movie Night: Inside Out 2', 'Free screening on the big screen! Popcorn provided. Bring your own blanket.', 'PERFORMANCE', 'FAMILY', CURRENT_DATE + 13, '18:00', '20:00', 5, 80, false, 'SCHEDULED', 0, NULL, 0, false),
('Music in the Stacks: Jazz Trio', 'Live jazz performance in the library atrium. Light refreshments. Free admission.', 'MUSIC', 'ALL_AGES', CURRENT_DATE + 15, '19:00', '20:30', 5, 40, false, 'SCHEDULED', 0, 'The Schitt''s Creek Jazz Trio', 0, false),

-- Virtual programs
('Virtual Book Club: Intermezzo', 'Join us online to discuss Sally Rooney''s latest novel. Zoom link sent upon registration.', 'BOOK_CLUB', 'ADULT', CURRENT_DATE + 9, '19:00', '20:30', NULL, 30, true, 'SCHEDULED', 0, 'Maria Santos', 18, true),
('Online Genealogy Workshop', 'Learn to use Ancestry, FamilySearch, and local archives to trace your roots. Virtual via Zoom.', 'EDUCATIONAL', 'ADULT', CURRENT_DATE + 16, '10:00', '12:00', NULL, 25, true, 'SCHEDULED', 0, 'Rose Campbell (Volunteer)', 15, true),

-- Completed programs (recent past with attendance data)
('Resume Writing Workshop', 'Expert help crafting a winning resume.', 'WORKSHOP', 'ADULT', CURRENT_DATE - 4, '14:00', '16:00', 5, 15, true, 'COMPLETED', 13, 'Tom Bradley', 15, false),
('Intro to 3D Printing', 'Learn 3D printing basics.', 'TECHNOLOGY', 'TEEN', CURRENT_DATE - 2, '15:30', '17:00', 5, 10, true, 'COMPLETED', 10, 'Priya Patel', 10, false),
('Author Talk: Poetry Reading', 'Local poets share their work.', 'LECTURE', 'ADULT', CURRENT_DATE - 7, '19:00', '20:30', 5, 60, true, 'COMPLETED', 45, NULL, 52, false),
('Science Saturday: Volcano Day', 'Hands-on volcano experiments.', 'STEM', 'CHILDREN', CURRENT_DATE - 1, '10:00', '11:30', 5, 15, true, 'COMPLETED', 15, 'Priya Patel', 15, false),
('Knitting & Crochet Circle', 'Weekly crafting group.', 'ARTS_CRAFTS', 'ADULT', CURRENT_DATE - 4, '13:00', '15:00', 6, 15, false, 'COMPLETED', 11, NULL, 0, false),
('ESL Conversation Group', 'Practice English in a friendly setting.', 'EDUCATIONAL', 'ADULT', CURRENT_DATE - 5, '18:00', '19:30', 6, 20, false, 'COMPLETED', 16, 'Fatima Al-Rahman', 0, false),
('LEGO Build Club', 'Free-build LEGO session.', 'ARTS_CRAFTS', 'CHILDREN', CURRENT_DATE - 3, '15:00', '16:30', 7, 20, false, 'COMPLETED', 18, 'Staff', 0, false);

-- Calendar Events (public-facing)
INSERT INTO events (title, description, start_time, end_time, location, audience, category, is_published, is_featured, registration_required, max_attendees, is_virtual)
VALUES
('Library Closed - Family Day', 'All branches closed for Family Day holiday.', CURRENT_DATE + 17 + TIME '00:00:00', CURRENT_DATE + 17 + TIME '23:59:00', 'All Branches', 'All Ages', 'Holiday', true, true, false, NULL, false),
('Friends of the Library Book Sale', 'Huge selection of gently used books, DVDs, and CDs. Proceeds support library programs. $5 bag sale on Sunday!', CURRENT_DATE + 20 + TIME '09:00:00', CURRENT_DATE + 22 + TIME '16:00:00', 'Main Library - Community Room', 'All Ages', 'Book Sale', true, true, false, NULL, false),
('Community Garden Planning Meeting', 'Help plan this year''s community garden on library grounds. New volunteers welcome!', CURRENT_DATE + 8 + TIME '18:30:00', CURRENT_DATE + 8 + TIME '20:00:00', 'Downtown Branch - Meeting Room A', 'Adults', 'Community', true, false, false, 25, false),
('Summer Reading Program Kickoff', 'Celebrate the start of summer reading! Games, prizes, sign-ups, and a visit from the mascot.', CURRENT_DATE + 95 + TIME '10:00:00', CURRENT_DATE + 95 + TIME '14:00:00', 'Main Library - Lawn', 'All Ages', 'Reading Program', true, true, false, 200, false),
('Board of Trustees Meeting', 'Monthly public board meeting. Public comment period at 7:15 PM.', CURRENT_DATE + 18 + TIME '19:00:00', CURRENT_DATE + 18 + TIME '21:00:00', 'Main Library - Board Room', 'Adults', 'Governance', true, false, false, 30, false),
('Tech Help Drop-In Hours', 'Bring your device and get one-on-one tech help from our staff. No appointment needed.', CURRENT_DATE + 2 + TIME '14:00:00', CURRENT_DATE + 2 + TIME '16:00:00', 'Main Library - Computer Lab', 'All Ages', 'Technology', true, false, false, NULL, false),
('Outdoor Yoga at the Library', 'Free yoga session on the library lawn. Bring your own mat. Weather permitting.', CURRENT_DATE + 5 + TIME '09:00:00', CURRENT_DATE + 5 + TIME '10:00:00', 'Main Library - Lawn', 'Adults', 'Wellness', true, false, false, 25, false),
('Bookmark Making with Pressed Flowers', 'Create beautiful bookmarks using dried flowers and lamination. Materials provided.', CURRENT_DATE + 7 + TIME '14:00:00', CURRENT_DATE + 7 + TIME '15:30:00', 'Elmdale Branch', 'All Ages', 'Workshop', true, false, true, 15, false),
('Film Screening: Documentary Night', 'Monthly documentary screening and discussion. This month: a film about libraries around the world.', CURRENT_DATE + 14 + TIME '18:30:00', CURRENT_DATE + 14 + TIME '20:30:00', 'Main Library - Program Room', 'Adults', 'Film', true, false, false, 40, false),
('Puzzle Swap', 'Bring a puzzle, take a puzzle! Swap your completed jigsaw puzzles with fellow puzzle lovers.', CURRENT_DATE + 10 + TIME '10:00:00', CURRENT_DATE + 10 + TIME '13:00:00', 'Downtown Branch - Lobby', 'All Ages', 'Community', true, false, false, NULL, false),
('Financial Literacy Seminar', 'Learn budgeting basics, saving strategies, and understanding credit scores. Presented by local credit union.', CURRENT_DATE + 11 + TIME '18:00:00', CURRENT_DATE + 11 + TIME '19:30:00', 'Main Library - Meeting Room B', 'Adults', 'Workshop', true, false, true, 30, false),
('Paws & Read: Therapy Dogs', 'Kids can practice reading aloud to certified therapy dogs. Ages 5-12. 15-minute sessions.', CURRENT_DATE + 6 + TIME '10:00:00', CURRENT_DATE + 6 + TIME '12:00:00', 'Main Library - Children''s Area', 'Children', 'Reading', true, true, true, 12, false),
-- Past events
('Valentine''s Day Craft Party', 'Make valentines, enjoy treats, and have fun!', CURRENT_DATE - 10 + TIME '14:00:00', CURRENT_DATE - 10 + TIME '16:00:00', 'Main Library', 'All Ages', 'Workshop', true, false, false, 30, false),
('Black History Month Film Series', 'Curated documentary series celebrating Black history and culture.', CURRENT_DATE - 5 + TIME '18:30:00', CURRENT_DATE - 5 + TIME '20:30:00', 'Main Library - Program Room', 'Adults', 'Film', true, true, false, 40, false);

-- Program registrations
DO $$
DECLARE
  prog RECORD;
  patron_ids INTEGER[];
  i INTEGER;
BEGIN
  SELECT ARRAY(SELECT id FROM users WHERE role IN ('PATRON', 'CHILD') AND patron_status = 'ACTIVE' ORDER BY random()) INTO patron_ids;

  FOR prog IN SELECT id, registered_count FROM programs WHERE registration_required = true AND status = 'SCHEDULED' AND registered_count > 0 LOOP
    FOR i IN 1..LEAST(prog.registered_count, array_length(patron_ids, 1)) LOOP
      INSERT INTO program_registrations (program_id, patron_id, status, created_at)
      VALUES (prog.id, patron_ids[i], 'registered', NOW() - ((random() * 14)::int || ' days')::interval)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END LOOP;
END $$;
