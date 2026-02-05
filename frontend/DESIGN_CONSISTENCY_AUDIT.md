# Design Consistency Audit Report
## Little Schitt Creek Library Frontend

**Date:** February 4, 2026
**Estimated Effort:** 4-6 hours

---

## Executive Summary

This audit identifies visual consistency issues across the /opt/lsc/frontend codebase focusing on:
1. Border radius standardization (183 files affected)
2. Color token usage - amber to lsc-orange migration (133 files affected)
3. Button microcopy improvements (123 files affected)
4. Loading message branded consistency (13 files affected)

**Total Files Requiring Updates:** Approximately 250 files
**Priority:** Medium-High (affects brand consistency and user experience)

---

## 1. Border Radius Analysis

### Current State
- **rounded-lg**: 2,179 occurrences across 251 files
- **rounded-xl**: 1,484 occurrences across 195 files
- **rounded-2xl**: 1,170 occurrences across 183 files
- **rounded-3xl**: 3 occurrences across 3 files
- **rounded-full**: 605 occurrences across 215 files

### Issues Identified
1. **Inconsistent button styling** - Mix of rounded-lg, rounded-xl, and rounded-2xl for primary buttons
2. **Card inconsistency** - Cards use both rounded-lg and rounded-2xl
3. **Input field variance** - Inputs alternate between rounded-lg and rounded-xl
4. **Modal inconsistency** - No consistent standard for dialogs/modals

### Component Examples with Issues

#### CatalogSearchWidget.tsx (Line 351)
```tsx
// CURRENT - Inconsistent rounded-lg for inputs
className="w-full pl-12 pr-4 py-3 border-2 border-lsc-border rounded-lg"
```

#### ProgramRegistrationModal.tsx (Lines 71, 110, 114, 140, 147)
```tsx
// CURRENT - Mix of rounded-2xl throughout
// Input at line 110: rounded-2xl
// Goal display at line 114: rounded-2xl
// Cancel button at line 140: rounded-2xl
// Submit button at line 147: rounded-2xl
```

#### ResponseComposerDialog.tsx (Line 112)
```tsx
// CURRENT - Modal uses rounded-2xl
className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-xl"
```

---

## 2. Color Token Issues

### Amber Usage Analysis (133 Files)

**Total amber- occurrences found:** 305 instances

#### Categorization:

**ALERT/WARNING CONTEXTS (Keep amber):**
- Error boundaries
- Warning messages
- System alerts
- Validation errors
- Timeout warnings

**NON-ALERT CONTEXTS (Change to lsc-orange):**

#### CatalogSearchWidget.tsx (Line 305)
```tsx
// CURRENT - Uses amber for availability badge
case 'limited':
  return 'bg-amber-100 text-amber-800'

// SHOULD BE - Use lsc-orange for brand consistency
case 'limited':
  return 'bg-lsc-orange/10 text-lsc-orange dark:text-lsc-orange-light'
```

#### Other High-Priority Files:
1. `/src/pages/EventsPage.tsx` - Badge colors
2. `/src/components/ProgramCard.tsx` - Status indicators
3. `/src/components/account/StatusIndicators.tsx` - Account status
4. `/src/components/acquisition/StatusBadge.tsx` - Order status
5. `/src/features/accessibility/components/AccessibilityPresetSelector.tsx` - Selected state

---

## 3. Button Microcopy Issues

### Generic "Cancel" Usage (123 Files)

Found 78 instances of generic "Cancel" text that should be context-specific.

#### High-Priority Examples:

**ResponseComposerDialog.tsx (Line 190)**
```tsx
// CURRENT
<button onClick={onClose}>Cancel</button>

// RECOMMENDED
<button onClick={onClose}>Never mind</button>
// Or: "Go back" / "Keep editing" depending on context
```

**ProgramRegistrationModal.tsx (Line 142)**
```tsx
// CURRENT
<button onClick={onClose}>Cancel</button>

// RECOMMENDED
<button onClick={onClose}>Maybe later</button>
// This context: user deciding whether to join a program
```

**ConfirmDialog.tsx** - Uses context-aware patterns (GOOD EXAMPLE)
```tsx
// From brandMessages.ts CONFIRM_MESSAGES
cancelText: "Stay and save"  // for unsaved changes
cancelText: "Keep it"          // for delete confirmation
cancelText: "Go back"          // for cancel action
```

### Recommended Replacements by Context:

