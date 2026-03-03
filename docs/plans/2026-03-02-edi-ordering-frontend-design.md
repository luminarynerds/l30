# EDI Ordering Frontend Integration Design

## Date: 2026-03-02

## Goal
Wire the existing EDI backend (EDIFACT/X12, 5 transport protocols, invoice reconciliation) into the frontend acquisition workflow. All features extend the existing StaffAcquisitionPage.

## Changes

### 1. PO → EDI Send Flow (Orders tab)
- Add "EDI Status" column to PO list table (Not Sent / Sent / Response Received / Failed)
- Add "Send via EDI" button on PO detail (visible when status=APPROVED|SUBMITTED and vendor has EDI profile)
- Confirmation modal: vendor name, EDI standard, protocol, item count, total
- Success/failure toast, transaction logged
- Collapsible "EDI History" section on PO detail showing all transactions for that PO

### 2. EDI Transactions Tab (new)
- Filterable table: Date, Vendor, PO#, Message Type, Direction, Status
- Row click → detail modal with parsed data, raw message toggle, retry for failed
- Stats bar: total sent, success rate, pending, failed
- "Process Inbound" button to poll vendor messages

### 3. Invoices Tab (new)
- Table: Invoice#, Vendor, PO#, Amount, Variance, Match Status, Date
- Row click → line-item comparison against PO
- Actions: Reconcile, Approve, Dispute (with reason modal)
- Batch: Auto-Approve Within Tolerance, Batch Reconcile
- Summary cards: pending count, total amount, variance alerts

### 4. Shipments Tab (new)
- Table: Shipment#, Vendor, PO#, Ship Date, Expected Delivery, Carrier, Tracking#, Items, Status
- Row click → item list and tracking link
- Unprocessed shipments highlighted

### 5. Vendor Performance Metrics (Vendors tab)
- Vendor detail gets "Performance" section: fulfillment rate, avg delivery time, invoice accuracy, EDI reliability, active orders, YTD spend
- Order responses (ORDRSP) table on vendor detail: accepted/rejected/backordered per PO

## Backend
All endpoints already exist. No backend changes needed.

## API Clients
All API clients already exist:
- edi-api.ts: send, transactions, invoices, shipments, responses, stats
- acquisition-po-api.ts: PO CRUD and workflow

## Files to Modify
- `StaffAcquisitionPage.tsx` — add 3 new tabs, EDI status column on PO table
- `EditPurchaseOrderModal.tsx` or PO detail — add Send via EDI button + history

## New Components
- `EDITransactionsTab.tsx` — transaction list with detail modal
- `EDIInvoicesTab.tsx` — invoice list with reconciliation UI
- `EDIShipmentsTab.tsx` — shipment notice list
- `EDISendModal.tsx` — confirmation modal for sending PO via EDI
- `EDITransactionDetailModal.tsx` — transaction detail with raw message
- `VendorPerformanceSection.tsx` — metrics display for vendor detail
