# Library Workflow Prompts — LSC Library System

Practical, scenario-based prompts for exercising core library workflows in the LSC system. Each section covers a real-world library operation with step-by-step instructions and expected outcomes. Use these to onboard staff, demo the system, or verify end-to-end functionality.

---

## 1. Patron Registration & Library Cards

### 1.1 New Adult Library Card Application
```
A walk-in patron wants to sign up for a library card:
- Name: Maria Gutierrez
- DOB: 1988-03-15
- Address: 42 Elm Street, Schitt Creek
- Email: maria.gutierrez@email.com
- Phone: 555-0142
- ID presented: driver's license

Submit the card application, verify identity, and issue the card.
Confirm the patron appears in the system with an active card and default checkout limits.
```
**Expected:** Card application submitted and approved. Patron record created with role PATRON, default checkout limit (15 items), default hold limit (5). Welcome email triggered.

### 1.2 Minor/Child Card with Guardian Linkage
```
A parent wants to register their 8-year-old for a library card:
- Child: Leo Gutierrez, DOB 2018-01-20
- Parent: Maria Gutierrez (existing patron, card #LSC-4201)

Create the child's card, link to the guardian's household, and confirm
the child is set up as fine-exempt with reading minutes instead of fines.
```
**Expected:** Child card created. Household linkage established. Fine policy set to reading minutes (no monetary fines for children). Guardian can view child's account.

### 1.3 Card Renewal and Update
```
Patron Maria Gutierrez's card is expiring in 10 days.
1. Send the upcoming expiration notification
2. Patron visits and updates her address to 88 Oak Ave, Schitt Creek
3. Renew the card for another year
4. Verify the updated address and new expiration date
```
**Expected:** Expiration notice sent. Address updated. Card renewed with new expiry. Patron record reflects changes.

### 1.4 Non-Resident Card Application
```
A patron from the neighboring town wants a library card:
- Name: David Park
- Address: 15 Maple Dr, Elmdale (outside service area)
- Willing to pay the non-resident fee ($50/year)

Process the non-resident application with the appropriate fee.
Confirm the card is issued with non-resident status.
```
**Expected:** Non-resident application processed. Fee recorded. Card issued with non-resident designation and appropriate checkout limits.

---

## 2. Cataloging & Bibliographic Records

### 2.1 Copy Catalog a New Book via Z39.50
```
A shipment of new books has arrived. Catalog the first title:
- ISBN: 978-0-06-112008-4
- Title: "To Kill a Mockingbird" by Harper Lee

1. Search Z39.50 sources (Library of Congress) by ISBN
2. Import the MARC record
3. Add local holdings: 3 copies, call number FIC LEE
4. Assign barcodes LSC-010001 through LSC-010003
5. Set item status to IN_PROCESSING for all copies
6. After processing, change status to AVAILABLE
```
**Expected:** MARC record imported with full bibliographic data. Three item copies created with sequential barcodes. Items transition from IN_PROCESSING to AVAILABLE.

### 2.2 Original Cataloging for Local History Item
```
Catalog a locally published item with no existing MARC record:
- Title: "The History of Schitt Creek: 1847-1950"
- Author: Eleanor Whitfield
- Publisher: Schitt Creek Historical Society, 2024
- Format: Paperback, 342 pages
- Subject headings: Schitt Creek (Fictional place) -- History,
  Local history -- Small towns

Create an original MARC record with proper fixed fields (008),
assign LCSH subject headings, and add the item to the local history collection.
```
**Expected:** Original MARC record created with correct leader, 008, 1XX, 245, 260/264, 300, and 6XX fields. Item shelved in local history collection with correct call number.

### 2.3 Catalog a Graphic Novel / Comic Series
```
Catalog a multi-volume graphic novel series:
- Series: "Saga" by Brian K. Vaughan & Fiona Staples
- Volumes 1-3 received
- Format: Trade paperback

Use the comic/manga cataloging module to handle series tracking.
Verify each volume is linked to the series record with correct volume numbering.
```
**Expected:** Series record created. Three volumes cataloged with proper series linkage and volume enumeration. Comic-specific metadata (illustrator, format) captured.

