-- LSC Acquisitions Seed Data (Fixed for actual schema)
-- This script populates the acquisitions system with realistic test data

BEGIN;

-- 1. CREATE STAFF USERS FOR TESTING (using correct schema)
INSERT INTO users (email, password_hash, first_name, last_name, role, is_active, patron_status, created_at, updated_at)
VALUES
  ('acq-manager@lsc.test', '$2b$12$abc123', 'Acquisitions', 'Manager', 'ADMIN', true, 'ACTIVE', NOW(), NOW()),
  ('acq-librarian@lsc.test', '$2b$12$abc456', 'Acquisitions', 'Librarian', 'STAFF', true, 'ACTIVE', NOW(), NOW())
ON CONFLICT (email) DO NOTHING;

-- 2. CREATE FUNDS (FY2026)
INSERT INTO funds (code, name, description, fiscal_year, allocated_amount, encumbered_amount, spent_amount, status, created_at, updated_at)
VALUES
  ('FY26-GENERAL', 'General Collection Fund', 'General materials for all patrons', 2026, 25000.00, 0.00, 0.00, 'ACTIVE', NOW(), NOW()),
  ('FY26-CHILDREN', 'Children''s Materials Fund', 'Books and materials for children ages 0-12', 2026, 15000.00, 0.00, 0.00, 'ACTIVE', NOW(), NOW()),
  ('FY26-REFERENCE', 'Reference Materials Fund', 'Reference books, encyclopedias, and research materials', 2026, 10000.00, 0.00, 0.00, 'ACTIVE', NOW(), NOW()),
  ('FY26-DIGITAL', 'Digital Resources Fund', 'E-books, audiobooks, and online subscriptions', 2026, 20000.00, 0.00, 0.00, 'ACTIVE', NOW(), NOW()),
  ('FY26-MEDIA', 'Media Fund', 'DVDs, Blu-rays, CDs, and streaming content', 2026, 8000.00, 0.00, 0.00, 'ACTIVE', NOW(), NOW())
ON CONFLICT (code) DO NOTHING;

-- 3. CREATE VENDORS
INSERT INTO vendors (name, contact_name, email, phone, address, account_number, notes, is_active, created_at, updated_at)
VALUES
  ('Baker & Taylor', 'John Smith', 'orders@bt.com', '1-800-258-3774', '2709 Water Ridge Parkway, Charlotte, NC 28217', 'BT12345', 'Primary general wholesaler', true, NOW(), NOW()),
  ('Ingram Book Company', 'Sarah Johnson', 'library@ingrambook.com', '1-800-937-8000', '1 Ingram Blvd, La Vergne, TN 37086', 'ING67890', 'Secondary general wholesaler', true, NOW(), NOW()),
  ('Scholastic Book Clubs', 'Mike Chen', 'libraries@scholastic.com', '1-800-724-2424', '557 Broadway, New York, NY 10012', 'SCH11111', 'Children''s and educational materials', true, NOW(), NOW()),
  ('Penguin Random House', 'Emily Davis', 'library.sales@penguinrandomhouse.com', '1-800-726-0600', '375 Hudson Street, New York, NY 10014', 'PRH22222', 'Publisher direct orders', true, NOW(), NOW()),
  ('The Indie Booksmith', 'Local Owner', 'orders@indiebook.local', '555-0100', '123 Main St, Springfield', 'LOCAL333', 'Local independent publisher', true, NOW(), NOW()),
  ('OverDrive (eBooks)', 'Account Mgr', 'libraries@overdrive.com', '1-216-573-6886', 'Cleveland, OH', 'OD44444', 'Digital content provider', true, NOW(), NOW()),
  ('Hoopla', 'Partner Ops', 'partner@hoopladigital.com', '1-844-228-6572', 'Digital Platform', 'HP55555', 'Streaming digital media', true, NOW(), NOW()),
  ('National Geographic', 'Orders Dept', 'orders@natgeo.com', '1-800-368-6600', 'Washington, DC', 'NG66666', 'Specialty publisher', true, NOW(), NOW()),
  ('Sourcebooks', 'Library Sales', 'library@sourcebooks.com', '1-630-961-3900', 'Naperville, IL', 'SB77777', 'Independent publisher', true, NOW(), NOW()),
  ('Simon & Schuster', 'Library Reps', 'libraryrelations@simonandschuster.com', '1-800-223-2336', 'New York, NY', 'SS88888', 'Major publisher', true, NOW(), NOW())
