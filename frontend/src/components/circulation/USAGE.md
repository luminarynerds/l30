# CheckoutModal Component - Usage Guide

## Overview
A comprehensive React functional component for staff circulation operations. Integrates with 5+ backend endpoints to enable patron search, checkout management, fine tracking, and hold placement.

## Backend Endpoints Connected

1. **GET /api/v1/patrons/search** - Search patrons by email/name
   - Used in: `searchPatrons(token, query, page)`
   - Returns: Paginated patron list with metadata

2. **POST /api/v1/checkouts** - Perform item checkout
   - Used in: `staffCheckoutItem(token, patronId, barcode)`
   - Executes: Barcode scanning and checkout processing

3. **GET /api/v1/patrons/{id}/checkouts** - Retrieve patron checkouts
   - Used in: `getPatronCheckouts(token, patronId)`
   - Displays: Last 5 borrowed items with due dates and status

4. **GET /api/v1/patrons/{id}/fines** - Get patron fines history
   - Used in: `getPatronFineHistory(token, patronId)`
   - Shows: Outstanding fines with breakdown by reason

5. **POST /api/v1/holds** - Place hold on item
   - Used in: `placeHold(token, itemId)`
   - Enables: Quick hold placement from patron's checkout list

## Component Features

### Search Section
- Real-time patron search with debounce (300ms)
- Search by email or full name
- Dropdown with search results (max 10)
- Loading states and error handling

### Patron Info Display
- Name and email
- Library card number
- Current checkout count
- Active holds count
- Total outstanding fines (highlighted if > 0)
- "Change Patron" button to switch selections

### Checkout Form
- Barcode input with focus management
- Auto-focus after successful checkout
- Recent checkout activity (last 5 with timestamps)
- Success/error indicators with color coding

### Last 5 Borrowed Items
- Item title with due date
- Status badges (Active/Overdue)
- Visual highlighting for overdue items
- Individual "Place Hold" button per item

### Fines Section
- List of outstanding fines with amounts
- Reason and description for each fine
- Total outstanding fines calculation
- Visual alert styling for fines present

## Usage Example

```tsx
import { useState } from 'react'
import { CheckoutModal } from '@/components/circulation'

export function StaffPage() {
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false)
  const token = useAuthToken() // Your auth implementation

  return (
    <>
      <button
        onClick={() => setIsCheckoutModalOpen(true)}
        className="px-4 py-2 bg-lsc-orange text-white rounded-lg"
      >
        Open Checkout
      </button>

      <CheckoutModal
        isOpen={isCheckoutModalOpen}
        token={token}
        onClose={() => setIsCheckoutModalOpen(false)}
        onCheckoutComplete={() => {
          // Trigger any refresh logic needed
          console.log('Checkout completed')
        }}
      />
    </>
  )
}
```

## Props

```typescript
interface CheckoutModalProps {
  isOpen: boolean              // Modal visibility state
  token: string | null         // Auth token for API calls
  onClose: () => void          // Close handler
  onCheckoutComplete?: () => void // Optional completion callback
}
```

## State Management

The component uses React hooks for all state:
- **Search State**: query, results, loading, visibility
- **Patron State**: selected patron, checkouts, fines, loading flags
- **Checkout State**: barcode input, recent activity
- **Hold State**: item ID, loading flag

## Error Handling

- All API calls wrapped in try-catch blocks
- Toast notifications for user feedback
- Graceful degradation for failed requests
- Loading states prevent duplicate submissions

## Accessibility Features

- Focus trap in modal (via AccessibleModal)
- Focus management on open/close
- Focus restoration after checkout
- ARIA labels and semantic HTML
- Keyboard support (Escape to close)
- Touch-friendly target sizes

## Styling

- Tailwind CSS with LSC design tokens
- Dark mode support
- Responsive grid layout
- Color-coded status indicators
- Hover and disabled states

## Key Hooks Used

- `useState` - Component state management
- `useRef` - Input references and focus management
- `useEffect` - Lifecycle and focus restoration
- `useCallback` - Memoized event handlers
- `useMemo` - Calculated values (fines total, recent items)

## Type Safety

Full TypeScript support with:
- Imported types from `staff-api` and `circulation-api`
- Component props interface
- State shape interfaces
- Return type annotations

## Performance Optimizations

- Search debounce (300ms) reduces API calls
- useMemo for fines calculation
- useCallback for event handlers
- Pagination built into search
- Max 10 search results displayed

## Integration Notes

- Requires `react-hot-toast` for notifications
- Requires `lucide-react` for icons
- Requires `AccessibleModal` component
- Uses existing `fetchApi` client from codebase
- Follows established LSC color scheme

## File Location
`/opt/lsc/frontend/src/components/circulation/CheckoutModal.tsx`

## Related Components
- `AccessibleModal` - Modal wrapper with focus trap
- `StaffAuditLogPage` - Reference for styling patterns
- `QuickCheckoutModal` - Similar checkout functionality
