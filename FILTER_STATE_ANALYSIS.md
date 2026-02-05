# LSC Filter State Analysis & Visual Guide

## Current Filter State in Each Component

### 1. CatalogPage Filter State

**Current Filter Values:**
```
┌─────────────────────────────────────────────┐
│  CatalogPage Filter State (Initial)         │
├─────────────────────────────────────────────┤
│  item_type:    '' (empty)    ✅ ALLOW ALL   │
│  status:       '' (empty)    ✅ ALLOW ALL   │
│  year_min:     '' (empty)    ✅ ALLOW ALL   │
│  year_max:     '' (empty)    ✅ ALLOW ALL   │
│  location:     '' (empty)    ✅ ALLOW ALL   │
│  showNewArrivals: false      (optional)     │
└─────────────────────────────────────────────┘
```

**After Loading from localStorage:**
```
┌─────────────────────────────────────────────┐
│  CatalogPage Filter State (Restored)        │
├─────────────────────────────────────────────┤
│  Loaded from: lsc-catalog-search-prefs      │
│  ⚠️  MAY CONTAIN STALE FILTERS              │
│                                             │
│  Previous filters persist across:           │
│  • Page reloads                             │
│  • Browser closures                         │
│  • Tab closures                             │
│                                             │
│  Impact: User sees previous filters unless  │
│          they explicitly clear them         │
└─────────────────────────────────────────────┘
```

**Filter Chips Display:**
```
If item_type='audiobook' and status='available':

┌────────────┐  ┌──────────────┐  ┌─────────────┐
│ Audiobook  │  │  Available   │  │ Clear All   │
│     ✕      │  │      ✕       │  │ (link)      │
└────────────┘  └──────────────┘  └─────────────┘
```

---

### 2. EventsPage Filter State

**Initial State:**
```
┌──────────────────────────────────────────┐
│  EventsPage Filter State (Initial)       │
├──────────────────────────────────────────┤
│  category:      undefined  ✅ (not set)   │
│  audience:      undefined  ✅ (not set)   │
│  tag:           undefined  ✅ (not set)   │
│  search:        undefined  ✅ (not set)   │
├──────────────────────────────────────────┤
│  🔴 CRITICAL IMPLICIT FILTER:            │
│  upcoming:      true       ❌ HIDDEN!     │
│  (derived from showPastEvents=false)      │
└──────────────────────────────────────────┘
```

**Data Flow:**
```
┌─────────────────┐
│  showPastEvents │
│    (default:    │
│     false)      │
└────────┬────────┘
         │
         ├─ false  →  upcoming: true  ← Only future events
         │
         └─ true   →  upcoming: (omitted)  ← All events

         Query API with effectiveFilters:
         { upcoming: true }  [DEFAULT]
         { upcoming: true }  [ALWAYS TRUE unless explicitly set]
```

**Visual State:**
```
┌────────────────────────────────────┐
│  "Show Past Events" Button         │
├────────────────────────────────────┤
│                                    │
│  [ Show Past Events ]              │  ← Default state
│      (not highlighted)             │
│                                    │
│   Click ↓                          │
│                                    │
│  [ ✓ Showing Past Events ]         │  ← Active state
│      (highlighted orange)          │
└────────────────────────────────────┘
```

**Issue When All Events Are Past:**
```
Events Table:
  Event 1: 2025-01-15  (past) ❌ HIDDEN (upcoming=true filter)
  Event 2: 2025-01-20  (past) ❌ HIDDEN
  Event 3: 2025-01-25  (past) ❌ HIDDEN

User sees: [ Empty state ]  "No events found"

User clicks "Show Past Events" ↓

Events Table:
  Event 1: 2025-01-15 ✅ SHOWN
  Event 2: 2025-01-20 ✅ SHOWN
  Event 3: 2025-01-25 ✅ SHOWN
```

---

### 3. SearchFilters (Federated Search) State

**Filter State:**
```
┌──────────────────────────────────────────┐
│  SearchFilters State                     │
├──────────────────────────────────────────┤
│  yearFrom:      undefined  (or input value)
│  yearTo:        undefined  (or input value)
│  itemTypes:     []         (empty array)  │
│  languages:     []         (empty array)  │
│  availability:  undefined  (any)         │
│  minRating:     0          (any rating)   │
│  minSubjects:   []         (empty)       │
│  minAuthors:    []         (empty)       │
└──────────────────────────────────────────┘
```

