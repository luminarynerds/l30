# LSC Library System - User Acceptance Test (UAT) Scenarios

**Testing Protocol for Little Schitt Creek Library System**

Complete set of test scenarios to verify system functionality before staff go live.

---

## TEST EXECUTION FRAMEWORK

### Purpose
Validate that the system works correctly for all staff roles and operations before production use.

### Participants
- Test Coordinator
- Test Scenarios: New staff members and supervisors
- Observers: IT support, system admin
- Sign-off: Director, IT Lead

### Environment
- **Pre-Production Testing**: Staging environment with test data
- **Date Range**: 1 week before go-live
- **Duration**: 5 working days, 2-4 hours per day

### Test Data
- 50 test patrons (various types and statuses)
- 200 test catalog items
- Pre-populated fines, holds, checkouts for realistic scenarios

---

## TEST SCENARIO 1: USER LOGIN AND ACCESS

**Test Case 1.1: Staff Member Can Log In**

| Field | Value |
|-------|-------|
| Scenario | New staff member logs in |
| Steps | 1. Navigate to https://littleschitt.com<br>2. Enter staff ID<br>3. Enter temporary password<br>4. Click Login |
| Expected Result | User lands on Dashboard, sees appropriate welcome message |
| Test Data | Staff ID: "JOH0001", Temp Pass: "Test@2026Temp" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | |
| Tested By | |
| Date | |

**Test Case 1.2: Password Change Required**

| Field | Value |
|-------|-------|
| Scenario | System forces password change on first login |
| Steps | 1. Log in with temporary password<br>2. System prompts password change<br>3. Enter new password<br>4. Re-enter password<br>5. Click "Change Password" |
| Expected Result | Password changed, user logged in, Dashboard displays |
| Test Data | New password: "NewPass123!" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify password meets requirements (8 char, number, uppercase) |
| Tested By | |
| Date | |

**Test Case 1.3: 2-Factor Authentication Setup**

| Field | Value |
|-------|-------|
| Scenario | New user sets up 2FA on first login |
| Steps | 1. Log in (after password change)<br>2. System prompts 2FA setup<br>3. Download authenticator app on test phone<br>4. Scan QR code<br>5. Enter 6-digit code<br>6. Save backup codes |
| Expected Result | 2FA activated, user logged in, backup codes displayed |
| Test Data | Test phone with authenticator app |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify backup codes saved and accessible |
| Tested By | |
| Date | |

**Test Case 1.4: Incorrect Login Attempt**

