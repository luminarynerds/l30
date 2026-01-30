# Edge Case Test Data Seeding Report

**Database:** lsc_library (PostgreSQL 16)
**Date:** 2026-01-30
**Script:** /opt/lsc/seed_edge_case_data.sql

## Summary

Successfully seeded comprehensive edge case test data to the library management system database. All data has been verified and is ready for testing.

---

## 1. Staff Accounts with Different Permission Levels

Created **4 staff accounts** with varying roles and permissions:

### Staff Accounts

| Role  | Email | Name | Library Card | Purpose |
|-------|-------|------|--------------|---------|
| STAFF | staff.circulation@library.test | Sarah CirculationStaff | STAFF-CIRC-001 | Full circulation permissions |
| STAFF | staff.reader@library.test | Rachel ReaderServices | STAFF-READ-001 | Reader services/limited permissions |
| STAFF | staff.limited@library.test | Lisa LimitedAccess | STAFF-LIM-001 | Very limited access permissions |
| ADMIN | admin.test@library.test | Alex AdminTest | ADMIN-TEST-001 | Administrative testing |

**Login Credentials:** All accounts use password: `password123`

---

## 2. Patron Accounts for Testing

Created **5 patron accounts** with specific test scenarios:

| Email | Name | Card Number | Notice Pref | Purpose |
|-------|------|-------------|-------------|---------|
| patron.overdue@library.test | Oliver Overdue | PAT-OVER-001 | EMAIL | Testing overdue items |
| patron.expiredholds@library.test | Emily ExpiredHolds | PAT-HOLD-001 | SMS | Testing expired holds |
| patron.fines@library.test | Frank Fines | PAT-FINE-001 | PRINT | Testing various fine statuses |
| patron.reader@library.test | Rebecca Reading | PAT-READ-001 | EMAIL | Testing reading programs |
| patron.events@library.test | Eve Events | PAT-EVENT-001 | EMAIL | Testing event registrations |

---

## 3. Multiple Branches with Items in Transit

Created items across **5 branch locations**:

### Branch Locations
- **Main Branch** - 3 items
- **North Branch** - 1 item
- **South Branch** - 1 item
- **East Branch** - 1 item
- **West Branch** - 1 item

### Items in Transit (3 items)
1. **North to South**: Advanced SQL Queries (COPY-NORTH-001)
2. **South to East**: PostgreSQL Performance Tuning (COPY-SOUTH-001)
3. **West to Main**: Graph Databases Explained (COPY-WEST-001)

---

## 4. Overdue Items with Fines

Created **3 overdue checkouts** with varying degrees of lateness:

### Overdue Details

| Patron | Title | Days Overdue | Renewals | Fine Amount |
|--------|-------|--------------|----------|-------------|
| Oliver Overdue | The Mystery of Late Returns | 60 days | 0 | $30.00 (unpaid) |
| Oliver Overdue | Never Returned | 30 days | 1 | $15.00 (50% paid) |
| Frank Fines | Database Design Fundamentals | 5 days | 0 | $2.50 (unpaid) |

---

## 5. Fines with Various Payment Statuses

Created **14 fines** across different statuses and types:

### Fines by Status
- **Unpaid**: 7 fines totaling $54.75
- **Partial**: 3 fines totaling $38.50 (paid $14.50)
- **Paid**: 2 fines totaling $46.50 (fully paid)
- **Waived**: 2 fines totaling $22.00

### Fines by Type
- **Overdue fines**: 8 fines ($61.25 total)
- **Lost items**: 1 fine ($45.00 - paid)
- **Damaged items**: 2 fines ($20.50 total - 1 waived, 1 unpaid)
- **Other fees**: 3 fines ($35.00 total)

### Notable Fine Examples

**Patron: Frank Fines**
- Lost item: $45.00 (PAID via cash)
- Damaged item: $12.00 (WAIVED - water damage, patron cooperative)
- Other fees: $20.00 (PARTIAL - $5.00 paid, $15.00 remaining)
- Overdue: $2.50 (UNPAID)

**Patron: Oliver Overdue**
- Severe overdue (60 days): $30.00 (UNPAID)
- Moderate overdue (30 days): $15.00 (PARTIAL - $7.50 paid)
- Damaged book: $8.50 (UNPAID)

### Payment History
Created **3 payment records**:
- 2 card payments totaling $12.50
- 1 cash payment of $45.00

---

## 6. Holds with Different Statuses

