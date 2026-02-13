# Large Files Refactoring Design

**Date:** 2026-02-12
**Status:** Design Complete - Ready for Implementation
**Priority:** High - Improve Maintainability

---

## Executive Summary

This document outlines a comprehensive refactoring plan to split the largest files in the LSC codebase into smaller, more maintainable modules. The refactoring will use domain-driven modular extraction patterns that preserve functionality while improving code organization.

### Files Requiring Refactoring

**Frontend (4 files, ~10,000 lines):**
- `StaffPatronsPage.tsx`: 4,322 lines → ~1,200 lines (72% reduction)
- `BookDropManagementPage.tsx`: 1,810 lines
- `StaffRoomsPage.tsx`: 1,809 lines
- `CatalogItemPage.tsx`: 1,766 lines

**Backend API Routes (4 files, ~9,000 lines):**
- `staff.py`: 2,465 lines
- `strategic.py`: 2,221 lines
- `legal.py`: 2,120 lines
- `board/main.py`: 2,112 lines

**Backend Services (4 files, ~10,000 lines):**
- `scheduler_service.py`: 3,580 lines
- `unified_notification_service.py`: 2,467 lines
- `legal_service.py`: 2,207 lines
- `cannabis_strain_service.py`: 2,036 lines

**Total:** 12 files, ~29,000 lines to be refactored

---

## Refactoring Principles

### Core Strategy

1. **Preserve functionality** - No behavior changes during refactoring
2. **Incremental migration** - Move code piece by piece, test at each step
3. **Clear boundaries** - Each extracted module has a single responsibility
4. **Backward compatibility** - Old imports continue to work during transition

### Frontend Patterns

- Extract UI components into smaller, reusable pieces
- Split business logic into custom hooks
- Move API calls to dedicated service files (already started with staff-api.ts)
- Use composition over massive single components

### Backend Patterns

- Break large API routers into sub-routers by domain
- Extract service methods into focused service classes
- Move shared logic into utility modules
- Keep routes thin - delegate to services

---

## Phase 1: Frontend Refactoring

### 1.1 StaffPatronsPage.tsx (4,322 lines → ~1,200 lines)

#### Current Issues
- Single massive component with 80+ imports
- Mixes patron search, detail view, fines, notes, messaging, merging, family accounts
- Difficult to test individual features
- Poor reusability

#### Target Structure

```
frontend/src/pages/staff/patrons/
├── StaffPatronsPage.tsx              # Main orchestrator (~1,200 lines)
├── components/
│   ├── PatronSearchPanel.tsx         # Search & filters
│   ├── PatronListTable.tsx           # Virtual scrolling table
│   ├── PatronDetailView.tsx          # Detail sidebar
│   ├── PatronProfileTab.tsx          # Profile tab
│   ├── PatronCheckoutsTab.tsx        # Checkouts display
│   ├── PatronHoldsTab.tsx            # Holds display
│   ├── PatronFinesPanel.tsx          # Fines management
│   ├── PatronCommunicationTab.tsx    # Notes & messaging UI
│   ├── PatronMergeDialogs.tsx        # Duplicate merge UI
│   ├── PatronFamilyPanel.tsx         # Family/linked accounts
│   ├── PatronActivityTimeline.tsx    # Activity history
│   ├── PatronPhotoUpload.tsx         # Photo management
│   ├── EstateManagementPanel.tsx     # Deceased/estate management
│   ├── DeletionManagementPanel.tsx   # Account deletion UI
│   ├── LibraryCardPrintModal.tsx     # Card printing
│   └── PatronAccountSettingsModal.tsx # Settings modal
├── hooks/
│   ├── usePatronSearch.ts            # Search logic
│   ├── usePatronDetail.ts            # Detail fetching
│   ├── usePatronProfile.ts           # Profile editing
│   ├── useFinesManagement.ts         # Fines state
│   ├── useCommunication.ts           # Notes/messages logic
│   ├── usePatronMerge.ts             # Merge workflow
│   ├── useBulkOperations.ts          # Bulk actions
│   ├── useActivityHistory.ts         # Activity loading
│   ├── usePatronDeletion.ts          # Deletion workflow
│   ├── useLibraryCardPrinting.ts     # Card printing logic
│   ├── useEstateManagement.ts        # Estate handling
│   └── usePatronAccountSettings.ts   # Settings management
├── utils/
│   ├── patronFormatters.ts           # Date/currency formatters
│   ├── patronFilters.ts              # Filtering logic
│   └── bulkOperationHandlers.ts      # Bulk operation utilities
└── types.ts                          # Shared types
```

