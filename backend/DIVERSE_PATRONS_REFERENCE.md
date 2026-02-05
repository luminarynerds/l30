# LSC Diverse Patrons Test Data Reference

This document describes all test patrons created by `seed_diverse_patrons.py` and their specific scenarios for comprehensive testing.

## Quick Reference

| # | Email | Name | Scenario | Status | Password |
|---|-------|------|----------|--------|----------|
| 1 | `patron.good-standing@library.test` | Grace Standing | Good standing (ACTIVE, no fines) | ACTIVE | Patron123! |
| 2 | `patron.with-overdue@library.test` | Otto Verdue | With overdue items | ACTIVE | Patron123! |
| 3 | `patron.with-fines@library.test` | Finley Fine | With fines owed | ACTIVE | Patron123! |
| 4 | `patron.at-checkout-limit@library.test` | Max Checkout | At checkout limit | ACTIVE | Patron123! |
| 5 | `patron.with-active-holds@library.test` | Holly Holder | With active holds | ACTIVE | Patron123! |
| 6 | `patron.with-expired-holds@library.test` | Xander Expired | With expired holds | ACTIVE | Patron123! |
| 7 | `patron.suspended@library.test` | Susy Suspended | SUSPENDED (auto-suspended for fines) | SUSPENDED | Patron123! |
| 8 | `patron.blocked@library.test` | Blake Blocked | BLOCKED (staff-blocked) | BLOCKED | Patron123! |
| 9 | `patron.reading-history@library.test` | Ryan Reader | With reading history | ACTIVE | Patron123! |
| 10 | `patron.reading-program@library.test` | Priya Program | Enrolled in reading program | ACTIVE | Patron123! |
| 11 | `patron.event-registrations@library.test` | Evan Events | With event registrations | ACTIVE | Patron123! |
| 12 | `patron.course-enrollments@library.test` | Cora Course | With course enrollments | ACTIVE | Patron123! |
| 13 | `guardian@library.test` | Guardian Adult | Parent/Guardian account | ACTIVE | Guardian123! |
| 14 | `patron.child@library.test` | Charlie Child | Child patron with guardian | ACTIVE | Child123! |
| 15 | `patron.accessibility@library.test` | Alex Access | With accessibility preferences | ACTIVE | Patron123! |

## Detailed Patron Scenarios

### 1. Patron in Good Standing (Grace Standing)
**Email:** `patron.good-standing@library.test`
**Status:** ACTIVE
**Notice Preference:** EMAIL
**Scenario:** A patron with no circulation activity, no fines, and clean account history.

**Use Cases:**
- Testing patron profile displays
- Testing default patron views
- Basic authentication and account access

---

### 2. Patron with Overdue Items (Otto Verdue)
**Email:** `patron.with-overdue@library.test`
**Status:** ACTIVE
**Circulation Data:** 1 overdue checkout (due 5 days ago)
**Scenario:** A patron with items overdue by 5 days but not yet suspended.

**Use Cases:**
- Testing overdue item detection
- Testing overdue notices
- Testing fine calculation workflows
- Testing circulation system alerts

---

### 3. Patron with Fines Owed (Finley Fine)
**Email:** `patron.with-fines@library.test`
**Status:** ACTIVE
**Fines:** $27.50 total ($15.00 + $12.50)
**Fine Types:** Overdue items (10 days, 8 days)
**Scenario:** A patron with unpaid fines due to overdue items.

**Use Cases:**
- Testing fine calculation and display
- Testing fine payment workflows
- Testing fine balance calculations
- Testing patron account holds due to fines

---

### 4. Patron at Checkout Limit (Max Checkout)
**Email:** `patron.at-checkout-limit@library.test`
**Status:** ACTIVE
**Notice Preference:** SMS
**Circulation Data:** 10 active checkouts
**Scenario:** A patron who has reached the maximum checkout limit (10 items).

**Use Cases:**
- Testing checkout limit enforcement
- Testing inability to place new checkouts
- Testing checkout limit messaging
- Testing renewal functionality at limits

---

### 5. Patron with Active Holds (Holly Holder)
**Email:** `patron.with-active-holds@library.test`
**Status:** ACTIVE
**Holds Data:** 3 pending holds
**Scenario:** A patron with multiple items on hold waiting for availability.

**Use Cases:**
- Testing hold queue management
- Testing hold notifications
- Testing hold status displays (pending, ready, etc.)
- Testing hold cancellation

---

### 6. Patron with Expired Holds (Xander Expired)
**Email:** `patron.with-expired-holds@library.test`
**Status:** ACTIVE
**Holds Data:** 2 expired holds
**Scenario:** A patron with holds that have expired without being picked up.

**Use Cases:**
- Testing expired hold handling
- Testing hold expiration logic
- Testing archived holds display
- Testing notification of hold expirations

---