| Field | Value |
|-------|-------|
| Scenario | System rejects incorrect credentials |
| Steps | 1. Navigate to login<br>2. Enter correct username<br>3. Enter incorrect password<br>4. Click Login |
| Expected Result | Error message: "Invalid username or password" |
| Test Data | Correct: "JOH0001", Wrong: "WrongPass" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify no system information leaked (doesn't confirm username exists) |
| Tested By | |
| Date | |

**Test Case 1.5: Account Lockout After Failed Attempts**

| Field | Value |
|-------|-------|
| Scenario | System locks account after 5 failed attempts |
| Steps | 1-4. Repeat incorrect login 5 times<br>5. Attempt 6th login with correct password |
| Expected Result | After 5th attempt: "Account locked for 15 minutes"<br>6th attempt: Still locked |
| Test Data | Test account for this scenario |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify lockout time (should be exactly 15 minutes) |
| Tested By | |
| Date | |

---

## TEST SCENARIO 2: CIRCULATION - CHECKOUT

**Test Case 2.1: Basic Checkout Process**

| Field | Value |
|-------|-------|
| Scenario | Staff member checks out item to patron |
| Steps | 1. Navigate to Circulation > New Checkout<br>2. Scan patron barcode<br>3. Scan item barcode<br>4. Review due date (should be 28 days)<br>5. Click "Checkout"<br>6. Print receipt |
| Expected Result | Item checked out, due date displayed, receipt printed |
| Test Data | Patron: "PAT001", Item: "BK001" (adult book) |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify due date is correct (today + 28 days) |
| Tested By | |
| Date | |

**Test Case 2.2: Multiple Item Checkout**

| Field | Value |
|-------|-------|
| Scenario | Patron checks out multiple items in one transaction |
| Steps | 1. Start checkout for patron<br>2. Scan first item<br>3. Scan second item<br>4. Scan third item<br>5. Click "Finish Checkout"<br>6. Verify receipt shows all 3 items |
| Expected Result | All 3 items checked out, single receipt shows all items |
| Test Data | Patron: "PAT002", Items: "BK002", "DVD001", "CD001" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify correct due dates for each (CD might be 14 days) |
| Tested By | |
| Date | |

**Test Case 2.3: Checkout Limit Enforcement**

| Field | Value |
|-------|-------|
| Scenario | System prevents checkout when patron at limit |
| Steps | 1. Use test patron with 50 items checked out<br>2. Attempt to checkout new item<br>3. System should show error |
| Expected Result | Error: "Patron has reached maximum checkout limit"<br>Offer to renew existing item instead |
| Test Data | Patron: "PAT_LIMIT" (already has 50 items) |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify supervisor can override if needed |
| Tested By | |
| Date | |

**Test Case 2.4: Suspended Patron Cannot Checkout**

| Field | Value |
|-------|-------|
| Scenario | System blocks checkout for suspended patron |
| Steps | 1. Use suspended test patron<br>2. Attempt to checkout item<br>3. System should reject |
| Expected Result | Error: "Patron account suspended"<br>Show reason for suspension |
| Test Data | Patron: "PAT_SUSPENDED" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify supervisor can temporarily override |
| Tested By | |
| Date | |

**Test Case 2.5: Item on Hold Cannot Be Checked Out**

| Field | Value |
|-------|-------|
| Scenario | System prevents checkout of item with active hold |
| Steps | 1. Item has active hold for another patron<br>2. Attempt to checkout to different patron<br>3. System should reject |
| Expected Result | Error: "Item has active hold"<br>Show hold details and patron |
| Test Data | Item: "BK_HOLD" (has hold for PAT003) |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify message offers to place hold instead |
| Tested By | |
| Date | |

---

## TEST SCENARIO 3: CIRCULATION - RETURN

**Test Case 3.1: Basic Return Process**

| Field | Value |
|-------|-------|
| Scenario | Staff member processes item return |
| Steps | 1. Navigate to Circulation > Process Return<br>2. Scan item barcode<br>3. Verify item details<br>4. Click "Return Item"<br>5. Check fine status |
| Expected Result | Item marked returned, receipt printed, no fine if on time |
| Test Data | Item: "BK001" (checked out earlier, due in future) |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify system records return timestamp |
| Tested By | |
| Date | |

**Test Case 3.2: Overdue Item Return**

| Field | Value |
|-------|-------|
| Scenario | Return of item that is overdue |
| Steps | 1. Use item that was due yesterday<br>2. Process return<br>3. System should calculate fine |
| Expected Result | Item returned, fine calculated (should show ~$0.25 for 1 day) |
| Test Data | Item: "BK_LATE" (due yesterday) |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify fine amount calculation correct |
| Tested By | |
| Date | |

**Test Case 3.3: Damaged Item Return**

| Field | Value |
|-------|-------|
| Scenario | Return of damaged item |
| Steps | 1. Start return process<br>2. Click "Item Damage"<br>3. Select damage type ("Water damage")<br>4. Add damage note<br>5. Click "Return"<br>6. Verify fine/replacement cost |
| Expected Result | Item returned, damage logged, replacement cost charged |
| Test Data | Item: "BK_DAMAGE" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify damage photo can be added if available |
| Tested By | |
| Date | |

**Test Case 3.4: Multiple Item Return**

| Field | Value |
|-------|-------|
| Scenario | Process return of multiple items at once |
| Steps | 1. Navigate to Process Return<br>2. Select "Batch Return"<br>3. Scan item 1, item 2, item 3<br>4. Review all returns<br>5. Click "Finish Return" |
| Expected Result | All items returned, single receipt, total fines calculated |
| Test Data | Items: "BK002", "DVD001", "CD001" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify only 1 fine charged (if applicable) |
| Tested By | |
| Date | |

**Test Case 3.5: Manual Return (No Barcode)**

| Field | Value |
|-------|-------|
| Scenario | Return item without readable barcode |
| Steps | 1. Click "Manual Entry"<br>2. Search by title/author<br>3. Select correct item<br>4. Process return |
| Expected Result | Item returned successfully |
| Test Data | Item title: "Sample Book" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify slower but still works |
| Tested By | |
| Date | |

---

## TEST SCENARIO 4: PATRON MANAGEMENT

**Test Case 4.1: Create New Adult Patron**

| Field | Value |
|-------|-------|
| Scenario | Create new adult patron account |
| Steps | 1. Navigate to Patrons > New Patron<br>2. Select "Adult"<br>3. Fill required fields: first name, last name, email, phone, address<br>4. Click "Create Patron"<br>5. Verify library card number generated |
| Expected Result | New patron created, library card number assigned, ready for checkout |
| Test Data | Name: "Jane Doe", Email: "jane@example.com", Phone: "(555)123-4567" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify card number format is correct |
| Tested By | |
| Date | |

**Test Case 4.2: Create Child Patron with Parent Link**

| Field | Value |
|-------|-------|
| Scenario | Create child patron with parent account link |
| Steps | 1. Navigate to New Patron<br>2. Select "Child"<br>3. Fill child information<br>4. Link to parent account<br>5. Click "Create"<br>6. Verify parent account shows child |
| Expected Result | Child account created, linked to parent, both accounts show relationship |
| Test Data | Child: "Billy Doe", Parent: "Jane Doe" (from test 4.1) |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify child has appropriate checkout limits |
| Tested By | |
| Date | |

**Test Case 4.3: Search Patron by Name**

| Field | Value |
|-------|-------|
| Scenario | Find patron account by searching last name |
| Steps | 1. Navigate to Patrons > Search<br>2. Enter last name "Doe"<br>3. Click Search<br>4. Verify Jane and Billy Doe in results |
| Expected Result | Both patrons found and listed |
| Test Data | Last name: "Doe" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify partial names work (e.g., "Do" finds "Doe") |
| Tested By | |
| Date | |

**Test Case 4.4: Search Patron by Phone Number**

| Field | Value |
|-------|-------|
| Scenario | Find patron by phone number |
| Steps | 1. Navigate to Patrons > Search<br>2. Enter phone "(555)123-4567"<br>3. Click Search<br>4. Verify Jane Doe returned |
| Expected Result | Jane Doe account found |
| Test Data | Phone: "(555)123-4567" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify various phone formats work |
| Tested By | |
| Date | |

**Test Case 4.5: Edit Patron Information**

| Field | Value |
|-------|-------|
| Scenario | Update patron contact information |
| Steps | 1. Search and open Jane Doe account<br>2. Edit phone field (quick edit)<br>3. Enter new phone<br>4. Press Tab (auto-save)<br>5. Verify change saved |
| Expected Result | Phone number updated, change appears immediately |
| Test Data | New phone: "(555)999-8888" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify edit history logged |
| Tested By | |
| Date | |

**Test Case 4.6: Lock/Unlock Account**

| Field | Value |
|-------|-------|
| Scenario | Lock patron account and then unlock |
| Steps | 1. Open patron account<br>2. Click "Lock Account"<br>3. Verify locked (should show in status)<br>4. Try to checkout item (should fail)<br>5. Click "Unlock Account"<br>6. Retry checkout (should succeed) |
| Expected Result | Account locked prevents checkout, unlock allows checkout |
| Test Data | Test patron: "PAT_LOCK" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify patron notification option |
| Tested By | |
| Date | |

---

## TEST SCENARIO 5: CATALOG MANAGEMENT

**Test Case 5.1: Search Catalog by Title**

| Field | Value |
|-------|-------|
| Scenario | Find item by searching title |
| Steps | 1. Navigate to Catalog > Search<br>2. Enter title "The Great Gatsby"<br>3. Click Search<br>4. Verify correct book appears |
| Expected Result | Book found, shows availability |
| Test Data | Title: "The Great Gatsby" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify partial title search works |
| Tested By | |
| Date | |

**Test Case 5.2: Add Item via ISBN**

| Field | Value |
|-------|-------|
| Scenario | Add new book using ISBN lookup |
| Steps | 1. Navigate to Catalog > Add Item<br>2. Enter ISBN "9780743273565"<br>3. Click "Search External"<br>4. Select correct record<br>5. Import record<br>6. Add barcode "NEW001"<br>7. Click "Add Item" |
| Expected Result | New item added to catalog with all details populated |
| Test Data | ISBN: "9780743273565" (The Great Gatsby) |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify all fields populated correctly from ISBN database |
| Tested By | |
| Date | |

**Test Case 5.3: Add Item Manually**

| Field | Value |
|-------|-------|
| Scenario | Add new item without ISBN (manual entry) |
| Steps | 1. Navigate to Add Item<br>2. Click "Manual Entry"<br>3. Fill required fields (title, author, publication date, type)<br>4. Add barcode<br>5. Select subject category<br>6. Click "Create" |
| Expected Result | Item added to catalog |
| Test Data | Title: "Local History Guide", Author: "Local Author", Year: 2025 |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify call number auto-assigned correctly |
| Tested By | |
| Date | |

**Test Case 5.4: Edit Item Details**

| Field | Value |
|-------|-------|
| Scenario | Update item description |
| Steps | 1. Search for item "The Great Gatsby"<br>2. Click to open<br>3. Click "Edit Record"<br>4. Update description<br>5. Click "Save Changes" |
| Expected Result | Description updated, change timestamp recorded |
| Test Data | New description: "Classic American novel about love and ambition" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify edit history shows |
| Tested By | |
| Date | |

**Test Case 5.5: Delete Item from Catalog**

| Field | Value |
|-------|-------|
| Scenario | Delete item no longer in collection |
| Steps | 1. Open item record<br>2. Click "Delete Record"<br>3. Confirm deletion<br>4. Try to search for item (should not appear) |
| Expected Result | Item deleted, no longer searchable |
| Test Data | Use test item created in scenario 5.3 |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify supervisor approval required |
| Tested By | |
| Date | |

---

## TEST SCENARIO 6: FINES AND PAYMENTS

**Test Case 6.1: Fine Calculation**

| Field | Value |
|-------|-------|
| Scenario | System correctly calculates overdue fines |
| Steps | 1. Use test patron with item 5 days overdue<br>2. Open patron account<br>3. View fines tab<br>4. Verify fine amount ($0.25 x 5 = $1.25) |
| Expected Result | Fine correctly calculated ($1.25) |
| Test Data | Test patron: "PAT_FINE", Item due 5 days ago |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify fine rate matches policy (default $0.25/day) |
| Tested By | |
| Date | |

**Test Case 6.2: Record Fine Payment**

| Field | Value |
|-------|-------|
| Scenario | Process cash payment for fines |
| Steps | 1. Navigate to Circulation > Record Payment<br>2. Search patron with fine ($5.00)<br>3. Enter payment amount ($5.00)<br>4. Select "Cash" as method<br>5. Click "Record Payment"<br>6. Verify receipt printed |
| Expected Result | Payment recorded, fine balance updated to $0.00 |
| Test Data | Patron: "PAT_FINE", Amount: $5.00 |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify fine balance shows $0.00 immediately |
| Tested By | |
| Date | |

**Test Case 6.3: Waive Fine (Supervisor)**

| Field | Value |
|-------|-------|
| Scenario | Supervisor waives fine due to error |
| Steps | 1. Open patron account with $2.00 fine<br>2. Click fine to open detail<br>3. Click "Waive Fine"<br>4. Enter reason ("System error")<br>5. Click "Confirm"<br>6. Verify fine removed |
| Expected Result | Fine waived, removed from balance, reason logged |
| Test Data | Patron: "PAT_WAIVE", Fine: $2.00 |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify supervisor-only permission enforced |
| Tested By | |
| Date | |

---

## TEST SCENARIO 7: HOLDS AND RENEWALS

**Test Case 7.1: Place Hold on Item**

| Field | Value |
|-------|-------|
| Scenario | Patron places hold on checked-out item |
| Steps | 1. Search for item (show as checked out)<br>2. Click "Place Hold"<br>3. Enter patron name/ID<br>4. Click "Place Hold"<br>5. Verify hold number generated |
| Expected Result | Hold placed, patron notified via email, hold shows in queue |
| Test Data | Item: "BK_HOLD", Patron: "PAT004" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify email notification sent |
| Tested By | |
| Date | |

**Test Case 7.2: Item Ready for Pickup from Hold**

| Field | Value |
|-------|-------|
| Scenario | Item returned and hold moved to ready for pickup |
| Steps | 1. Item currently held by PAT003<br>2. Item returned<br>3. System moves to next patron (PAT004)<br>4. Patron notification sent<br>5. Patron arrives to pick up<br>6. Staff processes checkout from hold |
| Expected Result | Item checked out to PAT004, hold marked fulfilled |
| Test Data | Item: "BK_HOLD", Next patron: "PAT004" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify automatic notification sent |
| Tested By | |
| Date | |

**Test Case 7.3: Renew Item**

| Field | Value |
|-------|-------|
| Scenario | Patron renews item before due date |
| Steps | 1. Open patron account<br>2. Find current checkout with 10 days left<br>3. Click "Renew"<br>4. Verify new due date (28 days from today)<br>5. Verify renewal count shows "1 of 3" |
| Expected Result | Item renewed, new due date assigned, renewal count tracked |
| Test Data | Patron: "PAT_RENEW", Item: "BK_RENEW" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify cannot renew if hold placed |
| Tested By | |
| Date | |

**Test Case 7.4: Renewal Blocked (Hold Exists)**

| Field | Value |
|-------|-------|
| Scenario | Renewal denied because hold exists on item |
| Steps | 1. Place hold for another patron<br>2. Try to renew (should fail)<br>3. System shows error and hold info |
| Expected Result | Error: "Cannot renew - item has active hold" |
| Test Data | Item: "BK_HOLD_BLOCK", Hold: "PAT003" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify message offers to place hold when available |
| Tested By | |
| Date | |

---

## TEST SCENARIO 8: REPORTS

**Test Case 8.1: Generate Circulation Report**

| Field | Value |
|-------|-------|
| Scenario | Admin generates daily circulation report |
| Steps | 1. Navigate to Reports > Circulation<br>2. Select "Daily Activity"<br>3. Set date to today<br>4. Click "Generate"<br>5. Review report shows checkouts, returns, fines |
| Expected Result | Report displays with today's transactions |
| Test Data | Today's date |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify includes all transactions from today |
| Tested By | |
| Date | |

**Test Case 8.2: Export Report to Excel**

| Field | Value |
|-------|-------|
| Scenario | Export circulation report to Excel file |
| Steps | 1. Generate circulation report<br>2. Click "Export to Excel"<br>3. Select location to save<br>4. Verify file downloads<br>5. Open in Excel, verify data |
| Expected Result | Excel file downloads and opens successfully with data |
| Test Data | Use report from 8.1 |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify data is readable and properly formatted |
| Tested By | |
| Date | |

**Test Case 8.3: View Financial Report**

| Field | Value |
|-------|-------|
| Scenario | Generate financial summary report |
| Steps | 1. Navigate to Reports > Financial<br>2. Select "Revenue Summary"<br>3. Set date range (this month)<br>4. Click "Generate"<br>5. Verify shows total fines collected |
| Expected Result | Report shows total fines collected this month |
| Test Data | Current month |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify matches patron fine payments recorded |
| Tested By | |
| Date | |

---

## TEST SCENARIO 9: SECURITY AND ADMIN

**Test Case 9.1: User Permissions Enforced**

| Field | Value |
|-------|-------|
| Scenario | Staff member without permission cannot access admin panel |
| Steps | 1. Log in as circulation staff (not admin)<br>2. Look for "Admin" menu<br>3. Should not appear<br>4. Try direct URL access to /admin<br>5. Should get permission error |
| Expected Result | Admin features hidden/blocked for non-admin users |
| Test Data | Staff ID: "CIR0001" (circulation only) |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify proper permission enforcement |
| Tested By | |
| Date | |

**Test Case 9.2: Audit Log Tracks Activity**

| Field | Value |
|-------|-------|
| Scenario | All user actions are logged |
| Steps | 1. Log in as admin<br>2. Perform: checkout, return, fine waiver, patron edit<br>3. Navigate to Admin > Audit Log<br>4. Filter by your staff member<br>5. Verify all actions logged |
| Expected Result | All actions appear in audit log with timestamp and staff member |
| Test Data | Admin staff ID: "ADM0001" |
| Pass/Fail | [ ] Pass [ ] Fail |
| Notes | Verify details shown (what changed, before/after) |
| Tested By | |
| Date | |

---

## VALIDATION CHECKLIST

### Circulation Operations
- [ ] Basic checkout/return works
- [ ] Multiple items work correctly
- [ ] Fines calculated accurately
- [ ] Holds work as expected
- [ ] Renewals enforce limits
- [ ] Overdue items tracked

### Patron Management
- [ ] New patrons can be created
- [ ] Patron searches work reliably
- [ ] Account locking works
- [ ] Contact info can be updated
- [ ] Fine history visible
- [ ] Reading history accessible

### Catalog Management
- [ ] Items can be added via ISBN
- [ ] Manual item entry works
- [ ] Items can be edited
- [ ] Items can be deleted (with approval)
- [ ] Search returns correct results
- [ ] Bulk operations work

### Fine and Payment Processing
- [ ] Fines calculated correctly
- [ ] Payments recorded properly
- [ ] Fines can be waived with approval
- [ ] Fine reports accurate

### Reporting
- [ ] Reports generate successfully
- [ ] Correct data included
- [ ] Export functions work
- [ ] Date filtering works

### Security
- [ ] Permissions enforced
- [ ] Audit logging works
- [ ] Password requirements enforced
- [ ] 2FA functions properly
- [ ] Account lockout works
- [ ] Data encryption verified

### Performance
- [ ] System responds in under 5 seconds
- [ ] No timeouts or crashes
- [ ] Multiple users can login
- [ ] Reports complete in reasonable time

---

## SIGN-OFF PROCEDURE

### Testing Completion Checklist

- [ ] All 9 test scenarios completed
- [ ] All test cases passed (or documented failures resolved)
- [ ] No critical bugs remaining
- [ ] Performance meets requirements
- [ ] Security validation complete
- [ ] Stakeholder sign-off obtained

### Sign-Off Form

**System**: LSC Library System v1.0.0

**Testing Completed**: [Date]

**Tester Name**: _______________

**Tester Signature**: _______________

**Issues Found**: [ ] None [ ] Minor (documented) [ ] Major (unresolved)

**Approved For Production**:

**Director Signature**: _______________ **Date**: _______

**IT Director Signature**: _______________ **Date**: _______

---

**Version**: 1.0.0
**Last Updated**: January 21, 2026
**Status**: Ready for Testing

All test scenarios should be completed before staff go-live.
Contact training coordinator with questions.
