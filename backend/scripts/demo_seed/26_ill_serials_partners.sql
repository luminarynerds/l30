-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Phase 26: ILL, serials, and partner organizations
-- Depends on: 02_users.sql (staff 1-15, patrons 16-210), 03_catalog.sql (catalog_items 1-100),
--             09_outreach.sql (outreach_partners 1-5), branches (1=Main, 2=Bookmobile)

BEGIN;

-- Reset sequences
ALTER SEQUENCE ill_partner_libraries_id_seq RESTART WITH 1;
ALTER SEQUENCE ill_requests_id_seq RESTART WITH 1;
ALTER SEQUENCE ill_tracking_updates_id_seq RESTART WITH 1;
ALTER SEQUENCE serial_titles_id_seq RESTART WITH 1;
ALTER SEQUENCE serial_subscriptions_id_seq RESTART WITH 1;
ALTER SEQUENCE serial_issues_id_seq RESTART WITH 1;
ALTER SEQUENCE partner_organizations_id_seq RESTART WITH 1;
ALTER SEQUENCE partner_contact_directory_id_seq RESTART WITH 1;
ALTER SEQUENCE outreach_partners_id_seq RESTART WITH 6;

-- Clean existing data (child tables first)
DELETE FROM partner_contact_directory;
DELETE FROM ill_tracking_updates;
DELETE FROM ill_requests;
DELETE FROM ill_partner_libraries;
DELETE FROM serial_issues;
DELETE FROM serial_subscriptions;
DELETE FROM serial_titles;
DELETE FROM partner_organizations;

-- ============================================================================
-- ILL PARTNER LIBRARIES (5)
-- Nearby Ohio libraries with reciprocal lending agreements
-- ============================================================================

INSERT INTO ill_partner_libraries (
    id, name, code, address, city, state, zip_code, country,
    contact_name, contact_email, contact_phone, website,
    ils_type, status, lending_fee, borrowing_fee,
    max_loan_days, max_renewals, reciprocal_agreement, agreement_expires_at, notes
) VALUES
(1, 'Muskingum County Library System',
 'MCLS', '220 North 5th Street', 'Zanesville', 'OH', '43701', 'US',
 'Patricia Hennessy', 'phennessy@muskingumlibrary.org', '740-453-0391',
 'https://www.muskingumlibrary.org',
 'SirsiDynix', 'active', 0.00, 0.00,
 28, 2, true, '2027-06-30',
 'Closest full-service system. Reciprocal agreement renewed annually. Very responsive to ILL requests.'),

(2, 'Guernsey County District Public Library',
 'GCDPL', '800 Steubenville Avenue', 'Cambridge', 'OH', '43725', 'US',
 'Mark Davison', 'mdavison@guernseycountylibrary.org', '740-432-9346',
 'https://www.guernseycountylibrary.org',
 'Evergreen', 'active', 0.00, 0.00,
 21, 1, true, '2027-06-30',
 'Good for regional history materials. About 30 minutes east on I-70.'),

(3, 'Coshocton Public Library',
 'CPL', '655 Main Street', 'Coshocton', 'OH', '43812', 'US',
 'Linda Fawcett', 'lfawcett@coshoctonlibrary.org', '740-622-0956',
 'https://www.coshoctonlibrary.org',
 'Koha', 'active', 0.00, 0.00,
 28, 2, true, '2027-06-30',
 'Small system but strong local history collection. About 25 minutes north.'),

(4, 'Licking County Library',
 'LCL', '101 West Main Street', 'Newark', 'OH', '43055', 'US',
 'Susan Barlow', 'sbarlow@lickingcountylibrary.org', '740-349-5500',
 'https://www.lickingcountylibrary.org',
 'SirsiDynix', 'active', 0.00, 0.00,
 28, 2, true, '2027-06-30',
 'Larger system with good academic materials. About 40 minutes west.'),

(5, 'Columbus Metropolitan Library',
 'CML', '96 South Grant Avenue', 'Columbus', 'OH', '43215', 'US',
 'Jennifer Kohl', 'jkohl@columbuslibrary.org', '614-645-2275',
 'https://www.columbuslibrary.org',
 'SirsiDynix', 'active', 5.00, 5.00,
 21, 1, true, '2027-12-31',
 'Large urban system. Charges a small processing fee. Great for hard-to-find titles and academic materials. About 75 minutes west.');