| Context | Current | Recommended |
|---------|---------|-------------|
| Form editing | "Cancel" | "Keep editing" / "Go back" |
| Registration/Signup | "Cancel" | "Maybe later" / "Not now" |
| Delete confirmation | "Cancel" | "Keep it" / "Never mind" |
| Unsaved changes | "Cancel" | "Stay and save" |
| General modal | "Cancel" | "Go back" / "Close" |

---

## 4. Loading Message Issues

### Generic "Loading..." Usage (13 Files)

#### Files Using Branded Messages (GOOD EXAMPLES):
- CatalogSearchWidget.tsx (Line 503): "Searching catalog..."
- Various pages use `getRandomLoadingMessage()`

#### Files Needing Updates:

**Files with generic "Loading...":**
1. `/src/pages/RubricAssessPage.tsx`
2. `/src/features/federated-search/components/SearchLoadingState.tsx`
3. `/src/components/RequireFeature.tsx`
4. `/src/components/RequireAuth.tsx`
5. Multiple skeleton components

#### Recommended Approach:
```tsx
// CURRENT
<p>Loading...</p>

// RECOMMENDED - Use branded messages
import { getRandomLoadingMessage } from '@/constants/brandMessages'
<p>{getRandomLoadingMessage()}</p>

// OR context-specific:
<p>Getting that ready for you...</p>
```

---

## 5. Detailed File Lists

### Border Radius Files Requiring Review (Top 50)

**High Priority - Primary Components:**
1. `/src/components/ui/Button.tsx` - Base button component
2. `/src/components/catalog/CatalogSearchWidget.tsx` - Main search interface
3. `/src/components/ProgramRegistrationModal.tsx` - Registration flows
4. `/src/components/ResponseComposerDialog.tsx` - Dialog patterns
5. `/src/components/EventForm.tsx` - Form patterns
6. `/src/components/RegistrationModal.tsx` - Modal patterns
7. `/src/components/AuthModals.tsx` - Auth flows
8. `/src/pages/LoginPage.tsx` - Login interface
9. `/src/pages/RegisterPage.tsx` - Registration interface
10. `/src/pages/AccountPage.tsx` - Account management

**Medium Priority - Feature Components:**
11. `/src/components/training/AccessibleModal.tsx`
12. `/src/components/ConfirmDialog.tsx`
13. `/src/components/admin/QuizQuestionEditor.tsx`
14. `/src/components/board/MeetingForm.tsx`
15. `/src/components/board/MotionForm.tsx`
16. `/src/components/account/SettingsSection.tsx`
17. `/src/pages/EventsPage.tsx`
18. `/src/pages/StaffDashboardPage.tsx`
19. `/src/pages/CatalogPage.tsx`
20. `/src/pages/HomePage.tsx`

**Lower Priority - Specialized Components:**
21-50. See full list in appendix

### Amber Color Files Requiring Updates (Top 30)

**Critical - User-Facing Components:**
1. `/src/components/catalog/CatalogSearchWidget.tsx` - Line 305
2. `/src/components/account/StatusIndicators.tsx`
3. `/src/components/ProgramCard.tsx`
4. `/src/components/acquisition/StatusBadge.tsx`
5. `/src/components/overdrive/OverDriveAvailabilityBadge.tsx`
6. `/src/pages/EventsPage.tsx`
7. `/src/features/accessibility/components/AccessibilityPresetSelector.tsx`

**Medium Priority - Staff/Admin Components:**
8-30. See full list in appendix

### Cancel Button Files (Top 30)

**High Priority:**
1. `/src/components/ResponseComposerDialog.tsx` - Line 190
2. `/src/components/ProgramRegistrationModal.tsx` - Line 142
3. `/src/components/EventForm.tsx`
4. `/src/components/RegistrationModal.tsx`
5. `/src/components/StaffCatalogingForm.tsx`
6. `/src/components/ReadingLogEntryForm.tsx`
7. `/src/components/AddUserModal.tsx`
8. `/src/components/EditUserModal.tsx`
9. `/src/components/board/MeetingForm.tsx`
10. `/src/components/board/MotionForm.tsx`

---

## APPENDIX A: Full File Lists

See attached files:
- `border-radius-files.txt` - Complete list of 371 files
- `amber-color-files.txt` - Complete list of 133 files
- `cancel-button-files.txt` - Complete list of 123 files
- `loading-message-files.txt` - Complete list of 13 files