#### Implementation Order

**Step 1: Extract Utility Functions** (~1 hour)
- Create `utils/patronFormatters.ts` with date/currency formatters
- Create `utils/patronFilters.ts` with filter logic
- Update imports in main file

**Step 2: Extract Type Definitions** (~30 mins)
- Create `types.ts` with all interfaces and enums
- Move StatusFilter, FinesSubTab, CommunicationSubTab, PatronDetail, etc.

**Step 3: Extract Custom Hooks** (~6 hours)
Priority order (highest impact first):
1. `useFinesManagement` - handles 21 state variables, 3 major handlers
2. `usePatronSearch` - handles search, filtering, pagination
3. `useCommunication` - handles notes and messaging
4. `useBulkOperations` - handles bulk actions
5. `usePatronProfile` - handles profile editing
6. `usePatronMerge` - handles merge workflow
7. `useActivityHistory` - handles activity timeline
8. `usePatronDeletion` - handles deletion workflow
9. `useLibraryCardPrinting` - handles card printing
10. `useEstateManagement` - handles estate/deceased
11. `usePatronAccountSettings` - handles account settings

**Step 4: Extract Tab Components** (~8 hours)
1. `PatronProfileTab.tsx` - photo, basic info, family links
2. `PatronCheckoutsTab.tsx` - checkouts display
3. `PatronHoldsTab.tsx` - holds display
4. `PatronFinesPanel.tsx` - fines management (enhance existing)
5. `PatronCommunicationTab.tsx` - notes and messaging UI

**Step 5: Extract Modal Components** (~6 hours)
1. `PatronMergeDialogs.tsx` - all merge-related modals
2. `LibraryCardPrintModal.tsx` - card preview and printing
3. `EstateManagementPanel.tsx` - deceased/estate UI
4. `DeletionManagementPanel.tsx` - account deletion UI
5. `PatronAccountSettingsModal.tsx` - settings modal

**Step 6: Extract List/Search Components** (~4 hours)
1. `PatronSearchPanel.tsx` - search bar and filters
2. `PatronListTable.tsx` - virtualized list display
3. `PatronDetailView.tsx` - detail sidebar coordinator

**Estimated Total:** ~25 hours

#### Testing Strategy
- After each hook extraction: Test related functionality
- After each component extraction: Visual regression testing
- Final integration test: Full patron management workflow

### 1.2 BookDropManagementPage.tsx (1,810 lines)

#### Target Structure
```
frontend/src/pages/staff/book-drops/
├── BookDropManagementPage.tsx        # Main orchestrator (~400 lines)
├── components/
│   ├── BookDropList.tsx              # Drop locations list
│   ├── BookDropDetail.tsx            # Drop detail view
│   ├── BookDropItemsPanel.tsx        # Items in drop
│   ├── BookDropProcessingPanel.tsx   # Processing workflow
│   └── BookDropStatsPanel.tsx        # Statistics display
└── hooks/
    ├── useBookDrops.ts               # Drop management
    ├── useBookDropProcessing.ts      # Processing logic
    └── useBookDropStats.ts           # Statistics logic
```

**Estimated:** ~12 hours

### 1.3 StaffRoomsPage.tsx (1,809 lines)

#### Target Structure
```
frontend/src/pages/staff/rooms/
├── StaffRoomsPage.tsx                # Main orchestrator (~400 lines)
├── components/
│   ├── RoomList.tsx                  # Rooms list
│   ├── RoomDetail.tsx                # Room detail view
│   ├── ReservationCalendar.tsx       # Calendar view
│   ├── ReservationList.tsx           # Reservations list
│   └── RoomStatsPanel.tsx            # Statistics
└── hooks/
    ├── useRooms.ts                   # Room management
    ├── useReservations.ts            # Reservation logic
    └── useRoomStats.ts               # Statistics logic
```

