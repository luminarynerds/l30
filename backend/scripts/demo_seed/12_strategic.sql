-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 12: Strategic planning
-- strategic_plans (1), strategic_goals (5), strategic_initiatives (13),
-- strategic_milestones (8), initiative_milestones (42),
-- strategic_kpis (8), kpi_values (17), strategic_metrics (10),
-- strategic_budgets (1), budget_items (7)

BEGIN;

-- Reset sequences
ALTER SEQUENCE strategic_plans_id_seq RESTART WITH 1;
ALTER SEQUENCE strategic_goals_id_seq RESTART WITH 1;
ALTER SEQUENCE strategic_initiatives_id_seq RESTART WITH 1;
ALTER SEQUENCE strategic_milestones_id_seq RESTART WITH 1;
ALTER SEQUENCE initiative_milestones_id_seq RESTART WITH 1;
ALTER SEQUENCE strategic_kpis_id_seq RESTART WITH 1;
ALTER SEQUENCE kpi_values_id_seq RESTART WITH 1;
ALTER SEQUENCE strategic_metrics_id_seq RESTART WITH 1;
ALTER SEQUENCE strategic_budgets_id_seq RESTART WITH 1;
ALTER SEQUENCE budget_items_id_seq RESTART WITH 1;

-- Clear existing data
DELETE FROM kpi_values;
DELETE FROM budget_items;
DELETE FROM initiative_milestones;
DELETE FROM strategic_milestones;
DELETE FROM strategic_metrics;
DELETE FROM strategic_kpis;
DELETE FROM strategic_budgets;
DELETE FROM strategic_initiatives;
DELETE FROM strategic_goals;
DELETE FROM strategic_plans;

-- ============================================================
-- Strategic Plan
-- ============================================================

INSERT INTO strategic_plans (id, title, description, period_start, period_end, mission, vision, values, status, last_reviewed, next_review, story_intro, created_by_id) VALUES
(1,
 'LSCPL Strategic Plan 2026-2029',
 'A community-driven strategic plan charting the future of Little Schitt Creek Public Library over four years.',
 '2026-01-01T00:00:00Z',
 '2029-12-31T23:59:59Z',
 'To connect every resident of Little Schitt Creek with the information, resources, and opportunities they need to thrive.',
 'A library that is the heart of our community -- welcoming, innovative, and indispensable.',
 '["Equity of access", "Intellectual freedom", "Community partnership", "Lifelong learning", "Fiscal responsibility"]',
 'active',
 '2026-04-01T10:00:00Z',
 '2026-07-01T10:00:00Z',
 'In early 2025 the board and staff embarked on a listening tour across Little Schitt Creek. What we heard shaped everything that follows.',
 1);

-- ============================================================
-- Strategic Goals (5)
-- ============================================================

INSERT INTO strategic_goals (id, plan_id, title, description, category, target_date, progress, status, owner, owner_id, priority, public_description, department, staff_can_update, is_public, display_order, approval_status, approved_by_id, approved_at) VALUES
(1, 1, 'Expand Digital Services',
 'Grow the library''s digital collection and online service offerings to meet patrons where they are.',
 'technology', '2028-12-31T23:59:59Z', 15, 'in_progress',
 'Stevie Leigh', 2, 1,
 'Making library resources available anytime, anywhere.',
 'Digital Services', true, true, 1,
 'approved', 1, '2026-01-15T09:00:00Z'),

(2, 1, 'Strengthen Community Partnerships',
 'Build and deepen relationships with local organizations, businesses, and government to amplify library impact.',
 'community', '2029-06-30T23:59:59Z', 10, 'in_progress',
 'David Brooks', 3, 2,
 'Working together to build a stronger Little Schitt Creek.',
 'Administration', true, true, 2,
 'approved', 1, '2026-01-15T09:00:00Z'),

(3, 1, 'Improve Youth Programming',
 'Create dynamic, evidence-based programs that support early literacy, STEM learning, and teen engagement.',
 'programs', '2028-06-30T23:59:59Z', 20, 'in_progress',
 'Lisa Patel', 4, 1,
 'Inspiring the next generation of readers and learners.',
 'Youth Services', true, true, 3,
 'approved', 1, '2026-01-15T09:00:00Z'),

(4, 1, 'Modernize Facilities',
 'Update the physical library space to be more flexible, accessible, and energy-efficient.',
 'facilities', '2029-12-31T23:59:59Z', 5, 'in_progress',
 'Tom Nguyen', 6, 3,
 'A library building that works for everyone.',
 'Facilities', true, true, 4,
 'approved', 1, '2026-01-15T09:00:00Z'),

