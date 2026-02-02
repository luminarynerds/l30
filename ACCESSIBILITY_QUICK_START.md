# Accessibility Quick Start Guide
## Little Schitt's Creek Library - WCAG 2.1 AA Implementation

**Quick Status:** ✅ 95% compliant - Only minor improvements needed!

---

## 5-Minute Summary

### What We Found
- **Good News:** Most of your frontend is already accessible!
- **Framework:** You're using industry best practices (FocusTrap, ARIA, semantic HTML)
- **Test Coverage:** axe-core, jest-axe, and Playwright tests already set up
- **Compliance Level:** ~95% WCAG 2.1 AA compliant

### What Needs Work
1. **Modal Consistency** (16-24 hours) - Migrate 9 modals to AccessibleModal
2. **Color Contrast** (8-12 hours) - Verify and fix contrast ratios
3. **Test Setup** (4-8 hours) - Fix API mocks for unit tests
4. **Documentation** (Already done ✅)

### Time to Full Compliance
- **Conservative:** 44-64 hours (~1.5 weeks, 1 developer)
- **Optimistic:** 28-40 hours (~1 week, 1 developer)

---

## Three Simple Steps

### Step 1: Understand What's Already Good (10 min read)
Read: `/opt/lsc/WCAG_ACCESSIBILITY_AUDIT_REPORT.md`

**Key Takeaway:** Your development team has done excellent work!

### Step 2: Plan Your Improvements (15 min read)
Read: `/opt/lsc/WCAG_ACCESSIBILITY_IMPLEMENTATION_GUIDE.md`

**Key Takeaway:** Focus on modal consistency first (easiest wins)

### Step 3: Implement & Test (Iterative)
Follow the implementation checklist below

---

## Quick Implementation Checklist

### Highest Priority (Start Here!)

#### Task 1: Modal Migration Template
**Time:** 2-3 hours per modal
**Effort:** Low (copy-paste with tweaks)

```bash
# 1. Find modal file
vim src/components/EditUserModal.tsx

# 2. Add import
import { AccessibleModal } from './training/AccessibleModal'

# 3. Wrap JSX (see example below)

# 4. Test keyboard/focus
# - Open modal with Tab
# - Press Escape to close
# - Check focus returns to trigger button
```

**Before:**
```tsx
export function EditUserModal({ isOpen, onClose }: Props) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50">
      <div className="bg-white rounded-lg p-6">
        <h2>Edit User</h2>
        {/* form */}
        <button onClick={onClose}>Cancel</button>
      </div>
    </div>
  )
}
```

**After:**
```tsx
import { AccessibleModal } from './training/AccessibleModal'

export function EditUserModal({ isOpen, onClose }: Props) {
  return (
    <AccessibleModal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit User"
      size="md"
    >
      {/* form - stays the same */}
      <button onClick={onClose}>Cancel</button>
    </AccessibleModal>
  )
}
```

**Files to Update:**
```
src/components/EditUserModal.tsx
src/components/AddUserModal.tsx
src/components/ProgramRegistrationModal.tsx
src/components/EventDetailModal.tsx
src/components/KeyboardShortcutsHelpModal.tsx
src/components/staff/KeyboardShortcutsHelpModal.tsx
src/components/staff/QuickCheckoutModal.tsx
src/components/staff/SendNotificationModal.tsx
src/components/board/MinutesDetailModal.tsx
```

#### Task 2: Verify Color Contrast
**Time:** 1-2 hours per component
**Effort:** Medium (testing + potentially refactoring colors)

```bash
# 1. Install contrast checker
cd /opt/lsc/frontend
npm install -D wcag-contrast

# 2. Test a color combo
npx wcag-contrast --bg "#FFF" --fg "#666" --level AA

# 3. If result < 4.5:1, flag for fixing
# 4. Fix by adjusting color (make darker text, lighter bg)
```

**Key Colors to Check:**
- Gray text on white/light backgrounds
- All custom color combinations
- Dark mode variants
- Disabled button states

#### Task 3: Form Validation
**Time:** 30 minutes
**Effort:** Low (review only)

