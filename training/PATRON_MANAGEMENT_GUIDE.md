# LSC Library System - Patron Management Guide

**Read time: 15 minutes**

Complete guide to managing patron accounts, profiles, and account status in the Little Schitt Creek Library system.

---

## Table of Contents
1. [Patron Account Basics](#patron-account-basics)
2. [Viewing Patron Accounts](#viewing-patron-accounts)
3. [Creating New Patrons](#creating-new-patrons)
4. [Editing Patron Information](#editing-patron-information)
5. [Account Status Management](#account-status-management)
6. [Viewing Patron History](#viewing-patron-history)
7. [Special Patron Types](#special-patron-types)
8. [Troubleshooting](#troubleshooting)

---

## Patron Account Basics

### Account Information Stored
Each patron account includes:

**Required Information**:
- Full name (first and last)
- Email address
- Phone number
- Current address
- Patron type

**Optional Information**:
- Birth date
- Employment information
- Emergency contact
- Preferences (notification method, language)
- Reading interests

**System-Generated**:
- Library card number (unique)
- Account creation date
- Last activity date
- Account status
- Fine balance

### Patron Types

| Type | Description | Restrictions | Checkout Limit |
|------|-------------|--------------|-----------------|
| **Adult** | Age 18+ | None | 50 items |
| **Teen** | Age 13-17 | None | 25 items |
| **Child** | Age 6-12 | Parent co-signer may be required | 15 items |
| **Student** | College/university | Institutional ID required | 50 items |
| **Organizational** | Schools/businesses | Special terms may apply | Custom |

---

## Viewing Patron Accounts

### Method 1: Basic Search

1. **Navigation**: Click **Patrons** > **Search Patrons**
2. **Search Options** (fill at least one):
   - Last name (try surname like "Smith")
   - First name
   - Library card number
   - Phone number
   - Email address
3. **Click Search**
4. **Results appear** in list format
5. **Click patron name** to view full account

**Search Tips**:
- Search is case-insensitive
- Partial name matches work ("smit" finds "smith", "smith", "smythe")
- Spaces in names are optional
- Phone search requires 10-digit format (555) 123-4567
- Email search finds exact match only

### Method 2: Advanced Search

1. **Navigation**: Click **Patrons** > **Advanced Search**
2. **Filter by**:
   - Patron type (Adult/Teen/Child/Student)
   - Account status (Active/Inactive/Suspended)
   - Join date range
   - Last activity
   - Library branch
   - Fine balance range
3. **Refine results** further by combining filters
4. **Click Search**
5. **Export results** if needed (CSV, Excel, PDF)

### Method 3: Recent Patrons

1. **Navigation**: Click **Patrons** > **Recent Patrons**
2. Shows last 20 patrons accessed at this workstation
3. Click to quickly re-open a patron account
4. Useful for repeat customers

---

## Viewing Complete Patron Account

### Account Overview Tab

**Left Panel - Contact Information**:
```
Name: John Smith
Card #: 2024001234
Status: Active (green indicator)
Join Date: January 15, 2024
Last Activity: January 20, 2026
```

**Right Panel - Quick Actions**:
- Edit Account
- Lock Account (if suspended)
- Send Message
- View Fine History

### Current Activity Section

Shows **Active Checkouts**:
- Item title
- Due date (color-coded: green=ok, yellow=due soon, red=overdue)
- Renewal button (if available)
- Return button (staff only)

Shows **Active Holds**:
- Item requested
- Hold date placed
- Position in queue
- Expected availability date

### Fine Balance Section

- Current total owed
- Individual fines with dates
- Payment history (recent 10)
- Payment options (online, in-person, phone)

### Reading History Tab

- Complete checkout history (newest first)
- Item title, author, checkout/return dates
- Ability to hide items (patron privacy)
- Search within history
- Export reading list

### Account Settings Tab

- Email preferences
- Notification method
- Language preference
- Privacy settings
- Communication history

---

## Creating New Patrons

### Step-by-Step: New Adult Patron

1. **Navigation**: Click **Patrons** > **New Patron**
2. **Select Patron Type**: Click "Adult"

**Fill Required Fields** (marked with red *):

3. **Name**:
   - First name: John
   - Last name: Smith
   - Middle name: (optional) David

4. **Contact Information**:
   - Email: john.smith@example.com
   - Phone: (555) 123-4567

5. **Address**:
   - Street: 123 Main Street
   - City: Schittville
   - State: NY
   - ZIP: 12345
   - Country: USA (default)

6. **Additional Information** (optional):
   - Birth date: 1980-05-15
   - Occupation: Software Engineer
   - Library card note: "Prefers email notifications"

7. **Preferences**:
   - Notification method: Email (Email/SMS/Phone)
   - Language: English (English/Spanish/French)
   - Allow reading history storage: Yes/No

8. **Click "Create Patron"**
9. System generates library card number
10. **Print confirmation** or **email to patron**

### Creating Teen/Child Patrons

**Additional Steps**:

1. Select patron type "Teen" or "Child"
2. If child, choose parent/guardian relationship
3. If child, enter parent/guardian contact info
4. Select from existing parent or create new account for parent
5. Parent account will show linked child accounts
6. Child accounts inherit some parent permissions

### Creating Student Patrons

**Additional Steps**:

1. Select patron type "Student"
2. Enter institution name
3. Enter student ID (for verification)
4. Enter graduation date
5. System validates against institution database (if available)

### Bulk Patron Import

For adding multiple patrons at once (e.g., school registration):

1. **Navigation**: Click **Patrons** > **Bulk Import**
2. **Prepare CSV file** with columns:
   - first_name, last_name, email, phone, street, city, state, zip, patron_type
3. **Upload file**
4. **System validates** data quality
5. **Review** preview of imports
6. **Confirm import**
7. **Download report** of successful/failed imports

**Validation Rules**:
- Email must be valid format
- Phone must be 10+ digits
- Address must have city and state
- Names required (no blanks)
- Patron type must be valid

---

## Editing Patron Information

### Quick Edit (30 seconds)

1. **Open patron account**
2. **Hover over field** you want to edit
3. **Click pencil icon**
4. **Type new value**
5. **Press Tab or Enter**
6. **Automatically saved**

**Editable Fields**:
- Phone number
- Email
- Address (all fields)
- Notification preference
- Occupation
- Notes

### Full Edit (Account Settings)

1. **Open patron account**
2. **Click "Edit Account" button**
3. **Full edit form opens** with all fields
4. **Make changes** as needed
5. **Scroll to bottom**
6. **Click "Save Changes"**
7. **Confirmation message** appears

### Change Patron Type

If patron should be reclassified (e.g., child becomes teen):

1. **Open patron account**
2. Click "Edit Account"
3. Scroll to "Patron Type" section
4. **Select new type** from dropdown
5. **Follow any additional steps** (e.g., for child-to-adult, remove parent link)
6. Click "Save Changes"
7. **System logs the change** with date and staff member

**Restrictions**:
- Cannot downgrade adult to child without approval
- Student patrons auto-convert to adult when graduation date passes
- Type changes appear in patron history audit trail

---

## Account Status Management

### Account Status States

| Status | Color | Meaning | Can Check Out? |
|--------|-------|---------|-----------------|
| **Active** | Green | Normal, in good standing | Yes |
| **Inactive** | Gray | No activity for 2+ years | No - contact first |
| **Suspended** | Red | Unpaid fines or policy violation | No |
| **Restricted** | Orange | Limited permissions (e.g., children's only) | Yes - limited |
| **Pending** | Yellow | Awaiting email verification | No - until verified |

### Temporarily Locking an Account

When patron requests (e.g., lost card, preventing unauthorized use):

1. **Open patron account**
2. Click **"Lock Account"** button (top right)
3. Confirm action
4. Account shows **locked indicator**
5. **Cannot check out items** while locked
6. **Fines still accrue** on overdue items

**Unlock procedure** (patron must request):
1. Patron calls library or visits in person
2. Verify identity
3. Return for any lost items
4. **Open account**
5. Click **"Unlock Account"**
6. Account immediately active again

### Suspending an Account

When patron has unresolved issues:

**Reasons for Suspension**:
- Unpaid fines over $50
- Damaged items not replaced
- Policy violation (harassment, restricted materials for minors)
- Bounced payment

**How to Suspend**:

1. **Open patron account**
2. Click **"Account Status"** dropdown
3. Select **"Suspended"**
4. **Enter reason** (required)
5. **Set duration**:
   - Until paid (for fines)
   - Until [date] (for temporary suspension)
   - Indefinite (for serious violations)
6. **Add note for staff** explaining situation
7. Click **"Save"**

**Patron Notification**:
- System automatically emails patron
- Includes reason and resolution steps
- Provides contact info for appeals

**Lifting Suspension**:

1. Open account
2. Verify **issue is resolved** (fines paid, items returned, etc.)
3. Click **"Unsuspend Account"**
4. Select "Active" status
5. Click **"Save"**
6. Automatic email confirmation to patron

---

## Viewing Patron History

### Activity Timeline

Click **"History"** tab in patron account:

Shows all patron interactions chronologically (newest first):

```
Jan 20, 2:30 PM - Item returned (Checkout #004521)
Jan 18, 10:15 AM - New hold placed (The Great Gatsby)
Jan 15, 4:45 PM - Fine paid ($5.00)
Jan 10, 6:20 PM - Item checked out (The Hobbit)
```

Each entry shows:
- Date and time
- Action type
- Item involved (if applicable)
- Staff member who processed (if applicable)

**Filter by date range**:
1. Click **"Date Range"** filter
2. Select start and end dates
3. Results update automatically

### Patron Communication Log

1. **Open patron account**
2. Click **"Communications"** tab
3. Shows all emails/SMS sent to patron
4. Shows message content, date, status (delivered/failed/bounced)
5. Useful for confirming patron received messages

### Checkout History (Reading History)

1. Open patron account
2. Click **"Reading History"** tab
3. Shows **every item patron has checked out**
4. Sorted by most recent first
5. Shows checkout date, return date, item details

**Privacy Features**:
- Patron can **mark items as hidden** from own history
- Hidden items don't display in reading history
- Useful for sensitive topics
- Staff can still see full history with note that item is hidden

### Edit History (Audit Trail)

1. Open patron account
2. Click **"Account Changes"** tab
3. Shows every edit to patron account
4. Includes:
   - What was changed
   - Old value and new value
   - Who made the change (staff member)
   - When it was changed
5. Use for investigating discrepancies

---

## Special Patron Types

### Library Card Transfers

When family moves and wants to retain card number:

1. Open original patron account
2. Click **"Card Transfers"** tab
3. Click **"Request Transfer"**
4. Select date of transfer
5. Send authorization to patron
6. Patron confirms via email
7. Click **"Confirm Transfer"**

### Corporate/Organizational Patrons

Setup for schools, businesses, non-profits:

1. Click **Patrons** > **New Patron**
2. Select **"Organization"** type
3. Enter organization name (required)
4. Enter organization contact (required)
5. Assign **primary contact person**
6. Set **checkout limits** (usually higher)
7. May require **special agreements** (handled by management)

### Temporary Patrons

For guests, visitors, international patrons without permanent address:

1. Select **"Guest"** patron type
2. Enter name, email, phone only
3. Set **expiration date** (usually 30 days)
4. Account auto-deactivates after expiration
5. Patrons can upgrade to permanent

### Household Accounts (Family Plans)

Link related patrons (family members):

1. Create first patron normally
2. Open patron account
3. Click **"Family"** tab
4. Click **"Add Family Member"**
5. Select existing patron or create new
6. Confirm relationship
7. Can share:
   - Wishlist
   - Fine payment
   - Hold notifications
   - Dashboard view

---

## Troubleshooting

### Common Patron Account Issues

**Problem: Patron says they don't have a library card number**

**Solution**:
1. Search patron account by name/phone
2. If found: Check if card ever issued (may be pending email verification)
3. If not found: Create new patron account
4. If card number exists: Email/print card number to patron
5. Can issue replacement physical card from office supplies

---

**Problem: Can't find patron in system despite searching**

**Solution**:
1. Try searching by different name variation (nickname vs. legal name)
2. Search by **phone number** (more reliable)
3. Check if account status is **"Inactive"**
4. Try **Advanced Search** with filters
5. Search by **email address** exactly as provided
6. If still not found: Check with supervisor (may be in different library branch system)

---

**Problem: Patron account locked, but they didn't request it**

**Solution**:
1. Check **Account Changes** tab for who locked it and why
2. Review recent **communications log**
3. If locked in error: Immediately unlock account
4. Apologize and offer any courtesy (waived late fees)
5. Document the incident

---

**Problem: Patron says they're getting notifications they didn't request**

**Solution**:
1. Open patron account
2. Check **notification preferences** settings
3. Verify email/phone on file (patron may have given wrong number)
4. Check **"Communication"** tab to see what was sent
5. If email bounced: Verify correct address and resend
6. If SMS bounced: Verify correct phone number
7. Change preference and confirm with patron

---

**Problem: Child patron account status needs to change**

**Solution**:
1. Open child account
2. Check parent account link
3. If changing to teen: Update patron type, remove parent link (optional)
4. If child aging out: Convert to adult patron type
5. Parent account retains history of linked children
6. Update all related restrictions

---

**Problem: Patron's email invalid, but payment was sent to email**

**Solution**:
1. Update patron's email to correct address immediately
2. Resend payment confirmation email
3. Check payment status in **Fine History**
4. Verify payment cleared (may take 1-3 business days)
5. Call patron if payment urgent

---

## Best Practices

### Data Quality

- **Verify information before creating account**: Check ID for address/birth date
- **Use consistent formatting**: (555) 123-4567 not 555-123-4567
- **Correct capitalization**: "Smith" not "smith"
- **Update outdated info**: Ask patron to verify address at checkout
- **Document everything**: Use notes field for special circumstances

### Patron Privacy

- **Never share information** with non-library staff
- **Don't print reading history** for others
- **Assume confidentiality** when discussing patrons
- **Respect hidden reading history items**
- **Ask permission** before sharing any contact info

### Customer Service

- **Always verify identity** before discussing account
- **Apologize for system errors** - never blame patron
- **Offer alternatives** when unable to resolve issue
- **Document all interactions** in communication log
- **Follow up** if promised to do something for patron

---

## Quick Reference: Common Searches

```
Find by last name: Type "Smith" in Last Name field
Find by library card: Type "2024001234" in Card # field
Find all adults in state: Advanced Search, select Adult patron type
Find inactive patrons: Advanced Search, filter "No activity" past 2 years
Find patrons with fines: Advanced Search, filter "Fine balance" greater than $0.01
```

---

**Version**: 1.0.0
**Last Updated**: January 21, 2026
**Status**: Ready for Staff

For related guides, see:
- CIRCULATION_GUIDE.md (for checkout/return process)
- STAFF_QUICK_START.md (for quick overview)
- ADMIN_GUIDE.md (for patron bulk operations)