(5, 1, 'Develop Staff Expertise',
 'Invest in professional development so every staff member can deliver excellent, evolving service.',
 'staff', '2029-06-30T23:59:59Z', 12, 'in_progress',
 'Janet Ruiz', 5, 2,
 'Growing our team to better serve our community.',
 'Human Resources', true, true, 5,
 'approved', 1, '2026-01-15T09:00:00Z');

-- ============================================================
-- Strategic Initiatives (13, 2-3 per goal)
-- ============================================================

INSERT INTO strategic_initiatives (id, plan_id, title, description, business_case, expected_outcomes, status, start_date, target_completion_date, estimated_budget, assigned_leader_id, team_members, priority, strategic_alignment_score, board_approved, board_approval_date, completion_percentage) VALUES
-- Goal 1: Expand Digital Services
(1, 1, 'Launch ebook and audiobook lending platform',
 'Implement a cooperative ebook lending system providing 24/7 access to digital titles.',
 'Patron surveys show 62% want digital borrowing options. Neighboring systems report 30% circulation growth after launch.',
 '["500+ digital titles available year one", "15% increase in active cardholders under 40"]',
 'in_progress', '2026-03-01T00:00:00Z', '2026-12-31T23:59:59Z',
 25000.00, 2,
 '[{"id": 9, "name": "Rachel Kim", "role": "Technical lead"}, {"id": 12, "name": "Ashley Taylor", "role": "Collection selector"}]',
 1, 9, true, '2026-02-15T00:00:00Z', 20),

(2, 1, 'Redesign library website for accessibility',
 'Full redesign of littleschitt.com to meet WCAG 2.1 AA and improve self-service features.',
 'Current site fails 14 WCAG checkpoints. 40% of patron interactions start online.',
 '["WCAG 2.1 AA compliance", "Online card registration", "Real-time hours and availability"]',
 'planned', '2026-07-01T00:00:00Z', '2027-03-31T23:59:59Z',
 12000.00, 9,
 '[{"id": 2, "name": "Stevie Leigh", "role": "Project sponsor"}]',
 2, 8, true, '2026-02-15T00:00:00Z', 0),

(3, 1, 'Expand public Wi-Fi coverage',
 'Extend Wi-Fi to the parking lot and adjacent park pavilion for after-hours access.',
 'Usage logs show 200+ daily sessions hitting capacity. After-hours access supports shift workers.',
 '["Outdoor coverage within 150ft of building", "24/7 availability"]',
 'in_progress', '2026-04-01T00:00:00Z', '2026-09-30T23:59:59Z',
 8500.00, 6,
 '[{"id": 11, "name": "Kevin Murphy", "role": "Installation coordinator"}]',
 1, 7, true, '2026-02-15T00:00:00Z', 35),

-- Goal 2: Strengthen Community Partnerships
(4, 1, 'Establish community resource navigator program',
 'Train staff to connect patrons with social services, legal aid, and health resources.',
 'Rural residents face 45-minute drives for many services. Library is the most-visited public building.',
 '["4 trained navigators on staff", "Directory of 50+ local services", "Monthly partner office hours"]',
 'in_progress', '2026-02-01T00:00:00Z', '2027-06-30T23:59:59Z',
 6000.00, 3,
 '[{"id": 7, "name": "Betty Wright", "role": "Navigator trainer"}, {"id": 8, "name": "Carlos Garcia", "role": "Outreach liaison"}]',
 1, 9, true, '2026-02-15T00:00:00Z', 25),

(5, 1, 'Partner with schools on homework help hub',
 'Co-develop an after-school homework center with tutoring support from local college volunteers.',
 'Elementary school reports 35% of students lack reliable internet at home for homework.',
 '["Staffed homework center 3-6pm weekdays", "20+ volunteer tutors", "Chromebook lending for students"]',
 'planned', '2026-09-01T00:00:00Z', '2027-05-31T23:59:59Z',
 4500.00, 4,
 '[{"id": 13, "name": "Jordan Hall", "role": "Volunteer coordinator"}]',
 2, 8, false, NULL, 0),

