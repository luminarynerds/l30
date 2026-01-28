# LSC Library Management System - Frontend Security Analysis Report
## Defensive Security Audit (Owner-Authorized Testing)

**Date:** January 27, 2026
**Scope:** Frontend Codebase (/opt/lsc/frontend/src)
**Focus:** Input Validation, Data Sanitization, XSS Prevention

---

## Executive Summary

The LSC Library Management System frontend demonstrates generally **good security practices** with several strengths:

### Strengths:
- Proper use of DOMPurify for HTML sanitization
- Client-side validation implemented
- Authentication tokens stored in-memory (not localStorage)
- React's default textContent-based rendering (prevents most XSS)
- ARIA and accessibility properly implemented (no bypass vectors)

### Areas of Concern:
- **Medium Severity:** Multiple validation weaknesses where client-side validation is the ONLY protection
- **Low Severity:** localStorage used for non-sensitive preferences without parsing validation
- **Low Severity:** Missing maxLength/length limit on some text inputs
- **Low Severity:** Insufficient validation on URL parameters used in search/filters

---

## FINDINGS DETAIL

### 1. AUTHENTICATION FORMS - Validation Bypass Risk
**File:** `/opt/lsc/frontend/src/pages/LoginPage.tsx`
**File:** `/opt/lsc/frontend/src/pages/RegisterPage.tsx`
**File:** `/opt/lsc/frontend/src/components/AuthModals.tsx`

**Severity:** MEDIUM

**Issue:** Email/Password validation relies ONLY on client-side checks.

**Vulnerable Code Location:** `/opt/lsc/frontend/src/pages/LoginPage.tsx:29-33`
```typescript
const validationResult = validateEmailLogin(formData.email, formData.password)
if (!validationResult.isValid) {
  setError(Object.values(validationResult.errors)[0] || 'Please check your information')
  return
}
```

**Validation Function** (`/opt/lsc/frontend/src/utils/authValidation.ts:125-142`):
```typescript
export function validateEmailLogin(email: string, password: string): { isValid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {}

  const emailValidation = validateEmail(email)
  if (!emailValidation.isValid && emailValidation.error) {
    errors.email = emailValidation.error
  }

  const passwordValidation = validatePassword(password)
  if (!passwordValidation.isValid && passwordValidation.error) {
    errors.password = passwordValidation.error
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}
```

**Problems:**
1. Email regex: `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` allows edge cases
2. Password validation only checks length (min 8) and requires digit - no max length check
3. No trimming of whitespace before validation

**Recommendation:**
- Add maxLength="254" to email input HTML
- Trim whitespace before validation
- Ensure server validates ALL inputs with same rules

---

### 2. REGISTRATION FORM - Name Field Lacks Length Validation
**File:** `/opt/lsc/frontend/src/pages/RegisterPage.tsx:100-138`
**File:** `/opt/lsc/frontend/src/components/AuthModals.tsx:437-470`

**Severity:** MEDIUM

**Issue:** First/Last name fields accept unlimited input length

**Vulnerable Code Location:** `/opt/lsc/frontend/src/pages/RegisterPage.tsx:106-119`
```typescript
<input
  id="first-name"
  type="text"
  required
  autoFocus
  value={formData.first_name}
  onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
  className="..."
  placeholder="Jane"
/>
```

**Problems:**
1. No `maxLength` attribute
2. Validation function (`validateName`) only checks if empty
3. User could paste 100,000+ character name causing database overflow

**Exploit Scenario:**
```javascript
document.getElementById('first-name').value = 'A'.repeat(100000)
document.getElementById('first-name').form.submit()
```

**Recommendation:**
```typescript
maxLength={100}
```

---

### 3. CATALOG SEARCH - No Length Limits on User Input
**File:** `/opt/lsc/frontend/src/pages/CatalogPage.tsx:586-594`

**Severity:** MEDIUM (DoS potential)

**Issue:** Search query field has no maxLength validation

**Vulnerable Code Location:** `/opt/lsc/frontend/src/pages/CatalogPage.tsx:586-594`
```typescript
<input
  ref={searchInputRef}
  type="text"
  value={searchQuery}
  onChange={(e) => setSearchQuery(e.target.value)}
  placeholder="Search by title, author, ISBN..."
  aria-label="Search catalog by title, author, or ISBN"
  className="..."
/>
```

**Problems:**
1. No maxLength or input validation
2. Search can contain 1MB+ of text
3. Creates massive API request causing backend resource exhaustion
4. Network slowdown and client memory issues

**Exploit Scenario:**
```javascript
document.querySelector('input[placeholder="Search by title"]').value = 'A'.repeat(1000000)
```

