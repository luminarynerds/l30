# Room Reservation System - Comprehensive Implementation

## Overview

The Little Schitt Creek (LSC) library now features a complete room reservation system with advanced features for patrons and staff. This document describes all components and how to use them.

## Features Implemented

### 1. Real-Time Room Availability Calendar
- **Endpoint**: `GET /api/v1/rooms/{room_id}/availability`
- View available time slots for any room on a specific date
- Displays all existing reservations to help patrons find gaps
- Returns available slots in 30-minute increments

### 2. Patron Self-Service Booking
- **Endpoints**:
  - `POST /api/v1/rooms/{room_id}/reservations` - Create reservation
  - `GET /api/v1/my/reservations` - View personal reservations
  - `PUT /api/v1/my/reservations/{reservation_id}` - Modify reservation
  - `DELETE /api/v1/my/reservations/{reservation_id}` - Cancel reservation

- Simple, intuitive booking process
- Auto-confirmation for study rooms and computer labs
- Approval workflow for meeting rooms and event spaces
- Email confirmations sent automatically

### 3. Capacity and Amenities Display
- Each room displays:
  - **Capacity**: Seating/occupancy limit (1-500 people)
  - **Amenities**: List of available features (whiteboard, TV, Zoom, etc.)
  - **Equipment**: Optional add-ons (projectors, video conferencing, etc.)
  - **Operating Hours**: Weekly schedule showing when room is open
  - **Images**: Photos of the space

### 4. Booking Rules Enforcement
- **Maximum Duration**: 2 hours per reservation (configurable per room)
- **Patrons Limited to**: 1 reservation per day per patron
- **Minimum Duration**: 30 minutes (configurable)
- **Advance Booking**:
  - Minimum 1 hour notice required
  - Maximum 14 days in advance
- **Operating Hours**: Enforced via weekly schedule
- All rules validated before reservation is confirmed

### 5. Waitlist for Popular Times
- **Endpoints**:
  - `POST /api/v1/rooms/waitlist` - Join waitlist
  - `GET /api/v1/my/waitlist` - View personal waitlist
  - `DELETE /api/v1/my/waitlist/{waitlist_id}` - Leave waitlist
  - `GET /api/v1/staff/rooms/{room_id}/waitlist` - View room's waitlist (staff)

**Features**:
- Patrons can express interest in specific time slots
- Automatically notified when time becomes available
- 7-day expiration for waitlist entries
- Email notifications sent when slot opens up
- First-come, first-served matching (FIFO)

**Database Model** (`RoomWaitlist`):
```python
- room_id: Links to room
- patron_id: Links to patron
- desired_start_time / desired_end_time: Requested time window
- status: pending, notified, or expired
- expires_at: Auto-expires after 7 days
- notified_at: When patron was notified of availability
```

### 6. Reminder Notifications
- **Job**: Runs daily at 7 AM via APScheduler
- Sends email reminders 24 hours before reservation start
- Includes:
  - Room name and location
  - Exact date and time
  - Check-in requirement notice
  - Link to manage reservations
- Prevents duplicate reminders

**Scheduler Configuration**:
```python
# In scheduler setup:
scheduler.add_job(
    send_room_reservation_reminders,
    'cron',
    hour=7,
    minute=0,
    id='room_reminders'
)
```

### 7. No-Show Tracking
- **Grace Period**: 15 minutes after reservation start time
- **Automatic Processing**: Runs every 5 minutes
- **Triggers**:
  - Patron doesn't check in within 15 minutes of start time
  - Automatically marked as "no-show" status
  - Room becomes available for waitlist

**Database Fields** (`RoomReservation`):
- `checked_in_at`: Timestamp when patron checked in
- `status`: Enum including "no_show" status

**Reporting**:
- Staff can view no-show rates by room
- Track repeat no-show patrons
- Analyze patterns over time

### 8. Check-In Requirement & Auto-Release
- **Check-In Window**: 15 minutes before to end of reservation
- **Grace Period**: 15 minutes after start time
- **Auto-Release**: If not checked in after grace period, room is marked as no-show and becomes available
- **Check-In Methods**:
  - Mobile app check-in
  - Kiosk at front desk
  - Mobile web check-in

**Endpoint**: `POST /api/v1/my/reservations/{reservation_id}/check-in`

### 9. Staff Override for Special Events
- **Endpoint**: `POST /api/v1/staff/rooms/reservations/override`
- Staff can create bookings that bypass normal restrictions
- Required fields:
  - Override reason (documented for audit trail)
  - Override is flagged in system
  - Can book on behalf of patrons or for special events
  - No approval needed - immediate confirmation

**Audit Trail**:
```python
RoomReservation fields:
- is_staff_override: Boolean flag
- override_reason: Text explanation
- created by: Staff member who created override
```