-- ============================================================================
-- ILL REQUESTS (10)
-- Mix of borrow requests from patrons for items not in our catalog
-- ============================================================================

INSERT INTO ill_requests (
    id, patron_id, staff_id, request_type, partner_library_id,
    catalog_item_id, title, author, isbn, publication_year,
    material_type, notes, patron_notes, status, pickup_branch_id,
    needed_by, due_date, shipped_at, received_at, checked_out_at,
    returned_at, completed_at, shipping_method, outbound_tracking,
    return_tracking, estimated_cost, actual_cost, renewal_count, max_renewals
) VALUES
-- 1: Completed -- patron got the book, read it, returned it
(1, 16, 5, 'borrow', 1,
 NULL, 'The Personal Librarian', 'Marie Benedict', '978-0593101537', '2021',
 'book', 'Patron interested in library history fiction', 'Heard about this at book club, really want to read it',
 'completed', 1,
 '2026-03-01', '2026-03-28', '2026-02-18 10:00:00-05', '2026-02-21 14:30:00-05',
 '2026-02-22 09:15:00-05', '2026-03-15 11:00:00-04', '2026-03-22 16:00:00-04',
 'usps', '9400111899223100003456', '9400111899223100003457',
 0.00, 0.00, 0, 2),

-- 2: Completed
(2, 20, 5, 'borrow', 2,
 NULL, 'Appalachian Reckoning: A Region Responds to Hillbilly Elegy', 'Anthony Harkins', '978-1946684790', '2019',
 'book', 'Regional interest -- multiple patrons have asked', NULL,
 'completed', 1,
 '2026-03-15', '2026-04-05', '2026-02-28 09:00:00-05', '2026-03-04 11:00:00-05',
 '2026-03-05 10:30:00-05', '2026-03-30 14:00:00-04', '2026-04-04 09:00:00-04',
 'usps', '9400111899223100004567', '9400111899223100004568',
 0.00, 0.00, 0, 1),

-- 3: Checked out -- patron currently has it
(3, 24, 6, 'borrow', 4,
 NULL, 'Braiding Sweetgrass', 'Robin Wall Kimmerer', '978-1571313560', '2013',
 'book', 'Our copy is lost, need replacement while we reorder', 'My neighbor recommended this, so excited to read it',
 'checked_out', 1,
 '2026-04-30', '2026-05-10', '2026-04-08 10:00:00-04', '2026-04-11 15:00:00-04',
 '2026-04-12 09:30:00-04', NULL, NULL,
 'usps', '9400111899223100005678', NULL,
 0.00, 0.00, 0, 2),

-- 4: In transit -- shipped from partner, not yet received
(4, 30, 5, 'borrow', 1,
 NULL, 'Ohio: A History of the Buckeye State', 'Kevin Kern', '978-1118549551', '2014',
 'book', 'Local history request for genealogy project', NULL,
 'in_transit', 1,
 '2026-05-01', NULL, '2026-04-22 11:00:00-04', NULL,
 NULL, NULL, NULL,
 'usps', '9400111899223100006789', NULL,
 0.00, 0.00, 0, 2),

-- 5: Submitted -- sent to partner, awaiting their response
(5, 35, 6, 'borrow', 5,
 NULL, 'The Library Book', 'Susan Orlean', '978-1476740188', '2018',
 'book', 'Another library history title, popular request', 'I saw this on a display at Barnes and Noble',
 'submitted', 1,
 '2026-05-15', NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL,
 5.00, NULL, 0, 1),

-- 6: Pending -- just placed by patron
(6, 42, 5, 'borrow', NULL,
 NULL, 'How to Do Nothing: Resisting the Attention Economy', 'Jenny Odell', '978-1612198552', '2019',
 'book', 'Searching for available copies', 'Saw author interview on podcast',
 'pending', 1,
 '2026-05-20', NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, 0, 2),

