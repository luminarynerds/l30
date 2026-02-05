# Before & After Code Examples
## Design Consistency Fixes

---

## 1. Border Radius - CatalogSearchWidget.tsx

### Issue: Inconsistent input field border radius
**File:** `/src/components/catalog/CatalogSearchWidget.tsx`
**Lines:** 351, 364, 372, 418, 437, 460, 478

### BEFORE:
```tsx
<input
  type="text"
  placeholder="Search by keyword..."
  value={filters.keyword}
  onChange={(e) => handleFilterChange('keyword', e.target.value)}
  className="w-full pl-12 pr-4 py-3 border-2 border-lsc-border rounded-lg focus:border-lsc-orange focus:ring-2 focus:ring-lsc-orange/20 transition-colors font-sans"
  aria-label="Search catalog by keyword"
/>
```

### AFTER:
```tsx
<input
  type="text"
  placeholder="Search by keyword..."
  value={filters.keyword}
  onChange={(e) => handleFilterChange('keyword', e.target.value)}
  className="w-full pl-12 pr-4 py-3 border-2 border-lsc-border rounded-input focus:border-lsc-orange focus:ring-2 focus:ring-lsc-orange/20 transition-colors font-sans"
  aria-label="Search catalog by keyword"
/>
```

**Change:** `rounded-lg` → `rounded-input` (uses semantic utility)

---

## 2. Border Radius - ProgramRegistrationModal.tsx

### Issue: Mixed border radius on buttons
**File:** `/src/components/ProgramRegistrationModal.tsx`
**Lines:** 63, 140, 147

### BEFORE:
```tsx
{/* Done button - primary action */}
<button
  onClick={onClose}
  className="px-6 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-2xl transition-colors"
>
  Done
</button>

{/* Cancel button - secondary action */}
<button
  type="button"
  onClick={onClose}
  className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 rounded-2xl hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"
>
  Cancel
</button>

{/* Submit button - primary action */}
<button
  type="submit"
  disabled={mutation.isPending}
  className="flex-1 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange text-white rounded-2xl transition-colors flex items-center justify-center gap-2"
>
  {mutation.isPending ? (
    <>
      <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
      Joining...
    </>
  ) : (
    'Join Program'
  )}
</button>
```

### AFTER:
```tsx
{/* Done button - primary action */}
<button
  onClick={onClose}
  className="px-6 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-button-primary transition-colors"
>
  Done
</button>

{/* Cancel button - secondary action */}
<button
  type="button"
  onClick={onClose}
  className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 rounded-button-secondary hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"
>
  Maybe later
</button>

{/* Submit button - primary action */}
<button
  type="submit"
  disabled={mutation.isPending}
  className="flex-1 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange text-white rounded-button-primary transition-colors flex items-center justify-center gap-2"
>
  {mutation.isPending ? (
    <>
      <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
      Joining...
    </>
  ) : (
    'Join Program'
  )}
</button>
```

**Changes:**
1. Primary buttons: `rounded-2xl` → `rounded-button-primary`
2. Secondary buttons: `rounded-2xl` → `rounded-button-secondary`
3. Microcopy: "Cancel" → "Maybe later" (context-appropriate)

---

## 3. Border Radius - ResponseComposerDialog.tsx

### Issue: Modal and button consistency
**File:** `/src/components/ResponseComposerDialog.tsx`
**Lines:** 112, 157, 188, 195

### BEFORE:
```tsx
<div
  role="dialog"
  aria-modal="true"
  aria-labelledby="composer-title"
  className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
>
  {/* ... */}
  <textarea
    id="response-content"
    value={content}
    onChange={(e) => { setContent(e.target.value); setError(null) }}
    placeholder="Share your perspective on this review..."
    className="w-full px-4 py-3 rounded-lg border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/40 dark:placeholder-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-orange resize-none"
    rows={6}
  />
  {/* ... */}
  <button
    type="button"
    onClick={onClose}
    className="px-6 py-2 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/30 dark:hover:bg-earth-700 rounded-lg transition-colors font-medium"
  >
    Cancel
  </button>
  <button
    type="submit"
    disabled={!isValid || createMutation.isPending}
    className="flex items-center gap-2 px-6 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange/50 text-white rounded-lg transition-colors font-medium disabled:cursor-not-allowed"
  >
    {/* ... */}
  </button>
</div>
```

