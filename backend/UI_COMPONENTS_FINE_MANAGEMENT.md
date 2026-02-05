# LSC Fine Management UI Components

**User-Facing Interfaces for Fine Configuration and Management**

Libraries can manage the entire fine system through web UI without any code changes.

---

## 1. STAFF PATRON MANAGEMENT INTERFACE

**Location:** `StaffPatronsPage` - Main staff portal

### Features Available to Librarians

**Fines Tab with Multiple Subtabs:**

#### 1.1 Unpaid Fines Subtab
- View all unpaid and partial fines for a patron
- Display fine amount, type, due date
- Quick action buttons: "Pay", "Waive", "Create Payment Plan"
- Filter by date range or fine type

#### 1.2 Fine Payment History Subtab
- Timeline view of all fine transactions
- Show payment method (cash, card, check, online)
- Display amount paid, date, and receipt number
- View payment notes and staff comments

#### 1.3 Payment Recording Subtab
- Form to record a payment toward fine
- Input payment amount
- Select payment method from dropdown
- Add optional notes/notes
- Generates receipt immediately
- Updates fine status to "partial" or "paid"

#### 1.4 Payment Plans Subtab
- View active payment plan (if exists)
- Display:
  - Total amount owed
  - Installment amount
  - Payment frequency (weekly, bi-weekly, monthly)
  - Payments made / total expected
  - Next payment due date
- Options: "Create Plan", "Update Plan", "Cancel Plan"

#### 1.5 Fine Analytics Subtab
- Fine patterns and trends for patron
- Total fines, paid, waived, outstanding
- Average fine amount
- Most common fine type
- Payment compliance rate

### Fines Management State

**Tracked in Component:**
- `selectedFineForPayment` - Which fine is being paid
- `paymentAmount` - Amount to record
- `paymentMethod` - Cash, card, check, online, other
- `paymentNotes` - Optional notes on payment
- `isProcessingPayment` - UI state while saving

### Key Functions

- `handlePayment()` - Process payment
- `handleCreatePaymentPlan()` - Create installment plan
- `loadFinesData()` - Load patron's fine data
- `getReceipt()` - Generate payment receipt

---

## 2. ADMIN SITE SETTINGS PAGE

**Location:** `AdminSiteSettingsPage` - System-wide configuration

### Fine Configuration Section

**Fields Available:**

#### 2.1 Overdue Fine Settings
- **Default Overdue Fine per Day** (in dollars)
  - Input field: `0.00` to `99.99`
  - Example: `0.25` for $0.25/day
  - Sets global default (can override per role)

- **Maximum Fine** (in dollars)
  - Input field: `0.00` to `9999.99`
  - Example: `25.00` for $25.00 cap
  - Global maximum that overrides all calculations

- **Grace Period** (in days)
  - Input field: `0` to `30`
  - Example: `2` for 48-hour grace period
  - Before fines start accruing

#### 2.2 Fine-Free Mode Toggle
- **Checkbox:** "Use fine-free mode for juveniles"
- When enabled:
  - No monetary fines charged for children
  - Uses reading minutes instead
  - Accountability via suspension only

#### 2.3 Lost Item Policies
- **Days Until Lost**
  - After this many days, item marked lost
  
- **Default Replacement Cost** (in dollars)
  - Charge for lost items
  
- **Processing Fee** (in dollars)
  - Administrative fee for lost item processing

#### 2.4 Age Transition Settings
- **Forgive Reading Minutes on Transition**
  - Toggle: When child ages to teen, clear reading minutes debt
  - Useful for smooth transitions

#### 2.5 Notification Settings
- **Courtesy Notice**
  - Days before due to send reminder
  - Example: `3` days before due date
  
- **Overdue Notice Days**
  - Comma-separated list of days to send notices
  - Example: `1,3,7,14,30` (at 1, 3, 7, 14, 30 days overdue)

### Administration Features

- All settings persisted to database
- No service restart required
- Changes take effect immediately
- Can rollback to previous settings
- Audit log of configuration changes

---

## 3. ROLE SETTINGS CONFIGURATION

**Location:** `AdminUsersPage` - User role management

### Fine Settings per Role

**Configurable Fields for Each Role:**

#### 3.1 Fine Parameters
- **Max Fine Amount** (in cents)
  - Example: `2500` = $25.00
  - Different max for each role
  - Patron role: $25
  - Child role: $10
  - Staff role: $0 (exempt)

#### 3.2 Fine Exemption
- **Fine Exempt** (toggle)
  - `True` = No fines for this role
  - `False` = Normal fine calculation
  - Typically enabled for Staff, Admin

#### 3.3 Reading Minutes Configuration
- **Use Reading Minutes** (toggle)
  - `True` = Use reading minutes instead of fines
  - `False` = Use monetary fines
  - Typically enabled for Children, Teens

- **Minutes per Day Overdue** (numeric)
  - Default: `10` minutes/day
  - Can set per role
  - Children: 10, Teens: 15, etc.