-- 7: Return in transit -- patron returned, sending back to partner
(7, 17, 5, 'borrow', 3,
 NULL, 'Coshocton County: A Pictorial History', 'Roscoe Village Foundation', NULL, '1995',
 'book', 'Local history -- only copy in the region', NULL,
 'return_in_transit', 1,
 '2026-04-15', '2026-04-10', '2026-03-15 09:00:00-04', '2026-03-19 14:00:00-04',
 '2026-03-20 10:00:00-04', '2026-04-08 15:30:00-04', NULL,
 'usps', '9400111899223100007890', '9400111899223100007891',
 0.00, 0.00, 0, 2),

-- 8: Denied -- partner could not lend
(8, 50, 6, 'borrow', 5,
 NULL, 'Circe', 'Madeline Miller', '978-0316556347', '2018',
 'book', 'All copies checked out at CML', 'I need this for my mythology class',
 'denied', 1,
 '2026-04-01', NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL,
 5.00, NULL, 0, 1),

-- 9: Lend -- we are lending to another library
(9, NULL, 5, 'lend', 2,
 45, 'Where the Crawdads Sing', 'Delia Owens', '978-0735219106', '2018',
 'book', 'Lending our copy to Guernsey County', NULL,
 'in_transit', 1,
 NULL, '2026-05-15', '2026-04-20 10:00:00-04', NULL,
 NULL, NULL, NULL,
 'usps', '9400111899223100008901', NULL,
 0.00, 0.00, 0, 0),

-- 10: Located -- found at partner, awaiting approval
(10, 55, 6, 'borrow', 4,
 NULL, 'The Night Watchman', 'Louise Erdrich', '978-0062671189', '2020',
 'book', 'Pulitzer winner, patron for book club', 'Our non-fiction nerds group wants to read this',
 'located', 1,
 '2026-05-10', NULL, NULL, NULL,
 NULL, NULL, NULL,
 NULL, NULL, NULL,
 0.00, NULL, 0, 2);

-- ============================================================================
-- ILL TRACKING UPDATES (15)
-- Status changes and messages for ILL requests
-- ============================================================================

INSERT INTO ill_tracking_updates (
    id, ill_request_id, status, message, is_patron_visible, created_by_id, created_at
) VALUES
-- Request 1 (completed lifecycle)
(1,  1, 'pending',        'Request received from patron.',                          true,  5, '2026-02-15 09:00:00-05'),
(2,  1, 'submitted',      'Request sent to Muskingum County Library System.',       true,  5, '2026-02-16 10:00:00-05'),
(3,  1, 'approved',       'Zanesville approved the loan. Shipping via USPS.',       true,  5, '2026-02-17 14:00:00-05'),
(4,  1, 'in_transit',     'Item shipped from Zanesville. Tracking number assigned.', true,  5, '2026-02-18 10:00:00-05'),
(5,  1, 'received',       'Item received at Main Library. Notifying patron.',       true,  5, '2026-02-21 14:30:00-05'),
(6,  1, 'checked_out',    'Checked out to patron. Due 2026-03-28.',                 false, 5, '2026-02-22 09:15:00-05'),
(7,  1, 'returned',       'Patron returned item.',                                  false, 5, '2026-03-15 11:00:00-04'),
(8,  1, 'completed',      'Item returned to Zanesville. ILL request complete.',      true,  5, '2026-03-22 16:00:00-04'),

-- Request 3 (checked out, in progress)
(9,  3, 'pending',        'Request received from patron.',                          true,  6, '2026-04-05 09:00:00-04'),
(10, 3, 'submitted',      'Request sent to Licking County Library.',                true,  6, '2026-04-06 10:30:00-04'),
(11, 3, 'in_transit',     'Item shipped from Newark.',                              true,  6, '2026-04-08 10:00:00-04'),
(12, 3, 'received',       'Item arrived at Main Library.',                          true,  6, '2026-04-11 15:00:00-04'),
(13, 3, 'checked_out',    'Checked out to patron. Due 2026-05-10.',                 false, 6, '2026-04-12 09:30:00-04'),

-- Request 6 (just pending)
(14, 6, 'pending',        'Request received. Searching partner catalogs for availability.', true, 5, '2026-04-23 11:00:00-04'),

-- Request 8 (denied)
(15, 8, 'denied',         'Columbus Metropolitan reports all copies currently checked out. Will retry in 2 weeks.', true, 6, '2026-04-02 09:00:00-04');