### 10. Recurring Bookings for Ongoing Groups
- **Patterns Supported**:
  - Daily
  - Weekly (every 7 days)
  - Biweekly (every 14 days)
  - Monthly (every 30 days)
- **Features**:
  - Parent reservation creates child instances automatically
  - Each instance checked independently for availability
  - Unavailable slots are skipped
  - All instances grouped together for easy management
  - Cancel all future occurrences with one action
  - All require staff approval (due to group bookings)

**API Schema**:
```python
ReservationCreate:
- is_recurring: bool
- recurrence_pattern: "daily" | "weekly" | "biweekly" | "monthly"
- recurrence_end_date: datetime
```

**Database**:
```python
RoomReservation:
- is_recurring: Boolean flag
- recurrence_pattern: Enum
- recurrence_end_date: End date for series
- parent_reservation_id: Self-referential for groups
- child_reservations: Relationship to child instances
```

### 11. Room Prep Notes for Staff
- **Endpoints**:
  - `POST /api/v1/staff/rooms/reservations/{reservation_id}/prep-notes` - Create/update notes
  - `GET /api/v1/staff/rooms/reservations/{reservation_id}/prep-notes` - View notes
  - `PUT /api/v1/staff/rooms/prep-notes/{prep_note_id}` - Update notes
  - `GET /api/v1/staff/rooms/prep-notes/incomplete` - List incomplete tasks

**Features**:
- Staff can create preparation instructions before reservation
- Equipment setup requirements listed
- Special requirements documented
- Tracks completion status with timestamp
- Records which staff member completed setup
- Filterable by room or completion status

**Database Model** (`RoomPrepNote`):
```python
- reservation_id: Links to specific booking
- setup_instructions: Text field for detailed instructions
- equipment_to_setup: Array of equipment codes needed
- special_requirements: Additional setup needs
- is_completed: Boolean flag
- completed_by: Staff member ID
- completed_at: Timestamp when completed
```

**Use Cases**:
- Setup projectors and video conferencing
- Arrange tables and chairs for group sessions
- Test equipment before event
- Ensure accessibility accommodations ready
- Stock supplies (whiteboard markers, etc.)

## Database Models

### New Models Added

#### `RoomWaitlist`
```python
class RoomWaitlist(Base):
    id: int
    room_id: int
    patron_id: int
    desired_start_time: datetime
    desired_end_time: datetime
    status: RoomWaitlistStatus  # pending, notified, expired
    notified_at: datetime | None
    created_at: datetime
    expires_at: datetime  # Auto-expires after 7 days
```

#### `RoomPrepNote`
```python
class RoomPrepNote(Base):
    id: int
    reservation_id: int
    setup_instructions: str | None
    equipment_to_setup: list[str] | None
    special_requirements: str | None
    is_completed: bool
    completed_by: int | None
    completed_at: datetime | None
    created_at: datetime
    updated_at: datetime
```

### Updated Models

#### `RoomReservation` (existing, no schema changes)
Already supports all new features via:
- `checked_in_at` for check-in tracking
- `is_staff_override` and `override_reason` for staff overrides
- `is_recurring`, `recurrence_pattern`, `recurrence_end_date` for recurring bookings
- `internal_notes` for prep notes (linked via RoomPrepNote)

## API Endpoints Summary

### Patron Endpoints
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/v1/rooms` | List available rooms |
| GET | `/api/v1/rooms/{room_id}` | Room details & amenities |
| GET | `/api/v1/rooms/{room_id}/availability` | Check availability |
| POST | `/api/v1/rooms/{room_id}/reservations` | Book room |
| GET | `/api/v1/my/reservations` | My reservations |
| PUT | `/api/v1/my/reservations/{id}` | Modify reservation |
| DELETE | `/api/v1/my/reservations/{id}` | Cancel reservation |
| POST | `/api/v1/my/reservations/{id}/check-in` | Check in |
| POST | `/api/v1/rooms/waitlist` | Join waitlist |
| GET | `/api/v1/my/waitlist` | My waitlist entries |
| DELETE | `/api/v1/my/waitlist/{id}` | Leave waitlist |

### Staff Endpoints
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/v1/staff/rooms` | All rooms |
| POST | `/api/v1/staff/rooms` | Create room |
| PUT | `/api/v1/staff/rooms/{id}` | Edit room |
| GET | `/api/v1/staff/rooms/{id}/waitlist` | Room's waitlist |
| POST | `/api/v1/staff/rooms/reservations/override` | Force booking |
| GET | `/api/v1/staff/rooms/reservations/pending` | Approve pending |
| POST | `/api/v1/staff/rooms/reservations/{id}/approve` | Approve reservation |
| POST | `/api/v1/staff/rooms/reservations/{id}/reject` | Reject reservation |
| POST | `/api/v1/staff/rooms/reservations/{id}/prep-notes` | Create prep notes |
| GET | `/api/v1/staff/rooms/prep-notes/incomplete` | Incomplete tasks |
| PUT | `/api/v1/staff/rooms/prep-notes/{id}` | Mark complete |