-- Goal 3: Improve Youth Programming
(6, 1, 'Revamp summer reading program',
 'Redesign summer reading to include STEM challenges, outdoor activities, and community service components.',
 'Participation has been flat for 3 years. National research shows multi-modal programs retain 40% more readers.',
 '["25% participation increase", "STEM component in every week", "Community service hours tracked"]',
 'in_progress', '2026-01-15T00:00:00Z', '2026-08-31T23:59:59Z',
 3500.00, 4,
 '[{"id": 12, "name": "Ashley Taylor", "role": "Program designer"}, {"id": 13, "name": "Jordan Hall", "role": "Teen liaison"}]',
 1, 9, true, '2026-01-10T00:00:00Z', 45),

(7, 1, 'Create teen makerspace area',
 'Convert underused reference area into a teen-focused makerspace with 3D printing, coding stations, and craft supplies.',
 'Teen visits dropped 18% last year. Focus groups say teens want hands-on creation spaces.',
 '["Dedicated 400 sq ft teen zone", "3D printer and 6 coding stations", "Weekly maker workshops"]',
 'planned', '2026-10-01T00:00:00Z', '2027-06-30T23:59:59Z',
 15000.00, 6,
 '[{"id": 4, "name": "Lisa Patel", "role": "Program oversight"}, {"id": 13, "name": "Jordan Hall", "role": "Teen input coordinator"}]',
 2, 8, true, '2026-02-15T00:00:00Z', 0),

(8, 1, 'Launch early literacy storytime series',
 'Develop a structured storytime curriculum aligned with Ohio early learning standards for ages 0-5.',
 'Only 22% of kindergarteners in the district enter school reading-ready. Evidence-based storytimes improve readiness by 15%.',
 '["Weekly storytimes for 3 age groups", "Take-home activity kits", "Parent workshop series"]',
 'in_progress', '2026-02-01T00:00:00Z', '2026-12-31T23:59:59Z',
 2000.00, 4,
 '[{"id": 7, "name": "Betty Wright", "role": "Storytime lead"}]',
 1, 9, true, '2026-01-10T00:00:00Z', 30),

-- Goal 4: Modernize Facilities
(9, 1, 'LED lighting and HVAC upgrade',
 'Replace all fluorescent lighting with LED and upgrade the 20-year-old HVAC system for energy efficiency.',
 'Utility costs rose 22% last year. LED conversion pays for itself in 3 years per energy audit.',
 '["30% reduction in energy costs", "Improved patron comfort", "Reduced maintenance calls"]',
 'planned', '2027-01-01T00:00:00Z', '2027-12-31T23:59:59Z',
 45000.00, 6,
 '[{"id": 11, "name": "Kevin Murphy", "role": "Project manager"}]',
 1, 7, true, '2026-02-15T00:00:00Z', 0),

(10, 1, 'ADA accessibility improvements',
 'Install automatic door openers, upgrade restrooms, and add tactile wayfinding throughout the building.',
 'Current building has 8 ADA compliance gaps identified in 2025 audit.',
 '["Full ADA compliance", "Automatic doors at all entrances", "Tactile signage throughout"]',
 'in_progress', '2026-03-01T00:00:00Z', '2027-06-30T23:59:59Z',
 22000.00, 6,
 '[{"id": 14, "name": "Frank Kovacs", "role": "Contractor liaison"}]',
 1, 8, true, '2026-02-15T00:00:00Z', 10),

(11, 1, 'Flexible furniture and quiet study rooms',
 'Replace fixed shelving on the east wall with mobile furniture and add two bookable quiet study rooms.',
 'Patron complaints about noise and inflexible seating are the #1 feedback category.',
 '["2 bookable study rooms", "Mobile shelving on east wall", "20 additional power outlets"]',
 'planned', '2027-04-01T00:00:00Z', '2027-12-31T23:59:59Z',
 18000.00, 6,
 '[]',
 3, 6, false, NULL, 0),

-- Goal 5: Develop Staff Expertise
(12, 1, 'Annual professional development program',
 'Create a structured PD calendar with monthly training, conference attendance, and peer learning circles.',
 'Staff survey shows 78% want more training. Only 2 of 15 staff attended conferences last year.',
 '["12 monthly training sessions", "4 conference attendees per year", "Peer mentoring pairs"]',
 'in_progress', '2026-01-01T00:00:00Z', '2026-12-31T23:59:59Z',
 8000.00, 5,
 '[{"id": 15, "name": "Diana Osei", "role": "Training coordinator"}]',
 1, 8, true, '2026-01-10T00:00:00Z', 30),

