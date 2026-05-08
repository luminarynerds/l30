-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 11: Board governance
-- board_members (5), board_committees (2), board_committee_members (6),
-- board_meetings (7), agenda_items (31), meeting_attendance (35),
-- board_minutes (6), board_motions (7), board_votes (7),
-- board_votes_cast (30), board_resolutions (6), board_documents (5),
-- meeting_action_items (8)

BEGIN;

-- Reset sequences
ALTER SEQUENCE board_members_id_seq RESTART WITH 1;
ALTER SEQUENCE board_committees_id_seq RESTART WITH 1;
ALTER SEQUENCE board_committee_members_id_seq RESTART WITH 1;
ALTER SEQUENCE board_meetings_id_seq RESTART WITH 1;
ALTER SEQUENCE agenda_items_id_seq RESTART WITH 1;
ALTER SEQUENCE meeting_attendance_id_seq RESTART WITH 1;
ALTER SEQUENCE board_minutes_id_seq RESTART WITH 1;
ALTER SEQUENCE board_motions_id_seq RESTART WITH 1;
ALTER SEQUENCE board_votes_id_seq RESTART WITH 1;
ALTER SEQUENCE board_votes_cast_id_seq RESTART WITH 1;
ALTER SEQUENCE board_resolutions_id_seq RESTART WITH 1;
ALTER SEQUENCE board_documents_id_seq RESTART WITH 1;
ALTER SEQUENCE meeting_action_items_id_seq RESTART WITH 1;

-- ============================================================
-- Board Members (5 community patrons, user_ids 31-35)
-- ============================================================

INSERT INTO board_members (id, user_id, full_name, email, phone, position, term_start_date, term_end_date, is_current, bio, public_email) VALUES
(1, 31, 'Sophia Miller', 'sophia.miller@littleschittcreek.oh.us', '740-555-0131', 'Chair',
 '2024-01-01T00:00:00Z', '2026-12-31T23:59:59Z', true,
 'Retired schoolteacher with 30 years at Little Schitt Creek Elementary. Passionate about early literacy and community education.',
 'sophia.miller@littleschittcreek.oh.us'),

(2, 32, 'Mason Davis', 'mason.davis@littleschittcreek.oh.us', '740-555-0132', 'Vice Chair',
 '2024-01-01T00:00:00Z', '2026-12-31T23:59:59Z', true,
 'Owner of Davis Hardware on Main Street. Believes the library is the heart of a small town.',
 'mason.davis@littleschittcreek.oh.us'),

(3, 33, 'Isabella Rodriguez', 'isabella.rodriguez@littleschittcreek.oh.us', '740-555-0133', 'Secretary',
 '2025-01-01T00:00:00Z', '2027-12-31T23:59:59Z', true,
 'Social worker at the county health department. Advocates for accessible library services for underserved families.',
 'isabella.rodriguez@littleschittcreek.oh.us'),

(4, 34, 'Ethan Martinez', 'ethan.martinez@littleschittcreek.oh.us', '740-555-0134', 'Treasurer',
 '2025-01-01T00:00:00Z', '2027-12-31T23:59:59Z', true,
 'CPA with Martinez & Associates. Manages finances for several local nonprofits.',
 'ethan.martinez@littleschittcreek.oh.us'),

(5, 35, 'Mia Hernandez', 'mia.hernandez@littleschittcreek.oh.us', '740-555-0135', 'Member',
 '2024-01-01T00:00:00Z', '2026-12-31T23:59:59Z', true,
 'High school English teacher and book club organizer. Represents the younger generation on the board.',
 'mia.hernandez@littleschittcreek.oh.us');

-- ============================================================
-- Board Committees (2)
-- ============================================================

INSERT INTO board_committees (id, name, committee_type, status, description, purpose, responsibilities, meeting_schedule, default_meeting_location, min_members, max_members, quorum_requirement, established_date, is_public, public_description, created_by_id) VALUES
(1, 'Finance Committee', 'standing', 'active'::committee_status,
 'Oversees library budget, financial reporting, and fiscal policy.',
 'Ensure responsible stewardship of public funds and long-term financial sustainability of the library.',
 'Review monthly financial statements, prepare annual budget recommendation, oversee audit process, review major expenditures.',
 'First Tuesday of each month, 5:30 PM',
 'Library Conference Room',
 2, 5, 2,
 '2020-03-15T00:00:00Z', true,
 'The Finance Committee oversees the library''s budget, reviews financial reports, and makes recommendations on fiscal matters.',
 1),

(2, 'Programs Committee', 'standing', 'active'::committee_status,
 'Plans and evaluates library programming, outreach, and community engagement.',
 'Develop and assess library programs that serve the diverse needs of the Little Schitt Creek community.',
 'Review program proposals, evaluate attendance and impact data, recommend new programming, coordinate with community partners.',
 'Second Tuesday of each month, 5:30 PM',
 'Library Conference Room',
 2, 5, 2,
 '2020-03-15T00:00:00Z', true,
 'The Programs Committee plans and evaluates library events, reading programs, and community outreach initiatives.',
 1);

-- ============================================================
-- Board Committee Members (6: 3 per committee)
-- ============================================================

INSERT INTO board_committee_members (id, committee_id, board_member_id, role, appointed_date, term_end_date, is_active, created_by_id) VALUES
-- Finance Committee: Ethan (chair, CPA), Mason, Sophia
(1, 1, 4, 'chair'::committee_member_role, '2025-01-15T00:00:00Z', '2027-12-31T23:59:59Z', true, 1),
(2, 1, 2, 'member'::committee_member_role, '2024-01-15T00:00:00Z', '2026-12-31T23:59:59Z', true, 1),
(3, 1, 1, 'member'::committee_member_role, '2024-01-15T00:00:00Z', '2026-12-31T23:59:59Z', true, 1),

