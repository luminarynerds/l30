-- ============================================
-- LSC Full Data Seed: Skills
-- ============================================

-- ============================================
-- 1. Skills (the skill catalog)
-- ============================================
INSERT INTO skills (name, description, category, is_active) VALUES
-- Customer Service & Patron Interaction
('Customer Service', 'Greeting patrons, answering questions, handling complaints with empathy and professionalism.', 'Patron Services', true),
('Reference Interview', 'Conducting effective reference interviews to identify patron information needs.', 'Patron Services', true),
('Reader Advisory', 'Recommending books and materials based on patron interests and reading history.', 'Patron Services', true),
('Conflict Resolution', 'De-escalating tense situations and resolving disputes calmly and fairly.', 'Patron Services', true),
('Multilingual Communication', 'Communicating with patrons in multiple languages (Spanish, Mandarin, French, etc.).', 'Patron Services', true),

-- Technology & Digital
('ILS Navigation', 'Using the Integrated Library System for circulation, cataloging, and patron management.', 'Technology', true),
('Computer Troubleshooting', 'Diagnosing and fixing common hardware/software issues on public computers.', 'Technology', true),
('Digital Literacy Instruction', 'Teaching patrons basic computer, internet, and digital skills.', 'Technology', true),
('3D Printing', 'Operating and maintaining 3D printers, assisting patrons with print jobs.', 'Technology', true),
('Laser Cutter Operation', 'Safe operation of laser cutting equipment for patron projects.', 'Technology', true),
('CNC Router Operation', 'Programming and operating CNC router for woodworking and fabrication projects.', 'Technology', true),
('Website & Social Media', 'Managing library website content and social media accounts.', 'Technology', true),
('AV Equipment', 'Setting up and operating projectors, sound systems, and recording equipment.', 'Technology', true),

-- Cataloging & Collections
('MARC Cataloging', 'Creating and editing MARC records for accurate catalog entries.', 'Cataloging', true),
('Collection Development', 'Selecting, evaluating, and weeding materials to maintain a relevant collection.', 'Cataloging', true),
('Interlibrary Loan', 'Processing ILL requests and coordinating with partner libraries.', 'Cataloging', true),
('Materials Processing', 'Labeling, covering, and preparing new items for the shelf.', 'Cataloging', true),
('Serials Management', 'Tracking periodical subscriptions, check-in, and claiming missing issues.', 'Cataloging', true),

-- Programming & Outreach
('Storytime Facilitation', 'Planning and leading engaging storytimes for children of various ages.', 'Programming', true),
('Program Planning', 'Designing, budgeting, and executing library programs and events.', 'Programming', true),
('Community Outreach', 'Building partnerships with schools, organizations, and community groups.', 'Programming', true),
('Grant Writing', 'Writing compelling grant proposals to secure program funding.', 'Programming', true),
('Event Setup & AV', 'Setting up rooms, equipment, and supplies for library programs.', 'Programming', true),

-- Administrative & Operations
('Budget Management', 'Tracking expenditures, processing invoices, and managing departmental budgets.', 'Administrative', true),
('Volunteer Coordination', 'Recruiting, training, scheduling, and managing library volunteers.', 'Administrative', true),
('Meeting Facilitation', 'Leading productive meetings with clear agendas and action items.', 'Administrative', true),
('Report Writing', 'Compiling statistics and writing clear, data-driven reports.', 'Administrative', true),
('Policy Development', 'Drafting and revising library policies and procedures.', 'Administrative', true),

-- Safety & Facilities
('First Aid/CPR', 'Certified first aid and CPR responder for patron and staff emergencies.', 'Safety', true),
('Building Security', 'Monitoring building access, handling lockup procedures, and emergency protocols.', 'Safety', true),
('Shelving & Organization', 'Accurate shelving by Dewey/LC classification and maintaining shelf order.', 'Operations', true),
('Facilities Maintenance', 'Basic building maintenance: light bulb replacement, furniture repair, cleaning coordination.', 'Operations', true),

-- Specialized
('Genealogy Research', 'Assisting patrons with family history research using databases and local records.', 'Specialized', true),
('ESL Instruction', 'Teaching English as a Second Language in group or one-on-one settings.', 'Specialized', true),
('Tax Prep Assistance', 'VITA-certified tax preparation help for qualifying patrons.', 'Specialized', true),
('Homebound Delivery', 'Selecting and delivering materials to homebound patrons.', 'Specialized', true),
('Accessibility Services', 'Assisting patrons with disabilities, operating assistive technology.', 'Specialized', true);