### 2.4 BIBFRAME Linked Data Record
```
Create a BIBFRAME-compliant linked data record for a new acquisition:
- ISBN: 978-1-5011-7167-0
- Use the BIBFRAME cataloging module to generate Work and Instance entities
- Link to external authority files (LC Name Authority, LC Subject Headings)
- Export as JSON-LD

Verify the linked data record validates against BIBFRAME ontology.
```
**Expected:** BIBFRAME Work and Instance created. Authority links resolved. JSON-LD export validates.

---

## 3. Collection Development & Weeding

### 3.1 Build a Selection List from External Sources
```
A librarian is building a selection list for the summer adult fiction collection:
1. Search Open Library for "2024 fiction" to find recent titles
2. Search Google Books for award-winning fiction
3. Add 5 promising titles to a selection list named "Summer 2024 Fiction"
4. Include price estimates and review excerpts
5. Submit the list for director approval
```
**Expected:** Selection list created with 5 items imported from external catalogs. Each item has ISBN, price, and notes. List submitted for approval workflow.

### 3.2 Weeding Review (CREW Method)
```
Run a weeding review for the nonfiction science section (500s):
1. Generate a weeding report for items matching CREW criteria:
   - Last circulated more than 5 years ago
   - Publication date older than 10 years
   - Condition: POOR or FAIR
2. Review the candidate list
3. Mark 10 items for withdrawal
4. Mark 3 items for repair/rebinding
5. Keep 2 items despite age (local significance)
6. Process the withdrawals and update inventory
```
**Expected:** Weeding report generated with circulation stats and condition data. Withdrawals processed — items removed from catalog and inventory counts updated. Repair items flagged for mending.

### 3.3 Purchase Request from Patron
```
A patron submits a purchase request through their account:
- Title: "Iron Flame" by Rebecca Yarros
- Reason: "I've been waiting months for this — the hold queue is 47 people long!"

1. Review the purchase request
2. Check current holdings and hold-to-copy ratio
3. Approve the request and add 3 more copies to a purchase order
4. Notify the patron that their request was approved
```
**Expected:** Purchase request recorded. Staff sees hold-to-copy ratio justifying additional copies. PO created. Patron notified of approval.

---

## 4. Circulation — Daily Desk Operations

### 4.1 Morning Opening Routine
```
Staff member opens the circulation desk for the day:
1. Process the overnight book drop returns
   - Start a book drop check-in session
   - Backdate returns to last night's closing time (9:00 PM)
   - Batch-process 25 returned items
2. Check the hold shelf for expired holds (7+ days)
3. Review items in transit from other branches
4. Print the day's hold pickup slips
```
**Expected:** Book drop session processes all returns with backdated timestamps. No overnight fines assessed. Expired holds cleared and next patrons in queue notified. Transit items listed for shelving.

### 4.2 Staff-Assisted Checkout with Complications
```
A patron approaches the desk with 4 items:
1. Item 1: A regular book — standard 21-day checkout
2. Item 2: A DVD — 7-day checkout period, 2 renewal limit
3. Item 3: A book with an active hold for another patron — should be blocked
4. Item 4: A reference item — non-circulating, should be blocked

Process each item and handle the exceptions.
Explain to the patron why items 3 and 4 cannot be checked out.
```
**Expected:** Items 1 and 2 checked out with correct due dates. Item 3 rejected (hold exists). Item 4 rejected (non-circulating). Patron's active checkout count incremented by 2.

### 4.3 Self-Checkout Kiosk Flow
```
Simulate a patron using the self-checkout kiosk:
1. Patron scans library card barcode
2. System verifies: no fine blocks, no expired card
3. Patron scans 3 book barcodes
4. System displays due dates and asks for email receipt
5. Patron opts for email receipt
6. Transaction completes

Then simulate a blocked patron:
1. Patron scans card — system shows $32.00 in outstanding fines
2. Checkout blocked with message directing patron to the desk
```
**Expected:** Successful self-checkout for clear patron. Blocked checkout with helpful message for patron with fines over threshold ($25).

