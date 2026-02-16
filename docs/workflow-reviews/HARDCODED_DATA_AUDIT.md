# Hardcoded Data Audit - Complete Analysis

**Date:** February 16, 2026
**Status:** Audit Complete - 14 Items Identified
**Scope:** Complete /opt/lsc/frontend/src codebase

---

## Executive Summary

A comprehensive audit of the entire frontend codebase identified **14 instances of hardcoded data** that should be dynamically fetched from backend services. These have been prioritized into:
- **10 CRITICAL items** - Must be made dynamic for system flexibility
- **4 OPTIONAL items** - Nice to have, lower business impact

---

## Findings Overview

| Category | Count | Priority | Est. Hours |
|----------|-------|----------|-----------|
| CRITICAL | 10 | High | 8-10 hours |
| OPTIONAL | 4 | Low | 3-5 hours |
| **TOTAL** | **14** | - | **11-15 hours** |

---

## 10 CRITICAL Items (Must Implement)

### 1. Training Modules
**File:** `/opt/lsc/frontend/src/components/staff/TrainingAssignmentForm.tsx`
**Lines:** 175-181
**Component:** `TrainingAssignmentForm`
**What:** Hardcoded training module options (Safety Training, Library Systems, etc.)
**Why Critical:** Training modules are organizational-specific and may vary; should come from backend database
**Priority:** HIGH - Used frequently in staff onboarding
**Est. Effort:** 1-2 hours

**Hardcoded Array:**
```tsx
<SelectItem value="1">Safety Training (60 min)</SelectItem>
<SelectItem value="2">Library Systems Overview (90 min)</SelectItem>
<SelectItem value="3">Customer Service Excellence (45 min)</SelectItem>
<SelectItem value="4">Policies & Procedures (120 min)</SelectItem>
<SelectItem value="5">Technology Tools (75 min)</SelectItem>
<SelectItem value="6">Communication Skills (60 min)</SelectItem>
```

---

### 2. Check-In Meeting Periods
**File:** `/opt/lsc/frontend/src/components/staff/CheckInMeetingForm.tsx`
**Lines:** 93-99
**Component:** `CheckInMeetingForm`
**What:** Hardcoded meeting period options (First Day, One Week, 30 Day, 60 Day, 90 Day)
**Why Critical:** Check-in schedules are part of organizational onboarding config; should be configurable
**Priority:** HIGH - Onboarding critical path
**Est. Effort:** 1-2 hours

**Hardcoded Array:**
```typescript
const periods = [
  { value: 'first_day', label: 'First Day' },
  { value: 'one_week', label: 'One Week' },
  { value: 'thirty_day', label: '30 Day' },
  { value: 'sixty_day', label: '60 Day' },
  { value: 'ninety_day', label: '90 Day' },
]
```

---

### 3. Feedback Types/Categories
**File:** `/opt/lsc/frontend/src/components/staff/OnboardingFeedbackForm.tsx`
**Lines:** 58-64
**Component:** `OnboardingFeedbackForm`
**What:** Hardcoded feedback categories (Training Quality, Orientation, Buddy Support, System Access, General)
**Why Critical:** Feedback types are organizational-specific and should be managed centrally
**Priority:** HIGH - Onboarding feedback system
**Est. Effort:** 1-2 hours

**Hardcoded Array:**
```typescript
const feedbackTypes = [
  { value: 'training', label: 'Training Quality' },
  { value: 'orientation', label: 'Orientation' },
  { value: 'buddy_mentor', label: 'Buddy/Mentor Support' },
  { value: 'system_access', label: 'System Access' },
  { value: 'general', label: 'General Feedback' },
]
```

---

### 4. Notification Templates
**File:** `/opt/lsc/frontend/src/components/staff/SendNotificationModal.tsx`
**Lines:** 42-78
**Component:** `SendNotificationModal`
**What:** Hardcoded notification templates (Overdue Reminder, Hold Ready, Account Update, Fine Notice, Custom)
**Why Critical:** Notification templates should be managed by admins; customizable per organization
**Priority:** HIGH - Staff communication system
**Est. Effort:** 1.5-2 hours

