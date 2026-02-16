-- LSC Acquisitions Seed Data - Working Version (No Catalog Dependency)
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

-- 3. CREATE PURCHASE ORDERS WITH VARIOUS STATUSES FOR TESTING WORKFLOW
-- Draft PO
INSERT INTO purchase_orders (po_number, vendor_id, fund_id, status, order_date, expected_delivery, total_amount, notes, created_by_id)
SELECT
  'PO-2026-001',
  (SELECT MIN(id) FROM vendors),
  (SELECT id FROM funds WHERE code = 'FY26-GENERAL'),
  'draft',
  '2026-02-16'::date,
  '2026-03-15'::date,
  245.00,
  'Q1 2026 General Collection - Draft for editing',
  1;

-- Pending Approval PO
INSERT INTO purchase_orders (po_number, vendor_id, fund_id, status, order_date, expected_delivery, total_amount, notes, created_by_id)
SELECT
  'PO-2026-002',
  (SELECT id FROM vendors WHERE name = 'Scholastic Book Clubs'),
  (SELECT id FROM funds WHERE code = 'FY26-CHILDREN'),
  'pending_approval',
  '2026-02-15'::date,
  '2026-03-10'::date,
  189.95,
  'Children''s picture books - Awaiting director approval',
  1;

-- Approved PO
INSERT INTO purchase_orders (po_number, vendor_id, fund_id, status, order_date, expected_delivery, total_amount, notes, created_by_id)
SELECT
  'PO-2026-003',
  (SELECT id FROM vendors WHERE name = 'Ingram Book Company'),
  (SELECT id FROM funds WHERE code = 'FY26-REFERENCE'),
  'approved',
  '2026-02-14'::date,
  '2026-03-20'::date,
  156.00,
  'Reference materials - Director approved, ready for submission',
  1;

-- Submitted to Vendor PO (budget is encumbered)
INSERT INTO purchase_orders (po_number, vendor_id, fund_id, status, order_date, expected_delivery, total_amount, notes, created_by_id)
SELECT
  'PO-2026-004',
  (SELECT id FROM vendors WHERE name = 'Baker & Taylor'),
  (SELECT id FROM funds WHERE code = 'FY26-GENERAL'),
  'submitted',
  '2026-02-13'::date,
  '2026-03-08'::date,
  525.00,
  'Mixed fiction collection - Submitted to vendor, budget encumbered',
  1;

-- Partially Received PO
INSERT INTO purchase_orders (po_number, vendor_id, fund_id, status, order_date, expected_delivery, actual_delivery, total_amount, notes, created_by_id)
SELECT
  'PO-2026-005',
  (SELECT id FROM vendors WHERE name = 'Penguin Random House'),
  (SELECT id FROM funds WHERE code = 'FY26-DIGITAL'),
  'partially_received',
  '2026-02-10'::date,
  '2026-03-05'::date,
  '2026-02-20'::date,
  89.97,
  'Digital media - Partial delivery received',
  1;

-- Fully Received PO (budget moved from encumbered to spent)
INSERT INTO purchase_orders (po_number, vendor_id, fund_id, status, order_date, expected_delivery, actual_delivery, total_amount, notes, created_by_id)
SELECT
  'PO-2026-006',
  (SELECT id FROM vendors WHERE name = 'Ingram Book Company'),
  (SELECT id FROM funds WHERE code = 'FY26-CHILDREN'),
  'received',
  '2026-02-01'::date,
  '2026-02-28'::date,
  '2026-02-27'::date,
  199.90,
  'Children''s board books - Fully received and cataloged',
  1;

-- 4. UPDATE FUND AMOUNTS TO REFLECT PURCHASE ORDERS
UPDATE funds SET encumbered_amount = 525.00 + 156.00 WHERE code = 'FY26-GENERAL';
UPDATE funds SET encumbered_amount = 0.00, spent_amount = 199.90 WHERE code = 'FY26-CHILDREN';
UPDATE funds SET encumbered_amount = 156.00 WHERE code = 'FY26-REFERENCE';
UPDATE funds SET encumbered_amount = 0.00, spent_amount = 89.97 WHERE code = 'FY26-DIGITAL';

-- 5. VERIFICATION & SUMMARY
SELECT '✓ Acquisitions Seed Data Loaded Successfully!' as result;
SELECT '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator;
SELECT (SELECT COUNT(*) FROM funds WHERE fiscal_year = 2026)::text || ' Funds Created (FY2026)' as data_summary;
SELECT (SELECT COUNT(*) FROM vendors)::text || ' Vendors Available for Orders' as data_summary;
SELECT (SELECT COUNT(*) FROM purchase_orders)::text || ' Purchase Orders Created' as data_summary;
SELECT '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' as separator;
SELECT 'PO Status Distribution:' as test_coverage;
SELECT '  ' || status || ': ' || COUNT(*)::text FROM purchase_orders GROUP BY status ORDER BY status;
SELECT '' as ready;
SELECT 'Ready for staff testing! Access /staff/acquisition to:' as instructions;
SELECT '  ✓ Draft PO - Click Submit for Approval to start workflow' as tasks;
SELECT '  ✓ Pending PO - Test director approval flow' as tasks;
SELECT '  ✓ Approved PO - Click Submit to Vendor' as tasks;
SELECT '  ✓ Submitted PO - Test receiving workflow' as tasks;
SELECT '  ✓ Partial/Received - View completed orders' as tasks;

COMMIT;