(13, 1, 'DEI and trauma-informed service training',
 'Provide all staff with foundational training in diversity, equity, inclusion, and trauma-informed public service.',
 'Community demographics are shifting. Staff need tools to serve all patrons with dignity.',
 '["All 15 staff complete DEI foundations", "Trauma-informed service certification", "Quarterly check-in discussions"]',
 'in_progress', '2026-03-01T00:00:00Z', '2026-12-31T23:59:59Z',
 3500.00, 5,
 '[{"id": 3, "name": "David Brooks", "role": "Facilitation support"}]',
 1, 9, true, '2026-02-15T00:00:00Z', 15);

-- ============================================================
-- Strategic Milestones (8 -- plan-level achievements)
-- ============================================================

INSERT INTO strategic_milestones (id, plan_id, goal_id, title, description, achieved_date, celebration_text, is_public, is_featured, display_order, milestone_type, approval_status, approved_by_id, approved_at, created_by_id) VALUES
(1, 1, 1, 'First 100 ebook checkouts',
 'Patrons checked out 100 digital titles within the first month of the ebook platform launch.',
 NULL, NULL, true, false, 1, 'achievement', 'approved', 1, '2026-01-15T09:00:00Z', 2),

(2, 1, 2, 'Community resource directory published',
 'Comprehensive directory of 50+ local services compiled and made available online and in print.',
 NULL, NULL, true, false, 2, 'deliverable', 'approved', 1, '2026-01-15T09:00:00Z', 3),

(3, 1, 3, 'Summer reading participation record',
 'Summer reading program surpasses previous attendance record.',
 NULL, NULL, true, true, 3, 'achievement', 'approved', 1, '2026-01-15T09:00:00Z', 4),

(4, 1, 3, 'Early literacy curriculum launched',
 'Structured storytime curriculum aligned with Ohio early learning standards goes live.',
 '2026-03-15T00:00:00Z',
 'Our littlest learners now have a research-backed path to reading readiness!',
 true, true, 4, 'deliverable', 'approved', 1, '2026-01-15T09:00:00Z', 4),

(5, 1, 4, 'ADA audit gaps closed',
 'All 8 accessibility gaps identified in the 2025 audit have been resolved.',
 NULL, NULL, true, false, 5, 'compliance', 'approved', 1, '2026-01-15T09:00:00Z', 6),

(6, 1, 4, 'LED conversion complete',
 'All fluorescent fixtures replaced with energy-efficient LED lighting.',
 NULL, NULL, true, false, 6, 'deliverable', 'pending', NULL, NULL, 6),

(7, 1, 5, 'All staff DEI certified',
 'Every staff member has completed foundational DEI and trauma-informed service training.',
 NULL, NULL, true, true, 7, 'achievement', 'approved', 1, '2026-01-15T09:00:00Z', 5),

(8, 1, 1, 'Wi-Fi reaches the park pavilion',
 'Outdoor Wi-Fi signal confirmed at the park pavilion, enabling after-hours internet access.',
 NULL, NULL, true, false, 8, 'deliverable', 'approved', 1, '2026-01-15T09:00:00Z', 6);

-- ============================================================
-- Initiative Milestones (3-5 per initiative, 42 total)
-- ============================================================

INSERT INTO initiative_milestones (id, initiative_id, title, description, target_date, completed, deliverables) VALUES
-- Initiative 1: Ebook platform
(1,  1, 'Vendor selected and contract signed', 'Evaluate 3 cooperative ebook vendors and execute agreement.', '2026-04-30T23:59:59Z', true, '["Signed vendor contract", "Implementation timeline"]'),
(2,  1, 'Catalog integration complete', 'Ebook records appear in the library OPAC with availability.', '2026-06-30T23:59:59Z', false, '["MARC records loaded", "Real-time availability display"]'),
(3,  1, 'Staff trained on platform', 'All circulation staff can assist patrons with ebook setup.', '2026-07-31T23:59:59Z', false, '["Training guide", "FAQ document"]'),
(4,  1, 'Public launch', 'Platform open to all cardholders with marketing push.', '2026-09-01T23:59:59Z', false, '["Press release", "Social media campaign", "In-branch signage"]'),

-- Initiative 2: Website redesign
(5,  2, 'Accessibility audit of current site', 'Document all WCAG 2.1 AA failures on current site.', '2026-08-31T23:59:59Z', false, '["Audit report with prioritized issues"]'),
(6,  2, 'Design mockups approved', 'Board and staff review and approve new design direction.', '2026-10-31T23:59:59Z', false, '["Approved wireframes", "Style guide"]'),
(7,  2, 'Development and testing complete', 'New site built, tested with screen readers and keyboard navigation.', '2027-02-28T23:59:59Z', false, '["Staging site URL", "Test results"]'),

