# LSC Frontend Security Fixes - Code Examples

## Quick Implementation Guide

---

## FIX 1: Add maxLength to Name Fields

### Before (Vulnerable)
```typescript
// /opt/lsc/frontend/src/pages/RegisterPage.tsx:106-119
<input
  id="first-name"
  type="text"
  required
  autoFocus
  value={formData.first_name}
  onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
  className="w-full px-4 py-3 text-base border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream"
  placeholder="Jane"
/>
```

### After (Secure)
```typescript
// /opt/lsc/frontend/src/pages/RegisterPage.tsx:106-119
<input
  id="first-name"
  type="text"
  required
  autoFocus
  maxLength={100}  // ADD THIS
  value={formData.first_name}
  onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
  className="w-full px-4 py-3 text-base border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream"
  placeholder="Jane"
/>

// ALSO update last-name field the same way
// ALSO update AuthModals.tsx at lines 448 and 465
```

### Validation Update
```typescript
// /opt/lsc/frontend/src/utils/authValidation.ts:110-120
export function validateName(name: string, fieldName: 'first' | 'last'): { isValid: boolean; error?: string } {
  if (!name || name.trim() === '') {
    const message =
      fieldName === 'first'
        ? AUTH_CONFIG.VALIDATION_MESSAGES.FIRST_NAME_REQUIRED
        : AUTH_CONFIG.VALIDATION_MESSAGES.LAST_NAME_REQUIRED
    return { isValid: false, error: message }
  }

  // ADD THIS CHECK:
  if (name.length > 100) {
    return {
      isValid: false,
      error: `${fieldName === 'first' ? 'First' : 'Last'} name cannot exceed 100 characters`
    }
  }

  return { isValid: true }
}
```

---

## FIX 2: Add maxLength to Search Field

### Before (Vulnerable)
```typescript
// /opt/lsc/frontend/src/pages/CatalogPage.tsx:586-594
<input
  ref={searchInputRef}
  type="text"
  value={searchQuery}
  onChange={(e) => setSearchQuery(e.target.value)}
  placeholder="Search by title, author, ISBN..."
  aria-label="Search catalog by title, author, or ISBN"
  className="w-full pl-10 pr-10 py-3 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/60 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
/>
```

### After (Secure)
```typescript
// /opt/lsc/frontend/src/pages/CatalogPage.tsx:586-594
<input
  ref={searchInputRef}
  type="text"
  value={searchQuery}
  onChange={(e) => setSearchQuery(e.target.value.slice(0, 500))}  // Add .slice(0, 500)
  maxLength={500}  // ADD THIS
  placeholder="Search by title, author, ISBN..."
  aria-label="Search catalog by title, author, or ISBN"
  className="w-full pl-10 pr-10 py-3 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/60 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
/>
```

---

## FIX 3: Add maxLength to Location Filter

### Before (Vulnerable)
```typescript
// /opt/lsc/frontend/src/pages/CatalogPage.tsx:817-824
<input
  id="filter-location"
  type="text"
  value={filters.location}
  onChange={(e) => setFilters({ ...filters, location: e.target.value })}
  placeholder="e.g., Main Library, Branch..."
  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
/>
```

### After (Secure)
```typescript
// /opt/lsc/frontend/src/pages/CatalogPage.tsx:817-824
<input
  id="filter-location"
  type="text"
  value={filters.location}
  onChange={(e) => setFilters({ ...filters, location: e.target.value.slice(0, 50) })}  // Add .slice(0, 50)
  maxLength={50}  // ADD THIS
  placeholder="e.g., Main Library, Branch..."
  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
/>
```

---

## FIX 4: Add Range Validation to Year Filters

### Before (Vulnerable)
```typescript
// /opt/lsc/frontend/src/pages/CatalogPage.tsx:788-796
<input
  id="filter-year-min"
  type="number"
  value={filters.year_min}
  onChange={(e) => setFilters({ ...filters, year_min: e.target.value })}
  placeholder="e.g., 2020"
  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
/>
```

### After (Secure)
```typescript
// /opt/lsc/frontend/src/pages/CatalogPage.tsx:788-796
<input
  id="filter-year-min"
  type="number"
  value={filters.year_min}
  onChange={(e) => {
    const val = parseInt(e.target.value)
    const currentYear = new Date().getFullYear()
    if (!isNaN(val) && val >= 1000 && val <= currentYear + 5) {
      setFilters({ ...filters, year_min: e.target.value })
    } else if (e.target.value === '') {
      setFilters({ ...filters, year_min: '' })
    }
  }}
  placeholder="e.g., 2020"
  min="1000"
  max={new Date().getFullYear() + 5}
  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
/>

// ALSO update filter-year-max the same way
```

---

## FIX 5: Add maxLength to Cataloging Form