-- ============================================================================
-- SERIAL TITLES (8)
-- Magazine and periodical subscriptions for a small public library
-- ============================================================================

INSERT INTO serial_titles (
    id, catalog_item_id, title, issn_print, publisher,
    country_of_publication, language, frequency,
    is_active, notes, created_by_id
) VALUES
(1, NULL, 'People',
 '0093-7673', 'Dotdash Meredith', 'US', 'en', 'Weekly',
 true, 'High-circulation title. Always in demand at the circ desk.', 5),

(2, NULL, 'National Geographic',
 '0027-9358', 'National Geographic Partners', 'US', 'en', 'Monthly',
 true, 'Back issues kept for 2 years. Popular with all ages.', 5),

(3, NULL, 'Reader''s Digest',
 '0034-0375', 'Trusted Media Brands', 'US', 'en', 'Monthly',
 true, 'Large-print edition. Very popular with senior patrons.', 5),

(4, NULL, 'Ohio Magazine',
 '0279-4535', 'Great Lakes Publishing', 'US', 'en', 'Bimonthly',
 true, 'Local interest. Patrons love the restaurant reviews and travel features.', 5),

(5, NULL, 'Time',
 '0040-781X', 'Time USA', 'US', 'en', 'Biweekly',
 true, 'Current affairs. Good for student research.', 5),

(6, NULL, 'Consumer Reports',
 '0010-7174', 'Consumer Reports Inc.', 'US', 'en', 'Monthly',
 true, 'Reference copy does not circulate. Heavily used before major purchases.', 5),

(7, NULL, 'Highlights for Children',
 '0018-165X', 'Highlights for Children Inc.', 'US', 'en', 'Monthly',
 true, 'Children''s section staple. Kids love the hidden pictures.', 9),

(8, NULL, 'Sports Illustrated',
 '0038-822X', 'The Arena Group', 'US', 'en', 'Monthly',
 true, 'Relaunched as monthly in 2024. Still popular.', 6);

-- ============================================================================
-- SERIAL SUBSCRIPTIONS (8)
-- Active subscriptions at Main Library (branch 1)
-- No vendor_id or fund_id since those tables are empty
-- ============================================================================

INSERT INTO serial_subscriptions (
    id, serial_title_id, vendor_id, fund_id, branch_id,
    subscription_number, copies_ordered, start_date, end_date,
    cost, renewal_status, notes, created_by_id
) VALUES
(1, 1, NULL, NULL, 1,
 'PEO-2026-001', 1, '2026-01-01', '2026-12-31',
 129.99, 'auto_renew', 'Annual subscription. Arrives every Friday.', 5),

(2, 2, NULL, NULL, 1,
 'NGM-2026-001', 1, '2026-01-01', '2026-12-31',
 39.00, 'auto_renew', 'Includes digital access for in-library use.', 5),

(3, 3, NULL, NULL, 1,
 'RDG-2026-001', 1, '2026-01-01', '2026-12-31',
 24.95, 'auto_renew', 'Large-print edition.', 5),

(4, 4, NULL, NULL, 1,
 'OHM-2026-001', 1, '2026-01-01', '2026-12-31',
 19.95, 'auto_renew', 'Gift subscription from Friends of the Library.', 5),

(5, 5, NULL, NULL, 1,
 'TIM-2026-001', 1, '2026-01-01', '2026-12-31',
 49.99, 'pending_review', 'Considering switch to digital-only. Under review.', 5),

(6, 6, NULL, NULL, 1,
 'COR-2026-001', 1, '2026-01-01', '2026-12-31',
 35.00, 'auto_renew', 'Reference only -- does not circulate.', 5),

(7, 7, NULL, NULL, 1,
 'HFC-2026-001', 1, '2026-01-01', '2026-12-31',
 34.95, 'auto_renew', 'Children''s section. Rachel manages check-in.', 9),

(8, 8, NULL, NULL, 1,
 'SPI-2026-001', 1, '2026-01-01', '2026-12-31',
 49.95, 'auto_renew', 'Monthly since 2024 relaunch.', 6);

-- ============================================================================
-- SERIAL ISSUES (~22)
-- Recent issues received March-April 2026
-- ============================================================================

