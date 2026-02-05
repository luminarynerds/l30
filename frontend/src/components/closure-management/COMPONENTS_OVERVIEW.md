# Closure Management Components - Complete Overview

## Component Hierarchy

```
ClosureTodayButton
├── One-click closure action
└── Opens ClosureManagementPanel

ClosureManagementPage (Full Page)
├── ClosureTodayButton
├── ClosureStatusWidget
├── ClosuresList
│   └── ClosureManagementPanel
└── Workflow Checklist

ClosureManagementPanel (Modal/Dialog)
├── Overview Tab
├── Notifications Tab (PatronNotificationPreview)
├── External Services Tab (ExternalServicePanel)
├── Events Tab (EventCancellationForm)
└── Reopening Tab (ReopeningWizard)

PublicClosureAlert
└── Public website banner

Dashboard Widgets
├── ClosureStatusWidget (Compact/Full)
└── ClosuresList (Active & Upcoming)
```

## Core Components (5)

### 1. **ClosureTodayButton**
**Purpose:** Quick action for immediate closures
- Reason input field
- Documentation textarea
- Checkboxes for notifications/events/services
- Modal confirmation dialog
- Real-time validation

**Usage:**
```typescript
<ClosureTodayButton
  branchId={branchId}
  onSuccess={(closure) => handleSuccess(closure)}
  onError={(error) => handleError(error)}
/>
```

---

### 2. **ClosureManagementPanel**
**Purpose:** Comprehensive closure status dashboard with 5 tabs
- **Overview:** Dates, documentation, timeline
- **Notifications:** Patron, staff, partner status
- **External Services:** Website, maps, social media, phone
- **Events:** Event cancellation status, program rescheduling
- **Reopening:** Reopening announcements

**Usage:**
```typescript
<ClosureManagementPanel
  closure={closure}
  onClose={() => setPanel(false)}
  onUpdate={(closure) => handleUpdate(closure)}
/>
```

---

### 3. **ClosuresList**
**Purpose:** Display active and upcoming closures
- Prominent active closure alert
- Completion progress bar
- Status grid indicators
- Upcoming closures list
- Click-through to management panel

**Usage:**
```typescript
<ClosuresList
  closures={closures}
  isLoading={isLoading}
  onRefresh={loadClosures}
/>
```

---

### 4. **ClosureStatusWidget**
**Purpose:** Embeddable closure status indicator
- Full and compact modes
- Progress percentage
- 2x2 status grid
- Click-through to panel
- Perfect for dashboards/sidebars

**Usage:**
```typescript
// Full widget
<ClosureStatusWidget branchId={branchId} />

// Compact
<ClosureStatusWidget branchId={branchId} compact={true} />
```

---

### 5. **PublicClosureAlert**
**Purpose:** Public-facing website closure banner
- Red alert banner
- Dismissible
- Closure reason and description
- Auto-hide when not applicable

**Usage:**
```typescript
<PublicClosureAlert
  branchId={branchId}
  branchName="Main Library"
/>
```

---

## Advanced Components (6)

### 6. **ExternalServicePanel**
**Purpose:** Manage external service updates during closure
- Service cards for: Website, Phone, Social Media, Google Maps, Apple Maps
- External links to each service
- Expandable detail views
- Message templates
- Completion tracking
- Progress bar

**Features:**
- Status indicators (✓ complete, ⏱️ pending)
- Suggested messages pre-filled
- Open-in-new-window links
- Mark as complete actions
- Overall progress summary

**Usage:**
```typescript
<ExternalServicePanel
  closureId={closureId}
  website={false}
  phoneMessage={false}
  socialMedia={false}
  googleMaps={false}
  appleMaps={false}
  onUpdate={async (services) => {
    // Call API to update
  }}
/>
```

---

### 7. **PatronNotificationPreview**
**Purpose:** Preview and send notifications to patrons with holds
- Affected patrons table
- Email/SMS toggle
- Message preview (email or SMS)
- Character count & SMS segmentation
- Copy message to clipboard
- Send notifications button

**Features:**
- Shows patron name, email, item title
- Handles SMS character limits automatically
- Email and SMS message variants
- Summary of affected patrons
- One-click send