### 4.4 Renewal with Edge Cases
```
Process renewals for patron Maria Gutierrez:
1. Item A: Eligible for renewal (0 of 3 renewals used, no holds) — renew it
2. Item B: At max renewals (3 of 3 used) — should be rejected
3. Item C: Has a pending hold from another patron — should be rejected
4. Item D: Currently overdue by 2 days — renew anyway (resets due date, fine accrued to date stands)
```
**Expected:** Item A renewed with new due date (21 days from today). Items B and C rejected with clear reasons. Item D renewed; existing overdue fine preserved, new due date set.

---

## 5. Holds & Reserves

### 5.1 Place and Fulfill a Hold
```
Patron David Park places a hold on "Lessons in Chemistry" by Bonnie Garmus:
1. All 4 copies are currently checked out
2. Hold placed — patron is position #3 in queue
3. Copy 1 is returned by another patron
4. Hold #1 (first in queue) is notified and set to READY
5. Hold #1 expires after 7 days (patron didn't pick up)
6. Hold #2 is promoted to READY and notified
7. Hold #2 picks up via QR code at the hold shelf
8. Eventually copy 2 returns and David (hold #3) gets notified
```
**Expected:** Hold queue cascades correctly. Each patron gets their turn. QR pickup creates a checkout. Shelf slots assigned and released properly.

### 5.2 Suspend and Reactivate a Hold
```
Patron Maria Gutierrez has 4 active holds but is going on vacation for 2 weeks:
1. Suspend all holds with a reactivation date 14 days from now
2. Verify suspended holds are skipped in the queue (next patron gets items)
3. After reactivation date, holds resume their queue positions
4. Verify the patron is not penalized for the suspension period
```
**Expected:** Holds suspended and not triggered during suspension window. Reactivation restores queue positions. No no-show penalties.

### 5.3 Patron On-Way Signal for Curbside Pickup
```
Patron gets "hold ready" notification and signals they're on the way:
1. POST patron-on-way signal with estimated arrival
2. Staff sees the patron in the pickup queue on their dashboard
3. Staff prepares the hold items at the curbside station
4. Patron arrives, scans QR at parking spot
5. Staff delivers items to the car
6. Transaction completes — hold fulfilled, checkout created
```
**Expected:** On-way signal visible to staff. Curbside workflow completes end-to-end. Hold converted to checkout. Parking spot released.

---

## 6. Fines, Fees & Payments

### 6.1 Process a Lost Item
```
Patron Leo Gutierrez has had a book checked out for 45 days (24 days overdue):
1. System auto-converted the item to LOST at day 30
2. Lost item fee ($25.00) and processing fee ($5.00) applied
3. Overdue fines accrued: days 1-7 at $0.25/day ($1.75) + days 8-24 at $0.50/day ($8.50) = $10.25
4. Total owed: $40.25

But wait — Leo is a child (fine-exempt). Verify that:
- Overdue fines were converted to reading minutes instead
- The lost item fee still applies (not fine-exempt for lost items)
- Guardian Maria Gutierrez can see the fee on the family account
```
**Expected:** Child patron has reading minutes logged instead of overdue fines. Lost item fee ($25) and processing fee ($5) charged to household. Guardian can view and pay.

### 6.2 Found Item Credit (Claim Returned)
```
The "lost" book from 6.1 turns up in the book drop 3 weeks later:
1. Staff checks in the found item
2. System detects it was marked LOST
3. Patron initiates a claim-returned dispute
4. Staff confirms the item is returned in acceptable condition
5. Lost item fee ($25) and processing fee ($5) credited back
6. Overdue reading minutes remain on record
7. Item returns to AVAILABLE status
```
**Expected:** Found item triggers credit workflow. Lost/processing fees reversed. Item restored to circulation. Audit trail captures the full sequence.