Created **16 holds** with various states:

### Holds by Status
- **Pending**: 5 holds (waiting in queue)
- **Ready**: 3 holds (available for pickup)
- **Expired**: 3 holds (not picked up in time)
- **Fulfilled**: 3 holds (successfully picked up)
- **Cancelled**: 2 holds (cancelled by patron/system)

### Expired Holds (Patron: Emily ExpiredHolds)
1. Advanced SQL Queries - expired 3 days ago
2. PostgreSQL Performance Tuning - expired 8 days ago

### Ready Hold (About to Expire)
- NoSQL for Beginners - expires today! (for Emily ExpiredHolds)

---

## 7. Reading Programs with Various Completion Statuses

Created **3 reading programs**:

### Programs

| Name | Type | Age Group | Goal | Active | Dates |
|------|------|-----------|------|--------|-------|
| Summer Reading Challenge 2026 | Summer | Children (6-12) | 10 books | Yes | Jun 1 - Aug 31, 2026 |
| Winter Reading Wonderland 2025 | Winter | All Ages | 500 minutes | No (completed) | Dec 1, 2025 - Jan 15, 2026 |
| Teen Reading Challenge Spring 2026 | Special | Teens (13-18) | 2000 pages | Yes | Mar 1 - May 31, 2026 |

### Reading Registrations (4 registrations)

| Patron | Program | Goal | Progress | Completion % | Status |
|--------|---------|------|----------|--------------|--------|
| Rebecca Reading | Winter 2025 | 500 min | 500 min (5 books, 175 pages) | **100%** | COMPLETED |
| Rebecca Reading | Summer 2026 | 10 books | 6 books (360 min, 150 pages) | **60%** | In Progress |
| Rebecca Reading | Teen Spring 2026 | 2000 pages | 2400 pages (12 books, 2160 min) | **120%** | EXCEEDED |
| Eve Events | Summer 2026 | 10 books | 1 book (45 min, 30 pages) | **10%** | Just Started |

**Reading Log Entries Created:**
- Registration 1: 5 log entries (completed goal)
- Registration 2: 6 log entries (60% progress)
- Registration 3: 1 log entry (just started)
- Registration 4: 12 log entries (exceeded goal)

---

## 8. Events with Different Registration States

Created **5 events** demonstrating various states:

### Event Details

#### 1. Story Time Adventure - FULL
- **Status**: Full (max capacity reached)
- **Capacity**: 20/20 registered
- **Date**: 5 days from now
- **Location**: Main Branch - Children's Room
- **Type**: Storytime for ages 3-6

#### 2. Author Meet & Greet - CANCELLED
- **Status**: Cancelled (author illness)
- **Registered**: 3 patrons (all registrations marked cancelled)
- **Date**: 10 days from now (was scheduled)
- **Location**: Main Branch - Community Room
- **Published**: No (cancelled)

#### 3. Winter Reading Kickoff - ARCHIVED
- **Status**: Past event (archived)
- **Registered**: 45 patrons
  - 30 attended
  - 15 no-shows
- **Date**: 60 days ago
- **Type**: Virtual event
- **Platform**: Zoom

#### 4. Tech Tuesday: Introduction to Databases
- **Status**: Open for registration
- **Registered**: 5 of 15 capacity (spots available)
- **Date**: 15 days from now
- **Location**: Main Branch - Computer Lab
- **Type**: Hands-on workshop

#### 5. Database Fundamentals Workshop
- **Status**: Open (no registrations yet)
- **Capacity**: 0/20 registered
- **Date**: Future event
- **Location**: Main Branch

### Event Registrations Summary
- **Total registrations created**: 73
  - Full event: 20 registered
  - Cancelled event: 3 cancelled
  - Archived event: 45 (30 attended, 15 no-show)
  - Normal event: 5 registered

---

## 9. Catalog Items and Copies

### Catalog Items Created: 7
- Database Design Fundamentals (Main Branch)
- Advanced SQL Queries (North Branch)
- PostgreSQL Performance Tuning (South Branch)
- NoSQL for Beginners (East Branch)
- Graph Databases Explained (West Branch)
- The Mystery of Late Returns (Main Branch - OVERDUE)
- Never Returned (Main Branch - OVERDUE)

### Item Copies Created: 7
- 3 copies in transit between branches
- 2 copies checked out and overdue
- 2 copies available at various branches

All items properly cataloged with:
- ISBN numbers
- Call numbers (Dewey Decimal/Fiction)
- Publishers and publication years
- Full bibliographic data