-- Programs Committee: Mia (chair, teacher), Isabella, Sophia
(4, 2, 5, 'chair'::committee_member_role, '2024-01-15T00:00:00Z', '2026-12-31T23:59:59Z', true, 1),
(5, 2, 3, 'member'::committee_member_role, '2025-01-15T00:00:00Z', '2027-12-31T23:59:59Z', true, 1),
(6, 2, 1, 'member'::committee_member_role, '2024-01-15T00:00:00Z', '2026-12-31T23:59:59Z', true, 1);

-- ============================================================
-- Board Documents (5)
-- ============================================================

INSERT INTO board_documents (id, document_type, title, description, filename, file_path, file_size_bytes, mime_type, version_number, is_current_version, status, published_date, published_by_id, is_public, is_confidential, keywords, view_count, download_count, created_by_id) VALUES
(1, 'bylaws', 'Library Board Bylaws',
 'Governing bylaws of the Little Schitt Creek Public Library Board of Trustees, adopted 2020 and amended 2024.',
 'board_bylaws_2024.pdf', '/documents/board/board_bylaws_2024.pdf',
 245760, 'application/pdf', 3, true, 'published',
 '2024-03-20T00:00:00Z', 1, true, false,
 ARRAY['bylaws', 'governance', 'board rules'], 47, 12, 1),

(2, 'report', 'Annual Report FY2025',
 'Comprehensive annual report covering library operations, finances, and program outcomes for fiscal year 2025.',
 'annual_report_fy2025.pdf', '/documents/board/annual_report_fy2025.pdf',
 1048576, 'application/pdf', 1, true, 'published',
 '2025-10-15T00:00:00Z', 1, true, false,
 ARRAY['annual report', 'statistics', 'fiscal year 2025'], 83, 29, 1),

(3, 'budget', 'FY2026 Proposed Budget',
 'Proposed operating budget for fiscal year 2026, prepared by the Finance Committee.',
 'fy2026_proposed_budget.pdf', '/documents/board/fy2026_proposed_budget.pdf',
 512000, 'application/pdf', 2, true, 'published',
 '2025-11-12T00:00:00Z', 1, true, false,
 ARRAY['budget', 'finance', 'fiscal year 2026'], 34, 8, 1),

(4, 'policy', 'Collection Development Policy',
 'Updated collection development policy including digital resources and weeding guidelines.',
 'collection_dev_policy_2025.pdf', '/documents/board/collection_dev_policy_2025.pdf',
 184320, 'application/pdf', 2, true, 'published',
 '2025-12-18T00:00:00Z', 1, true, false,
 ARRAY['collection', 'policy', 'acquisitions', 'weeding'], 21, 6, 1),

(5, 'policy', 'Meeting Room Use Policy',
 'Revised policy governing public use of library meeting rooms, including fee schedule and booking procedures.',
 'meeting_room_policy_2026.pdf', '/documents/board/meeting_room_policy_2026.pdf',
 143360, 'application/pdf', 1, true, 'published',
 '2026-02-19T00:00:00Z', 1, true, false,
 ARRAY['meeting room', 'policy', 'facilities'], 15, 4, 1);

-- ============================================================
-- Board Meetings (7: Oct 2025 - Apr 2026)
-- Third Wednesday of each month, 6:00 PM, Library Conference Room
-- ============================================================

INSERT INTO board_meetings (id, meeting_type, title, description, scheduled_date, start_time, end_time, location, is_virtual, public_comment_enabled, quorum_met, minutes_approved, notice_status, created_by_id) VALUES
-- Meeting 1: Oct 2025
(1, 'regular', 'Regular Board Meeting - October 2025',
 'Monthly board meeting covering annual report review, budget planning, and program updates.',
 '2025-10-15T18:00:00-04:00', '2025-10-15T18:00:00-04:00', '2025-10-15T19:35:00-04:00',
 'Library Conference Room', false, true, true, true, 'posted', 1),

-- Meeting 2: Nov 2025
(2, 'regular', 'Regular Board Meeting - November 2025',
 'Monthly board meeting with FY2026 budget proposal and holiday hours discussion.',
 '2025-11-19T18:00:00-05:00', '2025-11-19T18:00:00-05:00', '2025-11-19T19:45:00-05:00',
 'Library Conference Room', false, true, true, true, 'posted', 1),

-- Meeting 3: Dec 2025
(3, 'regular', 'Regular Board Meeting - December 2025',
 'Monthly board meeting with budget vote, collection policy update, and year-end review.',
 '2025-12-17T18:00:00-05:00', '2025-12-17T18:00:00-05:00', '2025-12-17T20:10:00-05:00',
 'Library Conference Room', false, true, true, true, 'posted', 1),

-- Meeting 4: Jan 2026
(4, 'regular', 'Regular Board Meeting - January 2026',
 'Monthly board meeting with new year planning and winter programming review.',
 '2026-01-21T18:00:00-05:00', '2026-01-21T18:00:00-05:00', '2026-01-21T19:20:00-05:00',
 'Library Conference Room', false, true, true, true, 'posted', 1),

-- Meeting 5: Feb 2026
(5, 'regular', 'Regular Board Meeting - February 2026',
 'Monthly board meeting with meeting room policy vote and summer reading planning.',
 '2026-02-18T18:00:00-05:00', '2026-02-18T18:00:00-05:00', '2026-02-18T19:40:00-05:00',
 'Library Conference Room', false, true, true, true, 'posted', 1),

-- Meeting 6: Mar 2026
(6, 'regular', 'Regular Board Meeting - March 2026',
 'Monthly board meeting with technology plan discussion and spring programming.',
 '2026-03-18T18:00:00-04:00', '2026-03-18T18:00:00-04:00', '2026-03-18T19:30:00-04:00',
 'Library Conference Room', false, true, true, true, 'posted', 1),

-- Meeting 7: Apr 2026 (upcoming, no end time yet)
(7, 'regular', 'Regular Board Meeting - April 2026',
 'Monthly board meeting agenda includes technology upgrade vote and summer reading program approval.',
 '2026-04-15T18:00:00-04:00', NULL, NULL,
 'Library Conference Room', false, true, NULL, false, 'posted', 1);

