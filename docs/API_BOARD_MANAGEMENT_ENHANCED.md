# Board Management API - Enhanced Implementation

**Version:** 1.0
**Date:** 2026-02-16
**Status:** Phase 1 & 2 Complete

---

## Overview

This document describes the 9 core Board Management API endpoints with audit logging integration. All endpoints include comprehensive audit trail logging for compliance and transparency.

### Audit Logging

All endpoints automatically log actions to `board_audit_logs` table with:
- Who performed the action (user_id)
- What action was performed (action enum)
- What entity was affected (entity_type, entity_id)
- When it occurred (created_at timestamp)
- Detailed context (details JSON field)
- Human-readable notes

---

## Document Endpoints

### 1. GET /api/v1/board/documents/{document_id}

**Description:** Retrieve a board document by ID. Increments view count and logs view.

**Parameters:**
- `document_id` (path, required): Document ID

**Response:** 200 OK
```json
{
  "id": 1,
  "title": "Board Agenda",
  "document_type": "agenda",
  "status": "published",
  "is_public": true,
  "view_count": 42,
  "created_at": "2026-02-16T10:00:00Z",
  "published_date": "2026-02-16T10:15:00Z"
}
```

**Audit Log Created:**
```json
{
  "action": "DOCUMENT_VIEWED",
  "entity_type": "BoardDocument",
  "entity_id": 1,
  "details": {
    "document_title": "Board Agenda",
    "document_type": "agenda",
    "is_public": true,
    "view_count": 42,
    "viewed_at": "2026-02-16T10:30:00Z"
  },
  "notes": "Document 'Board Agenda' viewed (view #42)"
}
```

**Error Cases:**
- 404: Document not found

---

### 2. POST /api/v1/board/documents/{document_id}/publish

**Description:** Publish a document (transition from draft → published)

**Parameters:**
- `document_id` (path, required): Document ID
- **Authentication:** Required (Staff/Admin role)

**Response:** 200 OK
```json
{
  "id": 1,
  "status": "published",
  "published_date": "2026-02-16T10:15:00Z",
  "published_by_id": 5
}
```

**Audit Log Created:**
```json
{
  "action": "DOCUMENT_PUBLISHED",
  "user_id": 5,
  "entity_type": "BoardDocument",
  "entity_id": 1,
  "details": {
    "old_status": "draft",
    "new_status": "published",
    "document_title": "Board Agenda",
    "published_at": "2026-02-16T10:15:00Z",
    "published_by": "John Smith"
  },
  "notes": "Document 'Board Agenda' published by john.smith@library.org"
}
```

**Error Cases:**
- 400: Document already published
- 400: Cannot publish archived document
- 403: Staff access required

---

### 3. POST /api/v1/board/documents/{document_id}/archive

**Description:** Archive a document (transition from published → archived)

**Parameters:**
- `document_id` (path, required): Document ID
- **Authentication:** Required (Staff/Admin role)

**Response:** 200 OK
```json
{
  "id": 1,
  "status": "archived"
}
```

**Audit Log Created:**
```json
{
  "action": "DOCUMENT_ARCHIVED",
  "user_id": 5,
  "entity_type": "BoardDocument",
  "entity_id": 1,
  "details": {
    "old_status": "published",
    "new_status": "archived",
    "document_title": "Board Agenda",
    "archived_at": "2026-02-16T11:00:00Z",
    "archived_by": "John Smith"
  },
  "notes": "Document 'Board Agenda' archived by john.smith@library.org"
}
```

**Error Cases:**
- 400: Document is draft (must publish first)
- 400: Document already archived
- 403: Staff access required

---

## Attendance Endpoints

### 4. POST /api/v1/board/meetings/{meeting_id}/attendance/checkin

**Description:** Check in an attendee to a meeting.

**Parameters:**
- `meeting_id` (path, required): Meeting ID
- `user_id` (query, required): User ID to check in
- `status_value` (query, optional): "present" or "tardy" (default: "present")
- `attended_remotely` (query, optional): Boolean (default: false)
- `remote_connection_method` (query, optional): "zoom", "teams", "phone", etc.
- **Authentication:** Required (Staff/Admin role)

**Response:** 200 OK
```json
{
  "id": 42,
  "meeting_id": 1,
  "user_id": 123,
  "attendance_status": "present",
  "checked_in_at": "2026-02-16T10:15:00Z",
  "attended_remotely": false
}
```

