# LSC Library System - Administrator Guide

**Read time: 30 minutes**

Complete guide for administrative functions: staff management, permissions, reporting, board management, financial tracking, and acquisitions in the Little Schitt Creek Library system.

---

## Table Of Contents
1. [Admin Overview](#admin-overview)
2. [User Management](#user-management)
3. [Permission Management](#permission-management)
4. [Reporting and Analytics](#reporting-and-analytics)
5. [Board Management](#board-management)
6. [Financial Tracking](#financial-tracking)
7. [Acquisition Management](#acquisition-management)
8. [OverDrive Operations and Notifications](#overdrive-operations-and-notifications)
9. [System Settings](#system-settings)
10. [Backup and Recovery](#backup-and-recovery)

---

## Admin Overview

### Who Can Access Admin Functions?

**Admin Roles**:
- **System Admin**: Full access to all functions
- **Library Director**: Management functions (board, financial, staff)
- **Department Head**: Staff and reporting for their department
- **Acquisitions Manager**: Catalog and vendor management

**Access Levels**:
- Patron: No admin access
- Staff: Limited admin (circulation reports only)
- Admin: Full access to all admin functions

### Admin Dashboard

Main entry point for administrative work:

1. **Navigation**: Click **Admin** (appears only for admin users)
2. **Dashboard shows**:
   - System health status
   - Critical alerts
   - Staff on duty today
   - Open issues/tasks
   - Financial summary
   - Recent activity

3. **Quick action buttons**:
   - Create new staff user
   - Add new patron
   - View reports
   - Access settings
   - View audit logs

---

## User Management

### Creating Staff Users

Add new library staff to system:

1. **Navigation**: Click **Admin** > **User Management** > **Create User**
2. **Select user type**:
   - Staff (circulation, patron management)
   - Admin (all functions)
   - Department Head (for staff)

3. **Enter staff information**:

**Required Fields**:
- First name
- Last name
- Email address
- Staff ID number (e.g., "ACC12345")

**Optional Fields**:
- Phone number
- Department
- Hire date
- Employment status (Full-time/Part-time/Temporary)
- Manager/Supervisor

4. **Assign role**:
   - Select from role list:
     - Circulation Staff
     - Reference Librarian
     - Children's Librarian
     - Teen Librarian
     - Collection Development Manager
     - Acquisitions Manager
     - Department Head
     - System Administrator

5. **Set permissions** (see Permission Management section)

6. **Temporary password**:
   - System generates temporary password
   - Email sent to staff member's address
   - Staff must change on first login

7. **Click "Create User"**

8. **Confirmation**:
   - Shows user ID
   - Shows temporary password (for reference)
   - Provides login instructions

### Editing Staff Users

Update staff member information:

1. Click **Admin** > **User Management** > **Staff Directory**
2. Search for staff member:
   - Click name to open profile
3. Click **"Edit Profile"**
4. Update fields as needed:
   - Contact information
   - Department
   - Status (active/on leave/terminated)
   - Role
   - Permissions
5. Click **"Save Changes"**
6. Confirmation appears

### Deactivating Staff Users

When staff leaves or goes on leave:

1. Open staff member profile
2. Click **"Deactivate Account"** button
3. Select reason:
   - Termination
   - Leave of absence
   - Retirement
   - Transfer to other location
4. Confirm action
5. **Deactivated user**:
   - Cannot log in
   - Cannot appear in active staff lists
   - Historical access remains visible
   - Can be reactivated later if needed

### Resetting Staff Passwords

If staff member forgets password:

1. Open staff member profile
2. Click **"Reset Password"**
3. System generates temporary password
4. Email sent to staff member
5. Staff member logs in with temporary password
6. System forces password change on first login

### Managing Password Policy

Configure password requirements for all staff:

1. Click **Admin** > **Settings** > **Security**
2. **Password Policy options**:
   - Minimum length (default 8 characters)
   - Require numbers (yes/no)
   - Require special characters (yes/no)
   - Expire passwords (every 90 days recommended)
   - Remember previous passwords (prevent reuse)
   - Failed login attempts before lockout (default 5)
   - Lockout duration (default 15 minutes)

3. Click **"Update Policy"**
4. Takes effect for new password changes immediately

### Staff Activity Monitoring

Track what staff members do in system:

1. Click **Admin** > **Audit Log**
2. Filter by:
   - Staff member name
   - Action type (login, data change, report run)
   - Date range
   - Module (circulation, patrons, catalog)

3. Results show:
   - Who did what
   - When it happened
   - What data changed
   - For data changes: before/after values

4. Export audit log for compliance/investigation

**Useful for**:
- Performance reviews
- Investigating discrepancies
- Compliance audits
- Training verification

---

## Permission Management

### Understanding Permissions

Permissions control what staff can do:

**Permission Structure**:
- Each module (Circulation, Patrons, Catalog, etc) has permissions
- Each permission has levels: View, Create, Edit, Delete

### Role-Based Permissions

**Circulation Staff Role**:

```bash
Circulation:
 View: Checkouts, Returns, Holds, Fines
 Create: Checkouts, Holds, Place Holds
 Edit: Patron fines (waive, adjust)
 Delete: None

Patrons:
 View: Patron accounts, Fines, Reading history
 Create: New patrons
 Edit: Patron information
 Delete: None

Catalog:
 View: Search catalog, View item details
 Create: None
 Edit: None
 Delete: None

Reports:
 View: Circulation reports only
 Create: Generate circulation reports

Admin:
 No access
```

**Reference Librarian Role**:

```bash
All Circulation Staff permissions PLUS:

Catalog:
 View: Full catalog access
 Create: Add items to catalog

Learning:
 View: Courses, lessons, programs
 Create: Create new programs
 Edit: Edit program content

Research:
 View: Databases, archives
 Access: All research tools
```

**Admin Role**:

```bash
ALL permissions at all levels
(Full system access)
```

### Custom Permission Assignment

Create custom role for specific needs:

1. Click **Admin** > **Permissions** > **Create Custom Role**
2. Enter role name:
   - E.g., "Part-time Circulation Assistant"
3. Select permissions:
   - Toggle ON/OFF for each permission
   - More granular: View/Create/Edit/Delete checkboxes
4. **Modules available**:
   - Circulation (checkout, return, renewal, holds)
   - Patrons (search, create, edit, view history)
   - Catalog (search, view, add items, edit, delete)
   - Reports (circulation, patron, acquisition, financial)
   - Learning (courses, programs, certificates)
   - Board Management (meeting management, voting, minutes)
   - Admin (user management, settings, audit logs)

5. Assign specific restrictions:
   - Examples:
     - "Can view all patrons, but only edit own branch's patrons"
     - "Can checkout items, but not process returns"
     - "Can view reports, but not export them"

6. Click **"Create Role"**
7. Can now assign to staff members

### Data Access Restrictions

Control what data staff can see:

**Examples**:

```bash
Branch-based: Staff can only see patrons from their branch
Department-based: Staff can only see materials in their department
Time-based: Interns can only access system 9-5, Mon-Fri
Item-type-based: Children's librarian can edit children's materials only
Patron-type-based: Staff only see adult patrons, not children
```

To set restrictions:

1. Open role settings
2. Click **"Data Restrictions"** tab
3. Set filters:
   - Branch (if multi-branch)
   - Department
   - Patron type
   - Material type
4. Save restrictions
5. Permissions now limited to filtered data

---

## Reporting and Analytics

### Available Reports

**Circulation Reports**:
- Daily activity (checkouts, returns today)
- Weekly summary (last 7 days)
- Monthly report (last 30 days)
- Item popularity (most checked out)
- Staff performance (transactions per staff member)
- Overdue summary (all overdue items)

**Patron Reports**:
- Patron demographics (age, type, join date)
- Active patrons (used library in last 90 days)
- Inactive patrons (no activity in 2+ years)
- Patron growth (new registrations over time)
- Reading habits (book checkout patterns)

**Financial Reports**:
- Fine revenue (total collected, by patron, by item type)
- Overdue trends (fines not yet paid)
- Payment methods (cash vs card, online vs in-person)
- Outstanding balances (total patron fines)
- Budget vs actual spending

**Acquisition Reports**:
- Purchased items (what was acquired, cost)
- Vendor performance (on-time delivery, quality)
- Budget utilization (spending vs budget)
- Collection development (new titles by category)
- Donation tracking

**Learning Reports**:
- Course enrollment
- Program attendance
- Certification completion
- Course effectiveness

### Running Reports

1. Click **Reports** in main menu
2. Select report category:
   - Circulation
   - Patrons
   - Financial
   - Acquisition
   - Learning
3. Choose specific report
4. **Set parameters**:
   - Date range
   - Filters (department, patron type, etc)
   - Sort order
5. Click **"Generate Report"**
6. Report displays on screen

### Report Options

**View**:
- On screen (preview)
- Print (formatted for paper)
- Email (sent to your inbox)
- Schedule (recurring)

**Export**:
- PDF (formatted, easy to read)
- Excel (spreadsheet, can edit)
- CSV (comma-separated, for import)

**Sharing**:
- Download report
- Email specific staff
- Make public link (limited access)
- Archive report (for historical records)

### Dashboard Analytics

Personal analytics dashboard:

1. Click **Admin** > **Dashboard**
2. Widgets show key metrics:
   - Checkouts today
   - Returns expected today
   - Overdue items
   - New patrons this week
   - Fines collected this month
   - Staff transactions

3. Customize dashboard:
   - Click **"Edit Dashboard"**
   - Add/remove widgets
   - Rearrange layout
   - Set time windows
   - Click **"Save"**

---

## Board Management

### Board Members

Manage library board roster:

1. Click **Admin** > **Board Management** > **Members**
2. View all board members:
   - Name, position, term dates
   - Contact information
   - Role (Chair, Treasurer, Secretary, Member)

3. **Add member**:
   - Click **"Add Member"**
   - Enter name, title, contact info
   - Select position/role
   - Set term dates
   - Click **"Add"**

4. **Edit member**:
   - Click member name
   - Update information
   - Save changes

5. **Remove member**:
   - Click **"Remove"**
   - Confirm (data retained for history)

### Meeting Management

Schedule and record board meetings:

1. Click **Admin** > **Board Management** > **Meetings**
2. **Schedule meeting**:
   - Click **"New Meeting"**
   - Date and time
   - Location (or virtual link)
   - Agenda items
   - Required attendees

3. **Pre-meeting**:
   - System sends reminders to board members
   - Attach documents/materials
   - Set agenda

4. **During meeting**:
   - Record attendance
   - Take minutes (record key decisions)
   - Record votes

5. **Post-meeting**:
   - Save minutes
   - Send to board members
   - Archive for records

### Minutes and Records

Record meeting decisions:

1. Open meeting record
2. Click **"Edit Minutes"**
3. Enter meeting notes:
   - Attendees
   - Agenda items discussed
   - Key decisions made
   - Action items (who, what, when)
   - Votes taken

4. Attach documents:
   - Click **"Attach File"**
   - Financial reports
   - Strategic plans
   - Correspondence

5. Click **"Save Minutes"**
6. Minutes retained for compliance/audit

### Board Voting

Record board votes on resolutions:

1. During meeting preparation:
   - Create resolution/proposal
   - Detailed description
   - Voting options (Yes/No/Abstain)

2. During meeting:
   - Present resolution
   - Record each member's vote
   - Click **"Record Vote"**

3. System shows:
   - Votes for/against/abstain
   - Pass/fail determination
   - Quorum requirements (if applicable)

4. Save vote record
5. Included in minutes automatically

---

## Financial Tracking

### Budget Management

Plan and track library budget:

1. Click **Admin** > **Financial** > **Budget**
2. **Create annual budget**:
   - Enter total budget amount
   - Allocate to categories:
     - Acquisitions (books, media)
     - Equipment (computers, furniture)
     - Staffing (salaries)
     - Facility (rent, utilities)
     - Programs (events, learning)
     - Technology (software, maintenance)

3. Set monthly allocation:
   - System divides annual by 12
   - Can adjust by month (higher spending in fall)

4. **Track spending**:
   - Purchase orders logged
   - Invoices recorded
   - Cumulative spending shown

5. **Monitor budget**:
   - Dashboard shows percent spent
   - Alerts when approaching limit
   - Monthly reconciliation report

### Revenue Tracking

Record fine payments and other revenue:

1. Click **Admin** > **Financial** > **Revenue**
2. **Fine collection**:
   - System automatically records fine payments
   - Shows by:
     - Day/week/month
     - Patron type
     - Item type
     - Payment method (cash, card, online)

3. **Other revenue sources** (if applicable):
   - Grants/donations
   - Facility rentals
   - Program fees
   - Overdue item replacements

4. Reports show:
   - Total revenue by source
   - Trends over time
   - Revenue vs budget
   - Payment method breakdown

### Accounts Payable

Track payments to vendors:

1. Click **Admin** > **Financial** > **Accounts Payable**
2. **Record purchase order**:
   - Vendor name
   - Items ordered
   - Quantity, unit price
   - Total amount
   - Expected delivery date

3. **Track delivery**:
   - Mark items received
   - Compare to purchase order
   - Record any discrepancies

4. **Process invoice**:
   - Enter invoice number, date, amount
   - Match to purchase order
   - Approve for payment

5. **Record payment**:
   - Payment method (check, ACH, card)
   - Date paid
   - Reference number

### Financial Reports

Generate financial summary reports:

1. Click **Reports** > **Financial**
2. Available reports:
   - **Revenue Summary**: Total fines collected, by time period
   - **Expense Summary**: Money spent, by category
   - **Budget vs Actual**: How much spent vs budgeted
   - **Cash Flow**: Money in/out, monthly
   - **Vendor Aging**: How long since last purchase from each vendor
   - **Profit & Loss**: Revenue minus expenses

3. Export for accountant or board review

---

## Acquisition Management

### Vendor Management

Track library book and media suppliers:

1. Click **Admin** > **Acquisitions** > **Vendors**
2. **List of vendors**:
   - Name, contact info
   - Payment terms
   - Shipping cost
   - Lead time for delivery
   - Quality rating

3. **Add vendor**:
   - Click **"Add Vendor"**
   - Name and contact information
   - Account number/login
   - Pricing terms
   - Shipping options

4. **Track vendor performance**:
   - On-time delivery rate
   - Quality of items
   - Customer service rating
   - Cost compared to competitors

### Purchase Orders

Create orders for acquisitions:

1. Click **Admin** > **Acquisitions** > **New Order**
2. **Select vendor** from list
3. **Add items**:
   - ISBN or product code
   - Quantity
   - Unit price
   - System pulls info from ISBN database
4. **Review total cost**
5. **Assign to budget category**
6. Click **"Create Order"**
7. Order generated and may auto-send to vendor (depends on vendor integration)

### Donation Tracking

Record donations to library:

1. Click **Admin** > **Acquisitions** > **Donations**
2. **New donation**:
   - Donor name (optional for tax records)
   - Number of items
   - Category of items (fiction, reference, etc)
   - Condition assessment
   - Accept or decline

3. **Accepted items**:
   - Process into catalog
   - Assign barcodes
   - Shelve appropriately

4. **Generate donor thank you** (if email provided)

### Weeding (Removing Old Items)

Process of removing outdated items from collection:

1. Click **Admin** > **Acquisitions** > **Weeding**
2. **Create weeding project**:
   - Name (e.g., "Adult Fiction 2026")
   - Target collection area
   - Criteria for removal:
     - Published before year
     - Checkout count less than X
     - Never checked out
     - Damaged
3. **System generates candidate list**
4. **Review list**:
   - Click to preview item
   - Decide keep or remove
   - Add notes
5. **Mark for removal**:
   - Items moved to "Withdrawn" status
   - Removed from circulation
   - May be donated or recycled

---

## OverDrive Operations and Notifications

### Understanding OverDrive in the System

OverDrive is an external digital content provider integrated with the library's catalog and circulation system. Patrons can place holds on OverDrive items and receive automatic notifications throughout the checkout process.

### Hold Notifications

When patrons place holds on OverDrive items:

1. **Hold Ready Notifications**: When a hold becomes available, patrons automatically receive email notifications (if they have email notifications enabled in their preferences)
2. **Automatic Processing**: These notifications are sent by the system without staff intervention
3. **Patron Control**: Patrons can enable or disable email notifications in their account preferences

### Checkout Expiration Reminders

OverDrive items have checkout periods that automatically expire:

1. **Automatic Reminders**: Before checkouts expire, patrons receive automatic reminder emails
2. **Timing**: Reminders are sent according to system settings (typically 1-3 days before expiration)
3. **No Staff Action Needed**: These reminders happen automatically without staff involvement

### Managing Patron Notification Preferences

Staff can help patrons control their notification settings:

1. **Navigation**: Click **Admin** > **Patron Management** > **Search Patron**
2. **Open patron account**:
   - Search for patron by name or ID
   - Click to open their profile
3. **Notification Preferences**:
   - Click **"Notification Preferences"** tab
   - Options include:
     - Email notifications for holds ready
     - Email notifications for expiring checkouts
     - SMS notifications (if enabled)
     - Phone call notifications (if enabled)
     - Language preference
4. **Enable/Disable Options**:
   - Check or uncheck notification methods
   - Patron can opt out of specific types
5. **Save Changes**:
   - Click **"Update Preferences"**
   - Changes take effect immediately

### What Staff Should Know

- Patrons will see notifications as automatic system behavior, not staff action
- Notification emails contain relevant information (hold status, due date, etc.)
- If patrons report not receiving notifications, check their preferences are enabled
- Email notifications require a valid email address in the patron account
- Notification preferences are per-patron, not system-wide overrides

---

## System Settings

### General Settings

Configure basic system parameters:

1. Click **Admin** > **Settings** > **General**
2. **Library information**:
   - Library name
   - Address
   - Phone
   - Email
   - Website
   - Hours of operation

3. **System parameters**:
   - Default checkout duration (28 days)
   - Maximum checkouts per patron
   - Renewal limit
   - Fine rate
   - Language (English/Spanish/French)
   - Time zone

4. Click **"Save Settings"**

### Email Settings

Configure email notifications:

1. Click **Admin** > **Settings** > **Email**
2. **Email templates**:
   - Overdue notices
   - Hold ready notifications
   - Welcome emails
   - Password resets
3. **Customize templates**:
   - Edit message content
   - Change sender address
   - Add library branding
4. **Send timing**:
   - When to send auto-notifications
   - Examples:
     - 1 day before due date
     - 1 day after due date
     - 7 days overdue
     - 14 days overdue

### Notification Preferences

Allow patrons to control how they're contacted:

1. Settings control what patrons can select:
   - Email vs SMS vs phone call
   - Opt-out options
   - Language preference

2. Click **"Update Notification Settings"** to modify

### Integration Settings

Connect with external services:

1. Click **Admin** > **Settings** > **Integrations**
2. **Email service**:
   - SendGrid (or other provider)
   - API keys and configuration
3. **Payment processor**:
   - For online fine payments
   - Stripe, PayPal, etc
4. **External catalog sources**:
   - Library of Congress
   - ISBN databases
   - eBook providers (OverDrive, Hoopla)
5. **Backup and restore**:
   - Backup location
   - Backup frequency
   - Restore options

---

## Backup and Recovery

### Automated Backups

System should backup automatically:

1. **Backup schedule** (configured by IT):
   - Usually daily at 2 AM UTC
   - Weekly comprehensive backups
   - Monthly full backups

2. **Backup location**:
   - On-site backup drive
   - Cloud backup (AWS, Azure, etc)
   - Off-site backup

3. **Verify backups**:
   - Click **Admin** > **System** > **Backups**
   - Shows last backup date/time
   - Restore point options
   - Backup size

### Manual Backup

Create backup on-demand:

1. Click **Admin** > **System** > **Backups**
2. Click **"Create Backup Now"**
3. Backup process starts (may take 10-30 minutes)
4. Notification when complete
5. Can download backup file for storage

### Restoring from Backup

In case of data loss or corruption:

1. Click **Admin** > **System** > **Backups**
2. Select restore point from list
3. Review what will be restored:
   - Date/time of backup
   - Size
   - What data included
4. Click **"Restore"**
5. **Warning**: Current data will be replaced
6. Confirm action
7. Restoration process starts
8. System may go offline during restoration (5-30 minutes)

---

## Troubleshooting Admin Functions

### Problem: Can't Add New Staff User

**Solutions**:

1. Verify you have Admin role
2. Check email domain (must match library domain)
3. Verify staff ID is unique
4. Check if user already exists (search first)

### Problem: Reports Not Generating

**Solutions**:

1. Check date range (can't report on future dates)
2. Ensure filters selected properly
3. Try clearing filters and regenerating
4. Check browser for blocked pop-ups
5. Try exporting instead of viewing on screen

### Problem: Financial Data Seems Incorrect

**Solutions**:

1. Check if all payments recorded (might be pending)
2. Verify budget was set for current fiscal year
3. Compare to source (patron payments, invoices)
4. Check audit log for any corrections made
5. Run reconciliation report

---

## Best Practices For Admins

### Security
- Change default passwords for all new accounts
- Review audit logs regularly (weekly minimum)
- Keep staff permissions at minimum necessary level
- Document any account overrides
- Use strong admin password (12+ characters)

### Compliance
- Archive reports for compliance audits
- Document all budget approvals
- Keep board minutes confidential but accessible
- Maintain records per legal retention requirements
- Verify backups work (test restore quarterly)

### Performance
- Monitor staff login patterns (detect issues early)
- Review circulation trends (low checkout = problem?)
- Check financial reports for anomalies
- Watch for system performance issues (slow reports = capacity issue?)

### Communication
- Inform staff of permission changes
- Announce new policies clearly
- Provide training on new features
- Gather feedback on system usability
- Escalate issues to IT promptly

---

**Last Updated:** January 30, 2026

**Documentation Version:** 1.0

**Target Audience:** Library Administrators

For related guides, see:
- CIRCULATION_GUIDE.md (circulation operations)
- PATRON_MANAGEMENT_GUIDE.md (patron accounts)
- CATALOG_MANAGEMENT_GUIDE.md (catalog operations)
- TROUBLESHOOTING_GUIDE.md (system issues)
