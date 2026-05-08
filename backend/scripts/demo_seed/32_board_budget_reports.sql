-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 32: Board reports, budget, and circulation statistics
-- board_report_templates (3), board_reports (6),
-- board_public_comment_periods (3), board_public_comments (8),
-- board_meeting_briefs (4), budget_allocations (8),
-- budget_transactions (12), funds (5), annual_reports (2),
-- circulation_statistics (12)

BEGIN;

-- Reset sequences
ALTER SEQUENCE board_report_templates_id_seq RESTART WITH 1;
ALTER SEQUENCE board_reports_id_seq RESTART WITH 1;
ALTER SEQUENCE board_public_comment_periods_id_seq RESTART WITH 1;
ALTER SEQUENCE board_public_comments_id_seq RESTART WITH 1;
ALTER SEQUENCE board_meeting_briefs_id_seq RESTART WITH 1;
ALTER SEQUENCE budget_allocations_id_seq RESTART WITH 1;
ALTER SEQUENCE budget_transactions_id_seq RESTART WITH 1;
ALTER SEQUENCE funds_id_seq RESTART WITH 1;
ALTER SEQUENCE annual_reports_id_seq RESTART WITH 1;
ALTER SEQUENCE circulation_statistics_id_seq RESTART WITH 1;

-- Clear existing data (child tables first)
DELETE FROM board_public_comments;
DELETE FROM board_public_comment_periods;
DELETE FROM board_meeting_briefs;
DELETE FROM budget_transactions;
DELETE FROM budget_allocations;
DELETE FROM board_reports;
DELETE FROM board_report_templates;
DELETE FROM funds;
DELETE FROM annual_reports;
DELETE FROM circulation_statistics;

-- ============================================================
-- Board Report Templates (3)
-- ============================================================

INSERT INTO board_report_templates (id, name, description, is_default, is_active, include_sections, colors, header_text, footer_text, created_by) VALUES
(1, 'Director''s Report', 'Monthly report from the library director covering operations, staffing, programs, and community engagement.',
 true, true,
 '["executive_summary","staffing","programs","circulation","facilities","community","upcoming"]',
 '{"primary":"#1e3a5f","secondary":"#4a90d9","accent":"#f4a261"}',
 'Little Schitt Creek Public Library — Director''s Report',
 'Prepared by Marlene Weldon, Library Director', 1),

(2, 'Financial Summary', 'Monthly financial report covering revenue, expenditures, and fund balances for board review.',
 false, true,
 '["revenue","expenditures","fund_balances","budget_variance","encumbrances","year_to_date"]',
 '{"primary":"#2d5016","secondary":"#6ba539","accent":"#f4a261"}',
 'Little Schitt Creek Public Library — Financial Summary',
 'Prepared by the Finance Committee', 1),

(3, 'Statistical Report', 'Quarterly statistical report covering circulation, patron activity, program attendance, and technology usage.',
 false, true,
 '["circulation","patron_activity","program_attendance","technology","interlibrary_loan","year_over_year"]',
 '{"primary":"#5c2d82","secondary":"#9b59b6","accent":"#f4a261"}',
 'Little Schitt Creek Public Library — Statistical Report',
 'Prepared by Library Staff', 1);

-- ============================================================
-- Board Reports (6)
-- Reports presented at board meetings (meetings 2-7)
-- ============================================================

INSERT INTO board_reports (id, title, description, report_period_start, report_period_end, template_id, status, frequency, format_generated, executive_summary, key_metrics, created_by, last_updated_by, generated_at) VALUES
(1, 'Director''s Report — November 2025',
 'Monthly director report covering October operations and upcoming holiday planning.',
 '2025-10-01T00:00:00-04:00', '2025-10-31T23:59:59-04:00',
 1, 'presented', 'monthly', 'pdf',
 'October was a strong month for circulation, with 1,247 checkouts representing a 6% increase over the same period last year. The fall reading challenge wrapped up with 89 participants completing the program. Staff completed the annual weeding project, withdrawing 312 items in poor condition. Planning is underway for extended holiday hours and the annual giving campaign.',
 '{"checkouts":1247,"new_patrons":18,"program_attendance":342,"reference_questions":156}',
 1, 1, '2025-11-17T10:00:00-05:00'),