-- Initiative 3: Wi-Fi expansion
(8,  3, 'Site survey and equipment ordered', 'RF survey of outdoor areas and procurement of outdoor APs.', '2026-05-15T23:59:59Z', true, '["RF survey report", "Purchase order"]'),
(9,  3, 'Outdoor access points installed', 'Mount and configure APs on building exterior and pavilion.', '2026-07-31T23:59:59Z', false, '["Installation photos", "Coverage map"]'),
(10, 3, 'Public announcement and signage', 'Announce free outdoor Wi-Fi with signage and social media.', '2026-09-30T23:59:59Z', false, '["Signage installed", "Press release"]'),

-- Initiative 4: Resource navigator
(11, 4, 'Service directory compiled', 'Research and catalog 50+ local and regional services.', '2026-04-30T23:59:59Z', true, '["Searchable directory database"]'),
(12, 4, 'Navigator training curriculum developed', 'Create training materials based on ALA social worker toolkit.', '2026-06-30T23:59:59Z', false, '["Training manual", "Role-play scenarios"]'),
(13, 4, 'First 4 staff complete navigator training', 'Intensive 2-day training with certification.', '2026-09-30T23:59:59Z', false, '["4 certified navigators"]'),

-- Initiative 5: Homework help hub
(14, 5, 'School district partnership agreement', 'MOU with Little Schitt Creek Elementary for shared programming.', '2026-10-31T23:59:59Z', false, '["Signed MOU"]'),
(15, 5, 'Volunteer tutors recruited and vetted', 'Recruit 20 college volunteers with background checks.', '2026-12-31T23:59:59Z', false, '["20 cleared volunteers"]'),
(16, 5, 'Homework center opens', 'Staffed homework center operational 3-6pm weekdays.', '2027-01-15T23:59:59Z', false, '["Operating schedule", "Tutor assignments"]'),

-- Initiative 6: Summer reading revamp
(17, 6, 'Program redesign complete', 'New multi-modal format with STEM, outdoor, and service components.', '2026-03-31T23:59:59Z', true, '["Program guide", "Weekly theme calendar"]'),
(18, 6, 'Sponsor and prize partnerships secured', 'Local businesses provide prizes and funding.', '2026-05-15T23:59:59Z', true, '["Sponsor agreements", "Prize inventory"]'),
(19, 6, 'Registration opens', 'Online and in-person registration available.', '2026-05-31T23:59:59Z', false, '["Registration form live"]'),
(20, 6, 'Program wrap-up and report', 'Final participation stats and impact report for board.', '2026-09-15T23:59:59Z', false, '["Impact report", "Participant survey results"]'),

-- Initiative 7: Teen makerspace
(21, 7, 'Teen advisory input collected', 'Survey and focus group with 30+ teens on desired features.', '2026-11-30T23:59:59Z', false, '["Survey results", "Focus group notes"]'),
(22, 7, 'Space plan and equipment list finalized', 'Architect drawings and equipment procurement plan.', '2027-01-31T23:59:59Z', false, '["Floor plan", "Equipment list with costs"]'),
(23, 7, 'Construction and installation', 'Build-out of makerspace area.', '2027-05-31T23:59:59Z', false, '["Completed space photos"]'),

-- Initiative 8: Early literacy storytimes
(24, 8, 'Curriculum developed', 'Age-appropriate curricula for baby, toddler, and preschool groups.', '2026-03-01T23:59:59Z', true, '["3 curriculum guides"]'),
(25, 8, 'Take-home kits designed', 'Activity kits with books, crafts, and parent tips.', '2026-04-30T23:59:59Z', false, '["Kit prototypes", "Supply list"]'),
(26, 8, 'Parent workshop series launched', 'Monthly workshops on reading aloud, screen time, and early math.', '2026-06-30T23:59:59Z', false, '["Workshop schedule", "Marketing materials"]'),

-- Initiative 9: LED and HVAC
(27, 9, 'Energy audit completed', 'Professional audit with ROI projections for LED and HVAC.', '2027-02-28T23:59:59Z', false, '["Audit report", "ROI analysis"]'),
(28, 9, 'Board approves contractor bids', 'Competitive bidding and board vote on contractor selection.', '2027-05-31T23:59:59Z', false, '["Board resolution", "Signed contract"]'),
(29, 9, 'Installation complete', 'LED and HVAC work finished with minimal service disruption.', '2027-11-30T23:59:59Z', false, '["Completion certificate", "Before/after energy data"]'),