INSERT INTO serial_issues (
    id, serial_title_id, serial_subscription_id,
    volume, number, designation, expected_date, received_date,
    received_by_id, status, is_combined, is_supplement, branch_id, notes
) VALUES
-- People (weekly)
(1,  1, 1, NULL, NULL, 'March 4, 2026',    '2026-03-04', '2026-03-03', 7, 'received', false, false, 1, NULL),
(2,  1, 1, NULL, NULL, 'March 11, 2026',   '2026-03-11', '2026-03-10', 7, 'received', false, false, 1, NULL),
(3,  1, 1, NULL, NULL, 'March 18, 2026',   '2026-03-18', '2026-03-17', 7, 'received', false, false, 1, NULL),
(4,  1, 1, NULL, NULL, 'March 25, 2026',   '2026-03-25', '2026-03-24', 7, 'received', false, false, 1, NULL),
(5,  1, 1, NULL, NULL, 'April 1, 2026',    '2026-04-01', '2026-03-31', 7, 'received', false, false, 1, NULL),
(6,  1, 1, NULL, NULL, 'April 8, 2026',    '2026-04-08', '2026-04-07', 7, 'received', false, false, 1, NULL),
(7,  1, 1, NULL, NULL, 'April 15, 2026',   '2026-04-15', '2026-04-14', 7, 'received', false, false, 1, NULL),
(8,  1, 1, NULL, NULL, 'April 22, 2026',   '2026-04-22', '2026-04-21', 7, 'received', false, false, 1, NULL),

-- National Geographic (monthly)
(9,  2, 2, '249', '3', 'March 2026',  '2026-03-01', '2026-02-27', 7, 'received', false, false, 1, NULL),
(10, 2, 2, '249', '4', 'April 2026',  '2026-04-01', '2026-03-30', 7, 'received', false, false, 1, NULL),

-- Reader's Digest (monthly)
(11, 3, 3, '207', '3', 'March 2026',  '2026-03-01', '2026-02-28', 7, 'received', false, false, 1, 'Large-print edition'),
(12, 3, 3, '207', '4', 'April 2026',  '2026-04-01', '2026-03-31', 7, 'received', false, false, 1, 'Large-print edition'),

-- Ohio Magazine (bimonthly)
(13, 4, 4, '49', '2', 'March/April 2026', '2026-03-01', '2026-02-26', 7, 'received', true, false, 1, 'Combined issue. Cover story on Ohio state parks.'),

-- Time (biweekly)
(14, 5, 5, NULL, NULL, 'March 3, 2026',  '2026-03-03', '2026-03-02', 7, 'received', false, false, 1, NULL),
(15, 5, 5, NULL, NULL, 'March 17, 2026', '2026-03-17', '2026-03-16', 7, 'received', false, false, 1, NULL),
(16, 5, 5, NULL, NULL, 'April 7, 2026',  '2026-04-07', '2026-04-06', 7, 'received', false, false, 1, NULL),
(17, 5, 5, NULL, NULL, 'April 21, 2026', '2026-04-21', '2026-04-20', 7, 'received', false, false, 1, NULL),

-- Consumer Reports (monthly)
(18, 6, 6, '91', '4', 'April 2026', '2026-04-01', '2026-03-28', 7, 'received', false, false, 1, 'Annual auto issue. Very popular.'),

-- Highlights for Children (monthly)
(19, 7, 7, '81', '3', 'March 2026', '2026-03-01', '2026-02-27', 9, 'received', false, false, 1, NULL),
(20, 7, 7, '81', '4', 'April 2026', '2026-04-01', '2026-03-30', 9, 'received', false, false, 1, NULL),

-- Sports Illustrated (monthly)
(21, 8, 8, '145', '3', 'March 2026', '2026-03-01', '2026-03-01', 7, 'received', false, false, 1, 'March Madness preview issue'),
(22, 8, 8, '145', '4', 'April 2026', '2026-04-01', '2026-04-01', 7, 'received', false, false, 1, 'MLB season preview');

-- ============================================================================
-- PARTNER ORGANIZATIONS (6)
-- Community organizations that partner with the library
-- Uses partnerstatus enum: active, inactive, under_review, suspended
-- ============================================================================

