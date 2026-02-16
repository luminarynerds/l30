-- LSC Acquisitions Seed Data
-- This script populates the acquisitions system with realistic test data
-- Run with: psql -U postgres -d lsc_library -f acquisitions_seed_data.sql

BEGIN;

-- 1. CREATE STAFF USERS FOR TESTING
INSERT INTO users (id, username, email, password_hash, role, is_active, created_at, updated_at)
VALUES
  ('550e8400-e29b-41d4-a716-446655440001', 'acquisitions.manager', 'acq-manager@lsc.test', '$2b$12$abc123', 'ADMIN', true, NOW(), NOW()),
  ('550e8400-e29b-41d4-a716-446655440002', 'acquisitions.librarian', 'acq-librarian@lsc.test', '$2b$12$abc456', 'STAFF', true, NOW(), NOW())
ON CONFLICT DO NOTHING;

-- 2. CREATE FUNDS (FY2026)
INSERT INTO funds (id, code, name, description, fiscal_year, allocated_amount, encumbered_amount, spent_amount, status, created_at, updated_at)
VALUES
  (1, 'FY26-GENERAL', 'General Collection Fund', 'General materials for all patrons', 2026, 25000.00, 0.00, 0.00, 'ACTIVE', NOW(), NOW()),
  (2, 'FY26-CHILDREN', 'Children''s Materials Fund', 'Books and materials for children ages 0-12', 2026, 15000.00, 0.00, 0.00, 'ACTIVE', NOW(), NOW()),
  (3, 'FY26-REFERENCE', 'Reference Materials Fund', 'Reference books, encyclopedias, and research materials', 2026, 10000.00, 0.00, 0.00, 'ACTIVE', NOW(), NOW()),
  (4, 'FY26-DIGITAL', 'Digital Resources Fund', 'E-books, audiobooks, and online subscriptions', 2026, 20000.00, 0.00, 0.00, 'ACTIVE', NOW(), NOW()),
  (5, 'FY26-MEDIA', 'Media Fund', 'DVDs, Blu-rays, CDs, and streaming content', 2026, 8000.00, 0.00, 0.00, 'ACTIVE', NOW(), NOW())
ON CONFLICT DO NOTHING;

-- 3. CREATE VENDORS
INSERT INTO vendors (id, name, contact_name, email, phone, address, account_number, notes, is_active, created_at, updated_at)
VALUES
  (1, 'Baker & Taylor', 'John Smith', 'orders@bt.com', '1-800-258-3774', '2709 Water Ridge Parkway, Charlotte, NC 28217', 'BT12345', 'Primary general wholesaler', true, NOW(), NOW()),
  (2, 'Ingram Book Company', 'Sarah Johnson', 'library@ingrambook.com', '1-800-937-8000', '1 Ingram Blvd, La Vergne, TN 37086', 'ING67890', 'Secondary general wholesaler', true, NOW(), NOW()),
  (3, 'Scholastic Book Clubs', 'Mike Chen', 'libraries@scholastic.com', '1-800-724-2424', '557 Broadway, New York, NY 10012', 'SCH11111', 'Children''s and educational materials', true, NOW(), NOW()),
  (4, 'Penguin Random House', 'Emily Davis', 'library.sales@penguinrandomhouse.com', '1-800-726-0600', '375 Hudson Street, New York, NY 10014', 'PRH22222', 'Publisher direct orders', true, NOW(), NOW()),
  (5, 'The Indie Booksmith', 'Local Owner', 'orders@indiebook.local', '555-0100', '123 Main St, Springfield', 'LOCAL333', 'Local independent publisher', true, NOW(), NOW()),
  (6, 'OverDrive (eBooks)', 'Account Mgr', 'libraries@overdrive.com', '1-216-573-6886', 'Cleveland, OH', 'OD44444', 'Digital content provider', true, NOW(), NOW()),
  (7, 'Hoopla', 'Partner Ops', 'partner@hoopladigital.com', '1-844-228-6572', 'Digital Platform', 'HP55555', 'Streaming digital media', true, NOW(), NOW()),
  (8, 'National Geographic', 'Orders Dept', 'orders@natgeo.com', '1-800-368-6600', 'Washington, DC', 'NG66666', 'Specialty publisher', true, NOW(), NOW()),
  (9, 'Sourcebooks', 'Library Sales', 'library@sourcebooks.com', '1-630-961-3900', 'Naperville, IL', 'SB77777', 'Independent publisher', true, NOW(), NOW()),
  (10, 'Simon & Schuster', 'Library Reps', 'libraryrelations@simonandschuster.com', '1-800-223-2336', 'New York, NY', 'SS88888', 'Major publisher', true, NOW(), NOW())
