-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 10: Announcements and notifications
-- announcements (7), notifications (18)

BEGIN;

-- Reset sequences
ALTER SEQUENCE announcements_id_seq RESTART WITH 1;
ALTER SEQUENCE notifications_id_seq RESTART WITH 1;

-- ============================================================
-- Announcements
-- ============================================================

INSERT INTO announcements (id, title, content, summary, category, priority, status, active, pinned, starts_at, ends_at, expires_at, published_at, show_on_homepage, show_banner, dismissible, target_audience, created_at, updated_at, created_by_id, created_by_name) VALUES

-- 1: Summer Reading Program (published, important, pinned)
(1,
 'Summer Reading Program Starting June 1!',
 'Join us for our annual Summer Reading Program! This year''s theme is "Read Beyond the Beaten Path." Sign up at the front desk or online starting May 15. Prizes include gift cards to local businesses, book bundles, and a grand prize drawing for a family camping package. All ages welcome -- separate tracks for kids, teens, and adults.',
 'Annual summer reading program kicks off June 1. Sign up starting May 15.',
 'programs', 'important'::announcementpriority, 'published'::announcementstatus,
 true, true,
 '2026-05-15 00:00:00-04', '2026-08-15 23:59:59-04', '2026-08-31 23:59:59-04',
 '2026-04-20 09:00:00-04',
 true, false, true, 'all',
 '2026-04-18 14:30:00-04', '2026-04-20 09:00:00-04', 1, 'Marlene Weldon'),

-- 2: Library Closed July 4th (published, urgent, show_banner)
(2,
 'Library Closed July 4th',
 'The library and bookmobile will be closed Friday, July 4th for Independence Day. Regular hours resume Saturday, July 5th. The book drop will remain open. Due dates falling on July 4th are automatically extended to July 5th.',
 'Closed July 4th for Independence Day. Reopens July 5th.',
 'closures', 'urgent'::announcementpriority, 'published'::announcementstatus,
 true, false,
 '2026-06-20 00:00:00-04', '2026-07-05 23:59:59-04', '2026-07-06 00:00:00-04',
 '2026-04-21 10:00:00-04',
 true, true, false, 'all',
 '2026-04-21 09:45:00-04', '2026-04-21 10:00:00-04', 1, 'Marlene Weldon'),

-- 3: New 3D Printer (published, normal)
(3,
 'New 3D Printer in Makerspace!',
 'We are excited to announce a new Bambu Lab A1 3D printer in our makerspace! Staff-assisted printing is available during regular makerspace hours (Tue/Thu 2-7pm, Sat 10am-2pm). Bring your own STL files or choose from our curated design library. First print free, then $0.10/gram for filament. See the front desk to book your slot.',
 'New 3D printer available in the makerspace. First print free!',
 'services', 'normal'::announcementpriority, 'published'::announcementstatus,
 true, false,
 '2026-04-01 00:00:00-04', NULL, NULL,
 '2026-04-01 08:00:00-04',
 true, false, true, 'all',
 '2026-03-28 11:00:00-04', '2026-04-01 08:00:00-04', 6, 'Tom Nguyen'),

-- 4: Board Meeting (published, normal)
(4,
 'Board Meeting - May 15',
 'The Library Board of Trustees will hold its regular monthly meeting on Thursday, May 15 at 6:00 PM in the Community Room. Agenda items include the FY2027 budget review, summer programming plans, and an update on the strategic plan. Public comment period is available. Meeting materials will be posted 48 hours in advance.',
 'Monthly board meeting May 15 at 6pm. Public welcome.',
 'governance', 'normal'::announcementpriority, 'published'::announcementstatus,
 true, false,
 '2026-05-01 00:00:00-04', '2026-05-15 23:59:59-04', '2026-05-16 00:00:00-04',
 '2026-04-22 14:00:00-04',
 true, false, true, 'all',
 '2026-04-22 13:30:00-04', '2026-04-22 14:00:00-04', 1, 'Marlene Weldon'),

-- 5: Bookmobile Route Changes (published, important)
(5,
 'Bookmobile Route Changes',
 'Starting May 1, the bookmobile will serve two new stops: Creekside Senior Center (Wednesdays 10am-12pm) and Millfield Community Park (Fridays 3-5pm). The Thursday stop at Oak Hill has moved from 1pm to 2pm. Full updated schedule available at the front desk and on our website.',
 'New bookmobile stops starting May 1. Updated schedule available.',
 'services', 'important'::announcementpriority, 'published'::announcementstatus,
 true, false,
 '2026-04-15 00:00:00-04', NULL, NULL,
 '2026-04-15 09:00:00-04',
 true, false, true, 'all',
 '2026-04-14 16:00:00-04', '2026-04-15 09:00:00-04', 3, 'David Brooks'),

