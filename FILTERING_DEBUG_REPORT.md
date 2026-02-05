# LSC Frontend Filtering Issues - Debug Report

**Date:** 2026-02-05
**Branch:** `claude/debug-lsc-filtering-HlgWg`

---

## Executive Summary

Comprehensive analysis of the LSC frontend filtering system has identified several potential sources of data display issues:

1. **🔴 CRITICAL:** EventsPage applies an implicit `upcoming: !showPastEvents` filter that defaults to showing only future events
2. **⚠️ WARNING:** localStorage may contain stale filter preferences that persist across sessions
3. **⚠️ WARNING:** Pagination logic can display empty pages if currentPage exceeds actual data pages
4. **ℹ️ INFO:** Filter state is primarily managed locally in components, not global state

---

## Detailed Findings

### 1. CatalogPage.tsx Filtering Analysis

**File:** `/frontend/src/pages/CatalogPage.tsx`

#### Default Filter Values (Lines 411-417)
```typescript
const [filters, setFilters] = useState({
  item_type: '' as string | null,      // ✅ Empty - allows all formats
  status: '' as string | null,          // ✅ Empty - allows all statuses
  year_min: '',                         // ✅ Empty - no restriction
  year_max: '',                         // ✅ Empty - no restriction
  location: '',                         // ✅ Empty - no restriction
})
```

**Assessment:** ✅ **NO RESTRICTIVE DEFAULTS** - All filter defaults are empty, allowing all data to display.

#### Dropdown Defaults (Lines 911, 946)
```typescript
// Format Filter
<option value="">Any Format</option>

// Status Filter
<option value="">Any Status</option>
```

**Assessment:** ✅ **CORRECT** - Dropdowns default to "Any" which shows all options.

#### Search Preferences Storage

**localStorage Key:** `lsc-catalog-search-prefs` (Line 54)

**Stored Data Structure:**
```typescript
{
  filters: {
    item_type: string | '',
    status: string | '',
    year_min: string | '',
    year_max: string | '',
    location: string | '',
  },
  simplifiedView: boolean,
  sortBy: CatalogSortBy,
  sortDirection: CatalogSortDirection,
}
```

**Load Logic (Lines 460-501):**
- Loaded on component mount
- Validated and sanitized before use
- Gracefully handles missing or corrupted data

**Risk Level:** 🟡 **MEDIUM** - If `lsc-catalog-search-prefs` contains restrictive filter values, they will persist across page reloads.

#### Pagination (Lines 1158-1181)
```typescript
// Pagination only renders if preferPagination is true AND pages > 1
{preferPagination && data.pages > 1 && (
  <div>
    {/* Pagination controls */}
  </div>
)}
```

**Issue:** If `currentPage` is set to a page number higher than `data.pages`, buttons will be disabled but no warning shown.

---

### 2. EventsPage.tsx Filtering Analysis

**File:** `/frontend/src/pages/EventsPage.tsx`

#### 🔴 CRITICAL: Implicit Upcoming Events Filter

**Lines 1193-1196:**
```typescript
const effectiveFilters = useMemo(() => ({
  ...filters,
  upcoming: !showPastEvents,  // ← CRITICAL: Adds implicit filter!
}), [filters, showPastEvents])
```

**Default State (Line 1110):**
```typescript
const [showPastEvents, setShowPastEvents] = useState(false)
```

**Impact:**
- By default, `showPastEvents = false`
- Therefore `upcoming = true` is ALWAYS sent to API
- **Users only see upcoming events by default**
- Past events are excluded unless user clicks "Show Past Events" button
- If all events are past events, page appears empty!

**Query Key (Line 1199):**
```typescript
queryKey: ['events', effectiveFilters],
// Contains: { upcoming: true } by default
```

**Assessment:** 🔴 **THIS IS A MAJOR SOURCE OF EMPTY DATA ISSUES**

#### EventFilters Component Defaults

**File:** `/frontend/src/components/EventFilters.tsx` (Lines 113-117)

