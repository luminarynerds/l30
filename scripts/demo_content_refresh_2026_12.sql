-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- One-time demo content refresh (2026-12-22). Run once, in one transaction,
-- BEFORE roll_demo_dates.sql. Fixes what weekly rolling cannot:
--   * events that piled into a single week get spread over six weeks
--   * four seasonal events and one seasonal program that earlier weekly
--     rolls had dragged into December go back to their season
--   * a QA test post that was left published goes back to draft
--   * a winter-hours announcement and two new blog posts

-- spread this week's pile-up (non-seasonal events only) over six weeks
UPDATE events SET
    start_time = start_time + make_interval(weeks => id % 6),
    end_time = end_time + make_interval(weeks => id % 6),
    updated_at = now()
WHERE start_time >= now() AND start_time < now() + INTERVAL '7 days'
  AND title !~* '\m(spring|summer|fall|autumn|winter|banned books week)\M';

-- seasonal events back into season (whole weeks, so weekday and time stay)
UPDATE events SET
    start_time = start_time + make_interval(weeks => ceil(extract(epoch FROM t.target - start_time) / 604800)::int),
    end_time = end_time + make_interval(weeks => ceil(extract(epoch FROM t.target - start_time) / 604800)::int),
    updated_at = now()
FROM (VALUES ('Craft Club: Spring Watercolors', timestamptz '2027-04-05'),
             ('Storytime: Spring Critters',     timestamptz '2027-04-05'),
             ('Summer Reading Kickoff Party',   timestamptz '2027-06-01'),
             ('Banned Books Week Kick-Off: Let Books Be', timestamptz '2027-10-03')) AS t(title, target)
WHERE events.title = t.title;

UPDATE programs SET
    program_date = (program_date + make_interval(weeks => ceil((date '2027-06-01' - program_date) / 7.0)::int))::date,
    updated_at = now()
WHERE title = 'Summer Reading Kickoff';

UPDATE blog_posts SET status = 'draft', updated_at = now()
WHERE title LIKE 'QA test post%' AND status = 'published';

-- winter hours: copies the July 4th closure notice's settings
INSERT INTO announcements (title, content, summary, category, priority, status, active, pinned,
                           starts_at, ends_at, expires_at, published_at, show_on_homepage, show_banner,
                           dismissible, target_audience, created_by_id, created_by_name, created_at, updated_at)
SELECT 'Closed December 24, 25 and January 1',
       'All branches and the bookmobile are closed December 24, December 25 and January 1. '
       || 'Book drops stay open. The online catalog, ebooks, audiobooks and databases work all week with your library card. '
       || 'Regular hours resume January 2.',
       'Closed Dec 24, Dec 25 and Jan 1. Book drops and online resources stay open.',
       category, priority, 'published', true, false,
       timestamptz '2026-12-14 07:00+00', timestamptz '2027-01-02 06:59:59+00', timestamptz '2027-01-02 07:00+00',
       timestamptz '2026-12-14 15:00+00', show_on_homepage, show_banner, dismissible, target_audience,
       created_by_id, created_by_name, now(), now()
FROM announcements WHERE title = 'Library Closed July 4th'
  AND NOT EXISTS (SELECT 1 FROM announcements WHERE title = 'Closed December 24, 25 and January 1');

INSERT INTO blog_posts (title, slug, body, tldr, author_name, author_role, status, published_at, read_time_minutes, created_at, updated_at)
SELECT v.*, now(), now() FROM (VALUES
(
 'When Snow Closes the Building',
 'when-snow-closes-the-building',
 '<p>Last February we closed for two days on short notice. The closing itself was easy. What took work was everything around it: patrons who drove in anyway, holds that expired on the shelf, a storytime full of families who never got the message. Here is the list we use now, so the next closure takes ten minutes instead of a morning.</p>'
 || '<h2>Before the first storm</h2>'
 || '<ul><li><strong>Decide who makes the call, and by when.</strong> Ours is the director, by 7 a.m., with the branch manager as backup.</li>'
 || '<li><strong>Write the messages now.</strong> A website banner, a phone greeting, a social post and a text for registered program attendees. Leave a blank for the date.</li>'
 || '<li><strong>Keep a staff call list that works without the building.</strong> Paper copy at home for whoever makes the call.</li></ul>'
 || '<h2>The morning of</h2>'
 || '<ol><li>Post the banner on the website and set the phone greeting.</li>'
 || '<li>Mark the day closed in the system so due dates and hold pickup deadlines move to the next open day. Nobody should owe anything because the roads were bad.</li>'
 || '<li>Cancel the day''s programs and message everyone who registered. Say when the program will happen instead, if you know.</li>'
 || '<li>Tell the bookmobile stops. A note to the school office or community center reaches people the website never will.</li>'
 || '<li>Point people to what still works: the catalog, ebooks, audiobooks and databases.</li></ol>'
 || '<h2>The day after</h2>'
 || '<p>Check the book drop first. It fills up. Then look at holds that came due during the closure and extend any that expired. If a program was cancelled, call the regulars. A phone call from a person beats a fourth email.</p>'
 || '<p>None of this is complicated. It just goes better when it is written down before anyone is scraping a windshield at 6:30 in the morning.</p>',
 'Closing for weather is easy. The work is everything around it: due dates, holds, programs and telling people. Here is the checklist we use so the next closure takes ten minutes.',
 'Jordan Kim', 'Digital Services Librarian', 'published', timestamptz '2026-12-16 15:00+00', 2
),
(
 'What We Count at Year End, and Why',
 'what-we-count-at-year-end',
 '<p>December is when the state report, the board''s annual review and our own budget request all want numbers. For years I pulled them the week they were due, from four places, and hoped they agreed. They usually did not. This year we decided which numbers matter before anyone asked.</p>'
 || '<h2>The numbers our board actually uses</h2>'
 || '<ul><li><strong>Active cardholders</strong>, not total cards issued. A card from 2014 that has not been used since tells us nothing.</li>'
 || '<li><strong>Circulation by format.</strong> Print, ebook, audiobook and things like hotspots and tools. The mix changes faster than the total.</li>'
 || '<li><strong>Program attendance by age group.</strong> Storytime and teen nights serve different people and get funded from different lines.</li>'
 || '<li><strong>Visits and computer sessions.</strong> These are the people who come for the building, the internet or a quiet hour, and they rarely show up in circulation.</li>'
 || '<li><strong>Outreach.</strong> Bookmobile stops, home delivery and school visits. This is often where our newest patrons start.</li></ul>'
 || '<h2>What we stopped counting</h2>'
 || '<p>Reference questions by tally sheet. We kept losing the sheets, and the number never changed a decision. We sample two weeks a year instead and write down what people asked about. That has been more useful to the board than a total ever was.</p>'
 || '<h2>What we do not collect</h2>'
 || '<p>Who borrowed what. Reports come from counts, not reading histories. When a trustee asks which neighborhoods use the library most, we answer with counts by branch and stop, not by name and address. That is a privacy decision, and we make it once, in policy, so nobody has to make it under deadline.</p>'
 || '<p>If your board meets in January, pull these now. Then you can spend the meeting on what the numbers mean, not where they came from.</p>',
 'December wants numbers for the state report, the board and the budget. Here are the five we count, the one we stopped counting, and the data we never collect.',
 'Marlene W.', 'Library Director', 'published', timestamptz '2026-12-19 15:00+00', 3
)) AS v(title, slug, body, tldr, author_name, author_role, status, published_at, read_time_minutes)
WHERE NOT EXISTS (SELECT 1 FROM blog_posts b WHERE b.slug = v.slug);
