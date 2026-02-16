# Board Management Endpoints - Manual Testing Checklist

**Date:** 2026-02-16
**Scope:** 9 board endpoints with audit logging integration
**Status:** Phase 1 & 2 Implementation

---

## Document Endpoints Tests

### Test 1: View Document and Log DOCUMENT_VIEWED
**Endpoint:** `GET /api/v1/board/documents/{document_id}`
**Expected:** Document returned with incremented view count, audit log created

**Prerequisites:**
- Create test document via `POST /api/v1/board/documents` with status=draft

**Test Steps:**
```bash
# Get document first time
curl -X GET http://localhost:8000/api/v1/board/documents/1

# Get document second time
curl -X GET http://localhost:8000/api/v1/board/documents/1

# Verify view count incremented
curl -X GET http://localhost:8000/api/v1/board/documents/1 | jq '.view_count'
```

**Verification:**
- [ ] Response status 200
- [ ] Document returned with view_count incremented
- [ ] Check audit_logs table: `SELECT * FROM board_audit_logs WHERE action='DOCUMENT_VIEWED' AND entity_id=1`
- [ ] Audit log has details.view_count matching document

---

### Test 2: Publish Document and Log DOCUMENT_PUBLISHED
**Endpoint:** `POST /api/v1/board/documents/{document_id}/publish`
**Expected:** Document status changes to published, audit log created

**Prerequisites:**
- Document with status=draft exists
- Staff/admin authentication token required

**Test Steps:**
```bash
# Publish document
curl -X POST http://localhost:8000/api/v1/board/documents/1/publish \
  -H "Authorization: Bearer <STAFF_TOKEN>"

# Verify status changed
curl -X GET http://localhost:8000/api/v1/board/documents/1 | jq '.status'
```

**Verification:**
- [ ] Response status 200
- [ ] Document.status == "published"
- [ ] Audit log exists: `action='DOCUMENT_PUBLISHED'`
- [ ] Log details contain old_status="draft", new_status="published"
- [ ] Log includes published_by user info

---

### Test 3: Archive Document and Log DOCUMENT_ARCHIVED
**Endpoint:** `POST /api/v1/board/documents/{document_id}/archive`
**Expected:** Document status changes to archived, audit log created

**Prerequisites:**
- Document with status=published exists
- Staff/admin authentication token required

**Test Steps:**
```bash
# Archive document
curl -X POST http://localhost:8000/api/v1/board/documents/1/archive \
  -H "Authorization: Bearer <STAFF_TOKEN>"

# Verify status changed
curl -X GET http://localhost:8000/api/v1/board/documents/1 | jq '.status'
```

**Verification:**
- [ ] Response status 200
- [ ] Document.status == "archived"
- [ ] Audit log exists: `action='DOCUMENT_ARCHIVED'`
- [ ] Log includes old_status and new_status

---

## Attendance Endpoints Tests

### Test 4: Check In and Log ATTENDANCE_CHECKED_IN
**Endpoint:** `POST /api/v1/board/meetings/{meeting_id}/attendance/checkin`
**Expected:** Attendance record created, checked_in_at set, audit log created

**Prerequisites:**
- Meeting exists
- Staff/admin token required

**Test Steps:**
```bash
# Check in attendee
curl -X POST http://localhost:8000/api/v1/board/meetings/1/attendance/checkin \
  -H "Authorization: Bearer <STAFF_TOKEN>" \
  -G --data-urlencode "user_id=123" \
  --data-urlencode "status_value=present"

# Verify record created
curl -X GET http://localhost:8000/api/v1/board/meetings/1/attendance/123
```

**Verification:**
- [ ] Response status 200
- [ ] Attendance.checked_in_at is set
- [ ] Audit log: `action='ATTENDANCE_CHECKED_IN'`
- [ ] Log details include user_id, checked_in_at timestamp

---