### 6.3 Payment Plan for Large Balance
```
A patron owes $67.50 across multiple fines:
1. Staff creates a payment plan: $15/month for 5 months
2. Patron makes the first installment ($15)
3. Fine block is lifted (plan in good standing)
4. Patron can check out items again
5. Process 3 more monthly payments
6. Final payment of $7.50 closes the plan
```
**Expected:** Payment plan created and tracked. Block lifted once plan is active. Each installment reduces balance. Plan marked COMPLETED after final payment.

### 6.4 Waive Fines with Audit Trail
```
A long-time patron has $12.00 in accumulated overdue fines.
Staff decides to grant a goodwill waiver:
1. Staff selects all active fines for the patron
2. Waives with reason: "10-year patron, first-time overdue — goodwill waiver"
3. Verify the waiver is recorded in the audit log with staff ID, timestamp, and reason
4. Verify the patron's balance is now $0.00
5. Fine block (if any) is lifted
```
**Expected:** Fines waived. Audit log entry created with full accountability trail. Balance cleared.

---

## 7. Interlibrary Loan (ILL)

### 7.1 Patron Requests an ILL
```
Patron David Park needs a book the library doesn't own:
- Title: "Quantum Computing: An Applied Approach" by Jack Hidary
- Not in LSC catalog

1. Patron submits an ILL request through their account
2. Staff reviews the request and searches partner libraries
3. Request sent to lending library (Elmdale Public Library)
4. Item shipped and received at LSC
5. Patron notified that ILL item is ready for pickup
6. Patron checks out the ILL item (special loan period: 21 days, no renewal)
7. Patron returns item; staff ships it back to Elmdale
```
**Expected:** ILL request tracked through full lifecycle: requested → searching → shipped → received → checked out → returned → shipped back. Patron notified at pickup-ready stage. Special loan rules enforced (no renewal).

### 7.2 LSC Lends to Another Library
```
Elmdale Public Library requests to borrow an LSC item:
1. Incoming ILL request received
2. Staff verifies the item is available (not checked out, no holds)
3. Staff approves the loan and ships the item
4. Item status changes to IN_TRANSIT (ILL)
5. Track the due date for return
6. Item returned from Elmdale — check in and reshelve
```
**Expected:** Outgoing ILL tracked. Item status reflects ILL transit. Return processing restores item to regular circulation.

---

## 8. Reading Programs & Summer Reading

### 8.1 Set Up a Summer Reading Challenge
```
Create the annual Summer Reading Challenge:
- Name: "Adventure Awaits: Summer Reading 2024"
- Duration: June 1 — August 15
- Age groups: Kids (0-12), Teens (13-17), Adults (18+)
- Goal: Kids read 20 books, Teens read 10 books, Adults read 5 books
- Prizes: Milestone prizes at 25%, 50%, 75%, and 100% completion
- Reading log: Track books read with optional mini-reviews

Register 3 patrons in different age groups and verify proper goal assignment.
```
**Expected:** Reading program created with age-group-specific goals. Prize milestones configured. Registrations assign correct goals per age bracket.

### 8.2 Log Reading and Earn Prizes
```
Child patron Leo Gutierrez is enrolled in Summer Reading:
1. Log 5 books read with titles and brief reviews
2. Verify progress shows 5/20 (25%) — first milestone reached
3. Award the 25% milestone prize (sticker sheet)
4. Log 5 more books (now at 50%) — second milestone prize (book bag)
5. Check the reading leaderboard position
6. Generate a reading certificate at 100% completion
```
**Expected:** Reading log tracks each book. Milestone notifications trigger at each threshold. Prizes awarded and tracked. Certificate generated with patron name and achievement.

### 8.3 Reading Minutes for Children (Fine Alternative)
```
8-year-old patron Leo has an overdue book (5 days late):
1. Instead of monetary fines, system assigns reading minutes
2. Rate: 15 minutes of reading per overdue day = 75 minutes owed
3. Leo visits the library and reads for 30 minutes at the reading nook
4. Staff logs 30 minutes of reading time
5. Remaining: 45 minutes
6. Leo reads another 45 minutes on the next visit
7. Reading debt cleared — Leo can check out again
```
**Expected:** Reading minutes assigned instead of fines. Staff logs reading time. Balance decrements. Checkout privileges restored when minutes are fulfilled.

