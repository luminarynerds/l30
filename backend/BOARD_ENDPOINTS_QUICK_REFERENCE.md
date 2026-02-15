# Board Management Endpoints - Quick Reference

## API Base Path
`/api/v1/board`

## Document Endpoints

### 1. Get Document
```
GET /documents/{id}
Authorization: Public (all users)
Returns: BoardDocumentResponse
Status: 200
```

### 2. Publish Document
```
POST /documents/{id}/publish
Authorization: DIRECTOR, STAFF, ADMIN, SUPER_ADMIN
Body: None
Returns: BoardDocumentResponse
Status: 200
```

### 3. Archive Document
```
POST /documents/{id}/archive
Authorization: DIRECTOR, STAFF, ADMIN, SUPER_ADMIN
Body: None
Returns: BoardDocumentResponse
Status: 200
```

## Attendance Endpoints

### 4. Mark Absent
```
POST /meetings/{id}/attendance/mark-absent
Authorization: DIRECTOR, STAFF, ADMIN, SUPER_ADMIN
Query Parameters:
  - user_id: int (required)
  - excused: bool (default: false)
  - reason: str (optional)
Returns: AttendanceResponse
Status: 200
```

### 5. Check In
```
POST /meetings/{id}/attendance/checkin
Authorization: DIRECTOR, STAFF, ADMIN, SUPER_ADMIN
Query Parameters:
  - user_id: int (required)
  - status_value: str 'present'|'tardy' (default: present)
  - attended_remotely: bool (default: false)
  - remote_connection_method: str (optional)
Returns: AttendanceResponse
Status: 200
```

### 6. Check Out
```
POST /meetings/{id}/attendance/checkout
Authorization: DIRECTOR, STAFF, ADMIN, SUPER_ADMIN
Query Parameters:
  - user_id: int (required)
Returns: AttendanceResponse
Status: 200
```

## Minutes Endpoints

### 7. Cancel Meeting
```
POST /meetings/{id}/cancel
Authorization: DIRECTOR, STAFF, ADMIN, SUPER_ADMIN
Query Parameters:
  - reason: str (required)
Returns: {"message": "Meeting cancelled successfully"}
Status: 200
```

### 8. Get Minutes
```
GET /meetings/{id}/minutes
Authorization: Public (all users)
Returns: BoardMinutesResponse
Status: 200 or 404
```

### 9. Approve Minutes
```
POST /meetings/{id}/minutes/approve
Authorization: DIRECTOR, ADMIN, SUPER_ADMIN
Query Parameters:
  - vote_result: str (required, e.g., "Approved 5-0")
Returns: BoardMinutesResponse
Status: 200
```

## cURL Examples

### Document - Get
```bash
curl -X GET http://localhost:8000/api/v1/board/documents/1
```

### Document - Publish
```bash
curl -X POST http://localhost:8000/api/v1/board/documents/1/publish \
  -H "Authorization: Bearer <token>"
```

### Document - Archive
```bash
curl -X POST http://localhost:8000/api/v1/board/documents/1/archive \
  -H "Authorization: Bearer <token>"
```

### Attendance - Mark Absent
```bash
curl -X POST "http://localhost:8000/api/v1/board/meetings/1/attendance/mark-absent?user_id=5&excused=true&reason=Illness" \
  -H "Authorization: Bearer <token>"
```

### Attendance - Check In
```bash
curl -X POST "http://localhost:8000/api/v1/board/meetings/1/attendance/checkin?user_id=5&status_value=present" \
  -H "Authorization: Bearer <token>"
```

### Attendance - Check Out
```bash
curl -X POST "http://localhost:8000/api/v1/board/meetings/1/attendance/checkout?user_id=5" \
  -H "Authorization: Bearer <token>"
```

### Meeting - Cancel
```bash
curl -X POST "http://localhost:8000/api/v1/board/meetings/1/cancel?reason=Weather%20Emergency" \
  -H "Authorization: Bearer <token>"
```

### Minutes - Get
```bash
curl -X GET http://localhost:8000/api/v1/board/meetings/1/minutes
```

### Minutes - Approve
```bash
curl -X POST "http://localhost:8000/api/v1/board/meetings/1/minutes/approve?vote_result=Approved%205-0" \
  -H "Authorization: Bearer <token>"
```

## Error Responses

### 400 Bad Request
- Invalid state transition (e.g., archive a draft document)
- Double-approval or double-cancellation
- Meeting already cancelled
- User not checked in (checkout without checkin)

### 403 Forbidden
- Insufficient permissions for operation
- Minutes approval by creator (separation of duties)

### 404 Not Found
- Document/Meeting/Minutes record not found
- Attendance record not found

### 500 Internal Server Error
- Database transaction failure
- Unexpected server error

## Status Codes Summary

| Code | Meaning |
|------|---------|
| 200 | Success |
| 400 | Business rule violation |
| 403 | Insufficient permissions |
| 404 | Resource not found |
| 500 | Server error |

## Business Rules

### Documents
- Can only publish DRAFT documents
- Can only archive PUBLISHED documents
- Archived documents cannot be modified
- View count increments on GET

### Attendance
- User must exist (check before creating record)
- Cannot checkout without checkin
- Cannot checkin twice
- Remote attendance optional
- Absent/Excused status mutually exclusive

### Minutes
- Cannot approve already approved minutes
- Creator and approver must be different (separation of duties)
- Cannot approve for cancelled meetings
- Vote result required for approval

## Implementation Files

| Endpoint Group | File | Lines |
|---|---|---|
| Documents | documents.py | 128 |
| Attendance | attendance.py | 189 |
| Minutes | minutes.py | 205+ |
| Registration | main.py | 2261 |

## Dependencies

- FastAPI
- SQLAlchemy with async support
- Pydantic schemas
- UserRole enum for authorization
- Transaction support via AsyncSession