-- 6: Staff Training Day (draft, normal)
(6,
 'Staff Training Day - No Evening Hours May 20',
 'The library will close at 5:00 PM on Tuesday, May 20 for an all-staff professional development day. Morning hours (9am-5pm) are unaffected. The book drop will remain open. We apologize for any inconvenience.',
 'Early close at 5pm on May 20 for staff training.',
 'closures', 'normal'::announcementpriority, 'draft'::announcementstatus,
 false, false,
 NULL, NULL, NULL,
 NULL,
 true, false, true, 'all',
 '2026-04-23 10:00:00-04', '2026-04-23 10:00:00-04', 2, 'Stevie Leigh'),

-- 7: Welcome New Teen Librarian (archived, low)
(7,
 'Welcome New Teen Librarian!',
 'Please join us in welcoming Jordan Hall as our new Teen Services Librarian! Jordan comes to us from Columbus Metropolitan Library and brings a passion for graphic novels, gaming programs, and teen advisory boards. Stop by the teen area to say hello!',
 'Welcome Jordan Hall, our new Teen Services Librarian!',
 'staff', 'low'::announcementpriority, 'archived'::announcementstatus,
 false, false,
 '2026-02-01 00:00:00-05', '2026-03-01 23:59:59-05', '2026-03-01 23:59:59-05',
 '2026-02-01 09:00:00-05',
 true, false, true, 'all',
 '2026-01-30 15:00:00-05', '2026-03-02 00:00:00-05', 1, 'Marlene Weldon');

-- ============================================================
-- Notifications
-- ============================================================

INSERT INTO notifications (id, user_id, notification_type, status, subject, message, context_data, created_at, sent_at, read_at) VALUES

-- Sent + read notifications (older, realistic)
(1, 20, 'new_match'::notificationtype, 'sent'::notificationstatus,
 'New swap match found!',
 'A copy of "Project Hail Mary" is available for swap from another patron.',
 '{"item_title": "Project Hail Mary", "match_id": 101}',
 '2026-04-10 09:15:00-04', '2026-04-10 09:15:05-04', '2026-04-10 11:30:00-04'),

(2, 25, 'new_match'::notificationtype, 'sent'::notificationstatus,
 'New swap match found!',
 'A copy of "Demon Copperhead" is available for swap.',
 '{"item_title": "Demon Copperhead", "match_id": 102}',
 '2026-04-11 14:00:00-04', '2026-04-11 14:00:03-04', '2026-04-11 18:45:00-04'),

(3, 30, 'match_accepted'::notificationtype, 'sent'::notificationstatus,
 'Your swap match was accepted',
 'Great news! Your swap for "Remarkably Bright Creatures" has been accepted. Please bring your item to the front desk by April 20.',
 '{"item_title": "Remarkably Bright Creatures", "match_id": 98, "deadline": "2026-04-20"}',
 '2026-04-12 10:30:00-04', '2026-04-12 10:30:02-04', '2026-04-12 12:00:00-04'),

(4, 35, 'claim_approved'::notificationtype, 'sent'::notificationstatus,
 'Your hold claim was approved',
 'Your claim on "The Women" by Kristin Hannah has been approved. Pick up at the front desk within 7 days.',
 '{"item_title": "The Women", "claim_id": 55, "pickup_by": "2026-04-22"}',
 '2026-04-15 08:00:00-04', '2026-04-15 08:00:04-04', '2026-04-15 09:20:00-04'),

(5, 40, 'swap_claimed'::notificationtype, 'sent'::notificationstatus,
 'Someone claimed your swap!',
 'A patron has claimed your swap offer for "Iron Flame." Please bring it to the front desk.',
 '{"item_title": "Iron Flame", "swap_id": 77}',
 '2026-04-16 11:45:00-04', '2026-04-16 11:45:03-04', '2026-04-16 14:10:00-04'),

-- Sent but unread (recent)
(6, 45, 'new_match'::notificationtype, 'sent'::notificationstatus,
 'New swap match found!',
 'A copy of "Intermezzo" by Sally Rooney is available for swap.',
 '{"item_title": "Intermezzo", "match_id": 110}',
 '2026-04-22 16:30:00-04', '2026-04-22 16:30:02-04', NULL),

(7, 50, 'swap_expiring'::notificationtype, 'sent'::notificationstatus,
 'Your swap is expiring soon',
 'Your swap offer for "Holly" expires in 3 days. Renew or remove it from your dashboard.',
 '{"item_title": "Holly", "swap_id": 82, "expires_at": "2026-04-26"}',
 '2026-04-23 08:00:00-04', '2026-04-23 08:00:01-04', NULL),