-- ============================================================
-- Agenda Items (4-5 per past meeting, 4 for upcoming)
-- ============================================================

INSERT INTO agenda_items (id, meeting_id, item_number, title, description, presenter, estimated_duration_minutes, sort_order, requires_action, action_type, action_taken, created_by_id) VALUES
-- Meeting 1 (Oct 2025): 4 items
(1, 1, '1', 'Call to Order and Roll Call', 'Chair calls meeting to order, secretary records attendance.', 'Sophia Miller', 5, 1, false, NULL, NULL, 1),
(2, 1, '2', 'Approval of September Minutes', 'Review and approve minutes from the September 2025 regular meeting.', 'Isabella Rodriguez', 5, 2, true, 'vote', 'Approved unanimously', 1),
(3, 1, '3', 'Annual Report Review', 'Director presents FY2025 annual report with circulation stats, program attendance, and community impact data.', 'Marlene Weldon', 30, 3, true, 'discussion', 'Report accepted; board praised outreach numbers', 1),
(4, 1, '4', 'FY2026 Budget Timeline', 'Finance Committee presents proposed timeline for FY2026 budget development.', 'Ethan Martinez', 20, 4, true, 'discussion', 'Timeline approved; first draft due November meeting', 1),

-- Meeting 2 (Nov 2025): 5 items
(5, 2, '1', 'Call to Order and Roll Call', 'Chair calls meeting to order, secretary records attendance.', 'Sophia Miller', 5, 1, false, NULL, NULL, 1),
(6, 2, '2', 'Approval of October Minutes', 'Review and approve minutes from the October 2025 regular meeting.', 'Isabella Rodriguez', 5, 2, true, 'vote', 'Approved unanimously', 1),
(7, 2, '3', 'FY2026 Budget Proposal', 'Finance Committee presents proposed FY2026 operating budget of $487,000.', 'Ethan Martinez', 30, 3, true, 'discussion', 'Budget discussed; questions on materials line item addressed', 1),
(8, 2, '4', 'Holiday Hours Schedule', 'Director presents proposed holiday closure dates for Nov 2025 - Jan 2026.', 'Marlene Weldon', 10, 4, true, 'vote', 'Holiday schedule approved 5-0', 1),
(9, 2, '5', 'Summer Reading Program Early Planning', 'Programs Committee update on 2026 summer reading program theme selection.', 'Mia Hernandez', 15, 5, true, 'discussion', 'Theme "Read Around the World" selected', 1),

-- Meeting 3 (Dec 2025): 5 items
(10, 3, '1', 'Call to Order and Roll Call', 'Chair calls meeting to order, secretary records attendance.', 'Sophia Miller', 5, 1, false, NULL, NULL, 1),
(11, 3, '2', 'Approval of November Minutes', 'Review and approve minutes from the November 2025 regular meeting.', 'Isabella Rodriguez', 5, 2, true, 'vote', 'Approved unanimously', 1),
(12, 3, '3', 'FY2026 Budget Adoption', 'Final vote on proposed FY2026 operating budget.', 'Ethan Martinez', 25, 3, true, 'vote', 'Budget adopted 5-0', 1),
(13, 3, '4', 'Collection Development Policy Update', 'Director presents revised collection development policy with digital resource guidelines.', 'Marlene Weldon', 20, 4, true, 'vote', 'Policy approved 4-1', 1),
(14, 3, '5', 'Year-End Review and 2026 Priorities', 'Board discusses accomplishments and sets priorities for the coming year.', 'Sophia Miller', 30, 5, true, 'discussion', 'Strategic priorities documented for 2026', 1),

-- Meeting 4 (Jan 2026): 4 items
(15, 4, '1', 'Call to Order and Roll Call', 'Chair calls meeting to order, secretary records attendance.', 'Sophia Miller', 5, 1, false, NULL, NULL, 1),
(16, 4, '2', 'Approval of December Minutes', 'Review and approve minutes from the December 2025 regular meeting.', 'Isabella Rodriguez', 5, 2, true, 'vote', 'Approved unanimously', 1),
(17, 4, '3', 'Winter Programming Report', 'Director reports on holiday storytime attendance, winter break teen events, and maker workshops.', 'Marlene Weldon', 20, 3, true, 'discussion', 'Board pleased with increased teen participation', 1),
(18, 4, '4', 'Meeting Room Policy Review', 'First reading of revised meeting room use policy with updated fee schedule.', 'Mason Davis', 25, 4, true, 'discussion', 'Referred to full board for February vote', 1),

-- Meeting 5 (Feb 2026): 5 items
(19, 5, '1', 'Call to Order and Roll Call', 'Chair calls meeting to order, secretary records attendance.', 'Sophia Miller', 5, 1, false, NULL, NULL, 1),
(20, 5, '2', 'Approval of January Minutes', 'Review and approve minutes from the January 2026 regular meeting.', 'Isabella Rodriguez', 5, 2, true, 'vote', 'Approved unanimously', 1),
(21, 5, '3', 'Meeting Room Policy Vote', 'Second reading and vote on revised meeting room use policy.', 'Mason Davis', 20, 3, true, 'vote', 'Policy approved 5-0', 1),
(22, 5, '4', 'Summer Reading Program Update', 'Programs Committee presents detailed plan for 2026 summer reading program.', 'Mia Hernandez', 20, 4, true, 'discussion', 'Budget of $3,500 approved for program supplies', 1),
(23, 5, '5', 'Technology Plan Discussion', 'Director presents 3-year technology plan including self-checkout kiosks and Wi-Fi upgrade.', 'Marlene Weldon', 25, 5, true, 'discussion', 'Referred to Finance Committee for cost analysis', 1),

