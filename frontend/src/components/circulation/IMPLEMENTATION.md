# CheckoutModal Implementation Details

## Component Architecture

### Imports
```typescript
// React & Hooks
import { useState, useRef, useEffect, useCallback, useMemo } from 'react'

// Icons (lucide-react)
import { Search, ShoppingCart, Loader2, AlertTriangle, CheckCircle, XCircle, Barcode, AlertCircle, ... } from 'lucide-react'

// API Services
import { searchPatrons, getPatronCheckouts, staffCheckoutItem, getPatronFineHistory } from '@/services/staff-api'
import { placeHold } from '@/services/circulation-api'

// Types
import type { Patron, PatronCheckout } from '@/services/staff-api'
import type { Fine, HoldResponse } from '@/services/circulation-api'

// UI Components
import { AccessibleModal } from '../training/AccessibleModal'
import toast from 'react-hot-toast'
```

## State Management

### Search State
```typescript
const [searchQuery, setSearchQuery] = useState('')
const [searchResults, setSearchResults] = useState<Patron[]>([])
const [isSearching, setIsSearching] = useState(false)
const [showSearchResults, setShowSearchResults] = useState(false)
```
Manages patron search functionality with debounce.

### Patron State
```typescript
interface PatronState {
  patron: Patron | null
  checkouts: PatronCheckout[]
  fines: Fine[]
  loadingCheckouts: boolean
  loadingFines: boolean
}

const [patronState, setPatronState] = useState<PatronState>({
  patron: null,
  checkouts: [],
  fines: [],
  loadingCheckouts: false,
  loadingFines: false,
})
```
Consolidated state for selected patron and their data.

### Checkout State
```typescript
const [barcode, setBarcode] = useState('')
const [isCheckingOut, setIsCheckingOut] = useState(false)
const [recentCheckouts, setRecentCheckouts] = useState<CheckoutResult[]>([])
```
Manages checkout form and recent activity.

### Hold State
```typescript
const [holdItemId, setHoldItemId] = useState<number | null>(null)
const [isPlacingHold, setIsPlacingHold] = useState(false)
```
Tracks hold placement operations.

## Key Functions

### handleSearchChange (Debounced)
```typescript
const handleSearchChange = useCallback(
  (query: string) => {
    setSearchQuery(query)

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    if (!query.trim()) {
      setSearchResults([])
      setShowSearchResults(false)
      return
    }

    setIsSearching(true)
    searchTimeoutRef.current = setTimeout(async () => {
      if (!token) return
      try {
        const result = await searchPatrons(token, query, 1)
        setSearchResults(result.patrons.slice(0, 10))
        setShowSearchResults(true)
      } catch (error) {
        toast.error('Failed to search patrons')
        setSearchResults([])
      } finally {
        setIsSearching(false)
      }
    }, 300)
  },
  [token]
)
```
**Endpoint Used**: `GET /api/v1/patrons/search`
**Features**:
- Debounce reduces API calls
- Max 10 results displayed
- Error handling with toast
- Loading state management

### selectPatron (Data Loading)
```typescript
const selectPatron = useCallback(
  async (patron: Patron) => {
    if (!token) return

    setPatronState(prev => ({
      ...prev,
      patron,
      loadingCheckouts: true,
      loadingFines: true,
    }))

    // Load checkouts
    try {
      const checkouts = await getPatronCheckouts(token, patron.id)
      setPatronState(prev => ({...prev, checkouts, loadingCheckouts: false}))
    } catch (error) {...}

    // Load fines
    try {
      const fineHistory = await getPatronFineHistory(token, patron.id)
      setPatronState(prev => ({...prev, fines: fineHistory.outstanding_fines || [], loadingFines: false}))
    } catch (error) {...}
  },
  [token]
)
```
**Endpoints Used**:
- `GET /api/v1/patrons/{id}/checkouts` - Load patron's checkout history
- `GET /api/v1/patrons/{id}/fines` - Load patron's fine history

### handleCheckout (Barcode Processing)
```typescript
const handleCheckout = useCallback(
  async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !patronState.patron || !barcode.trim() || isCheckingOut) return

    setIsCheckingOut(true)
    try {
      const checkout = await staffCheckoutItem(
        token,
        patronState.patron.id,
        barcode.trim()
      )

      const result: CheckoutResult = {
        success: true,
        itemTitle: checkout.item_title || barcode.trim(),
        timestamp: new Date().toLocaleTimeString(),
      }

      setRecentCheckouts(prev => [result, ...prev].slice(0, 5))
      setBarcode('')
      toast.success(`Checked out: ${result.itemTitle}`)

      // Reload checkouts list
      const checkouts = await getPatronCheckouts(token, patronState.patron.id)
      setPatronState(prev => ({...prev, checkouts}))

      onCheckoutComplete?.()
      barcodeInputRef.current?.focus()
    } catch (error) {
      // Error handling with result tracking
    } finally {
      setIsCheckingOut(false)
    }
  },
  [token, patronState.patron, barcode, isCheckingOut, onCheckoutComplete]
)
```
**Endpoint Used**: `POST /api/v1/checkouts`
**Features**:
- Barcode validation
- Recent activity tracking
- List refresh after checkout
- Auto-focus for next scan
- Error result display

