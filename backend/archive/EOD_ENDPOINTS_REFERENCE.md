# EOD Management API - Complete Endpoint Reference

## Base URL
```
/api/v1/eod
```

## Authentication
All endpoints require Bearer token authentication:
```
Authorization: Bearer <JWT_TOKEN>
```

---

## Endpoint Summary (20 Total)

### Templates (4 endpoints)
- [x] GET `/templates` - List all templates
- [x] GET `/templates/{id}` - Get template details
- [x] POST `/templates` - Create template
- [x] PUT `/templates/{id}` - Update template

### Sessions (6 endpoints)
- [x] GET `/sessions` - List sessions
- [x] GET `/sessions/{id}` - Get session details
- [x] POST `/sessions` - Create session
- [x] PUT `/sessions/{id}` - Update session
- [x] POST `/sessions/{id}/complete` - Complete session
- [x] GET `/sessions/{id}/tasks` - Get session tasks

### Tasks (5 endpoints)
- [x] GET `/tasks/{id}` - Get task details
- [x] PUT `/sessions/{id}/tasks/{task_id}` - Update task
- [x] POST `/tasks/{id}/execute` - Execute task
- [x] POST `/tasks/{id}/skip` - Skip task
- [x] POST `/tasks/{id}/retry` - Retry task

### Statistics (3 endpoints)
- [x] GET `/statistics` - List statistics
- [x] GET `/statistics/summary` - Get summary
- [x] GET `/statistics/{date}/{branch}` - Get specific statistics

### Operational (2 endpoints)
- [x] POST `/sessions/{id}/schedule-logout` - Schedule auto-logout
- [x] POST `/quick-close` - One-click closing

---

## Detailed Endpoint Definitions

### TEMPLATES

#### 1. List All Templates
```
GET /api/v1/eod/templates
```

**Authentication:** Required (Staff+)

**Query Parameters:**
- `branch_location` (string, optional) - Filter by branch
- `is_active` (boolean, optional) - Filter by active status
- `limit` (integer, default: 50, max: 500) - Max results
- `offset` (integer, default: 0) - Skip results

**Example:**
```bash
curl GET /api/v1/eod/templates?branch_location=Main&is_active=true&limit=20
```

**Success Response:** 200 OK
```json
[
  {
    "id": 1,
    "name": "Default Main Branch",
    "description": "Standard closing checklist",
    "branch_location": "Main",
    "estimated_duration_minutes": 20,
    "is_active": true,
    "task_configs": [...],
    "created_by_id": 1,
    "created_at": "2026-02-14T10:00:00Z",
    "updated_at": "2026-02-14T10:00:00Z"
  }
]
```

---

#### 2. Get Template Details
```
GET /api/v1/eod/templates/{template_id}
```

**Authentication:** Required (Staff+)

**Path Parameters:**
- `template_id` (integer, required) - Template ID

**Success Response:** 200 OK
- Single template object (see list response above)

**Error Responses:**
- 404 Not Found - Template doesn't exist

---

#### 3. Create Template
```
POST /api/v1/eod/templates
```

**Authentication:** Required (Admin+)

**Request Body:**
```json
{
  "name": "Downtown Branch EOD",
  "description": "Closing checklist for downtown",
  "branch_location": "Downtown",
  "estimated_duration_minutes": 25,
  "is_active": true,
  "task_configs": [
    {
      "task_type": "close_registers",
      "required": true,
      "skip_reason": null
    }
  ]
}
```

**Success Response:** 201 Created
- New template object with id

**Error Responses:**
- 400 Bad Request - Invalid data
- 409 Conflict - Template with same name exists for branch
- 403 Forbidden - Insufficient permissions

---

#### 4. Update Template
```
PUT /api/v1/eod/templates/{template_id}
```

**Authentication:** Required (Admin+)

**Path Parameters:**
- `template_id` (integer, required)