---

## 9. Events & Programs

### 9.1 Create and Promote a Library Event
```
Plan a community event:
- Title: "Author Visit: Local Writers Panel"
- Date: Saturday, March 15, 2:00 PM — 4:00 PM
- Location: Main Library Community Room
- Capacity: 40 seats
- Registration required: Yes
- Age group: Adults

1. Create the event in the system
2. Set up online registration
3. Create marketing materials (event marketing module)
4. Schedule social media promotion posts
5. Send email blast to patrons who have opted in to event notifications
6. Track registrations as they come in
```
**Expected:** Event created with registration. Marketing campaign generated. Email notifications sent to interested patrons. Registration count tracked against capacity.

### 9.2 Storytime Series Setup
```
Schedule a recurring weekly storytime:
- Series: "Tuesday Tales Storytime"
- Every Tuesday, 10:30 AM — 11:15 AM
- Location: Children's Area
- Age: 3-5 years
- No registration required (drop-in)
- Track attendance per session

1. Create the recurring event series
2. After each session, log attendance count
3. At month end, generate attendance report
```
**Expected:** Recurring series created with weekly instances. Attendance logged per session. Monthly report shows trends and averages.

### 9.3 Book Club Management
```
Set up a monthly book club:
- Name: "Page Turners Book Club"
- Meeting: First Thursday of each month, 6:30 PM
- Current selection: "Demon Copperhead" by Barbara Kingsolver

1. Create the book club with meeting schedule
2. Add 12 members (existing patrons)
3. Set the current book selection
4. Place holds on 12 copies for club members
5. After the meeting, record discussion notes and next month's selection
6. Notify members of the new selection
```
**Expected:** Book club created with membership roster. Batch holds placed for club copies. Discussion history maintained. Members notified of new selections.

---

## 10. Outreach & Community Partnerships

### 10.1 School Partnership Setup
```
Establish a partnership with Schitt Creek Elementary:
1. Create the partner organization (type: SCHOOL, status: PROSPECT)
2. Add contacts: Principal Jane Doe, School Librarian John Smith
3. Collect the partnership deposit ($200, check)
4. Transition partner status from PROSPECT to ACTIVE
5. Issue an institutional library card with 50-item checkout limit
6. Assign staff liaison: Librarian Sarah Chen
```
**Expected:** Partner organization created with contacts. Deposit recorded. Institutional card issued with org-level limits. Staff liaison assigned.

### 10.2 Classroom Bulk Checkout
```
Schitt Creek Elementary 3rd grade teacher requests 25 books for a classroom set:
1. Create a bulk checkout against the school's institutional card
2. Add 25 items with condition-out assessment for each
3. Set loan period to 6 weeks
4. At return, process items individually with condition-in assessment
5. Flag any items with condition changes
6. Close the bulk checkout when all items are returned
```
**Expected:** Bulk checkout created. Condition recorded at checkout and return. Damaged items flagged. Institutional card checkout count reflects 25 items.

### 10.3 Outreach Visit to Senior Center
```
Schedule and complete a library outreach visit:
1. Schedule a visit: type=BOOK_DELIVERY, partner=Schitt Creek Senior Living
2. Prepare a delivery of 15 large-print books and 5 audiobooks
3. Check out items to the facility's institutional card
4. Complete the visit with outcomes:
   - Residents served: 12
   - New card applications: 2
   - Books delivered: 20
5. Log the visit report with photos and notes
```
**Expected:** Outreach visit scheduled and completed. Items checked out to institutional card. Visit metrics captured for reporting. New card applications queued.

---

## 11. Digital Services

### 11.1 Indie Author Ebook Submission
```
A local author wants to publish their ebook through the library:
1. Author registers with pen name "River Schitt"
2. Submits ebook:
   - Title: "Whispers of Schitt Creek"
   - Genre: Literary Fiction
   - Format: EPUB, 45,000 words
   - Cover image uploaded
3. System runs virus scan on uploaded file
4. AI content review scores the submission
5. Staff reviewer examines the AI report and manuscript
6. Staff approves the submission
7. MARC record auto-generated for catalog integration
8. Ebook appears in the indie catalog and unified search
```
**Expected:** Author registered and verified. Ebook passes virus scan. AI review provides quality score and content analysis. Staff approval publishes the ebook. MARC record generated. Ebook discoverable in catalog search.