(2, 'Financial Summary — November 2025',
 'Monthly financial report for October showing healthy fund balances ahead of year-end.',
 '2025-10-01T00:00:00-04:00', '2025-10-31T23:59:59-04:00',
 2, 'presented', 'monthly', 'pdf',
 'October expenditures totaled $14,823, tracking 2% under budget year-to-date. The general fund balance stands at $42,150. The Friends of the Library donation of $2,500 for the summer reading program has been received and deposited into the designated fund. No unexpected expenditures to report.',
 '{"total_expenditures":14823,"budget_variance":-2.1,"general_fund_balance":42150,"ytd_revenue":148500}',
 1, 1, '2025-11-17T11:00:00-05:00'),

(3, 'Director''s Report — January 2026',
 'Monthly director report covering December operations and year-end wrap-up.',
 '2025-12-01T00:00:00-05:00', '2025-12-31T23:59:59-05:00',
 1, 'presented', 'monthly', 'pdf',
 'December circulation reached 1,089 checkouts, typical for the holiday season. The annual giving campaign raised $3,200 from 47 individual donors, exceeding our $2,500 goal. Holiday story time sessions averaged 28 children per session. The HVAC system required emergency repair on December 18th, costing $1,850 from the facilities reserve. Staff completed annual inventory with a 99.1% accuracy rate.',
 '{"checkouts":1089,"new_patrons":12,"program_attendance":267,"donors":47,"giving_campaign":3200}',
 1, 1, '2026-01-19T10:00:00-05:00'),

(4, 'Statistical Report — Q4 2025',
 'Quarterly statistical report for October through December 2025.',
 '2025-10-01T00:00:00-04:00', '2025-12-31T23:59:59-05:00',
 3, 'presented', 'quarterly', 'pdf',
 'Q4 circulation totaled 3,518 items across all formats. Digital checkouts via Libby continued to grow, representing 14% of total circulation. The library served 4,890 visitors during the quarter. Interlibrary loan activity increased 8% with 67 items borrowed and 45 items lent. Public computer usage averaged 18 sessions per day.',
 '{"q4_checkouts":3518,"q4_visits":4890,"digital_percent":14,"ill_borrowed":67,"ill_lent":45,"computer_sessions_daily":18}',
 1, 1, '2026-01-19T11:30:00-05:00'),

(5, 'Director''s Report — March 2026',
 'Monthly director report covering February operations and spring planning.',
 '2026-02-01T00:00:00-05:00', '2026-02-28T23:59:59-05:00',
 1, 'presented', 'monthly', 'pdf',
 'February was a productive month despite two snow closure days. Circulation reached 1,102 checkouts. The meeting room policy revision is complete and ready for board vote. Summer reading program planning is on track with the theme "Adventure Awaits" selected. We received confirmation of our LSTA grant eligibility for the technology upgrade project. Three new volunteers completed orientation.',
 '{"checkouts":1102,"snow_days":2,"new_volunteers":3,"program_attendance":198}',
 1, 1, '2026-03-16T10:00:00-04:00'),

(6, 'Director''s Report — April 2026',
 'Monthly director report covering March operations and summer prep.',
 '2026-03-01T00:00:00-05:00', '2026-03-31T23:59:59-04:00',
 1, 'draft', 'monthly', 'pdf',
 'March circulation was strong at 1,315 checkouts, our highest monthly total since September. Spring break programming drew 156 children over four days. The technology plan cost analysis was completed by the Finance Committee. Phase 1 of the LED lighting upgrade is 60% complete. Summer reading volunteer recruitment has yielded 12 applicants so far.',
 '{"checkouts":1315,"spring_break_attendance":156,"volunteer_applicants":12,"led_upgrade_progress":60}',
 1, 1, '2026-04-13T10:00:00-04:00');