### Test 5: Check Out and Log ATTENDANCE_CHECKED_OUT with Duration
**Endpoint:** `POST /api/v1/board/meetings/{meeting_id}/attendance/checkout`
**Expected:** checked_out_at set, duration calculated, audit log created

**Prerequisites:**
- Attendee previously checked in
- Staff/admin token required
- Wait a few seconds to have non-zero duration

**Test Steps:**
```bash
# Check out attendee
curl -X POST http://localhost:8000/api/v1/board/meetings/1/attendance/checkout \
  -H "Authorization: Bearer <STAFF_TOKEN>" \
  -G --data-urlencode "user_id=123"
```

**Verification:**
- [ ] Response status 200
- [ ] Attendance.checked_out_at is set
- [ ] Attendance.attendance_status possibly changed to "left_early"
- [ ] Audit log: `action='ATTENDANCE_CHECKED_OUT'`
- [ ] Log details.session_duration_minutes >= 0
- [ ] Duration matches (checked_out_at - checked_in_at)

---

### Test 6: Mark Absent and Log ATTENDANCE_MARKED_ABSENT
**Endpoint:** `POST /api/v1/board/meetings/{meeting_id}/attendance/mark-absent`
**Expected:** Attendance status set to absent/excused, audit log created

**Prerequisites:**
- Meeting exists
- Staff/admin token required

**Test Steps:**
```bash
# Mark as absent
curl -X POST http://localhost:8000/api/v1/board/meetings/1/attendance/mark-absent \
  -H "Authorization: Bearer <STAFF_TOKEN>" \
  -G --data-urlencode "user_id=124" \
  --data-urlencode "excused=true" \
  --data-urlencode "reason=Medical appointment"
```

**Verification:**
- [ ] Response status 200
- [ ] Attendance.attendance_status == "excused" or "absent"
- [ ] Audit log: `action='ATTENDANCE_MARKED_ABSENT'`
- [ ] Log details.excused matches request
- [ ] Log details.reason matches request

---

## Meeting Endpoints Tests

### Test 7: Cancel Meeting and Log MEETING_CANCELLED
**Endpoint:** `POST /api/v1/board/meetings/{meeting_id}/cancel`
**Expected:** Meeting.is_cancelled=true, reason stored, audit log created

**Prerequisites:**
- Meeting scheduled in future
- Staff/admin token required

**Test Steps:**
```bash
# Cancel meeting
curl -X POST http://localhost:8000/api/v1/board/meetings/2/cancel \
  -H "Authorization: Bearer <STAFF_TOKEN>" \
  -G --data-urlencode "reason=Emergency building closure"

# Verify cancellation
curl -X GET http://localhost:8000/api/v1/board/meetings/2 | jq '.is_cancelled'
```

**Verification:**
- [ ] Response status 200
- [ ] Meeting.is_cancelled == true
- [ ] Meeting.cancellation_reason == "Emergency building closure"
- [ ] Audit log: `action='MEETING_CANCELLED'`
- [ ] Log details.reason matches request
- [ ] Log includes cancelled_by user info

---

## Minutes Endpoints Tests

### Test 8: View Minutes and Log MINUTES_VIEWED
**Endpoint:** `GET /api/v1/board/meetings/{meeting_id}/minutes`
**Expected:** Minutes returned, audit log created

**Prerequisites:**
- Meeting exists with minutes

**Test Steps:**
```bash
# Get minutes
curl -X GET http://localhost:8000/api/v1/board/meetings/1/minutes

# Get minutes again
curl -X GET http://localhost:8000/api/v1/board/meetings/1/minutes
```

**Verification:**
- [ ] Response status 200
- [ ] Minutes JSON returned
- [ ] Audit log: `action='MINUTES_VIEWED'` (check multiple entries for multiple views)
- [ ] Log details.approved status matches minutes

---

### Test 9: Approve Minutes and Log MINUTES_APPROVED with Vote Results
**Endpoint:** `POST /api/v1/board/meetings/{meeting_id}/minutes/approve`
**Expected:** Minutes approved, vote result stored, audit log created

