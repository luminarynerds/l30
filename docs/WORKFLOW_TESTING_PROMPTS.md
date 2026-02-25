# Workflow Testing Prompts — LSC Library System

Structured prompts to verify that every major workflow in the LSC system functions end-to-end.
Each section covers a workflow area with numbered test scenarios and expected outcomes.

---

## 1. EDI (Electronic Data Interchange)

### 1.1 Vendor EDI Profile Setup
```
Create a new EDI profile for vendor "Baker & Taylor" with the following settings:
- Standard: EDIFACT
- Transport: SFTP
- Host: sftp.btol.com, port 22
- Authentication: username "lsc_library", key-based auth
- Enabled message types: ORDERS, INVOIC, DESADV, ORDRSP
- Invoice tolerance: 5%
- Test mode: ON

Then list all EDI profiles and confirm the new profile appears.
Fetch the profile by vendor_id and verify the transport settings are correct.
```
**Expected:** Profile created with `is_enabled=true`, `test_mode=true`. GET by vendor_id returns matching SFTP config.

### 1.2 EDI Connection Test
```
Run an EDI connection test for the Baker & Taylor profile.
Verify the response includes connectivity status, latency, and authentication result.
Then try a connection test for a profile with intentionally wrong credentials
and confirm it returns a failure with a descriptive error.
```
**Expected:** Valid profile returns `success=true` with latency_ms. Bad credentials return `success=false` with error detail.

### 1.3 Send Purchase Order via EDI
```
Given an approved purchase order (PO-2024-0042) for vendor Baker & Taylor:
1. Send the PO via EDI using POST /edi/send-order
2. Verify an EDITransaction record is created with status PENDING → SENT
3. Check that the transaction references the correct PO and vendor profile
4. List recent EDI transactions and confirm the new one appears
```
**Expected:** Transaction created. Status progresses from `pending` to `sent`. Transaction list includes the new entry with correct `po_id`.

### 1.4 EDI Transaction Retry
```
Given a failed EDI transaction (status=FAILED):
1. Retry the transaction via POST /edi/retry-transaction/{id}
2. Verify the retry count increments
3. Confirm status resets to PENDING
4. If the retry also fails, verify it respects max_retries (3) and does not allow further retries
```
**Expected:** Retry resets status, increments attempt count. After 3 failures, retry endpoint returns 400 with "max retries exceeded".

### 1.5 Process Inbound EDI Messages
```
Simulate receiving inbound EDI messages from a vendor:
1. POST /edi/process-inbound with an order response (ORDRSP) acknowledging PO-2024-0042
2. Verify an EDIOrderResponse record is created and linked to the PO
3. POST /edi/process-inbound with a shipment notice (DESADV) for the same PO
4. Verify an EDIShipmentNotice record is created with line-item quantities
5. POST /edi/process-inbound with an invoice (INVOIC) for the shipment
6. Verify an EDIInvoice record is created with status PENDING
```
**Expected:** Each inbound message type creates the correct record. Order response links to PO. Shipment notice includes item details. Invoice starts in `pending` status.

### 1.6 Invoice Reconciliation
```
With a pending EDI invoice for PO-2024-0042:
1. Run POST /edi/reconcile to batch-reconcile invoices
2. If the invoice total matches the PO total (within 5% tolerance), verify status becomes MATCHED
3. If the invoice total exceeds tolerance, verify status becomes DISPUTED
4. For a matched invoice, approve it via POST /edi/invoices/{id}/approve
5. Verify final status is APPROVED
```
**Expected:** Reconciliation compares totals against tolerance. Within tolerance → `matched`. Over tolerance → auto-dispute. Approval changes status to `approved`.

### 1.7 Invoice Dispute Workflow
```
For an EDI invoice that exceeded the tolerance threshold:
1. Verify status is DISPUTED after reconciliation
2. Submit a manual dispute via POST /edi/invoices/{id}/dispute with reason "Overcharge on line 3"
3. Verify the dispute reason is stored and status remains DISPUTED
4. After vendor sends a corrected invoice, re-reconcile and verify it becomes MATCHED
5. Approve the corrected invoice
```
**Expected:** Dispute captures reason text. Re-reconciliation after correction resolves the dispute.