-- ============================================================
-- Board Public Comment Periods (3)
-- Tied to meetings 4, 5, and 7
-- ============================================================

INSERT INTO board_public_comment_periods (id, meeting_id, title, description, instructions, opens_at, closes_at, scheduled_start_time, max_speakers, time_per_speaker_seconds, allow_written, allow_in_person, allow_virtual, require_advance_signup, is_active, created_by_id) VALUES
(1, 4, 'Public Comment — January 2026 Meeting',
 'Open comment period for the January regular board meeting. Topics include the FY2026 budget proposal and winter programming.',
 'Each speaker is limited to 3 minutes. Written comments may be submitted in advance via email to the board secretary.',
 '2026-01-14T00:00:00-05:00', '2026-01-21T18:00:00-05:00',
 '2026-01-21T18:15:00-05:00',
 10, 180, true, true, false, false, true, 1),

(2, 5, 'Public Comment — Meeting Room Policy',
 'Comment period for the proposed meeting room policy revision. The board will vote on this policy at the February meeting.',
 'Comments on the meeting room policy draft are especially welcome. Written comments will be read into the record if the commenter cannot attend in person.',
 '2026-02-11T00:00:00-05:00', '2026-02-18T18:00:00-05:00',
 '2026-02-18T18:15:00-05:00',
 10, 180, true, true, false, false, true, 1),

(3, 7, 'Public Comment — Technology Upgrade Plan',
 'Comment period for the proposed Phase 1 technology upgrade including self-checkout kiosks and public computer replacement.',
 'The board welcomes input on the proposed technology investments. Cost analysis documents are available at the circulation desk.',
 '2026-04-08T00:00:00-04:00', '2026-04-15T18:00:00-04:00',
 '2026-04-15T18:15:00-04:00',
 10, 180, true, true, false, false, true, 1);

-- ============================================================
-- Board Public Comments (8)
-- Patron comments on library policies and operations
-- ============================================================

INSERT INTO board_public_comments (id, meeting_id, comment_type, status, commenter_name, commenter_email, is_resident, subject, comment_text, submitted_at, include_in_minutes, redact_contact_info) VALUES
(1, 4, 'written', 'accepted',
 'Margaret Hoffman', 'margaret.hoffman@email.com', true,
 'Support for extended hours',
 'I would like to express my support for the proposed budget increase for extended Saturday hours. As a retired teacher, I rely on the library for my book club materials and the Saturday morning hours are the most convenient time for me to visit. The current 10-4 schedule is too short.',
 '2026-01-18T14:30:00-05:00', true, true),

(2, 4, 'written', 'accepted',
 'Robert Schneider', 'robert.schneider@email.com', true,
 'Children''s programming request',
 'My grandchildren visit every other weekend and the Saturday story time is a highlight. I would love to see a STEM activity hour added for elementary-age kids. The school science fair showed how much interest there is. Thank you for all you do.',
 '2026-01-19T09:15:00-05:00', true, true),

(3, 4, 'in_person', 'accepted',
 'Patricia Weber', NULL, true,
 'Budget priorities',
 'I want to make sure the board knows how important the large-print collection is to our senior residents. Several of us at Schitt Creek Senior Living depend on those books. Please don''t cut the materials budget. We also appreciate the home delivery service.',
 '2026-01-21T18:20:00-05:00', true, false),

(4, 5, 'written', 'accepted',
 'James Kowalski', 'james.kowalski@email.com', true,
 'Meeting room policy — nonprofit access',
 'As president of the Little Schitt Creek Historical Society, I want to ensure the revised meeting room policy continues to allow nonprofit organizations to use the community room at no charge. We hold our monthly meetings there and it is essential to our operations.',
 '2026-02-15T11:00:00-05:00', true, true),