-- Meeting 6 (Mar 2026): 4 items
(24, 6, '1', 'Call to Order and Roll Call', 'Chair calls meeting to order, secretary records attendance.', 'Sophia Miller', 5, 1, false, NULL, NULL, 1),
(25, 6, '2', 'Approval of February Minutes', 'Review and approve minutes from the February 2026 regular meeting.', 'Isabella Rodriguez', 5, 2, true, 'vote', 'Approved unanimously', 1),
(26, 6, '3', 'Technology Plan Cost Analysis', 'Finance Committee presents cost analysis for proposed 3-year technology plan.', 'Ethan Martinez', 25, 3, true, 'discussion', 'Total cost estimated at $45,000 over 3 years; grant options explored', 1),
(27, 6, '4', 'Spring and Summer Programming', 'Programs Committee presents spring event calendar and summer reading logistics.', 'Mia Hernandez', 20, 4, true, 'discussion', 'Community partners confirmed; volunteer recruitment underway', 1),

-- Meeting 7 (Apr 2026, upcoming): 4 items
(28, 7, '1', 'Call to Order and Roll Call', 'Chair calls meeting to order, secretary records attendance.', 'Sophia Miller', 5, 1, false, NULL, NULL, 1),
(29, 7, '2', 'Approval of March Minutes', 'Review and approve minutes from the March 2026 regular meeting.', 'Isabella Rodriguez', 5, 2, true, 'vote', NULL, 1),
(30, 7, '3', 'Technology Upgrade Phase 1 Vote', 'Vote on Phase 1 of technology plan: self-checkout kiosks ($18,000) funded by LSTA grant.', 'Ethan Martinez', 25, 3, true, 'vote', NULL, 1),
(31, 7, '4', 'Summer Reading Program Final Approval', 'Final approval of 2026 summer reading program budget and schedule.', 'Mia Hernandez', 20, 4, true, 'vote', NULL, 1);

-- ============================================================
-- Meeting Attendance (5 board members per meeting = 35 records)
-- user_id references users(id), so patron IDs 31-35
-- ============================================================

INSERT INTO meeting_attendance (id, meeting_id, user_id, rsvp_status, attendance_status, checked_in_at, checked_out_at, is_voting_member, is_guest, attended_remotely, created_by_id) VALUES
-- Meeting 1 (Oct 2025) - all present
(1,  1, 31, 'accepted', 'present', '2025-10-15T17:55:00-04:00', '2025-10-15T19:35:00-04:00', true, false, false, 1),
(2,  1, 32, 'accepted', 'present', '2025-10-15T17:58:00-04:00', '2025-10-15T19:35:00-04:00', true, false, false, 1),
(3,  1, 33, 'accepted', 'present', '2025-10-15T17:52:00-04:00', '2025-10-15T19:35:00-04:00', true, false, false, 1),
(4,  1, 34, 'accepted', 'present', '2025-10-15T17:57:00-04:00', '2025-10-15T19:35:00-04:00', true, false, false, 1),
(5,  1, 35, 'accepted', 'present', '2025-10-15T18:02:00-04:00', '2025-10-15T19:35:00-04:00', true, false, false, 1),

-- Meeting 2 (Nov 2025) - all present
(6,  2, 31, 'accepted', 'present', '2025-11-19T17:53:00-05:00', '2025-11-19T19:45:00-05:00', true, false, false, 1),
(7,  2, 32, 'accepted', 'present', '2025-11-19T17:56:00-05:00', '2025-11-19T19:45:00-05:00', true, false, false, 1),
(8,  2, 33, 'accepted', 'present', '2025-11-19T17:58:00-05:00', '2025-11-19T19:45:00-05:00', true, false, false, 1),
(9,  2, 34, 'accepted', 'present', '2025-11-19T17:50:00-05:00', '2025-11-19T19:45:00-05:00', true, false, false, 1),
(10, 2, 35, 'accepted', 'present', '2025-11-19T17:55:00-05:00', '2025-11-19T19:45:00-05:00', true, false, false, 1),

-- Meeting 3 (Dec 2025) - all present
(11, 3, 31, 'accepted', 'present', '2025-12-17T17:54:00-05:00', '2025-12-17T20:10:00-05:00', true, false, false, 1),
(12, 3, 32, 'accepted', 'present', '2025-12-17T17:57:00-05:00', '2025-12-17T20:10:00-05:00', true, false, false, 1),
(13, 3, 33, 'accepted', 'present', '2025-12-17T17:51:00-05:00', '2025-12-17T20:10:00-05:00', true, false, false, 1),
(14, 3, 34, 'accepted', 'present', '2025-12-17T17:55:00-05:00', '2025-12-17T20:10:00-05:00', true, false, false, 1),
(15, 3, 35, 'accepted', 'present', '2025-12-17T18:03:00-05:00', '2025-12-17T20:10:00-05:00', true, false, false, 1),

-- Meeting 4 (Jan 2026) - Mia absent (sick), 4 present
(16, 4, 31, 'accepted', 'present', '2026-01-21T17:56:00-05:00', '2026-01-21T19:20:00-05:00', true, false, false, 1),
(17, 4, 32, 'accepted', 'present', '2026-01-21T17:59:00-05:00', '2026-01-21T19:20:00-05:00', true, false, false, 1),
(18, 4, 33, 'accepted', 'present', '2026-01-21T17:53:00-05:00', '2026-01-21T19:20:00-05:00', true, false, false, 1),
(19, 4, 34, 'accepted', 'present', '2026-01-21T17:55:00-05:00', '2026-01-21T19:20:00-05:00', true, false, false, 1),
(20, 4, 35, 'declined', 'absent', NULL, NULL, true, false, false, 1),

-- Meeting 5 (Feb 2026) - all present
(21, 5, 31, 'accepted', 'present', '2026-02-18T17:52:00-05:00', '2026-02-18T19:40:00-05:00', true, false, false, 1),
(22, 5, 32, 'accepted', 'present', '2026-02-18T17:55:00-05:00', '2026-02-18T19:40:00-05:00', true, false, false, 1),
(23, 5, 33, 'accepted', 'present', '2026-02-18T17:58:00-05:00', '2026-02-18T19:40:00-05:00', true, false, false, 1),
(24, 5, 34, 'accepted', 'present', '2026-02-18T17:54:00-05:00', '2026-02-18T19:40:00-05:00', true, false, false, 1),
(25, 5, 35, 'accepted', 'present', '2026-02-18T18:01:00-05:00', '2026-02-18T19:40:00-05:00', true, false, false, 1),