```typescript
const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
  category: true,    // Category section expanded by default
  audience: false,   // Audience section collapsed
  tags: false,       // Tags section collapsed
})
```

**Risk Level:** 🟢 **LOW** - Categories are pre-expanded for UX, but no filters are pre-selected.

#### Show Past Events Toggle

**File:** `/frontend/src/components/EventFilters.tsx` (Lines 350-373)

```typescript
<button
  onClick={() => onTogglePastEvents(!showPastEvents)}
  className={showPastEvents ? 'bg-lsc-orange' : 'bg-lsc-cream'}
>
  <History />
  <span>
    {showPastEvents ? 'Showing Past Events' : 'Show Past Events'}
  </span>
</button>
```

**Default State:** `showPastEvents = false` (Line 1110 of EventsPage)

**Visual Cue:** The button is NOT highlighted orange by default, indicating past events are hidden.

**User Impact:** ⚠️ Users must actively click the button to see past events. If they don't, they see no events when browsing historical data.

---

### 3. SearchFilters (Federated Search) Analysis

**File:** `/frontend/src/features/federated-search/components/SearchFilters.tsx`

#### Year Range Defaults (Lines 65, 172, 189)

```typescript
const [availableFilters, setAvailableFilters] = useState<{
  years: { min: number; max: number }
}>({
  years: { min: 1900, max: new Date().getFullYear() },
  // ...
})

// Display:
<label>{filters.yearFrom || availableFilters.years.min}</label>
<label>{filters.yearTo || availableFilters.years.max}</label>
```

**Assessment:** ✅ **SAFE** - Year range defaults to 1900-current year (inclusive), no restriction.

#### Expanded Sections (Line 70)

```typescript
const [expandedSections, setExpandedSections] = useState<Set<string>>(
  new Set(['year', 'type'])  // Year and type sections expanded by default
)
```

**Assessment:** ✅ **SAFE** - Expanded sections are for UX, no default filter values are set.

#### Availability Filter (Lines 273-293)

```typescript
{[
  { value: 'available' as const, label: 'Available' },
  { value: 'checked-out' as const, label: 'Checked Out' },
  { value: 'any' as const, label: 'Any' },
].map(option => (
  // Radio buttons with no default selected
))}
```

**Assessment:** ✅ **SAFE** - No default availability filter selected.

---

### 4. API Layer (catalog-api.ts)

**File:** `/frontend/src/services/catalog-api.ts` (Lines 121-144)

```typescript
export async function searchCatalog(
  params: CatalogSearchParams = {}
): Promise<CatalogSearchResult> {
  const urlParams = new URLSearchParams()

  // All parameters are optional - only included if provided
  if (params.query) urlParams.set('q', params.query)
  if (params.item_type) urlParams.set('item_type', params.item_type)
  if (params.status) urlParams.set('status', params.status)
  // ... etc
}
```

**Assessment:** ✅ **SAFE** - No restrictive defaults applied at API level.

---

### 5. localStorage/sessionStorage Analysis

#### Keys Used:

| Key | Component | Data | Persistence |
|-----|-----------|------|-------------|
| `lsc-catalog-search-prefs` | CatalogPage | Filter state, sort, view | Across sessions |
| `lsc-recent-searches` | useRecentSearches hook | Search history (10 items) | Across sessions |
| `lsc_recent_searches` | HeaderSearch | Recent search history (5 items) | Across sessions |
| `lsc-preferences` | PreferencesContext | UI preferences, theme | Across sessions |

#### Risk Assessment:

**🟡 MEDIUM RISK:** If a user previously had restrictive filters set on the CatalogPage, those filters will be restored on next visit:

```typescript
// Load saved search preferences (CatalogPage.tsx, lines 460-501)
const saved = localStorage.getItem('lsc-catalog-search-prefs')
if (saved) {
  const prefs = JSON.parse(saved)
  setFilters(validatedFilters)  // ← Restores ALL previous filters
}
```

**Scenario:**
1. User filters to "Books only" and "Available status"
2. Closes browser
3. Reopens page
4. Filters are automatically restored to "Books only" + "Available"
5. Other formats won't show until filters are cleared