INSERT INTO partner_organizations (
    id, name, description, organization_type, mission, website,
    primary_email, phone, address, city, state, zip_code,
    languages_served, services_offered, target_populations, service_area,
    partnership_since, contact_person_name, contact_person_title,
    contact_person_email, contact_person_phone,
    status, annual_collaborations, shared_programs, notes
) VALUES
(1, 'Little Schitt Creek Rotary Club',
 'Local chapter of Rotary International. Active in community service, youth mentoring, and literacy initiatives.',
 'Civic Organization', 'Service above self. Building goodwill and peace through community service.',
 'https://www.lscrotary.org', 'info@lscrotary.org', '740-555-0515',
 '142 Main Street', 'Little Schitt Creek', 'OH', '43701',
 ARRAY['English'], ARRAY['community service', 'mentoring', 'fundraising'],
 ARRAY['general public', 'youth'], ARRAY['Little Schitt Creek', 'Muskingum County'],
 '2023-06-01', 'Phil Esterman', 'President',
 'pesterman@lscrotary.org', '740-555-0515',
 'active', 4, ARRAY['Summer Reading Kickoff', 'Annual Book Sale', 'Literacy Night'],
 'Primary sponsor for summer reading program. Donates $2,000 annually for prizes and materials.'),

(2, 'Little Schitt Creek Garden Club',
 'Community gardeners promoting horticulture education and beautification since 1958.',
 'Community Organization', 'Fostering a love of gardening and environmental stewardship in our community.',
 NULL, 'lscgardenclub@gmail.com', '740-555-0622',
 'P.O. Box 147', 'Little Schitt Creek', 'OH', '43701',
 ARRAY['English'], ARRAY['gardening education', 'community beautification', 'seed library'],
 ARRAY['general public', 'seniors'], ARRAY['Little Schitt Creek'],
 '2024-03-15', 'Helen Marsh', 'Club President',
 'hmarsh@gmail.com', '740-555-0623',
 'active', 3, ARRAY['Seed Library', 'Spring Garden Workshop', 'Library Garden Maintenance'],
 'Maintains the library garden beds. Runs the seed library exchange program in the lobby. Helen is wonderful to work with.'),

(3, 'Muskingum County Historical Society',
 'Preserving and sharing the history of Muskingum County through archives, exhibits, and educational programs.',
 'Historical Society', 'Preserving the past to enrich the future of Muskingum County.',
 'https://www.muskingumhistory.org', 'info@muskingumhistory.org', '740-454-9500',
 '115 Jefferson Street', 'Zanesville', 'OH', '43701',
 ARRAY['English'], ARRAY['archives', 'genealogy assistance', 'historical exhibits', 'educational programs'],
 ARRAY['general public', 'researchers', 'students'], ARRAY['Muskingum County'],
 '2024-01-10', 'Gerald Watts', 'Executive Director',
 'gwatts@muskingumhistory.org', '740-454-9501',
 'active', 2, ARRAY['Local History Lecture Series', 'Genealogy Workshop'],
 'Co-hosts quarterly local history talks. Shares digitized archives for our genealogy collection.'),

(4, 'Muskingum County Food Pantry Network',
 'Coordinating food assistance across Muskingum County through a network of pantries and mobile distribution.',
 'Nonprofit', 'No family in Muskingum County should go hungry.',
 'https://www.muskingumfoodpantry.org', 'help@muskingumfoodpantry.org', '740-452-1281',
 '830 Adair Avenue', 'Zanesville', 'OH', '43701',
 ARRAY['English', 'Spanish'], ARRAY['food distribution', 'nutrition education', 'SNAP enrollment assistance'],
 ARRAY['low-income families', 'seniors', 'children'], ARRAY['Muskingum County'],
 '2024-06-01', 'Rosa Delgado', 'Outreach Coordinator',
 'rdelgado@muskingumfoodpantry.org', '740-452-1282',
 'active', 3, ARRAY['Summer Lunch Program', 'Food Drive', 'Benefits Enrollment Help'],
 'Library serves as food pantry satellite site during summer lunch program. Rosa coordinates weekly deliveries June through August.'),