-- Meeting 6 (Mar 2026) - Mason remote, rest in person
(26, 6, 31, 'accepted', 'present', '2026-03-18T17:54:00-04:00', '2026-03-18T19:30:00-04:00', true, false, false, 1),
(27, 6, 32, 'accepted', 'present', '2026-03-18T17:58:00-04:00', '2026-03-18T19:30:00-04:00', true, false, true, 1),
(28, 6, 33, 'accepted', 'present', '2026-03-18T17:55:00-04:00', '2026-03-18T19:30:00-04:00', true, false, false, 1),
(29, 6, 34, 'accepted', 'present', '2026-03-18T17:53:00-04:00', '2026-03-18T19:30:00-04:00', true, false, false, 1),
(30, 6, 35, 'accepted', 'present', '2026-03-18T17:56:00-04:00', '2026-03-18T19:30:00-04:00', true, false, false, 1),

-- Meeting 7 (Apr 2026, upcoming) - RSVPs only
(31, 7, 31, 'accepted', NULL, NULL, NULL, true, false, false, 1),
(32, 7, 32, 'accepted', NULL, NULL, NULL, true, false, false, 1),
(33, 7, 33, 'accepted', NULL, NULL, NULL, true, false, false, 1),
(34, 7, 34, 'accepted', NULL, NULL, NULL, true, false, false, 1),
(35, 7, 35, 'accepted', NULL, NULL, NULL, true, false, false, 1);

-- ============================================================
-- Board Votes (7 formal votes across meetings)
-- ============================================================

INSERT INTO board_votes (id, meeting_id, title, description, vote_type, opens_at, closes_at, status, quorum_required, passed, final_tally_yes, final_tally_no, final_tally_abstain, closed_by_id, closed_at_actual, created_by_id) VALUES
-- Vote 1: Holiday hours (Nov meeting)
(1, 2, 'Holiday Hours Schedule 2025-2026',
 'Approve proposed holiday closure schedule for November 2025 through January 2026.',
 'simple_majority', '2025-11-19T18:45:00-05:00', '2025-11-19T18:50:00-05:00',
 'closed', 3, true, 5, 0, 0, 1, '2025-11-19T18:50:00-05:00', 1),

-- Vote 2: FY2026 budget adoption (Dec meeting)
(2, 3, 'FY2026 Operating Budget Adoption',
 'Adopt the proposed FY2026 operating budget of $487,000 as recommended by the Finance Committee.',
 'simple_majority', '2025-12-17T18:40:00-05:00', '2025-12-17T18:48:00-05:00',
 'closed', 3, true, 5, 0, 0, 1, '2025-12-17T18:48:00-05:00', 1),

-- Vote 3: Collection development policy (Dec meeting)
(3, 3, 'Collection Development Policy Update',
 'Approve revised collection development policy incorporating digital resource guidelines and updated weeding criteria.',
 'simple_majority', '2025-12-17T19:10:00-05:00', '2025-12-17T19:18:00-05:00',
 'closed', 3, true, 4, 1, 0, 1, '2025-12-17T19:18:00-05:00', 1),

-- Vote 4: Meeting room policy (Feb meeting)
(4, 5, 'Meeting Room Use Policy Revision',
 'Approve revised meeting room use policy with updated fee schedule and booking procedures.',
 'simple_majority', '2026-02-18T18:35:00-05:00', '2026-02-18T18:42:00-05:00',
 'closed', 3, true, 5, 0, 0, 1, '2026-02-18T18:42:00-05:00', 1),

-- Vote 5: Summer reading budget (Feb meeting)
(5, 5, 'Summer Reading Program Budget',
 'Approve $3,500 budget allocation for 2026 Summer Reading Program supplies and prizes.',
 'simple_majority', '2026-02-18T19:00:00-05:00', '2026-02-18T19:05:00-05:00',
 'closed', 3, true, 5, 0, 0, 1, '2026-02-18T19:05:00-05:00', 1),

-- Vote 6: Technology plan referral (Mar meeting)
(6, 6, 'Refer Technology Plan to Finance Committee',
 'Refer the 3-year technology plan to the Finance Committee for detailed cost analysis and funding recommendations.',
 'simple_majority', '2026-03-18T18:50:00-04:00', '2026-03-18T18:55:00-04:00',
 'closed', 3, true, 5, 0, 0, 1, '2026-03-18T18:55:00-04:00', 1),

-- Vote 7: Technology upgrade (Apr meeting, pending)
(7, 7, 'Technology Upgrade Phase 1 Approval',
 'Approve Phase 1 of technology plan: two self-checkout kiosks ($18,000) funded through LSTA grant application.',
 'simple_majority', '2026-04-15T18:30:00-04:00', '2026-04-15T19:00:00-04:00',
 'pending', 3, NULL, NULL, NULL, NULL, NULL, NULL, 1);

-- ============================================================
-- Board Votes Cast (5 members x 6 closed votes = 30)
-- board_member_id FK references users(id), so use user_ids 31-35
-- ============================================================

INSERT INTO board_votes_cast (id, vote_id, board_member_id, choice, comment) VALUES
-- Vote 1: Holiday hours - unanimous yes
(1,  1, 31, 'yes', NULL),
(2,  1, 32, 'yes', NULL),
(3,  1, 33, 'yes', NULL),
(4,  1, 34, 'yes', NULL),
(5,  1, 35, 'yes', NULL),

-- Vote 2: Budget - unanimous yes
(6,  2, 31, 'yes', NULL),
(7,  2, 32, 'yes', NULL),
(8,  2, 33, 'yes', NULL),
(9,  2, 34, 'yes', 'Finance Committee recommends approval as presented.'),
(10, 2, 35, 'yes', NULL),

