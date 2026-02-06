<!--
Title: Staff Training: Privacy Audit
Purpose: Privacy audit training and procedures for staff
Owner: Training Team
Last-Reviewed: 2026-02-05
Status: current
Category: training
-->

# Staff Training Guide: Privacy Audit & Compliance

**Version**: 1.0
**Last Updated**: 2026-02-01
**For**: Library Staff, Privacy Officers, Compliance Coordinators, Administrators

---

## Table of Contents

1. [Purpose and Overview](#purpose-and-overview)
2. [System Access](#system-access)
3. [Step-by-Step Instructions](#step-by-step-instructions)
4. [Privacy Compliance Guidelines](#privacy-compliance-guidelines)
5. [Common Scenarios](#common-scenarios)
6. [Troubleshooting](#troubleshooting)
7. [Best Practices](#best-practices)
8. [Escalation Contacts](#escalation-contacts)

---

## Purpose and Overview

### What is Privacy Audit?

The Privacy Audit system tracks all changes patrons make to their privacy settings across the library system. This creates a complete, immutable audit trail for compliance with privacy laws (GDPR, CCPA, COPPA) and library policies.

### Why is Privacy Auditing Important?

- **Legal Compliance**: GDPR requires documenting consent and privacy choices
- **Transparency**: Patrons have a right to know what data we track
- **Accountability**: Staff actions are logged and reviewable
- **Security**: Detect suspicious activity or unauthorized access
- **Data Subject Rights**: Support data portability and deletion requests

### What Gets Audited?

The system logs privacy changes for:
- **Reading Lists**: Public, followers-only, or private visibility
- **Favorites**: Visible to public or kept private
- **User Profiles**: Contact information visibility
- **Cannabis Resources**: Age verification and access logs (where applicable)
- **Reading History**: Retention preferences
- **Event Registrations**: Participation visibility

### Your Role as Privacy Coordinator

As a privacy coordinator, you will:
- Monitor privacy setting changes daily for suspicious patterns
- Respond to patron privacy inquiries within 48 hours
- Process data subject access requests (DSARs) within 30 days
- Document privacy incidents and report to management
- Ensure compliance with library privacy policies
- Train staff on privacy best practices

### Key Statistics

- **Average Privacy Changes**: 20-50 per day (varies by library size)
- **GDPR Response Time**: 30 days maximum (we target 14 days)
- **Audit Log Retention**: Permanent (required for compliance)
- **Most Common Change**: Reading list privacy settings (40% of changes)

---

## System Access

### Required Permissions

You need one of the following roles:
- **STAFF** - Can view privacy audit logs (read-only)
- **ADMIN** - Can view logs and assist with privacy requests
- **SUPER_ADMIN** - Full access to all privacy tools and data exports

### Logging In

1. Navigate to the staff portal at `https://library.example.com/staff`
2. Enter your staff email and password
3. Complete 2FA verification (if enabled)
4. Click "Sign In"

### Accessing Privacy Audit Logs

**Method 1: Navigation Menu**
1. Click "Admin" in the main navigation
2. Select "Privacy Audit" from dropdown
3. View the audit dashboard

**Method 2: Direct URL**
- Go to: `https://library.example.com/admin/audit/privacy-changes`

**Method 3: API Access** (for automated monitoring)
```bash
curl -X GET "$BASE_URL/api/v1/admin/audit/privacy-changes?days_back=7" \
  -H "Authorization: Bearer $STAFF_TOKEN"
```

### First Time Setup

**Browser Requirements**:
- Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- JavaScript enabled
- Cookies enabled for authentication

**Display Settings**:
- Recommended screen resolution: 1280x720 or higher
- Enable browser notifications for alerts (optional)

**Security Clearance**:
- Staff must complete privacy training before access
- Background check required for SUPER_ADMIN role
- Confidentiality agreement on file

---

## Step-by-Step Instructions

### Understanding the Audit Log Interface

The audit log displays all privacy changes in reverse chronological order (newest first):

**Column Descriptions**:
- **User ID** - Unique identifier for the patron (numeric)
- **User Email** - Partially masked email (e.g., j***@example.com)
- **Action** - Type of change (e.g., PRIVACY_CHANGED)
- **Resource Type** - What was changed (reading_list, favorite, etc.)
- **Resource ID** - ID of the specific item changed
- **Old Privacy** - Previous setting (PUBLIC, FOLLOWERS_ONLY, PRIVATE)
- **New Privacy** - New setting after change
- **IP Address** - Where the change originated (for security)
- **Created At** - When the change occurred (UTC timestamp)

**Filtering Options**:
- **Date Range**: Last 7 days, 30 days, 90 days, All time
- **User Email**: Search by specific patron
- **Resource Type**: Filter by reading_list, favorite, user_profile, etc.
- **IP Address**: Track changes from specific location
- **Privacy Level**: Filter by PUBLIC, PRIVATE, FOLLOWERS_ONLY

**Sorting Options**:
- **Newest First** (default) - See recent changes
- **Oldest First** - Historical review
- **By User** - Group changes by patron
- **By Resource Type** - Group by what was changed

**Pagination**:
- Default: 50 entries per page
- Configurable: 20, 50, 100, 200 entries
- Export button for CSV download (all results)

### Viewing Privacy Change History (Basic Flow)

#### Step 1: Access the Audit Log

1. Log in to staff portal
2. Navigate to Admin > Privacy Audit
3. System loads last 7 days of changes by default
4. Review the summary statistics at top

**Summary Statistics Display**:
- Total changes in selected period
- Changes by resource type (pie chart)
- Top users by change volume
- Changes by privacy level
- Hourly distribution chart

#### Step 2: Filter for Relevant Data

**To review recent changes**:
1. Date range filter: Select "Last 7 Days"
2. Click "Apply Filter"
3. Review all entries for anomalies

**To investigate a specific patron**:
1. Enter patron email in search box
2. Click "Search"
3. View all privacy changes for that patron
4. Look for patterns or unusual behavior

**To analyze a specific type of change**:
1. Resource Type filter: Select "reading_list"
2. Click "Apply Filter"
3. See all reading list privacy changes
4. Identify trends (e.g., most users making lists private)

#### Step 3: Investigate Suspicious Activity

**Red Flags to Watch For**:
- Same user making 10+ changes in short timeframe (< 1 hour)
- Changes from unusual IP addresses (foreign countries, VPNs)
- Changes made at unusual times (3 AM local time)
- Sudden privacy increase (all PUBLIC to PRIVATE) - may indicate account compromise
- Bulk changes suggesting automation or script

**Investigation Steps**:
1. Click on suspicious entry to expand details
2. Note the exact timestamp and IP address
3. Cross-reference with login logs (if available)
4. Check if user reported account issues
5. Contact user to verify if change was intentional
6. Document findings in incident log

#### Step 4: Document and Report

**For Normal Changes**:
- No action required
- System automatically logs everything
- Periodic review for compliance

**For Suspicious Activity**:
1. Create incident report (see template below)
2. Notify security officer
3. Contact patron to verify changes
4. Consider temporary account protection
5. Document resolution

**Incident Report Template**:
```
Date: [Date of discovery]
Reporter: [Your name]
User Affected: [User ID / Email]
Incident Type: Suspicious privacy changes
Description: [Details of what you observed]
IP Address: [Source of changes]
Actions Taken: [What you did]
Resolution: [Outcome]
Follow-up Required: [Yes/No and details]
```

### Processing Data Subject Access Requests (DSARs)

Under GDPR Article 15, patrons can request a copy of all personal data we hold about them.

#### Step 1: Receive DSAR Request

**Valid Request Channels**:
- Email to privacy@library.example.com
- Written letter to library address
- In-person request at circulation desk
- Through patron's online account (self-service)

**Required Information**:
- Patron's full name
- Patron's email address (for delivery)
- Date of birth (for verification)
- Specific data requested (or "all personal data")

**Log the Request**:
1. Record request date (starts 30-day clock)
2. Assign tracking number (format: DSAR-YYYY-MM-DD-###)
3. Verify patron identity before proceeding
4. Acknowledge receipt within 48 hours

#### Step 2: Verify Identity

**For In-Person Requests**:
- Check government-issued photo ID
- Verify name and date of birth match account
- Document ID type and verification

**For Remote Requests**:
- Send verification email with unique link
- Ask patron to confirm account details
- May require additional verification questions
- Document verification method used

**Identity Verification Checklist**:
- [ ] Name matches account
- [ ] Date of birth matches account
- [ ] Email address confirmed
- [ ] ID verification completed
- [ ] Request is from account holder (not third party)

#### Step 3: Generate Data Export

**Using the API** (recommended):
```bash
# Authenticate as admin
curl -X POST "$BASE_URL/api/v1/privacy/export-data" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"user_id": 12345}' \
  > patron_data_export_12345.json
```

**Export Includes**:
- **Profile Information**: Name, email, phone, address, date of birth
- **Checkout History**: All items borrowed (if retention enabled)
- **Hold History**: Current and past holds
- **Fines**: All fines paid and outstanding
- **Favorites**: Saved items
- **Reading Lists**: All lists created (public and private)
- **Event Registrations**: All events attended or registered for
- **Reading Stats**: Minutes read, badges earned
- **Privacy Settings**: Current privacy preferences
- **Audit Logs**: All privacy changes made by user
- **Account Activity**: Login history, password changes
- **Communications**: Email notifications sent

**Format**: JSON (machine-readable) or PDF (human-readable)

#### Step 4: Review Data Before Delivery

**Privacy Review Checklist**:
- [ ] Remove any other patrons' personal data
- [ ] Redact staff notes not relevant to patron
- [ ] Remove internal system IDs if not necessary
- [ ] Verify data accuracy (spot-check 10 entries)
- [ ] Confirm data is complete per request
- [ ] Document review completion

**Common Issues**:
- **Other Patrons' Data**: If patron co-registered for events, remove other patrons' emails
- **Staff Notes**: Redact internal comments not relevant to patron
- **Financial Data**: Include only patron's transactions, not library-wide data

#### Step 5: Deliver Data to Patron

**Secure Delivery Methods**:
1. **Encrypted Email** (preferred)
   - Use library's secure file transfer system
   - Password-protect ZIP file
   - Send password separately (phone or SMS)

2. **In-Person Pickup**
   - Verify ID again
   - Provide on USB drive or printed
   - Have patron sign receipt

3. **Secure Portal**
   - Upload to patron's account (encrypted storage)
   - Notify patron via email
   - Auto-delete after 30 days

**Delivery Template Email**:
```
Subject: Your Personal Data Export - Request #[TRACKING_NUMBER]

Dear [Patron Name],

As requested, attached is an export of your personal data from the library system.

This export includes:
- Profile information
- Checkout and hold history
- Fines and payments
- Reading lists and favorites
- Event registrations
- Privacy setting history

The attached file is password-protected. Your password is: [PASSWORD]
(We sent this separately for security)

If you have questions about this data or wish to request corrections,
please contact us at privacy@library.example.com

This data export will be available for download for 30 days.

Sincerely,
[Library Name] Privacy Team
```

#### Step 6: Document Completion

**Required Documentation**:
1. Request tracking number
2. Date request received
3. Date identity verified
4. Date data export generated
5. Date data delivered
6. Delivery method used
7. Staff member who processed request
8. Total processing time (should be < 30 days)

**Close the Request**:
- Mark request as "Completed" in tracking system
- File documentation for 6 years (compliance requirement)
- Update DSAR statistics dashboard

### Processing Right to Erasure (Account Deletion) Requests

Under GDPR Article 17, patrons can request deletion of their personal data.

#### Step 1: Receive Deletion Request

**Valid Reasons for Deletion**:
- Patron no longer wants account
- Data no longer necessary for library purposes
- Patron withdraws consent for data processing
- Data processed unlawfully

**Invalid Reasons (We Can Refuse)**:
- Outstanding fines or fees
- Unreturned items checked out
- Legal obligation to retain data (e.g., financial records)
- Public interest (e.g., ongoing investigation)

**Log the Request**:
1. Record request date
2. Assign tracking number (format: RTF-YYYY-MM-DD-###)
3. Verify no blockers to deletion
4. Acknowledge receipt within 48 hours

#### Step 2: Verify No Blockers

**Deletion Checklist**:
- [ ] All items returned
- [ ] All fines paid in full
- [ ] No active holds
- [ ] No active event registrations (within 7 days)
- [ ] No outstanding obligations to library
- [ ] Identity verified

**If Blockers Exist**:
1. Notify patron of blockers
2. Provide instructions to resolve
3. Pause deletion request until resolved
4. Follow up after 14 days

**Blocker Notification Template**:
```
Dear [Patron Name],

We received your request to delete your account. However, we cannot
process this request until the following items are resolved:

- [List specific blockers, e.g., "2 items still checked out"]
- [Include due dates, amounts owed, etc.]

Please resolve these items and let us know when ready to proceed.
You can also withdraw your deletion request at any time.

Sincerely,
[Library Name] Privacy Team
```

#### Step 3: Implement Grace Period (30 Days)

**Why a Grace Period?**:
- Prevents accidental deletions
- Gives patron time to change mind
- Allows time to export data first (if needed)

**Grace Period Process**:
1. Mark account as "Pending Deletion"
2. Send confirmation email with cancellation instructions
3. Disable login but don't delete data yet
4. Wait 30 days
5. If no cancellation, proceed with deletion

**Pending Deletion Email Template**:
```
Subject: Account Deletion Scheduled - Action Required

Dear [Patron Name],

Your account is scheduled for deletion on [DATE, 30 days from now].

If this was a mistake, you can cancel this request by:
1. Logging into your account
2. Going to Settings > Privacy
3. Clicking "Cancel Deletion Request"

Or reply to this email and we'll cancel it for you.

After [DATE], your account and personal data will be permanently deleted.

If you want a copy of your data before deletion, request it now:
[Link to data export request]

Sincerely,
[Library Name] Privacy Team
```

#### Step 4: Execute Deletion

**After 30 Days (if no cancellation)**:

**What Gets Deleted**:
- All personal information (name, email, phone, address)
- Reading history (if enabled)
- Preferences and settings
- Holds history
- Favorites and reading lists
- Event registrations
- Notification preferences
- Login credentials
- Session tokens

**What Gets Anonymized (Not Deleted)**:
- Circulation statistics (set user_id to null)
- Financial records (legal requirement, set user_id to null)
- Aggregate data used for reporting

**Deletion Script** (run as SUPER_ADMIN):
```bash
curl -X POST "$BASE_URL/api/v1/privacy/delete-account" \
  -H "Authorization: Bearer $SUPER_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": 12345,
    "confirm_deletion": true,
    "deletion_reason": "User requested via GDPR Article 17"
  }'
```

**Deletion Logs to Monitor**:
```
[INFO] User 12345 deletion initiated by admin@library.example.com
[INFO] Deleted profile data for user 12345
[INFO] Deleted 42 reading history entries
[INFO] Deleted 15 reading lists
[INFO] Deleted 8 favorites
[INFO] Anonymized 156 checkout records
[INFO] Anonymized 3 fine payments
[INFO] User 12345 deletion completed successfully
```

#### Step 5: Prevent Re-Registration

**Email Blocking**:
- Add deleted email to blocklist for 90 days
- Prevents accidental re-registration
- Patron can contact support to bypass if needed

**Notification to Patron**:
```
Subject: Account Deletion Complete

Dear [Patron Name],

Your account has been permanently deleted as requested.

What was deleted:
- Profile information
- Reading history
- Favorites and reading lists
- Event registrations

What was retained (anonymized):
- Circulation statistics (no personal identifiers)
- Financial records (legal requirement)

To prevent accidental re-registration, your email address will be
blocked for 90 days. After that, you may create a new account if desired.

If you have questions, contact privacy@library.example.com

Sincerely,
[Library Name] Privacy Team
```

#### Step 6: Notify Staff

**Internal Notification** (sent to staff):
```
Subject: Account Deletion Completed - ID 12345

Account ID: 12345
Email: j***@example.com (now deleted)
Deletion Date: 2026-02-01
Processed By: [Admin Name]

Staff Notes:
- Patron may contact support not recognizing they deleted account
- Do not create new account with same email until after 2026-05-01
- All personal data has been removed per GDPR Article 17

Retention:
- Circulation stats retained (anonymized)
- Financial records retained (legal requirement)
```

---

## Privacy Compliance Guidelines

### GDPR Compliance (European Union)

**Key Principles**:
1. **Lawfulness, Fairness, Transparency**
   - Clear privacy policy
   - Transparent data collection
   - Lawful basis for processing

2. **Purpose Limitation**
   - Collect data only for library purposes
   - Don't use for unrelated purposes
   - Explain why we need each piece of data

3. **Data Minimization**
   - Only collect necessary data
   - Don't ask for SSN if not needed
   - Minimize retention periods

4. **Accuracy**
   - Allow patrons to update their data
   - Correct errors promptly
   - Verify data periodically

5. **Storage Limitation**
   - Delete data when no longer needed
   - Implement retention policies
   - Auto-delete old data

6. **Integrity and Confidentiality**
   - Encrypt PII (personally identifiable information)
   - Access controls for staff
   - Audit trail for all access

### CCPA Compliance (California)

**Patron Rights Under CCPA**:
1. **Right to Know**: What data we collect and how we use it
2. **Right to Delete**: Request deletion of personal data
3. **Right to Opt-Out**: Opt-out of data sales (we don't sell data)
4. **Right to Non-Discrimination**: No different treatment for exercising rights

**Our Responsibilities**:
- Provide privacy notice on website
- Respond to requests within 45 days
- Verify identity before fulfilling requests
- Maintain records of requests for 24 months

### COPPA Compliance (Children Under 13)

**Parental Consent Required** for children under 13:
1. Parent must consent before account creation
2. Send verification email to parent
3. Parent clicks consent link
4. Only then activate child account

**Special Protections**:
- Cannot collect unnecessary data from children
- Cannot share children's data with third parties
- Must delete children's data upon parent request
- Annual re-verification of parental consent

**COPPA Workflow**:
1. Child tries to register with DOB under 13
2. System prompts for parent email
3. Parent receives consent request email
4. Parent reviews data collection practices
5. Parent clicks "I Consent" link
6. Child account activated
7. Confirmation sent to both parent and child

### Library Privacy Principles

**Beyond Legal Requirements**, libraries should:
1. **Minimize Collection**: Don't collect what you don't need
2. **Limit Retention**: Delete reading history regularly (offer opt-in)
3. **Default to Private**: Privacy settings default to most restrictive
4. **Patron Control**: Let patrons control their own privacy
5. **No Selling**: Never sell patron data
6. **No Surveillance**: Don't track patron behavior for marketing
7. **Transparency**: Be clear about what we collect and why

**Reading History Best Practices**:
- **Opt-In Only**: Reading history disabled by default
- **Easy Deletion**: Patron can delete history anytime
- **Auto-Purge**: Option to auto-delete after 90 days, 1 year, etc.
- **Staff Training**: Staff can't view reading history unless patron asks

---

## Common Scenarios

### Scenario 1: Patron Complains About Privacy Change They Didn't Make

**Situation**: Patron calls saying their reading list privacy changed from PRIVATE to PUBLIC, but they didn't make that change.

**Evaluation Steps**:
1. Pull up privacy audit log for that patron
2. Search for reading_list changes
3. Note the IP address and timestamp
4. Compare to patron's typical IP addresses (login logs)
5. Check if change was made during unusual hours

**Investigation Checklist**:
- [ ] What was the source IP address?
- [ ] Is this a known IP for the patron?
- [ ] What time did change occur? (Is it consistent with patron's habits?)
- [ ] Were there other suspicious changes at same time?
- [ ] Does patron share their account with family?
- [ ] Could this be a shared computer at library?

**Decision Tree**:

**If IP matches patron's typical location**:
- Likely patron made change and forgot
- Explain what happened
- Show them how to change it back
- Educate on privacy settings

**If IP is suspicious (VPN, foreign country, unusual time)**:
- Possible account compromise
- Reset password immediately
- Review all recent changes
- Revert unauthorized changes
- Enable 2FA if not already
- Document security incident

**Resolution Template**:
```
Patron: [Name]
Issue: Unauthorized privacy change
Date: [Date of complaint]
Investigation:
- Change made from IP: [IP address]
- Patron's typical IPs: [List]
- Match: Yes/No
- Time of change: [Timestamp]
- Other suspicious activity: Yes/No

Conclusion: [Account compromised / Patron made change / Shared device / Unknown]

Actions Taken:
- [Reset password]
- [Reverted privacy changes]
- [Enabled 2FA]
- [Educated patron on security]

Follow-up: [None required / Monitor for 7 days / Escalate to security team]
```

### Scenario 2: Mass Privacy Change Event

**Situation**: You notice 50+ patrons all changed their reading list privacy from PUBLIC to PRIVATE within 1 hour.

**Red Flags**:
- Unusual volume of changes
- All same type of change
- All within short timeframe
- May indicate security vulnerability or mass communication

**Investigation Steps**:
1. **Check for Library Announcement**:
   - Did library send email about privacy?
   - Did library post social media about privacy breach?
   - Did news story about library privacy air recently?

2. **Check for Security Incident**:
   - Pull all IP addresses for these changes
   - Look for commonalities
   - Check if same attacker IP across multiple accounts

3. **Review Change Patterns**:
   - Are these all legitimate patrons?
   - Do changes make sense given timing?
   - Is this response to a specific event?

**Possible Causes**:
- **Legitimate**: Library sent privacy awareness email, patrons responded
- **Security Incident**: Attacker compromised multiple accounts
- **Bug**: System glitch caused mass change
- **Social Media**: Privacy concern went viral
- **News Event**: Data breach at another organization sparked concern

**Actions**:
- Document the pattern
- Investigate root cause
- If security incident, escalate immediately
- If legitimate, no action needed
- If bug, file bug report and revert changes
- Communicate findings to management

### Scenario 3: Staff Member Accesses Patron Privacy Data

**Situation**: You notice a staff member viewed the privacy audit logs for their ex-partner's account.

**Policy Violation**: Staff should only access patron data for legitimate work purposes

**Investigation**:
1. Review audit logs for staff member's access
2. Determine if access was work-related
3. Interview staff member
4. Check for pattern of inappropriate access
5. Document findings

**Disciplinary Actions** (depending on severity):
- **First Offense, Questionable**: Verbal warning, privacy training
- **Clear Violation**: Written warning, access restrictions
- **Pattern of Abuse**: Suspension, possible termination
- **Extreme Case**: Termination, report to authorities

**Documentation**:
```
Staff Member: [Name]
Date: [Date of access]
Patron Accessed: [Relationship]
Reason for Access: [Work-related: Yes/No]
Justification: [Staff member's explanation]

Finding: [Appropriate / Inappropriate]

Action Taken:
- [Verbal warning]
- [Written warning]
- [Access restricted]
- [Mandatory retraining]
- [Escalated to HR]

Follow-up:
- [Monitor access for 90 days]
- [Require supervisor approval for future access]
```

**Prevention**:
- Regular staff training on patron privacy
- Access monitoring and audits
- Clear policies on appropriate access
- Disciplinary action for violations
- Culture of privacy respect

### Scenario 4: Patron Requests Deletion But Has Unreturned Items

**Situation**: Patron submits account deletion request, but audit shows they have 3 items checked out.

**Process**:
1. **Identify Blockers**:
   - 3 items checked out (due in 7 days)
   - No outstanding fines

2. **Contact Patron**:
   ```
   Dear [Patron],

   We received your account deletion request. However, we cannot
   process this until you return the following items:

   1. "The Great Gatsby" - Due 2026-02-08
   2. "1984" - Due 2026-02-08
   3. "To Kill a Mockingbird" - Due 2026-02-10

   Please return these items, then reply to this email or submit
   a new deletion request.

   You can also cancel your deletion request at any time.

   Sincerely,
   [Library Privacy Team]
   ```

3. **Pause Deletion Process**:
   - Mark request as "Pending - Awaiting Return"
   - Set reminder for 14 days
   - If items returned, proceed with deletion
   - If not returned after 30 days, escalate to collections

4. **Items Returned**:
   - Verify no fines incurred
   - If fines, add to blockers list
   - If clear, proceed with 30-day grace period
   - Send pending deletion email

**Special Case**: Patron Refuses to Return Items

**Options**:
1. **Cannot Delete Yet**: Explain legal obligation to retain data during collection process
2. **Collections Process**: Charge replacement cost to card on file
3. **After Payment**: Can proceed with deletion
4. **Legal Action**: If over $500, may involve law enforcement (data retained as evidence)

### Scenario 5: Patron Requests Data Export for Legal Case

**Situation**: Patron's lawyer sends letter requesting full data export for divorce proceedings.

**Legal Considerations**:
- **Direct Request from Patron**: Can fulfill (GDPR/CCPA right)
- **Third-Party Request (Lawyer)**: Requires patron authorization
- **Subpoena**: Requires legal review before complying

**Process for Third-Party Requests**:
1. **Verify Authorization**:
   - Require signed authorization from patron
   - Must specify what data can be released
   - Must authorize release to specific party (lawyer)

2. **Legal Review**:
   - Forward to library's legal counsel
   - Verify request is appropriate
   - Determine scope of data to release
   - Check for any restrictions or sensitivities

3. **Produce Data**:
   - Generate full data export
   - Review for accuracy
   - Redact any other patrons' data
   - Include certification of accuracy

4. **Deliver to Authorized Party**:
   - Send via secure method
   - Require receipt confirmation
   - Document delivery for records
   - Bill for costs if appropriate

**Certification Template**:
```
CERTIFICATION OF RECORDS

I, [Your Name], [Title] at [Library Name], hereby certify that
the attached records are true and accurate copies of all personal
data we maintain for [Patron Name] as of [Date].

These records were produced in response to a valid request under
[GDPR/CCPA/Other] and with the written authorization of the patron.

Signed: _________________
Date: _________________
```

### Scenario 6: Child Account Without Parental Consent (COPPA Violation)

**Situation**: During routine audit, you discover a child account (DOB shows age 11) but no parental consent on file.

**Severity**: High - COPPA violation can result in FTC fines up to $43,280 per violation

**Immediate Actions**:
1. **Suspend Account Immediately**:
   - Disable login
   - Do not delete data yet (need for investigation)
   - Document when account was created

2. **Investigate**:
   - How did account get created without consent?
   - Was there a system bypass?
   - Was age misreported?
   - How many other accounts have this issue?

3. **Contact Parent**:
   ```
   Subject: URGENT: Parental Consent Required for Child Account

   Dear Parent/Guardian of [Child Name],

   We recently discovered that a library account for [Child Name]
   (date of birth: [DOB]) was created without proper parental consent
   as required by federal COPPA law.

   To keep this account active, we need your consent. Please:
   1. Review our privacy policy for children: [Link]
   2. Provide consent: [Consent Link]

   If we do not receive consent within 14 days, we are required by
   law to delete this account and all associated data.

   We apologize for this error and are taking steps to prevent it
   in the future.

   Questions? Contact privacy@library.example.com or call [Phone].

   Sincerely,
   [Library Privacy Officer]
   ```

4. **Give 14 Days for Response**:
   - Wait for parental consent
   - If consent received, reactivate account, document
   - If no response after 14 days, delete account

5. **Fix the System**:
   - Identify how consent bypass occurred
   - Fix the bug/vulnerability
   - Run audit to find other affected accounts
   - Document fix and prevention measures

6. **Report to Management**:
   - Notify library director
   - Report number of affected accounts
   - Outline corrective actions taken
   - Consider voluntary disclosure to FTC if widespread

**Audit Query to Find Other Violations**:
```sql
SELECT id, email, date_of_birth, created_at
FROM users
WHERE DATEDIFF(YEAR, date_of_birth, CURDATE()) < 13
  AND parental_consent_given = FALSE
ORDER BY created_at DESC;
```

---

## Troubleshooting

### Issue: Cannot Access Privacy Audit Logs

**Symptoms**:
- "Access Denied" error when trying to view audit logs
- Audit menu option not visible
- 403 Forbidden error

**Possible Causes**:
1. Insufficient role permissions
2. Session expired
3. Account suspended
4. Browser cache issue

**Solutions**:
1. **Check Your Role**:
   - Contact supervisor to verify you have STAFF or ADMIN role
   - New staff may need role assignment
   - Role changes take effect after next login

2. **Re-Authenticate**:
   - Log out completely
   - Clear browser cookies
   - Log back in
   - Check if issue persists

3. **Try Different Browser**:
   - Test in Chrome, Firefox, Safari
   - Rule out browser-specific issues

4. **Contact IT**:
   - If still failing after above steps
   - Provide screenshot of error message
   - Include your email and timestamp

**Escalation**: Email `itsupport@library.example.com` with:
- Your staff email
- Screenshot of error
- Steps you've already tried
- Browser and version

### Issue: Audit Log Entries Missing or Incomplete

**Symptoms**:
- Gap in audit log timeline
- Expected entry not appearing
- Incomplete data in entries

**Possible Causes**:
1. System outage during that period
2. Database connection issue
3. Logging service failure
4. User action not logged (bug)

**Investigation Steps**:
1. **Check System Status**:
   - Review system uptime logs
   - Check for outages during gap period
   - Verify logging service was running

2. **Query Database Directly** (if trained):
   ```sql
   SELECT COUNT(*) FROM audit_logs
   WHERE created_at BETWEEN '2026-02-01' AND '2026-02-02';
   ```

3. **Check Application Logs**:
   - Review backend logs for errors
   - Search for "audit" or "logging" errors
   - Note any database connection failures

**Resolution**:
- **If System Outage**: Gap is expected, document in incident log
- **If Bug**: File bug report with developer team, include reproduction steps
- **If Data Loss**: Escalate to database team for recovery from backup

**Prevention**:
- Regular backup verification
- Monitoring of logging service health
- Alerts for audit log gaps

### Issue: Cannot Generate Data Export for Patron

**Symptoms**:
- Export request times out
- Export file is empty or corrupt
- Error message: "Failed to generate export"

**Possible Causes**:
1. Patron has excessive data (10,000+ records)
2. Database connection timeout
3. Server resource constraints
4. Export service failure

**Solutions**:

**For Large Exports**:
1. **Request Increased Timeout**:
   ```bash
   # Admin can request extended timeout
   curl -X POST "$BASE_URL/api/v1/privacy/export-data" \
     -H "Authorization: Bearer $ADMIN_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "user_id": 12345,
       "timeout_seconds": 600
     }'
   ```

2. **Segment the Export**:
   - Export profile data separately
   - Export checkout history separately
   - Export reading lists separately
   - Combine manually

3. **Schedule Overnight**:
   - Queue export to run during off-peak hours
   - Receive notification when complete
   - Download from staff portal next day

**For Technical Failures**:
1. **Retry After 5 Minutes**:
   - Temporary glitch may resolve
   - Server resources may free up

2. **Check System Resources**:
   - Contact IT to verify server health
   - May need to schedule during maintenance window

3. **Manual Export** (last resort):
   - Database admin can run manual queries
   - Export each table to CSV
   - Combine and review before delivery

**Escalation**: Email `dbadmin@library.example.com` with:
- User ID
- Error message
- Timestamp of failure
- Export request tracking number

### Issue: Patron Denies Making Privacy Change

**Symptoms**:
- Patron claims they didn't change setting
- Change logged with their IP address
- Patron insists account was compromised

**Investigation Process**:

1. **Pull Complete Audit Trail**:
   ```bash
   curl -X GET "$BASE_URL/api/v1/admin/audit/privacy-changes?user_email=[patron@example.com]&days_back=90" \
     -H "Authorization: Bearer $STAFF_TOKEN"
   ```

2. **Analyze IP Address**:
   - Is it patron's home IP? (Check previous logins)
   - Is it library's public WiFi? (Check IP range)
   - Is it VPN or foreign country? (Suspicious)
   - Is it mobile carrier? (Patron's phone)

3. **Check Timing**:
   - Does timestamp match patron's typical usage?
   - Was patron at library at that time? (Check event registrations)
   - Was it during hours patron is usually asleep?

4. **Review Login History** (if available):
   - Were there logins from that IP around same time?
   - Multiple failed logins before success? (Suspicious)
   - Password changed recently? (Possible compromise)

**Possible Explanations**:

| Evidence | Likely Cause | Action |
|----------|-------------|--------|
| Patron's home IP, normal hours | Patron made change and forgot | Educate, show evidence |
| Library IP, patron was at library | Patron made change from library computer | Explain, no action needed |
| Unknown IP, unusual hours | Possible account compromise | Reset password, enable 2FA |
| Family member's IP | Shared account or family access | Discuss account sharing policy |
| Mobile carrier IP | Patron made change from phone | Explain mobile IPs vary |

**Resolution Steps**:
1. **If Legitimate**: Show patron the evidence, explain how to check history themselves
2. **If Compromised**: Reset password, revert unauthorized changes, enable 2FA, monitor
3. **If Unclear**: Document investigation, revert change as courtesy, enable 2FA as precaution

---

## Best Practices

### Daily Privacy Monitoring Routine

**Morning Routine** (15 minutes):
1. Log in to privacy audit dashboard
2. Review changes from past 24 hours
3. Check for any red flags or suspicious patterns
4. Review pending DSAR requests (if any)
5. Check for new patron privacy inquiries

**Red Flags to Watch**:
- 10+ changes from single user in short time
- Changes from unusual IP addresses
- Bulk changes to PRIVATE (may indicate security concern)
- Children's accounts without parental consent
- Staff accessing unrelated patron data

**Weekly Routine** (30 minutes):
1. Review 7-day privacy statistics
2. Analyze trends (more users making lists private? Why?)
3. Review completed DSARs and deletion requests
4. Audit staff access to privacy data
5. Update privacy FAQ if common questions arise

**Monthly Routine** (1-2 hours):
1. Generate monthly privacy report for management
2. Review COPPA compliance (all children have parental consent?)
3. Audit data retention (anything ready for deletion?)
4. Update privacy training materials
5. Schedule privacy training for new staff

### Privacy Communication Best Practices

**When Communicating with Patrons**:
1. **Be Transparent**: Explain what data we collect and why
2. **Be Empathetic**: Understand privacy concerns are valid
3. **Be Prompt**: Respond within 48 hours
4. **Be Accurate**: Don't guess, verify facts
5. **Be Secure**: Use encrypted email for sensitive data

**Email Template for Privacy Inquiries**:
```
Subject: Re: Your Privacy Inquiry

Dear [Patron Name],

Thank you for your privacy inquiry.

[Specific answer to their question]

Your privacy is important to us. Our privacy policy is available at:
[Link to privacy policy]

If you have additional questions, I'm happy to help. You can:
- Reply to this email
- Call us at [Phone]
- Visit the library and ask for the Privacy Officer

Sincerely,
[Your Name]
Privacy Coordinator
[Library Name]
```

### Documentation Standards

**Every Privacy Action Should Be Documented**:
1. **Date and time** (in UTC)
2. **Patron ID or tracking number**
3. **Action taken** (DSAR, deletion, change verification)
4. **Staff member** who handled it
5. **Outcome** (completed, pending, escalated)
6. **Notes** (any special circumstances)

**Document Retention**:
- **DSAR Requests**: 6 years (compliance requirement)
- **Deletion Requests**: 6 years (proof of compliance)
- **Audit Logs**: Permanent (immutable, required for GDPR)
- **Privacy Incidents**: 7 years (legal requirement)
- **Training Records**: Duration of employment + 3 years

### Staff Training and Awareness

**Required Training for Privacy Staff**:
1. **GDPR Overview** (2 hours) - Annual
2. **CCPA Overview** (1 hour) - Annual
3. **COPPA Compliance** (1 hour) - Annual
4. **Library Privacy Ethics** (1 hour) - Annual
5. **Audit Log System** (30 minutes) - Initial + as needed
6. **Data Export Process** (30 minutes) - Initial + as needed
7. **Incident Response** (1 hour) - Semi-annual

**Training Completion Checklist**:
- [ ] Completed GDPR overview
- [ ] Completed CCPA overview
- [ ] Completed COPPA overview
- [ ] Read library privacy policy
- [ ] Completed audit log system training
- [ ] Know how to generate data export
- [ ] Understand incident response procedures
- [ ] Signed confidentiality agreement

---

## Escalation Contacts

### Level 1: Privacy Coordinator (You)

**Handle**:
- Routine privacy changes monitoring
- Simple patron privacy questions
- Standard DSAR requests
- Standard deletion requests

**Escalate to Level 2 if**:
- Security concern identified
- Legal request (subpoena, court order)
- Child account without consent (COPPA violation)
- Complex privacy interpretation needed
- Patron dispute or complaint

### Level 2: Privacy Officer

**Handle**:
- Complex privacy interpretations
- Security incidents
- COPPA violations
- Patron complaints
- Staff privacy training

**Contact**:
- **Name**: Jane Doe (example)
- **Email**: `privacy@library.example.com`
- **Phone**: (555) 123-4550
- **Hours**: Monday-Friday, 9am-5pm

**Escalate to Level 3 if**:
- Data breach or security incident
- Legal action threatened or filed
- Regulatory investigation
- Major policy decision needed
- Resource constraints (need more staff)

### Level 3: Library Director / Legal Counsel

**Handle**:
- Data breach response
- Legal matters (subpoenas, lawsuits)
- Regulatory compliance (FTC, ICO investigations)
- Major policy changes
- Public relations issues

**Contact**:
- **Library Director**: `director@library.example.com`, (555) 123-4500
- **Legal Counsel**: `legal@library.example.com`, (555) 123-4530

**Escalate to Level 4 if**:
- Major data breach (1,000+ patrons affected)
- Regulatory enforcement action
- Criminal investigation
- Media attention

### Level 4: Executive / Board / External Counsel

**Handle**:
- Crisis management
- Major legal actions
- Regulatory enforcement
- Public communications
- Board-level decisions

### Technical Support Contacts

| Issue Type | Contact | Response Time |
|------------|---------|---------------|
| Cannot access audit logs | itsupport@library.example.com | 4 hours |
| Data export failure | dbadmin@library.example.com | Same day |
| System bug | devteam@library.example.com | 2 business days |
| Security incident | security@library.example.com | Immediate |

---

## Quick Reference

### Common Actions Quick Guide

| Task | Time Required | Complexity |
|------|---------------|------------|
| Daily audit log review | 10-15 min | Easy |
| Investigate suspicious change | 20-30 min | Medium |
| Process standard DSAR | 1-2 hours | Medium |
| Process deletion request | 30-60 min | Easy |
| Resolve COPPA violation | 2-4 hours | Hard |
| Security incident response | 1-8 hours | Hard |

### Key Deadlines

| Request Type | Legal Deadline | Our Target |
|--------------|----------------|------------|
| GDPR DSAR | 30 days | 14 days |
| CCPA DSAR | 45 days | 21 days |
| GDPR Deletion | 30 days | 14 days (+ 30 day grace period) |
| COPPA Consent | 14 days (our policy) | 7 days |

### Key Metrics to Track

**Monthly Report Should Include**:
- Total privacy changes (by resource type)
- DSARs received and completed
- Deletion requests received and completed
- Average response time
- Security incidents (if any)
- COPPA consent requests
- Staff access audits
- Training completion rates

---

## Training Completion Checklist

Before handling privacy matters independently, ensure you have:

- [ ] Read this training guide completely
- [ ] Completed GDPR overview training
- [ ] Completed CCPA overview training
- [ ] Completed COPPA overview training
- [ ] Reviewed library's privacy policy
- [ ] Completed hands-on audit log review (with supervisor)
- [ ] Processed practice DSAR (with supervisor)
- [ ] Know how to escalate issues
- [ ] Have access to privacy audit dashboard
- [ ] Saved escalation contact information
- [ ] Understand confidentiality requirements
- [ ] Signed privacy confidentiality agreement

**Supervisor Approval**:

- Staff Name: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_
- Supervisor Name: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_
- Date Completed: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_
- Supervisor Signature: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_

---

**Document Version**: 1.0
**Effective Date**: 2026-02-01
**Next Review**: 2026-05-01
**Maintained By**: Privacy Office

For questions about this training guide, contact: `privacy@library.example.com`