### 7. SUSPENDED Patron (Susy Suspended)
**Email:** `patron.suspended@library.test`
**Status:** SUSPENDED
**Suspension Reason:** "Auto-suspended: Fines exceeding $25.00"
**Suspension Until:** 30 days from seeding date
**Fines:** $27.50 total
**Scenario:** A patron automatically suspended by the system for exceeding fine threshold. Will be auto-unsuspended after 30 days or when fines are paid.

**Use Cases:**
- Testing suspension enforcement
- Testing checkout prevention for suspended patrons
- Testing suspension status display
- Testing auto-lifting of suspension on due date
- Testing fine payment to lift suspension
- Testing suspension reason messaging

---

### 8. BLOCKED Patron (Blake Blocked)
**Email:** `patron.blocked@library.test`
**Status:** BLOCKED
**Block Reason:** "Staff block: Disruptive behavior - Please contact circulation desk"
**Blocked By:** Admin/Staff member (if available)
**Blocked At:** 5 days ago
**Scenario:** A patron administratively blocked by staff for policy violation. Requires staff intervention to unblock.

**Use Cases:**
- Testing administrative blocking
- Testing blocked patron workflow enforcement
- Testing account access restrictions
- Testing block reason display to patron
- Testing staff unblocking procedures
- Testing circulation restrictions for blocked accounts

---

### 9. Patron with Reading History (Ryan Reader)
**Email:** `patron.reading-history@library.test`
**Status:** ACTIVE
**Reading History Tracking:** ENABLED
**Circulation Data:** 5 completed checkouts with return dates
**Scenario:** A patron with reading history tracking enabled and multiple returned items showing their reading history.

**Use Cases:**
- Testing reading history display
- Testing reading stats calculations
- Testing privacy settings for history
- Testing history export/reporting
- Testing reading recommendations based on history

---

### 10. Patron Enrolled in Reading Program (Priya Program)
**Email:** `patron.reading-program@library.test`
**Status:** ACTIVE
**Program Enrollment:** Registered in available reading program
**Scenario:** A patron enrolled in a reading program (e.g., Summer Reading Challenge, Read to Reduce).

**Use Cases:**
- Testing program enrollment display
- Testing reading goal tracking
- Testing program progress visualization
- Testing program notifications
- Testing badge/achievement unlocking
- Testing reading log submission and approval workflows

---

### 11. Patron with Event Registrations (Evan Events)
**Email:** `patron.event-registrations@library.test`
**Status:** ACTIVE
**Notice Preference:** PRINT
**Event Registrations:** 2 confirmed event registrations
**Scenario:** A patron registered for multiple library events.

**Use Cases:**
- Testing event registration display
- Testing event attendance reminders
- Testing event confirmation emails/notices
- Testing registered events filtering
- Testing registration status (confirmed, cancelled, waitlisted)
- Testing event notification preferences (print notices in this case)

---

### 12. Patron with Course Enrollments (Cora Course)
**Email:** `patron.course-enrollments@library.test`
**Status:** ACTIVE
**Course Enrollments:** 2 course enrollments
**Scenario:** A patron enrolled in learning courses (e.g., Digital Literacy, Library Tutorial).

**Use Cases:**
- Testing course enrollment display
- Testing course progress tracking
- Testing lesson completion marking
- Testing certificate issuance on completion
- Testing course navigation
- Testing quiz functionality in courses

---

### 13. Guardian Account (Guardian Adult)
**Email:** `guardian@library.test`
**Name:** Guardian Adult
**Status:** ACTIVE
**Scenario:** A parent/guardian account that manages access for child patrons (COPPA compliance).

**Use Cases:**
- Testing guardian account creation
- Testing permission delegation to children
- Testing parental consent workflows
- Testing child account access restrictions
- Testing guardian notification preferences

---

### 14. Child Patron (Charlie Child)
**Email:** `patron.child@library.test`
**Role:** CHILD
**Status:** ACTIVE
**Date of Birth:** ~10 years old
**Parent Guardian:** Guardian Adult
**Parental Consent:** GIVEN
**Scenario:** A child patron account linked to a guardian, demonstrating COPPA compliance.

**Use Cases:**
- Testing child account restrictions
- Testing guardian relationships
- Testing parental consent requirements
- Testing age-appropriate content filtering
- Testing parent portal access
- Testing reading minute tracking for children
- Testing restricted circulation policies for children

---

### 15. Patron with Accessibility Preferences (Alex Access)
**Email:** `patron.accessibility@library.test`
**Status:** ACTIVE
**Accessibility Needs:** "Dyslexic - prefers sans-serif fonts and high contrast"
**Preferences Configured:**
- Dyslexia-friendly font: ENABLED
- High contrast mode: ENABLED
- Reduced motion: DISABLED
- Focus mode: DEEP DIVE
- Hide gamification: DISABLED