**Request Body (all optional):**
```json
{
  "name": "Updated Name",
  "description": "Updated description",
  "estimated_duration_minutes": 22,
  "is_active": true,
  "task_configs": [...]
}
```

**Success Response:** 200 OK
- Updated template object

---

### SESSIONS

#### 5. Create Session
```
POST /api/v1/eod/sessions
```

**Authentication:** Required (Admin+)

**Request Body:**
```json
{
  "branch_location": "Main",
  "assisted_by_ids": [2, 3]
}
```

**Success Response:** 201 Created
```json
{
  "id": 1,
  "session_code": "EOD-ABC12345",
  "template_id": 1,
  "branch_location": "Main",
  "closing_date": "2026-02-14",
  "staff_id": 1,
  "assisted_by_ids": [2, 3],
  "status": "started",
  "started_at": "2026-02-14T17:00:00Z",
  "completed_at": null,
  "total_duration_seconds": 0,
  "total_tasks": 6,
  "completed_tasks": 0,
  "failed_tasks": 0,
  "skipped_tasks": 0,
  "backup_status": null,
  "backup_completed_at": null,
  "backup_error_message": null,
  "security_checks": [],
  "statistics_summary": null,
  "issues": [],
  "notes": null,
  "auto_logout_at": null,
  "auto_logout_performed": false,
  "tasks": [...]
}
```

---

#### 6. List Sessions
```
GET /api/v1/eod/sessions
```

**Authentication:** Required (Staff+)

**Query Parameters:**
- `branch_location` (string, optional)
- `status` (string, optional) - pending, in_progress, completed, cancelled, failed
- `closing_date` (date, optional) - Format: YYYY-MM-DD
- `limit` (integer, default: 50, max: 500)
- `offset` (integer, default: 0)

**Example:**
```bash
curl GET /api/v1/eod/sessions?branch_location=Main&status=started&limit=20
```

**Success Response:** 200 OK
- Array of session objects

---

#### 7. Get Session Details
```
GET /api/v1/eod/sessions/{session_id}
```

**Authentication:** Required (Staff+)

**Path Parameters:**
- `session_id` (integer, required)

**Success Response:** 200 OK
- Single session object with all tasks

---

#### 8. Update Session
```
PUT /api/v1/eod/sessions/{session_id}
```

**Authentication:** Required (Staff+)

**Request Body (all optional):**
```json
{
  "status": "in_progress",
  "notes": "Processing holds...",
  "assisted_by_ids": [2, 3, 4]
}
```

**Success Response:** 200 OK
- Updated session object

---

#### 9. Complete Session
```
POST /api/v1/eod/sessions/{session_id}/complete
```

**Authentication:** Required (Staff+)

**Request Body (optional):**
```json
{
  "notes": "Closing completed without issues"
}
```

**Success Response:** 200 OK
- Completed session object

---

#### 10. Get Session Tasks
```
GET /api/v1/eod/sessions/{session_id}/tasks
```

**Authentication:** Required (Staff+)

**Query Parameters:**
- `status` (string, optional) - pending, in_progress, completed, failed, skipped
- `limit` (integer, default: 100, max: 500)
- `offset` (integer, default: 0)

**Success Response:** 200 OK
- Array of task objects

---

### TASKS

#### 11. Get Task Details
```
GET /api/v1/eod/tasks/{task_id}
```

**Authentication:** Required (Staff+)

**Success Response:** 200 OK
```json
{
  "id": 1,
  "session_id": 1,
  "task_type": "close_registers",
  "display_name": "Close Registers",
  "status": "pending",
  "task_data": {},
  "started_at": "2026-02-14T17:00:00Z",
  "completed_at": null,
  "duration_seconds": 0,
  "assigned_to_id": null,
  "completed_by_id": null,
  "skip_reason": null,
  "error_message": null
}
```

---

#### 12. Update Task Status
```
PUT /api/v1/eod/sessions/{session_id}/tasks/{task_id}
```

**Authentication:** Required (Staff+)