(5, 5, 'in_person', 'accepted',
 'Linda Martinez', NULL, true,
 'Meeting room policy — hours of use',
 'The proposed policy limits room use to library operating hours. I teach an ESL class on Tuesday evenings and sometimes we run past closing. Could the board consider allowing supervised use for 30 minutes after closing for established programs?',
 '2026-02-18T18:22:00-05:00', true, false),

(6, 5, 'written', 'accepted',
 'William Thompson', 'william.thompson@email.com', true,
 'Meeting room policy — general support',
 'I reviewed the draft policy and think the board has done a thoughtful job balancing open access with responsible use. The cleanup requirements and reservation process seem fair. I support the revision.',
 '2026-02-16T16:45:00-05:00', true, true),

(7, 7, 'written', 'accepted',
 'Susan Abadi', 'susan.abadi@email.com', true,
 'Self-checkout kiosks — accessibility',
 'I am excited about the self-checkout kiosks but want to make sure they are accessible for patrons with vision impairments. My neighbor uses a screen reader and the current checkout process requires staff assistance every time. If the kiosks have audio and large-text options, that would be wonderful.',
 '2026-04-12T10:30:00-04:00', true, true),

(8, 7, 'in_person', 'accepted',
 'Michael Wong', NULL, true,
 'Technology upgrade — public computers',
 'The public computers are painfully slow. I use them for job applications and sometimes the browser crashes in the middle of filling out a form. I fully support replacing them. I also think offering a few laptops that patrons could use at any table would be a great addition.',
 '2026-04-15T18:25:00-04:00', true, false);

-- ============================================================
-- Board Meeting Briefs (4)
-- AI-assisted summaries for upcoming meetings
-- ============================================================

INSERT INTO board_meeting_briefs (id, meeting_id, executive_summary, background_context, agenda_highlights, recommended_prep, action_items_pending, status, generated_at, created_by_id) VALUES
(1, 4, 'The January meeting focuses on the FY2026 budget proposal and winter programming results. The Finance Committee will present a balanced budget of $172,500 for board discussion. Three public comments have been received, two supporting extended hours and one requesting children''s STEM programming.',
 'This is the first meeting of 2026. The FY2026 budget was developed by the director and Finance Committee based on the strategic plan approved in October 2025. December operations ran smoothly with the exception of an emergency HVAC repair.',
 ARRAY['FY2026 Budget Proposal — first reading','Winter Programming Report','December Minutes Approval'],
 ARRAY['Review FY2026 budget document (emailed 1/14)','Review December financial statement','Read three public comments submitted in advance'],
 ARRAY['Complete annual inventory reconciliation','Submit LSTA grant pre-application','Schedule Finance Committee Q1 review'],
 'completed', '2026-01-20T08:00:00-05:00', 1),

(2, 5, 'The February meeting centers on the meeting room policy vote and summer reading program planning update. The revised policy incorporates feedback from the first reading in December. Two written and one in-person comments are expected regarding the policy.',
 'The meeting room policy revision has been in progress since November 2025 when the Programs Committee identified the need to update the 2019 policy. The draft was presented for first reading in December and revised based on board feedback.',
 ARRAY['Meeting Room Policy Vote','Summer Reading Program Update — theme and timeline','Technology Plan Discussion — initial scope'],
 ARRAY['Review revised meeting room policy (redlined copy emailed 2/11)','Review public comments on meeting room policy','Review summer reading program timeline'],
 ARRAY['Submit LSTA grant application by April 1','Finalize meeting room policy language','Begin volunteer recruitment for summer reading'],
 'completed', '2026-02-17T08:00:00-05:00', 1),