**Estimated:** ~12 hours

### 1.4 CatalogItemPage.tsx (1,766 lines)

#### Target Structure
```
frontend/src/pages/catalog/
├── CatalogItemPage.tsx               # Main orchestrator (~400 lines)
├── components/
│   ├── ItemOverview.tsx              # Item details display
│   ├── ItemAvailability.tsx          # Availability display
│   ├── ItemReviews.tsx               # Reviews section
│   ├── ItemActions.tsx               # Checkout/hold actions
│   └── RelatedItems.tsx              # Similar items
└── hooks/
    ├── useItemDetail.ts              # Item loading
    ├── useItemActions.ts             # Action handlers
    └── useItemReviews.ts             # Review logic
```

**Estimated:** ~12 hours

---

## Phase 2: Backend API Routes Refactoring

### 2.1 staff.py (2,465 lines → multiple focused routers)

#### Current Issues
- 45+ endpoints in one file
- Mixes multiple concerns: patron CRUD, blocking, fines, bulk ops, exports
- Hard to navigate and maintain

#### Target Structure

```
backend/app/api/v1/staff/
├── __init__.py                       # Re-export all routers
├── main.py                           # Exists (2,064 lines - needs split)
├── patrons.py                        # NEW: Patron list, search, detail
├── patrons_account.py                # Exists (1,760 lines - needs split)
├── patrons_status.py                 # NEW: Block/unblock/suspend
├── patrons_bulk.py                   # NEW: Bulk operations
├── patrons_export.py                 # NEW: Export functionality
├── staff_members.py                  # NEW: Staff list & details
└── dependencies.py                   # Shared dependencies
```

#### Implementation Order

**Step 1: Create New Sub-Routers** (~6 hours)
1. Create `patrons.py` - move list/search/detail endpoints
2. Create `patrons_status.py` - move block/unblock/suspend
3. Create `patrons_bulk.py` - move bulk operations
4. Create `patrons_export.py` - move export endpoints
5. Create `staff_members.py` - move staff endpoints

**Step 2: Update Router Registration** (~1 hour)
- Update `__init__.py` to include all routers
- Update main API registration

**Step 3: Further Split Existing Files** (~4 hours)
- Split `staff/main.py` (2,064 lines)
- Split `staff/patrons_account.py` (1,760 lines)

**Estimated Total:** ~11 hours

### 2.2 strategic.py (2,221 lines → domain routers)

#### Target Structure
```
backend/app/api/v1/strategic/
├── __init__.py
├── planning.py                       # Strategic planning endpoints
├── goals.py                          # Goals & KPIs
├── reports.py                        # Strategic reports
└── analytics.py                      # Analytics endpoints
```

**Estimated:** ~8 hours

### 2.3 legal.py (2,120 lines → specialized routers)

#### Target Structure
```
backend/app/api/v1/legal/
├── __init__.py
├── contracts.py                      # Contract management
├── compliance.py                     # Compliance tracking
├── policies.py                       # Policy management
└── documents.py                      # Document handling
```

**Estimated:** ~8 hours

### 2.4 board/main.py (2,112 lines → focused routers)

#### Target Structure
```
backend/app/api/v1/board/
├── __init__.py                       # Exists
├── main.py                           # Slim down to <500 lines
├── meetings.py                       # Meeting management
├── voting.py                         # Voting system
├── minutes.py                        # Minutes management
└── governance.py                     # Governance reports
```

**Estimated:** ~8 hours

---

## Phase 3: Backend Services Refactoring

### 3.1 scheduler_service.py (3,580 lines → specialized schedulers)

#### Current Issues
- 40+ scheduled job functions in one file
- Mixes consortium billing, fines, holds, notifications, rooms, outreach
- Each job is independent but bundled together

#### Target Structure

```
backend/app/services/schedulers/
├── __init__.py                       # Exports unified scheduler
├── main.py                           # Scheduler setup & registration
├── billing_jobs.py                   # Consortium billing (4 functions)
├── circulation_jobs.py               # Fines, holds, overdues (3 functions)
├── notification_jobs.py              # Smart communications (8 functions)
├── room_jobs.py                      # Room reservations (3 functions)
├── patron_lifecycle_jobs.py          # Transitions, suspensions (3 functions)
├── outreach_jobs.py                  # Outreach operations (4 functions)
├── maintenance_jobs.py               # Cache refresh, cleanup (3 functions)
└── retention_jobs.py                 # Data retention (1 function)
```

