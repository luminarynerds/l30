# Large Files Refactoring Plan

## Overview

This document outlines a comprehensive refactoring plan for the top 25% largest files in the LSC frontend codebase. These 133 files (out of 531 total) represent files with 477+ lines of code, with the largest being 3,765 lines.

## Summary Statistics

| Metric | Value |
|--------|-------|
| Total source files | 531 |
| Top 25% threshold | 133 files |
| Line count cutoff | 477+ lines |
| Largest file | 3,765 lines |
| Top 10 files combined | 19,663 lines |

---

## Priority 1: Critical Files (1,500+ lines)

These files require immediate attention due to their size and complexity.

### 1. StaffPatronsPage.tsx (3,765 lines)

**Current State:** Monolithic staff interface for patron management with 50+ useState hooks.

**Refactoring Strategy:**

#### Phase 1: Extract Components
```
src/pages/staff-patrons/
├── StaffPatronsPage.tsx (main orchestrator ~400 lines)
├── components/
│   ├── PatronSearchPanel.tsx
│   ├── PatronDetailPanel.tsx
│   ├── FinesManagementPanel.tsx
│   ├── CommunicationPanel.tsx
│   ├── MergePanel.tsx
│   ├── LibraryCardPanel.tsx
│   ├── EstatePanel.tsx
│   └── PatronActivityPanel.tsx
└── index.ts (re-exports)
```

#### Phase 2: Extract Hooks
```
src/hooks/staff-patrons/
├── usePatronSearch.ts
├── useFinesManagement.ts
├── usePatronCommunication.ts
├── usePatronMerge.ts
└── useLibraryCardPrinting.ts
```

#### Phase 3: Extract Utilities
```
src/utils/patron/
├── patronStatusHelpers.ts
├── patronValidation.ts
└── patronFormatters.ts
```

**Estimated Result:** Main file reduced to ~400 lines, 8 component files ~300-400 lines each.

---

### 2. staff-api.ts (3,619 lines)

**Current State:** Monolithic API service with 260+ exports covering all staff operations.

**Refactoring Strategy:**

#### Phase 1: Domain Separation
```
src/services/
├── staff/
│   ├── index.ts (re-exports for backward compatibility)
│   ├── patron-api.ts (~600 lines)
│   │   - Basic patron CRUD
│   │   - Patron search
│   │   - Patron statistics
│   ├── fines-api.ts (~500 lines)
│   │   - Fine history
│   │   - Payment processing
│   │   - Payment plans
│   │   - Fine analytics
│   ├── lost-damaged-api.ts (~400 lines)
│   │   - Lost items management
│   │   - Damaged items management
│   │   - Claims handling
│   ├── rooms-api.ts (~400 lines)
│   │   - Room management
│   │   - Equipment tracking
│   │   - Reservations
│   ├── communication-api.ts (~300 lines)
│   │   - Patron notes
│   │   - Messages
│   │   - Templates
│   └── reports-api.ts (~300 lines)
│       - Dashboard stats
│       - Activity feeds
│       - Export functions
```

#### Phase 2: Type Organization
```
src/types/staff/
├── patron.types.ts
├── fines.types.ts
├── items.types.ts
├── rooms.types.ts
└── index.ts
```

#### Phase 3: Backward Compatibility
Create `src/services/staff-api.ts` that re-exports from all sub-modules to maintain existing imports during transition.

**Estimated Result:** 6 service files averaging 400-600 lines each.

---

### 3. StaffRoomsPage.tsx (1,807 lines)

**Current State:** Room/equipment management with 130+ hook calls and inline modals.

**Refactoring Strategy:**

#### Phase 1: Extract Tab Components
```
src/pages/staff-rooms/
├── StaffRoomsPage.tsx (~300 lines)
├── tabs/
│   ├── RoomsTab.tsx
│   ├── ReservationsTab.tsx
│   ├── EquipmentTab.tsx
│   └── ReportsTab.tsx
├── modals/
│   ├── RoomFormModal.tsx
│   ├── ReservationDetailModal.tsx
│   └── EquipmentFormModal.tsx
└── index.ts
```

#### Phase 2: Extract Hooks
```
src/hooks/
├── useRoomManagement.ts
├── useReservationManagement.ts
└── useEquipmentManagement.ts
```

**Estimated Result:** Main file ~300 lines, 4 tab files ~250-350 lines each.

---

### 4. StaffLostDamagedPage.tsx (1,591 lines)

