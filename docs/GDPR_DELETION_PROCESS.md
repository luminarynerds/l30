# GDPR Account Deletion Process

**Documentation for: Little Schitt Creek Regional Library System (LSC)**
**Last Updated: March 2026**

## Overview

LSC provides two account deletion options compliant with GDPR Article 17 (Right to Erasure):

1. **Immediate Deletion**: Account and all personal data deleted right away
2. **Scheduled Deletion**: 30-day grace period with cancellation option

Both options are available to patrons through their account settings.

## Patron Self-Service Deletion (Web Interface)

### Step 1: Access Privacy Settings
- Log into your patron account
- Navigate to Account Settings → Privacy & Security
- Scroll to "Delete My Account"

### Step 2: Check Deletion Eligibility
The system will check for:
- ✅ Unpaid fines ($X.XX) - Block if fines > $0
- ✅ Active checkouts (X items) - Block if items not returned
- ✅ Active holds (X items) - Must cancel holds first
- ✅ Child accounts - Must delete separately

**Cannot delete if:**
- You have unpaid fines → Pay fines first
- You have active checkouts → Return items first
- You have active holds → Cancel holds first
- You have linked child accounts → Delete children first

### Step 3: Choose Deletion Method

#### Option A: Scheduled Deletion (30-day grace period)
1. Click "Schedule Account Deletion"
2. Confirm your password
3. Review the 30-day cancellation window
4. Click "Confirm Deletion Request"
5. **What happens:**
   - Your account is marked for deletion on [DATE + 30 DAYS]
   - You receive confirmation email
   - You can login and cancel anytime during 30 days
   - After 30 days, automatic deletion occurs
   - Your email is blocked from re-registration for 90 days

#### Option B: Immediate Deletion
1. Click "Delete Account Now"
2. Confirm your password
3. **FINAL CONFIRMATION**: Read warning that deletion is immediate and irreversible
4. Click "Permanently Delete My Account"
5. **What happens:**
   - Your account is deleted immediately
   - All personal data is destroyed
   - You receive confirmation email
   - Your email is blocked from re-registration for 90 days

### Step 4: Confirmation Email
You will receive an email confirming:
- The deletion request has been received
- The type of deletion (immediate or scheduled)
- If scheduled: Deletion date and cancellation deadline
- Data retention policy (what is anonymized)
- Instructions to contact library if questions

## Data Deleted Upon Account Deletion

### Personal Information (DELETED)
- Name
- Email address
- Phone number
- Mailing address
- Date of birth
- Library card number
- Payment methods (if stored)
- Custom fields and preferences

### History & Preferences (DELETED)
- Reading history (all ReadingLog records)
- Saved searches
- Reading lists
- Favorites list
- Notification preferences
- Privacy settings
- Hold history (as patron)
- Event registrations

### Communications (DELETED)
- Newsletter subscriptions
- Notification preferences
- Parental consent records (for child accounts)

## Data Retained & ANONYMIZED

### Circulation Statistics (ANONYMIZED)
User ID is set to NULL, so statistics are preserved without personal information:
- Checkout count (statistics only, not linked to user)
- Return dates (statistics only)
- Renewal count (statistics only)
- Hold count (statistics only)

**Purpose**: Helps library understand collection usage without identifying patrons

### Financial Records (ANONYMIZED)
User ID is set to NULL, but fine records are retained for legal/accounting:
- Fine amounts
- Payment dates
- Reason for fine
- Outstanding balance

**Legal Basis**: Required by law for financial auditing and record-keeping

### Audit Logs (ANONYMIZED)
Timestamps and actions are preserved but user ID is NULL:
- When deletion request was made
- Type of deletion (immediate/scheduled)
- Processing staff (if applicable)
- IP address of deletion request

**Purpose**: Compliance audit trail and legal protection

## Staff-Initiated Deletion

### When Library Staff Initiates Deletion
Staff with DIRECTOR or ADMIN role can delete patron accounts (in-person only):

1. Staff verifies patron identity (photo ID required)
2. Staff checks deletion eligibility (same as self-service)
3. Staff initiates deletion through admin interface
4. Patron receives confirmation email
5. If using the admin interface, deletion is immediate by default