**Scenario:** A patron with accessibility preferences configured to support their neurodivergent needs.

**Use Cases:**
- Testing accessibility preference display
- Testing font rendering (dyslexia-friendly)
- Testing contrast modes
- Testing focus mode variations
- Testing accommodation implementation
- Testing accessibility settings persistence
- Testing inclusive design features

---

## Testing Workflows

### Authentication & Access
```
Test each patron's login with their email and password
Verify status restrictions (suspended, blocked patrons)
Test access control for CHILD role
```

### Circulation Management
- Test checkout/return with patrons at various states
- Test hold queue with Holly (active) and Xander (expired)
- Test overdue detection with Otto
- Test checkout limit enforcement with Max

### Fines & Payments
- Test fine display with Finley and Susy
- Test fine payment workflows
- Test suspension lifting after fine payment
- Test partial payment scenarios

### Reading Programs
- Test enrollment with Priya
- Test reading log submission
- Test goal progress tracking
- Test achievement unlocking

### Events & Courses
- Test event registration with Evan
- Test course enrollment with Cora
- Test notification preferences (print for Evan)
- Test progress tracking

### Account Management
- Test suspension with Susy (can view but not circulate)
- Test blocking with Blake (account locked)
- Test child guardian relationships (Charlie + Guardian)
- Test accessibility preferences with Alex

### Privacy & Notifications
- Test reading history privacy (Ryan)
- Test notice preferences (SMS for Max, PRINT for Evan)
- Test notification opt-outs
- Test GDPR data export

---

## Database Queries for Verification

### Find all patrons by status
```sql
SELECT email, first_name, last_name, patron_status
FROM "user"
WHERE patron_status IN ('active', 'suspended', 'blocked')
ORDER BY patron_status, email;
```

### Find patrons with fines
```sql
SELECT u.email, u.first_name, u.last_name,
       SUM(f.amount - f.amount_paid) as balance
FROM "user" u
LEFT JOIN fine f ON u.id = f.user_id AND f.status = 'unpaid'
GROUP BY u.id
HAVING SUM(f.amount - f.amount_paid) > 0;
```

### Find patrons at checkout limit
```sql
SELECT u.email, u.first_name, u.last_name, COUNT(c.id) as checkouts
FROM "user" u
LEFT JOIN checkout c ON u.id = c.user_id AND c.status = 'active'
GROUP BY u.id
HAVING COUNT(c.id) >= 10;
```

### Find patrons with holds
```sql
SELECT u.email, u.first_name, u.last_name, COUNT(h.id) as holds, h.status
FROM "user" u
LEFT JOIN hold h ON u.id = h.user_id
GROUP BY u.id, h.status
HAVING COUNT(h.id) > 0;
```

### Find child patrons
```sql
SELECT u.email, u.first_name, u.last_name,
       g.email as guardian_email, g.first_name as guardian_name
FROM "user" u
LEFT JOIN "user" g ON u.parent_guardian_id = g.id
WHERE u.role = 'CHILD';
```

---

## API Testing Examples

### Get patron profile
```bash
curl -X GET "http://localhost:8000/api/v1/patrons/{patron_id}" \
  -H "Authorization: Bearer {token}"
```

### Get patron fines
```bash
curl -X GET "http://localhost:8000/api/v1/patrons/{patron_id}/fines" \
  -H "Authorization: Bearer {token}"
```

### Get patron holds
```bash
curl -X GET "http://localhost:8000/api/v1/patrons/{patron_id}/holds" \
  -H "Authorization: Bearer {token}"
```

### Get patron reading programs
```bash
curl -X GET "http://localhost:8000/api/v1/patrons/{patron_id}/reading-programs" \
  -H "Authorization: Bearer {token}"
```

### Get patron events
```bash
curl -X GET "http://localhost:8000/api/v1/patrons/{patron_id}/events" \
  -H "Authorization: Bearer {token}"
```

---

## Running the Seed Script

```bash
# Run just the diverse patrons script
python backend/scripts/seed_diverse_patrons.py

# Run all seeds in order (includes this one)
python backend/run_all_seeds.py
```

## Dependencies

This script requires:
- `seed_test_accounts.py` - Creates admin/staff accounts
- `seed_comprehensive.py` - Creates catalog items and events
- `seed_item_copies.py` - Creates physical item copies for checkout
- Database migrations up to date

## Notes

- All passwords follow pattern: `Patron123!` (with variants for specific accounts)
- Test accounts are isolated and don't affect production
- Suspensions are set to 30 days from creation date
- Reading program enrollments use existing programs from `seed_reading_programs.py`
- Event registrations and course enrollments use available events/courses
- Child patron uses calculated DOB to ensure ~10 years old
- Blocked patron block_reason is human-readable for staff review

---

Last Updated: 2026-02-05
Created by: seed_diverse_patrons.py