## Background Jobs (APScheduler)

### Registered Jobs
1. **process_room_no_shows** - Every 5 minutes
   - Marks unchecked-in reservations as no-show
   - Triggers waitlist notifications for released slots

2. **complete_finished_reservations** - Every 15 minutes
   - Marks checked-in reservations as completed

3. **send_room_reservation_reminders** - Daily at 7 AM
   - Sends 24-hour reminder emails
   - Only to patrons who haven't received reminders yet

4. **cleanup_expired_waitlist** - Daily
   - Marks 7+ day old waitlist entries as expired
   - Prevents stale data

## Database Migration

A new migration file has been created: `rrs001_add_room_reservation_enhancements.py`

**Run migration**:
```bash
alembic upgrade head
```

**Tables created**:
- `room_waitlist` with indexes for queries and cleanup
- `room_prep_notes` with foreign keys to reservations

## Notifications

### Email Templates
1. **Reservation Confirmation** - Sent immediately upon booking
2. **Reservation Reminder** - Sent 24 hours before
3. **Approval/Rejection** - When staff reviews pending booking
4. **Cancellation** - When booking is cancelled
5. **Waitlist Available** - When time slot becomes available

All templates include:
- Room details (name, capacity, amenities)
- Date/time information
- Action links (view reservation, check-in, etc.)
- Library branding

## Validation & Business Rules

### Reservation Validation
- Room must be active
- Duration: min 30 mins, max 120 mins (configurable per room)
- Advance booking: min 1 hour, max 14 days (configurable per room)
- Operating hours respected
- No overlapping confirmed reservations
- **NEW**: Patron limited to 1 per calendar day
- Attendee count ≤ room capacity

### Waitlist Validation
- Desired time window must be in future
- Patron cannot waitlist time they already have confirmed reservation
- Automatically expires after 7 days
- Status tracked: pending → notified → expired

### Staff Override Rules
- Staff/Admin only
- Requires override reason (audit trail)
- Bypasses normal approval workflow
- Immediately confirmed
- Flagged in system for transparency

## Configuration

### Room Configuration
Each room can be customized:
```python
{
    "max_duration_minutes": 120,      # Max booking length
    "min_duration_minutes": 30,       # Min booking length
    "advance_booking_days": 14,       # How far ahead
    "min_advance_hours": 1,           # Minimum notice
    "requires_approval": false,       # For study rooms
    "operating_hours": {              # Weekly schedule
        "monday": {"open": "09:00", "close": "21:00"},
        "tuesday": {"open": "09:00", "close": "21:00"},
        ...
    }
}
```

### Waitlist Configuration
- **Duration**: 7 days (hardcoded, customizable)
- **Notification**: Email only
- **Matching**: FIFO (first in, first out)

### No-Show Configuration
- **Grace Period**: 15 minutes
- **Check Frequency**: Every 5 minutes
- **Auto-notification**: Waitlist notified on no-show

## Performance Optimizations

### Database Indexes
- `ix_reservations_room_time` - Fast availability checks
- `ix_reservations_patron_status` - User's reservations
- `ix_waitlist_room_status` - Room waitlist queries
- `ix_waitlist_expires` - Cleanup jobs
- `ix_prep_notes_incomplete` - Staff task lists

### Query Patterns
- Room availability checked with single indexed query
- Patron's daily reservations checked efficiently
- Waitlist notifications batched per reservation
- No N+1 queries in hot paths

## Testing

### Unit Tests
Test files are available in `backend/tests/`:
- Availability calculation logic
- Booking rule validation
- Waitlist matching
- Notification triggers

### Integration Tests
End-to-end testing via API:
- Complete booking workflow
- Check-in and no-show handling
- Waitlist notification flow
- Staff override scenarios

## Future Enhancements

Potential improvements for future iterations:
1. **Proximity Notifications**: Alert patrons 5 minutes before reservation
2. **SMS Reminders**: Text message options for reminders
3. **Analytics Dashboard**: Utilization trends, peak times
4. **Room Cleanup Status**: Track room condition between bookings
5. **Accessibility Features**: ADA accommodations filter
6. **Patron Preferences**: Save favorite rooms/times
7. **Bulk Bookings**: Multi-room reservations for events
8. **Equipment Sharing**: Cross-room equipment tracking
9. **Cost Allocation**: Charge for premium rooms/times
10. **Integration**: Calendar export (iCal, Google Calendar)

## Support & Documentation

For support:
1. Check endpoints in API documentation
2. Review database schema in models/room.py
3. Examine service layer in services/room_service.py
4. Test via OpenAPI/Swagger at `/docs`

## Version History

- **v1.0** (2026-02-05): Initial comprehensive implementation
  - All core features completed
  - Database migration created
  - API endpoints functional
  - Background jobs configured