-- ============================================
-- 2. Role Required Skills
-- ============================================
-- Map skills to staff/volunteer roles with required proficiency levels (1-5)
INSERT INTO role_required_skills (role, skill_id, required_level, is_mandatory)
SELECT 'STAFF', id, 3, true FROM skills WHERE name = 'Customer Service'
UNION ALL SELECT 'STAFF', id, 2, true FROM skills WHERE name = 'ILS Navigation'
UNION ALL SELECT 'STAFF', id, 2, true FROM skills WHERE name = 'Shelving & Organization'
UNION ALL SELECT 'STAFF', id, 2, false FROM skills WHERE name = 'Computer Troubleshooting'
UNION ALL SELECT 'STAFF', id, 1, false FROM skills WHERE name = 'First Aid/CPR'
UNION ALL SELECT 'STAFF', id, 2, true FROM skills WHERE name = 'Building Security'

UNION ALL SELECT 'ADMIN', id, 4, true FROM skills WHERE name = 'Customer Service'
UNION ALL SELECT 'ADMIN', id, 4, true FROM skills WHERE name = 'ILS Navigation'
UNION ALL SELECT 'ADMIN', id, 3, true FROM skills WHERE name = 'Budget Management'
UNION ALL SELECT 'ADMIN', id, 3, true FROM skills WHERE name = 'Report Writing'
UNION ALL SELECT 'ADMIN', id, 3, true FROM skills WHERE name = 'Meeting Facilitation'
UNION ALL SELECT 'ADMIN', id, 3, false FROM skills WHERE name = 'Policy Development'
UNION ALL SELECT 'ADMIN', id, 2, false FROM skills WHERE name = 'Volunteer Coordination'

UNION ALL SELECT 'DIRECTOR', id, 5, true FROM skills WHERE name = 'Budget Management'
UNION ALL SELECT 'DIRECTOR', id, 4, true FROM skills WHERE name = 'Policy Development'
UNION ALL SELECT 'DIRECTOR', id, 4, true FROM skills WHERE name = 'Meeting Facilitation'
UNION ALL SELECT 'DIRECTOR', id, 4, true FROM skills WHERE name = 'Report Writing'
UNION ALL SELECT 'DIRECTOR', id, 3, true FROM skills WHERE name = 'Grant Writing'
UNION ALL SELECT 'DIRECTOR', id, 3, false FROM skills WHERE name = 'Community Outreach'

UNION ALL SELECT 'BOOKMOBILE', id, 3, true FROM skills WHERE name = 'Customer Service'
UNION ALL SELECT 'BOOKMOBILE', id, 3, true FROM skills WHERE name = 'ILS Navigation'
UNION ALL SELECT 'BOOKMOBILE', id, 2, true FROM skills WHERE name = 'Homebound Delivery'
UNION ALL SELECT 'BOOKMOBILE', id, 2, false FROM skills WHERE name = 'Reader Advisory'
UNION ALL SELECT 'BOOKMOBILE', id, 1, true FROM skills WHERE name = 'First Aid/CPR';

-- ============================================
-- 3. User Skills (staff skill assessments)
-- ============================================
-- Give staff members realistic skill profiles
DO $$
DECLARE
  staff_rec RECORD;
  skill_rec RECORD;
  lvl INTEGER;