**Recommendation:**
```typescript
<input
  ref={searchInputRef}
  type="text"
  value={searchQuery}
  onChange={(e) => setSearchQuery(e.target.value.slice(0, 500))}
  placeholder="Search by title, author, ISBN..."
  maxLength={500}
  aria-label="Search catalog by title, author, or ISBN"
  className="..."
/>
```

---

### 4. CATALOG FILTERS - Location Filter No Validation
**File:** `/opt/lsc/frontend/src/pages/CatalogPage.tsx:817-824`

**Severity:** LOW (Combined with search = MEDIUM)

**Issue:** Location filter field accepts any string without validation

**Vulnerable Code Location:** `/opt/lsc/frontend/src/pages/CatalogPage.tsx:817-824`
```typescript
<input
  id="filter-location"
  type="text"
  value={filters.location}
  onChange={(e) => setFilters({ ...filters, location: e.target.value })}
  placeholder="e.g., Main Library, Branch..."
  className="..."
/>
```

**Problems:**
1. No maxLength
2. No pattern validation
3. Passed directly to URL params: `?location=<value>`
4. Combined with search field, enables huge filter payloads

**Recommendation:**
```typescript
maxLength={50}
onChange={(e) => {
  const value = e.target.value.slice(0, 50)
  setFilters({ ...filters, location: value })
}}
```

---

### 5. CATALOG - Year Filters Accept Any Number
**File:** `/opt/lsc/frontend/src/pages/CatalogPage.tsx:788-809`

**Severity:** LOW

**Issue:** Year min/max filters are number inputs but no range validation

**Vulnerable Code Location:** `/opt/lsc/frontend/src/pages/CatalogPage.tsx:788-809`
```typescript
<input
  id="filter-year-min"
  type="number"
  value={filters.year_min}
  onChange={(e) => setFilters({ ...filters, year_min: e.target.value })}
  placeholder="e.g., 2020"
  className="..."
/>
```

**Problems:**
1. type="number" allows any integer
2. User can enter: -999999, 999999999
3. Backend may have issues with extreme values

**Recommendation:**
```typescript
<input
  id="filter-year-min"
  type="number"
  value={filters.year_min}
  onChange={(e) => {
    const val = parseInt(e.target.value)
    if (isNaN(val) || val < 1000 || val > new Date().getFullYear() + 5) return
    setFilters({ ...filters, year_min: e.target.value })
  }}
  placeholder="e.g., 2020"
  min="1000"
  max={new Date().getFullYear() + 5}
  className="..."
/>
```

---

### 6. CATALOGING FORM - Multiple Input Fields No Length Limits
**File:** `/opt/lsc/frontend/src/components/StaffCatalogingForm.tsx`

**Severity:** MEDIUM

**Issue:** Form fields for cataloging items lack maxLength validation

**Vulnerable Fields:**
- Title (Line 116): No maxLength
- Author (Line 180): No maxLength
- ISBN (Line 194): No maxLength
- Description (Line 235): textarea unlimited
- Barcode (Line 274): No maxLength
- Subjects (Line 289): No maxLength

**Recommendation:**
```typescript
// Title
<input type="text" name="title" maxLength={255} ... />

// Author
<input type="text" name="author" maxLength={200} ... />

// ISBN
<input type="text" name="isbn" maxLength={20} pattern="[0-9\-]+" ... />

// Description
<textarea name="description" maxLength={2000} ... />

// Barcode
<input type="text" name="barcode" maxLength={50} ... />

// Subjects
<input type="text" name="subjects" maxLength={500} ... />
```

---

### 7. ADD USER MODAL - Password Field No maxLength
**File:** `/opt/lsc/frontend/src/components/AddUserModal.tsx:53-57`

**Severity:** LOW

**Issue:** Password field lacks maxLength, despite having minLength

**Vulnerable Code:**
```typescript
const validateForm = (): boolean => {
  // ...
  if (!formData.password.trim()) {
    newErrors.password = 'Password is required'
  } else if (formData.password.length < 8) {
    newErrors.password = 'Password must be at least 8 characters'
  }
  // No max check!
}
```

**Recommendation:**
```typescript
if (formData.password.length > 128) {
  newErrors.password = 'Password cannot exceed 128 characters'
}

// HTML
<input type="password" minLength={8} maxLength={128} ... />
```

---

### 8. PHONE NUMBER VALIDATION - Regex Too Permissive
**File:** `/opt/lsc/frontend/src/utils/authValidation.ts:92-105`

**Severity:** LOW

**Issue:** Phone regex allows unusual patterns