**Current State:** Lost/damaged items management with 12+ modal state variables.

**Refactoring Strategy:**

#### Phase 1: Extract Tab Components
```
src/pages/staff-lost-damaged/
├── StaffLostDamagedPage.tsx (~250 lines)
├── tabs/
│   ├── LostItemsTab.tsx
│   ├── DamagedItemsTab.tsx
│   ├── ClaimsTab.tsx
│   ├── MendingTab.tsx
│   └── ReportsTab.tsx
└── index.ts
```

#### Phase 2: Extract Common Status Helpers
```
src/utils/status-helpers.ts
- Generic getStatusColor(status, colorMap)
- formatStatusLabel(status)
- getStatusBadgeVariant(status)
```

---

### 5. faq-data.tsx (1,580 lines)

**Current State:** Single file with all FAQ content including inline JSX.

**Refactoring Strategy:**

#### Phase 1: Split by Category
```
src/data/faq/
├── index.ts (combines all)
├── library-cards.tsx
├── borrowing.tsx
├── digital-resources.tsx
├── programs-events.tsx
├── fines-fees.tsx
├── accessibility.tsx
├── new-patrons.tsx
├── staff-volunteers.tsx
└── about-library.tsx
```

#### Phase 2: Extract Answer Components
```
src/components/faq/
├── FAQAnswerBox.tsx
├── FAQLinkList.tsx
└── FAQTable.tsx
```

---

### 6. StrategicAdminPage.tsx (1,563 lines)

**Current State:** Strategic plan management with 160+ state variables and drag-drop logic.

**Refactoring Strategy:**

#### Phase 1: Extract Tab Components
```
src/pages/strategic-admin/
├── StrategicAdminPage.tsx (~300 lines)
├── tabs/
│   ├── PlanDetailsTab.tsx
│   ├── GoalsTab.tsx
│   ├── MilestonesTab.tsx
│   ├── TemplatesTab.tsx
│   └── HistoryTab.tsx
└── modals/
    ├── GoalFormModal.tsx
    ├── MilestoneFormModal.tsx
    └── TemplateFormModal.tsx
```

#### Phase 2: Extract Hooks
```
src/hooks/
├── usePlanManagement.ts
├── useGoalsManagement.ts
├── useDragAndDrop.ts (reusable)
```

---

### 7. AccountPage.tsx (1,521 lines)

**Current State:** User account page with 13+ tabs. Already partially componentized.

**Refactoring Strategy:**

#### Phase 1: Complete Section Extraction
```
src/pages/account/
├── AccountPage.tsx (~400 lines)
├── sections/
│   ├── (existing sections)
│   └── AuthFormSection.tsx (new)
└── index.ts
```

#### Phase 2: Extract Utilities
```
src/utils/account/
├── badgeCalculations.ts
└── tabConfig.ts
```

---

### 8. EventsPage.tsx (1,500 lines)

**Current State:** Events listing with multiple view modes and inline helpers.

**Refactoring Strategy:**

#### Phase 1: Extract View Components
```
src/pages/events/
├── EventsPage.tsx (~400 lines)
├── views/
│   ├── EventListView.tsx
│   └── EventFilterSidebar.tsx
└── index.ts
```

#### Phase 2: Extract Utilities
```
src/utils/events/
├── categoryColors.ts
├── eventHelpers.ts (isToday, isThisWeek, groupEventsBySeries)
├── eventFilters.ts
└── capacityHelpers.ts
```

---

## Priority 2: Large Files (1,000-1,500 lines)

These files should be addressed after Priority 1.

| File | Lines | Main Refactoring |
|------|-------|------------------|
| IndieBookFormPage.tsx | 1,375 | Extract form sections, create useFileUpload hook |
| AdminCourseFormPage.tsx | 1,342 | Extract lesson type editors, create useCourseForm |
| StaffAnalyticsPage.tsx | 1,340 | Extract chart components, create useAnalyticsData |
| AdminUsersPage.tsx | 1,326 | Extract user modals, create useUserManagement |
| StaffHomeboundPage.tsx | 1,277 | Extract tab components |
| StaffIndieReviewPage.tsx | 1,210 | Extract review components |
| MakerspacePage.tsx | 1,194 | Extract equipment sections |
| StaffPicksPage.tsx | 1,184 | Extract pick management components |
| CatalogPage.tsx | 1,172 | Extract filter/sort components |
| CatalogItemPage.tsx | 1,170 | Extract detail sections |
| analytics-api.ts | 1,079 | Split by analytics domain |
| HomeboundManagementPage.tsx | 1,045 | Extract management sections |
| StaffRFIDPage.tsx | 1,041 | Extract RFID operations |
| NotificationsPage.tsx | 1,041 | Extract notification components |
| LessonViewerPage.tsx | 1,002 | Extract lesson type viewers |
| indie-api.ts | 1,000 | Keep as-is or minor organization |

