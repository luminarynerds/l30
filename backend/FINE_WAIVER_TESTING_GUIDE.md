# Fine Waiver Endpoint Testing Guide

## Quick Start

This guide provides examples for testing the fine waiver endpoint manually and through automated tests.

## Manual Testing with cURL

### Prerequisites
1. Start the application: `docker-compose up`
2. Get authentication token for a staff member
3. Create a test patron with a fine (or use existing)

### Example: Waive a Fine

#### 1. Get Staff Authentication Token
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "staff@example.com",
    "password": "StaffPassword123!"
  }'
```

Response:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "user": {
    "id": 2,
    "email": "staff@example.com",
    "first_name": "Staff",
    "last_name": "Member",
    "role": "staff"
  }
}
```

#### 2. Waive Fine ID 1
```bash
curl -X POST http://localhost:8000/api/v1/fines/1/waive \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "First-time patron, goodwill waiver"
  }'
```

Response (200 OK):
```json
{
  "id": 1,
  "user_id": 10,
  "checkout_id": 5,
  "fine_type": "overdue",
  "status": "waived",
  "amount": "1.25",
  "amount_paid": "0.00",
  "balance": "0.00",
  "description": "Overdue fine for test item",
  "notes": "[2025-02-25 10:30:00] Waived: First-time patron, goodwill waiver",
  "created_at": "2025-02-20T10:00:00Z",
  "paid_at": null,
  "waived_at": "2025-02-25T10:30:00Z",
  "waived_by_id": 2,
  "patron_name": "John Doe",
  "patron_email": "john@example.com",
  "patron_library_card": "LSC-001234"
}
```

#### 3. Verify Audit Log Entry
```bash
curl -X GET http://localhost:8000/api/v1/audit-logs?action=FEE_WAIVED \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

Response:
```json
{
  "audit_logs": [
    {
      "id": 42,
      "admin_id": 2,
      "admin_email": "staff@example.com",
      "target_user_id": 10,
      "target_user_email": "john@example.com",
      "action": "FEE_WAIVED",
      "details": {
        "fine_id": 1,
        "fine_type": "overdue",
        "amount_waived": "1.25",
        "previous_status": "unpaid",
        "new_status": "waived",
        "waive_reason": "First-time patron, goodwill waiver",
        "patron_id": 10,
        "patron_name": "John Doe"
      },
      "ip_address": "192.168.1.100",
      "user_agent": "curl/7.68.0",
      "created_at": "2025-02-25T10:30:00Z"
    }
  ],
  "total_count": 1
}
```

## Automated Testing

### Run All Waiver Tests
```bash
cd backend
pytest tests/api/v1/staff/test_staff_fines_waive.py -v
```

Output:
```
tests/api/v1/staff/test_staff_fines_waive.py::TestStaffFineWaiverEndpoint::test_waive_fine_with_valid_request PASSED
tests/api/v1/staff/test_staff_fines_waive.py::TestStaffFineWaiverEndpoint::test_waive_fine_status_changes_to_waived PASSED
tests/api/v1/staff/test_staff_fines_waive.py::TestStaffFineWaiverEndpoint::test_waive_fine_creates_audit_log_entry PASSED
tests/api/v1/staff/test_staff_fines_waive.py::TestStaffFineWaiverEndpoint::test_waive_fine_removes_amount_from_outstanding_balance PASSED
tests/api/v1/staff/test_staff_fines_waive.py::TestStaffFineWaiverEndpoint::test_waive_partially_paid_fine PASSED
tests/api/v1/staff/test_staff_fines_waive.py::TestStaffFineWaiverEndpoint::test_cannot_waive_already_paid_fine PASSED
tests/api/v1/staff/test_staff_fines_waive.py::TestStaffFineWaiverEndpoint::test_waive_fine_with_missing_fine_id PASSED