### 1.8 EDI Statistics
```
Fetch EDI statistics via GET /edi/statistics.
Verify the response includes:
- Total transactions sent/received
- Success/failure rates
- Average processing time
- Breakdown by message type (ORDERS, INVOIC, DESADV, ORDRSP)
- Breakdown by vendor
```
**Expected:** Statistics endpoint returns aggregate metrics with per-type and per-vendor breakdowns.

---

## 2. Purchase Order (Acquisition) Workflow

### 2.1 Create Purchase Order
```
Create a new purchase order:
- Vendor: Ingram Content Group
- Fund: "Adult Fiction FY2024"
- Items:
  1. ISBN 978-0-13-468599-1, qty 5, unit price $18.99
  2. ISBN 978-0-06-112008-4, qty 3, unit price $14.99
  3. ISBN 978-0-7432-7356-5, qty 2, unit price $16.00
- Notes: "Rush order for summer reading program"

Verify the PO is created in DRAFT status with correct line items and total.
Verify budget validation runs and shows remaining fund balance.
```
**Expected:** PO created with status `draft`. Total = (5*18.99 + 3*14.99 + 2*16.00). Fund balance decremented by encumbered amount. `GET /acquisition/budget-status` reflects encumbrance.

### 2.2 PO Item Management
```
For the draft PO above:
1. Add a 4th item: ISBN 978-1-5011-7167-0, qty 1, unit price $27.00
2. Update item #2 quantity from 3 to 5
3. Delete item #3
4. Verify the PO total recalculates correctly
5. Verify fund encumbrance updates
```
**Expected:** Items added/updated/removed. Total recalculated. Budget reflects new encumbrance.

### 2.3 PO Submission and Approval
```
1. Submit the draft PO via POST /acquisition/purchase-orders/{id}/submit
2. Verify status changes to SUBMITTED
3. Verify a notification email is generated (render_po_submitted_email)
4. As a director/admin, approve the PO via POST /acquisition/purchase-orders/{id}/approve
5. Verify status changes to APPROVED
6. Verify approval metadata (approved_by, approved_at) is set
```
**Expected:** Status flow: `draft` → `submitted` → `approved`. Email rendered on submit. Approval metadata captured.

### 2.4 PO Rejection
```
1. Create and submit a new PO
2. As director, reject it via POST /acquisition/purchase-orders/{id}/reject with notes "Over budget for Q3"
3. Verify status changes to REJECTED
4. Verify rejection notes are stored
5. Verify the fund encumbrance is released
```
**Expected:** Status becomes `rejected`. Notes stored. Fund balance restored.

### 2.5 Receive Items Against PO
```
For an approved PO:
1. Receive partial shipment via POST /acquisition/purchase-orders/{id}/receive
   - Item 1: received 3 of 5 ordered
   - Item 2: received 5 of 5 ordered
2. Verify PO status remains APPROVED (partial receipt)
3. Receive remaining items (Item 1: 2 more)
4. Verify PO status changes to RECEIVED when all items are fully received
```
**Expected:** Partial receiving keeps PO open. Full receipt transitions to `received`. Item quantities track received vs ordered.

### 2.6 PO PDF and Email
```
1. Generate a PDF for an approved PO via GET /acquisition/purchase-orders/{id}/pdf
2. Verify the response is a StreamingResponse with content-type application/pdf
3. Email the PO to the vendor via POST /acquisition/purchase-orders/{id}/email
4. Verify the email template (render_vendor_email) is used
```
**Expected:** PDF generated as binary stream. Email sent to vendor contact address.

### 2.7 PO Authorization Checks
```
1. As a PATRON user, attempt to create a PO → expect 403
2. As a STAFF user, attempt to approve a PO → expect 403 (director required)
3. As a STAFF user, attempt to update a SUBMITTED PO → expect 400 (draft only)
4. As ADMIN, attempt to delete an APPROVED PO → expect 400 (draft only)
```
**Expected:** Role-based guards enforce: staff can create but not approve. Only drafts are editable/deletable.

---

## 3. Circulation — Checkout & Return