(3, 6, 'The March meeting features the technology plan cost analysis from the Finance Committee and spring/summer programming plans. The LSTA grant application has been submitted. LED lighting upgrade Phase 1 is underway.',
 'The technology upgrade plan was introduced in February. The Finance Committee was tasked with preparing a detailed cost analysis including grant funding options. Spring break programming is scheduled for the last week of March.',
 ARRAY['Technology Plan Cost Analysis — Finance Committee presentation','Spring and Summer Programming Plans','LED Lighting Upgrade Progress Report'],
 ARRAY['Review Finance Committee cost analysis memo (emailed 3/11)','Review spring break programming schedule','Review LED upgrade contractor report'],
 ARRAY['Technology Phase 1 vote scheduled for April','Summer reading volunteer orientation May 1','Complete LED upgrade Phase 1 by April 30'],
 'completed', '2026-03-17T08:00:00-04:00', 1),

(4, 7, 'The April meeting includes the vote on Technology Upgrade Phase 1 and final approval of the summer reading program. Two public comments have been received regarding the technology plan. The LSTA grant decision is expected in May.',
 'This meeting represents a decision point for the largest capital expenditure in the current strategic plan. The Finance Committee analysis shows the project is feasible with a combination of LSTA grant funds, general fund reserves, and Friends of the Library contributions.',
 ARRAY['Technology Upgrade Phase 1 Vote — self-checkout kiosks and computer replacement','Summer Reading Program Final Approval — budget and timeline','Q1 2026 Financial Review'],
 ARRAY['Review Technology Phase 1 proposal and cost analysis','Review two public comments on technology plan','Review summer reading program final budget'],
 ARRAY['Await LSTA grant decision (expected May)','Summer reading marketing launch May 15','Complete LED Phase 1 punch list'],
 'completed', '2026-04-14T08:00:00-04:00', 1);

-- ============================================================
-- Budget Allocations (8)
-- Line items against strategic_budgets id=1 (FY2026, $172,500)
-- ============================================================

INSERT INTO budget_allocations (id, budget_id, description, amount, allocation_date, purpose, initiative_id, department, authorized_by_id) VALUES
(1, 1, 'Materials — Print and Digital Collections',
 28500.00, '2026-01-01T00:00:00-05:00',
 'Books, audiobooks, DVDs, periodicals, and Libby digital lending subscription for FY2026.',
 1, 'Collection Development', 1),

(2, 1, 'Personnel — Salaries and Benefits',
 89000.00, '2026-01-01T00:00:00-05:00',
 'Staff salaries, OPERS contributions, and health insurance for 4.5 FTE positions.',
 NULL, 'Administration', 1),

(3, 1, 'Technology — Equipment and Software',
 18500.00, '2026-01-01T00:00:00-05:00',
 'ILS subscription, public computers, self-checkout kiosks, Wi-Fi infrastructure, and software licenses.',
 3, 'Technology', 1),

(4, 1, 'Facilities — Maintenance and Utilities',
 16000.00, '2026-01-01T00:00:00-05:00',
 'Utilities, janitorial supplies, building maintenance, HVAC service contract, and grounds keeping.',
 9, 'Facilities', 1),

(5, 1, 'Programs — Events and Outreach',
 8500.00, '2026-01-01T00:00:00-05:00',
 'Summer reading program, story times, adult programs, teen activities, and community outreach events.',
 6, 'Programs', 1),

(6, 1, 'Outreach — Community Partnerships',
 3500.00, '2026-01-01T00:00:00-05:00',
 'Homebound delivery, school visits, senior center partnership, and community resource navigator supplies.',
 4, 'Outreach', 1),

(7, 1, 'Professional Development — Staff Training',
 4500.00, '2026-01-01T00:00:00-05:00',
 'Conference attendance, webinar subscriptions, OLC membership, and specialized training.',
 12, 'Human Resources', 1),

(8, 1, 'Supplies — Office and Operational',
 4000.00, '2026-01-01T00:00:00-05:00',
 'Office supplies, printing, postage, processing materials, and miscellaneous operational needs.',
 NULL, 'Administration', 1);