========================= 7 passed in 2.34s =========================
```

### Run with Coverage
```bash
pytest tests/api/v1/staff/test_staff_fines_waive.py -v --cov=app.api.v1.staff_fines --cov-report=term-missing
```

### Run Specific Test
```bash
pytest tests/api/v1/staff/test_staff_fines_waive.py::TestStaffFineWaiverEndpoint::test_waive_fine_with_valid_request -vv
```

## Test Scenarios

### Scenario 1: Successful Waiver of Unpaid Fine

**Input**:
- Fine ID: 1
- Fine Status: unpaid
- Fine Amount: $1.25
- Patron: John Doe
- Staff: Alice Staff
- Reason: "First-time patron, goodwill waiver"

**Expected Output**:
- HTTP Status: 200
- Fine Status: waived
- Fine Balance: $0.00
- AuditLog Entry: Created with FEE_WAIVED action
- Outstanding Balance: Reduced by $1.25

**Verification**:
```sql
-- Verify fine status changed
SELECT id, status, balance, waived_at, waived_by_id
FROM fines WHERE id = 1;
-- Result: 1 | waived | 0.00 | 2025-02-25 10:30:00 | 2

-- Verify audit log created
SELECT admin_id, target_user_id, action, details->>'waive_reason'
FROM audit_logs WHERE action = 'FEE_WAIVED' AND details->>'fine_id' = '1';
-- Result: 2 | 10 | FEE_WAIVED | First-time patron, goodwill waiver

-- Verify outstanding balance
SELECT SUM(amount - amount_paid) as outstanding
FROM fines
WHERE user_id = 10 AND status IN ('unpaid', 'partial');
-- Result: 0.75 (assuming $0.75 in other unpaid fines)
```

---

### Scenario 2: Reject Waiver of Already Paid Fine

**Input**:
- Fine ID: 2
- Fine Status: paid
- Fine Amount: $0.50
- Amount Paid: $0.50

**Expected Output**:
- HTTP Status: 400
- Error Message: "Cannot waive fine 2: fine is already paid in full"
- No Changes to Database

**Verification**:
```bash
curl -X POST http://localhost:8000/api/v1/fines/2/waive \
  -H "Authorization: Bearer <token>" \
  -d '{"reason": "Goodwill"}'
```

Response (400 Bad Request):
```json
{
  "detail": "Cannot waive fine 2: fine is already paid in full"
}
```

---

### Scenario 3: Reject Waiver of Already Waived Fine

**Input**:
- Fine ID: 3
- Fine Status: waived
- Previous Waiver: 2025-02-20 by Staff Member Bob

**Expected Output**:
- HTTP Status: 400
- Error Message: "Cannot waive fine 3: fine is already waived"
- No Changes to Database

---

### Scenario 4: Waive Partially Paid Fine

**Input**:
- Fine ID: 4
- Fine Status: partial
- Fine Amount: $1.00
- Amount Paid: $0.40
- Balance: $0.60

**Expected Output**:
- HTTP Status: 200
- Fine Status: waived
- Fine Balance: $0.00
- Amount Waived: $0.60 (only remaining balance)
- Amount Paid Unchanged: $0.40

---

### Scenario 5: Reject Non-Existent Fine

**Input**:
- Fine ID: 99999

**Expected Output**:
- HTTP Status: 404
- Error Message: "Fine 99999 not found"

---

## Database Queries for Verification

### Check Fine Status
```sql
SELECT
  id,
  user_id,
  status,
  amount,
  amount_paid,
  balance,
  waived_at,
  waived_by_id,
  notes
FROM fines
WHERE id = 1;
```

### Check Audit Log
```sql
SELECT
  id,
  admin_id,
  target_user_id,
  action,
  details,
  created_at
FROM audit_logs
WHERE action = 'FEE_WAIVED'
ORDER BY created_at DESC
LIMIT 10;
```

### Check Outstanding Balance Before/After
```sql
-- Outstanding before waiver
SELECT
  u.first_name || ' ' || u.last_name as patron_name,
  COUNT(*) as unpaid_count,
  SUM(f.amount - f.amount_paid) as total_outstanding
FROM fines f
JOIN users u ON f.user_id = u.id
WHERE f.user_id = 10
  AND f.status IN ('unpaid', 'partial')
GROUP BY u.id;

