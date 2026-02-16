-- LSC Acquisitions Seed Data - Simplified
-- Minimum required fields for testing workflow

BEGIN;

-- 1. CREATE FUNDS ONLY (no users needed)
INSERT INTO funds (code, name, description, fiscal_year, allocated_amount, encumbered_amount, spent_amount, status, created_at, updated_at)
VALUES
  ('FY26-GENERAL', 'General Collection Fund', 'General materials', 2026, 25000.00, 0.00, 0.00, 'active', NOW(), NOW()),
  ('FY26-CHILDREN', 'Children''s Materials Fund', 'Children books', 2026, 15000.00, 0.00, 0.00, 'active', NOW(), NOW()),
  ('FY26-REFERENCE', 'Reference Materials Fund', 'Reference materials', 2026, 10000.00, 0.00, 0.00, 'active', NOW(), NOW()),
  ('FY26-DIGITAL', 'Digital Resources Fund', 'E-books and subscriptions', 2026, 20000.00, 0.00, 0.00, 'active', NOW(), NOW()),
  ('FY26-MEDIA', 'Media Fund', 'DVDs and CDs', 2026, 8000.00, 0.00, 0.00, 'active', NOW(), NOW())
ON CONFLICT (code) DO NOTHING;

-- 2. CREATE VENDORS
INSERT INTO vendors (name, contact_name, email, phone, address, account_number, notes, is_active, created_at, updated_at)
VALUES
  ('Baker & Taylor', 'John Smith', 'orders@bt.com', '1-800-258-3774', 'Charlotte, NC', 'BT12345', 'Primary wholesaler', true, NOW(), NOW()),
  ('Ingram Book Company', 'Sarah Johnson', 'library@ingrambook.com', '1-800-937-8000', 'La Vergne, TN', 'ING67890', 'Secondary wholesaler', true, NOW(), NOW()),
  ('Scholastic Book Clubs', 'Mike Chen', 'libraries@scholastic.com', '1-800-724-2424', 'New York, NY', 'SCH11111', 'Children''s materials', true, NOW(), NOW()),
  ('Penguin Random House', 'Emily Davis', 'library.sales@penguinrandomhouse.com', '1-800-726-0600', 'New York, NY', 'PRH22222', 'Publisher direct', true, NOW(), NOW()),
  ('The Indie Booksmith', 'Local Owner', 'orders@indiebook.local', '555-0100', 'Springfield', 'LOCAL333', 'Local publisher', true, NOW(), NOW()),
  ('OverDrive', 'Account Mgr', 'libraries@overdrive.com', '1-216-573-6886', 'Cleveland, OH', 'OD44444', 'Digital content', true, NOW(), NOW()),
  ('Hoopla', 'Partner Ops', 'partner@hoopladigital.com', '1-844-228-6572', 'Digital Platform', 'HP55555', 'Streaming media', true, NOW(), NOW()),
  ('National Geographic', 'Orders Dept', 'orders@natgeo.com', '1-800-368-6600', 'Washington, DC', 'NG66666', 'Specialty publisher', true, NOW(), NOW()),
  ('Sourcebooks', 'Library Sales', 'library@sourcebooks.com', '1-630-961-3900', 'Naperville, IL', 'SB77777', 'Independent publisher', true, NOW(), NOW()),
  ('Simon & Schuster', 'Library Reps', 'libraryrelations@simonandschuster.com', '1-800-223-2336', 'New York, NY', 'SS88888', 'Major publisher', true, NOW(), NOW())
ON CONFLICT (name) DO NOTHING;

-- 3. CREATE CATALOG ITEMS
INSERT INTO catalog_items (title, author, isbn, publication_year, created_at, updated_at)
VALUES
  ('The Midnight Library', 'Matt Haig', '9780062681256', 2020, NOW(), NOW()),
  ('Project Hail Mary', 'Andy Weir', '9780593135204', 2021, NOW(), NOW()),
  ('Piranesi', 'Susanna Clarke', '9780393867305', 2020, NOW(), NOW()),
  ('The Four Winds', 'Kristin Hannah', '9780316567589', 2021, NOW(), NOW()),
  ('Where the Crawdads Sing', 'Delia Owels', '9780735219113', 2018, NOW(), NOW()),
  ('Bluey: The Album', 'Joff Bush', '9780593307886', 2021, NOW(), NOW()),
  ('If You Give a Mouse a Cookie', 'Laura Numeroff', '9780060245867', 1985, NOW(), NOW()),
  ('The Very Hungry Caterpillar', 'Eric Carle', '9780688003944', 1969, NOW(), NOW()),
  ('Oxford English Dictionary', 'OED', '9780198611868', 2020, NOW(), NOW()),
  ('Encyclopedia Britannica Vol 1', 'Various', '9780852291597', 2020, NOW(), NOW())