-- ============================================================
-- Budget Transactions (12)
-- Actual spending Jan-Mar 2026 against budget_id=1
-- ============================================================

INSERT INTO budget_transactions (id, budget_id, transaction_type, description, amount, transaction_date, category, initiative_id, invoice_number, vendor, approved_by_id) VALUES
(1, 1, 'expenditure', 'Baker & Taylor — January book order',
 2340.00, '2026-01-08T00:00:00-05:00',
 'Materials', 1, 'BT-2026-0108', 'Baker & Taylor', 1),

(2, 1, 'expenditure', 'OverDrive/Libby — Q1 digital lending subscription',
 1875.00, '2026-01-15T00:00:00-05:00',
 'Materials', 1, 'OD-2026-Q1', 'OverDrive Inc.', 1),

(3, 1, 'expenditure', 'AEP Ohio — January utilities',
 1420.00, '2026-01-22T00:00:00-05:00',
 'Facilities', 9, 'AEP-JAN-2026', 'American Electric Power', 1),

(4, 1, 'expenditure', 'Innovative Interfaces — ILS monthly subscription',
 485.00, '2026-01-05T00:00:00-05:00',
 'Technology', 3, 'III-2026-01', 'Innovative Interfaces', 1),

(5, 1, 'expenditure', 'Demco — Processing supplies and book repair materials',
 287.50, '2026-02-03T00:00:00-05:00',
 'Supplies', NULL, 'DEM-2026-0203', 'Demco', 1),

(6, 1, 'expenditure', 'Baker & Taylor — February book order',
 2180.00, '2026-02-12T00:00:00-05:00',
 'Materials', 1, 'BT-2026-0212', 'Baker & Taylor', 1),

(7, 1, 'expenditure', 'AEP Ohio — February utilities',
 1385.00, '2026-02-20T00:00:00-05:00',
 'Facilities', 9, 'AEP-FEB-2026', 'American Electric Power', 1),

(8, 1, 'expenditure', 'OLC — Annual membership and conference registration',
 650.00, '2026-02-25T00:00:00-05:00',
 'Professional Development', 12, 'OLC-2026-MEM', 'Ohio Library Council', 1),

(9, 1, 'expenditure', 'Baker & Taylor — March book order',
 2510.00, '2026-03-10T00:00:00-05:00',
 'Materials', 1, 'BT-2026-0310', 'Baker & Taylor', 1),

(10, 1, 'expenditure', 'Innovative Interfaces — ILS monthly subscription',
 485.00, '2026-03-05T00:00:00-05:00',
 'Technology', 3, 'III-2026-03', 'Innovative Interfaces', 1),

(11, 1, 'expenditure', 'Scholastic — Spring break program supplies and prizes',
 412.00, '2026-03-15T00:00:00-04:00',
 'Programs', 6, 'SCH-2026-0315', 'Scholastic Inc.', 1),

(12, 1, 'expenditure', 'AEP Ohio — March utilities',
 1290.00, '2026-03-24T00:00:00-04:00',
 'Facilities', 9, 'AEP-MAR-2026', 'American Electric Power', 1);

-- ============================================================
-- Funds (5)
-- Library fund accounts for FY2026
-- ============================================================

INSERT INTO funds (id, code, name, description, fiscal_year, allocated_amount, encumbered_amount, spent_amount, status) VALUES
(1, 'GEN-2026', 'General Fund',
 'Primary operating fund for the Little Schitt Creek Public Library. Funded by local property tax levy, state PLF distribution, and fines/fees.',
 2026, 172500.00, 15320.00, 42150.00, 'active'),

(2, 'FOL-2026', 'Friends of the Library Fund',
 'Donations and fundraising proceeds from the Friends of the Little Schitt Creek Library. Used for special programs, equipment, and collection enhancements.',
 2026, 8500.00, 2500.00, 1200.00, 'active'),