BEGIN
  FOR staff_rec IN SELECT id, first_name, last_name, role FROM users WHERE role IN ('STAFF', 'ADMIN', 'DIRECTOR') LOOP
    -- Everyone gets Customer Service, ILS Navigation
    FOR skill_rec IN SELECT id FROM skills WHERE name IN ('Customer Service', 'ILS Navigation') LOOP
      lvl := CASE WHEN staff_rec.role = 'DIRECTOR' THEN 5
                  WHEN staff_rec.role = 'ADMIN' THEN 4
                  ELSE 2 + (random() * 2)::int END;
      INSERT INTO user_skills (user_id, skill_id, current_level, assessed_at)
      VALUES (staff_rec.id, skill_rec.id, lvl, NOW() - ((random() * 180)::int || ' days')::interval)
      ON CONFLICT (user_id, skill_id) DO NOTHING;
    END LOOP;

    -- Role-specific skills
    IF staff_rec.role = 'DIRECTOR' THEN
      FOR skill_rec IN SELECT id FROM skills WHERE name IN ('Budget Management', 'Policy Development', 'Meeting Facilitation', 'Report Writing', 'Grant Writing', 'Community Outreach') LOOP
        INSERT INTO user_skills (user_id, skill_id, current_level, assessed_at)
        VALUES (staff_rec.id, skill_rec.id, 4 + (random() * 1)::int, NOW() - ((random() * 90)::int || ' days')::interval)
        ON CONFLICT (user_id, skill_id) DO NOTHING;
      END LOOP;
    ELSIF staff_rec.role = 'ADMIN' THEN
      FOR skill_rec IN SELECT id FROM skills WHERE name IN ('Budget Management', 'Report Writing', 'Meeting Facilitation', 'Volunteer Coordination') LOOP
        INSERT INTO user_skills (user_id, skill_id, current_level, assessed_at)
        VALUES (staff_rec.id, skill_rec.id, 3 + (random() * 1)::int, NOW() - ((random() * 120)::int || ' days')::interval)
        ON CONFLICT (user_id, skill_id) DO NOTHING;
      END LOOP;
    END IF;

    -- Random additional skills for staff
    IF staff_rec.role = 'STAFF' THEN
      FOR skill_rec IN SELECT id FROM skills WHERE category != 'Administrative' ORDER BY random() LIMIT (2 + (random() * 4)::int) LOOP
        INSERT INTO user_skills (user_id, skill_id, current_level, assessed_at)
        VALUES (staff_rec.id, skill_rec.id, 1 + (random() * 3)::int, NOW() - ((random() * 300)::int || ' days')::interval)
        ON CONFLICT (user_id, skill_id) DO NOTHING;
      END LOOP;
    END IF;
  END LOOP;
END $$;

-- ============================================
-- 4. Skill Assessment Questions
-- ============================================
INSERT INTO skill_assessment_questions (skill_id, question_text, question_type, options, difficulty_level, explanation, sort_order)
SELECT s.id,
  'A patron is visibly frustrated about a long wait. What is the best first response?',
  'multiple_choice',
  '{"choices": [{"text": "Apologize and explain the staffing situation", "correct": false}, {"text": "Acknowledge their frustration and ask how you can help", "correct": true}, {"text": "Ask them to be patient", "correct": false}, {"text": "Direct them to the self-checkout", "correct": false}]}'::jsonb,
  2, 'Acknowledging emotions first shows empathy and de-escalates the situation before offering solutions.', 1
FROM skills s WHERE s.name = 'Customer Service'
UNION ALL
SELECT s.id,
  'Which approach best helps a patron who says "I need a good book"?',
  'multiple_choice',
  '{"choices": [{"text": "Hand them the current bestseller list", "correct": false}, {"text": "Ask what they have enjoyed reading recently", "correct": true}, {"text": "Recommend your personal favorite", "correct": false}, {"text": "Show them the new arrivals shelf", "correct": false}]}'::jsonb,
  1, 'A readers advisory conversation starts by understanding the patron''s tastes, not imposing your own.', 1
FROM skills s WHERE s.name = 'Reader Advisory'
UNION ALL
SELECT s.id,
  'What does the second indicator in a MARC 245 field represent?',
  'multiple_choice',
  '{"choices": [{"text": "Title added entry", "correct": false}, {"text": "Number of non-filing characters", "correct": true}, {"text": "Content type", "correct": false}, {"text": "Material designation", "correct": false}]}'::jsonb,
  3, 'The second indicator tells the system how many characters to skip for filing (e.g., 4 for "The ").', 1
FROM skills s WHERE s.name = 'MARC Cataloging'
UNION ALL
SELECT s.id,
  'A patron''s public computer shows a "no internet" error. What should you check first?',
  'multiple_choice',
  '{"choices": [{"text": "Reboot the computer immediately", "correct": false}, {"text": "Check if the ethernet cable is connected and other PCs have internet", "correct": true}, {"text": "Tell the patron to use their phone instead", "correct": false}, {"text": "Call IT support right away", "correct": false}]}'::jsonb,
  1, 'Always start with the simplest physical checks before escalating. A loose cable is the most common cause.', 1