---

## 10. Additional Data Points

### Fine Payment History
- 3 payment transaction records
- Mix of cash and card payments
- Unique receipt numbers generated

### Item Conditions
- Excellent: 1 copy
- Good: 3 copies
- Fair: 3 copies

### Acquisition Details
- All items acquired via purchase
- Acquisition dates range from 2021-2024
- Replacement costs range from $16.99 to $32.50

---

## Testing Scenarios Enabled

This edge case data enables testing of:

1. **Overdue Processing**
   - Items 5, 30, and 60 days overdue
   - Automatic fine calculations
   - Overdue notices

2. **Fine Management**
   - Unpaid, partial, paid, and waived statuses
   - Payment processing and history
   - Fine types: overdue, lost, damaged, other

3. **Hold Expiration**
   - Expired holds requiring staff attention
   - Holds about to expire (notification testing)
   - Hold queue management

4. **Inter-Branch Transit**
   - Items moving between 5 different branches
   - Transit status tracking
   - Branch-to-branch logistics

5. **Reading Program Tracking**
   - Various completion percentages (10%, 60%, 100%, 120%)
   - Different goal types (books, minutes, pages)
   - Active and completed programs

6. **Event Management**
   - Full event capacity
   - Cancelled events with notifications
   - Archived events with attendance tracking
   - Waitlist scenarios

7. **Staff Permissions**
   - Different permission levels
   - Role-based access control
   - Action tracking (who waived fines, etc.)

8. **Patron Communication**
   - Different notice preferences (EMAIL, SMS, PRINT)
   - Multi-channel notification testing

---

## Verification Queries

To verify the data, use these SQL queries:

```sql
-- Check staff accounts
SELECT role, email, first_name, last_name
FROM users
WHERE email LIKE '%@library.test' AND role IN ('STAFF', 'ADMIN');

-- Check overdue items
SELECT u.first_name, ci.title, EXTRACT(DAY FROM NOW() - c.due_date) as days_overdue
FROM checkouts c
JOIN users u ON c.user_id = u.id
JOIN catalog_items ci ON c.item_id = ci.id
WHERE c.status = 'overdue' AND u.email LIKE '%@library.test';

-- Check fines by status
SELECT status, COUNT(*), SUM(amount), SUM(amount_paid)
FROM fines
GROUP BY status;

-- Check items in transit
SELECT location, COUNT(*)
FROM item_copies
WHERE location LIKE 'In Transit%'
GROUP BY location;

-- Check reading program progress
SELECT rp.name, u.first_name, SUM(rle.books_read), SUM(rle.minutes_read), SUM(rle.pages_read)
FROM reading_registrations rr
JOIN reading_programs rp ON rr.program_id = rp.id
JOIN users u ON rr.user_id = u.id
LEFT JOIN reading_log_entries rle ON rle.registration_id = rr.id
WHERE u.email LIKE '%@library.test'
GROUP BY rp.name, u.first_name;

-- Check event states
SELECT title, max_attendees,
       (SELECT COUNT(*) FROM event_registrations WHERE event_id = e.id) as registered,
       is_published
FROM events e
WHERE title LIKE '%FULL%' OR title LIKE '%CANCELLED%' OR title LIKE '%ARCHIVED%';
```

---

## Cleanup

To remove all edge case test data:

```sql
-- Remove test users (this will cascade to related records)
DELETE FROM users WHERE email LIKE '%@library.test';

-- Remove test catalog items
DELETE FROM catalog_items WHERE barcode ~ '^(MAIN|NORTH|SOUTH|EAST|WEST|OVERDUE)-';

-- Remove test events
DELETE FROM events WHERE title IN (
    'Story Time Adventure - FULL',
    'Author Meet & Greet - CANCELLED',
    'Winter Reading Kickoff - ARCHIVED',
    'Tech Tuesday: Introduction to Databases',
    'Database Fundamentals Workshop'
);
```

---

## Notes

- All test user passwords are hashed using bcrypt
- Default password for all test accounts: `password123`
- Test data includes realistic timestamps spread across various dates
- Foreign key relationships properly maintained
- Data follows all database constraints and enum values
- Ready for comprehensive integration and edge case testing

---

**Report Generated:** 2026-01-30
**Script Location:** /opt/lsc/seed_edge_case_data.sql
**Report Location:** /opt/lsc/EDGE_CASE_DATA_REPORT.md
