-- ============================================
-- LSC Full Data Seed: Community Features
-- ============================================

-- VOLUNTEERS
DO $$
DECLARE
  vol_emails TEXT[] := ARRAY[
    'olivia.martinez@email.com', 'james.wilson@email.com', 'daniel.oconnor@email.com',
    'rachel.green@email.com', 'ben.taylor@email.com', 'tanya.brooks@email.com',
    'jessica.campbell@email.com', 'greg.thompson@email.com', 'dorothy.fischer@email.com',
    'rose.campbell@email.com', 'evelyn.wright@email.com', 'kevin.stewart@email.com'
  ];
  v_uid INTEGER;
  roles volunteerrolecategory[] := ARRAY['delivery','programming','tech_support','shelving','reader_advisory','administrative','patron_services','community_outreach','cataloging','makerspace']::volunteerrolecategory[];
  bios TEXT[] := ARRAY[
    'Passionate about helping kids discover reading. Retired teacher.',
    'Tech enthusiast who loves helping seniors learn computers.',
    'Avid gardener and community organizer.',
    'Book club leader and literacy advocate.',
    'College student studying library science.',
    'Local business owner giving back to the community.',
    'Stay-at-home parent who loves organizing events.',
    'Retired IT professional volunteering for tech workshops.',
    'Long-time library supporter and Friends of the Library member.',
    'Former English teacher passionate about adult literacy.',
    'Excited to start volunteering at the library!',
    'Eager to help in any way I can!'
  ];
  i INTEGER;
  vol_id INTEGER;
BEGIN
  FOR i IN 1..array_length(vol_emails, 1) LOOP
    SELECT id INTO v_uid FROM users WHERE email = vol_emails[i];
    IF v_uid IS NOT NULL THEN
      INSERT INTO volunteers (user_id, status, primary_role_category, secondary_role_categories, phone, max_hours_per_week, total_hours, total_shifts, start_date, bio)
      VALUES (
        v_uid,
        CASE WHEN i <= 10 THEN 'active'::volunteerstatus ELSE 'pending_approval'::volunteerstatus END,
        roles[1 + ((i-1) % array_length(roles, 1))],
        ARRAY[roles[1 + (i % array_length(roles, 1))]::text],
        '555-' || LPAD((2000 + i)::text, 4, '0'),
        CASE WHEN i <= 8 THEN 10 ELSE 5 END,
        CASE WHEN i <= 10 THEN (20 + (random() * 200)::int) ELSE 0 END,
        CASE WHEN i <= 10 THEN (5 + (random() * 50)::int) ELSE 0 END,
        CASE WHEN i <= 10 THEN CURRENT_DATE - (90 + (random() * 365)::int) ELSE NULL END,
        bios[i]
      ) ON CONFLICT (user_id) DO NOTHING
      RETURNING id INTO vol_id;

      -- Add hour logs for active volunteers
      IF vol_id IS NOT NULL AND i <= 10 THEN
        FOR i IN 1..((5 + random() * 10)::int) LOOP
          INSERT INTO general_volunteer_hour_logs (volunteer_id, hours, log_date, notes, status)
          VALUES (
            vol_id,
            (2 + random() * 4)::numeric(3,1),
            CURRENT_DATE - (random() * 60)::int,
            (ARRAY['Shelved returns', 'Helped at storytime', 'Tech help desk', 'Book sale prep', 'Garden maintenance', 'Delivery route', 'Craft program prep', 'Tutoring session'])[1 + (random() * 7)::int],
            CASE WHEN random() > 0.2 THEN 'verified' ELSE 'submitted' END
          );
        END LOOP;
      END IF;
    END IF;
  END LOOP;
END $$;