FROM skills s WHERE s.name = 'Computer Troubleshooting'
UNION ALL
SELECT s.id,
  'Before starting a 3D print, what is the most important safety check?',
  'multiple_choice',
  '{"choices": [{"text": "Check filament color matches the request", "correct": false}, {"text": "Verify the build plate is level and clean", "correct": true}, {"text": "Make sure the room lights are on", "correct": false}, {"text": "Check the printer brand", "correct": false}]}'::jsonb,
  2, 'A level, clean build plate prevents failed prints and potential equipment damage.', 1
FROM skills s WHERE s.name = '3D Printing'
UNION ALL
SELECT s.id,
  'What is the recommended minimum distance to stand from a laser cutter while it is operating?',
  'multiple_choice',
  '{"choices": [{"text": "No minimum, just wear goggles", "correct": false}, {"text": "Within arm''s reach to monitor the cut at all times", "correct": true}, {"text": "At least 10 feet away", "correct": false}, {"text": "In the next room with the door open", "correct": false}]}'::jsonb,
  2, 'You must remain present and attentive during laser cutter operation to respond quickly to flare-ups or issues.', 1
FROM skills s WHERE s.name = 'Laser Cutter Operation'
UNION ALL
SELECT s.id,
  'When planning a storytime for toddlers (ages 0-3), what is the ideal session length?',
  'multiple_choice',
  '{"choices": [{"text": "45-60 minutes with a long story", "correct": false}, {"text": "15-20 minutes with songs, rhymes, and movement", "correct": true}, {"text": "30 minutes of quiet reading", "correct": false}, {"text": "As long as the children sit still", "correct": false}]}'::jsonb,
  1, 'Toddlers have short attention spans. Brief, interactive sessions with movement keep them engaged.', 1
FROM skills s WHERE s.name = 'Storytime Facilitation'
UNION ALL
SELECT s.id,
  'A patron asks how to find their great-grandmother''s immigration records. What is the best starting resource?',
  'multiple_choice',
  '{"choices": [{"text": "Google search", "correct": false}, {"text": "Ellis Island and FamilySearch databases", "correct": true}, {"text": "The local phone book archives", "correct": false}, {"text": "Social media", "correct": false}]}'::jsonb,
  2, 'Ellis Island records and FamilySearch provide the most comprehensive free immigration and genealogical data.', 1
FROM skills s WHERE s.name = 'Genealogy Research'
UNION ALL
SELECT s.id,
  'What does the Dewey number 636.7 classify?',
  'multiple_choice',
  '{"choices": [{"text": "Cooking", "correct": false}, {"text": "Dogs", "correct": true}, {"text": "World War II", "correct": false}, {"text": "Poetry", "correct": false}]}'::jsonb,
  2, '636 is Animal Husbandry, and .7 specifically covers dogs.', 1
FROM skills s WHERE s.name = 'Shelving & Organization'
UNION ALL
SELECT s.id,
  'Which of these is NOT a key element of an effective grant proposal?',
  'multiple_choice',
  '{"choices": [{"text": "Clearly defined project goals and outcomes", "correct": false}, {"text": "Detailed budget with justification", "correct": false}, {"text": "A long list of past grants your library has received", "correct": true}, {"text": "Evidence of community need", "correct": false}]}'::jsonb,
  3, 'Grant proposals focus on the proposed project''s merits, not a resume of past funding.', 1
FROM skills s WHERE s.name = 'Grant Writing'
UNION ALL
SELECT s.id,
  'A patron in a wheelchair cannot reach materials on the top shelf. What is the correct response?',
  'multiple_choice',
  '{"choices": [{"text": "Tell them to ask a family member for help", "correct": false}, {"text": "Offer to retrieve the items and ask if there is anything else they need", "correct": true}, {"text": "Suggest they use the online catalog instead", "correct": false}, {"text": "Move them to a different section", "correct": false}]}'::jsonb,
  1, 'Proactively offering assistance while preserving the patron''s dignity and independence is key.', 1
