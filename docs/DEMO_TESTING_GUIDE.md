# Demo Testing Guide - Room Reservation System

Quick reference for testing the production-ready demo.

## Quick Start

### Login (Get Token)
```bash
curl -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@library.test",
    "password": "Admin123!"
  }'
```

Save the `access_token` from the response.

### Set Token Variable (for convenience)
```bash
TOKEN="your_access_token_here"
```

---

## Room Management APIs

### List All Rooms
```bash
curl -X GET "http://localhost:8080/api/v1/staff/rooms" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected:** 10 rooms returned
- 8 original rooms
- 4 new specialized rooms (Accessibility, Youth, Podcast Studio, Board Meeting)

### List Rooms by Type
```bash
curl -X GET "http://localhost:8080/api/v1/staff/rooms?room_type=study_room" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected:** 4 study rooms (A, B, C + Accessibility + Youth = 5 total)

### Get Room Details
```bash
curl -X GET "http://localhost:8080/api/v1/staff/rooms/1" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected:** Full room config including:
- Operating hours
- Available equipment
- Booking rules (min/max duration, advance booking days)

### Create New Room
```bash
curl -X POST "http://localhost:8080/api/v1/staff/rooms" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Private Study Nook",
    "description": "Intimate 1-person study space",
    "room_type": "study_room",
    "capacity": 1,
    "floor": "1st Floor",
    "room_number": "106",
    "amenities": ["WiFi", "Power Outlet"],
    "requires_approval": false,
    "max_duration_minutes": 180,
    "min_duration_minutes": 30,
    "advance_booking_days": 7,
    "min_advance_hours": 1
  }'
```

---

## Equipment APIs

### List All Equipment
```bash
curl -X GET "http://localhost:8080/api/v1/staff/rooms/equipment" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected:** 9 equipment types
- Whiteboard (qty: 5)
- TV Display (qty: 4)
- Projector (qty: 3)
- Video Conferencing (qty: 2)
- Conference Phone (qty: 3)
- Microphone (qty: 2)
- Recording Equipment (qty: 1)
- 3D Printer (qty: 2)
- Mobility Assistance (qty: 3)

### Create New Equipment
```bash
curl -X POST "http://localhost:8080/api/v1/staff/rooms/equipment" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Smart Board",
    "description": "Interactive whiteboard with digital features",
    "equipment_code": "smartboard",
    "total_quantity": 2,
    "requires_staff_setup": true,
    "setup_instructions": "Requires IT staff to configure and test connectivity"
  }'
```

---

## Reservation APIs

### List All Reservations
```bash
curl -X GET "http://localhost:8080/api/v1/staff/rooms/reservations/all" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected:** 218 total reservations (paginated)
- Completed: 151
- Confirmed: 22
- Pending: 15
- No-shows: 19
- Cancelled: 10
- Rejected: 1

### Filter by Status
```bash
curl -X GET "http://localhost:8080/api/v1/staff/rooms/reservations/all?status_filter=pending" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected:** 15 pending reservations awaiting approval

### Filter by Date Range
```bash
curl -X GET "http://localhost:8080/api/v1/staff/rooms/reservations/all?start_date=2026-03-01&end_date=2026-03-15" \
  -H "Authorization: Bearer $TOKEN"
```

### List Pending Approvals
```bash
curl -X GET "http://localhost:8080/api/v1/staff/rooms/reservations/pending" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected:** 15 pending reservations ready for approval/rejection

### Get Reservation Details
```bash
curl -X GET "http://localhost:8080/api/v1/staff/rooms/reservations/1" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected:** Full reservation with:
- Room details
- Patron info
- Equipment requests
- Approval status and notes
- Check-in tracking
- Cancellation reason (if cancelled)

### Approve Reservation
```bash
curl -X POST "http://localhost:8080/api/v1/staff/rooms/reservations/1/approve" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "approved": true,
    "internal_notes": "Equipment setup scheduled for 30 mins before booking"
  }'
```

### Reject Reservation
```bash
curl -X POST "http://localhost:8080/api/v1/staff/rooms/reservations/2/approve" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "approved": false,
    "rejection_reason": "Room unavailable at requested time",
    "internal_notes": "Suggest alternative time slot"
  }'
```

### Cancel Reservation
```bash
curl -X POST "http://localhost:8080/api/v1/staff/rooms/reservations/3/cancel" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "Staff intervention - room maintenance required"
  }'
```

### Check In Patron
```bash
curl -X POST "http://localhost:8080/api/v1/staff/rooms/reservations/4/check-in" \
  -H "Authorization: Bearer $TOKEN"
```

### Staff Override Booking
```bash
curl -X POST "http://localhost:8080/api/v1/staff/rooms/reservations/override" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "room_id": 1,
    "start_time": "2026-03-10T14:00:00Z",
    "end_time": "2026-03-10T16:00:00Z",
    "purpose": "Emergency board meeting",
    "override_reason": "Critical governance meeting - cancels conflicting bookings",
    "patron_id": 5,
    "internal_notes": "Priority booking - notify cancelled patrons immediately"
  }'
```