**Audit Log Created:**
```json
{
  "action": "ATTENDANCE_CHECKED_IN",
  "user_id": 5,
  "meeting_id": 1,
  "entity_type": "MeetingAttendance",
  "entity_id": 42,
  "details": {
    "attendance_status": "present",
    "user_id": 123,
    "checked_in_at": "2026-02-16T10:15:00Z",
    "attended_remotely": false,
    "remote_method": null,
    "checked_in_by": "John Smith"
  },
  "notes": "User 123 checked in (in-person)"
}
```

**Error Cases:**
- 400: User already checked in
- 400: Cannot check in to cancelled meeting
- 403: Staff access required

---

### 5. POST /api/v1/board/meetings/{meeting_id}/attendance/checkout

**Description:** Check out an attendee and calculate session duration.

**Parameters:**
- `meeting_id` (path, required): Meeting ID
- `user_id` (query, required): User ID to check out
- **Authentication:** Required (Staff/Admin role)

**Response:** 200 OK
```json
{
  "id": 42,
  "checked_out_at": "2026-02-16T11:30:00Z",
  "attendance_status": "left_early"
}
```

**Audit Log Created:**
```json
{
  "action": "ATTENDANCE_CHECKED_OUT",
  "user_id": 5,
  "meeting_id": 1,
  "entity_type": "MeetingAttendance",
  "entity_id": 42,
  "details": {
    "old_status": "present",
    "new_status": "left_early",
    "user_id": 123,
    "checked_in_at": "2026-02-16T10:15:00Z",
    "checked_out_at": "2026-02-16T11:30:00Z",
    "session_duration_minutes": 75,
    "checked_out_by": "John Smith"
  },
  "notes": "User 123 checked out (session: 75 min)"
}
```

**Error Cases:**
- 400: User has not checked in yet
- 400: User already checked out
- 400: Cannot check out from cancelled meeting
- 403: Staff access required

---

### 6. POST /api/v1/board/meetings/{meeting_id}/attendance/mark-absent

**Description:** Mark an attendee as absent from a meeting.

**Parameters:**
- `meeting_id` (path, required): Meeting ID
- `user_id` (query, required): User ID to mark absent
- `excused` (query, optional): Boolean (default: false)
- `reason` (query, optional): Reason for absence
- **Authentication:** Required (Staff/Admin role)

**Response:** 200 OK
```json
{
  "id": 42,
  "attendance_status": "excused"
}
```

**Audit Log Created:**
```json
{
  "action": "ATTENDANCE_MARKED_ABSENT",
  "user_id": 5,
  "meeting_id": 1,
  "entity_type": "MeetingAttendance",
  "entity_id": 42,
  "details": {
    "old_status": null,
    "new_status": "excused",
    "user_id": 123,
    "excused": true,
    "reason": "Medical appointment",
    "marked_at": "2026-02-16T10:00:00Z",
    "marked_by": "John Smith"
  },
  "notes": "User 123 marked excused: Medical appointment"
}
```

**Error Cases:**
- 400: Cannot modify attendance for cancelled meeting
- 403: Staff access required

---

## Meeting & Minutes Endpoints

### 7. POST /api/v1/board/meetings/{meeting_id}/cancel

**Description:** Cancel a meeting and log cancellation reason.

**Parameters:**
- `meeting_id` (path, required): Meeting ID
- `reason` (query, required): Cancellation reason
- **Authentication:** Required (Staff/Admin role)

**Response:** 200 OK
```json
{
  "message": "Meeting cancelled"
}
```

**Audit Log Created:**
```json
{
  "action": "MEETING_CANCELLED",
  "user_id": 5,
  "meeting_id": 1,
  "entity_type": "BoardMeeting",
  "entity_id": 1,
  "details": {
    "reason": "Emergency building closure due to HVAC failure",
    "cancelled_at": "2026-02-16T09:00:00Z",
    "meeting_title": "February Board Meeting",
    "scheduled_date": "2026-02-17T14:00:00Z",
    "cancelled_by": "John Smith"
  },
  "notes": "Meeting cancelled: Emergency building closure due to HVAC failure"
}
```

**Error Cases:**
- 403: Staff access required

---

### 8. GET /api/v1/board/meetings/{meeting_id}/minutes

**Description:** Retrieve approved minutes for a meeting and log view.

**Parameters:**
- `meeting_id` (path, required): Meeting ID

**Response:** 200 OK
```json
{
  "id": 10,
  "meeting_id": 1,
  "approved": true,
  "approved_at": "2026-02-17T15:30:00Z",
  "approval_vote_result": "Approved 7-0",
  "status": "approved"
}
```