### AFTER:
```tsx
<div
  role="dialog"
  aria-modal="true"
  aria-labelledby="composer-title"
  className="bg-lsc-white dark:bg-earth-800 rounded-modal shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
>
  {/* ... */}
  <textarea
    id="response-content"
    value={content}
    onChange={(e) => { setContent(e.target.value); setError(null) }}
    placeholder="Share your perspective on this review..."
    className="w-full px-4 py-3 rounded-input border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/40 dark:placeholder-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-orange resize-none"
    rows={6}
  />
  {/* ... */}
  <button
    type="button"
    onClick={onClose}
    className="px-6 py-2 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/30 dark:hover:bg-earth-700 rounded-button-secondary transition-colors font-medium"
  >
    Keep editing
  </button>
  <button
    type="submit"
    disabled={!isValid || createMutation.isPending}
    className="flex items-center gap-2 px-6 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange/50 text-white rounded-button-primary transition-colors font-medium disabled:cursor-not-allowed"
  >
    {/* ... */}
  </button>
</div>
```

**Changes:**
1. Modal: `rounded-2xl` → `rounded-modal`
2. Textarea: `rounded-lg` → `rounded-input`
3. Cancel button: `rounded-lg` → `rounded-button-secondary`
4. Submit button: `rounded-lg` → `rounded-button-primary`
5. Microcopy: "Cancel" → "Keep editing" (user is composing a response)

---

## 4. Color Tokens - CatalogSearchWidget.tsx

### Issue: Using amber for non-alert context
**File:** `/src/components/catalog/CatalogSearchWidget.tsx`
**Line:** 305

### BEFORE:
```tsx
const getAvailabilityColor = (status: string): string => {
  switch (status) {
    case 'available':
      return 'bg-green-100 text-green-800'
    case 'limited':
      return 'bg-amber-100 text-amber-800'
    case 'unavailable':
      return 'bg-red-100 text-red-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}
```

### AFTER:
```tsx
const getAvailabilityColor = (status: string): string => {
  switch (status) {
    case 'available':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
    case 'limited':
      return 'bg-lsc-orange/10 text-lsc-orange dark:text-lsc-orange-light'
    case 'unavailable':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
  }
}
```

**Changes:**
1. "Limited" status: `bg-amber-100 text-amber-800` → `bg-lsc-orange/10 text-lsc-orange`
2. Added dark mode support across all statuses
3. Uses brand color (lsc-orange) instead of generic amber for availability

**Reasoning:** Availability status is not a warning/alert, it's information. Use brand colors.

---

## 5. Button Microcopy - Multiple Components

### Pattern 1: Form Editing Context

**File:** `/src/components/ResponseComposerDialog.tsx` (Line 190)

### BEFORE:
```tsx
<button onClick={onClose}>Cancel</button>
```

### AFTER:
```tsx
<button onClick={onClose}>Keep editing</button>
```

**Reasoning:** User is composing content, "Keep editing" is more encouraging than "Cancel"

---

### Pattern 2: Registration/Signup Context

**File:** `/src/components/ProgramRegistrationModal.tsx` (Line 142)

### BEFORE:
```tsx
<button onClick={onClose}>Cancel</button>
```

### AFTER:
```tsx
<button onClick={onClose}>Maybe later</button>
```

**Reasoning:** User is considering joining a program, "Maybe later" is friendlier than "Cancel"

---

### Pattern 3: Confirmation Dialog Context

**File:** `/src/components/ConfirmDialog.tsx` (Good example to follow)