### 11.2 Ebook Concurrent Lending and Waitlist
```
The indie ebook "Whispers of Schitt Creek" has 2 concurrent lending slots:
1. Patron A borrows the ebook — slot 1 occupied
2. Patron B borrows the ebook — slot 2 occupied
3. Patron C tries to borrow — no slots available, joins waitlist (position 1)
4. Patron D tries to borrow — joins waitlist (position 2)
5. Patron A returns the ebook — Patron C auto-notified and moved to active borrow
6. Verify download limits enforced (3 downloads per borrow)
```
**Expected:** Concurrent lending limit enforced. Waitlist auto-advances when a slot opens. Download limits tracked per borrow session.

### 11.3 Audiobook and Streaming Access
```
Patron Maria Gutierrez wants to access digital media:
1. Browse available audiobooks (LibriVox free collection + licensed titles)
2. Check out a licensed audiobook (7-day lending period)
3. Access a streaming video from the library's collection
4. Verify usage statistics are tracked for collection development reporting
```
**Expected:** Digital content accessible through unified catalog. Lending periods enforced for licensed content. Usage stats captured.

---

## 12. Equipment & Technology Lending

### 12.1 Laptop Checkout with Agreement
```
A patron wants to borrow a laptop for a week:
1. Check equipment availability — filter by type=LAPTOP
2. Patron has not signed a lending agreement — agreement required
3. Present the lending agreement for signature
4. Patron signs digitally
5. Check out Dell Latitude 5520 (serial DL5520-001) for 7 days
6. Log condition at checkout: GOOD
7. At return, assess condition: GOOD (no issues)
8. Equipment returns to AVAILABLE status
```
**Expected:** Agreement gates the checkout. Signature recorded. Equipment checked out with condition logging. Clean return restores availability.

### 12.2 Hotspot Lending for Digital Equity
```
A patron in a low-connectivity area needs a WiFi hotspot:
1. Check available hotspots
2. Verify patron eligibility (one hotspot per household)
3. Check out the hotspot with extended loan period (30 days)
4. Schedule a reminder notification at day 25
5. Process the return with data usage check
```
**Expected:** Household-level limit enforced. Extended loan period applied. Return processed with condition assessment.

---

## 13. Room & Space Management

### 13.1 Study Room Reservation
```
A patron wants to reserve a study room:
1. Browse available rooms — filter by type=STUDY, capacity >= 4
2. Check availability for next Wednesday, 2:00 PM — 4:00 PM
3. Book the room
4. Patron receives confirmation with room number and access instructions
5. On the day, patron checks in within the 15-minute grace period
6. After the session, room auto-releases
```
**Expected:** Room booked. Confirmation sent. Check-in tracked. No-show would release the room after grace period.

### 13.2 Makerspace Session
```
A patron wants to use the 3D printer in the makerspace:
1. Browse available makerspace equipment and time slots
2. Book a 2-hour session with the 3D printer
3. Staff verifies patron has completed the required safety training
4. Patron checks in for the session
5. Staff logs material usage and project notes
6. Session completes — equipment returned to available state
```
**Expected:** Makerspace booking requires training verification. Session tracked with material usage. Equipment availability updated.

---

## 14. Inventory & Collection Maintenance

### 14.1 Shelf Reading (Inventory Check)
```
Conduct a shelf reading of the fiction section (A-D):
1. Start a shelf reading session for the target range
2. Scan items on shelf using RFID or barcode scanner
3. System flags:
   - Items scanned but showing as CHECKED_OUT in system (ghost items)
   - Items in system as AVAILABLE but not found on shelf (missing)
   - Items out of call number order (misshelved)
4. Generate a discrepancy report
5. Resolve discrepancies: mark unfound items as MISSING, correct ghost records
```
**Expected:** Shelf reading captures scanned items. Discrepancies identified by comparing scan results to expected inventory. Report generated for staff action.