-- Vote 3: Collection policy - 4 yes, 1 no (Mason concerned about weeding pace)
(11, 3, 31, 'yes', NULL),
(12, 3, 32, 'no', 'Concerned the weeding timeline is too aggressive for our local history section.'),
(13, 3, 33, 'yes', NULL),
(14, 3, 34, 'yes', NULL),
(15, 3, 35, 'yes', 'Strong digital collection guidelines will serve our younger patrons well.'),

-- Vote 4: Meeting room policy - unanimous yes
(16, 4, 31, 'yes', NULL),
(17, 4, 32, 'yes', NULL),
(18, 4, 33, 'yes', NULL),
(19, 4, 34, 'yes', NULL),
(20, 4, 35, 'yes', NULL),

-- Vote 5: Summer reading budget - unanimous yes
(21, 5, 31, 'yes', NULL),
(22, 5, 32, 'yes', NULL),
(23, 5, 33, 'yes', 'Great to see community business partnerships for prizes.'),
(24, 5, 34, 'yes', 'Within budget parameters.'),
(25, 5, 35, 'yes', NULL),

-- Vote 6: Tech plan referral - unanimous yes
(26, 6, 31, 'yes', NULL),
(27, 6, 32, 'yes', NULL),
(28, 6, 33, 'yes', NULL),
(29, 6, 34, 'yes', 'Finance Committee will have cost analysis ready by April.'),
(30, 6, 35, 'yes', NULL);

-- ============================================================
-- Board Motions (7)
-- ============================================================

INSERT INTO board_motions (id, meeting_id, motion_type, status, motion_number, title, motion_text, rationale, moved_by_id, seconded_by_id, seconded_at, vote_id, vote_called_at, outcome_recorded_at, outcome_notes, created_by_id) VALUES
-- Motion 1: Holiday hours
(1, 2, 'main', 'passed', '2025-M-001',
 'Approve Holiday Hours Schedule',
 'Move to approve the proposed holiday closure schedule for November 2025 through January 2026 as presented by the Director.',
 'Staff need predictable holiday time; patrons need advance notice of closures.',
 2, 3, '2025-11-19T18:45:00-05:00', 1, '2025-11-19T18:46:00-05:00',
 '2025-11-19T18:50:00-05:00', 'Passed unanimously 5-0.', 1),

-- Motion 2: Adopt FY2026 budget
(2, 3, 'main', 'passed', '2025-M-002',
 'Adopt FY2026 Operating Budget',
 'Move to adopt the FY2026 operating budget of $487,000 as recommended by the Finance Committee, effective January 1, 2026.',
 'Budget reflects 2.3% increase aligned with projected levy revenue and state funding.',
 4, 1, '2025-12-17T18:40:00-05:00', 2, '2025-12-17T18:41:00-05:00',
 '2025-12-17T18:48:00-05:00', 'Passed unanimously 5-0.', 1),

-- Motion 3: Collection development policy
(3, 3, 'main', 'passed', '2025-M-003',
 'Approve Revised Collection Development Policy',
 'Move to approve the revised Collection Development Policy incorporating digital resource acquisition guidelines and updated weeding criteria.',
 'Current policy predates our digital collection expansion. Update needed to guide acquisitions.',
 5, 3, '2025-12-17T19:10:00-05:00', 3, '2025-12-17T19:11:00-05:00',
 '2025-12-17T19:18:00-05:00', 'Passed 4-1. Mason Davis voted no, citing concerns about weeding timeline for local history materials.', 1),

-- Motion 4: Meeting room policy
(4, 5, 'main', 'passed', '2026-M-001',
 'Approve Revised Meeting Room Use Policy',
 'Move to approve the revised Meeting Room Use Policy including updated fee schedule and online booking procedures, effective March 1, 2026.',
 'Current policy has not been updated since 2019. New fee schedule reflects actual costs. Online booking will reduce staff workload.',
 2, 4, '2026-02-18T18:35:00-05:00', 4, '2026-02-18T18:36:00-05:00',
 '2026-02-18T18:42:00-05:00', 'Passed unanimously 5-0.', 1),

-- Motion 5: Summer reading budget
(5, 5, 'main', 'passed', '2026-M-002',
 'Approve Summer Reading Program Budget',
 'Move to approve a budget allocation of $3,500 for the 2026 Summer Reading Program supplies, prizes, and promotional materials.',
 'Programs Committee estimates 15% participation increase based on expanded community partnerships.',
 5, 3, '2026-02-18T19:00:00-05:00', 5, '2026-02-18T19:01:00-05:00',
 '2026-02-18T19:05:00-05:00', 'Passed unanimously 5-0.', 1),

-- Motion 6: Refer tech plan
(6, 6, 'main', 'passed', '2026-M-003',
 'Refer Technology Plan to Finance Committee',
 'Move to refer the proposed 3-year technology plan to the Finance Committee for detailed cost analysis and identification of grant funding opportunities.',
 'Plan requires careful financial analysis before board can make informed decision on phased implementation.',
 1, 4, '2026-03-18T18:50:00-04:00', 6, '2026-03-18T18:51:00-04:00',
 '2026-03-18T18:55:00-04:00', 'Passed unanimously 5-0.', 1),

-- Motion 7: Upcoming tech upgrade vote (April, pending)
(7, 7, 'main', 'pending', '2026-M-004',
 'Approve Technology Upgrade Phase 1',
 'Move to approve Phase 1 of the technology upgrade plan: purchase and installation of two self-checkout kiosks at a cost of $18,000, contingent on successful LSTA grant application.',
 'Self-checkout kiosks will reduce wait times and free staff for patron assistance. LSTA grant covers 75% of cost.',
 NULL, NULL, NULL, 7, NULL,
 NULL, NULL, 1);

-- ============================================================
-- Board Resolutions (6)
-- ============================================================

