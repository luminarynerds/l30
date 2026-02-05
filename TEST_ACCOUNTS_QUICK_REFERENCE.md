<!--
Title: Test Accounts Quick Reference
Purpose: Test account credentials and usage guide
Owner: QA Team
Last-Reviewed: 2026-02-05
Status: current
Category: testing
-->

# Test Accounts Quick Reference

## Quick Login Credentials

**All test accounts use password:** `password123`

---

## Staff Accounts

| Email | Role | Name | Purpose |
|-------|------|------|---------|
| `staff.circulation@library.test` | STAFF | Sarah CirculationStaff | Full circulation permissions |
| `staff.reader@library.test` | STAFF | Rachel ReaderServices | Reader services permissions |
| `staff.limited@library.test` | STAFF | Lisa LimitedAccess | Limited permissions |
| `admin.test@library.test` | ADMIN | Alex AdminTest | Admin testing |

---

## Patron Test Accounts

| Email | Name | Test Scenario |
|-------|------|---------------|
| `patron.overdue@library.test` | Oliver Overdue | 3 overdue items (60, 30, 5 days) |
| `patron.expiredholds@library.test` | Emily ExpiredHolds | 3 expired holds + 1 ready hold |
| `patron.fines@library.test` | Frank Fines | 7 fines (unpaid, partial, paid, waived) |
| `patron.reader@library.test` | Rebecca Reading | 4 reading program registrations |
| `patron.events@library.test` | Eve Events | Event registrations |

---

## Edge Cases by Account

### Oliver Overdue (patron.overdue@library.test)
- ❌ 60 days overdue: "The Mystery of Late Returns" - $30.00 unpaid
- ❌ 30 days overdue: "Never Returned" - $15.00 (50% paid)
- ⚠️ Damaged book fine: $8.50 unpaid
- **Total owed: $45.50**

### Emily ExpiredHolds (patron.expiredholds@library.test)
- ❌ Expired 8 days ago: PostgreSQL Performance Tuning
- ❌ Expired 3 days ago: Advanced SQL Queries
- ⏰ Expires TODAY: NoSQL for Beginners (READY for pickup)

### Frank Fines (patron.fines@library.test)
- ❌ Currently 5 days overdue: Database Design Fundamentals - $2.50
- ✅ Lost item fine: $45.00 (PAID in full via cash)
- ⭕ Damaged item: $12.00 (WAIVED by staff)
- 🔄 Partial payment: $20.00 other fees (paid $5.00 of $20.00)
- **Total owed: $17.50**

### Rebecca Reading (patron.reader@library.test)
- ✅ Winter 2025: **100% complete** (500/500 minutes)
- 🔄 Summer 2026: **60% complete** (6/10 books)
- 🌟 Teen Challenge: **120% complete** (2400/2000 pages - EXCEEDED!)
- 📚 Total: 23 books logged, 3,020 minutes, 2,755 pages

### Eve Events (patron.events@library.test)
- 📅 Registered for "Tech Tuesday: Introduction to Databases"
- 🔄 Summer Reading: **10% complete** (1/10 books)
- ❌ Cancelled hold: Graph Databases Explained

---

## Branch Locations

1. **Main Branch** - 3 items
2. **North Branch** - 1 item (+ 1 in transit TO South)
3. **South Branch** - 1 item (+ 1 in transit TO East)
4. **East Branch** - 1 item
5. **West Branch** - 1 item (+ 1 in transit TO Main)

---

## Events to Test

| Event | Status | Capacity | Date |
|-------|--------|----------|------|
| Story Time Adventure | **FULL** | 20/20 | +5 days |
| Author Meet & Greet | **CANCELLED** | 3 registrations | +10 days |
| Winter Reading Kickoff | **ARCHIVED** | 45 registrations (30 attended) | -60 days |
| Tech Tuesday: Databases | Open | 5/15 | +15 days |
| Database Fundamentals | Open | 0/20 | Future |

---

## Quick Test Scenarios

### Test Overdue Processing
```sql
SELECT * FROM checkouts
WHERE user_id = (SELECT id FROM users WHERE email = 'patron.overdue@library.test')
AND status = 'overdue';
```

### Test Fine Management
```sql
SELECT * FROM fines
WHERE user_id = (SELECT id FROM users WHERE email = 'patron.fines@library.test');
```

### Test Hold Expiration
```sql
SELECT * FROM holds
WHERE user_id = (SELECT id FROM users WHERE email = 'patron.expiredholds@library.test')
AND status IN ('expired', 'ready');
```

### Test Reading Progress
```sql
SELECT rp.name, SUM(rle.books_read), SUM(rle.minutes_read), SUM(rle.pages_read)
FROM reading_registrations rr
JOIN reading_programs rp ON rr.program_id = rp.id
LEFT JOIN reading_log_entries rle ON rle.registration_id = rr.id
WHERE rr.user_id = (SELECT id FROM users WHERE email = 'patron.reader@library.test')
GROUP BY rp.name;
```

### Test Items in Transit
```sql
SELECT location, barcode, catalog_item_id
FROM item_copies
WHERE location LIKE 'In Transit%';
```

---

## Summary Statistics

- **Test Users**: 9 (4 staff, 5 patrons)
- **Test Catalog Items**: 7
- **Items in Transit**: 3
- **Overdue Checkouts**: 3 (8 total including existing)
- **Total Fines**: 14 (7 unpaid, 3 partial, 2 paid, 2 waived)
- **Holds**: 16 (5 pending, 3 ready, 3 expired, 3 fulfilled, 2 cancelled)
- **Reading Programs**: 3
- **Reading Registrations**: 4 (with 24 log entries)
- **Events**: 5 (1 full, 1 cancelled, 1 archived, 2 open)
- **Event Registrations**: 73
- **Payment Records**: 3

---

## Files

- **Seed Script**: `/opt/lsc/seed_edge_case_data.sql`
- **Full Report**: `/opt/lsc/EDGE_CASE_DATA_REPORT.md`
- **Quick Reference**: `/opt/lsc/TEST_ACCOUNTS_QUICK_REFERENCE.md`

---

**Last Updated**: 2026-01-30
