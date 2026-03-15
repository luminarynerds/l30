# EOD Management API - Testing Guide

## Overview

This document provides curl examples for testing all end-of-day management API endpoints.

### Base URL

```
http://localhost:8000/api/v1/eod
```

### Authentication

All endpoints require authentication. Include the JWT token in the Authorization header:

```bash
-H "Authorization: Bearer YOUR_JWT_TOKEN"
-H "Content-Type: application/json"
```

### Common Query Parameters

- `limit`: Maximum results (default varies)
- `offset`: Skip N results (default: 0)

---

## EOD Templates

Templates define the standard checklist of tasks for branch closings.

### 1. List All Templates

```bash
curl -X GET "http://localhost:8000/api/v1/eod/templates?branch_location=Main&is_active=true&limit=20" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Query Parameters:**
- `branch_location` (optional): Filter by branch location
- `is_active` (optional): Filter by active status (true/false)
- `limit` (optional, default 50, max 500)
- `offset` (optional, default 0)

**Response:**
```json
[
  {
    "id": 1,
    "name": "Default Main Branch",
    "description": "Standard closing checklist for main branch",
    "branch_location": "Main",
    "estimated_duration_minutes": 20,
    "is_active": true,
    "task_configs": [
      {
        "task_type": "close_registers",
        "required": true,
        "skip_reason": null
      }
    ],
    "created_by_id": 1,
    "created_at": "2026-02-14T10:00:00Z",
    "updated_at": "2026-02-14T10:00:00Z"
  }
]
```

### 2. Get Template Details

```bash
curl -X GET "http://localhost:8000/api/v1/eod/templates/1" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response:** Single template object (see above)

### 3. Create New Template

**Requires:** Admin role

```bash
curl -X POST "http://localhost:8000/api/v1/eod/templates" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Downtown Branch EOD",
    "description": "Closing checklist for downtown location",
    "branch_location": "Downtown",
    "estimated_duration_minutes": 25,
    "is_active": true,
    "task_configs": [
      {
        "task_type": "close_registers",
        "required": true,
        "skip_reason": null
      },
      {
        "task_type": "process_holds",
        "required": true,
        "skip_reason": null
      },
      {
        "task_type": "backup_confirmation",
        "required": true,
        "skip_reason": null
      },
      {
        "task_type": "security_check",
        "required": true,
        "skip_reason": null
      }
    ]
  }'
```

### 4. Update Template

**Requires:** Admin role

```bash
curl -X PUT "http://localhost:8000/api/v1/eod/templates/1" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Updated Main Branch Template",
    "estimated_duration_minutes": 22,
    "is_active": true
  }'
```

---

## EOD Sessions

Sessions represent individual closing procedures.

### 5. Create New Session

**Requires:** Admin role

```bash
curl -X POST "http://localhost:8000/api/v1/eod/sessions" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "branch_location": "Main",
    "assisted_by_ids": [2, 3]
  }'
```

**Response:**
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
  "tasks": [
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
  ]
}
```

### 6. List Sessions

```bash
curl -X GET "http://localhost:8000/api/v1/eod/sessions?branch_location=Main&status=started&limit=20" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Query Parameters:**
- `branch_location` (optional): Filter by branch
- `status` (optional): started, in_progress, completed, cancelled, failed
- `closing_date` (optional): Filter by date (YYYY-MM-DD)
- `limit` (optional, default 50)
- `offset` (optional, default 0)

### 7. Get Session Details

```bash
curl -X GET "http://localhost:8000/api/v1/eod/sessions/1" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 8. Update Session

```bash
curl -X PUT "http://localhost:8000/api/v1/eod/sessions/1" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "in_progress",
    "notes": "All registers closed, starting holds processing",
    "assisted_by_ids": [2, 3, 4]
  }'
```

### 9. Complete Session

```bash
curl -X POST "http://localhost:8000/api/v1/eod/sessions/1/complete" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "notes": "Closing completed without issues"
  }'
```

---

## EOD Tasks

Tasks are individual closing items within a session.

### 10. Get Session Tasks

```bash
curl -X GET "http://localhost:8000/api/v1/eod/sessions/1/tasks?status=pending&limit=50" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Query Parameters:**
- `status` (optional): pending, in_progress, completed, failed, skipped
- `limit` (optional, default 100)
- `offset` (optional, default 0)

### 11. Get Task Details

```bash
curl -X GET "http://localhost:8000/api/v1/eod/tasks/1" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 12. Update Task Status

```bash
curl -X PUT "http://localhost:8000/api/v1/eod/sessions/1/tasks/1" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "completed",
    "task_data": {
      "drawer_count": 5,
      "total_cash": 1234.50
    }
  }'
```

### 13. Execute Task

```bash
curl -X POST "http://localhost:8000/api/v1/eod/tasks/1/execute" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 14. Skip Task