---

## Reporting APIs

### Utilization Report
```bash
curl -X GET "http://localhost:8080/api/v1/staff/rooms/reports/utilization?start_date=2026-02-02&end_date=2026-03-04" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected:** Stats for each room:
- Total/completed/cancelled/no-show count
- Utilization rate %
- Average booking duration
- Average attendees

### Popular Times Report
```bash
curl -X GET "http://localhost:8080/api/v1/staff/rooms/reports/popular-times?start_date=2026-02-02&end_date=2026-03-04" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected:** Booking patterns:
- Day of week distribution
- Hourly distribution (peak hours)
- Peak hour: 9:00 AM or 2:00 PM
- Peak day: Monday-Wednesday

### No-Show Report
```bash
curl -X GET "http://localhost:8080/api/v1/staff/rooms/reports/no-shows?start_date=2026-02-02&end_date=2026-03-04" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected:** No-show analysis:
- Total no-show count: 19
- No-show rate: ~9%
- By room breakdown
- By day of week
- Repeat no-show patrons (with counts)

---

## Common Test Scenarios

### Scenario 1: Approve a Pending Meeting Room Request
1. List pending: `GET /reservations/pending`
2. Select a pending reservation for a meeting room
3. Approve with notes: `POST /reservations/{id}/approve`
4. Verify status changes to "confirmed"

### Scenario 2: View Equipment Usage
1. List all equipment: `GET /equipment`
2. Check quantities for high-demand items (projector, video conferencing)
3. Create new equipment if needed
4. Verify it appears in room's available_equipment

### Scenario 3: Generate Utilization Report
1. Choose a date range (past 30 days)
2. Request utilization report: `GET /reports/utilization`
3. Check utilization rates by room
4. Identify peak times from popular times report
5. Cross-reference with no-show patterns

### Scenario 4: Staff Override Emergency Booking
1. Choose a room with conflicting reservations
2. Create override: `POST /reservations/override`
3. Verify conflicting reservations are cancelled
4. Check that override is marked as `is_staff_override=true`
5. Confirm notifications are queued

### Scenario 5: Room Type Workflow Testing
- **Study Room (auto-approve):** Create booking → instantly confirmed
- **Meeting Room (approval required):** Create booking → status pending → staff approves
- **Event Space (approval required):** Create with equipment → pending → approval with setup notes
- **Computer Lab (auto-approve):** Create → confirmed → no-show detection triggers if not checked in

---

## Database Queries (Direct Access)

### Count by Status
```sql
SELECT status, COUNT(*) as count
FROM room_reservations
GROUP BY status
ORDER BY count DESC;
```

### Peak Booking Hours
```sql
SELECT EXTRACT(HOUR FROM start_time) as hour, COUNT(*) as count
FROM room_reservations
WHERE status IN ('confirmed', 'checked_in', 'completed')
GROUP BY EXTRACT(HOUR FROM start_time)
ORDER BY count DESC
LIMIT 5;
```

### Equipment Request Frequency
```sql
SELECT equipment_requested, COUNT(*) as count
FROM room_reservations
WHERE equipment_requested IS NOT NULL
GROUP BY equipment_requested
ORDER BY count DESC;
```

### Room Utilization Summary
```sql
SELECT
  r.name,
  COUNT(rr.id) as total_bookings,
  COUNT(CASE WHEN rr.status = 'completed' THEN 1 END) as completed,
  COUNT(CASE WHEN rr.status = 'no_show' THEN 1 END) as no_shows
FROM rooms r
LEFT JOIN room_reservations rr ON r.id = rr.room_id
WHERE r.is_active = true
GROUP BY r.id, r.name
ORDER BY total_bookings DESC;
```

---

## Troubleshooting

### 401 Unauthorized
- Token expired or invalid
- Re-authenticate: `POST /auth/login`
- Verify Bearer token format: `Authorization: Bearer {token}`

### 403 Forbidden
- User doesn't have staff/admin role
- Use admin@library.test account

### 404 Not Found
- Room/reservation ID doesn't exist
- Check list endpoints to find valid IDs

### 409 Conflict
- Booking time overlaps with confirmed reservation
- Try different room or time slot
- Or use staff override to force booking

### Validation Errors
- Check required fields and types
- Verify date/time format: ISO 8601 (2026-03-04T14:00:00Z)
- Ensure room type is valid: study_room, meeting_room, computer_lab, event_space

---

## Demo Data Files

- **Seed Script:** `/opt/lsc/backend/scripts/seed_demo_comprehensive.py`
- **Room Seed Data:** `/opt/lsc/backend/app/services/room_seed_data.py`
- **Full Documentation:** `/opt/lsc/docs/DEMO_ROOMS_SETUP.md`

To re-seed: `docker-compose exec backend python scripts/seed_demo_comprehensive.py`

---

*Last Updated: March 4, 2026*