### 3.1 Standard Checkout
```
Check out a book to a patron:
- Patron ID: 42
- Item barcode: "LSC-001234"
1. POST /circulation/checkout with patron_id and item_id
2. Verify checkout record created with status ACTIVE
3. Verify due_date is 21 days from now (default loan period)
4. Verify item status changes to CHECKED_OUT
5. Verify patron's active checkout count increments
```
**Expected:** Checkout created. Due date = today + 21 days. Item status = `checked_out`. Patron checkout count reflects the new loan.

### 3.2 Checkout Limit Enforcement
```
For a patron who has reached their checkout limit (e.g., 15 items):
1. Attempt to check out one more item
2. Verify the system returns a 400/409 error indicating the limit is reached
3. Verify the item status remains AVAILABLE
```
**Expected:** Checkout rejected with clear error message about limit. No state changes.

### 3.3 Fine-Blocked Patron
```
For a patron with outstanding fines exceeding the block threshold ($25):
1. Attempt a checkout → expect rejection with fine-block message
2. Pay down fines to below threshold
3. Retry checkout → expect success
```
**Expected:** Fine block prevents checkout. Clearing the block allows checkout to proceed.

### 3.4 Return Item (On-Time)
```
1. Return an item that is not yet overdue via POST /circulation/return
2. Verify checkout status changes to RETURNED
3. Verify item status changes back to AVAILABLE
4. Verify no fine is created
5. If a hold exists for this item, verify the hold status transitions to READY
   and a notification is triggered
```
**Expected:** Clean return. No fines. Item available. Pending holds triggered.

### 3.5 Return Item (Overdue)
```
Return an item that is 10 days overdue:
1. POST /circulation/return
2. Verify checkout status changes to RETURNED
3. Verify an overdue fine is created using tiered rates:
   - Days 1-7: 7 * $0.25 = $1.75
   - Days 8-10: 3 * $0.50 = $1.50
   - Total: $3.25
4. Verify the fine status is ACTIVE
5. Verify the fine is linked to the patron and checkout
```
**Expected:** Overdue fine calculated per tier structure. Fine record created and linked.

### 3.6 Renewal
```
1. Check renewability via GET /circulation/renewability for an active checkout
2. If renewable, renew via POST /circulation/renew
3. Verify the due_date extends by another loan period (21 days from today)
4. Attempt to renew a checkout that has a hold placed on the item → expect rejection
5. Attempt to renew a checkout that has reached max renewals → expect rejection
```
**Expected:** Successful renewal extends due date. Renewals blocked when holds exist or max reached.

### 3.7 Batch Check-In
```
Process multiple returns at once via POST /circulation/batch-checkin:
- Items: ["LSC-001234", "LSC-005678", "LSC-009012"]
1. Verify each item is processed individually
2. Verify mixed results: some on-time, some overdue with fines
3. Verify items with pending holds trigger hold-ready notifications
4. Verify the response includes per-item status and any errors
```
**Expected:** Batch processes all items. Response includes success/failure per item with fine amounts where applicable.

---

## 4. Circulation — Holds

### 4.1 Place a Hold
```
1. POST /circulation/holds with patron_id and catalog_item_id
2. Verify hold created with status PENDING and correct queue position
3. If the item is currently available, verify hold transitions to READY immediately
4. If the item is checked out, verify hold stays PENDING with position = 1
5. Verify patron's active hold count increments
```
**Expected:** Hold created. Queue position assigned. Available items trigger immediate ready status.

### 4.2 Hold Limit Enforcement
```
For a patron who has reached their hold limit (default: 5):
1. Attempt to place another hold → expect 400 error
2. Cancel one existing hold
3. Retry → expect success
```
**Expected:** Hold limit enforced. Cancellation frees a slot.

### 4.3 Hold Expiry
```
1. Simulate a hold that has been READY for more than 7 days (HOLD_EXPIRY_DAYS)
2. Run the expiry process (process_expired_holds)
3. Verify the hold status changes to EXPIRED
4. Verify the next patron in queue (if any) gets promoted to READY
5. Verify an expiry notification is sent to the original patron
```
**Expected:** Expired holds removed from shelf. Next in queue promoted. Notification sent.

### 4.4 Hold Pickup (QR Code)
```
1. For a READY hold with an assigned shelf slot and QR code:
2. Scan QR via POST /circulation/holds/{id}/pickup using QrPickupRequest
3. Verify hold status changes to PICKED_UP
4. Verify the shelf slot is released
5. Verify the item transitions to a checkout for the patron
```
**Expected:** QR pickup validates correctly. Hold completed. Shelf slot freed. Checkout created.