(3, 'GRANT-2026', 'Grant Funds',
 'State and federal grant awards including LSTA and OLC grants. Restricted to approved project expenditures.',
 2026, 12000.00, 0.00, 0.00, 'active'),

(4, 'MEM-2026', 'Memorial Fund',
 'Donations received in memory or honor of community members. Used for collection development and special furnishings per donor wishes.',
 2026, 3200.00, 0.00, 850.00, 'active'),

(5, 'TECH-2026', 'Technology Fund',
 'Designated fund for technology infrastructure, equipment replacement, and digital services. Includes carryover from prior year capital reserve.',
 2026, 22000.00, 8500.00, 3200.00, 'active');

-- ============================================================
-- Annual Reports (2)
-- 2024 (submitted) and 2025 (in progress)
-- Small-town Ohio library, ~2,500 service population
-- ============================================================

INSERT INTO annual_reports (id, fiscal_year, state_code, library_id, library_name, library_type, status, is_validated,
 total_checkouts, total_renewals, total_returns, total_holds_placed, total_holds_filled, avg_hold_wait_days,
 items_loaned_to_other_libraries, items_borrowed_from_other_libraries, in_house_use_count, collection_turnover_rate,
 total_registered_patrons, active_patrons, new_patrons_registered,
 total_items_owned, total_titles_owned, items_added_during_year, items_withdrawn_during_year,
 electronic_titles, electronic_databases,
 total_programs_offered, total_program_attendance, avg_attendance_per_program,
 childrens_programs_count, childrens_program_attendance,
 young_adult_programs_count, young_adult_program_attendance,
 adult_programs_count, adult_program_attendance,
 total_hours_open_per_week, days_open_per_week, building_square_footage, number_of_locations, has_bookmobile,
 total_library_visits, avg_daily_visits, visits_per_capita, reference_questions_answered,
 public_computer_stations, public_computer_sessions_per_year, wifi_enabled, wifi_sessions,
 total_operating_revenue, total_operating_expenditure,
 personnel_expenditure, collection_expenditure, technology_expenditure, facility_expenditure, other_expenditure,
 expenditure_per_capita, revenue_per_capita,
 total_staff_fte, librarian_fte, other_staff_fte, volunteer_hours,
 legal_service_area_population,
 notes, highlights,
 generated_by_id, last_modified_by_id) VALUES
(1, 2024, 'OH', 'LSC-001', 'Little Schitt Creek Public Library', 'public', 'submitted', true,
 13842, 2150, 13690, 1820, 1745, 4.20,
 198, 245, 3420, 1.85,
 1850, 1420, 210,
 7480, 6200, 890, 680,
 4200, 3,
 186, 3640, 19.57,
 78, 1820,
 24, 380,
 84, 1440,
 45, 6, 4200, 1, false,
 22400, 71.34, 8.96, 1840,
 8, 4680, true, 12200,
 168000.00, 162500.00,
 86000.00, 26500.00, 15200.00, 18800.00, 16000.00,
 65.00, 67.20,
 4.50, 2.00, 2.50, 1240,
 2500,
 'Submitted to the State Library of Ohio on March 15, 2025. Validated without errors.',
 'Launched Libby digital lending in March 2024. Summer reading program drew record 142 participants. Completed LED lighting Phase 1 planning. Received $5,000 LSTA planning grant for technology assessment.',
 1, 1),

