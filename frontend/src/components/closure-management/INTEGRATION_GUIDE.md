# Closure Management UI Integration Guide

This guide explains how to integrate closure management components into your LSC application.

## Components Overview

### 1. **ClosureTodayButton**
Quick action button for immediate branch closures.

```typescript
import { CloseTodayButton } from '@/components/closure-management'

<CloseTodayButton
  branchId={currentBranch.id}
  onSuccess={(closure) => console.log('Closed:', closure)}
  onError={(error) => console.error('Error:', error)}
/>
```

**Use Cases:**
- Staff dashboard top bar
- Branch management pages
- Emergency closure workflows

---

### 2. **ClosuresList**
Display active and upcoming closures with management actions.

```typescript
import { ClosuresList } from '@/components/closure-management'

<ClosuresList
  closures={closureData}
  isLoading={isLoading}
  onRefresh={handleRefresh}
/>
```

**Use Cases:**
- Closure management dashboard
- Branch overview pages
- Admin reporting

---

### 3. **ClosureManagementPanel**
Comprehensive closure status and management interface with tabs.

```typescript
import { ClosureManagementPanel } from '@/components/closure-management'

<ClosureManagementPanel
  closure={selectedClosure}
  onClose={() => setSelectedClosure(null)}
  onUpdate={(closure) => handleUpdate(closure)}
/>
```

**Features:**
- Overview tab: Closure dates and documentation
- Notifications tab: Patron/staff/partner notification status
- External Services tab: Website, maps, social media status
- Events tab: Event cancellation and program rescheduling
- Reopening tab: Reopening announcements

---

### 4. **ClosureStatusWidget**
Compact widget for embedding in dashboards and sidebars.

```typescript
import { ClosureStatusWidget } from '@/components/closure-management'

// Full widget
<ClosureStatusWidget
  branchId={branchId}
  onClick={() => openClosurePanel()}
/>

// Compact inline widget
<ClosureStatusWidget
  branchId={branchId}
  compact={true}
  onClick={() => openClosurePanel()}
/>
```

**Use Cases:**
- Staff dashboard widget
- Sidebar closure alerts
- Branch header status indicator

---

### 5. **PublicClosureAlert**
Public-facing banner for displaying on library websites.

```typescript
import { PublicClosureAlert } from '@/components/closure-management'

// Add to your main layout
<PublicClosureAlert
  branchId={branchId}
  branchName={branchName}
/>
```

**Use Cases:**
- Library homepage banner
- Branch detail pages
- Mobile app notification bar

---

## Integration Patterns

### Staff Dashboard Integration

```typescript
import { ClosureStatusWidget, CloseTodayButton } from '@/components/closure-management'
import { useState } from 'react'

export function StaffDashboard() {
  const [closurePanel, setClosurePanel] = useState(null)

  return (
    <div>
      {/* Header with quick actions */}
      <div className="bg-white border-b p-4 flex justify-between items-center">
        <h1>Staff Dashboard</h1>
        <CloseTodayButton branchId={branch.id} />
      </div>

      {/* Closure status widget */}
      <div className="p-4">
        <ClosureStatusWidget
          branchId={branch.id}
          onClick={() => setClosurePanel(true)}
        />
      </div>

      {/* Management panel modal */}
      {closurePanel && (
        <ClosureManagementPanel
          closure={activeClosure}
          onClose={() => setClosurePanel(false)}
        />
      )}
    </div>
  )
}
```

### Branch Management Page

```typescript
import { ClosuresList, CloseTodayButton } from '@/components/closure-management'
import { listUpcomingClosures } from '@/services/branch-api'
import { useState, useEffect } from 'react'

export function BranchManagementPage({ branchId }) {
  const [closures, setClosures] = useState([])

  useEffect(() => {
    loadClosures()
  }, [branchId])

  const loadClosures = async () => {
    const data = await listUpcomingClosures(branchId)
    setClosures(data)
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1>Branch Management</h1>
        <CloseTodayButton
          branchId={branchId}
          onSuccess={() => loadClosures()}
        />
      </div>

      <ClosuresList
        closures={closures}
        onRefresh={loadClosures}
      />
    </div>
  )
}
```

### Public Website Integration

```typescript
import { PublicClosureAlert } from '@/components/closure-management'

export function HomePage() {
  return (
    <>
      <PublicClosureAlert
        branchId={branchId}
        branchName="Main Library"
      />

      {/* Rest of homepage content */}
    </>
  )
}
```

---

## API Integration

### Setting Up API Calls