### 14.2 RFID Inventory Scan
```
Use the RFID system to do a rapid section inventory:
1. Configure RFID reader for inventory mode
2. Walk the nonfiction 600s section
3. System processes bulk tag reads
4. Generate inventory report: items found, items missing, items misshelved
5. Export results for collection management review
```
**Expected:** RFID batch processing identifies all tagged items in section. Missing and misshelved items flagged. Report exportable.

---

## 15. Staff Operations & Scheduling

### 15.1 Staff Shift Scheduling
```
Create next week's circulation desk schedule:
1. View staff availability and preferences
2. Generate a fair schedule using the intelligent scheduling module
3. Assign shifts:
   - Monday: Sarah (9-1), James (1-5), Maria (5-9)
   - Tuesday: James (9-1), Maria (1-5), Sarah (5-9)
   - etc.
4. Publish the schedule and notify staff
5. James requests a shift swap for Wednesday — process the swap
```
**Expected:** Schedule generated respecting availability and fairness constraints. Staff notified. Shift swap processed with mutual agreement.

### 15.2 Staff Training Assignment
```
New staff member needs onboarding training:
1. Assign required training modules:
   - Circulation desk operations
   - Fine management policies
   - Patron privacy (CIPA compliance)
   - Emergency procedures
2. Track completion progress
3. Generate a training completion certificate after all modules are done
```
**Expected:** Training modules assigned. Progress tracked per module. Certificate generated upon full completion.

### 15.3 End-of-Day Closing Procedure
```
Run the full EOD closing sequence:
1. Start an EOD session for Main Library branch
2. Complete each closing task:
   - Reconcile cash drawer (expected: $47.50 in fine payments)
   - Process remaining book drop returns
   - Check hold shelf for expired items
   - Complete security walkthrough (doors, alarm, server room, cash)
3. Record any discrepancies in drawer count
4. Run security checks — all must pass
5. Finalize the session
6. Verify day-end statistics: total checkouts, returns, fines collected
```
**Expected:** EOD session processes all closing tasks. Security checks recorded. Statistics generated. Session finalized and locked.

---

## 16. Intellectual Freedom & Book Challenges

### 16.1 Process a Book Challenge
```
A patron has formally challenged a book in the collection:
- Title: "Gender Queer" by Maia Kobabe
- Challenge reason: "Not appropriate for the children's section"
- Patron filed a written reconsideration request

1. Log the challenge with the content flags system
2. Assign a review committee
3. Committee reviews:
   - The book's literary merit and reviews
   - Its current shelving location and audience designation
   - The library's collection development policy
   - Community standards and intellectual freedom principles
4. Committee decision: Retain the item, move to YA section
5. Notify the challenging patron of the decision with rationale
6. Log the decision in the challenge record for future reference
```
**Expected:** Challenge logged and tracked through review process. Committee decision recorded with rationale. Patron notified. Challenge history maintained for policy compliance and ALA reporting.

---

## 17. Home Delivery Services

### 17.1 Homebound Patron Delivery Setup
```
Set up home delivery for a homebound patron:
1. Patron applies for home delivery service (mobility limitation)
2. Staff reviews and approves the application
3. Assign a delivery volunteer
4. Patron requests 5 large-print books (mystery genre preferred)
5. Staff selects items and creates a delivery batch
6. Volunteer picks up items and delivers to patron's home
7. Schedule next delivery in 3 weeks
8. Process returns when volunteer collects previous batch
```
**Expected:** Home delivery application approved. Volunteer assigned. Delivery batch created and tracked. Return processing handles items from delivery route.

---

## 18. Emergency & Safety Operations

### 18.1 Emergency Evacuation Protocol
```
Simulate an emergency requiring building evacuation:
1. Staff triggers panic alert via the panic alert system
2. All staff stations receive the alert with instructions
3. Emergency routing activates — shows evacuation routes per zone
4. Staff account for patrons in each zone
5. Threat response team coordinates via staff message board
6. After all-clear, log the incident and generate a report
```
**Expected:** Panic alert broadcasts to all staff stations. Emergency routing displays correct paths. Incident logged with timeline for review.

