-- Verification Queries for Acquisitions and Inventory Seed Data
-- Run these queries to verify the new operational seed data

-- ============================================================================
-- ACQUISITIONS DATA VERIFICATION
-- ============================================================================

-- Summary of funds
SELECT
    'Acquisitions: Funds Summary' as check_name,
    COUNT(*) as total_funds,
    COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
    COUNT(CASE WHEN status = 'inactive' THEN 1 END) as inactive,
    COALESCE(SUM(allocated_amount), 0) as total_allocated
FROM funds;

-- Sample funds
SELECT 'Acquisitions: Sample Funds' as check_name,
       id, code, name, fiscal_year, allocated_amount, status
FROM funds
ORDER BY id LIMIT 5;

-- Vendors summary
SELECT
    'Acquisitions: Vendors Summary' as check_name,
    COUNT(*) as total_vendors,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active,
    COUNT(CASE WHEN email IS NOT NULL THEN 1 END) as with_email,
    COUNT(CASE WHEN phone IS NOT NULL THEN 1 END) as with_phone
FROM vendors;

-- Sample vendors with contact info
SELECT 'Acquisitions: Sample Vendors' as check_name,
       id, name, contact_name, email, phone, is_active
FROM vendors
ORDER BY id LIMIT 5;

-- Purchase orders by status
SELECT
    'Acquisitions: PO Status Breakdown' as check_name,
    status, COUNT(*) as count, COALESCE(SUM(total_amount), 0) as total_value
FROM purchase_orders
GROUP BY status
ORDER BY status;

-- Purchase order details
SELECT 'Acquisitions: Sample POs' as check_name,
       po.id, po.po_number, po.status, po.order_date, v.name, f.name, po.total_amount
FROM purchase_orders po
LEFT JOIN vendors v ON po.vendor_id = v.id
LEFT JOIN funds f ON po.fund_id = f.id
ORDER BY po.id LIMIT 5;

-- Purchase order items
SELECT
    'Acquisitions: PO Items Summary' as check_name,
    COUNT(*) as total_items,
    COUNT(CASE WHEN received_quantity > 0 THEN 1 END) as partially_received,
    COUNT(CASE WHEN received_quantity >= quantity THEN 1 END) as fully_received,
    COALESCE(SUM(quantity * unit_price), 0) as total_po_value
FROM purchase_order_items;

-- EDI transaction summary
SELECT
    'Acquisitions: EDI Transactions Summary' as check_name,
    COUNT(*) as total_transactions,
    COUNT(CASE WHEN direction = 'outbound' THEN 1 END) as outbound,
    COUNT(CASE WHEN direction = 'inbound' THEN 1 END) as inbound
FROM edi_transactions;

-- EDI transactions by type and status
SELECT 'Acquisitions: EDI Transaction Types' as check_name,
       message_type, status, COUNT(*) as count
FROM edi_transactions
GROUP BY message_type, status
ORDER BY message_type, status;

-- EDI invoices
SELECT
    'Acquisitions: EDI Invoices Summary' as check_name,
    COUNT(*) as total_invoices,
    COUNT(CASE WHEN status = 'matched' THEN 1 END) as matched,
    COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved,
    COALESCE(SUM(total_amount), 0) as total_value
FROM edi_invoices;

-- EDI shipment notices
SELECT
    'Acquisitions: EDI Shipment Notices Summary' as check_name,
    COUNT(*) as total_shipments,
    COUNT(CASE WHEN is_processed = true THEN 1 END) as processed,
    COALESCE(SUM(total_items_shipped), 0) as total_items
FROM edi_shipment_notices;

-- Vendor EDI profiles
SELECT
    'Acquisitions: Vendor EDI Profiles' as check_name,
    COUNT(*) as total_profiles,
    COUNT(CASE WHEN is_enabled = true THEN 1 END) as enabled,
    COUNT(CASE WHEN supports_orders = true THEN 1 END) as support_orders,
    COUNT(CASE WHEN supports_invoic = true THEN 1 END) as support_invoices
FROM vendor_edi_profiles;

-- ============================================================================
-- INVENTORY DATA VERIFICATION
-- ============================================================================

-- Item copies summary
SELECT
    'Inventory: Item Copies Summary' as check_name,
    COUNT(*) as total_copies,
    COUNT(CASE WHEN condition = 'new' THEN 1 END) as new,
    COUNT(CASE WHEN condition = 'good' THEN 1 END) as good,
    COUNT(CASE WHEN condition = 'fair' THEN 1 END) as fair,
    COUNT(CASE WHEN condition = 'poor' THEN 1 END) as poor,
    COUNT(CASE WHEN condition = 'damaged' THEN 1 END) as damaged,
    COUNT(CASE WHEN condition = 'withdrawn' THEN 1 END) as withdrawn
FROM item_copies;

-- Item copies by acquisition source
SELECT 'Inventory: Item Copies by Source' as check_name,
       acquisition_source, COUNT(*) as count
FROM item_copies
GROUP BY acquisition_source;

-- Item copies by location
SELECT 'Inventory: Item Copies by Location' as check_name,
       location, COUNT(*) as count
FROM item_copies
GROUP BY location
ORDER BY count DESC;

-- Fragile items
SELECT
    'Inventory: Fragile Items' as check_name,
    COUNT(*) as fragile_items,
    COUNT(CASE WHEN handling_instructions IS NOT NULL THEN 1 END) as with_instructions
FROM item_copies
WHERE is_fragile = true;

