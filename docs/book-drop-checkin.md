# Book Drop and Automated Check-in Station Guide

This document describes the automated book drop and check-in station functionality in the LSC Library System.

## Overview

The book drop system provides:
- **Backdated check-ins** - Items returned after hours can be backdated to closing time
- **Batch processing** - High-volume check-in for efficient processing
- **Automatic hold trapping** - Items with waiting holds are flagged and routed
- **Automatic transit detection** - Items belonging to other branches are identified
- **SIP2 integration** - Connection to automated materials handling systems
- **Statistics tracking** - Volume and performance metrics

## Configuration

### Creating a Book Drop Location

```http
POST /api/v1/book-drop/locations
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "name": "Main Library Night Drop",
  "code": "MAIN-NIGHT",
  "branch_location": "Main Library",
  "physical_location": "Outside main entrance",
  "backdate_mode": "fixed_time",
  "backdate_fixed_time": "21:00:00",
  "processing_start_time": "09:00:00",
  "processing_end_time": "17:00:00",
  "backdate_days": [0, 1, 2, 3, 4, 5, 6],
  "exempt_overnight_fines": true,
  "max_backdate_hours": 16
}
```

### Backdate Modes

| Mode | Description |
|------|-------------|
| `none` | No backdating applied |
| `fixed_time` | Backdate to previous day's closing time if before processing start |
| `processing_schedule` | Backdate to end of last processing window |
| `custom_hours` | Backdate by a specified number of hours |

### Example: Overnight Returns

If closing time is 9pm and processing starts at 9am:
- Item returned at **2am**: Backdated to **9pm previous day** (no overnight fine)
- Item returned at **10am**: No backdating (during processing hours)

## Check-in Sessions

### Starting a Session

```http
POST /api/v1/book-drop/sessions
Authorization: Bearer <staff_token>

{
  "book_drop_id": 1,
  "branch_location": "Main Library"
}
```

Response:
```json
{
  "id": 42,
  "session_code": "CKI-A1B2C3D4",
  "status": "active",
  "use_backdating": true,
  "backdate_to": "2026-01-28T21:00:00Z"
}
```

### Single Item Check-in

```http
POST /api/v1/book-drop/sessions/{session_id}/checkin
Authorization: Bearer <staff_token>

{
  "session_id": 42,
  "barcode": "31234567890123",
  "condition_status": "good"
}
```

Response:
```json
{
  "id": 1001,
  "barcode": "31234567890123",
  "status": "success",
  "item_title": "The Great Gatsby",
  "sort_destination": "reshelve",
  "was_overdue": true,
  "overdue_days": 1,
  "fine_amount": 0.00,
  "fine_waived_by_backdate": true
}
```

### Batch Check-in

For high-volume processing (up to 100 items per request):

```http
POST /api/v1/book-drop/sessions/{session_id}/batch
Authorization: Bearer <staff_token>

{
  "session_id": 42,
  "items": [
    {"barcode": "31234567890123"},
    {"barcode": "31234567890124"},
    {"barcode": "31234567890125"}
  ],
  "skip_condition_check": false
}
```

Response:
```json
{
  "session_id": 42,
  "processed_count": 3,
  "successful_count": 2,
  "holds_trapped": 1,
  "transits_created": 0,
  "exceptions_count": 0,
  "results": [...],
  "items_with_holds": [...]
}
```

### Ending a Session

```http
POST /api/v1/book-drop/sessions/{session_id}/end
Authorization: Bearer <staff_token>
```

## Check-in Result Statuses

| Status | Description | Sort Destination |
|--------|-------------|-----------------|
| `success` | Normal check-in | `reshelve` |
| `hold_trapped` | Item has waiting hold | `hold_shelf` |
| `transit_required` | Item belongs to another branch | `transit` |
| `exception` | Requires staff attention | `exception` |
| `condition_issue` | Condition problem detected | `condition_check` |
| `not_checked_out` | Item wasn't checked out | `reshelve` |
| `item_not_found` | Barcode not in system | N/A |

## Hold Trapping

When an item is checked in and has a waiting hold:

1. The hold status is updated to `ready`
2. The hold patron is notified
3. The item is routed to the hold shelf
4. The check-in result shows `hold_trapped` status

```json
{
  "status": "hold_trapped",
  "hold_id": 789,
  "hold_patron_name": "John Smith",
  "sort_destination": "hold_shelf"
}
```

## Transit Detection

Items returned to a branch different from their home location:

```json
{
  "status": "transit_required",
  "destination_branch": "West Branch",
  "sort_destination": "transit"
}
```

## Exception Handling

### Exception Types

| Type | Description |
|------|-------------|
| `damaged_item` | Item has physical damage |
| `item_note` | Item has a note requiring attention |
| `patron_blocked` | Returning patron has blocked account |
| `patron_note` | Patron has alert note |
| `overdue_fine` | Large overdue fine created |
| `lost_item_returned` | Previously lost item returned |
| `claims_returned` | Item was marked as claims returned |
| `missing_parts` | Item is missing parts |

