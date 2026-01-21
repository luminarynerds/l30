# LSC Library System - Circulation Guide

**Read time: 15 minutes**

Complete guide to circulation operations: checkouts, returns, renewals, holds, and fine management in the Little Schitt Creek Library system.

---

## Table of Contents
1. [Circulation Overview](#circulation-overview)
2. [Checkout Process](#checkout-process)
3. [Return Process](#return-process)
4. [Renewal Process](#renewal-process)
5. [Hold Management](#hold-management)
6. [Fine Management](#fine-management)
7. [Overdue Procedures](#overdue-procedures)
8. [Circulation Reports](#circulation-reports)
9. [Troubleshooting](#troubleshooting)

---

## Circulation Overview

### What is Circulation?

The movement of items in and out of the library:
- **Checkout**: Patron takes item home
- **Return**: Patron returns item to library
- **Renewal**: Patron extends checkout without returning
- **Hold**: Patron reserves item for future pickup
- **Fine**: Charge for overdue items or damage

### Item Eligibility for Checkout

**Items CAN be checked out**:
- Books, audiobooks, eBooks
- DVDs, CDs, music (if policy allows)
- Equipment (laptops, hotspots)
- Streaming media (digital lending)

**Items CANNOT be checked out**:
- Reference materials (encyclopedias, dictionaries)
- Special collections/archives
- Current periodicals
- Items marked "In-Library Use Only"
- Items with damaged barcodes

### Checkout Limits by Patron Type

| Patron Type | Max Items | Max Duration | Renewals Allowed |
|------------|-----------|--------------|------------------|
| Adult | 50 items | 28 days | 3x (if no hold) |
| Teen | 25 items | 21 days | 3x (if no hold) |
| Child | 15 items | 14 days | 1x |
| Student | 50 items | 28 days | 3x (if no hold) |
| Guest | 5 items | 7 days | 0x |

---

## Checkout Process

### Standard Checkout (Barcode Scanning)

**Fastest Method** (under 1 minute):

1. **Navigation**: Click **Circulation** > **New Checkout**

2. **Scan patron barcode**:
   - Patron provides library card or ID
   - Use barcode scanner (library card or license)
   - Or manually enter patron ID/name

3. **Scan item barcode**:
   - Use barcode scanner on item
   - Or manually enter ISBN/catalog number

4. **Review checkout**:
   - Item title appears
   - Due date displays (usually 28 days)
   - Checkout limit verified (no over-limit)

5. **Confirm checkout**:
   - Click **"Checkout"** button
   - OR press Enter
   - OR tap **"Checkout"** on touch screen

6. **Receipt**:
   - **Prints automatically** at desk printer
   - OR email option
   - Shows item, due date, fines

7. **Item ready for patron**

**Tips for Speed**:
- Use barcode scanners (fastest)
- Train hand-eye coordination on scanner location
- Keep scanner cable clear
- Don't hit Enter until barcode scanned
- Use **Ctrl+K** keyboard shortcut for new checkout

### Manual Checkout (No Barcode)

When barcode damaged, lost, or unreadable:

1. Click **Circulation** > **New Checkout**
2. Click **"Manual Entry"** option
3. Enter patron info:
   - Library card number OR
   - Last name + first name OR
   - Phone number
4. Click **"Find Patron"** button
5. Select correct patron from results
6. Enter item information:
   - Title (or partial title)
   - Author (helps narrow results)
   - ISBN if known
7. Click **"Find Item"**
8. Select from results
9. Click **"Checkout"**

**Manual Checkout Speed**: 3-5 minutes (slower than barcode)

**When to Use**:
- Damaged or missing barcode (ask patron before)
- Item donated without barcode
- Rare books without barcodes
- Special collections

### Managing Simultaneous Checkouts

For patron checking out multiple items (faster method):

1. Scan patron barcode **ONCE** at beginning
2. Scan items **one at a time**
3. After each item scan, system shows item + due date
4. Review information
5. Press Enter or click OK to confirm each
6. After last item, select **"Finish Checkout"**
7. **Single receipt** prints with all items

**Batch Checkout Screen** shows:
```
Patron: John Smith (Card #2024001234)
Items:
- The Hobbit (Due: Feb 18, 2026) [OK]
- Python Programming (Due: Feb 18, 2026) [OK]
- Biology 101 DVD (Due: Feb 04, 2026 - shorter) [OK]

Print Receipt | Email Receipt | Cancel
```

### Checkout Restrictions and Blocks

**System checks before allowing checkout**:

1. **Checkout limit** - patron not over max items
   - If over limit: Shows warning, offers to cancel renewal
   - Patron can usually renew instead of checking out new

2. **Account suspension** - patron not suspended
   - If suspended: Shows reason, cannot proceed
   - Must unsuspend account first

3. **Fine balance** - some libraries block checkouts at high fines
   - If blocked: Shows balance, offers payment option
   - Patron can pay now or later

4. **Item availability** - item not already checked out
   - System prevents double-checkout

5. **Hold priority** - item not on hold for another patron
   - If on hold: System offers to place hold instead
   - Cannot checkout if held by another patron

**If checkout is blocked**:
- Message explains reason
- Shows options to resolve
- Supervisor can override certain restrictions
- Document why override was necessary

---

## Return Process

### Standard Return (Barcode Scanning)

**Fastest Method** (under 30 seconds):

1. **Navigation**: Click **Circulation** > **Process Return**

2. **Scan item barcode**:
   - Use barcode scanner on returned item
   - Or enter barcode manually

3. **Review return**:
   - Item title appears
   - Checkout date shown
   - Due date shown
   - Fine status shown (if overdue)

4. **Confirm return**:
   - Click **"Return Item"** button
   - OR press Enter
   - System processes return

5. **Check fine status**:
   - Green: No fine (on-time return)
   - Yellow: Fine pending (overdue by 1-7 days)
   - Red: High fine (very overdue)

6. **Receipt**:
   - Prints showing item accepted
   - Shows any fines due
   - Provides total owed

7. **Item returned and processed**

### Batch Returns

Multiple items at once:

1. Click **Circulation** > **Process Return**
2. Use mode **"Batch Return"**
3. Scan items **one by one**
4. After each scan:
   - Item adds to return list
   - Due date and any fines shown
5. Continue scanning all items
6. Click **"Finish Return"**
7. **Single receipt** shows all items + total fines

**Batch Return Screen** shows:
```
Items Returned:
- The Hobbit (Due: Feb 18 - ON TIME) No fine
- Python Programming (Due: Feb 18 - ON TIME) No fine
- Biology 101 DVD (Due: Feb 04 - 17 DAYS LATE) $5.00 fine

Total Fine Due: $5.00
[Record Fines] [Print Receipt]
```

### Damage Assessment

If item returned in damaged condition:

1. Assess damage:
   - **Minor**: Bent corner, light wear (still acceptable)
   - **Moderate**: Water damage, torn pages (may charge fine)
   - **Severe**: Broken spine, large stains (charge replacement cost)

2. If damage noted:
   - Click **"Item Damage"** option during return
   - Select damage type from list
   - Take photo if available
   - Add note explaining damage

3. Charge patron:
   - **Minor damage**: Usually no charge
   - **Moderate damage**: $5-15 replacement cost (library policy)
   - **Severe damage**: Full replacement cost
   - Option: Patron replaces item instead

4. Document in system:
   - Damage logged to patron account
   - Item status changed (may need repair)
   - Supervisor notified of expensive damage

### Return Without Barcode

If item's barcode damaged, lost, or unreadable:

1. Click **Circulation** > **Process Return**
2. Click **"Manual Entry"** option
3. Enter item info:
   - Title
   - Author
   - ISBN if available
4. Click **"Find Item"**
5. Select from results
6. Confirm item details match
7. Click **"Return Item"**

---

## Renewal Process

### Renew at Checkout (Most Common)

Patron wants to renew before coming to library:

1. **Online (Patron Self-Service)**:
   - Patron logs into their account
   - Clicks "Renew" button next to item
   - System renews immediately
   - Confirmation email sent

2. **Phone** (Staff-assisted):
   - Patron calls library (555) 123-4567
   - Provides library card number
   - Requests renewal
   - Staff member renews in system
   - Confirmation details provided

3. **At Desk** (Before checkout due date):
   - Patron brings item to desk
   - Staff member scans item
   - System shows renewal option
   - Click **"Renew"** button
   - New due date assigned
   - Receipt printed

### Renewal Eligibility

**Item CAN be renewed if**:
- No hold placed by another patron
- Not damaged
- Patron not suspended
- Patron hasn't reached renewal limit (usually 3 times)

**Item CANNOT be renewed if**:
- Hold placed by another patron
- Item marked for specific program
- Patron suspended or blocked
- Renewal limit reached

**If renewal blocked**:
- System explains reason
- Offers alternative (place hold when returned)
- Supervisor can override in some cases

### Renew Multiple Items

Patron wants to renew several items:

1. Open patron account
2. Scroll to "Current Checkouts"
3. Select multiple items (checkboxes)
4. Click **"Renew All"** button
5. System processes renewals
6. Shows:
   - Which items renewed successfully
   - Which renewals were blocked (with reasons)
   - New due dates for successful renewals
7. Print or email receipt

### View Renewal Status

For patron wondering if renewal went through:

1. Open patron account in system
2. Click **"Current Checkouts"** tab
3. Look for column "Renewals Used"
4. Shows "2 of 3" (meaning 2 renewals already used, 1 remaining)
5. Click item for details

---

## Hold Management

### Place a Hold (Staff-Initiated)

When patron requests item currently checked out:

1. **Navigation**: Click **Catalog** > **Search Catalog**
2. **Find the item**:
   - Enter title or author
   - Click search
   - Click item title
3. **View item details**:
   - Shows current checkout status
   - Shows hold queue if any
4. **Place hold**:
   - Scroll to **"Place Hold"** section
   - Click **"Place Hold for Patron"**
5. **Enter patron info**:
   - Select from list (type to search)
   - OR type patron name/ID
6. **Set hold parameters**:
   - Pickup location (usually your branch)
   - Hold priority (normal/high)
   - Add special notes if needed
7. **Click "Place Hold"**
8. **Confirmation**:
   - Shows hold number
   - Shows position in queue
   - Estimated availability date
   - Send notification to patron (email/SMS/phone)

### Hold Queue Status

After hold placed, shows:

| Status | Color | Meaning | Action |
|--------|-------|---------|--------|
| **Waiting** | Yellow | Item checked out, in queue | Wait for return |
| **Ready** | Green | Item available, ready for pickup | Call patron to pick up |
| **Expired** | Gray | Patron didn't pick up within 7 days | Release hold, may notify patron |
| **Fulfilled** | Blue | Patron picked up item | Hold complete |
| **Cancelled** | Red | Hold was cancelled | None |

### Notify Patron When Hold Ready

When item becomes available:

1. System **automatically sends notification**:
   - Email (most common)
   - SMS text message
   - Phone call (if enabled)

2. Notification includes:
   - Item title
   - Pickup location and hours
   - Hold number
   - Days until expiration (usually 7)

3. If notification fails (bounced email):
   - Staff should call patron
   - Update contact info if necessary

### Patron Pickup Process

When patron comes to pick up held item:

1. **Check hold** in system:
   - Click **Circulation** > **Find Hold**
   - Enter hold number or patron name
   - Verify item available

2. **Verify patron identity**:
   - Ask for ID or library card
   - Confirm patron name matches

3. **Retrieve item**:
   - Usually stored behind desk
   - Check location if not immediately found

4. **Process checkout**:
   - Scan item barcode
   - Item checks out to patron
   - Due date assigned (usually 28 days)
   - Hold automatically marked "Fulfilled"

5. **Provide item to patron**:
   - Give item to patron
   - Provide receipt
   - Explain due date and renewal policy

### Cancel or Modify Hold

If patron wants to cancel or change hold:

1. Open patron account
2. Click **"Active Holds"** tab
3. Find hold to modify
4. Options:
   - **Cancel Hold**: Remove from queue
   - **Modify Priority**: Change to urgent if needed
   - **Change Pickup Location**: Redirect to different branch
5. Click action
6. Confirm
7. Notification sent to patron if appropriate

---

## Fine Management

### How Fines are Calculated

**Overdue Fines** (most common):
- Amount: $0.25 per day per item (configurable)
- Example: Item 5 days overdue = $1.25 fine
- Maximum cap: Usually $10 per item
- Continues accruing until item returned

**Damage Fines**:
- Minor: $0-5 (library discretion)
- Moderate: $10-25 (depends on item)
- Severe: Replacement cost ($20-100+)

**Lost Item Fines**:
- Replacement cost + processing fee ($5-10)
- Applied after 60-90 days overdue with no return

### Viewing Fine Details

For individual patron:

1. Open patron account
2. Click **"Fines"** tab
3. Shows:
   - Item title
   - Checkout/due dates
   - Days overdue
   - Fine amount
   - Date assessed
   - Payment status

For patron needing to pay:

1. Click **"Pay Fines"** button
2. Options:
   - **Online payment**: Credit/debit card
   - **In-person payment**: Cash/check/card at desk
   - **Payment plan**: For large fines (>$50)
   - **Dispute fine**: For claimed errors

### Recording Fine Payment

When patron pays fine in person:

1. **Navigation**: Click **Circulation** > **Record Payment**
2. **Enter patron info**:
   - Scan card or enter name
   - Click "Find Patron"
3. **Payment details**:
   - Shows total owed
   - Shows individual fines
4. **Payment method**:
   - Select: Cash / Check / Card / Other
5. **Amount received**:
   - Enter amount paid
   - System calculates change
6. **Click "Record Payment"**
7. **Receipt**:
   - Prints payment confirmation
   - Shows remaining balance if any
   - Thank you message

### Waiving Fines

Sometimes fines are waived due to:
- System error
- Exceptional circumstances
- Patron disputes

**To waive fine**:

1. Open patron account
2. Click **"Fines"** tab
3. Click on specific fine line
4. Click **"Dispute"** or **"Waive"** button
5. Enter reason (required):
   - "System error" OR
   - "Item returned on time but shows overdue" OR
   - "Patron hardship" OR
   - "Staff error"
6. Select **"Waive Fine"** option
7. Click "Confirm"
8. Fine removed from patron balance
9. **Documentation**: Transaction logged with staff member and reason

**Note**: Usually requires supervisor approval for fines over $10

### Fine Forgiveness Program

Library may have policies for automatic fine forgiveness:

**Common policies**:
- Fines forgiven if item returned within 7 days of due date
- Fines capped at 30-60 days of charges
- Fines forgiven for first-time offenders
- Fines reduced for patrons with good history

**Check fine policy**:
1. Click **Admin** > **Settings**
2. Click **"Circulation Policy"**
3. Review "Fine Calculation" section
4. Shows automatic forgiveness rules

---

## Overdue Procedures

### Daily Overdue Processing

Staff should regularly check for overdue items:

1. **Navigation**: Click **Circulation** > **Overdue Reports**
2. **View overdue items** (sorted by days overdue):
   - 1-7 days overdue
   - 8-14 days overdue
   - 15-30 days overdue
   - 30+ days overdue

3. **System automatically**:
   - Calculates fines
   - Updates fine amounts daily
   - Sends reminder emails (if enabled)

### Overdue Reminder Notifications

System can automatically notify patrons:

**Timing**:
- 1 day overdue: Optional first notice
- 7 days overdue: Automatic email/SMS
- 14 days overdue: Second notice
- 30 days overdue: Final notice + threat of suspension

**Configuration** (Admin only):
1. Click **Admin** > **Settings** > **Notifications**
2. Configure timing and messaging
3. Select communication channels
4. Set escalation rules

### Manual Outreach

For patrons who don't respond to automatic notifications:

1. **Call patron**:
   - Use phone in system record
   - Explain item overdue
   - Offer to renew if possible
   - Mention fines accumulating

2. **Send email**:
   - From patron account: Click "Send Message"
   - Compose message explaining situation
   - Offer payment options
   - Offer to accept item drop-off

3. **Send letter** (for very overdue items):
   - Generate letter from system
   - Mail to patron address
   - Document attempt

### Processing Returned Overdue Items

When overdue item finally returns:

1. **Process return normally**:
   - Scan item barcode
   - System calculates fine
   - Shows amount due

2. **Record fine**:
   - Fine automatically added to patron account
   - Click "Record Fine"
   - Email receipt to patron

3. **Follow up on payment**:
   - If patron still in library: Request payment
   - If patron gone: Email invoice
   - Provide payment options

### Item Write-Off (Lost Item)

If item never returned and too much time passed:

1. **Typically after 90+ days overdue**:
   - Item unlikely to be returned
   - Fine collected or charged
   - Item removed from circulation

2. **Mark item as "Lost"**:
   - Click **Catalog** > **Find Item**
   - Click item
   - Change status to "Lost"
   - Add date and reason

3. **Charge patron replacement cost**:
   - Click **Circulation** > **Record Payment**
   - Enter patron info
   - Add "Lost Item" charge
   - Full replacement cost due
   - Supervisor approval required for charges over $100

---

## Circulation Reports

### Generate Circulation Reports

1. **Navigation**: Click **Reports** > **Circulation**
2. **Choose report type**:
   - Daily Activity (today's checkouts/returns)
   - Weekly Summary (last 7 days)
   - Monthly Report (last 30 days)
   - Custom Range (pick any dates)

3. **Select filters**:
   - Patron type (Adult/Teen/Child)
   - Item type (Books/DVDs/etc)
   - Circulation action (Checkout/Return/Renewal)
   - Staff member (who processed)

4. **View report**:
   - On screen preview
   - Export to Excel
   - Export to PDF
   - Email report

### Reports Available

| Report | Shows | Use For |
|--------|-------|---------|
| Daily Activity | Today's transactions | End-of-shift reconciliation |
| Overdue Summary | All overdue items | Sending notices |
| Fine Report | Uncollected fines | Revenue tracking |
| Item Popularity | Most checked-out items | Collection development |
| Patron Stats | Patron demographics | Usage patterns |
| Staff Performance | Transaction counts | Performance reviews |

---

## Troubleshooting

### Common Circulation Issues

**Problem: Barcode won't scan**

**Solutions**:
1. Try scanning again (aim at different angle)
2. Clean barcode with dry cloth
3. Try manual entry if barcode damaged
4. Contact IT if scanner not responding
5. Use backup scanner if available

---

**Problem: "Patron over checkout limit" error**

**Solutions**:
1. Check current checkouts (may already have 50 items)
2. Ask if patron wants to renew instead of checkout
3. Supervisor can override if patron needs more items
4. Suggest patron return items before checking out new ones

---

**Problem: Hold not showing as ready even though item returned**

**Solutions**:
1. Refresh screen or log out/in
2. Check if item still processing (give 2-3 minutes)
3. Check if multiple holds placed (item may go to first hold)
4. Check item status (may be marked damaged)
5. Manually trigger notification to patron

---

**Problem: Fine amount seems wrong**

**Solutions**:
1. Check due date (verify in checkout history)
2. Count days overdue correctly (include due date?)
3. Check if item was renewed (reset due date)
4. Verify fine rate (varies by library policy)
5. Check for fine cap (may not charge beyond maximum)
6. Escalate to supervisor if customer questions charge

---

**Problem: Can't process return - says item not on record**

**Solutions**:
1. Check barcode for damage/dirt (clean and rescan)
2. Verify barcode belongs to library (different systems exist)
3. Try manual entry (type ISBN if known)
4. Check if item is from donation pile (not in system yet)
5. Ask patron where they got item (may be from different library)
6. Create item record if it's a donation

---

**Problem: "Patron account suspended" message during checkout**

**Solutions**:
1. Check account status (why is it suspended?)
2. Verify patron identity (correct patron?)
3. Ask patron about fines/damaged items
4. Offer to unsuspend if issue resolved
5. If not resolved: Explain policy and refer to supervisor

---

## Quick Reference: Keyboard Shortcuts

| Action | Shortcut |
|--------|----------|
| New Checkout | Ctrl+K |
| New Return | Ctrl+R |
| Place Hold | Ctrl+H |
| Record Payment | Ctrl+P |
| Overdue Report | Ctrl+O |
| Print Receipt | Ctrl+Shift+P |

---

## Best Practices

### Safety and Security
- **Never leave workstation logged in** - Always lock or logout
- **Verify patron identity** before processing sensitive transactions
- **Don't share access codes** - Each staff member has unique login
- **Report suspicious activity** - Unusual patterns or multiple failed attempts

### Patron Experience
- **Smile and greet** - Checkout is often first/last impression
- **Explain due dates** - Many patrons forget
- **Mention renewals** - Help patrons understand renewal options
- **Handle disputes professionally** - Even if patron is clearly wrong
- **Offer alternatives** - If item not available, suggest hold

### Data Quality
- **Verify patron info** - Correct spelling prevents issues
- **Note unusual circumstances** - Helps other staff understand
- **Use damage codes** - Ensures consistent assessment
- **Document overrides** - Supervisor approval for all exceptions

---

**Version**: 1.0.0
**Last Updated**: January 21, 2026
**Status**: Ready for Staff

For related guides, see:
- PATRON_MANAGEMENT_GUIDE.md (patron accounts)
- CATALOG_MANAGEMENT_GUIDE.md (item information)
- STAFF_QUICK_START.md (quick overview)