-- Condition changes summary
SELECT
    'Inventory: Condition Changes Summary' as check_name,
    COUNT(*) as total_changes,
    COUNT(CASE WHEN new_condition = 'damaged' THEN 1 END) as now_damaged,
    COUNT(CASE WHEN repair_cost IS NOT NULL THEN 1 END) as with_repair_cost,
    COALESCE(SUM(repair_cost), 0) as total_repair_value
FROM condition_changes;

-- Damage types recorded
SELECT 'Inventory: Damage Types' as check_name,
       damage_type, COUNT(*) as count
FROM condition_changes
WHERE damage_type IS NOT NULL
GROUP BY damage_type
ORDER BY count DESC;

-- Inventory audits summary
SELECT
    'Inventory: Audits Summary' as check_name,
    COUNT(*) as total_audits,
    COUNT(CASE WHEN completed_at IS NOT NULL THEN 1 END) as completed,
    COUNT(CASE WHEN completed_at IS NULL THEN 1 END) as in_progress
FROM inventory_audits;

-- Audit details with results
SELECT 'Inventory: Audit Details' as check_name,
       id, name, items_expected, items_found, items_missing, items_misplaced, completed_at
FROM inventory_audits
ORDER BY id;

-- Audit discrepancy summary
SELECT 'Inventory: Audit Discrepancies' as check_name,
       SUM(items_missing) as total_missing,
       SUM(items_misplaced) as total_misplaced,
       CAST(SUM(items_missing) AS FLOAT) / NULLIF(SUM(items_expected), 0) * 100 as missing_percentage
FROM inventory_audits;

-- Audit scans summary
SELECT
    'Inventory: Audit Scans Summary' as check_name,
    COUNT(*) as total_scans,
    COUNT(CASE WHEN is_misplaced = true THEN 1 END) as misplaced_items,
    COUNT(CASE WHEN is_misplaced = false THEN 1 END) as correctly_placed
FROM audit_scan;

-- ============================================================================
-- STAFF DASHBOARD METRICS (incorporating new data)
-- ============================================================================

-- Purchase orders awaiting action
SELECT 'Dashboard: POs Awaiting Action' as metric,
       COUNT(*) as count,
       'Draft or pending approval' as description
FROM purchase_orders
WHERE status IN ('draft', 'pending_approval');

-- Items on order (from active POs)
SELECT 'Dashboard: Items on Order' as metric,
       COALESCE(SUM(poi.quantity - COALESCE(poi.received_quantity, 0)), 0) as count,
       'Items not yet received' as description
FROM purchase_order_items poi
JOIN purchase_orders po ON poi.purchase_order_id = po.id
WHERE po.status IN ('approved', 'submitted', 'partially_received');

-- Damaged items pending repair
SELECT 'Dashboard: Items Pending Repair' as metric,
       COUNT(DISTINCT cc.item_copy_id) as count,
       'Items with damage history awaiting repair' as description
FROM condition_changes cc
WHERE cc.new_condition = 'damaged' AND cc.repair_cost IS NOT NULL;

-- Inventory audits in progress
SELECT 'Dashboard: Audits In Progress' as metric,
       COUNT(*) as count,
       'Active inventory audits' as description
FROM inventory_audits
WHERE completed_at IS NULL;

-- Budget utilization
SELECT 'Dashboard: Budget Utilization' as metric,
       CAST(COALESCE(SUM(encumbered_amount + spent_amount), 0) AS VARCHAR) as usage,
       'Total allocated: ' || CAST(COALESCE(SUM(allocated_amount), 0) AS VARCHAR) as details
FROM funds
WHERE status = 'active';

-- ============================================================================
-- DATA INTEGRITY CHECKS
-- ============================================================================

-- Check for orphaned PO items (should be 0)
SELECT 'Integrity: Orphaned PO Items' as check_type, COUNT(*) as issues
FROM purchase_order_items poi
WHERE NOT EXISTS (SELECT 1 FROM purchase_orders po WHERE po.id = poi.purchase_order_id);

-- Check for orphaned item copies (should be 0)
SELECT 'Integrity: Orphaned Item Copies' as check_type, COUNT(*) as issues
FROM item_copies ic
WHERE NOT EXISTS (SELECT 1 FROM catalog_item ci WHERE ci.id = ic.catalog_item_id);

-- Check for orphaned condition changes (should be 0)
SELECT 'Integrity: Orphaned Condition Changes' as check_type, COUNT(*) as issues
FROM condition_changes cc
WHERE NOT EXISTS (SELECT 1 FROM item_copies ic WHERE ic.id = cc.item_copy_id);

-- Check for orphaned audit scans (should be 0)
SELECT 'Integrity: Orphaned Audit Scans' as check_type, COUNT(*) as issues
FROM audit_scan aus
WHERE NOT EXISTS (SELECT 1 FROM inventory_audits ia WHERE ia.id = aus.audit_id)
   OR NOT EXISTS (SELECT 1 FROM item_copies ic WHERE ic.id = aus.item_copy_id);

-- ============================================================================
-- SUMMARY REPORT
-- ============================================================================

SELECT '=== ACQUISITIONS & INVENTORY SEED DATA VERIFICATION ===' as report;
SELECT 'Expected minimum seeded data:' as requirement;
SELECT '  Funds: At least 3-4' as item;
SELECT '  Vendors: At least 3-5 with contact info' as item;
SELECT '  Purchase Orders: At least 5 in various states' as item;
SELECT '  EDI Transactions: At least 5' as item;
SELECT '  Item Copies: At least 50' as item;
SELECT '  Inventory Audits: At least 2' as item;
SELECT '  Condition Changes: At least 10' as item;
SELECT '  No orphaned or constraint-violating records' as item;