ON CONFLICT (isbn) DO NOTHING;

-- 4. CREATE PURCHASE ORDERS
-- Get the first fund and vendor for simplicity
INSERT INTO purchase_orders (vendor_id, fund_id, status, order_date, expected_delivery, total_amount, notes, created_by_id, created_at, updated_at)
SELECT (SELECT id FROM vendors WHERE name = 'Baker & Taylor' LIMIT 1),
       (SELECT id FROM funds WHERE code = 'FY26-GENERAL' LIMIT 1),
       'draft', '2026-02-16', '2026-03-15', 245.00, 'Q1 2026 General Collection', 1, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM purchase_orders WHERE status = 'draft' AND notes LIKE '%Q1 2026%');

INSERT INTO purchase_orders (vendor_id, fund_id, status, order_date, expected_delivery, total_amount, notes, created_by_id, created_at, updated_at)
SELECT (SELECT id FROM vendors WHERE name = 'Scholastic Book Clubs' LIMIT 1),
       (SELECT id FROM funds WHERE code = 'FY26-CHILDREN' LIMIT 1),
       'pending_approval', '2026-02-15', '2026-03-10', 189.95, 'Children books', 1, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM purchase_orders WHERE status = 'pending_approval');

INSERT INTO purchase_orders (vendor_id, fund_id, status, order_date, expected_delivery, total_amount, notes, created_by_id, created_at, updated_at)
SELECT (SELECT id FROM vendors WHERE name = 'Ingram Book Company' LIMIT 1),
       (SELECT id FROM funds WHERE code = 'FY26-REFERENCE' LIMIT 1),
       'approved', '2026-02-14', '2026-03-20', 156.00, 'Reference expansion', 1, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM purchase_orders WHERE status = 'approved');

INSERT INTO purchase_orders (vendor_id, fund_id, status, order_date, expected_delivery, total_amount, notes, created_by_id, created_at, updated_at)
SELECT (SELECT id FROM vendors WHERE name = 'Baker & Taylor' LIMIT 1),
       (SELECT id FROM funds WHERE code = 'FY26-GENERAL' LIMIT 1),
       'submitted', '2026-02-13', '2026-03-08', 525.00, 'Mixed fiction', 1, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM purchase_orders WHERE status = 'submitted');

INSERT INTO purchase_orders (vendor_id, fund_id, status, order_date, expected_delivery, actual_delivery, total_amount, notes, created_by_id, created_at, updated_at)
SELECT (SELECT id FROM vendors WHERE name = 'Penguin Random House' LIMIT 1),
       (SELECT id FROM funds WHERE code = 'FY26-DIGITAL' LIMIT 1),
       'partially_received', '2026-02-10', '2026-03-05', '2026-02-20', 89.97, 'Digital media', 1, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM purchase_orders WHERE status = 'partially_received');

INSERT INTO purchase_orders (vendor_id, fund_id, status, order_date, expected_delivery, actual_delivery, total_amount, notes, created_by_id, created_at, updated_at)
SELECT (SELECT id FROM vendors WHERE name = 'Ingram Book Company' LIMIT 1),
       (SELECT id FROM funds WHERE code = 'FY26-CHILDREN' LIMIT 1),
       'received', '2026-02-01', '2026-02-28', '2026-02-27', 199.90, 'Board books batch', 1, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM purchase_orders WHERE status = 'received');

-- 5. UPDATE FUND AMOUNTS
UPDATE funds SET encumbered_amount = 525.00 + 156.00, spent_amount = 199.90 + 89.97
WHERE code IN ('FY26-GENERAL', 'FY26-REFERENCE', 'FY26-CHILDREN', 'FY26-DIGITAL');

-- 6. VERIFICATION
SELECT '✓ Seed Data Loaded' as status;
SELECT COUNT(*) as funds_count FROM funds WHERE fiscal_year = 2026;
SELECT COUNT(*) as vendors_count FROM vendors WHERE is_active = true;
SELECT COUNT(*) as pos_count FROM purchase_orders;
SELECT COUNT(*) as catalog_count FROM catalog_items;

COMMIT;