---

## 19. Reports & Analytics

### 19.1 Monthly Circulation Report
```
Generate the monthly circulation report for the board meeting:
1. Pull circulation statistics:
   - Total checkouts, renewals, and returns
   - Checkouts by material type (books, DVDs, audiobooks, digital)
   - Busiest days and hours
   - New card registrations
2. Pull fine collection data:
   - Total fines assessed vs. collected vs. waived
   - Payment method breakdown
3. Pull hold statistics:
   - Average wait time
   - Fill rate
   - Expired holds percentage
4. Export as PDF for the board packet
```
**Expected:** Comprehensive monthly statistics generated. Data broken down by category. PDF export ready for board presentation.

### 19.2 Collection Usage Analytics
```
Generate a collection usage report for weeding decisions:
1. Identify items with zero checkouts in the past 3 years
2. Calculate turnover rate by Dewey range
3. Identify high-demand areas (hold-to-copy ratio > 3:1)
4. Generate an age-of-collection analysis
5. Flag sections that are over or under budget allocation targets
```
**Expected:** Usage analytics drive collection development decisions. Low-use items identified for weeding. High-demand areas identified for additional purchasing.

### 19.3 Patron Journey Analytics
```
Analyze the new-patron experience:
1. Track the journey from card registration to first checkout
2. Measure time-to-first-hold, time-to-first-event
3. Identify drop-off points (patrons who register but never check out)
4. Segment patrons by engagement level (active, occasional, dormant)
5. Generate recommendations for improving patron retention
```
**Expected:** Journey analytics show patron engagement funnel. Drop-off points identified. Segmentation enables targeted outreach to re-engage dormant patrons.

---

## 20. Cross-Workflow Scenarios

### 20.1 New Patron Full Journey
```
Simulate a complete new patron experience:
1. Maria walks in and applies for a library card → approved
2. Registers her child Leo for a card → linked to household
3. Searches the catalog for "Dog Man" series for Leo
4. Places a hold on Dog Man #1 (all copies checked out)
5. Browses events and registers for Saturday storytime
6. Checks out 3 books for herself
7. Reserves a study room for Thursday
8. Enrolls Leo in Summer Reading Challenge
9. Gets hold notification → picks up Dog Man via curbside
10. Returns books on time → no fines, Leo logs reading minutes
```
**Expected:** End-to-end patron journey flows seamlessly across all modules. Each interaction updates the correct system state. Patron engagement tracked through journey analytics.

### 20.2 Acquisitions to Patron Hands
```
Complete lifecycle from ordering to patron checkout:
1. Librarian identifies a gap in the collection (no copies of a bestseller)
2. Adds title to selection list from Open Library search
3. Creates purchase order for 5 copies → submits for approval
4. Director approves the PO
5. PO sent to vendor via EDI
6. Vendor ships and sends EDI shipment notice
7. Items received, cataloged with MARC records, assigned barcodes
8. Items shelved → status AVAILABLE
9. System processes pending holds → first 3 patrons notified
10. Patrons pick up their holds
```
**Expected:** Seamless flow from selection through acquisition, cataloging, and into patron circulation. EDI messages tracked. Hold queue fulfilled automatically when items become available.

### 20.3 Busy Saturday at the Library
```
Simulate peak-day operations:
1. 45 checkouts processed across self-checkout and desk
2. 30 returns processed (5 overdue, 1 damaged)
3. 8 hold pickups (3 via QR, 5 desk pickup)
4. Storytime attendance: 22 children
5. 3 study room reservations
6. 2 equipment checkouts (laptop, projector)
7. 1 patron payment ($15.75 fine payment)
8. 1 new library card issued
9. EOD closing: drawer reconciliation ($15.75), hold shelf audit, security check
10. Day-end statistics match all recorded activity
```
**Expected:** All concurrent workflows operate without conflict. EOD statistics reconcile with day's activity. No data integrity issues under load.