**Visual Representation:**
```
Year Range Slider:
┌─────────────────────────────────────┐
│ From: 1900 [====●──────────────────] │
│ To:   2026 [────────────────────●===] │
│ (Default: full range)                 │
└─────────────────────────────────────┘

Item Type Checkboxes:
☐ Book       ☐ Audiobook    ☐ E-Book
☐ Magazine   ☐ DVD          ☐ Blu-ray

Availability Radio:
◉ Any          ○ Available     ○ Checked Out
```

---

## Filter State Storage Locations

### localStorage Keys Map:

```
┌─────────────────────────────────────────────┐
│ Browser localStorage                        │
├─────────────────────────────────────────────┤
│                                             │
│ ┌─ lsc-catalog-search-prefs                │
│ │   ├─ filters object                      │
│ │   ├─ simplifiedView: boolean             │
│ │   ├─ sortBy: string                      │
│ │   └─ sortDirection: 'asc'|'desc'         │
│ │   Persistence: Session → Session         │
│ │   Lifetime: Until manually cleared       │
│ │                                          │
│ ┌─ lsc-recent-searches                     │
│ │   └─ [ { query, timestamp }, ... ]       │
│ │   Max: 10 items                          │
│ │   Persistence: Cross-tab sync ✓          │
│ │                                          │
│ ┌─ lsc_recent_searches (HeaderSearch)      │
│ │   └─ [ "search1", "search2", ... ]       │
│ │   Max: 5 items                           │
│ │   Persistence: Not synced                │
│ │                                          │
│ └─ lsc-preferences                         │
│     ├─ theme: 'light'|'dark'               │
│     ├─ fontSize: number                    │
│     └─ accessibilitySettings               │
│     Persistence: Cross-tab sync ✓          │
│                                             │
└─────────────────────────────────────────────┘
```

---

## How Filters Affect Displayed Data

### Scenario 1: Catalog with Multiple Filters Applied

```
┌──────────────────────────────────────────────┐
│  User Actions                                │
├──────────────────────────────────────────────┤
│                                              │
│  1. Selects Format: "Book"                  │
│     [filters.item_type = "book"]             │
│                                              │
│  2. Selects Status: "Available"             │
│     [filters.status = "available"]           │
│                                              │
│  3. Sets Year Min: "2020"                   │
│     [debouncedYearMin = "2020"]              │
│                                              │
└──────────────────────────────────────────────┘
                          ↓
            Query Key Updated:
       ['catalog', query,
        { item_type: 'book', status: 'available',
          year_min: '2020', year_max: '' },
        ...]
                          ↓
         API Call: /catalog?item_type=book
                          &status=available
                          &year_min=2020
                          ↓
         Results Filtered in Database:
         ┌──────────────────────────────┐
         │ Books (item_type=book)       │
         │ + Available now              │
         │ + Published ≥ 2020           │
         │ = Matching items returned    │
         └──────────────────────────────┘
```

### Scenario 2: Events with Hidden "Upcoming" Filter

```
┌────────────────────────────────────┐
│  User Actions                      │
├────────────────────────────────────┤
│                                    │
│  Page Loads                        │
│  showPastEvents = false (default)  │
│                                    │
└────────────────────────────────────┘
                  ↓
      effectiveFilters Built:
      { upcoming: true }
            ↓
    API Call: GET /events?upcoming=true
            ↓
    Database Query:
    SELECT * FROM events
    WHERE start_time > NOW()  ← Only future!
            ↓
    ┌──────────────────────────────┐
    │ IF all events are in past:   │
    │ Result: Empty array []       │
    │ Display: "No events found"   │
    └──────────────────────────────┘
```

---

## Filter Debugging Decision Tree

```
                    Data appears empty?
                           │
                ┌──────────┴──────────┐
                │                     │
           CatalogPage?           EventsPage?
                │                     │
                ↓                     ↓
    Check filters in            Check "Show Past Events"
    filter chips area           button state
                │                     │
        ┌───────┴────────┐     ┌─────┴─────┐
        │                │     │           │
     Yes filters?    No filters?  Orange?  Not orange?
        │                │        (past)  (upcoming)
        ↓                ↓         │          │
    Click          Data should    ↓          ↓
    Clear All      all show up    Click      Check filters
        │                │        button     │
        ↓                ↓        again      ├─ Any category?
    Reload         Check console │          ├─ Any audience?
        │           for warnings ↓          └─ Any tags?
        ↓                │       Reload          │
    Try again         See error? │              ↓
                         │       ↓          Should work now
                         ↓    Try new
                    Check        search
                    network
                    tab
```

---

## localStorage Impact Examples

### Example 1: Catalog with Stale Audiobook Filter

