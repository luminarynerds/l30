# Cash Drawer / Petty Cash - Design Document

**Date:** 2026-03-03
**Status:** Approved
**Approach:** Drawer-Centric Model (Approach A)

## Overview

Daily cash reconciliation and till balancing for library branches. Supports both shift-based (individual staff tills) and day-based (shared drawer) modes. Tracks all cash movements: fine payments, service fees, and petty cash outflows. Generates printable reconciliation summaries and bank deposit slips.

## Requirements

- Shift-based and day-based drawer modes
- Track inflows (fine payments, print/copy/room fees, card replacements) and outflows (petty cash)
- Reconciliation with optional denomination breakdown
- Discrepancies over configurable threshold require manager approval
- Printable reconciliation summary and bank deposit slip (PDF)
- Standalone page + EOD integration widget
- Auto-log cash transactions when fines/fees are paid with cash

## Data Model

### CashDrawer

Physical drawer at a desk/location.

| Column | Type | Notes |
|--------|------|-------|
| id | int PK | |
| name | varchar(100) | "Main Desk", "Children's Desk" |
| default_float | decimal(10,2) | starting cash amount (e.g. $100.00) |
| mode | enum | `shift_based` or `day_based` |
| discrepancy_threshold | decimal(10,2) | default $5.00 |
| is_active | bool | soft disable |
| created_at / updated_at | timestamp | |

### CashDrawerSession

One open/close cycle of a drawer.

| Column | Type | Notes |
|--------|------|-------|
| id | int PK | |
| drawer_id | int FK -> CashDrawer | |
| opened_by | int FK -> staff | |
| closed_by | int FK -> staff | nullable until closed |
| approved_by | int FK -> staff | manager who approved discrepancy (nullable) |
| status | enum | `open`, `pending_approval`, `closed` |
| opening_float | decimal(10,2) | actual starting amount |
| expected_total | decimal(10,2) | computed: float + inflows - outflows |
| counted_total | decimal(10,2) | what staff counted at close |
| discrepancy | decimal(10,2) | counted - expected |
| denomination_breakdown | jsonb | optional: `{"$20": 5, "$10": 3, ...}` |
| notes | text | |
| opened_at | timestamp | |
| closed_at | timestamp | nullable until closed |

### CashTransaction

Every cash movement within a session.

| Column | Type | Notes |
|--------|------|-------|
| id | int PK | |
| session_id | int FK -> CashDrawerSession | |
| staff_id | int FK -> staff | who performed it |
| direction | enum | `inflow` or `outflow` |
| category | varchar(50) | `fine_payment`, `print_fee`, `copy_fee`, `room_fee`, `card_replacement`, `petty_cash`, `other` |
| amount | decimal(10,2) | net amount that stays/leaves the drawer |
| amount_tendered | decimal(10,2) | nullable, for inflows where patron overpays |
| change_given | decimal(10,2) | nullable, tendered - amount |
| description | text | |
| reference_type | varchar(50) | nullable: `fine`, `reservation`, etc. |
| reference_id | int | nullable: FK to the source record |
| voided | bool | default false, soft-void instead of delete |
| created_at | timestamp | |

## API Endpoints

### Drawer Management (admin)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/cash-drawers` | List all drawers |
| POST | `/cash-drawers` | Create a drawer |
| PATCH | `/cash-drawers/{id}` | Update drawer config |
| DELETE | `/cash-drawers/{id}` | Soft-delete (is_active=false) |

### Session Lifecycle (staff)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/cash-drawers/{id}/open` | Open session with float amount |
| GET | `/cash-drawers/{id}/current-session` | Get active session with running totals |
| POST | `/cash-drawers/{id}/close` | Submit counted total + optional denomination |
| POST | `/cash-sessions/{id}/approve` | Manager approves discrepancy |

### Transactions (staff)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/cash-sessions/{id}/transactions` | Log a transaction |
| GET | `/cash-sessions/{id}/transactions` | List transactions for session |
| DELETE | `/cash-sessions/{id}/transactions/{txn_id}` | Void a transaction (soft) |

