-- LSC Acquisitions Seed Data - Final Working Version
BEGIN;

-- 1. CREATE FUNDS
INSERT INTO funds (code, name, description, fiscal_year, allocated_amount, encumbered_amount, spent_amount, status)
VALUES
  ('FY26-GENERAL', 'General Collection Fund', 'General materials', 2026, 25000.00, 0.00, 0.00, 'active'),
  ('FY26-CHILDREN', 'Children''s Materials Fund', 'Children books', 2026, 15000.00, 0.00, 0.00, 'active'),
  ('FY26-REFERENCE', 'Reference Materials Fund', 'Reference materials', 2026, 10000.00, 0.00, 0.00, 'active'),
  ('FY26-DIGITAL', 'Digital Resources Fund', 'E-books and subscriptions', 2026, 20000.00, 0.00, 0.00, 'active'),
  ('FY26-MEDIA', 'Media Fund', 'DVDs and CDs', 2026, 8000.00, 0.00, 0.00, 'active')
ON CONFLICT (code) DO NOTHING;

-- 2. CREATE VENDORS
INSERT INTO vendors (name, contact_name, email, phone, address, account_number, notes, is_active)
VALUES
  ('Baker & Taylor', 'John Smith', 'orders@bt.com', '1-800-258-3774', 'Charlotte, NC', 'BT12345', 'Primary wholesaler', true),
  ('Ingram Book Company', 'Sarah Johnson', 'library@ingrambook.com', '1-800-937-8000', 'La Vergne, TN', 'ING67890', 'Secondary wholesaler', true),
  ('Scholastic Book Clubs', 'Mike Chen', 'libraries@scholastic.com', '1-800-724-2424', 'New York, NY', 'SCH11111', 'Children''s materials', true),
  ('Penguin Random House', 'Emily Davis', 'library.sales@penguinrandomhouse.com', '1-800-726-0600', 'New York, NY', 'PRH22222', 'Publisher direct', true),
  ('The Indie Booksmith', 'Local Owner', 'orders@indiebook.local', '555-0100', 'Springfield', 'LOCAL333', 'Local publisher', true),
  ('OverDrive', 'Account Mgr', 'libraries@overdrive.com', '1-216-573-6886', 'Cleveland, OH', 'OD44444', 'Digital content', true),
  ('Hoopla', 'Partner Ops', 'partner@hoopladigital.com', '1-844-228-6572', 'Digital Platform', 'HP55555', 'Streaming media', true),
  ('National Geographic', 'Orders Dept', 'orders@natgeo.com', '1-800-368-6600', 'Washington, DC', 'NG66666', 'Specialty publisher', true),
  ('Sourcebooks', 'Library Sales', 'library@sourcebooks.com', '1-630-961-3900', 'Naperville, IL', 'SB77777', 'Independent publisher', true),
  ('Simon & Schuster', 'Library Reps', 'libraryrelations@simonandschuster.com', '1-800-223-2336', 'New York, NY', 'SS88888', 'Major publisher', true);

-- 3. CREATE CATALOG ITEMS
INSERT INTO catalog_items (title, author, isbn, publication_year)
VALUES
  ('The Midnight Library', 'Matt Haig', '9780062681256', 2020),
  ('Project Hail Mary', 'Andy Weir', '9780593135204', 2021),
  ('Piranesi', 'Susanna Clarke', '9780393867305', 2020),
  ('The Four Winds', 'Kristin Hannah', '9780316567589', 2021),
  ('Where the Crawdads Sing', 'Delia Owens', '9780735219113', 2018),
  ('Bluey: The Album', 'Joff Bush', '9780593307886', 2021),
  ('If You Give a Mouse a Cookie', 'Laura Numeroff', '9780060245867', 1985),
  ('The Very Hungry Caterpillar', 'Eric Carle', '9780688003944', 1969),
  ('Oxford English Dictionary', 'OED', '9780198611868', 2020),
  ('Encyclopedia Britannica Vol 1', 'Various', '9780852291597', 2020);

-- 4. CREATE PURCHASE ORDERS WITH VARIOUS STATUSES
INSERT INTO purchase_orders (vendor_id, fund_id, status, order_date, expected_delivery, total_amount, notes, created_by_id)
VALUES
  ((SELECT MIN(id) FROM vendors), (SELECT id FROM funds WHERE code = 'FY26-GENERAL'), 'draft', '2026-02-16', '2026-03-15', 245.00, 'Q1 2026 General Collection', 1),
  ((SELECT id FROM vendors WHERE name = 'Scholastic Book Clubs' LIMIT 1), (SELECT id FROM funds WHERE code = 'FY26-CHILDREN'), 'pending_approval', '2026-02-15', '2026-03-10', 189.95, 'Children books', 1),
  ((SELECT id FROM vendors WHERE name = 'Ingram Book Company' LIMIT 1), (SELECT id FROM funds WHERE code = 'FY26-REFERENCE'), 'approved', '2026-02-14', '2026-03-20', 156.00, 'Reference expansion', 1),
  ((SELECT MAX(id) FROM vendors WHERE name NOT IN ('Scholastic Book Clubs', 'Ingram Book Company')), (SELECT id FROM funds WHERE code = 'FY26-GENERAL'), 'submitted', '2026-02-13', '2026-03-08', 525.00, 'Mixed fiction', 1),
  ((SELECT id FROM vendors WHERE name = 'Penguin Random House' LIMIT 1), (SELECT id FROM funds WHERE code = 'FY26-DIGITAL'), 'partially_received', '2026-02-10', '2026-03-05', 89.97, 'Digital media', 1),
  ((SELECT id FROM vendors WHERE name = 'Ingram Book Company' LIMIT 1), (SELECT id FROM funds WHERE code = 'FY26-CHILDREN'), 'received', '2026-02-01', '2026-02-28', 199.90, 'Board books batch', 1);

-- 5. VERIFICATION & SUMMARY
SELECT '✓ Acquisitions Seed Data Loaded Successfully' as status;
SELECT (SELECT COUNT(*) FROM funds WHERE fiscal_year = 2026)::text || ' Funds Created' as result;
SELECT (SELECT COUNT(*) FROM vendors)::text || ' Vendors Created' as result;
SELECT (SELECT COUNT(*) FROM catalog_items)::text || ' Catalog Items Created' as result;
SELECT (SELECT COUNT(*) FROM purchase_orders)::text || ' Purchase Orders Created' as result;

COMMIT;