**Audit Log Created:**
```json
{
  "action": "MINUTES_VIEWED",
  "user_id": null,
  "meeting_id": 1,
  "entity_type": "BoardMinutes",
  "entity_id": 10,
  "details": {
    "approved": true,
    "viewed_at": "2026-02-17T16:00:00Z",
    "meeting_title": "February Board Meeting"
  },
  "notes": "Minutes viewed for meeting 'February Board Meeting'"
}
```

**Error Cases:**
- 404: Meeting not found
- 404: Minutes not found for this meeting

---

### 9. POST /api/v1/board/meetings/{meeting_id}/minutes/approve

**Description:** Approve meeting minutes with vote result (admin only, with separation of duties).

**Parameters:**
- `meeting_id` (path, required): Meeting ID
- `vote_result` (query, required): Vote result string (e.g., "Approved 7-0")
- **Authentication:** Required (Admin/Director role)

**Response:** 200 OK
```json
{
  "id": 10,
  "approved": true,
  "approved_at": "2026-02-17T15:30:00Z",
  "approved_by_id": 6,
  "approval_vote_result": "Approved 7-0",
  "status": "approved"
}
```

**Audit Log Created:**
```json
{
  "action": "MINUTES_APPROVED",
  "user_id": 6,
  "meeting_id": 1,
  "entity_type": "BoardMinutes",
  "entity_id": 10,
  "details": {
    "vote_result": "Approved 7-0",
    "approved_at": "2026-02-17T15:30:00Z",
    "approved_by": "Jane Director",
    "created_by_id": 5,
    "meeting_title": "February Board Meeting"
  },
  "notes": "Minutes approved with vote: Approved 7-0"
}
```

**Error Cases:**
- 400: Minutes already approved
- 400: Minutes cannot be approved by creator (separation of duties)
- 403: Director or admin access required
- 404: Minutes not found for meeting

---

## Audit Trail Queries

### Query All Actions for a Meeting
```sql
SELECT * FROM board_audit_logs
WHERE meeting_id = 1
ORDER BY created_at DESC;
```

### Query Actions by User
```sql
SELECT * FROM board_audit_logs
WHERE user_id = 5
ORDER BY created_at DESC;
```

### Query All Views and Approvals
```sql
SELECT * FROM board_audit_logs
WHERE action IN ('DOCUMENT_VIEWED', 'MINUTES_VIEWED', 'MINUTES_APPROVED')
ORDER BY created_at DESC;
```

### Query Changes (Non-View Actions)
```sql
SELECT * FROM board_audit_logs
WHERE action NOT IN ('DOCUMENT_VIEWED', 'MINUTES_VIEWED')
ORDER BY created_at DESC;
```

---

## Compliance & Data Governance

### Audit Log Retention
- Audit logs are permanent and immutable
- Cannot be modified or deleted (compliance requirement)
- Timestamps are server-generated for accuracy

### Data Protection
- User_id is SET NULL if user deleted (preserves audit trail)
- Meeting_id is SET NULL if meeting deleted (preserves audit trail)
- Details JSON captured at action time (historical snapshot)

### Access Control
- View/read operations: Public access, no auth required
- Create/modify operations: Staff/Admin roles required
- Approve operations: Admin/Director roles required
- Separate users required for create/approve (separation of duties)

---

## Rate Limiting & Performance

**Recommended Limits:**
- View operations: 100 per minute per IP
- Modify operations: 10 per minute per user
- Approve operations: 5 per minute per user

**Performance Targets:**
- Read operations: <100ms
- Create/modify: <200ms
- Audit logging adds <50ms overhead

---

## Testing

### Manual Testing
See [BOARD_ENDPOINTS_MANUAL_TEST_CHECKLIST.md](../BOARD_ENDPOINTS_MANUAL_TEST_CHECKLIST.md)

### Integration Tests
```bash
pytest backend/tests/integration/test_board_audit_logging.py -v
```

---

## Deployment Checklist

- [ ] Code reviewed and approved
- [ ] All tests passing (unit + integration)
- [ ] Database migration applied (if any)
- [ ] Audit logs table verified
- [ ] Enum values present in board_audit_log.py
- [ ] Endpoint documentation updated
- [ ] Manual testing completed
- [ ] Performance benchmarks acceptable
- [ ] Backup created before deployment

---

**Document Version:** 1.0
**Last Updated:** 2026-02-16
**Owner:** Board Management Team