#### Implementation Order

**Step 1: Create Module Structure** (~2 hours)
- Create subdirectory and `__init__.py`
- Create empty module files

**Step 2: Extract Job Modules** (~10 hours)
1. Extract billing jobs (generate_monthly_consortium_billing, etc.)
2. Extract circulation jobs (calculate_daily_overdue_fines, etc.)
3. Extract notification jobs (send_smart_automated_communications, etc.)
4. Extract room jobs (process_room_no_shows, etc.)
5. Extract patron lifecycle jobs (process_expired_suspensions, etc.)
6. Extract outreach jobs (process_outreach_overdue_checkouts, etc.)
7. Extract maintenance jobs (refresh_caches, cleanup_job_logs, etc.)
8. Extract retention jobs (run_data_retention_jobs)

**Step 3: Update Scheduler Registration** (~2 hours)
- Create `main.py` with scheduler setup
- Register all jobs from modules
- Update imports in app startup

**Estimated Total:** ~14 hours

### 3.2 unified_notification_service.py (2,467 lines → notification modules)

#### Target Structure
```
backend/app/services/notifications/
├── __init__.py                       # Main service class
├── base.py                           # Base notification service
├── email_sender.py                   # Email delivery
├── sms_sender.py                     # SMS delivery
├── push_sender.py                    # Push notifications
├── templates.py                      # Template rendering
├── preferences.py                    # User preference handling
└── batching.py                       # Batch sending logic
```

**Estimated:** ~10 hours

### 3.3 legal_service.py (2,207 lines → legal domain services)

#### Target Structure
```
backend/app/services/legal/
├── __init__.py                       # Main legal service
├── contract_service.py               # Contract management
├── compliance_service.py             # Compliance tracking
├── policy_service.py                 # Policy management
└── document_service.py               # Document handling
```

**Estimated:** ~10 hours

### 3.4 cannabis_strain_service.py (2,036 lines → strain management modules)

#### Target Structure
```
backend/app/services/cannabis/
├── __init__.py                       # Main cannabis service
├── strain_service.py                 # Strain CRUD
├── inventory_service.py              # Inventory tracking
├── effects_service.py                # Effects & properties
└── analytics_service.py              # Strain analytics
```

**Estimated:** ~10 hours

---

## Phase 4: Testing & Validation

### Test Strategy

**Unit Tests:**
- Test each extracted hook independently
- Test each extracted component in isolation
- Test each extracted service module
- Test each extracted API router

**Integration Tests:**
- Test full user workflows after refactoring
- Verify all API endpoints still work
- Verify all scheduled jobs still run
- Verify data flows correctly

**Regression Tests:**
- Run existing test suite
- Visual regression testing for UI components
- API contract testing for backend

**Performance Tests:**
- Measure page load times before/after
- Measure API response times before/after
- Verify no performance regression

### Validation Checklist

- [ ] All existing tests pass
- [ ] No breaking changes to APIs
- [ ] No visual regressions in UI
- [ ] No performance regressions
- [ ] Code coverage maintained or improved
- [ ] Documentation updated
- [ ] Import paths updated where needed
- [ ] No console errors
- [ ] No TypeScript errors
- [ ] No linting errors

---

## Implementation Timeline

### Phase 1: Frontend Refactoring (4 files)
- **Week 1-2:** StaffPatronsPage.tsx (~25 hours)
- **Week 2:** BookDropManagementPage.tsx (~12 hours)
- **Week 3:** StaffRoomsPage.tsx (~12 hours)
- **Week 3:** CatalogItemPage.tsx (~12 hours)
- **Total:** ~61 hours (1.5 weeks)

### Phase 2: Backend API Routes (4 files)
- **Week 4:** staff.py (~11 hours)
- **Week 4:** strategic.py (~8 hours)
- **Week 5:** legal.py (~8 hours)
- **Week 5:** board/main.py (~8 hours)
- **Total:** ~35 hours (1 week)