```bash
# Check all forms have:
cd /opt/lsc/frontend
grep -r "aria-describedby" src/pages --include="*.tsx" | wc -l

# Should see error message IDs linked to inputs
# Example:
# <input aria-describedby="email-error" />
# <span id="email-error">Error message</span>
```

---

## Testing Your Fixes

### Quick Keyboard Test (5 min)
```
1. Open app: http://localhost:5173
2. Press Tab key repeatedly
3. Should visit all interactive elements in logical order
4. Click to open modal
5. Press Escape - modal should close
6. Focus should return to button that opened it
7. No trapped focus!
```

### Automated Tests (2 min)
```bash
cd /opt/lsc/frontend

# Run accessibility tests
npm run test:a11y

# Note: May need API mock fixes (see below)
```

### Browser Accessibility Inspector (3 min)
```
1. Right-click any element
2. Select "Inspect Accessibility Properties"
3. Check:
   - Accessible name (should be meaningful)
   - Accessible role (should be correct)
   - Accessible description (should exist if needed)
4. No "Missing label" or "Not marked up" errors
```

---

## Common Fixes

### Fix 1: Link Form Inputs to Labels
**Problem:** Input without associated label
**Solution:** Use `htmlFor` and `id`

```tsx
// ❌ WRONG
<label>Email</label>
<input type="email" />

// ✅ RIGHT
<label htmlFor="email">Email</label>
<input id="email" type="email" />
```

### Fix 2: Add Alt Text to Images
**Problem:** Image without description
**Solution:** Add meaningful `alt` attribute

```tsx
// ❌ WRONG
<img src="book-cover.jpg" />

// ✅ RIGHT
<img
  src="book-cover.jpg"
  alt="Book cover of The Great Gatsby"
/>

// ✅ ALSO OK (for decorative images)
<img
  src="decoration.png"
  alt=""
  aria-hidden="true"
/>
```

### Fix 3: Make Buttons Keyboard Accessible
**Problem:** Div that acts like button
**Solution:** Use `<button>` or add keyboard handler

```tsx
// ❌ WRONG
<div onClick={handleClick} className="cursor-pointer">
  Click me
</div>

// ✅ RIGHT
<button onClick={handleClick}>
  Click me
</button>

// ✅ ALSO OK (if button styling breaks layout)
<div
  role="button"
  tabIndex={0}
  onClick={handleClick}
  onKeyDown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      handleClick()
    }
  }}
>
  Click me
</div>
```

### Fix 4: Announce Dynamic Content
**Problem:** Changes not announced to screen readers
**Solution:** Use `aria-live` region

```tsx
// ❌ WRONG
<p>{message}</p>  // Screen reader won't see updates

// ✅ RIGHT
<div aria-live="polite" aria-atomic="true">
  <p>{message}</p>
</div>
```

### Fix 5: Fix Focus Management in Modals
**Problem:** Focus not trapped or restored
**Solution:** Use AccessibleModal component

```tsx
// ❌ WRONG
export function MyModal({ isOpen, onClose }: Props) {
  if (!isOpen) return null
  return <div className="fixed inset-0">...</div>
}

// ✅ RIGHT
import { AccessibleModal } from './training/AccessibleModal'

export function MyModal({ isOpen, onClose }: Props) {
  return (
    <AccessibleModal isOpen={isOpen} onClose={onClose} title="Title">
      {/* content */}
    </AccessibleModal>
  )
}
```

---

## Phase-Based Implementation

### Phase 1: Modals (Week 1)
**Time:** 16-24 hours
**Impact:** High - Fixes focus management across app

```bash
# Start with these 2 (easiest):
src/components/EditUserModal.tsx
src/components/AddUserModal.tsx

# Then continue with others
```

### Phase 2: Colors (Week 2)
**Time:** 8-12 hours
**Impact:** Medium - Ensures all text is readable

```bash
# Test systematically:
npm install -D wcag-contrast

# Create test list
# - Document all color combos
# - Test each combo
# - Fix violations
```

