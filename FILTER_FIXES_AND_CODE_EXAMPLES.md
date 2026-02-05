# LSC Frontend Filtering - Code Fixes & Examples

## Critical Issues & Solutions

---

## Issue #1: 🔴 CRITICAL - EventsPage "Upcoming Only" Default

### Problem
EventsPage applies an implicit `upcoming: true` filter that is invisible to users. When all events are past, the page appears empty with no indication why.

**Location:** `frontend/src/pages/EventsPage.tsx:1193-1196`

```typescript
// CURRENT CODE (PROBLEMATIC)
const effectiveFilters = useMemo(() => ({
  ...filters,
  upcoming: !showPastEvents,  // ← Invisible filter!
}), [filters, showPastEvents])
```

### Solution 1: Add Clear Visual Indicator

**File:** `frontend/src/pages/EventsPage.tsx`

```typescript
// Add this component inside the page, after the header:

{!showPastEvents && (
  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 flex items-start gap-3">
    <InfoIcon className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
    <div>
      <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
        Showing upcoming events only
      </p>
      <p className="text-xs text-blue-800 dark:text-blue-200 mt-1">
        Looking for past events? Use the filter below or
        <button
          onClick={() => setShowPastEvents(true)}
          className="font-semibold underline hover:no-underline ml-1"
        >
          view the event archive
        </button>
      </p>
    </div>
  </div>
)}
```

### Solution 2: Change Default to Show All Events

**Alternative approach:** Show all events by default (not just upcoming)

```typescript
// MODIFIED CODE
const effectiveFilters = useMemo(() => {
  // By default, show all events (no upcoming filter)
  if (showPastEvents === undefined) {
    return filters
  }
  // If user explicitly toggles, apply the filter
  return {
    ...filters,
    upcoming: !showPastEvents,
  }
}, [filters, showPastEvents])
```

### Solution 3: Remember User Preference

Store the user's preference for showing past events in localStorage:

```typescript
// Add to EventsPage.tsx
const PAST_EVENTS_PREF_KEY = 'lsc-events-show-past'

useEffect(() => {
  // Load preference on mount
  const savedPref = localStorage.getItem(PAST_EVENTS_PREF_KEY)
  if (savedPref === 'true') {
    setShowPastEvents(true)
  }
}, [])

useEffect(() => {
  // Save preference when it changes
  localStorage.setItem(PAST_EVENTS_PREF_KEY, String(showPastEvents))
}, [showPastEvents])
```

---

## Issue #2: 🟡 WARNING - Stale Filters in localStorage

### Problem
CatalogPage saves filter preferences to localStorage, which persist across sessions. If a user set restrictive filters, they're restored automatically on next visit.

**Location:** `frontend/src/pages/CatalogPage.tsx:504-515`

```typescript
// CURRENT CODE
useEffect(() => {
  try {
    localStorage.setItem(SEARCH_PREFS_KEY, JSON.stringify({
      filters,
      simplifiedView,
      sortBy,
      sortDirection,
    }))
  } catch {
    // Ignore errors saving preferences
  }
}, [filters, simplifiedView, sortBy, sortDirection])
```

### Solution 1: Validate Filters Before Restoration

```typescript
// IMPROVED CODE in CatalogPage.tsx (around line 460)

// Load saved search preferences with validation
useEffect(() => {
  try {
    const saved = localStorage.getItem(SEARCH_PREFS_KEY)
    if (saved) {
      const prefs = JSON.parse(saved)

      // Add this validation
      if (typeof prefs !== 'object' || prefs === null) {
        localStorage.removeItem(SEARCH_PREFS_KEY)
        return
      }

      // Validate and sanitize filters MORE STRICTLY
      if (prefs.filters && typeof prefs.filters === 'object') {
        const validatedFilters = {
          // Only restore if filters are genuinely empty-default
          item_type: (typeof prefs.filters.item_type === 'string' && prefs.filters.item_type) ? prefs.filters.item_type : '',
          status: (typeof prefs.filters.status === 'string' && prefs.filters.status) ? prefs.filters.status : '',
          year_min: (typeof prefs.filters.year_min === 'string' && prefs.filters.year_min) ? prefs.filters.year_min : '',
          year_max: (typeof prefs.filters.year_max === 'string' && prefs.filters.year_max) ? prefs.filters.year_max : '',
          location: (typeof prefs.filters.location === 'string') ? prefs.filters.location.slice(0, 50) : '',
        }

        // NEW: Check if filters are too restrictive
        const hasValidFilters = Object.values(validatedFilters).some(v => v)
        if (!hasValidFilters) {
          // No filters, safe to restore
          setFilters(validatedFilters)
        } else {
          // Has filters - ask user or require explicit action
          console.warn('Previous search filters found. Use "Clear All" to remove them.')
          // Don't auto-restore restrictive filters
        }
      }

      // ... rest of code
    }
  } catch (_err) {
    console.error('Error loading search preferences:', _err)
    localStorage.removeItem(SEARCH_PREFS_KEY)
  }
}, [])
```

