# Acquisitions Enhancements for Librarians

## 1) Make the daily workflow faster
- Add a **single “Today’s Queue” view** that prioritizes: urgent holds pressure, overdue invoices, approvals waiting >48h, and stalled orders.
- Support **saved filters and presets** by branch, fund, format, selector, vendor, and fiscal period.
- Add **bulk actions** (approve, split/merge line items, assign fund, set expected date, mark follow-up).

## 2) Improve decision quality before ordering
- Add a **demand signal panel** on each recommendation/order line:
  - hold ratio, recent circulation trend, interlibrary loan requests, waitlist age, and title duplication by format.
- Show **collection balance indicators** (age/subject/language/diversity goals) to support policy-based buying.
- Surface **automatic alternatives** (same author/series/edition) when pricing or availability is poor.

## 3) Strengthen budget and fund control
- Add **real-time fund encumbrance math** at line-item and basket levels.
- Provide **forecast mode** with “what-if” scenarios (carryover, inflation %, seasonal demand).
- Include **budget guardrails**:
  - warning at 80/90/100% spend,
  - hard stop rules per fund,
  - manager override audit trail.

## 4) Reduce vendor friction
- Standardize **vendor scorecards** (fill rate, average lead time, cancellation rate, invoice error rate).
- Support **EDI/API status sync** so librarians can see acknowledgements, partial fills, and shipment ETAs without leaving the system.
- Add **automated claim workflows** for delayed or missing items.

## 5) Make approvals and collaboration clearer
- Implement **role-aware approval routing** (selector -> branch manager -> acquisitions lead) with SLA timers.
- Add in-record **comments and @mentions** so conversation stays attached to each order/basket.
- Create **handoff summaries** for shift changes and leave coverage.

## 6) Improve receiving and invoice matching
- Support **three-way match** (PO, receipt, invoice) with explicit exception handling.
- Add fast **partial receipt flows** for multi-copy and multi-part orders.
- Flag common issues automatically (price variance, wrong edition, duplicate invoice).

## 7) Increase transparency for patrons and staff
- Provide **estimated shelf date** and processing stage visibility in staff-facing and patron-facing views (if policy allows).
- Add **delay reason taxonomy** (publisher delay, backorder, shipping issue, metadata issue) for better communication and reporting.

## 8) Reporting and KPIs librarians can actually use
Create a lightweight acquisitions dashboard with:
- request-to-order cycle time,
- order-to-receipt lead time,
- on-time vendor performance,
- cancellation causes,
- spend by audience/format/branch,
- % of purchases tied to demonstrated demand.

## 9) Recommended implementation sequence (90-day plan)
1. **Weeks 1-3:** Queue view, saved filters, bulk actions, approval SLA timers.
2. **Weeks 4-6:** Demand signal panel, fund guardrails, core dashboard KPIs.
3. **Weeks 7-9:** Vendor scorecards, claim automation, three-way match exceptions.
4. **Weeks 10-12:** Patron/staff status transparency and advanced forecasting.

## 10) Quick wins (high impact, low effort)
- Add “stalled >7 days” and “expected date passed” default views.
- Add one-click re-order from prior line with fund/vendor defaults.
- Add invoice error reason codes with exportable monthly summary.
- Add branch-level spend snapshot emailed weekly to selectors.