**Usage:**
```typescript
<PatronNotificationPreview
  closureId={closureId}
  closureReason="Emergency Closure"
  startDate="2026-02-05"
  endDate="2026-02-05"
  affectedPatrons={patrons}
  onSendNotifications={async () => {
    // Send notifications
  }}
/>
```

---

### 8. **EventCancellationForm**
**Purpose:** Cancel events and notify attendees
- Multi-select event list
- Expandable event details
- Customizable cancellation message
- Email preview
- Notification toggle
- Progress tracking

**Features:**
- Shows event title, time, location, category, audience
- Select/deselect all
- Pre-filled cancellation reason
- Email template preview
- Tracks cancelled events
- Shows status of remaining events

**Usage:**
```typescript
<EventCancellationForm
  closureId={closureId}
  closureReason="Emergency"
  startDate="2026-02-05"
  endDate="2026-02-05"
  affectedEvents={events}
  onCancelEvents={async (eventIds, message) => {
    // Cancel events
  }}
/>
```

---

### 9. **ReopeningWizard**
**Purpose:** Multi-step wizard for scheduling reopening
- 4-step workflow: Message → Timing → Preview → Confirm
- Pre-built announcement templates
- Message customization
- Date/time selection
- Email & SMS preview
- Completion confirmation

**Features:**
- 4 template options (Standard, Extended, Brief, Emergency)
- Character count tracking
- Beautiful UI with step progress
- Email and SMS preview
- Timezone-aware scheduling
- Success state with confirmation

**Usage:**
```typescript
<ReopeningWizard
  closureEndDate="2026-02-05"
  onScheduleReopening={async (announcement, scheduledFor) => {
    // Schedule reopening
  }}
/>
```

---

### 10. **ClosureHistoryBrowser**
**Purpose:** View past closures and analytics
- Statistics dashboard (total, avg duration, high impact, success)
- Full-text search
- Impact-based filtering
- Sorting options
- Expandable detail view
- Reuse closure reason

**Features:**
- 4 stats cards (Total, Avg Duration, High Impact, Avg Success)
- Search by reason
- Filter by impact level
- Sort by: Date, Impact, Duration, Success
- Expandable rows with notes
- Copy/reuse closure reasons
- Success ratings

**Usage:**
```typescript
<ClosureHistoryBrowser
  closures={historicalClosures}
  onSelectReason={(reason) => {
    // Pre-fill reason in new closure form
  }}
/>
```

---

### 11. **ClosureReasonTemplates**
**Purpose:** Pre-built closure reasons with auto-documentation
- 5 default templates
- Custom reason input
- Template-specific icons
- Pre-filled documentation
- Selection with visual feedback
- Best practices guide

**Features:**
- Templates: Weather, Power, Emergency, Staffing, Maintenance
- Each template has documentation suggestion
- Custom reason with character limit
- Template selection shows pre-filled docs
- Reference tips for reason selection

**Usage:**
```typescript
<ClosureReasonTemplates
  onSelectReason={(reason) => {
    // Pre-fill reason in closure form
  }}
/>
```

---

## Full Page Component

### **ClosureManagementPage**
**Purpose:** Complete staff dashboard for closure management
- Header with statistics
- One-click close button
- Closure list (active & upcoming)
- Quick reference checklist (6 steps)
- Error/success messaging
- Real-time refresh

**Usage:**
```typescript
<ClosureManagementPage
  branchId={branchId}
  branchName="Main Library"
/>
```

---

## Integration Patterns

### Pattern 1: Staff Dashboard Integration
```typescript
function StaffDashboard() {
  const [showClosurePanel, setShowClosurePanel] = useState(false)

  return (
    <>
      <ClosureTodayButton branchId={branch.id} />
      <ClosureStatusWidget
        branchId={branch.id}
        onClick={() => setShowClosurePanel(true)}
      />
    </>
  )
}
```

### Pattern 2: Closure Workflow
```typescript
function ClosureWorkflow() {
  const [step, setStep] = useState('reason')

  return (
    <>
      {step === 'reason' && <ClosureReasonTemplates />}
      {step === 'patrons' && <PatronNotificationPreview />}
      {step === 'events' && <EventCancellationForm />}
      {step === 'external' && <ExternalServicePanel />}
      {step === 'reopening' && <ReopeningWizard />}
    </>
  )
}
```

