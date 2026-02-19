# LibrarianConsultationPage - Quick Reference

## Backend Endpoints

### 1. List Active Schools
```
GET /api/v1/school-partnerships/schools
```
**Auth:** None (public)
**Rate Limit:** 120/minute
**Response:**
```json
[
  {
    "id": 1,
    "name": "Lincoln Elementary",
    "address": "123 Main St",
    "city": "Springfield",
    "state": "IL",
    "partnership_tier": "gold"
  }
]
```

---

### 2. Get User's Consultations for a School
```
GET /api/v1/school-partnerships/consultation-slots/{school_id}/my-registrations
```
**Auth:** Bearer token required
**Rate Limit:** 120/minute
**Response:**
```json
{
  "registrations": [
    {
      "attendee_id": 42,
      "slot_id": 5,
      "title": "Reading Program Strategy",
      "librarian_id": 3,
      "description": "Discuss curriculum alignment",
      "consultation_type": "program_planning",
      "scheduled_date": "2026-02-25T14:00:00",
      "start_time": "14:00",
      "end_time": "15:00",
      "duration_minutes": 60,
      "current_participants": 2,
      "max_participants": 8,
      "registered_at": "2026-02-19T10:30:00"
    }
  ]
}
```

---

### 3. Cancel Consultation Registration
```
DELETE /api/v1/school-partnerships/consultation-slots/{slot_id}/unregister
```
**Auth:** Bearer token required
**Rate Limit:** 60/minute
**Response:** 204 No Content (on success)
**Errors:**
- 404: Registration not found
- 400: Cannot cancel completed consultation

---

## Frontend Components

### Page Structure
```
LibrarianConsultationPage
├── Header
├── School Selector
├── Tab Navigation
│   ├── Available Slots Tab
│   │   └── ConsultationCalendar | SlotCard Grid
│   │       └── SlotCard (multiple)
│   │           └── BookingConfirmationModal
│   └── My Bookings Tab
│       └── RegistrationRow (multiple)
│           └── Cancellation Confirmation Modal
```

### Component Props

**ConsultationCalendar**
- `selectedDate: Date` - Currently selected date
- `onDateChange: (date: Date) => void` - Date selection callback
- `highlightedDates: string[]` - Dates with available slots (ISO format)

**SlotCard**
- `slot: ConsultationSlot` - Consultation slot data
- `onBook: (slot: ConsultationSlot) => void` - Book button callback
- `canBook: boolean` - Whether user can book

**RegistrationRow**
- `registration: UserRegistration` - User's booking data
- `onCancel: (registrationId: number, slotId: number) => void` - Cancel callback

**BookingConfirmationModal**
- `slot: ConsultationSlot | null` - Slot to confirm
- `isOpen: boolean` - Modal visibility
- `onConfirm: (slot: ConsultationSlot) => Promise<void>` - Confirm callback
- `onClose: () => void` - Close callback
- `isLoading: boolean` - Loading state

---

## Type Definitions

```typescript
interface School {
  id: number
  name: string
  address: string
  city: string
  state: string
  partnership_tier: string
}

interface ConsultationSlot {
  id: number
  title: string
  librarian_id: number
  description: string
  consultation_type: string
  scheduled_date: string
  start_time: string
  end_time: string
  duration_minutes: number
  current_participants: number
  max_participants: number
}

interface UserRegistration {
  attendee_id: number
  slot_id: number
  title: string
  librarian_id: number
  description: string
  consultation_type: string
  scheduled_date: string
  start_time: string
  end_time: string
  duration_minutes: number
  current_participants: number
  max_participants: number
  registered_at: string
}
```

---

## User Flows

### Booking a Consultation
1. User lands on page → Schools load
2. User selects school → Slots load
3. Calendar shows dates with available consultations
4. User selects date → Filtered slots show
5. User clicks "Book Consultation" → Modal opens
6. User adds optional notes → Clicks "Confirm Booking"
7. Loading state → Success toast → Slot removed from available
8. Slot appears in "My Bookings" tab

### Canceling a Consultation
1. User clicks "My Bookings" tab
2. User clicks "Cancel Booking" on a registration
3. Confirmation modal asks "Are you sure?"
4. Shows booking details and warning
5. User clicks "Yes, Cancel"
6. API call executes
7. Success toast appears
8. Booking removed from "My Bookings"
9. Slot returns to "Available Slots"

### Filtering Slots
1. User selects date on calendar
2. Page shows only slots on that date
3. User selects consultation type from filter
4. Page shows slots matching both criteria
5. Both filters can be cleared independently

---

## Component Files

**Backend:** `/opt/lsc/backend/app/api/v1/school_reading_partnerships.py` (lines 1424-1571)
**Frontend:** `/opt/lsc/frontend/src/pages/LibrarianConsultationPage.tsx` (complete rewrite)

---

## Testing Checklist

- [ ] Schools load without errors
- [ ] Calendar shows current month with today highlighted
- [ ] Clicking date changes filtered slots
- [ ] Filter by type works correctly
- [ ] Clicking "Book" opens confirmation modal
- [ ] Notes field is optional
- [ ] Confirmation button shows loading state
- [ ] Successful booking appears in "My Bookings"
- [ ] "My Bookings" tab shows registration count badge
- [ ] Cancel booking opens confirmation dialog
- [ ] Cancellation removes from "My Bookings"
- [ ] Cancellation returns slot to "Available Slots"
- [ ] Not logged in shows signin prompts
- [ ] Full slots show "Slot Full" button (disabled)
- [ ] Empty states show helpful messages
- [ ] Dark mode works for all components
- [ ] Mobile layout responsive (single column)
- [ ] Calendar navigation (Prev/Next) works

---

## Error Messages

**API Errors Handled:**
- School not found: "Failed to load schools"
- Slot not found: "Failed to load consultation slots"
- Already registered: "Could not book consultation"
- Slot is full: "Slot is full" (UI disables button)
- Not authenticated: "Please sign in to book a consultation"
- Cancellation failed: "Failed to cancel booking"
- Not registered for slot: "Registration not found for this user"

---

## Configuration

**Rate Limits:**
- GET /schools: 120/minute
- GET /my-registrations: 120/minute
- DELETE /unregister: 60/minute

**Date/Time Format:**
- API: ISO 8601 (2026-02-25T14:00:00)
- Display: "Mon, Feb 25" and "2:00 PM"

**Color Coding:**
- Available slots: Green (availability bar)
- Full slots: Red badge
- Selected date: Border highlight
- Today: Border highlight with earth-600

---

## Deployment Checklist

- [ ] Backend syntax validated
- [ ] Frontend builds successfully
- [ ] No TypeScript errors in new components
- [ ] Database migrations not needed (uses existing models)
- [ ] Environment variables not needed
- [ ] Backward compatible (no breaking changes)
- [ ] Rate limiters configured
- [ ] API endpoints tested in development
- [ ] Frontend API URLs point to correct endpoints
- [ ] Toast notifications work
- [ ] Dark mode tested
- [ ] Mobile responsive tested
- [ ] Authentication flow verified

---

## Performance

- **Bundle Size:** 18.02 kB (4.14 kB gzip)
- **Initial Load:** Schools fetch (no auth) + Calendar render
- **Slot Load:** On school selection
- **Registrations Load:** On school selection (auth required)
- **Queries:** Optimized with filtering on DB layer

---

## Support

For issues or questions:
1. Check the main implementation report: `/opt/lsc/LIBRARIAN_CONSULTATION_IMPLEMENTATION.md`
2. Review type definitions in the TSX file
3. Check API endpoint documentation above
4. Verify authentication tokens are valid
5. Check browser console for error messages