**Hardcoded Templates:** 5 templates with subject, message, and notification types

---

### 5. Checklist Categories
**File:** `/opt/lsc/frontend/src/components/staff/PreArrivalChecklistForm.tsx`
**Lines:** 79
**Component:** `PreArrivalChecklistForm`
**What:** Hardcoded checklist item categories (office, equipment, accounts, keys, paperwork, other)
**Why Critical:** Pre-arrival checklists are organizational-specific
**Priority:** MEDIUM-HIGH - Onboarding preparation
**Est. Effort:** 1 hour

**Hardcoded Array:**
```typescript
const categories = ['office', 'equipment', 'accounts', 'keys', 'paperwork', 'other']
```

---

### 6. Patron Activity Types
**File:** `/opt/lsc/frontend/src/components/staff/patrons/PatronHistoryTab.tsx`
**Lines:** 127-142
**Component:** `PatronHistoryTab`
**What:** Hardcoded activity type filter options (Checkouts, Returns, Renewals, Fines, Holds, Account events)
**Why Critical:** Activity types tied to backend data model; should come from backend configuration
**Priority:** HIGH - Frequently used filtering
**Est. Effort:** 1 hour

**Hardcoded Options:** 14 hardcoded `<option>` elements

---

### 7. Patron Status Filters
**File:** `/opt/lsc/frontend/src/components/staff/patrons/PatronSearchBar.tsx`
**Lines:** 44-46
**Component:** `PatronSearchBar`
**What:** Hardcoded patron status options (All, Active Only, Blocked Only)
**Why Critical:** Status definitions should come from backend
**Priority:** HIGH - Staff filtering critical
**Est. Effort:** 0.5 hours

**Hardcoded Options:** 3 hardcoded `<option>` elements

---

### 8. Lost Item Classifications
**File:** `/opt/lsc/frontend/src/components/staff/BulkItemOperations.tsx`
**Lines:** 497-500
**Component:** `BulkItemOperations`
**What:** Hardcoded loss classifications (Lost by Patron, Lost in Transit, Missing, Long Overdue)
**Why Critical:** Item loss classifications may vary by organization
**Priority:** MEDIUM - Inventory management
**Est. Effort:** 1 hour

**Hardcoded Options:** 4 hardcoded `<option>` elements

---

### 9. Volunteer Role Categories
**File:** `/opt/lsc/frontend/src/components/VolunteerManagement.tsx`
**Lines:** Multiple sections
**Component:** `VolunteerManagement` (multiple sub-components)
**What:** Hardcoded volunteer role/activity types (Delivery, Programming, Shelving, Reader Advisory, etc.)
**Why Critical:** Volunteer roles are organizational-specific and may be custom
**Priority:** HIGH - Volunteer management system
**Est. Effort:** 1.5-2 hours

**Hardcoded SelectItems:** Multiple hardcoded role options throughout component

---

### 10. Volunteer Skill Proficiency Levels
**File:** `/opt/lsc/frontend/src/components/VolunteerManagement.tsx`
**Lines:** Multiple sections
**Component:** `VolunteerManagement` (skill-related sections)
**What:** Hardcoded skill proficiency levels (Beginner, Intermediate, Advanced, Expert)
**Why Critical:** Skill level definitions should be consistent across the system
**Priority:** MEDIUM - Volunteer skill tracking
**Est. Effort:** 0.5 hours

**Hardcoded SelectItems:** 4 hardcoded proficiency level options

---

## 4 OPTIONAL Items (Nice to Have)

### 1. Rating Scale Labels
**File:** `/opt/lsc/frontend/src/components/tech-booking/PostSessionImpactForm.tsx`
**What:** Rating scale descriptions (1=Not confident, 5=Extremely confident)
**Effort:** Small
**Rationale:** Could be customized per organization

### 2. Follow-Up Period Options
**File:** `/opt/lsc/frontend/src/components/tech-booking/FollowUpQuickBook.tsx`
**What:** Follow-up booking periods (1 Week, 2 Weeks, 1 Month)
**Effort:** Small
**Rationale:** Timeframes could be customizable