**Vulnerable Code:**
```typescript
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

**Problems:**
- Regex: `/^[\d\s\-\+\(\)]{10,}$/` allows `++++++++++`, `----------`, `12345678901234567890`
- No actual pattern validation
- No maximum length

**Recommendation:**
```typescript
export function validatePhone(phone: string): { isValid: boolean; error?: string } {
  if (!phone) {
    return { isValid: true }
  }

  const digitsOnly = phone.replace(/\D/g, '');

  if (digitsOnly.length < 10 || digitsOnly.length > 15) {
    return { isValid: false, error: 'Phone must contain 10-15 digits' }
  }

  const phoneRegex = /^[\d\s\-\+\(\)]{10,20}$/
  if (!phoneRegex.test(phone)) {
    return { isValid: false, error: AUTH_CONFIG.VALIDATION_MESSAGES.PHONE_INVALID }
  }

  return { isValid: true }
}
```

---

### 9. LOCALSTORAGE - Insufficient Validation
**File:** `/opt/lsc/frontend/src/pages/CatalogPage.tsx:371-394`

**Severity:** LOW

**Issue:** localStorage used without parsing validation

**Vulnerable Code:**
```typescript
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

**Mitigating Factor:** Error handling with try-catch is present

**Recommendation:**
```typescript
useEffect(() => {
  try {
    const saved = localStorage.getItem(SEARCH_PREFS_KEY)
    if (saved) {
      const prefs = JSON.parse(saved)

      // Validate structure
      if (typeof prefs !== 'object' || prefs === null) return

      // Validate filters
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

### 10. HTML SANITIZATION - Properly Implemented (POSITIVE)
**File:** `/opt/lsc/frontend/src/components/training/LessonViewer.tsx:18-23, 286, 326, 339`

**Status:** SECURE - No changes needed

**Finding:** Excellent use of DOMPurify with strict configuration

**Code:**
```typescript
const DOMPURIFY_CONFIG = {
  ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'br', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'code', 'pre', 'div', 'span', 'section'],
  ALLOWED_ATTR: ['href', 'target', 'rel', 'class', 'id'],
  KEEP_CONTENT: true
};

<div
  className="text-lsc-dark dark:text-lsc-border"
  dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(getQuickScanContent(), DOMPURIFY_CONFIG) }}
/>
```

**Strengths:**
1. Allowlist approach (only specific tags permitted)
2. Limited attributes (prevents javascript: URLs, event handlers)
3. Consistent application across lesson content
4. KEEP_CONTENT prevents losing text when tags removed

---

### 11. SPECIAL CHARACTERS IN NAME FIELDS - No Validation
**File:** `/opt/lsc/frontend/src/pages/RegisterPage.tsx:106`

**Severity:** LOW

**Issue:** First/Last names accept any Unicode character without validation

**Problems:**
- These all pass validation:
  - `'; DROP TABLE users; --`
  - `<script>alert(1)</script>`
  - `ÙØØØ³Û` (Persian)
  - `` (emoji)

**Note:** React safely escapes these, so XSS risk is low. But unusual names could break display.

**Recommendation:**
```typescript
export function validateName(name: string, fieldName: 'first' | 'last'): { isValid: boolean; error?: string } {
  if (!name || name.trim() === '') {
    const message = fieldName === 'first'
      ? AUTH_CONFIG.VALIDATION_MESSAGES.FIRST_NAME_REQUIRED
      : AUTH_CONFIG.VALIDATION_MESSAGES.LAST_NAME_REQUIRED
    return { isValid: false, error: message }
  }

  if (name.length > 100) {
    return { isValid: false, error: `${fieldName === 'first' ? 'First' : 'Last'} name cannot exceed 100 characters` }
  }

  // Allow international characters but limit symbols
  const nameRegex = /^[a-zA-Z\s\-'.0-9ÃÃÃ©ÃÃ³ÃºÃÃÃ¤Ã«ÃÃ¶ÃÃ¼ÅÃÃ\u4E00-\u9FFF\u3040-\u309F\u0600-\u06FF]+$/
  if (!nameRegex.test(name)) {
    return {
      isValid: false,
      error: 'Name contains invalid characters'
    }
  }

  return { isValid: true }
}
```

---

### 12. KEYBOARD SHORTCUTS - Safe Implementation (POSITIVE)
**File:** `/opt/lsc/frontend/src/pages/CatalogPage.tsx:413-425`

**Status:** SECURE - No changes needed

**Code:**
```typescript
useEffect(() => {
  const handleKeyDown = (e: KeyboardEvent) => {
    // Don't trigger if user is typing in an input
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
      return
    }
    // ... handle keyboard shortcuts
  }

  window.addEventListener('keydown', handleKeyDown)
  return () => window.removeEventListener('keydown', handleKeyDown)
}, [])
```

**Status:** SECURE - Prevents shortcuts from interfering with form input.

---

## SUMMARY TABLE

