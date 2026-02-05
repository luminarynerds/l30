# Tech Booking Components

Complete UI component library for the technology assistance booking system.

## Components

### 1. BookingConfirmationModal
Displays after successful booking with details, next steps, and confirmation code.

**Props:**
- `isOpen: boolean` - Whether modal is visible
- `booking: TechAssistanceBooking` - The confirmed booking
- `onClose: () => void` - Close callback

**Features:**
- Session details display (date, time, duration)
- Confirmation ID with copy-to-clipboard
- Email reminder preference toggle
- Next steps checklist
- Contact info display

---

### 2. SessionInProgressView
Real-time session management view for staff during tech help sessions.

**Props:**
- `booking: BookingDetailResponse` - Active booking
- `onSessionEnd: () => void` - End session callback

**Features:**
- Real-time elapsed time counter
- Progress bar to session end
- Quick notes textarea
- Pause/Resume controls
- Time warning alerts

---

### 3. PostSessionImpactForm
Staff form to record session outcomes and impact immediately after session.

**Props:**
- `booking: BookingDetailResponse` - Completed booking
- `onSubmit: () => void` - Success callback

**Features:**
- Confidence before/after scale (1-5)
- Goal achievement checkbox
- Independence level assessment
- Satisfaction rating with stars
- Skills/concepts taught input
- Patron feedback collection
- Staff recommendations
- Follow-up interest tracking

---

### 4. PatronSessionDetailsCard
Expandable card showing patron's past session details with notes and resources.

**Props:**
- `booking: BookingDetailResponse` - Session booking with all related data

**Features:**
- Session info (date, time, status)
- Quick impact stats
- Collapsible session notes
- Collapsible resources with download links
- Collapsible impact summary with skills and feedback
- Confidence improvement display
- Goal achievement indicator

---

### 5. AvailabilityCalendar
Visual calendar grid showing available time slots by day of week.

**Props:**
- `onSlotSelect: (date: Date, time: string) => void` - Slot selection callback

**Features:**
- 7-day calendar view
- Week navigation (previous/next)
- Available/unavailable slot indicators
- Time slot grid per day
- Selected slot display
- Legend showing availability status

---

### 6. ResourceDistributionPanel
Staff interface to select library resources and send to patron.

**Props:**
- `booking: BookingDetailResponse` - Booking to send resources to
- `onResourcesSent: () => void` - Send callback

**Features:**
- Library resource browser
- Custom resource add form
- Resource preview dialog
- Selected resources counter
- Email destination display
- Already-attached resource list

---

### 7. FollowUpQuickBook
One-click follow-up session rebooking based on staff recommendations.

**Props:**
- `originalBooking: BookingDetailResponse` - Original session
- `onFollowUpBooked: (booking) => void` - Booking success callback

**Features:**
- Automatic follow-up recommendation
- Reasons for follow-up display
- Timing selection (1 week, 2 weeks, 1 month)
- Quick booking confirmation
- Session details preview

---

### 8. AnalyticsDashboard
Comprehensive analytics showing impact metrics, trends, and performance.

**Props:**
- `bookings: BookingDetailResponse[]` - Bookings to analyze
- `timeRange?: 'week' | 'month' | 'year'` - Analysis period

**Features:**
- Key performance indicators (KPIs):
  - Total sessions
  - Average confidence gain
  - Goals achieved %
  - Satisfaction rating
  - Top topic
- Weekly trend chart
- Popular topics pie chart
- Staff performance table
- Real-time calculations

---

### 9. VolunteerTutorApprovalCards
Interactive cards for reviewing and approving volunteer tutors.

**Props:**
- `tutors: TechVolunteerTutor[]` - Tutors to review
- `onApprovalChange: () => void` - Change callback

**Features:**
- Separate pending/approved sections
- Contact info (email, phone)
- Background display
- Verification status (background check, training)
- Session statistics and ratings
- Approve/reject actions
- Expandable detail view
- Status history display

---

### 10. StaffExpertiseSettings
Configure staff expertise and availability settings.

**Props:** (None - uses hooks internally)

**Features:**
- Topic selection from available list
- Max concurrent sessions setting
- Bio/qualifications textarea
- Languages spoken management
- Volunteer coordinator role toggle
- Quick stats display
- Edit/view modes
- Automatic save on submission

---

## Usage Examples

### Patron Booking Flow
```tsx
import { BookingConfirmationModal, AvailabilityCalendar } from '@/components/tech-booking'

export function BookingFlow() {
  const [booking, setBooking] = useState<TechAssistanceBooking | null>(null)
  const [showConfirm, setShowConfirm] = useState(false)

  const handleSlotSelect = (date: Date, time: string) => {
    // Create booking
    const newBooking = await createBooking({...})
    setBooking(newBooking)
    setShowConfirm(true)
  }

  return (
    <>
      <AvailabilityCalendar onSlotSelect={handleSlotSelect} />
      {booking && (
        <BookingConfirmationModal
          isOpen={showConfirm}
          booking={booking}
          onClose={() => setShowConfirm(false)}
        />
      )}
    </>
  )
}
```

### Staff Session Management
```tsx
import {
  SessionInProgressView,
  PostSessionImpactForm,
  ResourceDistributionPanel,
} from '@/components/tech-booking'

export function SessionManagement({ booking }: Props) {
  const [stage, setStage] = useState<'progress' | 'impact' | 'resources'>('progress')

  return (
    <>
      {stage === 'progress' && (
        <SessionInProgressView
          booking={booking}
          onSessionEnd={() => setStage('impact')}
        />
      )}
      {stage === 'impact' && (
        <PostSessionImpactForm
          booking={booking}
          onSubmit={() => setStage('resources')}
        />
      )}
      {stage === 'resources' && (
        <ResourceDistributionPanel
          booking={booking}
          onResourcesSent={() => {/* completion */}}
        />
      )}
    </>
  )
}
```

### Patron Session History
```tsx
import { PatronSessionDetailsCard } from '@/components/tech-booking'

export function SessionHistory({ bookings }: Props) {
  return (
    <div className="space-y-3">
      {bookings.map((booking) => (
        <PatronSessionDetailsCard key={booking.id} booking={booking} />
      ))}
    </div>
  )
}
```

### Admin Analytics
```tsx
import { AnalyticsDashboard } from '@/components/tech-booking'

export function TechBookingAnalytics() {
  const { data: bookings } = useQuery({
    queryKey: ['all-bookings'],
    queryFn: () => getAllBookings()
  })

  return <AnalyticsDashboard bookings={bookings} timeRange="month" />
}
```

### Volunteer Management
```tsx
import {
  VolunteerTutorApprovalCards,
  StaffExpertiseSettings,
} from '@/components/tech-booking'

export function VolunteerCoordination() {
  const { data: tutors } = useQuery({
    queryKey: ['volunteer-tutors'],
    queryFn: () => listVolunteerTutors()
  })

  return (
    <>
      <StaffExpertiseSettings />
      <VolunteerTutorApprovalCards tutors={tutors} onApprovalChange={() => {}} />
    </>
  )
}
```

## Styling

All components use:
- **Tailwind CSS** for styling
- **Shadcn/ui** for base components
- **Recharts** for data visualization
- **date-fns** for date handling

## Dependencies

- `@tanstack/react-query` - Data fetching
- `sonner` - Toast notifications
- `recharts` - Charts
- `date-fns` - Date utilities
- `lucide-react` - Icons

## Integration with Main Pages

These components are integrated into:
- `TechBookingPage.tsx` - Patron booking interface
- `StaffTechBookingPage.tsx` - Staff management dashboard

They can also be used independently for custom implementations.