### 3. Approval Workflow Statuses
**File:** `/opt/lsc/frontend/src/components/tech-booking/VolunteerTutorApprovalCards.tsx`
**What:** Approval workflow states (Pending, Approve, Reject)
**Effort:** Small
**Rationale:** Could have organization-specific labels

### 4. Lesson Type Configuration
**File:** `/opt/lsc/frontend/src/pages/AdminCourseFormPage.tsx`
**What:** Lesson type definitions (article, video, quiz, sandbox, lab)
**Effort:** Medium
**Rationale:** Could theoretically be extended with more types

---

## Impact Analysis

| Item | System Impact | User Impact | Change Frequency |
|------|---|---|---|
| Training Modules | HIGH | Staff see different modules | Medium - Quarterly |
| Check-In Periods | HIGH | Affects onboarding timeline | Low - Annual |
| Feedback Types | HIGH | Feedback categories change | Low - Annual |
| Notifications | HIGH | Message templates change | High - Frequent |
| Checklist Categories | MEDIUM | Pre-arrival changes | Low - Annual |
| Activity Types | HIGH | Staff filters not available | None - Backend driven |
| Patron Status | MEDIUM | Basic filtering only | None - Business logic |
| Lost Items | MEDIUM | Item classification options | Low - Annual |
| Volunteer Roles | HIGH | Role options vary | Medium - Quarterly |
| Skill Levels | MEDIUM | Proficiency definitions | Low - Annual |

---

## Technical Analysis

### Current Architecture Problems

1. **Hardcoding Prevents Customization** - Organizations can't configure these values without code changes
2. **Update Requires Deployment** - Any change needs developer and deployment
3. **Maintainability Issues** - Multiple locations contain same data
4. **No Audit Trail** - Can't track who changed what and when
5. **Type Inconsistencies** - Different components handle the same data differently

### Proposed Solution

All items will follow the **Event Categories Pattern** (already successfully implemented):
- Backend: REST endpoint returns data from database/configuration
- Frontend: React Query fetches with 5-minute cache
- Components: Accept data as props, render dynamically
- Parent: Manages data fetching and prop passing

### Benefits

✅ **Flexibility** - Admins can change values without code deployment
✅ **Consistency** - Single source of truth for all values
✅ **Maintainability** - Easier to find and update data
✅ **Audit Trail** - API logs all changes
✅ **Scalability** - System grows without code changes
✅ **Type Safety** - Full TypeScript support throughout

---

## Implementation Roadmap

### Phase 1: Foundation (Session 1)
- Training Modules (quick win, high impact)
- Onboarding Config (Periods + Feedback Types)
- Estimated: 4-5 hours

### Phase 2: Messaging & Configuration (Session 2)
- Notification Templates
- Checklist Categories
- Lost Item Classifications
- Estimated: 3-4 hours

### Phase 3: Complex Systems (Session 3)
- Patron Activity Filters
- Volunteer Roles & Skills
- Estimated: 2-3 hours

### Phase 4: Optional Items (Session 4+)
- Rating Scales
- Follow-Up Periods
- Approval Statuses
- Lesson Types
- Estimated: 2-3 hours

---

## Success Criteria

✅ All 10 CRITICAL items implemented and working
✅ Zero hardcoded dropdown/filter values in components
✅ All TypeScript validation passes
✅ React Query caching implemented (5-minute staleTime)
✅ Graceful error handling throughout
✅ Consistent code patterns across all implementations
✅ Full test coverage for new features
✅ Production-ready code quality

---

## Related Documentation

- **IMPLEMENTATION GUIDE:** `/opt/lsc/docs/workflow-reviews/DYNAMIC_DATA_IMPLEMENTATION_GUIDE.md`
- **EVENT CATEGORIES REFERENCE:** `/opt/lsc/docs/workflow-reviews/` (similar pattern)

---

**Audit Completed:** February 16, 2026
**Auditor:** Claude Code
**Status:** Ready for Implementation
**Recommendation:** Start with Phase 1 (Training + Onboarding)