- **Max Reading Minutes Owed** (numeric)
  - Default: `60` minutes
  - Cap to prevent excessive debt
  - Children: 60, Teens: 90, etc.

### Role Configuration Workflow

1. Administrator goes to "User Management"
2. Selects a role (Patron, Child, Staff, etc.)
3. Finds "Fine Settings" section
4. Adjusts parameters as needed
5. Clicks "Save"
6. Settings apply immediately to all users in that role

### Available Roles

| Role | Default Config | Recommendation |
|------|---|---|
| PATRON | $25 max, monetary fines | Keep default |
| CHILD | $10 max, reading minutes (10min/day) | Use reading minutes |
| TEEN | $15-20 max, reading minutes (15min/day) | Graduated responsibility |
| STAFF | Exempt | No fines |
| RESEARCHER | $50 max, monetary fines | Higher limit for specialized |
| HOMEBOUND | $15 max, monetary fines | Reduced, flexible |
| BOOKMOBILE | $15 max, monetary fines | Flexible enforcement |
| ADMIN | Exempt | No fines |

---

## 4. AT-RISK PATRONS PANEL

**Location:** Staff dashboard - Outreach component

### Features

- **View At-Risk Patrons List**
  - Patrons with high fines ($20+)
  - Patrons with overdue items (7+ days)
  - Patrons at suspension risk

- **Risk Level Badges**
  - Red: High risk (fines $20+, overdue 14+ days)
  - Yellow: Medium risk (fines $10-20, overdue 7-14 days)
  - Orange: Low risk (fines under $10)

- **Bulk Operations**
  - Select multiple patrons
  - Bulk waive fines with reason
  - Bulk suspend/lift suspensions
  - Bulk send outreach notices

- **Waive Fines Action**
  - Opens modal with waiver reason field
  - Predefined reasons:
    - "Economic hardship"
    - "Lost notice"
    - "System error"
    - "Good Samaritan"
    - "Outreach initiative"
    - Custom reason entry
  - Records staff member and timestamp
  - Updates all selected patrons' fines

---

## 5. READING MINUTES TRACKING UI

**Location:** `ReadingMinutesPage` - Child-facing interface

### Features for Children

#### 5.1 Status View
- Display reading minutes owed
- Display reading minutes logged
- Progress bar visualization
- "All Caught Up!" message when complete

#### 5.2 Log Reading Time
- Quick buttons: 5, 15, 30, 45, 60, 90, 120 minutes
- Custom minute input (5-120 range validation)
- Optional note field (200 character limit)
- Submit button
- Confirmation message on success

#### 5.3 Leaderboard
- Top 3 podium display with medals 🥇🥈🥉
- Full ranked list of all readers
- Shows minutes logged per child
- "You" indicator for current user
- Sortable columns

### How It Works

1. Child's book is overdue by 3 days
2. System automatically adds 30 minutes to reading owed (3 × 10 min/day)
3. Child logs into system via parent account
4. Goes to "Reading Minutes" page
5. Sees "30 minutes owed" in status view
6. Clicks "Log Reading" tab
7. Selects "30 minutes" button
8. Confirms
9. Minutes cleared, status shows "All Caught Up!"

### Mobile Friendly

- Responsive design
- Works on tablets and phones
- Simple tap interface
- Confirmation dialogs
- Accessible design

---

## 6. PAYMENT PLAN CREATION INTERFACE

**Location:** Staff Patron Management - Payment Plans Tab

### Creating a Payment Plan

**Step 1: View Patron Fines**
- Staff opens patron record
- Goes to "Fines" → "Payment Plans" tab
- Sees total outstanding fines: `$100.00`
- Clicks "Create Payment Plan"

**Step 2: Configure Plan**
Modal appears with fields:
- **Total Amount:** `$100.00` (auto-filled from fines)
- **Installment Amount:** Input field (e.g., `$25.00`)
- **Payment Frequency:** Dropdown
  - Weekly
  - Bi-Weekly
  - Monthly
- **Start Date:** Date picker (defaults to today)

**Step 3: Review**
Shows calculated information:
- **Expected Payments:** `4` ($100 ÷ $25)
- **Estimated Completion:** Date (4 months away)
- **Last Payment Amount:** Auto-calculated for uneven amounts

**Step 4: Save**
- Clicks "Create Plan"
- Plan saved to database
- Confirmation shown
- Payment plan now visible in patron record

### Updating a Payment Plan

- View active plan
- Click "Edit Plan"
- Modify installment amount or frequency
- Click "Update"
- Changes take effect immediately
- New expected payment date calculated

### Cancelling a Payment Plan

- View active plan
- Click "Cancel Plan"
- Confirmation dialog appears
- Reason for cancellation (optional)
- Returns fine to "unpaid" status if not fully paid

---

## 7. RECEIPT GENERATION

**Location:** Fine payment confirmation

### Receipt Display

After recording a payment, staff can view/print receipt:

```
LSC LIBRARY - PAYMENT RECEIPT
═════════════════════════════════

Patron: John Smith
Card: J123456

Transaction Date: 2026-02-04
Receipt Number: REC-20260204-001234

Fine Details:
  Type: Overdue Item
  Amount: $15.00
  Previous Balance: $10.00
  ─────────────────
  Current Balance: $0.00

Payment Received:
  Amount: $10.00
  Method: Cash
  
Status: PAID ✓

Notes:
  Regular check out

═════════════════════════════════
Staff: Jane Doe (123)
Timestamp: 2026-02-04 14:35 UTC

[Print] [Email] [Save PDF]
```

### Receipt Options

- Print to paper
- Email to patron
- Save as PDF
- Display on screen only

---

## 8. FINE ANALYTICS DASHBOARD

**Location:** Staff Patron Management - Analytics Tab

### Metrics Displayed

**Individual Patron Analytics:**
- Total fines ever: `$145.00`
- Amount paid: `$120.00`
- Amount waived: `$15.00`
- Outstanding balance: `$10.00`
- Fine payment rate: `82.7%`

**Fine Timeline:**
- Graph of fines over time
- Peak periods
- Trend direction

**Fine Types Breakdown:**
- Overdue: `70%` ($100)
- Lost items: `20%` ($30)
- Damaged items: `10%` ($15)

**Payment Methods:**
- Cash: `45%`
- Card: `35%`
- Check: `15%`
- Online: `5%`

---

## 9. SUSPENSION MANAGEMENT UI

**Location:** Patron records / Circulation system

### Suspension Display

Shows in patron profile:
- **Status:** 🔴 SUSPENDED
- **Reason:** "Automatic suspension: 1 item overdue for more than 14 days"
- **Suspended Since:** Date
- **Suspended Until:** Date (or "Indefinite")
- **Action:** "Lift Suspension" button (staff only)

### Auto-Suspension Rules

The system automatically suspends patrons when:
1. Items overdue > 14 days
2. Fine balance ≥ $25.00

### Auto-Lift Conditions

Suspension is automatically lifted when:
1. Overdue items returned
2. Fine balance drops below $25.00

### Manual Suspension (Admin)

Admin can manually suspend patron:
- Click "Suspend Patron"
- Enter reason
- Set optional expiration date
- Save

---

## 10. BULK OPERATIONS

**Location:** Staff dashboard

### Bulk Fine Waiving

1. Go to "Patrons" list
2. Check multiple patron names
3. Click "Bulk Actions"
4. Select "Waive Fines"
5. Enter waiver reason
6. Confirm
7. All selected patrons' fines waived

### Bulk Payment Recording

- Select multiple patrons
- Enter payment amount
- Payment method
- Applies to oldest fines first per patron

### Bulk Suspension Actions

- Suspend selected patrons with reason
- Lift suspension for selected patrons
- Send notices to selected patrons

---

## Summary: Zero-Code Fine Management

**A library administrator can:**

✅ Adjust fine rates and caps via Admin Settings
✅ Configure fine policies per user role
✅ Create and manage payment plans
✅ Record payments with receipts
✅ Waive fines with documented reasons
✅ Track reading minutes for children
✅ Manage patron suspensions
✅ View fine analytics and trends
✅ Perform bulk operations
✅ Send notifications and reminders

**All without touching any code or restarting services.**

---

## Configuration Workflow Example

### Scenario: Enable Reading Minutes for Children

1. Admin logs into LSC
2. Goes to "Settings" → "User Management"
3. Selects "Child" role
4. Scrolls to "Fine Settings" section
5. Toggles "Use Reading Minutes" to ON
6. Sets "Minutes per Day Overdue" to `10`
7. Sets "Max Reading Minutes Owed" to `60`
8. Clicks "Save"
9. All children now use reading minutes instead of fines
10. Changes take effect immediately - no restart needed

---

## Multi-Role Configuration Example

### Family-Friendly Library Setup

**Via Admin UI, set these role configurations:**

**PATRON Role:**
- Max Fine: $25.00
- Fine Exempt: No
- Reading Minutes: No

**CHILD Role:**
- Max Fine: $10.00  
- Fine Exempt: No
- Reading Minutes: Yes (10 min/day, 60 min cap)

**TEEN Role:**
- Max Fine: $15.00
- Fine Exempt: No
- Reading Minutes: Yes (15 min/day, 90 min cap)

**STAFF Role:**
- Max Fine: $0
- Fine Exempt: Yes
- Reading Minutes: No

**Result:** Family-friendly library with no charges for children, graduated responsibility for teens, professional courtesy for staff.

---

## Conclusion

The LSC system provides comprehensive UI tools for fine management, allowing library administrators to:

- Configure system without code changes
- Manage fines at runtime
- Track and enforce payments
- Implement patron-friendly policies
- Generate reports and analytics
- Perform bulk operations
- Maintain full audit trails

All operations are logged and tracked for compliance and reporting.