(2, 2025, 'OH', 'LSC-001', 'Little Schitt Creek Public Library', 'public', 'in_progress', false,
 14520, 2380, 14350, 1950, 1870, 3.80,
 210, 268, 3680, 1.94,
 1920, 1480, 235,
 7690, 6380, 920, 710,
 4500, 3,
 198, 3920, 19.80,
 82, 1940,
 28, 420,
 88, 1560,
 45, 6, 4200, 1, false,
 23800, 75.79, 9.52, 1960,
 8, 5020, true, 13800,
 172500.00, 168200.00,
 89000.00, 28500.00, 18500.00, 16000.00, 16200.00,
 67.28, 69.00,
 4.50, 2.00, 2.50, 1380,
 2500,
 'Data collection in progress. Fiscal year ends December 31, 2025.',
 'Circulation up 4.9% over 2024. Digital lending grew to 14% of total checkouts. New community resource navigator program launched in September. Strategic plan adopted by board in October.',
 1, 1);

-- ============================================================
-- Circulation Statistics (12)
-- Monthly stats May 2025 through April 2026
-- ============================================================

INSERT INTO circulation_statistics (id, period_start, period_end, period_type, branch_location,
 total_checkouts, total_renewals, total_holds_placed, total_holds_filled, total_returns,
 items_loaned_to_other_libraries, items_borrowed_from_other_libraries, in_house_use_count,
 collection_turnover_rate, generated_by_id, notes) VALUES
(1, '2025-05-01', '2025-05-31', 'monthly', 'Main',
 1198, 186, 162, 155, 1180,
 18, 22, 295,
 0.1600, 1, 'Strong month with spring programming boost.'),

(2, '2025-06-01', '2025-06-30', 'monthly', 'Main',
 1425, 248, 195, 188, 1402,
 22, 28, 340,
 0.1854, 1, 'Summer reading program launched June 1. Highest checkout month of the year.'),

(3, '2025-07-01', '2025-07-31', 'monthly', 'Main',
 1380, 235, 188, 180, 1365,
 20, 25, 328,
 0.1795, 1, 'Summer reading peak. 142 active participants.'),

(4, '2025-08-01', '2025-08-31', 'monthly', 'Main',
 1290, 198, 170, 163, 1275,
 17, 21, 310,
 0.1678, 1, 'Back to school transition. Summer reading wrap-up August 15.'),

(5, '2025-09-01', '2025-09-30', 'monthly', 'Main',
 1175, 178, 155, 148, 1160,
 16, 20, 285,
 0.1528, 1, 'Fall programming launch. Community resource navigator program started.'),

(6, '2025-10-01', '2025-10-31', 'monthly', 'Main',
 1247, 195, 168, 162, 1230,
 18, 23, 302,
 0.1622, 1, 'Fall reading challenge drove increased activity. Weeding project completed.'),

(7, '2025-11-01', '2025-11-30', 'monthly', 'Main',
 1182, 180, 152, 145, 1168,
 15, 20, 278,
 0.1537, 1, 'Thanksgiving week closure (2 days). Holiday hold season begins.'),

(8, '2025-12-01', '2025-12-31', 'monthly', 'Main',
 1089, 165, 148, 140, 1075,
 14, 18, 260,
 0.1416, 1, 'Holiday closures (3 days). Emergency HVAC repair Dec 18. Annual inventory completed.'),

(9, '2026-01-01', '2026-01-31', 'monthly', 'Main',
 1145, 175, 155, 148, 1130,
 16, 22, 275,
 0.1489, 1, 'Post-holiday recovery. New year patron registrations up.'),

(10, '2026-02-01', '2026-02-28', 'monthly', 'Main',
 1102, 168, 145, 138, 1088,
 15, 20, 265,
 0.1433, 1, 'Two snow closure days. Meeting room policy comment period active.'),

(11, '2026-03-01', '2026-03-31', 'monthly', 'Main',
 1315, 205, 178, 170, 1298,
 19, 24, 315,
 0.1710, 1, 'Spring break programming week drew 156 children. Highest March in 3 years.'),

(12, '2026-04-01', '2026-04-25', 'monthly', 'Main',
 985, 152, 132, 126, 972,
 14, 18, 235,
 0.1281, 1, 'Partial month through April 25. Summer reading volunteer recruitment underway.');

COMMIT;
