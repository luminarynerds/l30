# Walk-In Room Management System - Implementation Guide

## Overview

A comprehensive walk-in room booking system for LSC that enables patrons to book study rooms instantly without advance planning. Features include real-time availability displays, automatic queuing, early release buttons, booking extensions, and occupancy sensor integration.

**Key Benefits:**
- Fills empty rooms instantly
- Reduces wasted study space
- Improves patron experience with zero friction
- Maximizes room utilization during busy times

---

## Features Implemented

### 1. **"Room Available NOW" Entrance Display**
- **Component:** `WalkInRoomAvailabilityDisplay.tsx`
- **Endpoint:** `GET /api/v1/walk-in/entrance-display`
- Live updates every 20 seconds
- Shows real-time room availability for all walk-in enabled rooms
- Displays queue length and wait times
- Large, visible banner suitable for entrance displays/kiosks

### 2. **Instant Walk-In Booking**
- **Component:** `WalkInBookingFlow.tsx`
- **Endpoint:** `POST /api/v1/walk-in/reservations`
- Click to book instantly
- Auto-queues if room is full
- Immediate confirmation with booking details
- Default duration: 60 minutes (configurable per room)

### 3. **QR Code for Instant Check-In**
- **Component:** `QRCodeGenerator.tsx`
- Unique QR code per booking
- Scannable for instant check-in
- Can be bookmarked or shared
- Download/copy functionality

### 4. **15-Minute Grace Period**
- Automatic after booking ends
- Prevents no-show penalties
- Constant: `NO_SHOW_GRACE_MINUTES = 15` in `walk_in_service.py`
- Auto-marks no-shows if not checked in

### 5. **Extend Booking (If Next Slot Empty)**
- **Component:** `ActiveBookingManager.tsx`
- **Endpoint:** `POST /api/v1/walk-in/reservations/{id}/extend`
- Extend by 15, 30, 45, or 60 minutes
- Only allows if next time slot is free
- Returns error if room is already booked

### 6. **"I'm Done Early" Release Button**
- **Component:** `ActiveBookingManager.tsx`
- **Endpoint:** `POST /api/v1/walk-in/reservations/{id}/release-early`
- Immediately releases room for next patron
- Triggers queue notification
- Timestamps the release for analytics

### 7. **Automatic Release After Booking Ends**
- **Endpoint:** `POST /api/v1/walk-in/rooms/{id}/auto-release`
- Background job integration point
- Calls after grace period expires
- Automatically completes reservation
- Notifies next queued patron

### 8. **Queue Management for Busy Times**
- **Component:** `QueueDisplay.tsx`
- **Table:** `room_queues`
- Shows position in queue
- Estimates wait time
- Tracks notification status
- 5-minute notification timeout

### 9. **Text Notification System**
- **Function:** `_send_text_notification()` in `walk_in_service.py`
- Integration point for SMS providers (Twilio, AWS SNS, etc.)
- Notifies when room is ready
- 5-minute window to accept booking
- Requires patron phone number

### 10. **Occupancy Sensor Integration** (Optional)
- **Component:** `RoomOccupancySensor` model
- **Endpoint:** `POST /api/v1/walk-in/sensor-reading`
- Motion/thermal/pressure sensor support
- Confidence scoring (0-100%)
- Auto-release if room empties early
- Tracks occupancy per reservation

---

## Database Schema

### New Tables

#### `room_queues`
```sql
room_id          INT (FK to rooms)
patron_id        INT (FK to users)
position         INT              -- Queue order
joined_at        DATETIME         -- When patron joined queue
estimated_ready_at DATETIME       -- Estimated room ready time
notified_at      DATETIME         -- When patron was notified
ready_timeout_at DATETIME         -- When notification expires
```

#### `room_occupancy_sensors`
```sql
room_id          INT (FK to rooms)
reservation_id   INT (FK to room_reservations, nullable)
is_occupied      BOOLEAN          -- Current occupancy status
confidence       INT              -- Confidence 0-100%
sensor_type      VARCHAR          -- "motion", "thermal", "pressure"
detected_at      DATETIME         -- Reading timestamp
last_motion_at   DATETIME         -- Last motion detected
```

### Modified Tables

#### `rooms` - New Columns
```sql
is_walkable                BOOLEAN (default: false)  -- Accepts walk-ins
walk_in_enabled            BOOLEAN (default: false)  -- Currently enabled
walk_in_duration_minutes   INT (default: 60)         -- Default booking length
max_concurrent_walkins     INT (default: 1)          -- Max simultaneous walk-ins
walkout_grace_minutes      INT (default: 15)         -- Grace period after end
enable_occupancy_sensor    BOOLEAN (default: false)  -- Sensor integration
```