### Solution 2: Add Filter Metadata

Track when filters were last set:

```typescript
// Enhanced localStorage structure
interface SearchPreferences {
  filters: FilterState
  simplifiedView: boolean
  sortBy: CatalogSortBy
  sortDirection: CatalogSortDirection
  timestamp: number  // When filters were set
  version: number    // For future migrations
}

// When saving:
localStorage.setItem(SEARCH_PREFS_KEY, JSON.stringify({
  filters,
  simplifiedView,
  sortBy,
  sortDirection,
  timestamp: Date.now(),
  version: 1,
}))

// When loading:
const saved = localStorage.getItem(SEARCH_PREFS_KEY)
if (saved) {
  const prefs = JSON.parse(saved)
  // Only restore if filters are less than 24 hours old
  const age = Date.now() - prefs.timestamp
  if (age > 24 * 60 * 60 * 1000) {
    // Filters too old, don't restore
    console.log('Saved filters are older than 24 hours, starting fresh')
    localStorage.removeItem(SEARCH_PREFS_KEY)
  }
}
```

### Solution 3: Add Clear on Logout

Clear filters when user logs out:

```typescript
// In AuthContext logout handler or Login component
const handleLogout = () => {
  // Clear filter preferences on logout
  localStorage.removeItem('lsc-catalog-search-prefs')
  localStorage.removeItem('lsc-recent-searches')

  // Perform logout
  logoutUser()
}
```

---

## Issue #3: 🟡 WARNING - Empty Pagination Pages

### Problem
If user navigates to a page number that doesn't exist (e.g., page 5 when only 2 pages exist), they see an empty results list with no clear indication of the issue.

**Location:** `frontend/src/pages/CatalogPage.tsx:1159-1181`

```typescript
// CURRENT CODE
{preferPagination && data.pages > 1 && (
  <div className="flex items-center justify-center gap-2 pt-4">
    <button
      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
      disabled={currentPage === 1}
      // ... rest of pagination
    />
  </div>
)}
```

### Solution: Add Validation & Reset

```typescript
// IMPROVED CODE

// After data loads, validate currentPage
useEffect(() => {
  if (data && currentPage > data.pages && data.pages > 0) {
    // Current page is out of bounds, reset to last page
    setCurrentPage(data.pages)
  }
}, [data, currentPage])

// In render, add warning if page was adjusted:
{preferPagination && data && currentPage > data.pages && (
  <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 rounded-lg text-sm text-amber-800 dark:text-amber-100 mb-4">
    ⚠️ Page {currentPage} doesn't exist. Showing last available page ({data.pages}).
  </div>
)}

// Original pagination code
{preferPagination && data.pages > 1 && (
  <div className="flex items-center justify-center gap-2 pt-4">
    <button
      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
      disabled={currentPage === 1}
      // ... rest
    />
    <span>
      Page {currentPage} of {data.pages}
    </span>
    <button
      onClick={() => setCurrentPage(p => Math.min(data.pages, p + 1))}
      disabled={currentPage === data.pages}
      // ... rest
    />
  </div>
)}
```

---

## Issue #4: Improve Filter State Visibility

### Problem
Users don't see a complete picture of what filters are applied, especially hidden filters like EventsPage's `upcoming: true`.

### Solution: Create Filter Debug Component

**New File:** `frontend/src/components/FilterDebugger.tsx`

```typescript
import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

interface FilterDebuggerProps {
  filters: Record<string, unknown>
  label?: string
}

/**
 * Development tool to display current filter state
 * Only shown in development mode
 */
export function FilterDebugger({ filters, label = 'Filters' }: FilterDebuggerProps) {
  const [expanded, setExpanded] = useState(false)

  // Only show in development
  if (process.env.NODE_ENV !== 'development') {
    return null
  }

  const activeFilters = Object.entries(filters).filter(
    ([_, value]) => value !== undefined && value !== null && value !== ''
  )

  return (
    <details
      open={expanded}
      className="fixed bottom-4 right-4 bg-gray-900 text-white rounded-lg p-3 max-w-sm font-mono text-xs z-50"
    >
      <summary
        onClick={(e) => {
          e.preventDefault()
          setExpanded(!expanded)
        }}
        className="cursor-pointer flex items-center gap-2 font-bold"
      >
        <ChevronDown className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        🐛 {label} ({activeFilters.length})
      </summary>
      {expanded && (
        <pre className="mt-2 max-h-48 overflow-auto bg-gray-800 p-2 rounded">
          {JSON.stringify(filters, null, 2)}
        </pre>
      )}
    </details>
  )
}

// Usage in CatalogPage:
<FilterDebugger filters={{ query: submittedQuery, ...debouncedFilters }} label="Catalog Filters" />

// Usage in EventsPage:
<FilterDebugger filters={effectiveFilters} label="Event Filters" />
```