The components use these API functions (from `branch-api.ts`):

```typescript
// Create immediate closure for today
POST /branches/{branch_id}/closures/close-today
{
  reason: string
  closure_documentation?: string
  send_notifications: boolean
  cancel_events: boolean
  update_external_services: boolean
}

// Get list of upcoming closures
GET /branches/{branch_id}/closures
?days_ahead=30

// Get active closures
GET /branches/{branch_id}/closures/active

// Get closure status
GET /branches/{branch_id}/closures/{closure_id}/status

// Get affected patrons
GET /branches/{branch_id}/closures/{closure_id}/affected-patrons

// Get affected events
GET /branches/{branch_id}/closures/{closure_id}/affected-events

// Update external services
PATCH /branches/{branch_id}/closures/{closure_id}/external-services
{
  website: boolean
  phone_message: boolean
  social_media: boolean
  google_maps: boolean
  apple_maps: boolean
}

// Notify partners
POST /branches/{branch_id}/closures/{closure_id}/notify-partners
{
  partner_list?: string[]
}

// Schedule reopening
POST /branches/{branch_id}/closures/{closure_id}/schedule-reopening
{
  reopening_announcement: string
}
```

---

## State Management

If you're using React Query or SWR for data fetching:

```typescript
import { useQuery, useMutation } from '@tanstack/react-query'
import { listUpcomingClosures, createBranchClosure } from '@/services/branch-api'

export function useClosures(branchId: number) {
  return useQuery(
    ['closures', branchId],
    () => listUpcomingClosures(branchId),
    { staleTime: 30000, refetchInterval: 60000 }
  )
}

export function useCreateClosure(branchId: number) {
  return useMutation(
    (data) => createBranchClosure(branchId, data),
    {
      onSuccess: () => {
        // Refetch closures
        queryClient.invalidateQueries(['closures', branchId])
      }
    }
  )
}
```

---

## Styling Customization

All components use Tailwind CSS and can be customized by modifying the className attributes:

```typescript
// Customize button colors
<CloseTodayButton
  branchId={branchId}
  className="bg-amber-600 hover:bg-amber-700" // Custom colors
/>

// Customize widget appearance
<ClosureStatusWidget
  branchId={branchId}
  compact={false}
  className="rounded-xl shadow-lg" // Custom styling
/>
```

---

## Accessibility

All components follow WAI-ARIA guidelines:
- Proper semantic HTML elements
- ARIA labels for icon buttons
- Keyboard navigation support
- Screen reader compatible
- Color contrast compliance

---

## Error Handling

```typescript
const [error, setError] = useState<string | null>(null)

<CloseTodayButton
  branchId={branchId}
  onError={(error) => {
    setError(error)
    // Show toast notification
    // Log to monitoring service
  }}
/>
```

---

## Real-World Example: Complete Closure Workflow

```typescript
import { useState } from 'react'
import {
  CloseTodayButton,
  ClosureManagementPanel,
  ClosureStatusWidget,
} from '@/components/closure-management'

export function ClosureWorkflow({ branchId, branchName }) {
  const [activeClosure, setActiveClosure] = useState(null)
  const [showPanel, setShowPanel] = useState(false)
  const [success, setSuccess] = useState('')

  const handleCloseSuccess = (closure) => {
    setActiveClosure(closure)
    setShowPanel(true)
    setSuccess(`${branchName} closed: ${closure.reason}`)

    // Auto-dismiss success message
    setTimeout(() => setSuccess(''), 3000)
  }

  return (
    <div className="space-y-6">
      {/* Success notification */}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded p-4">
          <p className="text-green-800 font-medium">{success}</p>
        </div>
      )}

      {/* Quick actions */}
      <div className="flex gap-2">
        <CloseTodayButton
          branchId={branchId}
          onSuccess={handleCloseSuccess}
        />
      </div>

      {/* Current status widget */}
      {activeClosure && (
        <ClosureStatusWidget
          branchId={branchId}
          onClick={() => setShowPanel(true)}
        />
      )}

      {/* Management panel */}
      {showPanel && activeClosure && (
        <ClosureManagementPanel
          closure={activeClosure}
          onClose={() => setShowPanel(false)}
          onUpdate={(closure) => setActiveClosure(closure)}
        />
      )}
    </div>
  )
}
```

---

## Questions?

For more information on closure management features, see:
- Backend service: `backend/app/services/closure_management_service.py`
- API endpoints: `backend/app/api/v1/branches.py` (closure endpoints)
- Database schema: `backend/alembic/versions/cm001_add_closure_management.py`