FROM skills s WHERE s.name = 'Accessibility Services'
UNION ALL
SELECT s.id,
  'When facilitating an ESL conversation group, a student is struggling and becoming quiet. What should you do?',
  'multiple_choice',
  '{"choices": [{"text": "Call on them directly to answer a question", "correct": false}, {"text": "Pair them with a supportive partner and use simpler prompts", "correct": true}, {"text": "Suggest they join a lower-level group", "correct": false}, {"text": "Ignore it so they don''t feel singled out", "correct": false}]}'::jsonb,
  2, 'Pairing with a supportive partner reduces anxiety while still encouraging participation.', 1
FROM skills s WHERE s.name = 'ESL Instruction';

-- ============================================
-- 5. Volunteer Skills
-- ============================================
INSERT INTO volunteer_skills (volunteer_id, skill_name, proficiency_level, years_of_experience, description, verified) VALUES
-- Olivia Martinez (programming)
(16, 'Program Planning', 'advanced', 5, 'Has planned and led dozens of library programs including summer reading kickoffs.', true),
(16, 'Storytime Facilitation', 'intermediate', 3, 'Leads bilingual storytimes in English and Spanish.', true),
(16, 'Community Outreach', 'advanced', 4, 'Active connections with local schools and cultural organizations.', true),

-- James Wilson (tech_support)
(17, 'Computer Troubleshooting', 'expert', 12, 'Retired IT professional. Handles all public computer issues.', true),
(17, '3D Printing', 'advanced', 3, 'Trained on all makerspace 3D printers. Teaches intro classes.', true),
(17, 'Digital Literacy Instruction', 'advanced', 8, 'Leads the weekly senior tech help sessions.', true),

-- Daniel O'Connor (community_outreach)
(18, 'Community Outreach', 'advanced', 6, 'Former nonprofit director with extensive local network.', true),
(18, 'Grant Writing', 'expert', 10, 'Has secured over $200K in grants for community organizations.', true),
(18, 'Event Setup & AV', 'intermediate', 3, 'Helps with author talks and community meeting setup.', false),

-- Rachel Green (reader_advisory)
(19, 'Reader Advisory', 'expert', 8, 'Avid reader across all genres. Maintains the staff picks display.', true),
(19, 'Collection Development', 'advanced', 5, 'Reviews and recommends titles for adult fiction collection.', true),
(19, 'Customer Service', 'advanced', 7, 'Warm, approachable manner. Patrons seek her out by name.', true),

-- Ben Taylor (shelving)
(20, 'Shelving & Organization', 'advanced', 2, 'Fast and accurate shelver. Knows the Dewey system well.', true),
(20, 'Materials Processing', 'intermediate', 1, 'Helps with labeling and covering new materials.', false),

-- Tanya Brooks (administrative)
(21, 'Budget Management', 'intermediate', 3, 'Assists with invoice processing and expense tracking.', true),
(21, 'Report Writing', 'advanced', 7, 'Creates monthly volunteer hour reports and statistics summaries.', true),
(21, 'Meeting Facilitation', 'intermediate', 2, 'Leads the volunteer orientation sessions.', true),

-- Jessica Campbell (patron_services)
(22, 'Customer Service', 'advanced', 4, 'Friendly and patient. Specializes in helping new patrons.', true),
(22, 'ESL Instruction', 'advanced', 6, 'Certified ESL teacher. Leads the weekly conversation group.', true),
(22, 'Multilingual Communication', 'advanced', 6, 'Fluent in English, French, and conversational Spanish.', true),

-- Greg Thompson (tech_support)
(23, 'Computer Troubleshooting', 'advanced', 5, 'Handles hardware repairs and software installations.', true),
(23, 'AV Equipment', 'expert', 8, 'Sets up all AV for programs. Manages the recording studio.', true),
(23, 'Website & Social Media', 'intermediate', 2, 'Helps maintain the library events calendar online.', false),

-- Dorothy Fischer (delivery)
(24, 'Homebound Delivery', 'expert', 6, 'Delivers to 15+ homebound patrons monthly. Knows all routes.', true),
(24, 'Reader Advisory', 'advanced', 6, 'Selects personalized materials for each homebound patron.', true),
(24, 'Customer Service', 'advanced', 6, 'Trusted companion to many isolated seniors in the community.', true),