#### `room_reservations` - New Columns
```sql
is_walkin                  BOOLEAN (default: false)  -- Is walk-in booking
released_early_at          DATETIME (nullable)       -- Early release time
released_early_by          INT (FK, nullable)        -- User who released
extended_until             DATETIME (nullable)       -- Extended end time
queue_position             INT (nullable)            -- Queue position if waiting
occupancy_sensor_active    BOOLEAN (default: false)  -- Sensor detects occupancy
```

---

## API Endpoints

### Room Availability
```
GET /api/v1/walk-in/rooms/available
Returns: WalkInRoom[]

GET /api/v1/walk-in/entrance-display
Returns: QueueDisplay[]  (all rooms)

GET /api/v1/walk-in/queue-display/{room_id}
Returns: QueueDisplay
```

### Booking Management
```
POST /api/v1/walk-in/reservations
Body: { room_id: int, duration_minutes?: int }
Returns: WalkInReservation

POST /api/v1/walk-in/reservations/{id}/release-early
Returns: { status, message }

POST /api/v1/walk-in/reservations/{id}/extend
Body: { additional_minutes: int }
Returns: { status, message, new_end_time }
```

### Administrative
```
POST /api/v1/walk-in/rooms/{room_id}/auto-release
Returns: { status, released_count }

POST /api/v1/walk-in/sensor-reading
Body: { room_id, is_occupied, confidence?, sensor_type? }
Returns: { status, sensor_id, message }
```

---

## Backend Implementation

### Service Layer (`walk_in_service.py`)

#### Core Functions
```python
# Get available rooms
await get_available_walkin_rooms(db)

# Create booking (confirmed or queued)
await create_walkin_reservation(db, room, patron, duration_minutes)

# Release early
await release_room_early(db, reservation, user)

# Extend if available
await extend_reservation(db, reservation, additional_minutes)

# Auto-release finished bookings
await auto_release_after_booking_end(db, room_id)

# Notify queued patron
await notify_queue_patron(db, queue_entry, room)

# Record sensor reading
await record_occupancy_sensor_reading(db, room_id, is_occupied, confidence)
```

#### Helper Functions
```python
# Private functions for internal logic:
_count_active_walkins()          # Current walk-in bookings
_count_queue_entries()           # Queue length
_estimate_room_ready_time()      # ETA for queued patron
_process_queue_next()            # Notify next person in queue
_send_text_notification()        # SMS integration point
```

### Database Migration
```
File: backend/alembic/versions/wrm001_add_walkin_room_management.py
Status: Ready to apply with: alembic upgrade wrm001
```

---

## Frontend Components

### Pages
- **`WalkInRoomManagementPage.tsx`** - Main booking interface with tabs for available rooms and my booking

### Components
- **`WalkInRoomAvailabilityDisplay.tsx`** - Entrance display showing available rooms
- **`WalkInBookingFlow.tsx`** - Booking flow (confirm → booking → confirmed/queued)
- **`QRCodeGenerator.tsx`** - QR code generation and download/copy
- **`ActiveBookingManager.tsx`** - User's active booking with early release & extend
- **`QueueDisplay.tsx`** - Queue status for busy rooms

### Services
- **`walk-in-rooms-api.ts`** - API client with all endpoints

---

## Configuration & Setup

### 1. Enable Walk-In for a Room
```python
# In backend, enable walk-in mode for a specific room:
room.is_walkable = True
room.walk_in_enabled = True
room.walk_in_duration_minutes = 60      # Customize as needed
room.max_concurrent_walkins = 1          # Adjust for larger rooms
room.walkout_grace_minutes = 15          # Grace period
room.enable_occupancy_sensor = True      # Optional
```

### 2. Set Up SMS Notifications
Edit `_send_text_notification()` in `walk_in_service.py`:

**Example with Twilio:**
```python
async def _send_text_notification(patron: User, message: str) -> bool:
    from twilio.rest import Client

    client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
    message = client.messages.create(
        body=message,
        from_=settings.TWILIO_PHONE,
        to=patron.phone
    )
    return True
```

**Example with AWS SNS:**
```python
async def _send_text_notification(patron: User, message: str) -> bool:
    import boto3

    sns = boto3.client('sns')
    sns.publish(
        PhoneNumber=patron.phone,
        Message=message
    )
    return True
```

### 3. Background Job for Auto-Release
Add to your scheduler (e.g., APScheduler):

```python
from app.api.v1.walk_in_rooms import auto_release_rooms_endpoint

scheduler.add_job(
    auto_release_rooms_endpoint,
    'interval',
    minutes=5,
    args=[room_id]
)
```

Or call via HTTP from external scheduler:
```bash
curl -X POST http://localhost:8000/api/v1/walk-in/rooms/{room_id}/auto-release
```

### 4. Occupancy Sensor Integration
Send sensor readings from your IoT devices:

```bash
curl -X POST http://localhost:8000/api/v1/walk-in/sensor-reading \
  -H "Content-Type: application/json" \
  -d '{
    "room_id": 1,
    "is_occupied": true,
    "confidence": 95,
    "sensor_type": "motion"
  }'
```