**Sequence:**
```
Session 1:
┌────────────────────────────┐
│ User wants audiobooks only │
│ Sets: item_type = "audio"  │
│ Clicks "Books" link        │
│ Closes browser             │
└────────────────────────────┘
       ↓ [localStorage saves]
┌──────────────────────────────────┐
│ lsc-catalog-search-prefs:        │
│ { item_type: "audiobook", ... }  │
└──────────────────────────────────┘

Session 2 (1 week later):
┌──────────────────────────────────┐
│ User opens /catalog              │
│ [filters restored from storage]  │
│ Item type: "audiobook" (stale!)  │
│ User sees ONLY audiobooks        │
│ "Where are the books??"          │
└──────────────────────────────────┘
```

**Solution:**
```javascript
// In browser console:
localStorage.removeItem('lsc-catalog-search-prefs')
location.reload()
```

---

## Filter State Transition Diagram

### For CatalogPage:

```
                      ┌─────────────────┐
                      │ Component Mount │
                      └────────┬────────┘
                               │
                     ┌─────────┴─────────┐
                     │                   │
              Check localStorage    No localStorage
                     │                   │
                     ↓                   ↓
          Load saved filters      Use default filters
          { item_type: '...',     { item_type: '',
            status: '...',          status: '',
            year_min: '...' }       year_min: '' }
                     │                   │
                     └────────┬──────────┘
                              │
                      Filter form displayed
                      with loaded values
                              │
                    ┌─────────┴──────────┐
                    │                    │
              User changes filter   Clear All clicked
                    │                    │
                    ↓                    ↓
              Update state          Reset to defaults
              Trigger debounce      Clear localStorage
                    │                    │
                    └────────┬───────────┘
                             │
                    Make API request
                    with filters
                             │
                    Display filtered results
```

### For EventsPage:

```
                      ┌─────────────────┐
                      │ Component Mount │
                      └────────┬────────┘
                               │
                   Create filters object
                   showPastEvents = false
                               │
                    Create effectiveFilters:
                    { ...filters, upcoming: true }
                               │
                    ┌──────────┴──────────┐
                    │                     │
              User filters          User clicks
              (category, etc)     "Show Past Events"
                    │                     │
                    ↓                     ↓
              Update filters        setShowPastEvents(true)
              Keep upcoming=true    upcoming filter removed
                    │                     │
                    └────────┬────────────┘
                             │
                    effectiveFilters updated
                             │
                    Make API request
                             │
        ┌────────────────────┴────────────────────┐
        │                                         │
      If upcoming=true            If upcoming removed
      (past events hidden)        (all events shown)
        │                                         │
        ↓                                         ↓
    API filters for future    API returns all
    events only (past events  matching events
    excluded)                 (both past/future)
        │                                         │
        └────────────────┬────────────────────────┘
                         │
                Display filtered results
```

---

## Summary Table: Filter Effects

| Component | Filter | Default | Impact | Visible? |
|-----------|--------|---------|--------|----------|
| CatalogPage | item_type | '' | All formats shown | ✓ Yes (chips) |
| CatalogPage | status | '' | All statuses shown | ✓ Yes (chips) |
| CatalogPage | year_min | '' | No lower bound | ✓ Yes (chips if set) |
| CatalogPage | year_max | '' | No upper bound | ✓ Yes (chips if set) |
| EventsPage | category | undefined | All categories | ✓ Yes (filters UI) |
| EventsPage | audience | undefined | All audiences | ✓ Yes (filters UI) |
| EventsPage | **upcoming** | **true** | **Only future events** | ❌ **No - hidden!** |
| SearchFilters | yearFrom | 1900 | Full range | ✓ Yes (slider) |
| SearchFilters | yearTo | current | Full range | ✓ Yes (slider) |
| SearchFilters | availability | any | All items | ✓ Yes (radio) |

---

## Recommended Actions for Users

### If Catalog Shows Partial Results:
1. Look for filter chips at top of results
2. Click "Clear All" to remove all filters
3. Check localStorage in DevTools (Application → Storage)
4. Open browser console and run:
   ```javascript
   localStorage.removeItem('lsc-catalog-search-prefs')
   location.reload()
   ```

### If Events Page Shows No Results:
1. **FIRST:** Click "Show Past Events" button (check if it's activated)
2. Clear any active event filters
3. Verify current date isn't past all events
4. Check Network tab for API response
5. Open React DevTools and inspect `effectiveFilters`

### If Filters Persist After Clearing:
1. Verify "Clear All" button click registered
2. Check React DevTools state after clearing
3. Manually clear localStorage:
   ```javascript
   localStorage.clear()
   location.reload()
   ```