### Pattern 3: Public Website
```typescript
function HomePage() {
  return (
    <>
      <PublicClosureAlert branchId={branchId} />
      {/* Rest of homepage */}
    </>
  )
}
```

---

## Data Flow

```
ClosureTodayButton
  ↓ (creates closure)
  → ClosureManagementPanel
  ├→ PatronNotificationPreview (manage patron holds)
  ├→ EventCancellationForm (cancel events)
  ├→ ExternalServicePanel (update services)
  └→ ReopeningWizard (schedule reopening)

ClosureHistoryBrowser
  ↓ (select reason)
  → ClosureReasonTemplates
  ↓ (pre-fills reason)
  → ClosureTodayButton
```

---

## Styling & Customization

All components use Tailwind CSS with consistent design patterns:
- Red (#ef4444) for closures/alerts
- Green (#16a34a) for success/complete
- Blue (#2563eb) for actions/info
- Yellow (#eab308) for warnings
- Gray (#6b7280) for neutral

### Color Usage:
- **Red:** Closure-related, alerts, urgent
- **Green:** Success, completion, confirmation
- **Blue:** Actions, information, interactive
- **Yellow:** Warnings, in-progress, pending
- **Gray:** Neutral, secondary, disabled

### Typography:
- Bold titles for section headers
- Medium weight for labels
- Regular for body text
- Monospace for code/messages

---

## Accessibility Features

All components include:
- Semantic HTML (buttons, dialogs, forms)
- ARIA labels for icon buttons
- Keyboard navigation
- Focus management
- Screen reader support
- Color contrast compliance
- Reduced motion support
- Clear error messages

---

## TypeScript Interfaces

```typescript
interface BranchClosure {
  id: number
  branch_id: number
  start_date: string
  end_date: string
  reason: string
  closure_documentation?: string
  patrons_with_holds_notified: boolean
  staff_notified: boolean
  website_updated: boolean
  events_canceled: boolean
  // ... 15+ fields total
}

interface PatronWithHolds {
  patron_id: number
  patron_name: string
  patron_email?: string
  item_title: string
}

interface AffectedEvent {
  event_id: number
  title: string
  start_time?: string
  end_time?: string
  location?: string
}
```

---

## Component File Sizes

- ClosureTodayButton: ~4.5 KB
- ClosureManagementPanel: ~8.2 KB
- ClosuresList: ~6.1 KB
- ClosureStatusWidget: ~5.3 KB
- PublicClosureAlert: ~2.1 KB
- ExternalServicePanel: ~5.8 KB
- PatronNotificationPreview: ~7.2 KB
- EventCancellationForm: ~8.4 KB
- ReopeningWizard: ~10.1 KB
- ClosureHistoryBrowser: ~8.7 KB
- ClosureReasonTemplates: ~4.9 KB

**Total:** ~70.3 KB (highly tree-shakeable)

---

## Testing Scenarios

### Scenario 1: Emergency Closure
1. Click "Close Today"
2. Select "Emergency" template
3. Confirm notifications
4. View affected patrons
5. Cancel events
6. Update external services

### Scenario 2: Maintenance Closure
1. Select "Maintenance" template
2. Review affected events
3. Reschedule programs
4. Notify patrons
5. Update website/maps
6. Schedule reopening

### Scenario 3: Weather Closure
1. Click "Close Today"
2. Select "Severe Weather" template
3. Send notifications immediately
4. Cancel outdoor events
5. Update all external services
6. View reopening options

---

## Performance Considerations

- All components use React.memo for optimization
- Event handlers properly memoized
- Lazy loading for expandable sections
- Minimal re-renders with useState/useCallback
- CSS-in-JS (Tailwind) for efficient styling
- No external dependencies beyond React/Lucide

---

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS 14+, Android 11+)

---

## Future Enhancements

- Drag-and-drop rescheduling
- Bulk closure management
- SMS delivery tracking
- Social media scheduling integration
- Multi-branch closures
- Closure templates with versioning
- Advanced analytics dashboard
- Email template customization
- Notification preference center

---

For questions or integration help, refer to `INTEGRATION_GUIDE.md`