-- BOOK CLUBS
INSERT INTO book_clubs (name, description, created_by_id, status, max_members, is_public, meeting_frequency)
VALUES
('Page Turners', 'Contemporary fiction lovers meet monthly to discuss the latest bestsellers. Lively debates guaranteed!', (SELECT id FROM users WHERE email = 'rachel.green@email.com'), 'active', 20, true, 'monthly'),
('Mystery & Mayhem', 'For fans of whodunits, thrillers, and detective fiction.', (SELECT id FROM users WHERE email = 'olivia.martinez@email.com'), 'active', 15, true, 'monthly'),
('Sci-Fi & Fantasy Guild', 'Explore strange new worlds and magical realms. YA and adult speculative fiction welcome.', (SELECT id FROM users WHERE email = 'james.wilson@email.com'), 'active', 15, true, 'biweekly'),
('Non-Fiction Nerds', 'History, science, memoir, and more. We read it if it''s real (mostly).', (SELECT id FROM users WHERE email = 'greg.thompson@email.com'), 'active', 12, true, 'monthly'),
('Teen Book Squad', 'By teens, for teens! We pick our own books and have our own opinions. Ages 13-18.', (SELECT id FROM users WHERE email = 'zoe.huang@email.com'), 'active', 15, true, 'biweekly'),
('Stroller Stories', 'For parents of little ones who still want to read! Babies welcome at meetings.', (SELECT id FROM users WHERE email = 'emma.dubois@email.com'), 'active', 12, true, 'monthly'),
('Classics Revisited', 'Rediscovering timeless literature. This month: a 19th century masterwork.', (SELECT id FROM users WHERE email = 'dorothy.fischer@email.com'), 'active', 10, true, 'monthly'),
('Graphic Novel Club', 'Comics, manga, and graphic novels for all ages.', (SELECT id FROM users WHERE email = 'ethan.park@email.com'), 'active', 12, true, 'monthly');

-- Book club members
DO $$
DECLARE
  club RECORD;
  patron_ids INTEGER[];
  i INTEGER;
  member_count INTEGER;
BEGIN
  SELECT ARRAY(SELECT id FROM users WHERE role = 'PATRON' AND patron_status = 'ACTIVE' ORDER BY random()) INTO patron_ids;
  FOR club IN SELECT id, created_by_id FROM book_clubs WHERE name IN ('Page Turners','Mystery & Mayhem','Sci-Fi & Fantasy Guild','Non-Fiction Nerds','Teen Book Squad','Stroller Stories','Classics Revisited','Graphic Novel Club') LOOP
    INSERT INTO book_club_members (book_club_id, user_id, role) VALUES (club.id, club.created_by_id, 'admin') ON CONFLICT DO NOTHING;
    member_count := 5 + (random() * 7)::int;
    FOR i IN 1..LEAST(member_count, array_length(patron_ids, 1)) LOOP
      IF patron_ids[i] != club.created_by_id THEN
        INSERT INTO book_club_members (book_club_id, user_id, role)
        VALUES (club.id, patron_ids[i], CASE WHEN i = 1 THEN 'facilitator' ELSE 'member' END)
        ON CONFLICT DO NOTHING;
      END IF;
    END LOOP;
  END LOOP;
END $$;

-- Book club meetings
DO $$
DECLARE
  club RECORD;
  item_ids INTEGER[];
BEGIN
  SELECT ARRAY(SELECT id FROM catalog_items WHERE item_type = 'book' ORDER BY random()) INTO item_ids;
  FOR club IN SELECT id FROM book_clubs LOOP
    INSERT INTO book_club_meetings (book_club_id, title, description, catalog_item_id, status, meeting_date, location, notes)
    VALUES (club.id, 'February Discussion', 'Monthly book discussion', item_ids[1 + (club.id % array_length(item_ids, 1))], 'completed', NOW() - interval '14 days', 'Main Library - Meeting Room A', 'Great discussion! 8 members attended.');
    INSERT INTO book_club_meetings (book_club_id, title, description, catalog_item_id, status, meeting_date, location)
    VALUES (club.id, 'March Discussion', 'Monthly book discussion - new title!', item_ids[1 + ((club.id + 5) % array_length(item_ids, 1))], 'planned', NOW() + interval '14 days' + (club.id || ' days')::interval,
      CASE WHEN club.id % 3 = 0 THEN 'Downtown Branch' WHEN club.id % 3 = 1 THEN 'Main Library - Meeting Room A' ELSE 'Elmdale Branch' END);
  END LOOP;
END $$;