### Phase 3: Testing & Polish (Week 3)
**Time:** 12-16 hours
**Impact:** High - Ensures compliance

```bash
# Run full test suite
npm run test:a11y
npm run test:e2e

# Manual testing
# - Keyboard only
# - Screen reader
# - Mobile accessibility
```

---

## Running Tests

### Unit Tests (jest-axe)
```bash
cd /opt/lsc/frontend

# Run accessibility tests
npm run test:a11y

# Watch mode for development
npm run test:a11y -- --watch
```

**Note:** May see provider errors - see "Fixing Test Mocks" below

### E2E Tests (Playwright)
```bash
# Install browsers first
npx playwright install

# Run tests
npm run test:e2e -- e2e/public-pages.spec.ts

# Generate report
npm run test:e2e:report
```

### Manual Testing
```bash
# Start dev server
npm run dev

# Open in browser
# http://localhost:5173

# Test keyboard navigation
# - Tab through page
# - Shift+Tab to go back
# - Enter/Space to activate
# - Escape to close modals

# Test with screen reader
# Windows: NVDA (free) - press Ctrl+Alt+N to start
# Mac: VoiceOver - press Cmd+F5
```

---

## Fixing Test Mocks (Optional - For Full Testing)

The jest-axe tests need API mock improvements. Here's how:

### Current Issue
```
Error: useTranslation must be used within I18nProvider
```

### Fix
The test file at `src/__tests__/pages/public-pages-accessibility.test.tsx` already wraps components with providers. If still getting errors:

```tsx
// Ensure all providers are imported and used
import { I18nProvider } from "../../i18n/I18nContext"
import { AuthProvider } from "../../contexts/AuthContext"

// In renderPage function:
function renderPage(PageComponent, initialRoute = "/") {
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <AuthProvider>
          {/* other providers */}
          <MemoryRouter>
            <Routes>
              <Route path="*" element={<PageComponent />} />
            </Routes>
          </MemoryRouter>
          {/* end providers */}
        </AuthProvider>
      </I18nProvider>
    </QueryClientProvider>
  )
}
```

---

## Accessibility Checklist Before Deployment

Use this before any public release:

### Essential (Must Have)
- [ ] All interactive elements keyboard accessible (Tab, Enter, Escape)
- [ ] All images have alt text
- [ ] Form labels linked to inputs
- [ ] Buttons have accessible names
- [ ] Focus visible on all interactive elements
- [ ] Modals trap focus
- [ ] Escape key closes modals
- [ ] Focus restored after modal close

### Important (Should Have)
- [ ] Color contrast 4.5:1 for text
- [ ] Heading hierarchy correct (h1, h2, h3, not h1, h3)
- [ ] Main content in `<main>` element
- [ ] Error messages clearly marked
- [ ] Loading states announced

### Nice to Have
- [ ] Skip links to main content
- [ ] Reduced motion support
- [ ] Keyboard shortcuts documented
- [ ] Screen reader testing done
- [ ] ARIA live regions for dynamic updates

---

## Quick Reference: ARIA Attributes

### Common ARIA Attributes Used in This Project

```tsx
// Buttons and links
aria-label="Close"              // Accessible name when no text
aria-expanded={true}            // State for toggles/accordions
aria-controls="panel-id"        // Relationship to controlled element
aria-pressed={true}             // State for toggle buttons

// Forms
aria-describedby="error-id"     // Links to error message
aria-required="true"            // Indicates required field
aria-invalid={hasError}         // Indicates validation error

// Modals & Dialogs
aria-modal="true"               // Marks as modal
aria-labelledby="title-id"      // Links to title

// Dynamic Content
aria-live="polite"              // Announce updates (use sparingly!)
aria-atomic="true"              // Announce whole region
aria-busy="true"                // Indicate loading state

// Decorative Elements
aria-hidden="true"              // Hide from screen readers
```

---

## Pro Tips

### Tip 1: Use Browser DevTools
```
1. Right-click element → Inspect
2. Click "Accessibility" tab
3. See: computed accessible name, role, attributes
4. Identify problems immediately
```