(8, 55, 'match_accepted'::notificationtype, 'sent'::notificationstatus,
 'Your swap match was accepted',
 'Your swap for "Tomorrow, and Tomorrow, and Tomorrow" has been accepted. Bring your item to the front desk by April 30.',
 '{"item_title": "Tomorrow, and Tomorrow, and Tomorrow", "match_id": 115, "deadline": "2026-04-30"}',
 '2026-04-23 09:00:00-04', '2026-04-23 09:00:03-04', NULL),

(9, 60, 'new_match'::notificationtype, 'sent'::notificationstatus,
 'New swap match found!',
 'A copy of "The Midnight Library" is available for swap from another patron.',
 '{"item_title": "The Midnight Library", "match_id": 118}',
 '2026-04-23 10:15:00-04', '2026-04-23 10:15:02-04', NULL),

(10, 65, 'claim_approved'::notificationtype, 'sent'::notificationstatus,
 'Your hold claim was approved',
 'Your claim on "Lessons in Chemistry" has been approved. Pick up at the front desk within 7 days.',
 '{"item_title": "Lessons in Chemistry", "claim_id": 61, "pickup_by": "2026-04-30"}',
 '2026-04-23 11:00:00-04', '2026-04-23 11:00:05-04', NULL),

-- Pending (queued, not yet sent)
(11, 70, 'new_match'::notificationtype, 'pending'::notificationstatus,
 'New swap match found!',
 'A copy of "The House in the Cerulean Sea" is available for swap.',
 '{"item_title": "The House in the Cerulean Sea", "match_id": 120}',
 '2026-04-23 12:00:00-04', NULL, NULL),

(12, 75, 'swap_expiring'::notificationtype, 'pending'::notificationstatus,
 'Your swap is expiring soon',
 'Your swap offer for "Babel" expires in 2 days.',
 '{"item_title": "Babel", "swap_id": 90, "expires_at": "2026-04-25"}',
 '2026-04-23 12:05:00-04', NULL, NULL),

(13, 80, 'match_accepted'::notificationtype, 'pending'::notificationstatus,
 'Your swap match was accepted',
 'Your swap for "Fourth Wing" has been accepted. Details coming soon.',
 '{"item_title": "Fourth Wing", "match_id": 122}',
 '2026-04-23 12:10:00-04', NULL, NULL),

-- Failed (delivery error)
(14, 85, 'new_match'::notificationtype, 'failed'::notificationstatus,
 'New swap match found!',
 'A copy of "Yellowface" is available for swap.',
 '{"item_title": "Yellowface", "match_id": 105, "error": "email_bounced"}',
 '2026-04-20 09:00:00-04', NULL, NULL),

(15, 90, 'claim_approved'::notificationtype, 'failed'::notificationstatus,
 'Your hold claim was approved',
 'Your claim on "The Berry Pickers" has been approved.',
 '{"item_title": "The Berry Pickers", "claim_id": 58, "error": "smtp_timeout"}',
 '2026-04-19 15:30:00-04', NULL, NULL),

-- Cancelled
(16, 95, 'match_rejected'::notificationtype, 'cancelled'::notificationstatus,
 'Swap match update',
 'The swap match for "Spare" has been cancelled by the other party.',
 '{"item_title": "Spare", "match_id": 95}',
 '2026-04-18 13:00:00-04', NULL, NULL),

-- Staff user getting a notification
(17, 5, 'claim_rejected'::notificationtype, 'sent'::notificationstatus,
 'Claim declined',
 'Your claim on "The Great Alone" was declined because the item was already claimed by another patron.',
 '{"item_title": "The Great Alone", "claim_id": 48}',
 '2026-04-17 10:00:00-04', '2026-04-17 10:00:02-04', '2026-04-17 10:05:00-04'),

-- Patron with multiple notifications (user 20 also has notification #1)
(18, 20, 'swap_expiring'::notificationtype, 'sent'::notificationstatus,
 'Your swap is expiring soon',
 'Your swap offer for "Klara and the Sun" expires tomorrow.',
 '{"item_title": "Klara and the Sun", "swap_id": 70, "expires_at": "2026-04-24"}',
 '2026-04-23 07:00:00-04', '2026-04-23 07:00:01-04', NULL);

-- Update sequences to next available value
SELECT setval('announcements_id_seq', (SELECT MAX(id) FROM announcements));
SELECT setval('notifications_id_seq', (SELECT MAX(id) FROM notifications));

COMMIT;