| Vulnerability | Severity | File | Line | Issue |
|---|---|---|---|---|
| Name Fields No maxLength | MEDIUM | RegisterPage.tsx, AuthModals.tsx | 106, 448 | Unlimited input |
| Search No maxLength | MEDIUM | CatalogPage.tsx | 586 | DoS via huge query |
| Cataloging Form No maxLength | MEDIUM | StaffCatalogingForm.tsx | Multiple | All fields unlimited |
| Location Filter No maxLength | LOW | CatalogPage.tsx | 817 | No length limit |
| Year Filter No Range Check | LOW | CatalogPage.tsx | 788 | Accepts extreme values |
| Password Field No maxLength | LOW | AddUserModal.tsx | 53 | No upper limit |
| Phone Regex Too Permissive | LOW | authValidation.ts | 99 | Accepts invalid patterns |
| localStorage No Validation | LOW | CatalogPage.tsx | 373 | No struct validation |
| Names Accept Any Character | LOW | RegisterPage.tsx | 106 | No charset limits |
| HTML Sanitization | SECURE | LessonViewer.tsx | 286 | Proper DOMPurify use |
| Keyboard Shortcuts | SECURE | CatalogPage.tsx | 416 | Safely implemented |

---

## REMEDIATION PRIORITY

### High Priority (Do Soon):
1. Add maxLength to all text input fields (name, search, location, cataloging)
2. Add number range validation (year filters)
3. Add localStorage structure validation

### Medium Priority:
1. Improve phone number validation
2. Add character set restrictions to name fields (with international support)
3. Add API-level size limits for all requests

### Low Priority:
1. Improve error messages for better UX
2. Add rate limiting hints in UI

---

## IMPLEMENTATION GUIDE

### 1. Create a unified validation utility
```typescript
// utils/inputLimits.ts
export const INPUT_LIMITS = {
  FIRST_NAME_MAX: 100,
  LAST_NAME_MAX: 100,
  EMAIL_MAX: 254,
  PASSWORD_MAX: 128,
  SEARCH_QUERY_MAX: 500,
  LOCATION_MAX: 100,
  TITLE_MAX: 255,
  AUTHOR_MAX: 200,
  DESCRIPTION_MAX: 2000,
  PHONE_MAX: 20,
} as const
```

### 2. Create a sanitization hook
```typescript
// hooks/useInputSanitization.ts
export function useSanitizedInput(initialValue = '', maxLength: number) {
  const [value, setValue] = useState(initialValue.slice(0, maxLength))

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const sanitized = e.target.value
      .slice(0, maxLength)
      .trim()
    setValue(sanitized)
  }

  return { value, handleChange }
}
```

### 3. Add to all text inputs
```typescript
<input
  type="text"
  maxLength={INPUT_LIMITS.FIRST_NAME_MAX}
  value={firstName}
  onChange={handleFirstNameChange}
  aria-invalid={!!errors.firstName}
  aria-describedby={errors.firstName ? 'first-name-error' : undefined}
/>
```

### 4. Server-side validation (CRITICAL)
Backend MUST validate independently:
- All maxLength values
- All regex patterns
- All required fields
- Rate limiting on API endpoints

**Never trust client validation!**

---

## POSITIVE FINDINGS

1. **React Default Safety:** Use of React component state prevents direct DOM injection
2. **DOMPurify Proper Use:** Lesson viewer correctly sanitizes HTML with strict allowlist
3. **In-Memory Token Storage:** Authentication tokens not stored in localStorage
4. **Error Handling:** Try-catch blocks around localStorage operations
5. **Accessibility:** ARIA attributes properly implemented
6. **No eval() Usage:** No dynamic code execution found
7. **Input Types:** Proper use of HTML input types (email, number, tel, password)
8. **Password Field:** Uses type="password" (hides from screen)

---

## TESTING RECOMMENDATIONS

### Automated Testing:
1. Unit tests for all validation functions
2. Test with edge cases: empty strings, very long strings, special characters
3. Test localStorage corruption scenarios

### Manual Testing:
1. Try pasting 10,000 characters into each form field
2. Test with Unicode names (Chinese, Arabic, emoji)
3. Test with SQL injection payloads in search
4. Test with HTML tags in all inputs

### Load Testing:
1. Send 1MB search query via API
2. Create 1000-character-long catalog entries
3. Test rate limiting

---

## CONCLUSION

The LSC Library Management System frontend shows good security fundamentals with proper use of React's built-in protections and sanitization libraries. However, **input validation needs strengthening** across all user input fields with consistent maxLength enforcement and improved pattern validation.

**Critical Note:** All client-side validation must be duplicated on the server. The frontend validation shown here is user-experience focused, not a security boundary. The system currently relies on backend validation as the true security layer.

**Recommendations are straightforward and low-effort to implement** with significant security improvement.