-- Initiative 10: ADA improvements
(30, 10, 'Automatic doors installed', 'Power-assisted doors at main and side entrances.', '2026-06-30T23:59:59Z', false, '["Installation complete", "Inspection passed"]'),
(31, 10, 'Restroom upgrades complete', 'Accessible restroom renovations per ADA standards.', '2026-09-30T23:59:59Z', false, '["Inspection report"]'),
(32, 10, 'Tactile wayfinding installed', 'Braille signage and tactile floor guides throughout building.', '2027-03-31T23:59:59Z', false, '["Signage photos", "Compliance checklist"]'),

-- Initiative 11: Flexible furniture
(33, 11, 'Furniture vendor selected', 'Evaluate library furniture vendors for mobile shelving and seating.', '2027-05-31T23:59:59Z', false, '["Vendor comparison matrix"]'),
(34, 11, 'Study rooms constructed', 'Two enclosed study rooms built on east wall.', '2027-09-30T23:59:59Z', false, '["Completed rooms", "Booking system configured"]'),
(35, 11, 'Mobile furniture delivered and arranged', 'New furniture in place with patron orientation.', '2027-11-30T23:59:59Z', false, '["Floor layout", "Patron guide"]'),

-- Initiative 12: PD program
(36, 12, 'PD calendar published', 'Annual calendar of 12 monthly sessions distributed to all staff.', '2026-02-15T23:59:59Z', true, '["Published calendar"]'),
(37, 12, 'First conference cohort attends OLC', 'Two staff attend Ohio Library Council conference.', '2026-10-31T23:59:59Z', false, '["Conference report", "Takeaways shared at staff meeting"]'),
(38, 12, 'Peer mentoring pairs established', 'All staff matched in cross-department mentoring pairs.', '2026-06-30T23:59:59Z', false, '["Mentoring agreements"]'),

-- Initiative 13: DEI training
(39, 13, 'DEI trainer contracted', 'Select and contract with qualified DEI facilitator.', '2026-04-15T23:59:59Z', true, '["Signed contract", "Training schedule"]'),
(40, 13, 'All staff complete foundational training', 'Two-day intensive DEI foundations workshop.', '2026-08-31T23:59:59Z', false, '["Completion certificates for all staff"]'),
(41, 13, 'Trauma-informed service module delivered', 'Half-day training on trauma-informed public service.', '2026-10-31T23:59:59Z', false, '["Completion certificates"]'),
(42, 13, 'First quarterly reflection session', 'Facilitated group discussion on applying DEI principles.', '2026-12-15T23:59:59Z', false, '["Session notes", "Action items"]');

-- ============================================================
-- Strategic KPIs (8)
-- ============================================================

INSERT INTO strategic_kpis (id, plan_id, name, description, category, unit_of_measure, target_value, baseline_value, current_value, threshold_red, threshold_yellow, threshold_green, frequency, data_source, responsible_person_id, is_active, last_updated, trend_direction) VALUES
(1, 1, 'Monthly door count',
 'Total patron visits per month measured by door counter.',
 'usage', 'visits', 4500.00, 3200.00, 3400.00,
 2500.00, 3000.00, 4000.00,
 'monthly', 'Door counter system', 3, true, '2026-04-01T00:00:00Z', 'up'),

(2, 1, 'Program attendance (monthly)',
 'Total attendees across all library programs per month.',
 'programs', 'attendees', 350.00, 180.00, 210.00,
 100.00, 150.00, 250.00,
 'monthly', 'Event registration system', 4, true, '2026-04-01T00:00:00Z', 'up'),

(3, 1, 'Digital checkouts (monthly)',
 'Total ebook and audiobook checkouts per month.',
 'digital', 'checkouts', 300.00, 0.00, 0.00,
 50.00, 100.00, 200.00,
 'monthly', 'Ebook vendor dashboard', 2, true, '2026-04-01T00:00:00Z', 'stable'),

(4, 1, 'Volunteer hours (quarterly)',
 'Total volunteer hours contributed per quarter.',
 'community', 'hours', 500.00, 120.00, 145.00,
 60.00, 100.00, 300.00,
 'quarterly', 'Volunteer tracking spreadsheet', 13, true, '2026-03-31T00:00:00Z', 'up'),