### 4.5 Smart Hold Shelf
```
1. GET /circulation/hold-shelf to see current shelf layout and capacity
2. POST /circulation/hold-shelf/assign to auto-assign a slot for a ready hold
3. Verify a ShelfSlotAssignment is returned with location/slot info
4. GET /circulation/hold-shelf/qr/{qr_code} to validate a QR pickup
5. Check shelf capacity alerts when nearing capacity
```
**Expected:** Shelf slots assigned automatically. QR validation works. Capacity alerts fire at threshold.

### 4.6 Patron On-Way
```
1. Patron signals they're coming via POST /circulation/patron-on-way
2. Verify PatronOnWayResponse with estimated arrival
3. GET /circulation/patron-on-way/status to see real-time shelf readiness
4. Cancel on-way via POST /circulation/patron-on-way/{id}/cancel
5. Verify cancellation removes the signal
```
**Expected:** On-way signal created and visible in status. Cancellation clears it.

### 4.7 No-Show and Requeue
```
1. Mark a patron as no-show via POST /circulation/holds/{id}/mark-no-show
2. Verify NoShowRecord is created with timestamp
3. GET patron no-show stats and verify count increments
4. Requeue the hold via POST /circulation/holds/{id}/requeue
5. Verify the hold goes back to PENDING at the front of the queue
```
**Expected:** No-show recorded. Requeue resets hold to pending with priority placement.

### 4.8 Hold Aging Report
```
GET /circulation/holds/aging-report
Verify the response includes:
- Aging brackets (0-3 days, 4-7 days, 8-14 days, 15+ days)
- Count per bracket
- Average wait time
- Longest waiting hold
```
**Expected:** Report returns HoldAgingReport with populated brackets and statistics.

### 4.9 Expiring Holds Report
```
GET /circulation/holds/expiring
Verify the response lists holds expiring within the next 24-48 hours,
including patron contact info and pickup location.
```
**Expected:** Expiring holds listed with ExpiringHoldItem data for staff action.

---

## 5. Fine Management

### 5.1 View Patron Fines
```
GET /circulation/fines/patron/{patron_id}
Verify the FineSummary includes:
- Total outstanding balance
- Breakdown by fine type (overdue, lost, damaged, processing)
- Count of active fines
- Whether the patron is fine-blocked
```
**Expected:** Summary accurately reflects all active fines and block status.

### 5.2 Full Payment
```
1. POST /staff/fines/{fine_id}/pay with amount = full balance
2. Verify fine status changes to PAID
3. Verify FinePaymentHistory record created with payment method and receipt
4. Verify patron fine total recalculates
5. If this clears the patron below block threshold, verify fine-block is lifted
```
**Expected:** Payment recorded. Fine closed. Balance updated. Block cleared if applicable.

### 5.3 Partial Payment
```
1. POST /staff/fines/{fine_id}/partial-payment with amount $5.00 on a $12.00 fine
2. Verify remaining balance is $7.00
3. Verify FinePaymentHistory records the partial amount
4. Make another partial payment of $7.00
5. Verify fine status changes to PAID
```
**Expected:** Partial payments tracked. Balance decrements correctly. Final payment closes the fine.

### 5.4 Waive Fine
```
1. POST /staff/fines/{fine_id}/waive with reason "First-time patron, goodwill waiver"
2. Verify fine status changes to WAIVED
3. Verify AuditLog entry captures the waiver with staff_id and reason
4. Verify the waived amount is removed from patron's outstanding balance
```
**Expected:** Waiver recorded with audit trail. Balance updated. Staff accountability captured.

### 5.5 Payment Plan
```
1. Create a payment plan via POST /staff/fines/payment-plans
   - Patron ID, total amount $50.00, frequency: MONTHLY, installment: $12.50
2. Verify PaymentPlan created with status ACTIVE
3. Process an installment payment
4. Verify plan progress updates
5. After all installments, verify plan status changes to COMPLETED
```
**Expected:** Payment plan created and tracked. Installments reduce balance. Completion closes plan.