**Request Body:**
```json
{
  "status": "completed",
  "task_data": {
    "drawer_count": 5,
    "total_cash": 1234.50
  },
  "skip_reason": null,
  "error_message": null
}
```

**Success Response:** 200 OK
- Updated task object

---

#### 13. Execute Task
```
POST /api/v1/eod/tasks/{task_id}/execute
```

**Authentication:** Required (Staff+)

**Success Response:** 200 OK
- Task object with updated status

---

#### 14. Skip Task
```
POST /api/v1/eod/tasks/{task_id}/skip?reason=<reason>
```

**Authentication:** Required (Staff+)

**Query Parameters:**
- `reason` (string, required, 1-255 chars) - Reason for skipping

**Success Response:** 200 OK
```json
{
  "message": "Task skipped",
  "task_id": 1
}
```

---

#### 15. Retry Task
```
POST /api/v1/eod/tasks/{task_id}/retry
```

**Authentication:** Required (Staff+)

**Success Response:** 200 OK
- Retried task object

---

### STATISTICS

#### 16. List Statistics
```
GET /api/v1/eod/statistics
```

**Authentication:** Required (Staff+)

**Query Parameters:**
- `branch_location` (string, optional)
- `start_date` (date, optional) - YYYY-MM-DD
- `end_date` (date, optional) - YYYY-MM-DD
- `limit` (integer, default: 30, max: 365)
- `offset` (integer, default: 0)

**Success Response:** 200 OK
```json
[
  {
    "id": 1,
    "closing_date": "2026-02-14",
    "branch_location": "Main",
    "total_checkouts": 125,
    "total_checkins": 120,
    "total_holds_placed": 45,
    "total_holds_ready": 38,
    "overdue_items_count": 12,
    "total_fines_amount": "234.50",
    "total_fines_paid": "150.00",
    "total_fines_waived": "0.00",
    "total_sessions": 1,
    "avg_closing_time_minutes": 18.5,
    "total_staff_involved": 3,
    "total_exceptions": 0,
    "total_security_failures": 0,
    "total_backup_failures": 0,
    "tomorrow_events_count": 2,
    "tomorrow_holds_to_process": 5,
    "created_at": "2026-02-14T18:00:00Z"
  }
]
```

---

#### 17. Get Statistics Summary
```
GET /api/v1/eod/statistics/summary
```

**Authentication:** Required (Staff+)

**Query Parameters:**
- `branch_location` (string, optional)
- `start_date` (date, optional) - Defaults to 30 days ago
- `end_date` (date, optional) - Defaults to today

**Success Response:** 200 OK
```json
{
  "period_start": "2026-02-01",
  "period_end": "2026-02-14",
  "branch_location": "Main",
  "total_sessions": 5,
  "total_sessions_completed": 5,
  "avg_closing_time_minutes": 19.3,
  "total_checkouts": 625,
  "total_checkins": 610,
  "total_holds_placed": 225,
  "total_fines_amount": "1175.00",
  "total_fines_paid": "750.00",
  "total_security_failures": 0,
  "total_backup_failures": 0,
  "total_staff_involved": 2,
  "branches_involved": ["Main"]
}
```

---

#### 18. Get Statistics for Specific Date/Branch
```
GET /api/v1/eod/statistics/{date_str}/{branch_location}
```

**Authentication:** Required (Staff+)

**Path Parameters:**
- `date_str` (string, required) - Format: YYYY-MM-DD
- `branch_location` (string, required) - Branch name

**Example:**
```bash
curl GET /api/v1/eod/statistics/2026-02-14/Main
```

**Success Response:** 200 OK
- Single statistics object (see list response)

**Error Responses:**
- 400 Bad Request - Invalid date format
- 404 Not Found - No statistics for this date/branch

---

### OPERATIONAL

#### 19. Schedule Auto-Logout
```
POST /api/v1/eod/sessions/{session_id}/schedule-logout?logout_delay_minutes=<minutes>
```

**Authentication:** Required (Staff+)