### In-Person Deletion Requests
Patrons can request deletion in person by:
1. Going to service desk
2. Presenting photo ID
3. Completing deletion request form
4. Staff processes request (can choose immediate or 30-day)

**Note**: In-person requests still provide 30-day grace period if patron chooses it.

## Cancelling a Scheduled Deletion

### During 30-Day Window
If you chose the 30-day grace period, you can cancel anytime:

1. Log into your account
2. Go to Privacy Settings
3. Click "Cancel Deletion"
4. Confirm you want to keep your account
5. Receive confirmation email

**After cancellation:**
- Your account is restored
- All your data remains intact
- No deletion happens
- You can request deletion again later

### After 30-Day Window
If you do not cancel, deletion is automatic:
- Your account is permanently deleted
- All personal data is destroyed
- You receive final confirmation email
- Email is blocked for 90 days

## Data Export Before Deletion

Before deleting your account, you can export ALL your data:

1. Go to Privacy Settings
2. Click "Export My Data"
3. Choose format (JSON or CSV)
4. File download begins automatically
5. Contains everything about your account

**Included in export:**
- Profile information
- Complete checkout history
- All holds
- Reading history
- Saved reading lists
- Favorites
- Fines history
- Event registrations

**Use case**: Keep a copy of your data, reading history, etc.

## Deleted Email Re-Registration Block

After account deletion:
- Your email cannot be used to create a NEW account for 90 days
- After 90 days, you can re-register with the same email
- This prevents accidental duplicate accounts

### Why 90 Days?
- Prevents fraud (deleting account to avoid fines, then re-registering)
- Complies with best practices
- Allows time for data deletion to fully process
- Protects against account takeover

### If You Need to Register Before 90 Days
- Use a different email address
- Contact library staff to request early re-registration
- Staff can review and grant exception

## Legal & Compliance Details

### GDPR Article 17 Compliance
- ✅ Right to erasure: Patrons can delete accounts
- ✅ Personal data deletion: All PII is destroyed
- ✅ Acknowledgment: Confirmation email provided
- ✅ Time limit: Immediate or 30-day grace period
- ✅ Exceptions documented: Anonymized data retention explained

### Data Retention Policy
Anonymized circulation data is retained indefinitely for:
- Library operational statistics
- Collection development
- Budget planning
- Service evaluation

BUT this data is never linked back to you.

## Frequently Asked Questions

### Q: Can my child's account be deleted?
**A**: Yes. A parent/guardian can request deletion of a child's account. The parent/guardian's account can also be deleted independently.

### Q: What if I have overdue items?
**A**: You must return items before deletion. The system will block deletion if active checkouts exist.

### Q: Can I get my data back after deletion?
**A**: No. Deletion is permanent and irreversible. That's why we offer a 30-day grace period option and a data export option.

### Q: Will my email be deleted?
**A**: Yes. Your email address will be permanently deleted and blocked from re-registration for 90 days. After 90 days, you can re-register.

### Q: What about my fines?
**A**: Outstanding fines must be paid or waived before deletion. Contact the library if you have questions about fines.

### Q: Is my deletion logged?
**A**: Yes. Deletion requests are logged for compliance purposes, but the log only contains timestamps and action types (not personal data).

### Q: Can staff read my deleted data?
**A**: No. Only anonymized circulation statistics are retained. Your personal data (name, email, phone, address) is completely destroyed.

### Q: What if I change my mind during the 30 days?
**A**: You can cancel the deletion request anytime during the 30-day window. Log in and click "Cancel Deletion".

## Contact for Questions

**Data Protection Officer (DPO)**
Little Schitt Creek Regional Library System (LSC)
123 Oak Street
Little Schitt Creek, SN 12345
Phone: (555) 123-4567
Email: dpo@littleschittcreek.gov

**Privacy & Compliance Team**
Email: privacy@littleschittcreek.gov

**Your data privacy is our responsibility.** We are happy to answer any questions about the deletion process or our privacy practices.