(5, 1, 'Active library cards',
 'Number of cards with at least one transaction in the past 12 months.',
 'usage', 'cards', 2800.00, 1950.00, 2010.00,
 1500.00, 1800.00, 2200.00,
 'quarterly', 'ILS patron report', 2, true, '2026-03-31T00:00:00Z', 'up'),

(6, 1, 'Youth program participation (summer)',
 'Total unique participants in summer reading program.',
 'programs', 'participants', 200.00, 132.00, 132.00,
 80.00, 100.00, 160.00,
 'annually', 'Summer reading registration', 4, true, '2025-09-01T00:00:00Z', 'stable'),

(7, 1, 'Staff training hours (annual)',
 'Average professional development hours per staff member per year.',
 'staff', 'hours', 40.00, 12.00, 8.00,
 8.00, 16.00, 30.00,
 'annually', 'HR training log', 5, true, '2026-03-31T00:00:00Z', 'up'),

(8, 1, 'Energy cost reduction (%)',
 'Year-over-year reduction in utility costs after facility upgrades.',
 'facilities', 'percent', 30.00, 0.00, 0.00,
 5.00, 10.00, 20.00,
 'annually', 'Utility bills', 6, true, '2026-01-01T00:00:00Z', 'stable');

-- ============================================================
-- KPI Values (historical readings)
-- ============================================================

INSERT INTO kpi_values (id, kpi_id, value, recorded_date, notes, recorded_by_id, is_estimated, data_quality_score) VALUES
-- Door count
(1,  1, 3200.00, '2026-01-31T17:00:00Z', 'January baseline', 3, false, 9),
(2,  1, 3350.00, '2026-02-28T17:00:00Z', 'Slight increase with tax season visitors', 3, false, 9),
(3,  1, 3400.00, '2026-03-31T17:00:00Z', 'Spring break boost', 3, false, 9),

-- Program attendance
(4,  2, 180.00, '2026-01-31T17:00:00Z', 'January baseline', 4, false, 8),
(5,  2, 195.00, '2026-02-28T17:00:00Z', 'New storytime sessions started', 4, false, 8),
(6,  2, 210.00, '2026-03-31T17:00:00Z', 'Spring break programming bump', 4, false, 9),

-- Digital checkouts (not launched yet)
(7,  3, 0.00, '2026-01-31T17:00:00Z', 'Platform not yet launched', 2, false, 10),
(8,  3, 0.00, '2026-02-28T17:00:00Z', 'Platform not yet launched', 2, false, 10),
(9,  3, 0.00, '2026-03-31T17:00:00Z', 'Platform not yet launched', 2, false, 10),

-- Volunteer hours (quarterly)
(10, 4, 120.00, '2026-01-01T00:00:00Z', 'Q4 2025 carryover baseline', 13, false, 7),
(11, 4, 145.00, '2026-03-31T17:00:00Z', 'Q1 2026 -- new volunteer recruitment drive', 13, false, 8),

-- Active library cards (quarterly)
(12, 5, 1950.00, '2026-01-01T00:00:00Z', 'Baseline from year-end report', 2, false, 9),
(13, 5, 2010.00, '2026-03-31T17:00:00Z', 'Q1 2026 -- new card drive at community center', 2, false, 9),

-- Youth program (annual, just baseline)
(14, 6, 132.00, '2025-09-01T00:00:00Z', '2025 summer reading final count', 4, false, 10),

-- Staff training hours
(15, 7, 12.00, '2025-12-31T00:00:00Z', '2025 annual average', 5, false, 8),
(16, 7, 8.00, '2026-03-31T17:00:00Z', 'Q1 2026 average (annualized pace: 32 hrs)', 5, true, 7),

-- Energy cost (baseline only)
(17, 8, 0.00, '2026-01-01T00:00:00Z', 'Baseline -- upgrades not yet started', 6, false, 10);

-- ============================================================
-- Strategic Metrics (2 per goal, 10 total)
-- ============================================================

INSERT INTO strategic_metrics (id, goal_id, name, description, unit, target_value, current_value, baseline_value, data_source, update_frequency, last_updated) VALUES
(1,  1, 'Digital collection size', 'Total ebook and audiobook titles available', 'titles', 500, 0, 0, 'Vendor catalog', 'monthly', '2026-04-01T00:00:00Z'),
(2,  1, 'Website accessibility score', 'WCAG 2.1 AA compliance percentage', 'percent', 100, 42, 42, 'Accessibility audit tool', 'quarterly', '2026-04-01T00:00:00Z'),