### handlePlaceHold
```typescript
const handlePlaceHold = useCallback(
  async (itemId: number) => {
    if (!token) return

    setIsPlacingHold(true)
    try {
      const response: HoldResponse = await placeHold(token, itemId)
      toast.success('Hold placed successfully')
      setHoldItemId(null)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to place hold'
      toast.error(errorMessage)
    } finally {
      setIsPlacingHold(false)
    }
  },
  [token]
)
```
**Endpoint Used**: `POST /api/v1/holds`
**Features**:
- Per-item hold placement
- Success/error feedback
- Loading state tracking

## Computed Values

### totalFines (useMemo)
```typescript
const totalFines = useMemo(() => {
  return patronState.fines.reduce((sum, fine) => {
    const amount = typeof fine.amount === 'string' ? parseFloat(fine.amount) : fine.amount
    return sum + (isNaN(amount) ? 0 : amount)
  }, 0)
}, [patronState.fines])
```
Efficiently calculates total outstanding fines with type coercion.

### recentPatronCheckouts (useMemo)
```typescript
const recentPatronCheckouts = useMemo(() => {
  return patronState.checkouts.slice(0, 5)
}, [patronState.checkouts])
```
Extracts last 5 checkouts for display.

## Lifecycle Management

### Focus Management (useEffect)
```typescript
useEffect(() => {
  if (isOpen) {
    previousActiveElement.current = document.activeElement as HTMLElement
    const timer = setTimeout(() => {
      searchInputRef.current?.focus()
    }, 100)
    return () => clearTimeout(timer)
  } else {
    // Reset state when closing
    setSearchQuery('')
    setSearchResults([])
    setShowSearchResults(false)
    setBarcode('')
    setRecentCheckouts([])
    setPatronState({
      patron: null,
      checkouts: [],
      fines: [],
      loadingCheckouts: false,
      loadingFines: false,
    })
    if (previousActiveElement.current) {
      previousActiveElement.current.focus()
    }
  }
}, [isOpen])
```
**Features**:
- Stores previous focus element
- Auto-focuses search on open
- Cleans up state on close
- Restores focus on close

## Rendering Structure

### Phase 1: Search (No Patron Selected)
```
Search Input
├── Real-time search with debounce
├── Dropdown results (max 10)
└── Empty state message
```

### Phase 2: Patron Selected
```
Patron Header
├── Name & Email
├── Change Patron Button
│
Patron Stats Grid
├── Current Checkouts
├── Active Holds
├── Library Card
└── Total Fines (highlighted if > 0)
│
Checkout Form
├── Barcode Input
└── Check Out Button
│
Recent Activity
├── Success/Error results with timestamps
└── Max 5 items displayed
│
Last 5 Borrowed Items
├── Item Title
├── Due Date
├── Status Badge (Active/Overdue)
└── Place Hold Button (per item)
│
Fines Section
├── Outstanding Fines List
├── Reason & Description
├── Amount & Date
└── Total Outstanding (footer)
│
Empty States
├── No checkouts
├── No fines
└── No search results
```

## Error Handling Strategy

### API Error Pattern
```typescript
try {
  // API call
  const result = await apiFunction(params)
  // Success handling
  setSuccess(...)
} catch (error) {
  const errorMessage = error instanceof Error
    ? error.message
    : 'Default error message'
  toast.error(errorMessage)
  // Fallback state
} finally {
  // Cleanup
  setLoading(false)
}
```

### Result Tracking
```typescript
interface CheckoutResult {
  success: boolean
  itemTitle?: string
  error?: string
  timestamp: string
}

// Track both successes and failures
setRecentCheckouts(prev => [result, ...prev].slice(0, 5))
```

## Accessibility Features

1. **Focus Management**
   - Tracks and restores focus
   - Auto-focus on modal open
   - Focus trap via AccessibleModal

2. **Semantic HTML**
   - Form elements with labels
   - Button types (submit, button)
   - Role attributes where needed

3. **ARIA Labels**
   - `aria-hidden` on decorative icons
   - Input IDs linked to labels
   - Descriptive button text

4. **Keyboard Support**
   - Escape to close modal
   - Tab navigation
   - Enter to submit

## Performance Optimizations

1. **Debounce**: 300ms on search input
2. **useMemo**: Fines total, recent checkouts
3. **useCallback**: Memoized event handlers
4. **Pagination**: Search results limited to 10
5. **Slice Operations**: Display last 5 of lists
6. **Conditional Rendering**: Only show loaded data

## Testing Considerations

### Unit Tests
- Search debounce timing
- Computed value calculations
- Error handling
- State transitions

### Integration Tests
- API call sequences
- Focus management
- Modal open/close
- Data loading and display

### E2E Tests
- Complete checkout flow
- Search → Select → Checkout
- Fine display
- Hold placement

## Dependencies

### External
- `react-hot-toast` - Notifications
- `lucide-react` - Icons
- `focus-trap-react` - (via AccessibleModal)

### Internal
- `@/services/staff-api` - Staff operations
- `@/services/circulation-api` - Circulation operations
- `@/components/training/AccessibleModal` - Modal wrapper

## File Size & Performance

- **Component**: 668 lines
- **Lines of Logic**: ~400
- **Bundle Impact**: Minimal (mostly composition of existing APIs)
- **Runtime Memory**: ~5-10 KB per instance

---

## Summary

CheckoutModal is a production-ready component that:
- Integrates 5+ backend endpoints seamlessly
- Follows React best practices (hooks, composition)
- Provides excellent error handling and UX
- Maintains accessibility standards
- Optimizes performance with memoization
- Uses TypeScript for safety
- Matches existing design patterns