### Phase 3: Backend Services (4 files)
- **Week 6:** scheduler_service.py (~14 hours)
- **Week 6:** unified_notification_service.py (~10 hours)
- **Week 7:** legal_service.py (~10 hours)
- **Week 7:** cannabis_strain_service.py (~10 hours)
- **Total:** ~44 hours (1 week)

### Phase 4: Testing & Validation
- **Week 8:** Comprehensive testing and bug fixes (~20 hours)

**Total Estimated Time:** ~160 hours (~4 weeks of full-time work)

---

## Migration Strategy

### Backward Compatibility

During migration, maintain backward compatibility:

```typescript
// Old import (deprecated but still works)
import { searchPatrons } from "../api/api"

// New import (preferred)
import { usePatronSearch } from "../pages/staff/patrons/hooks/usePatronSearch"
```

### Gradual Rollout

1. **Create new modules** alongside existing code
2. **Test new modules** independently
3. **Update imports** in main files
4. **Remove old code** after verification
5. **Update documentation** throughout

### Rollback Plan

- Keep git history clean with atomic commits
- Each phase can be rolled back independently
- Tag stable points: `refactor-phase-1-stable`, etc.

---

## Success Metrics

### Code Quality Metrics

- **Average file size:** Reduce from 2,400 lines to <600 lines
- **Code duplication:** Reduce by >30%
- **Test coverage:** Maintain >80%
- **Cyclomatic complexity:** Reduce by >25%

### Developer Experience Metrics

- **Time to find code:** Reduce by >50%
- **Time to add new feature:** Reduce by >30%
- **Code review time:** Reduce by >40%
- **Onboarding time:** Reduce by >25%

### Performance Metrics

- **Page load time:** No regression (maintain <2s)
- **API response time:** No regression (maintain <200ms)
- **Build time:** Potential improvement due to better tree-shaking

---

## Risks & Mitigations

### Risk: Breaking Changes

**Mitigation:**
- Comprehensive test coverage before starting
- Atomic commits that can be rolled back
- Feature flags for gradual rollout
- Code reviews at each step

### Risk: Import Path Confusion

**Mitigation:**
- Clear documentation of new structure
- Migration guide for developers
- Automated refactoring tools (ts-morph, jscodeshift)
- Linting rules to catch old imports

### Risk: Merge Conflicts

**Mitigation:**
- Coordinate with team on timing
- Use feature branches
- Refactor during low-activity periods
- Communicate widely about changes

### Risk: Performance Regression

**Mitigation:**
- Benchmark before/after
- Monitor production metrics
- Performance budgets in CI
- Lazy loading for large components

---

## References

### Related Documentation

- [Architecture Overview](/docs/architecture/overview.md)
- [Development Setup](/docs/development/setup.md)
- [Testing Guide](/docs/development/testing.md)

### External Resources