---

## Issue #5: Add Filter Reset on Logout

### Location: `frontend/src/contexts/AuthContext.tsx`

```typescript
// IMPROVED logout function

const logout = useCallback(async () => {
  try {
    // Clear all filter-related localStorage
    const filterKeys = [
      'lsc-catalog-search-prefs',
      'lsc-recent-searches',
      'lsc_recent_searches',
      'lsc-search-filters',  // Any other filter keys
    ]

    filterKeys.forEach(key => {
      try {
        localStorage.removeItem(key)
      } catch (e) {
        console.warn(`Failed to clear ${key}:`, e)
      }
    })

    // Clear React Query cache (if using it)
    queryClient.clear()

    // Perform actual logout
    await logoutUser()

    // Redirect to login
    navigate('/login')
  } catch (error) {
    console.error('Logout error:', error)
  }
}, [queryClient, navigate])
```

---

## Issue #6: Add Filter Change Handlers with Logging

### Solution: Track Filter Changes

```typescript
// In CatalogPage.tsx
const handleFilterChange = useCallback((
  key: keyof typeof filters,
  value: string
) => {
  // Log filter changes in development
  if (process.env.NODE_ENV === 'development') {
    console.log(`[CatalogPage] Filter changed: ${key} = "${value}"`)
  }

  setFilters(prev => ({
    ...prev,
    [key]: value
  }))
}, [])

const handleClearFilters = () => {
  console.log('[CatalogPage] All filters cleared')
  setFilters({
    item_type: '',
    status: '',
    year_min: '',
    year_max: '',
    location: '',
  })
  setShowNewArrivals(false)
  setCurrentPage(1)
  announceToScreenReader('All filters cleared')
}
```

---

## Testing Checklist

### Test 1: Filter Persistence
```javascript
// Step 1: Set filters
// Step 2: Close dev tools
localStorage.getItem('lsc-catalog-search-prefs')

// Expected: Should see filter values
// Actual: [Run test and verify]

// Step 3: Reload page
// Expected: Filters restored
// Actual: [Run test and verify]
```

### Test 2: EventsPage Upcoming Filter
```javascript
// Step 1: Open EventsPage
// Step 2: Open Network tab
// Step 3: Look for API request to /api/v1/events
// Expected: Should include ?upcoming=true parameter
// Step 4: Click "Show Past Events"
// Expected: Parameter should change or be removed
```

### Test 3: Empty Pagination
```javascript
// Step 1: Load CatalogPage with results
// Step 2: Click pagination "Next" multiple times
// Expected: "Next" button disables at last page
// Actual: [Run test and verify]
```

### Test 4: Filter Validation
```javascript
// Step 1: In console, manually set invalid filter
localStorage.setItem('lsc-catalog-search-prefs', JSON.stringify({
  filters: { item_type: null, status: 123 },  // Invalid types
  version: 1
}))

// Step 2: Reload page
// Expected: Filters should be sanitized/reset
// Actual: [Run test and verify]
```

---

## Implementation Priority

### 🔴 Immediate (Critical)
1. **EventsPage:** Add visual indicator for "upcoming only" filter
2. **EventsPage:** Option to change default to show all events

### 🟡 Short-term (High Priority)
3. **CatalogPage:** Improve filter restoration logic
4. **CatalogPage:** Add pagination validation
5. **Both:** Add logout handler to clear filters

### 🟢 Medium-term (Nice to Have)
6. **Both:** Add FilterDebugger component
7. **Both:** Add filter change logging
8. **Both:** Improve localStorage metadata

### 💡 Long-term (Future)
9. **Both:** Migrate to URL-based filter persistence
10. **Both:** Implement global filter state management
11. **Both:** Add filter presets feature

---

## Quick Reference: Code Locations

| Issue | File | Lines | Severity |
|-------|------|-------|----------|
| EventsPage upcoming filter | `EventsPage.tsx` | 1193-1196 | 🔴 CRITICAL |
| CatalogPage filter restoration | `CatalogPage.tsx` | 460-501 | 🟡 HIGH |
| CatalogPage pagination | `CatalogPage.tsx` | 1158-1181 | 🟡 MEDIUM |
| EventsPage past events toggle | `EventFilters.tsx` | 350-373 | ℹ️ INFO |
| EventsPage default state | `EventsPage.tsx` | 1110 | 🔴 CRITICAL |