### Before (Vulnerable)
```typescript
// /opt/lsc/frontend/src/components/StaffCatalogingForm.tsx:116-124 (Title)
<input
  type="text"
  name="title"
  value={formData.title}
  onChange={onChange}
  className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange"
  required
  autoFocus
/>

// Similar issues on Author, ISBN, Barcode, Description, Subjects fields
```

### After (Secure)
```typescript
// /opt/lsc/frontend/src/components/StaffCatalogingForm.tsx:116-124 (Title)
<input
  type="text"
  name="title"
  maxLength={255}  // ADD THIS
  value={formData.title}
  onChange={onChange}
  className="w-full px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange"
  required
  autoFocus
/>

// Author field (Line 180)
<input
  type="text"
  name="author"
  maxLength={200}  // ADD THIS
  value={formData.author}
  onChange={onChange}
  className="..."
/>

// ISBN field (Line 194)
<input
  type="text"
  name="isbn"
  maxLength={20}  // ADD THIS
  pattern="[0-9\-]+"  // OPTIONAL: restrict to numbers and hyphens
  value={formData.isbn}
  onChange={onChange}
  className="..."
  placeholder="978-0-123456-78-9"
/>

// Description field (Line 235)
<textarea
  name="description"
  maxLength={2000}  // ADD THIS
  value={formData.description}
  onChange={onChange}
  rows={3}
  className="..."
  placeholder="Brief description of the item..."
/>

// Barcode field (Line 274)
<input
  type="text"
  name="barcode"
  maxLength={50}  // ADD THIS
  value={formData.barcode}
  onChange={onChange}
  className="..."
  placeholder="123456789"
/>

// Subjects field (Line 289)
<input
  type="text"
  name="subjects"
  maxLength={500}  // ADD THIS
  value={formData.subjects}
  onChange={onChange}
  className="..."
  placeholder="e.g., Fiction, Mystery, Thriller"
/>
```

---

## FIX 6: Add maxLength to Password Field in AddUserModal

### Before (Vulnerable)
```typescript
// /opt/lsc/frontend/src/components/AddUserModal.tsx:53-57 (validation)
if (!formData.password.trim()) {
  newErrors.password = 'Password is required'
} else if (formData.password.length < 8) {
  newErrors.password = 'Password must be at least 8 characters'
}
// No maximum check!
```

### After (Secure)
```typescript
// /opt/lsc/frontend/src/components/AddUserModal.tsx:53-57 (validation)
if (!formData.password.trim()) {
  newErrors.password = 'Password is required'
} else if (formData.password.length < 8) {
  newErrors.password = 'Password must be at least 8 characters'
} else if (formData.password.length > 128) {  // ADD THIS
  newErrors.password = 'Password cannot exceed 128 characters'
}

// ALSO add to HTML input:
// Find the password input in AddUserModal.tsx and add:
<input
  type="password"
  minLength={8}
  maxLength={128}  // ADD THIS
  // ... other props
/>
```

---

## FIX 7: Improve Phone Validation

### Before (Vulnerable)
```typescript
// /opt/lsc/frontend/src/utils/authValidation.ts:92-105
export function validatePhone(phone: string): { isValid: boolean; error?: string } {
  if (!phone) {
    return { isValid: true }
  }

  const phoneRegex = /^[\d\s\-\+\(\)]{10,}$/
  if (!phoneRegex.test(phone)) {
    return { isValid: false, error: AUTH_CONFIG.VALIDATION_MESSAGES.PHONE_INVALID }
  }

  return { isValid: true }
}
```

### After (Secure)
```typescript
// /opt/lsc/frontend/src/utils/authValidation.ts:92-105
export function validatePhone(phone: string): { isValid: boolean; error?: string } {
  if (!phone) {
    return { isValid: true }
  }

  // More strict validation
  const digitsOnly = phone.replace(/\D/g, '');

  // Check digit count (must have 10-15 digits)
  if (digitsOnly.length < 10 || digitsOnly.length > 15) {
    return { isValid: false, error: 'Phone must contain 10-15 digits' }
  }

  // Ensure it looks like a phone number
  const phoneRegex = /^[\d\s\-\+\(\)]{10,20}$/
  if (!phoneRegex.test(phone)) {
    return { isValid: false, error: AUTH_CONFIG.VALIDATION_MESSAGES.PHONE_INVALID }
  }

  return { isValid: true }
}
```

---

## FIX 8: Add localStorage Validation

### Before (Vulnerable)
```typescript
// /opt/lsc/frontend/src/pages/CatalogPage.tsx:371-382
useEffect(() => {
  try {
    const saved = localStorage.getItem(SEARCH_PREFS_KEY)
    if (saved) {
      const prefs = JSON.parse(saved)
      if (prefs.filters) setFilters(prefs.filters)
      if (prefs.simplifiedView !== undefined) setSimplifiedView(prefs.simplifiedView)
    }
  } catch {
    // Ignore errors loading preferences
  }
}, [])
```