### 5.6 Fine Analytics
```
GET /staff/fines/analytics
Verify response includes:
- Fine accumulation over time (FineAccumulationPoint data)
- Breakdown by type (FineAnalyticsByType)
- Patron fine patterns (PatronFinePatterns)
- Collection rate metrics
```
**Expected:** Analytics endpoint returns trend data and breakdowns for staff dashboards.

### 5.7 Claim Returned
```
1. Patron claims they returned an item that shows as overdue
2. POST to initiate a claim-returned workflow
3. Verify the fine is placed in DISPUTED status
4. Staff investigates and either:
   a. Confirms return → fine waived, item marked as returned
   b. Denies claim → fine status returns to ACTIVE
```
**Expected:** Dispute workflow pauses fine accrual during investigation. Resolution updates both fine and item status.

---

## 6. Equipment Lending

### 6.1 Equipment CRUD
```
1. POST /equipment to create equipment: type=LAPTOP, name="Dell Latitude 5520", serial="DL5520-001"
2. GET /equipment to list all equipment, filter by type=LAPTOP
3. PATCH /equipment/{id} to update condition to GOOD
4. Verify the equipment record reflects all changes
```
**Expected:** Equipment created, listed, and updated. Filters work correctly.

### 6.2 Equipment Checkout
```
1. POST /equipment/{id}/checkout for patron with agreement signed
2. Verify EquipmentCheckout created with expected return date (7-day default)
3. Verify equipment status changes to CHECKED_OUT
4. Verify condition logged at checkout time
5. Attempt checkout for a patron without a signed agreement → expect rejection
```
**Expected:** Checkout succeeds with signed agreement. Agreement requirement enforced.

### 6.3 Equipment Return with Condition Assessment
```
1. POST /equipment/{id}/return with condition assessment
   - Condition: FAIR (was GOOD at checkout)
   - Notes: "Minor scratch on screen"
2. Verify equipment status changes back to AVAILABLE
3. Verify condition log updated with before/after
4. If condition dropped below threshold, verify a maintenance alert is created
```
**Expected:** Return recorded. Condition delta tracked. Alerts generated for degraded items.

### 6.4 Equipment Reservation
```
1. POST /equipment/reservations to reserve a laptop for next Tuesday
2. Verify reservation created with status PENDING
3. On the reservation date, verify the equipment is held for the patron
4. Cancel a reservation and verify the slot opens up
```
**Expected:** Reservations created and honored. Cancellation frees the equipment.

### 6.5 Maintenance Scheduling
```
1. GET /equipment/maintenance-due to list items due for maintenance (90-day cycle)
2. POST to create a maintenance record: type=PREVENTIVE
3. Complete maintenance with notes
4. Verify next maintenance date is set 90 days out
```
**Expected:** Maintenance cycle tracked. Completion resets the timer.

### 6.6 Equipment Agreements
```
1. Create an agreement template for laptop lending
2. Have a patron sign the agreement via POST /equipment/agreements/{id}/sign
3. Verify AgreementStatusResponse shows signed=true
4. Check that agreement is required before checkout is allowed
```
**Expected:** Agreement workflow gates equipment checkouts. Signature recorded.

### 6.7 Equipment Reports
```
1. GET /equipment/reports/utilization → verify EquipmentUtilizationReport
2. GET /equipment/reports/popular → verify PopularEquipmentReport
3. GET /equipment/reports/demand → verify EquipmentDemandAnalytics
4. GET /equipment/reports/summary → verify EquipmentReportSummary
Confirm each report includes relevant metrics and date ranges.
```
**Expected:** Reports return utilization rates, popularity rankings, demand forecasts, and summaries.

---

## 7. Room Reservations

### 7.1 Browse Available Rooms
```
1. GET /rooms to list all active rooms
2. Filter by room_type (STUDY, MEETING, MAKERSPACE)
3. Filter by min_capacity=6
4. Filter by amenity="whiteboard"
5. Filter by branch_id
Verify pagination and filtering work correctly.
```
**Expected:** Room list filtered and paginated. Amenity and capacity filters narrow results.

### 7.2 Check Room Availability
```
1. GET /rooms/{id}/availability for a specific date range
2. Verify RoomAvailabilityResponse shows open time slots (RoomAvailabilitySlot)
3. Verify already-booked slots are excluded
4. Check availability across multiple rooms simultaneously
```
**Expected:** Available slots returned. Booked times excluded. No double-booking possible.