### Listing Exceptions

```http
GET /api/v1/book-drop/exceptions?resolved=false
Authorization: Bearer <staff_token>
```

### Resolving an Exception

```http
POST /api/v1/book-drop/exceptions/{exception_id}/resolve
Authorization: Bearer <staff_token>

{
  "action_taken": "Sent to repair shop for rebinding"
}
```

## Condition Check

Staff can record condition during check-in:

```http
POST /api/v1/book-drop/sessions/{session_id}/checkin

{
  "barcode": "31234567890123",
  "condition_status": "fair",
  "condition_notes": "Minor wear on spine"
}
```

Valid condition values: `new`, `good`, `fair`, `poor`, `damaged`

## Statistics

### Query Statistics

```http
GET /api/v1/book-drop/statistics?start_date=2026-01-01&end_date=2026-01-31&branch_location=Main%20Library
Authorization: Bearer <staff_token>
```

### Statistics Summary

```http
GET /api/v1/book-drop/statistics/summary?start_date=2026-01-01&end_date=2026-01-31
Authorization: Bearer <staff_token>
```

Response:
```json
{
  "period_start": "2026-01-01",
  "period_end": "2026-01-31",
  "total_checkins": 1250,
  "avg_daily_checkins": 40.3,
  "peak_hour": 14,
  "peak_day_of_week": 1,
  "holds_trapped_total": 89,
  "transits_total": 45,
  "exceptions_total": 12,
  "total_fines": 156.25,
  "total_fines_waived": 42.50,
  "staff_checkins_pct": 60.0,
  "book_drop_checkins_pct": 40.0
}
```

## SIP2 Integration

### Configuring a SIP2 Device

```http
POST /api/v1/book-drop/sip2-devices
Authorization: Bearer <admin_token>

{
  "name": "AMH Sorter 1",
  "device_id": "AMH-001",
  "host": "192.168.1.100",
  "port": 6001,
  "institution_id": "MAIN",
  "supports_sorting": true,
  "sort_bin_mapping": {
    "hold": "bin_1",
    "transit": "bin_2",
    "exception": "bin_3",
    "reshelve": "bin_4"
  }
}
```

### Testing Device Connection

```http
POST /api/v1/book-drop/sip2-devices/{device_id}/test
Authorization: Bearer <staff_token>
```

Response:
```json
{
  "device_id": "AMH-001",
  "online": true,
  "status": "online",
  "last_communication": "2026-01-29T14:32:00Z"
}
```

## Processing a Book Drop

Convenience endpoint for processing an entire book drop:

```http
POST /api/v1/book-drop/process-book-drop
Authorization: Bearer <staff_token>

{
  "book_drop_id": 1,
  "items": [
    {"barcode": "31234567890123"},
    {"barcode": "31234567890124"}
  ],
  "apply_backdating": true
}
```

Response includes:
- Session created automatically
- Backdating applied per book drop configuration
- Summary of fines waived due to backdating
- All check-in results

## API Endpoints Summary

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/book-drop/locations` | Create book drop (admin) |
| GET | `/book-drop/locations` | List book drops |
| GET | `/book-drop/locations/{id}` | Get book drop |
| PATCH | `/book-drop/locations/{id}` | Update book drop (admin) |
| DELETE | `/book-drop/locations/{id}` | Delete book drop (admin) |
| POST | `/book-drop/sessions` | Start check-in session |
| GET | `/book-drop/sessions` | List sessions |
| GET | `/book-drop/sessions/active` | List active sessions |
| GET | `/book-drop/sessions/{id}` | Get session details |
| GET | `/book-drop/sessions/{id}/summary` | Get session summary |
| POST | `/book-drop/sessions/{id}/end` | End session |
| POST | `/book-drop/sessions/{id}/checkin` | Single item check-in |
| POST | `/book-drop/sessions/{id}/batch` | Batch check-in |
| GET | `/book-drop/sessions/{id}/results` | Get session results |
| POST | `/book-drop/process-book-drop` | Process entire book drop |
| GET | `/book-drop/exceptions` | List exceptions |
| POST | `/book-drop/exceptions/{id}/resolve` | Resolve exception |
| GET | `/book-drop/statistics` | Get statistics |
| GET | `/book-drop/statistics/summary` | Get statistics summary |
| POST | `/book-drop/sip2-devices` | Create SIP2 device (admin) |
| GET | `/book-drop/sip2-devices` | List SIP2 devices |
| GET | `/book-drop/sip2-devices/{id}` | Get SIP2 device |
| PATCH | `/book-drop/sip2-devices/{id}` | Update SIP2 device (admin) |
| POST | `/book-drop/sip2-devices/{id}/test` | Test SIP2 connection |

## Authorization

- **Staff**: Can perform check-ins, view statistics, resolve exceptions
- **Admin**: Can create/modify book drops and SIP2 devices
- **Patron**: No access to book drop endpoints