INSERT INTO board_resolutions (id, resolution_number, title, status, preamble, resolution_text, summary, category, tags, originating_motion_id, meeting_id, proposed_date, proposed_by_id, adopted_date, adopted_vote_id, effective_date, is_public, published_date, published_by_id, created_by_id) VALUES
(1, '2025-R-001', 'Resolution Adopting FY2026 Operating Budget', 'adopted',
 'WHEREAS the Little Schitt Creek Public Library Board of Trustees has reviewed the proposed FY2026 operating budget prepared by the Finance Committee; and WHEREAS the proposed budget of $487,000 reflects responsible stewardship of public funds while maintaining service levels;',
 'NOW THEREFORE BE IT RESOLVED that the Board of Trustees of the Little Schitt Creek Public Library hereby adopts the FY2026 operating budget in the amount of $487,000, effective January 1, 2026.',
 'Adopted the $487,000 FY2026 operating budget.',
 'Finance', '["budget", "fiscal year 2026", "finance"]'::jsonb,
 2, 3, '2025-12-17T18:40:00-05:00', 4, '2025-12-17T18:48:00-05:00', 2,
 '2026-01-01T00:00:00-05:00', true, '2025-12-18T10:00:00-05:00', 1, 1),

(2, '2025-R-002', 'Resolution Approving Collection Development Policy', 'adopted',
 'WHEREAS the library''s collection development policy has not been comprehensively updated since 2019; and WHEREAS the library has significantly expanded its digital offerings;',
 'NOW THEREFORE BE IT RESOLVED that the Board of Trustees approves the revised Collection Development Policy, including digital resource acquisition guidelines, effective immediately.',
 'Approved updated collection development policy with digital resource guidelines.',
 'Collections', '["collection", "policy", "digital resources"]'::jsonb,
 3, 3, '2025-12-17T19:10:00-05:00', 5, '2025-12-17T19:18:00-05:00', 3,
 '2025-12-17T19:18:00-05:00', true, '2025-12-18T10:00:00-05:00', 1, 1),

(3, '2025-R-003', 'Resolution Approving Holiday Hours Schedule', 'adopted',
 'WHEREAS the Board recognizes the importance of predictable schedules for both staff and patrons;',
 'NOW THEREFORE BE IT RESOLVED that the Board of Trustees approves the holiday closure schedule for November 2025 through January 2026 as presented.',
 'Approved holiday closure schedule for winter 2025-2026.',
 'Operations', '["holiday", "hours", "schedule"]'::jsonb,
 1, 2, '2025-11-19T18:45:00-05:00', 2, '2025-11-19T18:50:00-05:00', 1,
 '2025-11-19T18:50:00-05:00', true, '2025-11-20T10:00:00-05:00', 1, 1),

(4, '2026-R-001', 'Resolution Approving Meeting Room Use Policy', 'adopted',
 'WHEREAS the current meeting room use policy was last updated in 2019; and WHEREAS the library seeks to implement online booking and a fee schedule reflecting actual costs;',
 'NOW THEREFORE BE IT RESOLVED that the Board of Trustees approves the revised Meeting Room Use Policy, including updated fee schedule and online booking procedures, effective March 1, 2026.',
 'Approved revised meeting room policy with updated fees and online booking.',
 'Facilities', '["meeting room", "policy", "facilities", "fees"]'::jsonb,
 4, 5, '2026-02-18T18:35:00-05:00', 2, '2026-02-18T18:42:00-05:00', 4,
 '2026-03-01T00:00:00-05:00', true, '2026-02-19T10:00:00-05:00', 1, 1),

(5, '2026-R-002', 'Resolution Approving Summer Reading Program Budget', 'adopted',
 'WHEREAS the annual Summer Reading Program is a cornerstone of the library''s youth services; and WHEREAS the Programs Committee projects 15% increased participation through expanded community partnerships;',
 'NOW THEREFORE BE IT RESOLVED that the Board of Trustees approves a budget allocation of $3,500 for the 2026 Summer Reading Program.',
 'Approved $3,500 budget for 2026 Summer Reading Program.',
 'Programs', '["summer reading", "budget", "youth services"]'::jsonb,
 5, 5, '2026-02-18T19:00:00-05:00', 5, '2026-02-18T19:05:00-05:00', 5,
 '2026-02-18T19:05:00-05:00', true, '2026-02-19T10:00:00-05:00', 1, 1),

(6, '2026-R-003', 'Resolution Referring Technology Plan to Finance Committee', 'adopted',
 'WHEREAS the Director has presented a 3-year technology plan including self-checkout kiosks and infrastructure upgrades; and WHEREAS the Board requires detailed cost analysis before committing funds;',
 'NOW THEREFORE BE IT RESOLVED that the Board of Trustees refers the proposed 3-year technology plan to the Finance Committee for cost analysis and grant funding identification, with report due at the April 2026 meeting.',
 'Referred technology plan to Finance Committee for cost analysis.',
 'Technology', '["technology", "finance committee", "referral"]'::jsonb,
 6, 6, '2026-03-18T18:50:00-04:00', 1, '2026-03-18T18:55:00-04:00', 6,
 '2026-03-18T18:55:00-04:00', true, '2026-03-19T10:00:00-04:00', 1, 1);

-- ============================================================
-- Board Minutes (6 past meetings)
-- ============================================================

INSERT INTO board_minutes (id, meeting_id, status, meeting_called_to_order_at, meeting_adjourned_at, members_present, members_absent, quorum_met, quorum_count, approved, approved_at, approved_by_id, approval_vote_result, plain_language_summary, prepared_by_id, prepared_at, created_by_id) VALUES
(1, 1, 'approved',
 '2025-10-15T18:02:00-04:00', '2025-10-15T19:35:00-04:00',
 '["Sophia Miller", "Mason Davis", "Isabella Rodriguez", "Ethan Martinez", "Mia Hernandez"]'::jsonb,
 '[]'::jsonb,
 true, '5 of 5',
 true, '2025-11-19T18:10:00-05:00', 1, 'Approved unanimously',
 'The board reviewed the FY2025 annual report and approved the timeline for developing the FY2026 budget. Circulation was up 8% and program attendance grew by 12%.',
 1, '2025-10-20T10:00:00-04:00', 1),