-- ROOMS
INSERT INTO rooms (name, description, branch_id, room_type, capacity, floor, room_number, amenities, requires_approval, max_duration_minutes, advance_booking_days, is_active)
VALUES
('Meeting Room A', 'Large meeting room with projector, whiteboard, and conference phone.', 5, 'meeting_room', 20, '1st Floor', '101', ARRAY['WiFi', 'Projector', 'Whiteboard', 'Conference Phone'], false, 180, 30, true),
('Meeting Room B', 'Medium meeting room suitable for small groups.', 5, 'meeting_room', 10, '1st Floor', '102', ARRAY['WiFi', 'Whiteboard'], false, 120, 14, true),
('Study Room 1', 'Quiet individual study room.', 5, 'study_room', 2, '2nd Floor', '201', ARRAY['WiFi', 'Power Outlets'], false, 120, 7, true),
('Study Room 2', 'Quiet individual study room.', 5, 'study_room', 2, '2nd Floor', '202', ARRAY['WiFi', 'Power Outlets'], false, 120, 7, true),
('Study Room 3', 'Group study room for up to 4.', 5, 'study_room', 4, '2nd Floor', '203', ARRAY['WiFi', 'Power Outlets', 'Whiteboard'], false, 180, 7, true),
('Computer Lab', 'Lab with 12 workstations.', 5, 'computer_lab', 12, '1st Floor', '110', ARRAY['WiFi', 'Computers', 'Projector'], true, 120, 30, true),
('Community Room', 'Large multipurpose room for events.', 5, 'event_space', 80, '1st Floor', '100', ARRAY['WiFi', 'Projector', 'Sound System'], true, 240, 60, true),
('Downtown Meeting Room', 'Meeting room at Downtown Branch.', 6, 'meeting_room', 12, '1st Floor', 'D101', ARRAY['WiFi', 'TV Screen', 'Whiteboard'], false, 120, 14, true),
('Downtown Study Room', 'Study room at Downtown Branch.', 6, 'study_room', 4, '1st Floor', 'D102', ARRAY['WiFi', 'Power Outlets'], false, 120, 7, true),
('Elmdale Community Room', 'Flexible space at Elmdale Branch.', 7, 'event_space', 40, '1st Floor', 'E100', ARRAY['WiFi', 'Projector', 'Whiteboard'], true, 180, 30, true);

-- Room reservations
DO $$
DECLARE
  room_ids INTEGER[];
  patron_ids INTEGER[];
  r_id INTEGER;
  p_id INTEGER;
  i INTEGER;
  start_ts TIMESTAMP;
  res_status reservationstatus;
BEGIN
  SELECT ARRAY(SELECT id FROM rooms WHERE is_active = true) INTO room_ids;
  SELECT ARRAY(SELECT id FROM users WHERE role = 'PATRON' AND patron_status = 'ACTIVE' ORDER BY random() LIMIT 20) INTO patron_ids;

  FOR i IN 1..25 LOOP
    r_id := room_ids[1 + (i % array_length(room_ids, 1))];
    p_id := patron_ids[1 + (i % array_length(patron_ids, 1))];

    IF i <= 8 THEN
      start_ts := (CURRENT_DATE - (1 + (random() * 14)::int)) + ((9 + (random() * 8)::int) || ':00:00')::time;
      res_status := 'completed';
    ELSIF i <= 18 THEN
      start_ts := (CURRENT_DATE + (1 + (random() * 14)::int)) + ((9 + (random() * 8)::int) || ':00:00')::time;
      res_status := 'confirmed';
    ELSE
      start_ts := (CURRENT_DATE + (3 + (random() * 21)::int)) + ((10 + (random() * 6)::int) || ':00:00')::time;
      res_status := 'pending';
    END IF;

    INSERT INTO room_reservations (room_id, patron_id, start_time, end_time, status, purpose, attendee_count, is_recurring, is_staff_override, occupancy_sensor_active, is_walkin)
    VALUES (r_id, p_id, start_ts, start_ts + interval '2 hours', res_status,
      (ARRAY['Study group', 'Tutoring', 'Book club', 'Community meeting', 'Interview prep', 'Quiet study', 'Project work', 'Writing group'])[1 + (random() * 7)::int],
      1 + (random() * 8)::int, false, false, false, false);
  END LOOP;
END $$;