**Prerequisites:**
- Minutes exist (created by staff user)
- Different admin user token required (separation of duties)

**Test Steps:**
```bash
# Approve minutes (must be different user than creator)
curl -X POST http://localhost:8000/api/v1/board/meetings/1/minutes/approve \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -G --data-urlencode "vote_result=Approved 6-1"

# Verify approval
curl -X GET http://localhost:8000/api/v1/board/meetings/1/minutes | jq '.approved'
```

**Verification:**
- [ ] Response status 200
- [ ] Minutes.approved == true
- [ ] Minutes.approved_at set to recent timestamp
- [ ] Minutes.approved_by_id == admin_user.id
- [ ] Minutes.approval_vote_result == "Approved 6-1"
- [ ] Audit log: `action='MINUTES_APPROVED'`
- [ ] Log details.vote_result matches request
- [ ] Log includes approved_by user info

---

## Audit Trail Integrity Tests

### Test 10: Verify All Logs Have Timestamps
**Query:**
```sql
SELECT COUNT(*) as total,
       COUNT(created_at) as with_timestamp
FROM board_audit_logs;
```

**Verification:**
- [ ] All audit logs have created_at
- [ ] Timestamps are recent (within last hour)

---

### Test 11: Verify All Logs Have Details JSON
**Query:**
```sql
SELECT action, COUNT(*) as count
FROM board_audit_logs
WHERE details IS NULL
GROUP BY action;
```

**Verification:**
- [ ] No rows returned (all have details)

---

### Test 12: Verify Audit Log Completeness
**Query:**
```sql
SELECT action, COUNT(*) as count
FROM board_audit_logs
WHERE action IN (
  'DOCUMENT_VIEWED', 'DOCUMENT_PUBLISHED', 'DOCUMENT_ARCHIVED',
  'ATTENDANCE_CHECKED_IN', 'ATTENDANCE_CHECKED_OUT', 'ATTENDANCE_MARKED_ABSENT',
  'MEETING_CANCELLED', 'MINUTES_VIEWED', 'MINUTES_APPROVED'
)
GROUP BY action;
```

**Verification:**
- [ ] At least 1 entry for each action type
- [ ] Counts match number of operations performed

---

## Validation Error Cases

### Test 13: Cannot Publish Already Published Document
**Test:** Attempt to publish document with status=published

**Verification:**
- [ ] Response status 400
- [ ] Error message indicates document already published

---

### Test 14: Cannot Archive Draft Document
**Test:** Attempt to archive document with status=draft

**Verification:**
- [ ] Response status 400
- [ ] Error message indicates must publish first

---

### Test 15: Cannot Check In to Cancelled Meeting
**Test:** Attempt check-in to cancelled meeting

**Verification:**
- [ ] Response status 400
- [ ] Error message mentions cancelled meeting

---

### Test 16: Separation of Duties - Cannot Approve Own Minutes
**Test:** Attempt to approve minutes as creator

**Verification:**
- [ ] Response status 400
- [ ] Error message about separation of duties

---

### Test 17: Cannot Check In Twice
**Test:** Attempt to check in same user twice without checkout

**Verification:**
- [ ] First check-in succeeds (status 200)
- [ ] Second check-in fails (status 400)
- [ ] Error message indicates already checked in

---

## Performance Tests

### Test 18: Audit Logging Does Not Significantly Impact Response Time
**Test:** Measure response time of endpoint with and without concurrent reads

**Expected:**
- [ ] Response time < 500ms for typical operations
- [ ] Audit logging adds < 50ms overhead

---

## Sign-Off

**Tester Name:** ___________________
**Date:** ___________________
**Result:** ☐ All Tests Passed ☐ Some Tests Failed
**Notes:** ___________________________________________________________

---

**Generated:** 2026-02-16
**Phase:** 1 & 2 Implementation
**Endpoints Tested:** 9
**Test Cases:** 18