```bash
curl -X POST "http://localhost:8000/api/v1/eod/tasks/1/skip?reason=Holiday%20closure%20already%20handled" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 15. Retry Failed Task

```bash
curl -X POST "http://localhost:8000/api/v1/eod/tasks/2/retry" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## EOD Statistics

Statistics track closing performance metrics.

### 16. List Statistics

```bash
curl -X GET "http://localhost:8000/api/v1/eod/statistics?branch_location=Main&start_date=2026-02-01&end_date=2026-02-14&limit=30" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Query Parameters:**
- `branch_location` (optional): Filter by branch
- `start_date` (optional): Start date (YYYY-MM-DD)
- `end_date` (optional): End date (YYYY-MM-DD)
- `limit` (optional, default 30, max 365)
- `offset` (optional, default 0)

### 17. Get Statistics for Specific Date/Branch

```bash
curl -X GET "http://localhost:8000/api/v1/eod/statistics/2026-02-14/Main" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response:**
```json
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
```

### 18. Get Statistics Summary

```bash
curl -X GET "http://localhost:8000/api/v1/eod/statistics/summary?branch_location=Main&start_date=2026-02-01&end_date=2026-02-14" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Query Parameters:**
- `branch_location` (optional): Filter by branch
- `start_date` (optional, default: 30 days ago)
- `end_date` (optional, default: today)

**Response:**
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

## Auto-Logout Endpoints

### 19. Schedule Auto-Logout

```bash
curl -X POST "http://localhost:8000/api/v1/eod/sessions/1/schedule-logout?logout_delay_minutes=5" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response:**
```json
{
  "message": "Auto-logout scheduled",
  "logout_at": "2026-02-14T18:05:00Z"
}
```

---

## Quick Close (One-Click)

### 20. Execute Quick Close

**Requires:** Admin role

```bash
curl -X POST "http://localhost:8000/api/v1/eod/quick-close?branch_location=Main&skip_overdue_notices=false" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response:**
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

## Error Handling

All endpoints follow standard HTTP status codes:

- `200`: Success
- `201`: Created
- `400`: Bad Request (invalid parameters)
- `403`: Forbidden (insufficient permissions)
- `404`: Not Found
- `409`: Conflict (e.g., duplicate template)
- `500`: Server Error

**Error Response:**
```json
{
  "detail": "Error message describing what went wrong"
}
```

---

## Role Requirements Summary

| Endpoint | Role Required |
|----------|---------------|
| List/Get Templates | Staff+ |
| Create/Update Templates | Admin+ |
| List/Get Sessions | Staff+ |
| Create/Complete Sessions | Admin+ |
| Update Session | Staff+ |
| Get Session Tasks | Staff+ |
| Update Task | Staff+ |
| Execute Task | Staff+ |
| Skip Task | Staff+ |
| Retry Task | Staff+ |
| List/Get Statistics | Staff+ |
| Get Statistics Summary | Staff+ |
| Schedule Logout | Staff+ |
| Quick Close | Admin+ |

---

## Integration Tips

### Using with bash/jq for JSON parsing

```bash
# Get first session ID and store for later use
SESSION_ID=$(curl -s "http://localhost:8000/api/v1/eod/sessions?limit=1" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" | jq '.[0].id')

# Use it in next request
curl -X GET "http://localhost:8000/api/v1/eod/sessions/$SESSION_ID" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Complete closing workflow

```bash
# 1. Create session
SESSION=$(curl -s -X POST "http://localhost:8000/api/v1/eod/sessions" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"branch_location": "Main", "assisted_by_ids": [2]}')

SESSION_ID=$(echo $SESSION | jq '.id')
echo "Created session: $SESSION_ID"

# 2. Get tasks
TASKS=$(curl -s "http://localhost:8000/api/v1/eod/sessions/$SESSION_ID/tasks" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN")

echo "Session has $(echo $TASKS | jq 'length') tasks"

# 3. Execute each task
echo $TASKS | jq -r '.[] | .id' | while read TASK_ID; do
  echo "Executing task $TASK_ID..."
  curl -s -X POST "http://localhost:8000/api/v1/eod/tasks/$TASK_ID/execute" \
    -H "Authorization: Bearer YOUR_JWT_TOKEN" > /dev/null
done

# 4. Complete session
curl -s -X POST "http://localhost:8000/api/v1/eod/sessions/$SESSION_ID/complete" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"notes": "All tasks completed"}'

echo "Closing workflow completed for session $SESSION_ID"
```

---

## Debugging Tips

1. **Check endpoint availability:** `curl http://localhost:8000/api/v1/openapi.json | jq '.paths | keys'`

2. **Validate JSON:** `curl ... | jq '.'`

3. **Check authentication:** Include `-v` flag to see headers: `curl -v -H "Authorization: Bearer TOKEN" ...`

4. **Rate limiting:** If you get 429 status, implement request throttling

5. **Database state:** Use `/api/v1/openapi.json` to verify endpoints exist before testing