### CURRENT (ALREADY GOOD):
```tsx
// From brandMessages.ts
export const CONFIRM_MESSAGES = {
  unsavedChanges: {
    title: "Leave without saving?",
    message: "You have some unsaved work here. Are you sure you want to leave? Your changes will be lost.",
    confirmText: "Leave anyway",
    cancelText: "Stay and save",  // ✅ Context-specific!
  },
  deleteItem: {
    title: "Remove this item?",
    message: "This will permanently remove this item. This action cannot be undone.",
    confirmText: "Yes, remove it",
    cancelText: "Keep it",  // ✅ Context-specific!
  },
  cancelAction: {
    title: "Cancel this?",
    message: "Are you sure you want to cancel? Any progress will be lost.",
    confirmText: "Yes, cancel",
    cancelText: "Go back",  // ✅ Context-specific!
  },
}
```

**Note:** ConfirmDialog is already using the pattern correctly. Use this as a reference!

---

## 6. Loading Messages - Multiple Components

### Pattern 1: General Loading

**File:** `/src/components/RequireAuth.tsx`

### BEFORE:
```tsx
<div className="flex items-center justify-center min-h-screen">
  <div className="text-center">
    <Loader className="w-8 h-8 animate-spin mx-auto" />
    <p className="mt-4 text-lsc-dark/70">Loading...</p>
  </div>
</div>
```

### AFTER:
```tsx
import { getRandomLoadingMessage } from '@/constants/brandMessages'

<div className="flex items-center justify-center min-h-screen">
  <div className="text-center">
    <Loader className="w-8 h-8 animate-spin mx-auto text-lsc-orange" />
    <p className="mt-4 text-lsc-dark/70 dark:text-lsc-cream/70">
      {getRandomLoadingMessage()}
    </p>
  </div>
</div>
```

**Changes:**
1. `"Loading..."` → `{getRandomLoadingMessage()}` (random friendly message)
2. Added dark mode color support
3. Added color to spinner for brand consistency

---

### Pattern 2: Context-Specific Loading

**File:** `/src/components/catalog/CatalogSearchWidget.tsx` (Line 503)

### BEFORE (Actually already good!):
```tsx
<div className="flex items-center justify-center py-16" role="status" aria-live="polite">
  <div className="flex flex-col items-center gap-3">
    <Loader className="w-8 h-8 text-lsc-orange animate-spin" />
    <p className="text-lsc-dark/70 font-medium">Searching catalog...</p>
  </div>
</div>
```

**Note:** This is a good example! Context-specific message "Searching catalog..." is better than generic "Loading..."

---

### Pattern 3: Button Loading State

**File:** `/src/components/ProgramRegistrationModal.tsx` (Lines 149-153)

### CURRENT (ALREADY GOOD):
```tsx
{mutation.isPending ? (
  <>
    <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
    Joining...
  </>
) : (
  'Join Program'
)}
```

**Note:** Already uses context-specific "Joining..." instead of generic "Loading..."

---

## 7. Card Border Radius - Event Cards

**File:** `/src/components/events/EventCard.tsx`

### BEFORE:
```tsx
<div className="bg-white rounded-lg border border-lsc-border hover:shadow-lg transition-shadow p-4">
  {/* Event content */}
</div>
```

### AFTER:
```tsx
<div className="bg-white rounded-card border border-lsc-border hover:shadow-lg transition-shadow p-4">
  {/* Event content */}
</div>
```

**Change:** `rounded-lg` → `rounded-card` (semantic utility)

---

## 8. Input Border Radius - Form Fields

**File:** `/src/components/EnhancedFormField.tsx`

### BEFORE:
```tsx
<input
  type={type}
  id={id}
  name={name}
  className="w-full px-4 py-2 border border-lsc-border rounded-lg focus:ring-2 focus:ring-lsc-orange"
  {...props}
/>
```

### AFTER:
```tsx
<input
  type={type}
  id={id}
  name={name}
  className="w-full px-4 py-2 border border-lsc-border rounded-input focus:ring-2 focus:ring-lsc-orange"
  {...props}
/>
```

**Change:** `rounded-lg` → `rounded-input` (semantic utility)

---

## 9. Badge Border Radius - Status Badges

**File:** `/src/components/account/StatusIndicators.tsx`

### BEFORE:
```tsx
<span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-lsc-orange/10 text-lsc-orange">
  Active
</span>
```