- [React Component Patterns](https://kentcdodds.com/blog/compound-components-with-react-hooks)
- [Custom Hooks Best Practices](https://react.dev/learn/reusing-logic-with-custom-hooks)
- [FastAPI Project Structure](https://fastapi.tiangolo.com/tutorial/bigger-applications/)

---

## Appendix A: Detailed Component Extraction Example

### Example: Extracting `useFinesManagement` Hook

**Before (in StaffPatronsPage.tsx):**
```typescript
// 21 state variables
const [finesSubTab, setFinesSubTab] = useState<FinesSubTab>("unpaid")
const [fineHistory, setFineHistory] = useState<FineHistoryResponse | null>(null)
// ... 19 more state variables

// Data loading
const loadFinesData = useCallback(async () => {
  if (!selectedPatron) return
  setIsLoadingFines(true)
  try {
    const [history, analytics, plan] = await Promise.all([
      getPatronFineHistory(selectedPatron.id),
      getPatronFineAnalytics(selectedPatron.id),
      getPaymentPlan(selectedPatron.id),
    ])
    setFineHistory(history)
    setFineAnalytics(analytics)
    setPaymentPlan(plan || null)
  } catch (error) {
    toast.error("Failed to load fines data")
  } finally {
    setIsLoadingFines(false)
  }
}, [selectedPatron])

// More handlers...
```

**After:**

`hooks/useFinesManagement.ts`:
```typescript
export function useFinesManagement(patronId: number | null) {
  const [finesSubTab, setFinesSubTab] = useState<FinesSubTab>("unpaid")
  const [fineHistory, setFineHistory] = useState<FineHistoryResponse | null>(null)
  // ... other state

  const loadFinesData = useCallback(async () => {
    if (!patronId) return
    setIsLoadingFines(true)
    try {
      const [history, analytics, plan] = await Promise.all([
        getPatronFineHistory(patronId),
        getPatronFineAnalytics(patronId),
        getPaymentPlan(patronId),
      ])
      setFineHistory(history)
      setFineAnalytics(analytics)
      setPaymentPlan(plan || null)
    } catch (error) {
      toast.error("Failed to load fines data")
    } finally {
      setIsLoadingFines(false)
    }
  }, [patronId])

  // Export all state and handlers
  return {
    finesSubTab,
    setFinesSubTab,
    fineHistory,
    fineAnalytics,
    paymentPlan,
    loadFinesData,
    handlePayment,
    handleCreatePaymentPlan,
    // ... more exports
  }
}
```

`StaffPatronsPage.tsx`:
```typescript
// Replace 21 state variables with 1 hook call
const finesState = useFinesManagement(selectedPatron?.id ?? null)

// Use in JSX
<button onClick={finesState.handlePayment}>Pay Fine</button>
```

**Benefits:**
- Reduced complexity in main component
- Reusable logic (can use in other pages)
- Easier to test in isolation
- Clear separation of concerns

---

## Appendix B: Detailed API Router Splitting Example

### Example: Splitting `staff.py` into Sub-Routers

**Before (staff.py):**
```python
router = APIRouter(prefix="/staff", tags=["staff"])

@router.get("/patrons")
async def list_patrons(...): ...

@router.get("/patrons/{patron_id}")
async def get_patron_detail(...): ...

@router.post("/patrons/{patron_id}/block")
async def block_patron(...): ...

@router.post("/patrons/bulk-block")
async def bulk_block_patrons(...): ...

@router.get("/patrons/export")
async def export_patrons(...): ...

# ... 40+ more endpoints
```

**After:**

`staff/__init__.py`:
```python
from fastapi import APIRouter
from .patrons import router as patrons_router
from .patrons_status import router as status_router
from .patrons_bulk import router as bulk_router
from .patrons_export import router as export_router
from .staff_members import router as staff_router

router = APIRouter(prefix="/staff", tags=["staff"])

router.include_router(patrons_router)
router.include_router(status_router)
router.include_router(bulk_router)
router.include_router(export_router)
router.include_router(staff_router)
```

`staff/patrons.py`:
```python
from fastapi import APIRouter

router = APIRouter()

@router.get("/patrons")
async def list_patrons(...): ...

@router.get("/patrons/{patron_id}")
async def get_patron_detail(...): ...
```

`staff/patrons_status.py`:
```python
from fastapi import APIRouter

router = APIRouter()

@router.post("/patrons/{patron_id}/block")
async def block_patron(...): ...

@router.post("/patrons/{patron_id}/unblock")
async def unblock_patron(...): ...
```

**Benefits:**
- Each file focuses on one domain
- Easier to find specific endpoints
- Better separation of concerns
- Parallel development possible

---

## Conclusion

This refactoring plan provides a comprehensive, phased approach to splitting the largest files in the LSC codebase. By following this plan:

1. **Maintainability** will improve dramatically (72% file size reduction)
2. **Developer productivity** will increase (easier to find and modify code)
3. **Testing** will be easier (isolated modules)
4. **Onboarding** will be faster (clearer code organization)

The estimated timeline of 4 weeks is aggressive but achievable with dedicated focus. The phased approach allows for incremental progress and validation at each step.

**Next Steps:**
1. Review this design document with the team
2. Get approval to proceed
3. Create feature branch: `refactor/large-files-splitting`
4. Begin Phase 1: Frontend refactoring with StaffPatronsPage.tsx
5. Test thoroughly after each extraction
6. Merge to main after each phase completes

---

**Document Version:** 1.0
**Last Updated:** 2026-02-12
**Author:** Claude Code
**Reviewers:** [Pending]