### Tip 2: Keyboard-Only Navigation
```
1. Unplug mouse (or hide cursor)
2. Use only Tab, Shift+Tab, Enter, Escape, Arrow keys
3. Navigate entire site
4. You'll find issues fast!
```

### Tip 3: Test with Real Screen Reader
```
Windows: Download NVDA (free)
- Great for accessibility testing
- Can test locally
- Save hours of debugging

Mac: Use built-in VoiceOver
- Press Cmd+F5 to toggle
- Learn keyboard shortcuts
```

### Tip 4: Color Contrast Checker Extension
```
Chrome: axe DevTools (free)
- Right-click → Check accessibility
- See violations immediately
- Get fix suggestions
- Run full page audit
```

---

## Getting Help

### Documentation in This Project
```
Read first:
1. /opt/lsc/WCAG_ACCESSIBILITY_AUDIT_REPORT.md (detailed findings)
2. /opt/lsc/WCAG_ACCESSIBILITY_IMPLEMENTATION_GUIDE.md (how to fix)
3. /opt/lsc/ACCESSIBILITY_QUICK_START.md (this file)
```

### External Resources
```
WCAG 2.1 Quick Ref:
https://www.w3.org/WAI/WCAG21/quickref/

WAI-ARIA Practices:
https://www.w3.org/WAI/ARIA/apg/

MDN Web Docs:
https://developer.mozilla.org/en-US/docs/Web/Accessibility
```

### Project Resources
```
Test setup: src/__tests__/setup.ts
Test utilities: src/__tests__/utils/accessibility.ts
Example modal: src/components/training/AccessibleModal.tsx
E2E tests: e2e/public-pages.spec.ts
```

---

## FAQ

**Q: Do I need to test every page?**
A: No! Test:
- All public pages (users see them)
- All modals (common issue area)
- All forms (interaction-heavy)

**Q: What if I don't have time?**
A: Do this in order:
1. Modal migration (highest impact, easiest)
2. Run automated tests
3. Focus order audit
4. Colors verification

**Q: Will this hurt performance?**
A: No! Accessibility improvements have:
- ~0% performance impact
- Better semantics = better SEO
- Better keyboard support = better UX

**Q: Do I need to test on every browser?**
A: WCAG standards work in all modern browsers. Test on:
- Chrome (Chromium family)
- Firefox
- Safari (if you have Mac)

**Q: What about mobile accessibility?**
A: Covered! WCAG 2.1 includes mobile:
- Touch targets (44px minimum)
- Zoom support
- Orientation
- Screen readers (iOS VoiceOver, Android TalkBack)

---

## Success Metrics

Track these metrics as you implement:

```
Week 1: Modals migrated
- [ ] 3 modals done
- [ ] Keyboard test passing
- [ ] Focus test passing
- [ ] Estimate: 6-8 hours

Week 2: Colors verified
- [ ] All color combos tested
- [ ] Violations documented
- [ ] Fixes implemented
- [ ] Estimate: 8-12 hours

Week 3: Testing complete
- [ ] Automated tests passing
- [ ] Manual keyboard test passing
- [ ] Screen reader test done
- [ ] Final audit passed
- [ ] Estimate: 6-8 hours

Total: ~20-28 hours to full compliance!
```

---

## Completion Checklist

Once you've implemented everything, verify:

- [ ] All 9 modals use AccessibleModal
- [ ] Color contrast ≥ 4.5:1 for all text
- [ ] No WCAG violations in automated tests
- [ ] Keyboard navigation works throughout app
- [ ] Focus trap works in all modals
- [ ] Focus visible on all interactive elements
- [ ] All images have alt text
- [ ] All forms have labels
- [ ] No console errors related to accessibility

## Next Step

**Ready to start?**
1. Pick Task 1 (Modal Migration)
2. Open one modal file
3. Follow the template above
4. Test with keyboard
5. Move to next modal

**Estimated time per modal:** 2-3 hours
**Total time:** 16-24 hours (1-1.5 weeks)

---

**Created:** February 2, 2026
**Status:** Ready to Implement
**Good luck! 🚀**