-- Rose Campbell (reader_advisory)
(25, 'Reader Advisory', 'advanced', 4, 'Specializes in children''s and YA literature recommendations.', true),
(25, 'Genealogy Research', 'expert', 15, 'Leads the online genealogy workshops. Certified genealogist.', true),
(25, 'Digital Literacy Instruction', 'intermediate', 2, 'Helps seniors navigate genealogy websites and databases.', true),

-- Evelyn Wright (shelving)
(26, 'Shelving & Organization', 'intermediate', 1, 'Reliable weekly shelver for the children''s section.', true),
(26, 'Customer Service', 'intermediate', 1, 'Friendly and helpful with children and families.', false),

-- Kevin Stewart (makerspace)
(27, '3D Printing', 'expert', 5, 'Mechanical engineer. Maintains all 3D printers and trains new users.', true),
(27, 'Laser Cutter Operation', 'expert', 4, 'Designed the safety protocols for the laser cutter station.', true),
(27, 'CNC Router Operation', 'advanced', 3, 'Leads the advanced CNC workshops monthly.', true);

-- ============================================
-- 6. Skill Opportunities (volunteer openings)
-- ============================================
INSERT INTO skill_opportunities (title, description, role_category, required_skills, preferred_skills, minimum_proficiency_level, start_date, end_date, ideal_commitment_hours, active) VALUES
('Summer Reading Program Volunteer', 'Help run the summer reading program: track reading logs, distribute prizes, and lead activities for kids ages 5-12.', 'programming', ARRAY['Customer Service', 'Storytime Facilitation'], ARRAY['Multilingual Communication'], 'intermediate', CURRENT_DATE + 90, CURRENT_DATE + 180, 8, true),
('Tech Help Desk Assistant', 'Assist patrons with computer questions during drop-in tech hours. Patience and clear communication required.', 'tech_support', ARRAY['Computer Troubleshooting', 'Digital Literacy Instruction'], ARRAY['Multilingual Communication'], 'intermediate', CURRENT_DATE, CURRENT_DATE + 365, 4, true),
('Makerspace Monitor', 'Supervise the makerspace during open hours. Must be trained on at least one piece of equipment.', 'makerspace', ARRAY['3D Printing'], ARRAY['Laser Cutter Operation', 'CNC Router Operation'], 'advanced', CURRENT_DATE, CURRENT_DATE + 365, 6, true),
('Homebound Delivery Driver', 'Select and deliver library materials to homebound patrons on a regular route. Must have reliable vehicle.', 'delivery', ARRAY['Homebound Delivery', 'Reader Advisory'], ARRAY['Customer Service'], 'intermediate', CURRENT_DATE, NULL, 4, true),
('ESL Conversation Group Facilitator', 'Lead or co-lead weekly English conversation practice for adult learners. Supportive, patient approach needed.', 'programming', ARRAY['ESL Instruction'], ARRAY['Multilingual Communication', 'Customer Service'], 'advanced', CURRENT_DATE, CURRENT_DATE + 365, 2, true),
('Book Sale Organizer', 'Sort donated books, set up displays, and help run the quarterly Friends of the Library book sale.', 'shelving', ARRAY['Shelving & Organization'], ARRAY['Customer Service'], 'beginner', CURRENT_DATE + 15, CURRENT_DATE + 22, 10, true),
('Genealogy Research Assistant', 'Help patrons use genealogy databases during research hours. Training provided for the right candidate.', 'patron_services', ARRAY['Genealogy Research'], ARRAY['Digital Literacy Instruction', 'Customer Service'], 'intermediate', CURRENT_DATE, CURRENT_DATE + 180, 3, true),
('Grant Research Volunteer', 'Research and identify potential grant opportunities for library programs and services.', 'administrative', ARRAY['Grant Writing'], ARRAY['Report Writing'], 'advanced', CURRENT_DATE, CURRENT_DATE + 120, 4, true),
('Children''s Program Assistant', 'Help set up and run children''s programs including crafts, storytimes, and STEM activities.', 'programming', ARRAY['Customer Service'], ARRAY['Storytime Facilitation', 'Event Setup & AV'], 'beginner', CURRENT_DATE, CURRENT_DATE + 365, 4, true),
('Tax Prep Volunteer (VITA Certified)', 'Provide free tax preparation assistance to qualifying patrons during tax season. Must be VITA certified.', 'patron_services', ARRAY['Tax Prep Assistance'], ARRAY['Customer Service', 'Multilingual Communication'], 'expert', CURRENT_DATE + 30, CURRENT_DATE + 105, 6, false);

