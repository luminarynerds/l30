# Local Accessibility Testing Guide

**Complete guide for testing accessibility before committing code.**

---

## Table of Contents
1. [Quick Start](#quick-start)
2. [Automated Testing](#automated-testing)
3. [Keyboard Navigation Testing](#keyboard-navigation-testing)
4. [Screen Reader Testing](#screen-reader-testing)
5. [Visual Testing](#visual-testing)
6. [Lighthouse Audit](#lighthouse-audit)
7. [Browser DevTools](#browser-devtools)
8. [Troubleshooting](#troubleshooting)

---

## Quick Start

**5-minute accessibility check before commit:**

```bash
# 1. Run automated tests
npm run test:a11y

# 2. Build to catch warnings
npm run build

# 3. Manual checklist (5 minutes)
# [ ] Tab through page - focus visible throughout
# [ ] Test Enter/Space on buttons
# [ ] Test Escape on modals
# [ ] Check image alt text in inspector
# [ ] Use color picker to verify contrast ratio

# 4. Commit only if all passed
git add .
git commit -m "feat: add accessible component"
```

---

## Automated Testing

### Running Unit Tests with a11y

```bash
# Run all accessibility tests
npm run test:a11y

# Run specific test file
npm run test:a11y -- Button.test.tsx

# Run with coverage
npm run test:a11y -- --coverage

# Watch mode (auto-rerun on changes)
npm run test:a11y -- --watch
```

**What it checks:**
- Button text visible
- Form labels present and associated
- Color contrast ratios (4.5:1+ for text)
- Images have alt text
- ARIA attributes valid
- Semantic HTML used
- No accessibility violations found

**Example test output:**
```
PASS src/components/Button.test.tsx
  Button Component
    ✓ should be accessible
    ✓ should have visible text
    ✓ should have focus outline
    ✓ should respond to keyboard

FAIL src/components/Modal.test.tsx
  Modal Component
    ✓ should render
    ✗ should be accessible
      - "Modal" should have a label (aria-labelledby or aria-label)
      - Focus not trapped when modal open
```

### Interpreting Test Failures

**Issue: "color contrast is less than 4.5:1"**

```
Component: Button
Expected: 4.5:1
Actual: 3.2:1
Text: "Submit"
Background: blue-300
```

Solution: Use darker background color
```tsx
// ❌ Too light
<button className="bg-blue-300">Submit</button>

// ✅ Better contrast
<button className="bg-blue-600">Submit</button>
```

**Issue: "Form input must have an associated label"**

```
Component: Input
Found: <input type="email" placeholder="Email" />
Missing: <label> element with matching id
```

Solution: Add label
```tsx
// ❌ Missing label
<input type="email" placeholder="Email" />

// ✅ Proper label
<label htmlFor="email-input">Email</label>
<input id="email-input" type="email" />
```

**Issue: "Image element must have alt attribute"**

```
Component: ProductImage
Found: <img src="/product.png" />
Missing: alt attribute
```

Solution: Add meaningful alt text
```tsx
// ❌ Missing alt
<img src="/product.png" />

// ✅ Good alt text
<img src="/product.png" alt="Blue wireless headphones" />
```

### Running E2E Tests

```bash
# Run end-to-end tests
npm run test:e2e

# Run specific test
npm run test:e2e -- --spec "cypress/e2e/accessibility.cy.ts"

# Run in headed mode (see browser)
npm run test:e2e -- --headed

# Run single test file
npm run test:e2e -- --grep "keyboard navigation"
```

---

## Keyboard Navigation Testing

**No mouse required - test with keyboard only**

### Setup

```bash
# Start dev server
npm run dev

# Open in browser
# http://localhost:3000
```

### Tab Navigation Test

**Step 1: Clear all selections**
```
Click address bar
Ctrl+L (focus address bar)
```

**Step 2: Tab through entire page**
```
Tab     → Focus moves to first interactive element
Tab     → Focus moves to next element
Shift+Tab → Focus moves backward
```

**Checklist:**
- [ ] Focus visible (outline or ring) on every element
- [ ] Focus moves left-to-right, top-to-bottom
- [ ] No elements are skipped
- [ ] No focus gets stuck (except in modals)
- [ ] All buttons/links/inputs are reachable

**What to look for:**

```
✅ Good:
Button → Input → Link → Button → (wraps to Button at top)

❌ Bad:
Button → (jumps to bottom) → Link → (missing Input) → Button
```

### Button/Link Activation

**Test Enter key:**
```
1. Tab until focused on button
2. Press Enter
3. Verify button activates
```

**Test Space key:**
```
1. Tab until focused on button
2. Press Space
3. Verify button activates (may need to refresh page)
```

**Test Links:**
```
1. Tab until focused on link
2. Press Enter
3. Verify page navigates
4. Space should scroll (not navigate link)
```

### Modal Keyboard Test

**Test Escape to close:**
```
1. Click button to open modal
2. Press Escape
3. Verify modal closes
4. Verify focus returns to button
```

**Test Tab trap:**
```
1. Open modal
2. Press Tab repeatedly
3. Focus should stay within modal
4. Never escape to page behind
```

**Test focus restoration:**
```
1. Click button to open modal
2. Close modal (Escape or Close button)
3. Verify focus returns to button
4. Next Tab moves to next element (not first)
```

### Dropdown Menu Keyboard Test

```
1. Tab to dropdown button
2. Press ArrowDown or Enter to open
3. ArrowUp/Down navigate options
4. Enter selects option
5. Escape closes menu
6. Focus returns to button
```

### Form Keyboard Test

```
1. Tab to first input
2. Type some text
3. Tab to next input (form should not submit)
4. Shift+Tab to go back
5. In last field, press Enter (may submit if form)
6. On textarea, Tab should move to next field (not add indent)
```

### Common Issues Found

**Issue: Focus invisible on button**
```
Symptom: Press Tab, but can't see where focus is
Solution: Check for outline:none in CSS
```

**Issue: Tab order wrong**
```
Symptom: Tab order is: Button1 → Button3 → Button2
Solution: Remove explicit tabIndex, rely on source order
```

**Issue: Focus trapped outside modal**
```
Symptom: Can Tab out of modal to page behind
Solution: Wrap modal in FocusTrap component
```

**Issue: Can't close modal with Escape**
```
Symptom: Escape key doesn't close modal
Solution: Add onKeyDown handler or use AccessibleModal
```

---

## Screen Reader Testing

### Windows - NVDA (Free)

#### Installation
1. Download from [https://www.nvaccess.org/download/](https://www.nvaccess.org/download/)
2. Install (or use portable version)
3. Start NVDA (Ctrl+Alt+N or shortcut)

#### Basic Navigation
```
Ctrl+Home     → Go to top of page
Ctrl+End      → Go to bottom
Down Arrow    → Read next line
Up Arrow      → Read previous line
Tab           → Jump to next focusable element
H             → Jump to next heading
B             → Jump to next button
L             → Jump to next link
T             → Jump to next table
```

#### Test Checklist
- [ ] Page title announced
- [ ] Headings announced with level (h1, h2, h3)
- [ ] All text content readable
- [ ] Images have alt text announced
- [ ] Buttons have descriptive labels
- [ ] Links have descriptive text (not "click here")
- [ ] Form labels announced
- [ ] Form errors announced
- [ ] Modals announced as dialogs

#### Example Testing Session
```
1. Start NVDA
2. Tab to main content
   NVDA announces: "Heading level 1, Create New Project"
   ✅ Good - heading announced
3. Tab to button
   NVDA announces: "Save Changes, button"
   ✅ Good - button label clear
4. Tab to form input
   NVDA announces: "Email, edit text, required"
   ✅ Good - label, type, and required state announced
5. Focus on image
   NVDA announces: "Image, user avatar"
   ✅ Good - alt text announced
```

### Mac - VoiceOver (Built-in)

#### Enable/Disable
```
Cmd + Fn + F5  → Toggle VoiceOver
```

#### Basic Navigation
```
Ctrl+Option+Right Arrow  → Next item
Ctrl+Option+Left Arrow   → Previous item
Ctrl+Option+Up Arrow     → Move up one level
Ctrl+Option+Down Arrow   → Move down one level
Ctrl+Option+Space        → Activate button/element
```

#### Test Similar Checklist as NVDA

### Browser - Accessibility Inspector (Easiest)

**Chrome DevTools:**
1. Open DevTools (F12 or Cmd+Shift+I)
2. Click "Accessibility" tab
3. Review accessibility tree
4. Check for warnings

**Firefox DevTools:**
1. Open DevTools (F12 or Cmd+Shift+I)
2. Click "Accessibility" tab
3. Check accessibility panel

**What to look for:**
- All content is in the tree
- Text matches visible labels
- ARIA attributes are valid
- No redundant ARIA
- No missing labels

---

## Visual Testing

### Color Contrast Checking

#### Using Chrome DevTools

```
1. Open DevTools (F12)
2. Right-click element
3. Inspect
4. Look for color in Styles
5. Click color swatch
6. Check contrast ratio shown
```

**Expected ratios:**
- Normal text: 4.5:1 or higher
- Large text (18pt+): 3:1 or higher
- UI components: 3:1 or higher

#### Using Online Tools

[WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)
- Enter foreground color
- Enter background color
- Shows pass/fail for AA and AAA

### Zoom Testing

#### Zoom to 200%
```
Chrome/Firefox:
Ctrl+Plus   → Zoom in
Ctrl+0      → Reset
Ctrl+Minus  → Zoom out
```

**Checklist at 200% zoom:**
- [ ] Text remains readable
- [ ] No horizontal scrolling
- [ ] Buttons still clickable
- [ ] Layout doesn't break
- [ ] Images visible (not cut off)
- [ ] Form inputs accessible

### Color Blindness Simulation

#### Chrome Extension
1. Install "Color Blindness Simulator" extension
2. Click extension icon in toolbar
3. Choose: Deuteranopia (red-blind), Protanopia (green-blind), Tritanopia (blue-blind)

**What to check:**
- Information conveyed by color still visible
- Icons visible with different color schemes
- Buttons distinguishable (not color only)
- Status indicators show icon + text (not color alone)

### High Contrast Mode (Windows)

```
1. Right-click desktop
2. Select "Display settings"
3. Scroll down: "Contrast themes"
4. Select high contrast theme
5. Reopen browser
```

**Check:**
- Text still readable
- Buttons still visible
- No hidden content due to CSS
- Focus visible

### Dark Mode Testing

If your app supports dark mode:

```
1. Open DevTools
2. Click three dots menu
3. Rendering → Emulate CSS media feature prefers-color-scheme
4. Select "dark" or "light"
5. Verify contrast in both modes
```

---

## Lighthouse Audit

### Running Lighthouse

**Chrome:**
1. Open DevTools (F12)
2. Click "Lighthouse" tab
3. Select "Accessibility"
4. Click "Analyze page load"

**Result:**
```
Accessibility Score: 92/100

Issues:
- Image elements do not have [alt] attributes (1)
- Button has no accessible name (1)
- Elements with visible text labels do not have matching accessible names (1)

Passed Audits:
✓ Background and foreground colors have a sufficient contrast ratio
✓ Form elements have associated labels
✓ Buttons and links have an accessible name
✓ Page has a valid viewport tag
```

### Interpreting Results

**Red flags:**
- Score below 90
- Critical issues (images without alt, missing labels)
- Multiple issues of same type

**Acceptable:**
- Score 90+
- Only minor suggestions
- No critical issues

---

## Browser DevTools Accessibility Inspector

### Chrome DevTools Accessibility Tab

```
1. Open DevTools (F12)
2. Click "Accessibility" tab (may be under >>)
3. Expand accessibility tree
4. Click element
5. Review:
   - Name: How element is announced
   - Role: What type of element (button, link, etc.)
   - Attributes: ARIA, required, invalid, etc.
```

**Example good tree:**
```
document "About Us"
  main "Main Content"
    heading "Contact Form" (h1)
    form "Contact Form"
      label "Email" (associated to input)
      textbox "Email" (required)
      button "Submit"
```

**Example bad tree:**
```
document
  div
    h1 (not marked as heading in tree)
    div
      div (unlabeled button-like element)
      div (no associated label)
```

### Firefox DevTools Accessibility Inspector

Similar to Chrome:
1. Open DevTools (F12)
2. Click "Accessibility" tab
3. Inspect element
4. Review name, role, properties

---

## Complete Pre-Commit Checklist

Before committing code, run through this:

```bash
# 1. Run automated tests
npm run test:a11y          # ✅ All tests pass

# 2. Build check
npm run build              # ✅ No build warnings

# 3. Open in browser
npm run dev

# 4. Manual testing (15 minutes)

# Keyboard navigation (3 minutes)
# [ ] Tab through page
# [ ] Focus always visible
# [ ] Enter/Space activate buttons
# [ ] Escape closes modals
# [ ] Arrow keys work in dropdowns

# Visual testing (3 minutes)
# [ ] Zoom to 200% - still readable
# [ ] High contrast mode works
# [ ] Color blindness mode - info still clear
# [ ] Focus ring has good contrast

# Form testing (3 minutes)
# [ ] Labels visible and associated
# [ ] Required fields marked
# [ ] Errors announced immediately
# [ ] Tab order is logical

# Images (3 minutes)
# [ ] All images have alt text
# [ ] Alt text is descriptive
# [ ] Decorative images have alt=""

# 5. Screen reader spot check (3 minutes)
# [ ] At least 3-5 elements announced correctly
# [ ] Buttons have descriptive labels
# [ ] Images have meaningful alt text

# 6. DevTools checks (1 minute)
# [ ] No console errors/warnings
# [ ] Accessibility inspector shows clean tree
# [ ] No ARIA warnings

# Ready to commit!
git add .
git commit -m "feat: add accessible component"
```

---

## CI/CD Integration

### GitHub Actions

The project has automated a11y testing in CI:

```bash
# This runs automatically on every PR
npm run test:a11y
npm run lint
npm run build
```

**If PR fails a11y tests:**
1. Fix issues locally
2. Run `npm run test:a11y` to verify
3. Push changes
4. CI will re-test automatically

---

## Troubleshooting

### Issue: Tests fail with "jest-axe not found"

```bash
Solution:
npm install --save-dev jest-axe
npm run test:a11y
```

### Issue: Screen reader not reading text

```
Cause: Content hidden from screen readers
Check: Is element hidden with aria-hidden="true"?
Fix: Remove aria-hidden from visible content
```

### Issue: Focus not visible when testing

```
Cause: CSS removes outline or focus ring is too subtle
Check: Element style has outline: none?
Fix: Add focus:ring-2 focus:ring-orange in Tailwind
```

### Issue: Button doesn't activate with keyboard

```
Cause: Custom button implementation missing keyboard handler
Check: Is it a <button> element?
Fix: Use semantic <button>, or add onKeyDown handler
```

### Issue: Modal can't be closed with Escape

```
Cause: No Escape key handler
Check: Modal has onKeyDown handler?
Fix: Use AccessibleModal component or add:
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [])
```

### Issue: "Cannot find element in accessibility tree"

```
Cause: Element is hidden from screen readers or has no semantic role
Check: Is aria-hidden="true" on element?
Check: Does element have proper role/label?
Fix: Remove aria-hidden, add proper ARIA labels
```

---

## Resources

- [WCAG 2.1 Testing Methodology](https://www.w3.org/WAI/test-evaluate/)
- [WebAIM Screen Reader Testing](https://webaim.org/articles/screenreader_testing/)
- [NVDA Documentation](https://www.nvaccess.org/documentation/)
- [VoiceOver User Guide (Mac)](https://www.apple.com/accessibility/voiceover/)
- [Chrome DevTools Accessibility](https://developer.chrome.com/docs/devtools/accessibility/reference/)

---

## Next Steps

After testing locally:
1. Review [ACCESSIBILITY_CODE_REVIEW.md](ACCESSIBILITY_CODE_REVIEW.md) checklist
2. Push to GitHub
3. Ask for accessibility review
4. Respond to reviewer feedback
5. Merge when approved

---

**Last Updated:** 2026-02-02
**Version:** 1.0
**Difficulty:** Beginner-friendly with detailed steps