-- Outstanding after waiver (should be less)
```

### Check All Waivers by Staff Member
```sql
SELECT
  a.id,
  u.first_name || ' ' || u.last_name as staff_name,
  p.first_name || ' ' || p.last_name as patron_name,
  a.details->>'amount_waived' as amount_waived,
  a.details->>'waive_reason' as reason,
  a.created_at
FROM audit_logs a
JOIN users u ON a.admin_id = u.id
JOIN users p ON a.target_user_id = p.id
WHERE a.action = 'FEE_WAIVED'
  AND a.admin_id = 2  -- Staff ID 2
ORDER BY a.created_at DESC;
```

## Integration with Other Systems

### Fine Summary for Patron
After a fine is waived, the patron's fine summary should reflect:
- Reduced outstanding balance
- Fine no longer appears in "unpaid fines" list
- Fine appears in "waived fines" history

```sql
-- Get patron account summary
SELECT
  COUNT(*) as total_fines,
  COUNT(CASE WHEN status = 'unpaid' THEN 1 END) as unpaid_count,
  COUNT(CASE WHEN status = 'waived' THEN 1 END) as waived_count,
  SUM(CASE WHEN status IN ('unpaid', 'partial')
    THEN amount - amount_paid ELSE 0 END) as total_outstanding
FROM fines
WHERE user_id = 10;
```

### Patron Suspension Status
If patron had a suspension due to fines, waiving fines might unblock them:
```sql
-- Check if patron is still suspended
SELECT
  p.id,
  p.first_name,
  SUM(f.amount - f.amount_paid) as outstanding_balance,
  CASE
    WHEN SUM(f.amount - f.amount_paid) > 10.00 THEN 'SUSPENDED'
    ELSE 'ACTIVE'
  END as status
FROM users p
LEFT JOIN fines f ON p.id = f.user_id
  AND f.status IN ('unpaid', 'partial')
WHERE p.id = 10
GROUP BY p.id;
```

## Performance Considerations

### Query Performance
- Fine lookup by ID: O(1) with index on fines.id
- AuditLog insert: O(log n) with index on audit_logs.created_at
- Outstanding balance calculation: O(m) where m = number of patron's fines

### Optimization Tips
1. Use indexes on fines.user_id and fines.status for balance queries
2. Cache patron's outstanding balance in summary table
3. Use database views for common fine queries

## Troubleshooting

### Test Failures

#### Test: `test_waive_fine_with_valid_request`
**Error**: `AssertionError: response.status_code == 200`
**Solution**:
- Check staff user has STAFF or ADMIN role
- Verify fine exists and is not already paid/waived
- Check authentication token is valid

#### Test: `test_waive_fine_creates_audit_log_entry`
**Error**: `AssertionError: audit_log.action == AuditAction.FEE_WAIVED`
**Solution**:
- Verify AuditAction enum includes FEE_WAIVED
- Check audit log entry is created after fine update
- Verify details dictionary is populated correctly

#### Test: `test_waive_fine_removes_amount_from_outstanding_balance`
**Error**: `AssertionError: total_balance_after == Decimal('0.75')`
**Solution**:
- Verify balance calculation: balance = amount - amount_paid
- Check waived fines are excluded from outstanding balance queries
- Ensure all fines are committed to database before querying

### Database Issues

**Connection Error**: `psycopg2.OperationalError: could not connect to server`
- Solution: Verify PostgreSQL is running: `docker-compose ps`
- Check database credentials in TEST_DATABASE_URL

**Migration Error**: `sqlalchemy.exc.ProgrammingError: column "waived_at" does not exist`
- Solution: Run migrations: `alembic upgrade head`

## Conclusion

This testing guide provides comprehensive examples for verifying the fine waiver endpoint works correctly across all scenarios. Use the manual curl examples for development and the automated tests for CI/CD pipelines.

For questions or issues, refer to:
- **Implementation Guide**: `FINE_WAIVER_ENDPOINT_IMPLEMENTATION.md`
- **Test Suite**: `tests/api/v1/staff/test_staff_fines_waive.py`
- **Endpoint Code**: `app/api/v1/staff_fines.py`