(5, 'Schitt Creek Senior Center',
 'Serving older adults in the Little Schitt Creek area with meals, activities, transportation, and social services.',
 'Community Organization', 'Enriching the lives of older adults through connection, care, and community.',
 NULL, 'info@schittcreekseniors.org', '740-555-0310',
 '88 Oak Street', 'Little Schitt Creek', 'OH', '43701',
 ARRAY['English'], ARRAY['meals', 'transportation', 'social activities', 'health screenings'],
 ARRAY['seniors', 'caregivers'], ARRAY['Little Schitt Creek'],
 '2024-01-10', 'Dorothy Macklin', 'Director',
 'dmacklin@schittcreekseniors.org', '740-555-0310',
 'active', 6, ARRAY['Large Print Book Delivery', 'Tech Help Tuesdays', 'Homebound Patron Visits', 'Medicare Info Sessions'],
 'Monthly large-print delivery. Bi-weekly tech help. Diana coordinates homebound patron visits through Dorothy.'),

(6, 'Little Schitt Creek City Schools',
 'The local public school district serving pre-K through 12th grade.',
 'School District', 'Preparing every student for success through excellent education and community partnership.',
 'https://www.lscschools.org', 'admin@lscschools.org', '740-555-0200',
 '400 School Drive', 'Little Schitt Creek', 'OH', '43701',
 ARRAY['English', 'Spanish'], ARRAY['education', 'after-school programs', 'special education'],
 ARRAY['children', 'teens', 'families'], ARRAY['Little Schitt Creek'],
 '2023-08-15', 'Dr. Thomas Reinhardt', 'Superintendent',
 'treinhardt@lscschools.org', '740-555-0200',
 'active', 8, ARRAY['Classroom Visits', 'Summer Reading', 'Career Day', 'Research Database Access', 'Teen Volunteer Pipeline'],
 'Anchor partnership. Both schools have institutional cards. Weekly storytime visits to elementary. Research database sharing agreement.');

-- ============================================================================
-- OUTREACH PARTNERS (4 new, IDs 6-9)
-- Adding community orgs not already in outreach_partners from seed 09
-- Existing: 1=Elementary, 2=High School, 3=Senior Center, 4=MVCA, 5=Rotary
-- ============================================================================

DELETE FROM partner_contact_directory WHERE partner_id >= 3;
DELETE FROM outreach_partners WHERE id >= 6;
INSERT INTO outreach_partners (
    id, name, partner_type, status, partnership_tier,
    address_line1, city, state, zip_code,
    primary_contact_name, primary_contact_title, primary_contact_email, primary_contact_phone,
    partnership_start_date, service_area,
    allows_bulk_checkout, allows_institutional_card, requires_deposit,
    notes, created_by_id
) VALUES
(6, 'Little Schitt Creek Garden Club', 'civic', 'active', 'bronze',
 'P.O. Box 147', 'Little Schitt Creek', 'OH', '43701',
 'Helen Marsh', 'Club President', 'hmarsh@gmail.com', '740-555-0623',
 '2024-03-15', 'Little Schitt Creek',
 false, false, false,
 'Seed library partnership. Maintains library garden beds.', 2),

(7, 'Muskingum County Historical Society', 'community_organization', 'active', 'silver',
 '115 Jefferson Street', 'Zanesville', 'OH', '43701',
 'Gerald Watts', 'Executive Director', 'gwatts@muskingumhistory.org', '740-454-9501',
 '2024-01-10', 'Muskingum County',
 false, false, false,
 'Local history lecture series co-host. Archive sharing for genealogy.', 5),

(8, 'Muskingum County Food Pantry Network', 'nonprofit', 'active', 'silver',
 '830 Adair Avenue', 'Zanesville', 'OH', '43701',
 'Rosa Delgado', 'Outreach Coordinator', 'rdelgado@muskingumfoodpantry.org', '740-452-1282',
 '2024-06-01', 'Muskingum County',
 false, false, false,
 'Summer lunch program satellite site. Weekly food deliveries June-August.', 2),

(9, 'Little Schitt Creek City Schools', 'school', 'active', 'gold',
 '400 School Drive', 'Little Schitt Creek', 'OH', '43701',
 'Dr. Thomas Reinhardt', 'Superintendent', 'treinhardt@lscschools.org', '740-555-0200',
 '2023-08-15', 'Little Schitt Creek',
 true, true, false,
 'District-level partnership. See also individual school partners (IDs 1-2).', 1);