### 7.3 Make a Reservation
```
1. POST /rooms/reservations with room_id, date, start_time, end_time
2. Verify ReservationResponse created with status PENDING or CONFIRMED
3. Attempt to book the same slot → expect 409 conflict
4. Book 14 days in advance (max advance booking)
5. Attempt to book 15 days in advance → expect rejection
```
**Expected:** Reservation created. Double-booking prevented. Advance booking limit enforced.

### 7.4 Room Waitlist
```
1. When a desired room/time is fully booked, join waitlist via POST /rooms/waitlist
2. Verify WaitlistResponse with position
3. When the reservation is cancelled, verify waitlisted patron is notified
4. GET /rooms/waitlist to see patron's waitlist entries
```
**Expected:** Waitlist tracks position. Cancellations trigger notifications to next in line.

### 7.5 No-Show Handling
```
1. A patron has a reservation but doesn't show up within 15-minute grace period
2. Verify the reservation status changes to NO_SHOW
3. Verify the room becomes available for walk-ins
4. Track no-show count for the patron
```
**Expected:** Grace period enforced. No-shows tracked. Room freed for others.

---

## 8. Outreach Programs

### 8.1 Partner Onboarding
```
1. Create a new outreach partner:
   - Name: "Schitt Creek Elementary"
   - Type: SCHOOL
   - Status: PROSPECT
   - Contact: Principal Jane Doe, jane@sce.edu
2. Add a second contact (Librarian John Smith)
3. Update partner status from PROSPECT to ACTIVE
4. Assign a staff liaison
Verify all partner data and contacts are stored correctly.
```
**Expected:** Partner created. Multiple contacts supported. Status transitions tracked. Liaison assigned.

### 8.2 Deposit Collection
```
1. Collect a deposit from Schitt Creek Elementary: $200, payment method CHECK
2. Verify OutreachDeposit created with status HELD
3. At end of partnership year, refund the deposit via POST /outreach/deposits/{id}/refund
4. Verify deposit status changes to REFUNDED
5. Alternatively, apply the deposit to cover fines via DepositApplication
```
**Expected:** Deposits tracked. Refunds processed. Application against fines supported.

### 8.3 Schedule and Complete a Visit
```
1. Schedule a visit: type=STORYTIME, date=next Tuesday, partner=Schitt Creek Elementary
2. Verify OutreachVisit created with status SCHEDULED
3. Complete the visit with outcomes:
   - Attendance: 25 children
   - New library cards issued: 3
   - Books distributed: 45
   - Rating: 5/5
4. Verify visit status changes to COMPLETED with all metrics stored
5. Cancel a different scheduled visit and verify status changes to CANCELLED
```
**Expected:** Visit scheduling, completion with metrics, and cancellation all work correctly.

### 8.4 Institutional Cards
```
1. Issue an institutional library card to Schitt Creek Elementary
   - Card number auto-generated
   - Checkout limit: 50 items
   - Expiry: end of school year
2. Track checkouts against the institutional card
3. Verify card-level checkout limit enforcement
4. Renew/update the card for next year
```
**Expected:** Institutional card created with org-level limits. Checkouts tracked against card. Limits enforced.

### 8.5 Bulk Checkouts
```
1. Create a bulk checkout for Schitt Creek Elementary's 3rd grade classroom
   - 30 books for a 6-week loan period
2. Add items to the bulk checkout with condition_out assessment
3. Process returns individually, recording condition_in
4. Verify items with condition changes are flagged
5. Close the bulk checkout when all items are returned
```
**Expected:** Bulk checkout tracks each item. Condition logged on checkout and return. Status changes when fully returned.

### 8.6 Outreach Dashboard and Reports
```
1. GET /outreach/dashboard for overall program metrics
2. GET /outreach/statistics for detailed stats (visits, cards, checkouts)
3. POST /outreach/reports for a custom date-range report
Verify metrics include: partner counts, visit totals, cards issued, items circulated.
```
**Expected:** Dashboard and reports return accurate aggregate data.

---

## 9. End-of-Day (EOD) Operations