ON CONFLICT (name) DO NOTHING;

-- 4. GET IDS FOR RELATIONSHIPS (they'll be auto-generated)
-- We'll use the first user and fund created, assuming they get low IDs

-- 5. CREATE CATALOG ITEMS FOR PO ITEMS TO REFERENCE
INSERT INTO catalog_items (title, author, isbn, publication_year, created_at, updated_at)
VALUES
  ('The Midnight Library', 'Matt Haig', '9780062681256', 2020, NOW(), NOW()),
  ('Project Hail Mary', 'Andy Weir', '9780593135204', 2021, NOW(), NOW()),
  ('Piranesi', 'Susanna Clarke', '9780393867305', 2020, NOW(), NOW()),
  ('The Four Winds', 'Kristin Hannah', '9780316567589', 2021, NOW(), NOW()),
  ('Where the Crawdads Sing', 'Delia Owens', '9780735219113', 2018, NOW(), NOW()),
  ('Bluey: The Album', 'Joff Bush', '9780593307886', 2021, NOW(), NOW()),
  ('If You Give a Mouse a Cookie', 'Laura Numeroff', '9780060245867', 1985, NOW(), NOW()),
  ('The Very Hungry Caterpillar', 'Eric Carle', '9780688003944', 1969, NOW(), NOW()),
  ('Oxford English Dictionary', 'OED', '9780198611868', 2020, NOW(), NOW()),
  ('Encyclopedia Britannica Vol 1', 'Various', '9780852291597', 2020, NOW(), NOW())
ON CONFLICT (isbn) DO NOTHING;

-- 6. CREATE PURCHASE ORDERS WITH VARIOUS STATUSES (using subqueries to get IDs)
-- Draft PO
INSERT INTO purchase_orders (vendor_id, fund_id, status, order_date, expected_delivery, total_amount, notes, created_by_id, created_at, updated_at)
SELECT v.id, f.id, 'draft', '2026-02-16', '2026-03-15', 245.00, 'Q1 2026 General Collection replenishment', u.id, NOW(), NOW()
FROM vendors v, funds f, users u
WHERE v.name = 'Baker & Taylor' AND f.code = 'FY26-GENERAL' AND u.email = 'acq-librarian@lsc.test'
LIMIT 1;

-- Add items to draft PO
INSERT INTO purchase_order_items (purchase_order_id, title, author, isbn, quantity, unit_price, received_quantity, catalog_item_id, created_at, updated_at)
SELECT po.id, 'The Midnight Library', 'Matt Haig', '9780062681256', 3, 18.99, 0, ci.id, NOW(), NOW()
FROM purchase_orders po, catalog_items ci
WHERE po.status = 'draft' AND ci.isbn = '9780062681256'
LIMIT 1;

INSERT INTO purchase_order_items (purchase_order_id, title, author, isbn, quantity, unit_price, received_quantity, catalog_item_id, created_at, updated_at)
SELECT po.id, 'Project Hail Mary', 'Andy Weir', '9780593135204', 2, 28.99, 0, ci.id, NOW(), NOW()
FROM purchase_orders po, catalog_items ci
WHERE po.status = 'draft' AND ci.isbn = '9780593135204'
LIMIT 1;

-- Pending Approval PO
INSERT INTO purchase_orders (vendor_id, fund_id, status, order_date, expected_delivery, total_amount, notes, created_by_id, created_at, updated_at)
SELECT v.id, f.id, 'pending_approval', '2026-02-15', '2026-03-10', 189.95, 'Children''s picture books bulk order', u.id, NOW(), NOW()
FROM vendors v, funds f, users u
WHERE v.name = 'Scholastic Book Clubs' AND f.code = 'FY26-CHILDREN' AND u.email = 'acq-librarian@lsc.test'
LIMIT 1;

-- Approved PO
INSERT INTO purchase_orders (vendor_id, fund_id, status, order_date, expected_delivery, total_amount, notes, created_by_id, approved_by_id, approved_at, created_at, updated_at)
SELECT v.id, f.id, 'approved', '2026-02-14', '2026-03-20', 156.00, 'Reference collection expansion', u1.id, u2.id, NOW(), NOW(), NOW()
FROM vendors v, funds f, users u1, users u2
WHERE v.name = 'Ingram Book Company' AND f.code = 'FY26-REFERENCE' AND u1.email = 'acq-librarian@lsc.test' AND u2.email = 'acq-manager@lsc.test'
LIMIT 1;

-- Submitted to vendor PO
INSERT INTO purchase_orders (vendor_id, fund_id, status, order_date, expected_delivery, total_amount, notes, created_by_id, approved_by_id, approved_at, created_at, updated_at)
SELECT v.id, f.id, 'submitted', '2026-02-13', '2026-03-08', 525.00, 'Mixed fiction collection', u1.id, u2.id, NOW(), NOW(), NOW()
FROM vendors v, funds f, users u1, users u2
WHERE v.name = 'Baker & Taylor' AND f.code = 'FY26-GENERAL' AND u1.email = 'acq-librarian@lsc.test' AND u2.email = 'acq-manager@lsc.test'
LIMIT 1;

-- Partially Received PO
INSERT INTO purchase_orders (vendor_id, fund_id, status, order_date, expected_delivery, actual_delivery, total_amount, notes, created_by_id, approved_by_id, approved_at, created_at, updated_at)
SELECT v.id, f.id, 'partially_received', '2026-02-10', '2026-03-05', '2026-02-20', 89.97, 'Digital media pilot program', u1.id, u2.id, NOW(), NOW(), NOW()
FROM vendors v, funds f, users u1, users u2
WHERE v.name = 'Penguin Random House' AND f.code = 'FY26-DIGITAL' AND u1.email = 'acq-librarian@lsc.test' AND u2.email = 'acq-manager@lsc.test'
LIMIT 1;

-- Fully Received PO
INSERT INTO purchase_orders (vendor_id, fund_id, status, order_date, expected_delivery, actual_delivery, total_amount, notes, created_by_id, approved_by_id, approved_at, created_at, updated_at)
SELECT v.id, f.id, 'received', '2026-02-01', '2026-02-28', '2026-02-27', 199.90, 'Children''s board books batch', u1.id, u2.id, NOW(), NOW(), NOW()
FROM vendors v, funds f, users u1, users u2
WHERE v.name = 'Ingram Book Company' AND f.code = 'FY26-CHILDREN' AND u1.email = 'acq-librarian@lsc.test' AND u2.email = 'acq-manager@lsc.test'
LIMIT 1;

-- Update fund amounts to reflect POs
UPDATE funds SET encumbered_amount = 525.00, spent_amount = 199.90 + 89.97 WHERE code = 'FY26-GENERAL';
UPDATE funds SET spent_amount = 199.90 WHERE code = 'FY26-CHILDREN';
UPDATE funds SET encumbered_amount = 156.00 WHERE code = 'FY26-REFERENCE';

-- 7. VERIFY DATA LOADED
SELECT '✓ Seed Data Loaded Successfully' as status;
SELECT 'Funds Created: ' || COUNT(*) as result FROM funds WHERE fiscal_year = 2026;
SELECT 'Vendors Created: ' || COUNT(*) as result FROM vendors WHERE is_active = true;
SELECT 'Purchase Orders Created: ' || COUNT(*) as result FROM purchase_orders;
SELECT 'PO Items Created: ' || COUNT(*) as result FROM purchase_order_items;
SELECT 'Users Created: ' || COUNT(*) as result FROM users WHERE email LIKE '%lsc.test%';

COMMIT;