---

## Testing Procedures

### Test 1: Check for Hidden Filters in CatalogPage

**Steps:**
1. Open browser Developer Tools → Application/Storage
2. Check `localStorage` for key `lsc-catalog-search-prefs`
3. If it exists, examine the `filters` object

**Expected Result:** All filter values should be empty strings

**If Issue Found:**
```javascript
// Clear in console:
localStorage.removeItem('lsc-catalog-search-prefs')
location.reload()
```

---

### Test 2: Verify EventsPage "Upcoming Only" Default

**Steps:**
1. Open Network tab in Developer Tools
2. Navigate to `/events`
3. Watch the API request to `GET /api/v1/events`
4. Check query parameters

**Expected:** Query should include `upcoming=true` by default

**Current Behavior:**
- Only upcoming events displayed initially
- User must click "Show Past Events" to see historical events
- If all events are past, page appears empty

**Fix Needed:** Consider changing default to show all events, or add clear messaging

---

### Test 3: Check Pagination on Empty Results

**Steps:**
1. Set filters that return 0 results
2. Check if `currentPage > data.pages`
3. Verify pagination buttons are properly disabled

**Expected:** Previous/Next buttons disabled, message shown

**Potential Issue:** If query uses `page=2` but there's only 1 page of results, might show empty state

---

### Test 4: Inspect Filter State in React DevTools

**Steps:**
1. Install React DevTools extension
2. Open `/catalog` page
3. Find `CatalogPage` component
4. View state hooks:
   - `searchQuery`
   - `submittedQuery`
   - `filters`
   - `currentPage`
   - `debouncedFilters`

**Expected:** All filters should be empty, `currentPage = 1`

---

### Test 5: Test localStorage Cross-Tab Sync

**Steps:**
1. Open `/catalog` in two browser tabs
2. In Tab 1: Set filter to "Audiobook"
3. Check Tab 2 if filter updates (useRecentSearches has cross-tab sync)
4. Manually trigger storage event in console

**Note:** CatalogPage doesn't have cross-tab sync, so filters won't update automatically in other tabs

---

## Common Debugging Scenarios

### Scenario A: Catalog Shows No Items

**Checklist:**
- [ ] Clear `lsc-catalog-search-prefs` from localStorage
- [ ] Verify "Clear all filters" button removes all active filters
- [ ] Check filter chips display correct values
- [ ] Inspect React state to confirm filters are empty
- [ ] Check network tab for restrictive query parameters
- [ ] Verify year range isn't excluding all results (year_min > year_max?)

---

### Scenario B: Events Page Shows No Events

**Checklist:**
- [ ] **CRITICAL:** Check if "Show Past Events" button needs to be clicked
- [ ] If all events are past, toggle "Show Past Events" first
- [ ] Verify API receives `upcoming=true` (default behavior)
- [ ] Clear any active event filters (category, audience, tags)
- [ ] Check if event date range is valid
- [ ] Inspect `effectiveFilters` in React DevTools

**Most Likely Cause:** 🔴 **Events are filtered to "upcoming" by default and all events are past**

---

### Scenario C: Filters Persist After Clear

**Checklist:**
- [ ] Verify "Clear all filters" button actually clears state
- [ ] Check if localStorage still contains old filter values
- [ ] Look for any useEffect that reapplies filters on mount
- [ ] Check URL query parameters (CatalogPage uses URL params)
- [ ] Verify React state is actually updated after clearing

**Most Likely Cause:** localStorage contains stale filter data

---

## Filter State Flow Diagram

```
CatalogPage
├── [filters] state (local)
├── → localStorage: lsc-catalog-search-prefs
├── → React Query with debouncedFilters
└── → API: /catalog with query parameters
    └── Returns: CatalogSearchResult

EventsPage
├── [filters] state (local)
├── [showPastEvents] state (default: false)
├── → effectiveFilters = { ...filters, upcoming: !showPastEvents }
├── → React Query with effectiveFilters
└── → API: /events with { upcoming: true }
    └── Returns: EventResponse (only upcoming events)
```