-- ANNOUNCEMENTS
INSERT INTO announcements (title, content, priority, active, starts_at, ends_at, show_on_homepage, show_banner, dismissible, target_audience, created_by_id)
VALUES
('Spring Break Hours', 'All branches will operate on modified hours March 10-14. Main Library: 10am-6pm. Branches: 10am-5pm.', 'important', true, NOW(), NOW() + interval '21 days', true, false, true, 'all', (SELECT id FROM users WHERE email = 'director@lsc.org')),
('Friends Book Sale - March 15-17', 'Huge book sale at Main Library! Hardcovers $2, paperbacks $1, children''s books 50 cents.', 'normal', true, NOW(), NOW() + interval '25 days', true, false, true, 'all', (SELECT id FROM users WHERE email = 'staff@lsc.org')),
('New Makerspace Equipment!', 'We''ve added a laser cutter and vinyl plotter to our Makerspace. Stop by for a demo!', 'normal', true, NOW(), NOW() + interval '30 days', true, false, true, 'all', 1),
('Tax Season Help Available', 'Free tax preparation assistance by appointment through April 15.', 'important', true, NOW(), NOW() + interval '50 days', true, true, true, 'all', (SELECT id FROM users WHERE email = 'staff@lsc.org')),
('Digital Library Cards Now Available', 'Apply for an instant digital library card online. Start borrowing eBooks and audiobooks today!', 'normal', true, NOW(), NOW() + interval '90 days', true, false, true, 'patrons', 1),
('Elmdale Parking Lot Work', 'Elmdale Branch parking lot under construction Feb 24 - Mar 3. Please use street parking. Branch remains OPEN.', 'urgent', true, NOW(), NOW() + interval '7 days', true, true, false, 'all', (SELECT id FROM users WHERE email = 'director@lsc.org')),
('Summer Reading Volunteers Needed!', 'We need teen and adult volunteers for our Summer Reading Program starting June 1. Apply online or at any branch.', 'normal', true, NOW(), NOW() + interval '60 days', true, false, true, 'all', 1);


-- READING PROGRAMS
INSERT INTO reading_programs (title, description, program_type, start_date, end_date, is_active, min_age, max_age)
VALUES
('Winter Reading Bingo', 'Complete a bingo card of reading challenges this winter! Earn prizes for each BINGO.', 'winter', '2026-01-06', '2026-03-15', true, NULL, NULL),
('1000 Books Before Kindergarten', 'Read 1000 books with your child before they start school.', 'year_round', '2026-01-01', '2026-12-31', true, 0, 5),
('Teen Reading Challenge', 'Read 20 books by August 31. Earn badges for different genres.', 'year_round', '2026-01-01', '2026-08-31', true, 13, 18),
('Read Across Little Schitt''s Creek', 'Community-wide goal: 50,000 books read collectively this year.', 'year_round', '2026-01-01', '2026-12-31', true, NULL, NULL),
('Summer Reading Adventure 2026', 'Sign up starting June 1. Prizes, programs, and fun all summer.', 'summer', '2026-06-01', '2026-08-31', false, NULL, NULL);

-- Reading stats
DO $$
DECLARE
  patron_ids INTEGER[];
  p_id INTEGER;
  i INTEGER;
BEGIN
  SELECT ARRAY(SELECT id FROM users WHERE role IN ('PATRON', 'CHILD') AND patron_status = 'ACTIVE' ORDER BY random() LIMIT 35) INTO patron_ids;
  FOR i IN 1..array_length(patron_ids, 1) LOOP
    p_id := patron_ids[i];
    INSERT INTO reading_stats (user_id, current_streak, longest_streak, last_log_date, total_approved_minutes, total_submissions, unique_books, notes_written, xp)
    VALUES (p_id, (random() * 14)::int, (5 + random() * 30)::int, CURRENT_DATE - (random() * 7)::int,
      (60 + random() * 3000)::int, (3 + random() * 50)::int, (2 + random() * 25)::int, (random() * 10)::int, (50 + random() * 2000)::int)
    ON CONFLICT (user_id) DO NOTHING;
  END LOOP;
END $$;

-- VENDORS
INSERT INTO vendors (name, contact_name, email, phone, address, account_number, notes, is_active)
VALUES
('Penguin Random House', 'Distribution Dept', 'orders@penguinrandomhouse.com', '800-733-3000', '1745 Broadway, New York, NY 10019', 'PRH-88234', 'Primary fiction and non-fiction supplier.', true),
('Scholastic Book Fairs', 'Regional Sales Rep', 'fairs@scholastic.com', '800-724-2424', '557 Broadway, New York, NY 10012', 'SCH-55102', 'Annual book fair partner.', true),
('Midwest Library Service', 'Account Manager', 'orders@midwestls.com', '800-325-8833', '11443 St. Charles Rock Rd, Bridgeton, MO 63044', 'MLS-4401', 'General trade and academic titles.', true),
('Recorded Books', 'Library Sales', 'library@recordedbooks.com', '800-638-1304', '270 Skipjack Rd, Prince Frederick, MD 20678', 'RB-7723', 'Audiobook supplier.', true),
('Demco', 'Customer Service', 'custserv@demco.com', '800-356-1200', '4810 Forest Run Rd, Madison, WI 53704', 'DEM-3356', 'Library supplies and furniture.', true);