-- ============================================
-- 7. Skill Matches (volunteer-opportunity matches)
-- ============================================
INSERT INTO skill_matches (volunteer_id, opportunity_id, match_score, matched_skills, missing_skills, interested, interested_at)
SELECT
  16, -- Olivia Martinez (programming)
  o.id,
  0.92,
  ARRAY['Customer Service', 'Storytime Facilitation'],
  ARRAY[]::varchar[],
  true,
  NOW() - interval '5 days'
FROM skill_opportunities o WHERE o.title = 'Summer Reading Program Volunteer'
UNION ALL
SELECT
  17, -- James Wilson (tech_support)
  o.id,
  0.95,
  ARRAY['Computer Troubleshooting', 'Digital Literacy Instruction'],
  ARRAY[]::varchar[],
  true,
  NOW() - interval '3 days'
FROM skill_opportunities o WHERE o.title = 'Tech Help Desk Assistant'
UNION ALL
SELECT
  27, -- Kevin Stewart (makerspace)
  o.id,
  1.0,
  ARRAY['3D Printing', 'Laser Cutter Operation', 'CNC Router Operation'],
  ARRAY[]::varchar[],
  true,
  NOW() - interval '7 days'
FROM skill_opportunities o WHERE o.title = 'Makerspace Monitor'
UNION ALL
SELECT
  24, -- Dorothy Fischer (delivery)
  o.id,
  0.95,
  ARRAY['Homebound Delivery', 'Reader Advisory', 'Customer Service'],
  ARRAY[]::varchar[],
  true,
  NOW() - interval '2 days'
FROM skill_opportunities o WHERE o.title = 'Homebound Delivery Driver'
UNION ALL
SELECT
  22, -- Jessica Campbell (patron_services)
  o.id,
  0.90,
  ARRAY['ESL Instruction', 'Multilingual Communication'],
  ARRAY[]::varchar[],
  true,
  NOW() - interval '10 days'
FROM skill_opportunities o WHERE o.title = 'ESL Conversation Group Facilitator'
UNION ALL
SELECT
  25, -- Rose Campbell (reader_advisory)
  o.id,
  0.88,
  ARRAY['Genealogy Research', 'Digital Literacy Instruction'],
  ARRAY[]::varchar[],
  true,
  NOW() - interval '4 days'
FROM skill_opportunities o WHERE o.title = 'Genealogy Research Assistant'
UNION ALL
SELECT
  18, -- Daniel O'Connor (community_outreach)
  o.id,
  0.85,
  ARRAY['Grant Writing'],
  ARRAY['Report Writing'],
  true,
  NOW() - interval '6 days'
FROM skill_opportunities o WHERE o.title = 'Grant Research Volunteer'
UNION ALL
SELECT
  20, -- Ben Taylor (shelving)
  o.id,
  0.80,
  ARRAY['Shelving & Organization'],
  ARRAY[]::varchar[],
  NULL,
  NULL
FROM skill_opportunities o WHERE o.title = 'Book Sale Organizer'
UNION ALL
SELECT
  26, -- Evelyn Wright (shelving)
  o.id,
  0.75,
  ARRAY['Shelving & Organization', 'Customer Service'],
  ARRAY[]::varchar[],
  false,
  NOW() - interval '1 day'
FROM skill_opportunities o WHERE o.title = 'Book Sale Organizer'
UNION ALL
SELECT
  19, -- Rachel Green (reader_advisory) -> Children's Program
  o.id,
  0.70,
  ARRAY['Customer Service'],
  ARRAY['Storytime Facilitation'],
  NULL,
  NULL
FROM skill_opportunities o WHERE o.title = 'Children''s Program Assistant'
UNION ALL
SELECT
  23, -- Greg Thompson -> Makerspace (partial match)
  o.id,
  0.55,
  ARRAY['3D Printing'],
  ARRAY['Laser Cutter Operation'],
  false,
  NOW() - interval '8 days'
FROM skill_opportunities o WHERE o.title = 'Makerspace Monitor'
-- Override: Greg doesn't have 3D Printing in volunteer_skills but has tech background
ON CONFLICT DO NOTHING;
