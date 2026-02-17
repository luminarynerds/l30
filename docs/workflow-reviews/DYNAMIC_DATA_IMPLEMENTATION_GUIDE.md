# Dynamic Data Implementation Guide

**Date:** February 16, 2026
**Status:** Architecture Complete, Implementation Pending
**Scope:** 10 CRITICAL items + 4 OPTIONAL items

---

## Overview

This project eliminates ALL hardcoded data from the system. Currently, 14 instances of hardcoded dropdown options, filter choices, and reference data have been identified and architectured for dynamic backend-driven implementation.

**Completion Status:**
- ✅ Full codebase audit completed
- ✅ 14 hardcoded items identified and categorized
- ✅ 10 CRITICAL items fully architected
- ✅ 4 agent-generated detailed blueprints
- ⏳ Implementation ready to begin

---

## 10 CRITICAL Items (Priority Implementation Order)

### 1. **Training Modules** (HIGH PRIORITY)
**Status:** Architected - Ready to implement
**Impact:** High - Used in staff onboarding
**Effort:** Medium (1-2 hours)

**Files to Create:**
- `/opt/lsc/backend/app/api/v1/staff/training.py` - Training module endpoints

**Files to Modify:**
- `/opt/lsc/frontend/src/services/staff-api/training.ts` - NEW frontend service
- `/opt/lsc/frontend/src/components/staff/TrainingAssignmentForm.tsx` - Use dynamic data
- Parent component of TrainingAssignmentForm - Add useQuery + pass props
- `/opt/lsc/frontend/src/services/staff-api/index.ts` - Export training service

**Backend Endpoint:**
```
GET /api/v1/staff/training/modules
Response: [{id: int, name: string, duration_minutes: int}]
Auth: require_staff
```

**Implementation Pattern:**
- Use React Query with 5-minute staleTime
- Accept props for dynamic data
- Remove hardcoded SelectItems array
- Graceful fallback to empty array on error

---

### 2. **Onboarding Configuration** (HIGH PRIORITY)
**Status:** Architected - Ready to implement
**Impact:** High - Used in staff onboarding workflow
**Effort:** Medium (1-2 hours)

**Components Affected:**
- CheckInMeetingForm.tsx - Check-in periods
- OnboardingFeedbackForm.tsx - Feedback types

**Backend Endpoints:**
```
GET /api/v1/onboarding/periods
Response: [{id: int, key: string, label: string, days_offset: int}]

GET /api/v1/onboarding/feedback-types
Response: [{id: int, key: string, label: string}]

Auth: require_authenticated
```

**Files to Create:**
- `/opt/lsc/frontend/src/services/staff-api/onboarding.ts` - Onboarding service functions

**Files to Modify:**
- `/opt/lsc/backend/app/api/v1/onboarding.py` - Add 2 endpoints
- CheckInMeetingForm.tsx - Use dynamic periods
- OnboardingFeedbackForm.tsx - Use dynamic feedback types
- Parent components - Add useQuery hooks

---

### 3. **Notification Templates & Checklist Categories** (MEDIUM PRIORITY)
**Status:** Architected - Ready to implement
**Impact:** Medium - Staff-facing features
**Effort:** Medium (1.5-2 hours)

**Components Affected:**
- SendNotificationModal.tsx - Notification templates
- PreArrivalChecklistForm.tsx - Checklist categories

**Backend Endpoints:**
```
GET /api/v1/notifications/templates
Response: [{id: string, name: string, subject: string, message: string, types: string[]}]

GET /api/v1/onboarding/checklist-categories
Response: [{id: string, name: string, description: string}]
```

**Files to Create:**
- `/opt/lsc/frontend/src/services/staff-api/notifications.ts` - Notification service

**Files to Modify:**
- `/opt/lsc/backend/app/api/v1/notifications.py` - Add templates endpoint
- `/opt/lsc/backend/app/api/v1/onboarding.py` - Add categories endpoint
- SendNotificationModal.tsx - Dynamic templates
- PreArrivalChecklistForm.tsx - Dynamic categories
- Parent components - Add useQuery hooks

---

### 4. **Patron Activity Filters & Volunteer Management** (MEDIUM PRIORITY)
**Status:** Architected - Ready to implement
**Impact:** High - Frequently used filtering
**Effort:** Large (2-3 hours) - Most complex

**Components Affected:**
- PatronHistoryTab.tsx - Activity type filters
- VolunteerManagement.tsx - Volunteer roles and skill levels
- PatronSearchBar.tsx - Patron status filters

**Backend Endpoints:**
```
GET /api/v1/staff/patrons/activity-types
Response: [{id: int, key: string, label: string}]

GET /api/v1/staff/volunteers/roles
Response: [{id: int, name: string, description: string}]

GET /api/v1/staff/volunteers/skill-levels
Response: [{id: int, name: string, description: string}]

Auth: require_staff
```