(2, 2, 'approved',
 '2025-11-19T18:01:00-05:00', '2025-11-19T19:45:00-05:00',
 '["Sophia Miller", "Mason Davis", "Isabella Rodriguez", "Ethan Martinez", "Mia Hernandez"]'::jsonb,
 '[]'::jsonb,
 true, '5 of 5',
 true, '2025-12-17T18:10:00-05:00', 1, 'Approved unanimously',
 'The board discussed the FY2026 budget proposal, approved the holiday hours schedule, and selected "Read Around the World" as the 2026 summer reading theme.',
 1, '2025-11-24T10:00:00-05:00', 1),

(3, 3, 'approved',
 '2025-12-17T18:03:00-05:00', '2025-12-17T20:10:00-05:00',
 '["Sophia Miller", "Mason Davis", "Isabella Rodriguez", "Ethan Martinez", "Mia Hernandez"]'::jsonb,
 '[]'::jsonb,
 true, '5 of 5',
 true, '2026-01-21T18:10:00-05:00', 1, 'Approved unanimously',
 'The board adopted the $487,000 FY2026 budget, approved the updated collection development policy (4-1), and set strategic priorities for 2026.',
 1, '2025-12-22T10:00:00-05:00', 1),

(4, 4, 'approved',
 '2026-01-21T18:01:00-05:00', '2026-01-21T19:20:00-05:00',
 '["Sophia Miller", "Mason Davis", "Isabella Rodriguez", "Ethan Martinez"]'::jsonb,
 '["Mia Hernandez"]'::jsonb,
 true, '4 of 5',
 true, '2026-02-18T18:10:00-05:00', 1, 'Approved unanimously',
 'With four members present, the board heard a positive winter programming report and had the first reading of the revised meeting room policy.',
 1, '2026-01-26T10:00:00-05:00', 1),

(5, 5, 'approved',
 '2026-02-18T18:02:00-05:00', '2026-02-18T19:40:00-05:00',
 '["Sophia Miller", "Mason Davis", "Isabella Rodriguez", "Ethan Martinez", "Mia Hernandez"]'::jsonb,
 '[]'::jsonb,
 true, '5 of 5',
 true, '2026-03-18T18:10:00-04:00', 1, 'Approved unanimously',
 'The board approved the meeting room policy, allocated $3,500 for summer reading, and began discussing the 3-year technology plan.',
 1, '2026-02-23T10:00:00-05:00', 1),

(6, 6, 'approved',
 '2026-03-18T18:01:00-04:00', '2026-03-18T19:30:00-04:00',
 '["Sophia Miller", "Mason Davis", "Isabella Rodriguez", "Ethan Martinez", "Mia Hernandez"]'::jsonb,
 '[]'::jsonb,
 true, '5 of 5',
 true, '2026-04-15T18:10:00-04:00', 1, 'Approved unanimously',
 'The board reviewed the Finance Committee''s technology plan cost analysis ($45,000 over 3 years) and heard spring/summer programming updates. Technology plan Phase 1 vote scheduled for April.',
 1, '2026-03-23T10:00:00-04:00', 1);

-- ============================================================
-- Meeting Action Items (8)
-- ============================================================

INSERT INTO meeting_action_items (id, meeting_id, title, description, assigned_to_id, assigned_to_name, assigned_by_id, status, priority, due_date, completed_at, progress_percentage, requires_board_update, created_by_id) VALUES
(1, 1, 'Prepare FY2026 budget first draft',
 'Finance Committee to prepare first draft of FY2026 operating budget for November meeting.',
 34, 'Ethan Martinez', 31, 'completed', 'high',
 '2025-11-12', '2025-11-10T14:00:00-05:00', 100, true, 1),

(2, 2, 'Finalize summer reading theme materials',
 'Programs Committee to develop detailed plan and budget for "Read Around the World" summer reading program.',
 35, 'Mia Hernandez', 31, 'completed', 'medium',
 '2026-02-01', '2026-01-28T16:00:00-05:00', 100, true, 1),

(3, 2, 'Post holiday hours signage',
 'Director to ensure holiday hours are posted in library, on website, and on social media.',
 1, 'Marlene Weldon', 31, 'completed', 'high',
 '2025-11-25', '2025-11-22T11:00:00-05:00', 100, false, 1),

(4, 3, 'Publish updated collection development policy',
 'Director to publish the approved collection development policy on the library website.',
 1, 'Marlene Weldon', 31, 'completed', 'medium',
 '2025-12-31', '2025-12-19T10:00:00-05:00', 100, false, 1),

(5, 4, 'Prepare meeting room policy for second reading',
 'Vice Chair to incorporate feedback from first reading and prepare policy for February vote.',
 32, 'Mason Davis', 31, 'completed', 'high',
 '2026-02-11', '2026-02-07T15:00:00-05:00', 100, true, 1),

(6, 5, 'Submit LSTA grant application for self-checkout kiosks',
 'Director to prepare and submit LSTA grant application for technology upgrade Phase 1.',
 1, 'Marlene Weldon', 34, 'in_progress', 'high',
 '2026-04-01', NULL, 75, true, 1),

(7, 6, 'Prepare technology plan cost analysis',
 'Finance Committee to complete detailed cost analysis of 3-year technology plan with grant funding options.',
 34, 'Ethan Martinez', 31, 'completed', 'high',
 '2026-04-08', '2026-04-05T09:00:00-04:00', 100, true, 1),

(8, 6, 'Recruit summer reading volunteers',
 'Programs Committee to coordinate volunteer recruitment for summer reading program.',
 35, 'Mia Hernandez', 31, 'in_progress', 'medium',
 '2026-05-15', NULL, 40, true, 1);

COMMIT;
