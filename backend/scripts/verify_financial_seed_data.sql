-- SPDX-FileCopyrightText: 2026 Luminary Nerds
-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Verification queries for financial seed data
-- Run after seed_financial_data.py to confirm all data was seeded correctly

-- ============================================================
-- 1. FINES OVERVIEW
-- ============================================================

-- Fines by status
SELECT status, COUNT(*) as count,
       SUM(amount) as total_amount,
       SUM(amount_paid) as total_paid,
       SUM(amount - amount_paid) as total_outstanding
FROM fines
GROUP BY status
ORDER BY status;

-- Fines by type
SELECT fine_type, COUNT(*) as count,
       SUM(amount) as total_amount
FROM fines
GROUP BY fine_type
ORDER BY fine_type;

-- Fines by status and type (cross-tab)
SELECT fine_type, status, COUNT(*) as count, SUM(amount) as total
FROM fines
GROUP BY fine_type, status
ORDER BY fine_type, status;

-- ============================================================
-- 2. PAYMENT HISTORY
-- ============================================================

-- Payment methods breakdown
SELECT payment_method, COUNT(*) as count,
       SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END) as payments,
       SUM(CASE WHEN amount < 0 THEN amount ELSE 0 END) as refunds
FROM fine_payment_history
GROUP BY payment_method
ORDER BY payment_method;

-- Refund records
SELECT fph.id, fph.amount, fph.payment_method, fph.notes, fph.receipt_number,
       fph.created_at
FROM fine_payment_history fph
WHERE fph.amount < 0
ORDER BY fph.created_at DESC;

-- ============================================================
-- 3. WAIVED FINES AND FEE EXEMPTIONS
-- ============================================================

-- Waived fines with reasons
SELECT f.id, f.fine_type, f.amount, f.description, f.notes as waiver_reason,
       f.waived_at, u.first_name || ' ' || u.last_name as waived_by
FROM fines f
LEFT JOIN users u ON f.waived_by_id = u.id
WHERE f.status = 'waived'
ORDER BY f.waived_at DESC;

-- Fee exemptions (waived fines with EXEMPTION in notes)
SELECT f.id, f.amount, f.description, f.notes
FROM fines f
WHERE f.status = 'waived' AND f.notes LIKE '%EXEMPTION%'
ORDER BY f.created_at DESC;

-- ============================================================
-- 4. PAYMENT PLANS
-- ============================================================

SELECT pp.id, u.first_name || ' ' || u.last_name as patron,
       pp.total_amount, pp.installment_amount, pp.frequency,
       pp.status, pp.amount_paid, pp.payments_made,
       pp.total_payments_expected, pp.notes
FROM payment_plans pp
JOIN users u ON pp.user_id = u.id
ORDER BY pp.status, pp.created_at DESC;

-- ============================================================
-- 5. FINE POLICIES
-- ============================================================

SELECT name, policy_type, applies_to_item_types, applies_to_user_roles,
       fine_per_day, maximum_cap, grace_period_hours, is_active
FROM fine_policies
ORDER BY name;

-- ============================================================
-- 6. FUND MANAGEMENT
-- ============================================================

-- Fund allocations and balances
SELECT code, name, fiscal_year, status,
       allocated_amount,
       encumbered_amount,
       spent_amount,
       (allocated_amount - encumbered_amount - spent_amount) as available
FROM funds
ORDER BY fiscal_year DESC, code;

-- Total budget summary
SELECT fiscal_year,
       COUNT(*) as fund_count,
       SUM(allocated_amount) as total_allocated,
       SUM(encumbered_amount) as total_encumbered,
       SUM(spent_amount) as total_spent,
       SUM(allocated_amount - encumbered_amount - spent_amount) as total_available
FROM funds
GROUP BY fiscal_year
ORDER BY fiscal_year DESC;

-- ============================================================
-- 7. FUND TRANSACTIONS (Purchase Orders)
-- ============================================================

-- Purchase orders with fund info
SELECT po.po_number, v.name as vendor, f.code as fund_code,
       po.status, po.total_amount, po.order_date,
       (SELECT COUNT(*) FROM purchase_order_items poi WHERE poi.purchase_order_id = po.id) as item_count
FROM purchase_orders po
JOIN vendors v ON po.vendor_id = v.id
JOIN funds f ON po.fund_id = f.id
ORDER BY po.order_date DESC;

-- Spending by fund
SELECT f.code, f.name,
       COUNT(po.id) as order_count,
       SUM(po.total_amount) as total_ordered
FROM funds f
LEFT JOIN purchase_orders po ON f.id = po.fund_id
GROUP BY f.code, f.name
ORDER BY f.code;

-- ============================================================
-- 8. VENDORS
-- ============================================================

SELECT v.name, v.contact_name, v.email, v.account_number,
       COUNT(po.id) as order_count,
       COALESCE(SUM(po.total_amount), 0) as total_business
FROM vendors v
LEFT JOIN purchase_orders po ON v.id = po.vendor_id
GROUP BY v.id, v.name, v.contact_name, v.email, v.account_number
ORDER BY total_business DESC;

-- ============================================================
-- 9. FINANCIAL REPORT READINESS CHECK
-- ============================================================

-- Revenue data check (paid fines with paid_at dates)
SELECT COUNT(*) as paid_fines_with_dates
FROM fines
WHERE status IN ('paid', 'partial') AND paid_at IS NOT NULL;

-- Outstanding balance aging
SELECT
  CASE
    WHEN EXTRACT(DAY FROM NOW() - created_at) <= 30 THEN '0-30 days'
    WHEN EXTRACT(DAY FROM NOW() - created_at) <= 60 THEN '31-60 days'
    WHEN EXTRACT(DAY FROM NOW() - created_at) <= 90 THEN '61-90 days'
    ELSE '90+ days'
  END as aging_bucket,
  COUNT(*) as count,
  SUM(amount - amount_paid) as total_outstanding
FROM fines
WHERE status IN ('unpaid', 'partial')
GROUP BY aging_bucket
ORDER BY aging_bucket;