### 9.1 Start EOD Session
```
1. POST /end-of-day/sessions to start a new EOD closing session
2. Verify EODSession created with status IN_PROGRESS
3. Verify EOD tasks are auto-generated from the branch template
4. List tasks and confirm they include: drawer reconciliation, hold shelf check,
   returns processing, security walkthrough, system backup
```
**Expected:** Session created. Tasks auto-populated from template. All required tasks present.

### 9.2 Execute EOD Tasks
```
For each EOD task in the session:
1. Mark task as in-progress
2. Complete the task with task_data (e.g., drawer count, discrepancy notes)
3. Verify task status changes to COMPLETED with duration_seconds tracked
4. Verify completed_by_id is set to the staff member
```
**Expected:** Tasks individually completable. Timing and attribution captured.

### 9.3 Security Checks
```
1. Complete security checks for the EOD session:
   - Door locks: PASSED
   - Alarm system: PASSED
   - Server room: PASSED
   - Cash secured: PASSED
2. Verify each EODSecurityCheck recorded with checked_by and timestamp
3. Attempt to finalize session with a FAILED security check → expect warning/block
```
**Expected:** Security checks tracked. Failed checks prevent or warn on session finalization.

### 9.4 Finalize EOD Session
```
1. After all tasks and security checks pass, finalize the session
2. Verify session status changes to COMPLETED
3. Verify EODStatistics are generated (circulation count, fine totals, etc.)
4. Verify auto-logout scheduling is triggered
```
**Expected:** Session closed. Statistics generated. Day locked.

---

## 10. Cross-Workflow Integration Tests

### 10.1 Full Acquisition-to-Shelf Pipeline
```
End-to-end test from ordering to patron access:
1. Create a PO for 5 copies of a new title → DRAFT
2. Submit and approve the PO → APPROVED
3. Send the PO to vendor via EDI → EDITransaction SENT
4. Process inbound EDI order response → acknowledged
5. Process inbound EDI shipment notice → items shipped
6. Receive items against the PO → PO status RECEIVED
7. Process inbound EDI invoice → reconcile and approve
8. Catalog the received items → CatalogItem records created
9. Patron places a hold on the new title → hold fulfilled immediately
10. Patron checks out the item → checkout created
```
**Expected:** Seamless flow from acquisition through EDI through cataloging to patron circulation.

### 10.2 Overdue-to-Collection Pipeline
```
1. Patron checks out an item
2. Item becomes overdue → fine accrues daily per tier
3. Overdue notices sent at 7-day intervals
4. After 30 days overdue, item auto-converts to LOST
5. Lost item fee ($25) + processing fee ($5) added
6. Patron returns the "lost" item → found item credit applied (100%)
7. Verify only the overdue fine remains, lost/processing fees credited back
```
**Expected:** Full lifecycle from overdue through lost-item conversion through found-item credit. Tiered fines calculated correctly.

### 10.3 Hold Cascade on Return
```
1. Item has 3 patrons in hold queue (positions 1, 2, 3)
2. Item is returned
3. Verify hold #1 transitions to READY
4. Hold #1 expires after 7 days → verify hold #2 promoted to READY
5. Hold #2 patron picks up via QR → checkout created
6. Verify hold #3 remains PENDING (item now checked out)
```
**Expected:** Hold queue cascades correctly. Each position gets its turn. QR pickup creates checkout.

### 10.4 Outreach Bulk Checkout with Fines
```
1. Issue institutional card to partner org
2. Create bulk checkout of 20 items
3. 5 items returned damaged → damage fines assessed
4. 2 items not returned after 30 days → lost item fees applied to deposit
5. Apply deposit against accumulated fines
6. Verify deposit balance decremented correctly
```
**Expected:** Institutional fines tracked. Deposit application covers damages/losses. Balance reconciles.

### 10.5 Equipment + Room Combined Booking
```
1. Patron reserves a meeting room for Thursday 2-4 PM
2. Patron also reserves a projector and laptop for the same time slot
3. Verify equipment reserved for the room-booking period
4. On Thursday, patron checks out equipment and starts room session
5. After session, patron returns equipment with condition assessment
6. Room reservation auto-closes at end time
```
**Expected:** Room and equipment bookings coordinated. Check-in/check-out paired with reservation times.