### After (Secure)
```typescript
// /opt/lsc/frontend/src/pages/CatalogPage.tsx:371-382
useEffect(() => {
  try {
    const saved = localStorage.getItem(SEARCH_PREFS_KEY)
    if (saved) {
      const prefs = JSON.parse(saved)

      // VALIDATE STRUCTURE
      if (typeof prefs !== 'object' || prefs === null) return

      // VALIDATE FILTERS
      if (prefs.filters && typeof prefs.filters === 'object') {
        const validatedFilters = {
          item_type: typeof prefs.filters.item_type === 'string' ? prefs.filters.item_type : '',
          status: typeof prefs.filters.status === 'string' ? prefs.filters.status : '',
          year_min: typeof prefs.filters.year_min === 'string' ? prefs.filters.year_min : '',
          year_max: typeof prefs.filters.year_max === 'string' ? prefs.filters.year_max : '',
          location: typeof prefs.filters.location === 'string' ? prefs.filters.location.slice(0, 50) : '',
        }
        setFilters(validatedFilters)
      }

      // VALIDATE SIMPLIFIED VIEW
      if (typeof prefs.simplifiedView === 'boolean') {
        setSimplifiedView(prefs.simplifiedView)
      }
    }
  } catch (err) {
    console.error('Error loading search preferences:', err)
    localStorage.removeItem(SEARCH_PREFS_KEY)
  }
}, [])
```

---

## FIX 9: Create Input Limits Configuration File

### Create New File
```typescript
// /opt/lsc/frontend/src/utils/inputLimits.ts
/**
 * Centralized input validation limits
 * Use these constants across the application for consistency
 */

export const INPUT_LIMITS = {
  // Authentication
  FIRST_NAME_MAX: 100,
  LAST_NAME_MAX: 100,
  EMAIL_MAX: 254,
  PASSWORD_MAX: 128,
  PHONE_MAX: 20,

  // Search and Filters
  SEARCH_QUERY_MAX: 500,
  LOCATION_MAX: 50,
  YEAR_MIN: 1000,
  YEAR_MAX: new Date().getFullYear() + 5,

  // Cataloging
  TITLE_MAX: 255,
  AUTHOR_MAX: 200,
  ISBN_MAX: 20,
  DESCRIPTION_MAX: 2000,
  BARCODE_MAX: 50,
  SUBJECTS_MAX: 500,

  // Other
  PUBLISHER_MAX: 200,
  PUBLICATION_YEAR_MAX: 4,
} as const

// Export types for TypeScript
export type InputLimitKey = keyof typeof INPUT_LIMITS
```

### Use in Components
```typescript
// Import in any component that needs validation
import { INPUT_LIMITS } from '@/utils/inputLimits'

// Then use:
<input maxLength={INPUT_LIMITS.FIRST_NAME_MAX} />
<input maxLength={INPUT_LIMITS.SEARCH_QUERY_MAX} />
// etc.
```

---

## Testing the Fixes

### Unit Test Example
```typescript
// /opt/lsc/frontend/src/utils/__tests__/inputLimits.test.ts
import { INPUT_LIMITS } from '../inputLimits'

describe('Input Limits', () => {
  it('should have reasonable maxLength values', () => {
    expect(INPUT_LIMITS.FIRST_NAME_MAX).toBe(100)
    expect(INPUT_LIMITS.SEARCH_QUERY_MAX).toBe(500)
    expect(INPUT_LIMITS.PASSWORD_MAX).toBe(128)
  })
})
```

### Manual Test Checklist
```
[ ] Try pasting 10,000 'A' characters into first name - should stop at 100
[ ] Try pasting huge string into search - should stop at 500
[ ] Try entering year 999999 - should be rejected
[ ] Try entering year -1000 - should be rejected
[ ] Try entering year 2026 - should be accepted
[ ] Try entering phone with 50 digits - should be rejected
[ ] Try entering phone with 12 digits - should be accepted
[ ] Verify localStorage still loads after corrupt edit (should remove key)
```

---

## Rollout Order

1. **Fix 1 & 2:** Name and search fields (high impact, low effort)
2. **Fix 4:** Year filters (prevent range abuse)
3. **Fix 3:** Location filter (combined impact)
4. **Fix 5:** Cataloging form (medium effort)
5. **Fix 6:** Password field (quick add)
6. **Fix 7 & 8:** Phone and localStorage (lower priority)
7. **Fix 9:** Create central configuration (optional but recommended)

---

## Verification Checklist

After implementing all fixes:

- [ ] All maxLength attributes added to text inputs
- [ ] All minLength/maxLength matches in validation functions
- [ ] Year filters have min/max HTML attributes
- [ ] Phone validation improved with digit counting
- [ ] localStorage validation in place
- [ ] Unit tests pass
- [ ] Manual testing complete
- [ ] Backend validation verified (CRITICAL)
- [ ] No regression in UX or functionality