### AFTER:
```tsx
<span className="inline-flex items-center px-3 py-1 rounded-badge text-xs font-semibold bg-lsc-orange/10 text-lsc-orange dark:text-lsc-orange-light">
  Active
</span>
```

**Changes:**
1. `rounded-full` → `rounded-badge` (semantic utility, but both are same value)
2. Added dark mode support

**Note:** While `rounded-full` and `rounded-badge` are the same value (9999px), using the semantic name makes intent clearer.

---

## 10. Complete Component Example - Before & After

**File:** `/src/components/ProgramCard.tsx`

### BEFORE:
```tsx
<div className="bg-white border border-lsc-border rounded-lg hover:shadow-lg transition-shadow p-6">
  <div className="flex items-start justify-between mb-4">
    <h3 className="text-lg font-serif font-semibold text-lsc-dark">
      {program.name}
    </h3>
    <span className="px-2 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
      {program.status}
    </span>
  </div>

  <p className="text-sm text-lsc-dark/70 mb-4">
    {program.description}
  </p>

  <div className="flex gap-2">
    <button
      onClick={onCancel}
      className="flex-1 px-4 py-2 border border-lsc-border rounded-lg hover:bg-lsc-cream transition-colors"
    >
      Cancel
    </button>
    <button
      onClick={onRegister}
      className="flex-1 px-4 py-2 bg-lsc-orange text-white rounded-2xl hover:bg-lsc-orange/90 transition-colors"
    >
      Join Now
    </button>
  </div>
</div>
```

### AFTER:
```tsx
<div className="bg-white dark:bg-dark-card border border-lsc-border dark:border-earth-700 rounded-card hover:shadow-lg transition-shadow p-6">
  <div className="flex items-start justify-between mb-4">
    <h3 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
      {program.name}
    </h3>
    <span className="px-2 py-1 rounded-badge text-xs font-semibold bg-lsc-orange/10 text-lsc-orange dark:text-lsc-orange-light">
      {program.status}
    </span>
  </div>

  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
    {program.description}
  </p>

  <div className="flex gap-2">
    <button
      onClick={onCancel}
      className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-button-secondary hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors text-lsc-dark dark:text-lsc-cream"
    >
      Maybe later
    </button>
    <button
      onClick={onRegister}
      className="flex-1 px-4 py-2 bg-lsc-orange text-white rounded-button-primary hover:bg-lsc-orange/90 transition-colors"
    >
      Join Now
    </button>
  </div>
</div>
```

**Changes:**
1. Card: `rounded-lg` → `rounded-card`
2. Badge: `bg-amber-100 text-amber-800` → `bg-lsc-orange/10 text-lsc-orange` (brand color)
3. Badge: `rounded-full` → `rounded-badge` (semantic)
4. Cancel button: `rounded-lg` → `rounded-button-secondary`
5. Join button: `rounded-2xl` → `rounded-button-primary`
6. Microcopy: "Cancel" → "Maybe later"
7. Added comprehensive dark mode support throughout

---

## Summary of Changes

### Border Radius:
- **Buttons (primary):** rounded-2xl → rounded-button-primary
- **Buttons (secondary):** rounded-lg/xl → rounded-button-secondary
- **Cards:** rounded-lg → rounded-card
- **Inputs:** rounded-lg → rounded-input
- **Modals:** rounded-2xl → rounded-modal
- **Badges:** rounded-full → rounded-badge

### Colors:
- **Non-alert amber:** bg-amber-* → bg-lsc-orange/10 or bg-lsc-orange
- **Keep amber for:** Warnings, alerts, system messages
- **Add dark mode:** All color tokens

### Microcopy:
- **Form editing:** "Cancel" → "Keep editing" / "Go back"
- **Registration:** "Cancel" → "Maybe later" / "Not now"
- **Confirmation:** "Cancel" → Context-specific (see CONFIRM_MESSAGES)
- **Loading:** "Loading..." → getRandomLoadingMessage() or context-specific

### Loading Messages:
- **Generic:** "Loading..." → {getRandomLoadingMessage()}
- **Context-specific:** Use appropriate message from brandMessages.ts
- **Button loading:** Already mostly good, ensure consistency