(3,  2, 'Community partnerships active', 'Number of formal partnership agreements', 'partnerships', 15, 4, 3, 'Partnership tracker', 'quarterly', '2026-04-01T00:00:00Z'),
(4,  2, 'Resource referrals per month', 'Patron referrals to partner services', 'referrals', 30, 5, 0, 'Navigator log', 'monthly', '2026-04-01T00:00:00Z'),

(5,  3, 'Summer reading unique participants', 'Unduplicated participants in summer program', 'participants', 200, 0, 132, 'Registration system', 'annually', '2025-09-01T00:00:00Z'),
(6,  3, 'Weekly storytime attendance', 'Average weekly storytime attendance across all groups', 'attendees', 45, 28, 18, 'Program headcount', 'weekly', '2026-04-01T00:00:00Z'),

(7,  4, 'ADA compliance gaps remaining', 'Outstanding items from 2025 accessibility audit', 'gaps', 0, 6, 8, 'Audit checklist', 'quarterly', '2026-04-01T00:00:00Z'),
(8,  4, 'Annual energy cost', 'Total annual utility spend', 'dollars', 14000, 20000, 20000, 'Utility bills', 'annually', '2026-01-01T00:00:00Z'),

(9,  5, 'Average PD hours per staff', 'Mean professional development hours per employee', 'hours', 40, 8, 12, 'HR training log', 'quarterly', '2026-04-01T00:00:00Z'),
(10, 5, 'Staff with DEI certification', 'Number of staff who completed DEI foundations', 'staff', 15, 0, 0, 'Training records', 'quarterly', '2026-04-01T00:00:00Z');

-- ============================================================
-- Strategic Budget (1) + Budget Items (7)
-- ============================================================

INSERT INTO strategic_budgets (id, plan_id, name, description, fiscal_year, total_budget, allocated_amount, spent_amount, committed_amount, available_amount, status, approved_date, approved_by_id, budget_owner_id) VALUES
(1, 1, 'Strategic Plan Implementation FY2026',
 'Operating and capital budget for Year 1 initiatives of the 2026-2029 strategic plan.',
 2026, 172500.00, 135000.00, 18500.00, 42000.00, 97000.00,
 'active', '2026-01-15T09:00:00Z', 1, 1);

INSERT INTO budget_items (id, budget_id, category, subcategory, description, budgeted_amount, allocated_amount, spent_amount, remaining_amount, account_code, department, initiative_id, justification) VALUES
(1, 1, 'Technology', 'Digital collection',
 'Ebook and audiobook platform subscription and initial collection purchase.',
 25000.00, 25000.00, 5000.00, 20000.00,
 'TECH-2026-001', 'Digital Services', 1,
 'Year 1 platform fee plus 500-title starter collection.'),

(2, 1, 'Technology', 'Website',
 'Website redesign contract including accessibility remediation.',
 12000.00, 0.00, 0.00, 12000.00,
 'TECH-2026-002', 'Digital Services', 2,
 'RFP to be issued Q3 2026.'),

(3, 1, 'Technology', 'Infrastructure',
 'Outdoor Wi-Fi access points, cabling, and installation.',
 8500.00, 8500.00, 3200.00, 5300.00,
 'TECH-2026-003', 'Facilities', 3,
 'Equipment ordered; installation Q2-Q3 2026.'),

(4, 1, 'Programs', 'Youth services',
 'Summer reading prizes, STEM supplies, and early literacy kits.',
 5500.00, 5500.00, 2800.00, 2700.00,
 'PROG-2026-001', 'Youth Services', 6,
 'Covers initiatives 6 and 8 program supplies.'),

(5, 1, 'Capital', 'ADA compliance',
 'Automatic doors, restroom renovation, and tactile signage.',
 22000.00, 22000.00, 4500.00, 17500.00,
 'CAP-2026-001', 'Facilities', 10,
 'Phase 1 of multi-year ADA improvement plan.'),

(6, 1, 'Staff Development', 'Training',
 'Conference registration, trainer contracts, and PD materials.',
 11500.00, 11500.00, 3000.00, 8500.00,
 'HR-2026-001', 'Human Resources', 12,
 'Covers initiatives 12 and 13 combined.'),

(7, 1, 'Programs', 'Community outreach',
 'Resource navigator training materials and partner event costs.',
 6000.00, 6000.00, 0.00, 6000.00,
 'PROG-2026-002', 'Administration', 4,
 'Navigator program supplies and partner coordination.');

COMMIT;