---

## Priority 3: Medium Files (700-1,000 lines)

These represent the remaining top 25% files and can be addressed incrementally.

**Common Patterns to Apply:**
1. Extract inline modal definitions
2. Move helper functions to utils
3. Create custom hooks for API calls
4. Extract repeated UI patterns into components

---

## Common Refactoring Patterns

### Pattern 1: Tab-Based Page Structure
```tsx
// Before: Monolithic page with all tabs inline
function LargePage() {
  const [tab, setTab] = useState('tab1');
  // 1000+ lines of tab content
}

// After: Orchestrator with separate tab components
function LargePage() {
  const [tab, setTab] = useState('tab1');
  return (
    <Tabs value={tab}>
      <Tab1 />
      <Tab2 />
      <Tab3 />
    </Tabs>
  );
}
```

### Pattern 2: Custom Hooks for State Management
```tsx
// Before: 50+ useState calls in component
function Component() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('');
  // ... many more

  const fetchItems = async () => { /* ... */ };
  const updateItem = async (id, data) => { /* ... */ };
}

// After: Encapsulated in custom hook
function Component() {
  const {
    items,
    loading,
    error,
    filter,
    setFilter,
    updateItem,
  } = useItemManagement();
}
```

### Pattern 3: Status Helper Consolidation
```tsx
// Before: Repeated in every file
const getStatusColor = (status) => {
  switch (status) {
    case 'active': return 'green';
    case 'pending': return 'yellow';
    // ...
  }
};

// After: Generic utility
// src/utils/statusHelpers.ts
export const createStatusHelper = (colorMap) => (status) => colorMap[status] || 'gray';

// Usage
const getLostStatusColor = createStatusHelper({
  reported: 'yellow',
  confirmed: 'orange',
  charged: 'red',
});
```

### Pattern 4: API Service Organization
```tsx
// Before: 3600-line monolithic service
export const staffApi = {
  getPatron: () => {},
  updatePatron: () => {},
  getFines: () => {},
  // ... 260 more methods
};

// After: Domain-specific services with re-export
// patron-api.ts
export const patronApi = { getPatron, updatePatron, searchPatrons };

// fines-api.ts
export const finesApi = { getFines, createPayment, getPaymentPlan };

// staff-api.ts (backward compatibility)
export * from './patron-api';
export * from './fines-api';
```

---

## Implementation Order

### Week 1-2: Foundation
1. Create shared utility files (status helpers, formatters)
2. Set up directory structures for refactored pages
3. Refactor `staff-api.ts` into domain services

### Week 3-4: Highest Priority Pages
1. Refactor `StaffPatronsPage.tsx`
2. Refactor `StaffRoomsPage.tsx`

### Week 5-6: Critical Pages
1. Refactor `StaffLostDamagedPage.tsx`
2. Refactor `StrategicAdminPage.tsx`
3. Refactor `EventsPage.tsx`

### Week 7-8: Remaining Priority 1
1. Refactor `faq-data.tsx`
2. Refactor `AccountPage.tsx`

### Week 9-12: Priority 2 Files
1. Address 1,000-1,500 line files
2. Apply learned patterns consistently

### Ongoing: Priority 3 Files
1. Address as part of feature work
2. Apply patterns incrementally

---

## Testing Strategy

1. **Before Refactoring:**
   - Ensure existing tests pass
   - Add integration tests for critical user flows

2. **During Refactoring:**
   - Maintain test coverage
   - Add unit tests for extracted hooks
   - Add unit tests for utility functions

3. **After Refactoring:**
   - Run full test suite
   - Manual smoke testing of affected pages
   - Performance comparison (bundle size, render time)

---

## Success Metrics

| Metric | Target |
|--------|--------|
| Max lines per component file | 500 |
| Max lines per service file | 600 |
| Max useState hooks per component | 10 |
| Test coverage for new hooks | 80%+ |
| Test coverage for utilities | 90%+ |

---

## Notes

- Maintain backward compatibility during transition
- Update imports incrementally across codebase
- Document new patterns in team wiki
- Consider code splitting for large page bundles