**Files to Create:**
- `/opt/lsc/frontend/src/services/staff-api/volunteers.ts` - Volunteer service

**Files to Modify:**
- `/opt/lsc/backend/app/api/v1/staff/main.py` - Add 3 endpoints
- PatronHistoryTab.tsx - Dynamic activity types
- PatronSearchBar.tsx - Dynamic patron statuses (or use config)
- VolunteerManagement.tsx - Dynamic roles and skill levels
- StaffPatronsPage.tsx - Add useQuery hooks
- Parent of VolunteerManagement - Add useQuery hooks

---

### 5. **Lost Item Classifications** (MEDIUM PRIORITY)
**Status:** Architected - Ready to implement
**Impact:** Medium - Inventory management
**Effort:** Small (1 hour)

**Component Affected:**
- BulkItemOperations.tsx - Loss classifications

**Backend Endpoint:**
```
GET /api/v1/staff/items/loss-classifications
Response: [{value: string, label: string, description: string}]
Auth: require_staff
```

**Files to Create:**
- `/opt/lsc/backend/app/api/v1/staff/items.py` - Items endpoints
- `/opt/lsc/frontend/src/services/staff-api/items.ts` - Items service

**Files to Modify:**
- BulkItemOperations.tsx - Dynamic classifications
- Parent of BulkItemOperations - Add useQuery hook

---

## 4 OPTIONAL Items (Secondary Priority)

### 1. Rating Scale Labels
**File:** `/opt/lsc/frontend/src/components/tech-booking/PostSessionImpactForm.tsx`
**Effort:** Small
**Blueprint:** Available in full audit document

### 2. Follow-Up Period Options
**File:** `/opt/lsc/frontend/src/components/tech-booking/FollowUpQuickBook.tsx`
**Effort:** Small
**Blueprint:** Available in full audit document

### 3. Approval Workflow Statuses
**File:** `/opt/lsc/frontend/src/components/tech-booking/VolunteerTutorApprovalCards.tsx`
**Effort:** Small
**Blueprint:** Available in full audit document

### 4. Lesson Type Configuration
**File:** `/opt/lsc/frontend/src/pages/AdminCourseFormPage.tsx`
**Effort:** Medium
**Blueprint:** Available in full audit document

---

## Implementation Pattern (Consistent Across All Items)

### Backend Pattern
```python
@router.get("/endpoint-path", response_model=List[OptionSchema])
async def get_options(
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get dynamic options for form population."""
    options = [...]  # Build from database or enums
    return options
```

### Frontend Service Pattern
```typescript
export interface OptionType {
  id: number
  key: string
  label: string
}

export async function getOptions(token: string): Promise<OptionType[]> {
  try {
    return await fetchApi<OptionType[]>('/endpoint/path', { token })
  } catch (error) {
    return []  // Graceful fallback
  }
}
```

### Component Pattern
```typescript
// Accept props for dynamic data
interface ComponentProps {
  availableOptions?: OptionType[]
}

// Fetch with useQuery if not provided
const { data: options } = useQuery({
  queryKey: ['options'],
  queryFn: () => getOptions(token || ''),
  enabled: !availableOptions && !!token,
  staleTime: 5 * 60 * 1000, // 5 minutes
})

// Use props data or fetched data
const finalOptions = availableOptions || options || []

// Render dynamically
{finalOptions.map(option => (
  <option key={option.key} value={option.key}>
    {option.label}
  </option>
))}
```

### Parent Component Pattern
```typescript
// Fetch data at parent level
const { data: options } = useQuery({
  queryKey: ['options'],
  queryFn: () => getOptions(token || ''),
  staleTime: 5 * 60 * 1000,
})

// Pass to child components
<ChildComponent availableOptions={options || []} />
```

---

## Recommended Implementation Sequence

**Session 1 (Next):**
1. Training Modules (quick win, high impact)
2. Onboarding Configuration (related, similar pattern)

**Session 2:**
3. Notification Templates & Checklists
4. Lost Item Classifications

**Session 3:**
5. Patron Activity & Volunteer Management (most complex)
6. Optional items as time permits

---

## Quality Checklist Per Item

- [ ] Backend endpoint created and tested
- [ ] Frontend service function created
- [ ] Component updated to accept props
- [ ] Component useQuery hook added (if fetching)
- [ ] Parent component passes props
- [ ] TypeScript validation passes
- [ ] No new errors introduced
- [ ] Hardcoded arrays/options removed
- [ ] Graceful error handling implemented
- [ ] React Query caching configured (5-min staleTime)

---

## Testing Strategy

### Backend Testing
```bash
# Test endpoint returns correct data
curl -H "Authorization: Bearer $TOKEN" http://localhost:8000/api/v1/staff/training/modules

# Verify response structure
# Verify auth requirements
# Verify error handling
```