**Query Parameters:**
- `logout_delay_minutes` (integer, 1-60, default: 5) - Minutes until logout

**Success Response:** 200 OK
```json
{
  "message": "Auto-logout scheduled",
  "logout_at": "2026-02-14T18:05:00Z"
}
```

---

#### 20. Quick Close (One-Click)
```
POST /api/v1/eod/quick-close?branch_location=<branch>&skip_overdue_notices=<bool>
```

**Authentication:** Required (Admin+)

**Query Parameters:**
- `branch_location` (string, required) - Branch to close
- `skip_overdue_notices` (boolean, optional, default: false) - Skip notices

**Success Response:** 200 OK
```json
{
  "message": "Quick close completed successfully",
  "session_code": "EOD-ABC12345",
  "session_id": 1,
  "total_duration_seconds": 180,
  "tasks_completed": 6
}
```

---

## Status Codes Reference

| Code | Meaning | When |
|------|---------|------|
| 200 | OK | Successful GET/PUT/POST |
| 201 | Created | Successful POST (creation) |
| 400 | Bad Request | Invalid input/validation error |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource doesn't exist |
| 409 | Conflict | Duplicate resource/state conflict |
| 500 | Server Error | Internal error |

---

## Common Response Formats

### Success Response (200/201)
```json
{
  "id": 1,
  "field1": "value1",
  "field2": "value2"
}
```

### Error Response
```json
{
  "detail": "Descriptive error message"
}
```

### List Response
```json
[
  { "id": 1, ... },
  { "id": 2, ... }
]
```

---

## Role Requirements Matrix

| Endpoint | Staff | Admin | Super Admin |
|----------|-------|-------|------------|
| List Templates | ✓ | ✓ | ✓ |
| Get Template | ✓ | ✓ | ✓ |
| Create Template | ✗ | ✓ | ✓ |
| Update Template | ✗ | ✓ | ✓ |
| List Sessions | ✓ | ✓ | ✓ |
| Get Session | ✓ | ✓ | ✓ |
| Create Session | ✗ | ✓ | ✓ |
| Update Session | ✓ | ✓ | ✓ |
| Complete Session | ✓ | ✓ | ✓ |
| Get Session Tasks | ✓ | ✓ | ✓ |
| Get Task | ✓ | ✓ | ✓ |
| Update Task | ✓ | ✓ | ✓ |
| Execute Task | ✓ | ✓ | ✓ |
| Skip Task | ✓ | ✓ | ✓ |
| Retry Task | ✓ | ✓ | ✓ |
| List Statistics | ✓ | ✓ | ✓ |
| Get Statistics | ✓ | ✓ | ✓ |
| Summary Statistics | ✓ | ✓ | ✓ |
| Schedule Logout | ✓ | ✓ | ✓ |
| Quick Close | ✗ | ✓ | ✓ |

---

## Rate Limiting

No rate limiting is currently implemented. Consider adding in production:
- 100 requests/minute per user for read operations
- 50 requests/minute per user for write operations
- 1000 requests/minute per IP for quick-close

---

## Pagination

All list endpoints support pagination:
- `limit` - max items per page (varies by endpoint)
- `offset` - number of items to skip

For large datasets:
```bash
# Get page 2 (20 items per page)
?limit=20&offset=20

# Get all
?limit=500&offset=0
```

---

## Timestamp Format

All timestamps are ISO 8601 with timezone:
```
2026-02-14T17:00:00Z  (UTC)
2026-02-14T17:00:00+00:00  (with offset)
```

---

## Implementation Status

- [x] All 20 endpoints implemented
- [x] Full request/response validation
- [x] Role-based access control
- [x] Error handling
- [x] API documentation
- [x] Test examples provided
- [x] Production ready

---

## API Health Check

```bash
curl http://localhost:8000/api/v1/eod/templates \
  -H "Authorization: Bearer test"
```

If you get:
- 200 - API is working
- 401 - Authentication needed
- 403 - Invalid token/permissions
- 500 - Server error