### 10.6 EOD Reconciliation After Busy Day
```
Simulate a full day then run EOD:
1. Process 50 checkouts, 30 returns, 10 hold pickups during the day
2. Collect $47.50 in fine payments
3. Start EOD session
4. Reconcile cash drawer ($47.50 expected)
5. Verify hold shelf audit (expired holds cleaned up)
6. Verify day-end statistics match activity
7. Finalize and close
```
**Expected:** EOD statistics match day's activity. Drawer balances. Expired holds processed.

---

## 11. Authorization & Edge Cases

### 11.1 Role-Based Access Matrix
```
Test each endpoint with each role to verify access:
| Action                  | PATRON | STAFF | ADMIN | SUPER_ADMIN |
|------------------------|--------|-------|-------|-------------|
| Place hold             | Yes    | Yes   | Yes   | Yes         |
| Checkout item          | No     | Yes   | Yes   | Yes         |
| Create PO              | No     | Yes   | Yes   | Yes         |
| Approve PO             | No     | No    | Yes   | Yes         |
| Configure EDI          | No     | No    | Yes   | Yes         |
| Send EDI order         | No     | Yes   | Yes   | Yes         |
| Waive fine             | No     | Yes   | Yes   | Yes         |
| Run EOD                | No     | Yes   | Yes   | Yes         |
| Manage outreach        | No     | Yes   | Yes   | Yes         |
| System configuration   | No     | No    | No    | Yes         |
```
**Expected:** Each role sees exactly the permissions defined. 403 returned for unauthorized access.

### 11.2 Concurrent Operations
```
Test race conditions:
1. Two staff members try to check out the same item simultaneously
   → Only one succeeds, the other gets a conflict error
2. Two patrons try to place a hold at the same time
   → Both succeed with correct queue positions (no duplicates)
3. Two staff try to approve the same PO simultaneously
   → Only one approval recorded
4. Simultaneous return and hold placement for the same item
   → Return completes, then hold triggers correctly
```
**Expected:** Database-level locking (SELECT FOR UPDATE) prevents double-processing. No data corruption.

### 11.3 Boundary Values
```
1. Checkout an item with exactly 0 days until due → verify no fine on same-day return
2. Return an item exactly at the 48-hour grace period boundary → verify no fine
3. Return at 48 hours + 1 minute → verify fine starts accruing
4. Hit patron max fine ($25) → verify fines stop accruing beyond cap
5. PO with $0.00 line item → verify total calculation handles zero
6. EDI invoice exactly at tolerance boundary (5.00%) → verify it passes reconciliation
7. EDI invoice at 5.01% over → verify it triggers dispute
```
**Expected:** Boundary conditions handled correctly. Grace periods, caps, and tolerances precise.

---

## 12. Background Jobs & Scheduled Tasks

### 12.1 Daily Fine Accrual Job
```
1. Trigger the daily fine accrual job
2. Verify all overdue checkouts have fines updated
3. Verify tiered rates applied correctly
4. Verify patron max fine cap respected
5. Verify fine notifications sent at configured intervals (every 7 days)
```
**Expected:** Batch job processes all overdue items. Rates and caps applied. Notifications sent on schedule.

### 12.2 Hold Expiry Job
```
1. Trigger the hold expiry job
2. Verify holds in READY status for > 7 days are expired
3. Verify next-in-queue patrons promoted
4. Verify expiry notifications sent
5. Verify shelf slots released
```
**Expected:** Expired holds cleaned up. Queue cascades. Notifications and shelf updates processed.

### 12.3 Equipment Maintenance Reminders
```
1. Trigger the maintenance check job
2. Verify equipment items past their 90-day cycle are flagged
3. Verify maintenance alerts created for staff
4. Verify overdue maintenance items appear in reports
```
**Expected:** Maintenance reminders generated. Equipment flagged for service.

### 12.4 Job Retry and Failure Handling
```
1. Simulate a job failure (e.g., email service down during notification)
2. Verify retry with exponential backoff (2s, 4s, 8s delays)
3. After 3 failures, verify the job is marked as FAILED
4. Verify admin alert sent for failed jobs
5. Manually retry the failed job after fixing the issue
```
**Expected:** Retry policy enforced. Failures escalated. Manual retry available.