### Frontend Testing
1. Component renders without errors
2. Options load from API
3. Options display correctly in UI
4. Selection works as expected
5. Fallback works when API fails
6. Caching works (5-minute refresh)

### Integration Testing
1. Parent component passes data correctly
2. Child component receives and uses data
3. User interactions work end-to-end
4. No TypeScript errors
5. No console errors

---

## Common Pitfalls to Avoid

❌ **Hardcoding fallback data** - Use empty arrays
❌ **Forgetting error handling** - Always wrap fetchApi
❌ **Not removing old hardcoded arrays** - Search and remove all instances
❌ **Different caching strategies** - Use 5-min staleTime consistently
❌ **Props not typed properly** - Full TypeScript support
❌ **Not handling loading state** - Show spinners/placeholders
❌ **Missing auth on endpoints** - All staff endpoints require require_staff

---

## Files Reference

### Backend Files to Create
1. `/opt/lsc/backend/app/api/v1/staff/training.py`
2. `/opt/lsc/backend/app/api/v1/staff/items.py`

### Backend Files to Modify
1. `/opt/lsc/backend/app/api/v1/onboarding.py`
2. `/opt/lsc/backend/app/api/v1/notifications.py`
3. `/opt/lsc/backend/app/api/v1/staff/main.py`
4. `/opt/lsc/backend/app/api/v1/staff/__init__.py`
5. `/opt/lsc/backend/app/api/v1/registry.py`

### Frontend Service Files to Create
1. `/opt/lsc/frontend/src/services/staff-api/training.ts`
2. `/opt/lsc/frontend/src/services/staff-api/onboarding.ts`
3. `/opt/lsc/frontend/src/services/staff-api/notifications.ts`
4. `/opt/lsc/frontend/src/services/staff-api/volunteers.ts`
5. `/opt/lsc/frontend/src/services/staff-api/items.ts`

### Frontend Service Files to Modify
1. `/opt/lsc/frontend/src/services/staff-api/patrons.ts` - Add getPatronActivityTypes()
2. `/opt/lsc/frontend/src/services/staff-api/index.ts` - Export new services

### Frontend Component Files to Modify
1. `/opt/lsc/frontend/src/components/staff/TrainingAssignmentForm.tsx`
2. `/opt/lsc/frontend/src/components/staff/CheckInMeetingForm.tsx`
3. `/opt/lsc/frontend/src/components/staff/OnboardingFeedbackForm.tsx`
4. `/opt/lsc/frontend/src/components/staff/SendNotificationModal.tsx`
5. `/opt/lsc/frontend/src/components/staff/PreArrivalChecklistForm.tsx`
6. `/opt/lsc/frontend/src/components/staff/patrons/PatronHistoryTab.tsx`
7. `/opt/lsc/frontend/src/components/staff/patrons/PatronSearchBar.tsx`
8. `/opt/lsc/frontend/src/components/VolunteerManagement.tsx`
9. `/opt/lsc/frontend/src/components/staff/BulkItemOperations.tsx`

### Frontend Parent Files to Modify
1. Parent of TrainingAssignmentForm (TBD)
2. Parent of CheckInMeetingForm (TBD)
3. Parent of OnboardingFeedbackForm (TBD)
4. Parent of SendNotificationModal (TBD)
5. Parent of PreArrivalChecklistForm (TBD)
6. `/opt/lsc/frontend/src/pages/StaffPatronsPage.tsx`
7. Parent of VolunteerManagement (TBD)
8. Parent of BulkItemOperations (TBD)

---

## Success Metrics

- ✅ All 10 CRITICAL items implemented and working
- ✅ Zero hardcoded data in components
- ✅ All TypeScript validation passes
- ✅ No new console errors
- ✅ React Query caching working (5-minute staleTime)
- ✅ Graceful error handling throughout
- ✅ Consistent code patterns across all implementations
- ✅ Full test coverage for new features
- ✅ Production-ready code quality

---

## Next Steps

1. Pick first item from the sequence (Training Modules recommended)
2. Create backend endpoint
3. Create frontend service
4. Update component
5. Update parent component
6. Test end-to-end
7. Commit with clear message
8. Move to next item

**Estimated Total Time:** 8-10 hours (all 10 CRITICAL items)

---

## Related Documents

- **FULL AUDIT:** `/opt/lsc/docs/workflow-reviews/HARDCODED_DATA_AUDIT.md` (if created)
- **Events Reference:** `/opt/lsc/docs/workflow-reviews/FINE_MANAGEMENT_*` (similar implementation pattern)

---

**Created:** February 16, 2026
**Updated:** (As items are implemented)
**Owner:** Development Team
**Status:** Ready for Implementation