ON CONFLICT DO NOTHING;

-- 4. CREATE CATALOG ITEMS FOR PO ITEMS TO REFERENCE
INSERT INTO catalog_items (id, title, author, isbn, publication_year, created_at, updated_at)
VALUES
  (101, 'The Midnight Library', 'Matt Haig', '9780062681256', 2020, NOW(), NOW()),
  (102, 'Project Hail Mary', 'Andy Weir', '9780593135204', 2021, NOW(), NOW()),
  (103, 'Piranesi', 'Susanna Clarke', '9780393867305', 2020, NOW(), NOW()),
  (104, 'The Four Winds', 'Kristin Hannah', '9780316567589', 2021, NOW(), NOW()),
  (105, 'Where the Crawdads Sing', 'Delia Owens', '9780735219113', 2018, NOW(), NOW()),
  (106, 'Bluey: The Album', 'Joff Bush', '9780593307886', 2021, NOW(), NOW()),
  (107, 'If You Give a Mouse a Cookie', 'Laura Numeroff', '9780060245867', 1985, NOW(), NOW()),
  (108, 'The Very Hungry Caterpillar', 'Eric Carle', '9780688003944', 1969, NOW(), NOW()),
  (109, 'Oxford English Dictionary', 'OED', '9780198611868', 2020, NOW(), NOW()),
  (110, 'Encyclopedia Britannica Vol 1', 'Various', '9780852291597', 2020, NOW(), NOW())
ON CONFLICT DO NOTHING;

-- 5. CREATE PURCHASE ORDERS WITH VARIOUS STATUSES

-- Draft PO (just created, being edited)
INSERT INTO purchase_orders (id, po_number, vendor_id, fund_id, status, order_date, expected_delivery, total_amount, notes, created_by_id, created_at, updated_at)
VALUES
  (1, 'PO-2026-001', 1, 1, 'draft', '2026-02-16', '2026-03-15', 245.00, 'Q1 2026 General Collection replenishment', '550e8400-e29b-41d4-a716-446655440002', NOW(), NOW())
ON CONFLICT DO NOTHING;

INSERT INTO purchase_order_items (id, purchase_order_id, title, author, isbn, quantity, unit_price, received_quantity, catalog_item_id, created_at, updated_at)
VALUES
  (1, 1, 'The Midnight Library', 'Matt Haig', '9780062681256', 3, 18.99, 0, 101, NOW(), NOW()),
  (2, 1, 'Project Hail Mary', 'Andy Weir', '9780593135204', 2, 28.99, 0, 102, NOW(), NOW())
ON CONFLICT DO NOTHING;

-- Pending Approval PO
INSERT INTO purchase_orders (id, po_number, vendor_id, fund_id, status, order_date, expected_delivery, total_amount, notes, created_by_id, created_at, updated_at)
VALUES
  (2, 'PO-2026-002', 3, 2, 'pending_approval', '2026-02-15', '2026-03-10', 189.95, 'Children''s picture books bulk order', '550e8400-e29b-41d4-a716-446655440002', NOW(), NOW())
ON CONFLICT DO NOTHING;

INSERT INTO purchase_order_items (id, purchase_order_id, title, author, isbn, quantity, unit_price, received_quantity, catalog_item_id, created_at, updated_at)
VALUES
  (3, 2, 'If You Give a Mouse a Cookie', 'Laura Numeroff', '9780060245867', 5, 7.99, 0, 107, NOW(), NOW()),
  (4, 2, 'The Very Hungry Caterpillar', 'Eric Carle', '9780688003944', 10, 9.99, 0, 108, NOW(), NOW())
ON CONFLICT DO NOTHING;

-- Approved PO
INSERT INTO purchase_orders (id, po_number, vendor_id, fund_id, status, order_date, expected_delivery, total_amount, notes, created_by_id, approved_by_id, approved_at, created_at, updated_at)
VALUES
  (3, 'PO-2026-003', 2, 3, 'approved', '2026-02-14', '2026-03-20', 156.00, 'Reference collection expansion', '550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', NOW(), NOW(), NOW())
ON CONFLICT DO NOTHING;

INSERT INTO purchase_order_items (id, purchase_order_id, title, author, isbn, quantity, unit_price, received_quantity, catalog_item_id, created_at, updated_at)
VALUES
  (5, 3, 'Oxford English Dictionary', 'OED', '9780198611868', 1, 156.00, 0, 109, NOW(), NOW())
ON CONFLICT DO NOTHING;