### Reports (staff/admin)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/cash-sessions/{id}/reconciliation-report` | PDF reconciliation summary |
| GET | `/cash-sessions/{id}/deposit-slip` | PDF bank deposit slip |
| GET | `/cash-drawers/{id}/history` | Session history with filters |

## Service Layer

**File:** `backend/app/services/cash_drawer_service.py`

### Key Logic

**Opening a session:**
- Verify no other open session on this drawer (concurrency guard)
- Create session with opening_float, status=open

**Logging transactions:**
- Validate session is open
- Calculate change_given if amount_tendered provided
- For voiding: set voided=true, log audit entry

**Closing a session:**
- Compute expected_total = opening_float + sum(inflow amounts) - sum(outflow amounts)
- discrepancy = counted_total - expected_total
- If abs(discrepancy) <= threshold: auto-close
- If abs(discrepancy) > threshold: status -> pending_approval, notify manager

**Auto-logging from existing payment flows:**
- When `fine_service.record_fine_payment()` called with `payment_method='cash'`, also call `cash_drawer_service.log_transaction()` against the active session
- Same pattern for other fee payment handlers
- If no active session, log warning but don't block the payment

## PDF Reports

**File:** `backend/app/services/cash_drawer_pdf.py`

Uses ReportLab (already in stack).

### Reconciliation Summary
- Header: library name, date, drawer name
- Session info: opened/closed by, times
- Financial summary: float, inflows by category, outflows by category, expected, counted, discrepancy
- Denomination breakdown (if provided)
- Full transaction log
- Signature lines (staff + manager for discrepancy cases)

### Bank Deposit Slip
- Cash total (counted minus float retained)
- Denomination breakdown (if provided)
- Prepared by / verified by fields

## Frontend

### Pages

**`/staff/cash-drawer`** - Standalone page
- Drawer selector (if multiple)
- No session: "Open Drawer" form
- Active session: live dashboard with running totals, transaction list, quick-add buttons
- Close button -> reconciliation flow (counted total, optional denomination grid)
- Session history tab

### EOD Integration
- `DrawerStatusCard` widget in EndOfDayPage
- Shows drawer status: open (warning), closed (checkmark), pending approval (amber)
- EOD quick-close blocks if drawer still open
- Backend EOD task checks drawer status

### Components

| Component | Purpose |
|-----------|---------|
| CashDrawerDashboard | Active session with running totals |
| TransactionForm | Quick-add (category, amount, description) |
| TransactionList | Sortable/filterable transaction list |
| ReconciliationForm | Count entry + optional denomination grid |
| DenominationGrid | Bill/coin inputs, auto-sum |
| DrawerStatusCard | Compact widget for EOD page |
| SessionHistoryTable | Past sessions with discrepancy highlights |

### Routing & Navigation
- Route: `path="cash-drawer"` in StaffRoutes.tsx, RequireAuth: STAFF | ADMIN
- Sidebar: "Cash Drawer" under Operations, Banknote icon
- API client: `frontend/src/api/domains/staff/cash-drawer-api.ts`

## Integration Points

| System | Change |
|--------|--------|
| fine_service.record_fine_payment() | Add cash_drawer_service.log_transaction() call when payment_method='cash' |
| EndOfDayPage.tsx | Add DrawerStatusCard widget, block quick-close if drawer open |
| end-of-day backend tasks | Add cash_drawer_reconciliation task type |
| AdminFinancialConfigPage | Add drawer management section |
| Staff sidebar | Add Cash Drawer nav entry |
| Authorization | New permissions: cash_drawer.open, cash_drawer.close, cash_drawer.approve_discrepancy, cash_drawer.admin |

## Out of Scope

- Stripe/online payments (separate flow)
- Fine calculation logic (unchanged)
- Check deposit tracking (future enhancement)
- Multi-currency support