---

## User Workflows

### Patron: Instant Booking
1. Opens "Walk-In Room Booking" page
2. Sees "Room available NOW" display
3. Clicks on available room
4. Confirms booking
5. Gets QR code and countdown timer
6. Scans QR or walks to room
7. Option to extend or release early

### Patron: Queuing for Busy Room
1. Clicks on busy room (shows queue)
2. Confirms to join queue
3. Sees position (#2 of 5) and wait time (~15 min)
4. Receives SMS when room becomes available
5. Has 5 minutes to check in
6. If doesn't show: auto-release to next patron

### Staff: Room Management
1. Enable walk-in mode in room settings
2. Configure duration, concurrency, grace period
3. Monitor queue display
4. Optional: Set up occupancy sensors
5. Configure SMS notifications

---

## Testing Scenarios

### Test 1: Immediate Booking
```
1. Room is empty
2. Patron books walk-in
3. Status: "confirmed" immediately
4. Timer starts counting down
```

### Test 2: Queueing
```
1. Room is booked
2. Patron A books walk-in
3. Status: "queued", position #1
4. System estimates ready time
5. Patron A receives SMS when ready
```

### Test 3: Early Release
```
1. Patron has active booking (25 min remaining)
2. Clicks "I'm Done Early"
3. Room released immediately
4. Next queued patron notified
5. Booking marked complete
```

### Test 4: Extension
```
1. Patron has 10 min remaining
2. Next slot is free
3. Clicks "Extend 15 min"
4. Booking end time updated
5. If next slot is booked: error message
```

### Test 5: Auto-Release
```
1. Booking ends (e.g., 2:00 PM)
2. Grace period: 15 minutes
3. At 2:15 PM: auto-release job runs
4. If not checked in: marked no-show
5. Next queued patron notified
```

### Test 6: Occupancy Sensor
```
1. Sensor records occupancy
2. Room shows occupied via sensor
3. Sensor detects room empty before timer
4. Can trigger early auto-release
5. Data logged in room_occupancy_sensors table
```

---

## Monitoring & Analytics

### Key Metrics
- Total walk-in bookings per hour/day
- Queue length over time
- Average wait times
- Early release rate
- Extension rate
- No-show rate
- Occupancy sensor accuracy

### Queries
```sql
-- Bookings per room today
SELECT room_id, COUNT(*) as bookings
FROM room_reservations
WHERE is_walkin = true AND DATE(created_at) = CURRENT_DATE
GROUP BY room_id;

-- Average queue wait time
SELECT AVG(
  EXTRACT(EPOCH FROM (estimated_ready_at - joined_at))/60
) as avg_wait_minutes
FROM room_queues;

-- Rooms with highest utilization
SELECT r.name, COUNT(rr.id) as bookings, COUNT(DISTINCT rr.patron_id) as unique_patrons
FROM rooms r
LEFT JOIN room_reservations rr ON r.id = rr.room_id AND rr.is_walkin = true
WHERE r.is_walkable = true
GROUP BY r.id
ORDER BY bookings DESC;
```

---

## Troubleshooting

### Issue: SMS not sending
- Check SMS provider credentials in `.env`
- Verify patron has phone number
- Check logs: `_send_text_notification()` fallback logs to `logger.error()`
- Test with direct API call to sensor endpoint

### Issue: Queue stuck
- Check `ready_timeout_at` in database
- Manually run `auto_release_rooms` endpoint
- Remove stale queue entries

### Issue: Occupancy sensor not triggering
- Verify sensor data arriving in `room_occupancy_sensors` table
- Check confidence threshold (default 100, adjust if needed)
- Confirm `enable_occupancy_sensor = true` on room

### Issue: Extension not working
- Verify next time slot is truly free
- Check `check_room_availability()` logic
- Test with different duration values

---

## Future Enhancements

1. **Payment Integration** - Charge for extended bookings
2. **Recurring Walk-Ins** - Favorite rooms saved
3. **Room Swaps** - Trade bookings with other patrons
4. **Smart Release** - ML-based early release prediction
5. **Group Bookings** - Book multiple rooms simultaneously
6. **Mobile App** - Native iOS/Android integration
7. **Voice Control** - "Alexa, book me a study room"
8. **Analytics Dashboard** - Real-time utilization charts
9. **Demand Prediction** - Forecast busy times
10. **Ambient Display** - Always-on room status screens

---

## Commit Information

**Branch:** `claude/walk-in-room-management-jbLIR`
**Commit:** 450c3c88
**Date:** 2026-02-05

**Files Added:**
- Backend: 3 files (migrations, service, API)
- Frontend: 6 components + page + service
- Total: 12 files, ~2,200 lines of code

---

## Support & Questions

For questions about the walk-in room management system:
1. Review this guide
2. Check test scenarios
3. Review component comments
4. Check API endpoint documentation
5. Contact: [library-dev-team]

---