-- ============================================================================
-- PARTNER CONTACT DIRECTORY (6)
-- Contacts at partner organizations, FK to outreach_partners
-- ============================================================================

INSERT INTO partner_contact_directory (
    id, partner_id, first_name, last_name, title, department,
    email, phone, expertise_areas, language_skills,
    preferred_contact_method, best_time_to_contact,
    receives_notifications, roles, is_primary, is_backup, notes, last_contact_date
) VALUES
-- Rotary Club (outreach_partners id=5)
(1, 5, 'Phil', 'Esterman', 'President', NULL,
 'pesterman@lscrotary.org', '740-555-0515',
 ARRAY['fundraising', 'event planning'], ARRAY['English'],
 'email', 'Weekday mornings',
 true, ARRAY['primary contact', 'event coordinator'], true, false,
 'Very responsive. Best reached by email. Rotary meets Wednesdays at noon.', '2026-04-16'),

-- Garden Club (outreach_partners id=6)
(2, 6, 'Helen', 'Marsh', 'Club President', NULL,
 'hmarsh@gmail.com', '740-555-0623',
 ARRAY['gardening', 'community education'], ARRAY['English'],
 'phone', 'Afternoons',
 true, ARRAY['primary contact', 'program lead'], true, false,
 'Prefers phone calls. Very hands-on with the seed library program.', '2026-04-10'),

-- Historical Society (outreach_partners id=7)
(3, 7, 'Gerald', 'Watts', 'Executive Director', 'Administration',
 'gwatts@muskingumhistory.org', '740-454-9501',
 ARRAY['local history', 'archives', 'genealogy'], ARRAY['English'],
 'email', 'Tuesday through Friday, 9am-4pm',
 true, ARRAY['primary contact', 'content expert'], true, false,
 'Excellent resource for local history questions. Has digitized Muskingum County records back to 1804.', '2026-04-08'),

-- Food Pantry Network (outreach_partners id=8)
(4, 8, 'Rosa', 'Delgado', 'Outreach Coordinator', 'Community Programs',
 'rdelgado@muskingumfoodpantry.org', '740-452-1282',
 ARRAY['food security', 'community outreach', 'bilingual services'], ARRAY['English', 'Spanish'],
 'email', 'Weekdays 8am-3pm',
 true, ARRAY['primary contact', 'program coordinator'], true, false,
 'Coordinates summer lunch deliveries. Bilingual -- helps with Spanish-speaking patron referrals.', '2026-04-20'),

-- Senior Center (outreach_partners id=3)
(5, 3, 'Dorothy', 'Macklin', 'Director', NULL,
 'dmacklin@schittcreekseniors.org', '740-555-0310',
 ARRAY['senior services', 'transportation', 'social services'], ARRAY['English'],
 'phone', 'Weekday mornings before 11am',
 true, ARRAY['primary contact', 'director'], true, false,
 'Key contact for homebound patron coordination. Diana works with her weekly on delivery schedules.', '2026-04-22'),

-- School District (outreach_partners id=9)
(6, 9, 'Thomas', 'Reinhardt', 'Superintendent', 'Administration',
 'treinhardt@lscschools.org', '740-555-0200',
 ARRAY['education policy', 'curriculum', 'community partnerships'], ARRAY['English'],
 'email', 'By appointment',
 true, ARRAY['primary contact', 'decision maker'], true, false,
 'District-level decisions. Day-to-day coordination goes through individual school contacts.', '2026-03-15');

-- Set sequences to next available value
SELECT setval('ill_partner_libraries_id_seq', 5);
SELECT setval('ill_requests_id_seq', 10);
SELECT setval('ill_tracking_updates_id_seq', 15);
SELECT setval('serial_titles_id_seq', 8);
SELECT setval('serial_subscriptions_id_seq', 8);
SELECT setval('serial_issues_id_seq', 22);
SELECT setval('partner_organizations_id_seq', 6);
SELECT setval('partner_contact_directory_id_seq', 6);
SELECT setval('outreach_partners_id_seq', 9);

COMMIT;