-- Submitted to vendor PO
INSERT INTO purchase_orders (id, po_number, vendor_id, fund_id, status, order_date, expected_delivery, total_amount, notes, created_by_id, approved_by_id, approved_at, created_at, updated_at)
VALUES
  (4, 'PO-2026-004', 1, 1, 'submitted', '2026-02-13', '2026-03-08', 525.00, 'Mixed fiction collection', '550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', NOW(), NOW(), NOW())
ON CONFLICT DO NOTHING;

INSERT INTO purchase_order_items (id, purchase_order_id, title, author, isbn, quantity, unit_price, received_quantity, catalog_item_id, created_at, updated_at)
VALUES
  (6, 4, 'Piranesi', 'Susanna Clarke', '9780393867305', 4, 18.99, 0, 103, NOW(), NOW()),
  (7, 4, 'The Four Winds', 'Kristin Hannah', '9780316567589', 3, 28.99, 0, 104, NOW(), NOW()),
  (8, 4, 'Where the Crawdads Sing', 'Delia Owens', '9780735219113', 5, 18.99, 0, 105, NOW(), NOW())
ON CONFLICT DO NOTHING;

-- Partially Received PO
INSERT INTO purchase_orders (id, po_number, vendor_id, fund_id, status, order_date, expected_delivery, actual_delivery, total_amount, notes, created_by_id, approved_by_id, approved_at, created_at, updated_at)
VALUES
  (5, 'PO-2026-005', 4, 4, 'partially_received', '2026-02-10', '2026-03-05', '2026-02-20', 89.97, 'Digital media pilot program', '550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', NOW(), NOW(), NOW())
ON CONFLICT DO NOTHING;

INSERT INTO purchase_order_items (id, purchase_order_id, title, author, isbn, quantity, unit_price, received_quantity, catalog_item_id, created_at, updated_at)
VALUES
  (9, 5, 'Bluey: The Album', 'Joff Bush', '9780593307886', 3, 29.99, 2, 106, NOW(), NOW())
ON CONFLICT DO NOTHING;

-- Fully Received PO
INSERT INTO purchase_orders (id, po_number, vendor_id, fund_id, status, order_date, expected_delivery, actual_delivery, total_amount, notes, created_by_id, approved_by_id, approved_at, created_at, updated_at)
VALUES
  (6, 'PO-2026-006', 2, 2, 'received', '2026-02-01', '2026-02-28', '2026-02-27', 199.90, 'Children''s board books batch', '550e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', NOW(), NOW(), NOW())
ON CONFLICT DO NOTHING;

INSERT INTO purchase_order_items (id, purchase_order_id, title, author, isbn, quantity, unit_price, received_quantity, catalog_item_id, created_at, updated_at)
VALUES
  (10, 6, 'If You Give a Mouse a Cookie', 'Laura Numeroff', '9780060245867', 10, 9.99, 10, 107, NOW(), NOW()),
  (11, 6, 'The Very Hungry Caterpillar', 'Eric Carle', '9780688003944', 10, 9.99, 10, 108, NOW(), NOW())
ON CONFLICT DO NOTHING;

-- Update fund amounts to reflect POs
UPDATE funds SET
  encumbered_amount = 525.00,
  spent_amount = 199.90 + 89.97
WHERE id = 1;

UPDATE funds SET
  spent_amount = 199.90
WHERE id = 2;

UPDATE funds SET
  encumbered_amount = 156.00
WHERE id = 3;

-- 6. VERIFY DATA LOADED
SELECT 'Funds Created: ' || COUNT(*) as result FROM funds WHERE fiscal_year = 2026;
SELECT 'Vendors Created: ' || COUNT(*) as result FROM vendors WHERE is_active = true;
SELECT 'Purchase Orders Created: ' || COUNT(*) as result FROM purchase_orders;
SELECT 'PO Items Created: ' || COUNT(*) as result FROM purchase_order_items;

COMMIT;

-- Verification Queries (run after commit)
-- SELECT 'Fund Summary' as query;
-- SELECT code, name, allocated_amount, encumbered_amount, spent_amount,
--        (allocated_amount - encumbered_amount - spent_amount) as available_amount
-- FROM funds WHERE fiscal_year = 2026;
--
-- SELECT 'Vendor Summary' as query;
-- SELECT COUNT(*) as total_vendors, SUM(CASE WHEN is_active THEN 1 ELSE 0 END) as active_vendors
-- FROM vendors;
--
-- SELECT 'PO Status Distribution' as query;
-- SELECT status, COUNT(*) as count FROM purchase_orders GROUP BY status;
--
-- SELECT 'Total PO Value by Status' as query;
-- SELECT status, SUM(total_amount) as total FROM purchase_orders GROUP BY status;