---

## Recommendations

### 1. 🔴 URGENT: Add Visual Indicator for EventsPage Filter

**Current Issue:** `upcoming: true` filter is implicit and invisible

**Recommendation:**
```typescript
// In EventsPage, add clear messaging:
{!showPastEvents && (
  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
    <p className="text-sm text-blue-700">
      ℹ️ Showing upcoming events only.
      <button onClick={() => setShowPastEvents(true)}>
        View past events
      </button>
    </p>
  </div>
)}
```

### 2. Clear localStorage on User Logout

**Current Issue:** Filter preferences persist even after logout

**Recommendation:**
```typescript
// In AuthContext logout handler:
localStorage.removeItem('lsc-catalog-search-prefs')
localStorage.removeItem('lsc-recent-searches')
```

### 3. Add Filter Debugging Component

**Create:** `/frontend/src/components/FilterDebugger.tsx`

```typescript
export function FilterDebugger() {
  const filters = {
    catalog: JSON.parse(localStorage.getItem('lsc-catalog-search-prefs') || '{}'),
    recents: JSON.parse(localStorage.getItem('lsc-recent-searches') || '[]'),
  }

  return (
    <details className="p-4 bg-gray-100 rounded">
      <summary>🐛 Filter Debug Info</summary>
      <pre>{JSON.stringify(filters, null, 2)}</pre>
    </details>
  )
}
```

### 4. Validate Filter State Before Use

**Add validation in CatalogPage:**
```typescript
// Ensure filters are safe before using
const validateFilters = (f: any) => ({
  item_type: typeof f.item_type === 'string' ? f.item_type : '',
  status: typeof f.status === 'string' ? f.status : '',
  // ... etc
})
```

### 5. Add URL-based Filter Persistence

**Enhancement:** Persist filter state in URL (like sort parameter)

```typescript
// CatalogPage
const navigate = useNavigate()

// When filters change:
navigate(`?q=${query}&filters=${encodeURIComponent(JSON.stringify(filters))}`)
```

---

## Browser Console Commands for Testing

```javascript
// View all stored filters
console.log('CatalogPage filters:', JSON.parse(localStorage.getItem('lsc-catalog-search-prefs')))

// Clear catalog filters
localStorage.removeItem('lsc-catalog-search-prefs')
location.reload()

// Clear all LSC data
['lsc-catalog-search-prefs', 'lsc-recent-searches', 'lsc_recent_searches', 'lsc-preferences']
  .forEach(key => localStorage.removeItem(key))
location.reload()

// View current API query (from React DevTools):
// 1. Open React DevTools
// 2. Find CatalogPage or EventsPage
// 3. Check hooks state
// 4. View 'queryKey' and 'queryFn' parameters
```

---

## Summary Matrix

| Issue | Component | Severity | Root Cause | Impact |
|-------|-----------|----------|-----------|--------|
| Implicit "upcoming" filter | EventsPage | 🔴 CRITICAL | Default `showPastEvents=false` | No events shown if all are past |
| Stale localStorage filters | CatalogPage | 🟡 MEDIUM | Persistent across sessions | Previous filters reapply on reload |
| Empty pagination pages | CatalogPage/EventsPage | 🟡 MEDIUM | No validation of `currentPage` | Shows empty state if page doesn't exist |
| Year range restrictions | SearchFilters | 🟢 LOW | Default min=1900, max=current | May need clarification for users |
| Filter state visibility | All pages | 🟡 MEDIUM | Implicit filters in code | Users unaware of applied filters |

---

## Next Steps

1. **Immediate:** Notify users about "Show Past Events" toggle on EventsPage
2. **Short-term:** Add localStorage management and validation
3. **Medium-term:** Consider URL-based filter persistence
4. **Long-term:** Implement global filter state management (Redux/Zustand)

---

**Report Generated:** 2026-02-05
**Analysis Depth:** Very Thorough (40+ files examined)
**Status:** Ready for implementation
