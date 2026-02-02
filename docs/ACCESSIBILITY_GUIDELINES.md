# Accessibility Guidelines for Developers

## Table of Contents
1. [Quick Reference](#quick-reference)
2. [Component Accessibility Templates](#component-accessibility-templates)
3. [Do's and Don'ts with Code Examples](#dos-and-donts-with-code-examples)
4. [Keyboard Support Checklist](#keyboard-support-checklist)
5. [ARIA Usage Guide](#aria-usage-guide)
6. [Color Contrast Requirements](#color-contrast-requirements)
7. [Image Alt Text Guidelines](#image-alt-text-guidelines)
8. [Testing Locally Before Commit](#testing-locally-before-commit)
9. [Troubleshooting Common Issues](#troubleshooting-common-issues)

---

## Quick Reference

### Golden Rules
- **Semantic HTML First**: Use `<button>`, `<form>`, `<input>`, `<nav>` - don't create custom elements with `<div>`
- **Keyboard Navigation**: Everything clickable must work with Tab, Enter, Space, and Arrow keys
- **Screen Reader Support**: Use ARIA labels and semantic structure
- **Color Contrast**: 4.5:1 minimum for text, 3:1 for UI components
- **Focus Visible**: Always show where keyboard focus is (outline or ring)

### WCAG 2.1 Level AA - Our Target
- Perceivable: Information must be perceivable to all users
- Operable: Interfaces must be keyboard navigable
- Understandable: Content must be clear and predictable
- Robust: Code must work with assistive technology

---

## Component Accessibility Templates

### 1. Accessible Button Component

```tsx
// ✅ DO: Use semantic button element
<button
  onClick={handleClick}
  className="px-4 py-2 rounded focus:ring-2 focus:ring-lsc-orange focus:outline-none"
  aria-label="Close menu"  // Only if icon-only button
>
  Click me
</button>

// ❌ DON'T: Create custom clickable divs
<div
  onClick={handleClick}
  role="button"  // Fallback, doesn't add keyboard support
>
  Click me
</div>
```

**Accessibility Features:**
- Semantic `<button>` element (implicit keyboard support)
- Clear focus indicator with `focus:ring-2 focus:ring-lsc-orange`
- `aria-label` only for icon-only buttons
- Sufficient touch target size (44x44px minimum)

---

### 2. Accessible Modal Component

```tsx
// ✅ USE: AccessibleModal from project
import { AccessibleModal } from '@/components/AccessibleModal'

function MyModal() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <button onClick={() => setIsOpen(true)}>Open Modal</button>

      <AccessibleModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Confirm Action"
        aria-labelledby="modal-title"
        aria-describedby="modal-description"
      >
        <h2 id="modal-title" className="text-lg font-bold">
          Confirm Action
        </h2>
        <p id="modal-description">
          Are you sure you want to proceed?
        </p>
        <div className="flex gap-2 justify-end">
          <button onClick={() => setIsOpen(false)}>Cancel</button>
          <button onClick={handleConfirm} className="bg-lsc-orange">
            Confirm
          </button>
        </div>
      </AccessibleModal>
    </>
  )
}
```

**AccessibleModal Features:**
- Focus trap (Tab stays within modal)
- Escape key closes modal
- `role="dialog"` and `aria-modal="true"`
- Restores focus to trigger button when closed
- Proper ARIA labels and descriptions

---

### 3. Accessible Form Component

```tsx
// ✅ DO: Properly labeled form inputs
<form onSubmit={handleSubmit}>
  <div className="mb-4">
    <label htmlFor="email" className="block text-sm font-medium">
      Email Address
      <span className="text-red-500 ml-1" aria-label="required">*</span>
    </label>
    <input
      id="email"
      type="email"
      name="email"
      required
      aria-required="true"
      aria-describedby="email-error email-hint"
      onChange={handleChange}
      onBlur={handleBlur}
      className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-lsc-orange"
    />
    <p id="email-hint" className="text-xs text-gray-600 mt-1">
      We'll never share your email.
    </p>
    {errors.email && (
      <p id="email-error" role="alert" className="text-red-600 mt-1">
        {errors.email}
      </p>
    )}
  </div>
</form>

// ❌ DON'T: Placeholder as label
<input type="email" placeholder="Enter your email" />
```

**Accessibility Features:**
- Explicit `<label>` associated with `htmlFor`
- `aria-required` and `aria-invalid` states
- `aria-describedby` links to help text and error messages
- `role="alert"` on error messages for screen readers
- Clear visual focus indicators

---

### 4. Accessible Navigation Component

```tsx
// ✅ DO: Semantic nav with proper landmarks
import { useState } from 'react'

export function Navigation() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <nav aria-label="Main navigation">
      <button
        aria-controls="nav-menu"
        aria-expanded={isOpen}
        className="md:hidden"
      >
        ☰ Menu
      </button>

      <ul
        id="nav-menu"
        hidden={!isOpen}
        className="flex gap-4 md:gap-8 md:hidden"
      >
        <li>
          <a href="/about" onClick={() => setIsOpen(false)}>
            About
          </a>
        </li>
        <li>
          <a href="/services" onClick={() => setIsOpen(false)}>
            Services
          </a>
        </li>
        <li>
          <a href="/contact" onClick={() => setIsOpen(false)}>
            Contact
          </a>
        </li>
      </ul>
    </nav>
  )
}
```

**Accessibility Features:**
- Semantic `<nav>` element
- `aria-label="Main navigation"` to distinguish multiple navs
- Mobile menu toggle with `aria-controls` and `aria-expanded`
- Links, not custom buttons
- Closes menu on link click for keyboard users

---

### 5. Accessible Table Component

```tsx
// ✅ DO: Semantic table with proper headers
<table aria-label="User accounts">
  <thead>
    <tr>
      <th scope="col">Name</th>
      <th scope="col">Email</th>
      <th scope="col">Status</th>
      <th scope="col">Actions</th>
    </tr>
  </thead>
  <tbody>
    {users.map((user) => (
      <tr key={user.id}>
        <td>{user.name}</td>
        <td>{user.email}</td>
        <td>
          <span
            className={`px-2 py-1 rounded ${
              user.status === 'active'
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-800'
            }`}
          >
            {user.status}
          </span>
        </td>
        <td>
          <button aria-label={`Edit ${user.name}`}>✏️</button>
          <button aria-label={`Delete ${user.name}`}>🗑️</button>
        </td>
      </tr>
    ))}
  </tbody>
</table>

// ❌ DON'T: Use divs or lose header context
<div className="grid grid-cols-4">
  {/* Missing semantic table structure */}
</div>
```

**Accessibility Features:**
- Semantic `<table>`, `<thead>`, `<tbody>` structure
- `<th scope="col">` for column headers
- `aria-label` on table and icon buttons
- Status conveyed by color + text, not color alone
- Logical visual hierarchy

---

## Do's and Don'ts with Code Examples

### Semantic HTML

```tsx
// ✅ DO: Use semantic elements
<header>Navigation and logo</header>
<main>Primary content</main>
<nav>Links and menus</nav>
<aside>Sidebar content</aside>
<footer>Copyright and links</footer>
<section>Grouped content with heading</section>
<article>Self-contained content</article>

// ❌ DON'T: Use generic divs for structure
<div className="header">Navigation and logo</div>
<div className="main">Primary content</div>
<div className="nav">Links and menus</div>
```

### Focus Management

```tsx
// ✅ DO: Always show focus
button:focus {
  outline: 2px solid #ff6600;
  outline-offset: 2px;
}

// ✅ DO: Show focus on keyboard navigation
button:focus-visible {
  outline: 2px solid #ff6600;
  outline-offset: 2px;
}

// ❌ DON'T: Remove focus outline
button:focus {
  outline: none;
}

button {
  outline: none; /* Never do this! */
}
```

### Interactive Elements

```tsx
// ✅ DO: Use buttons for actions, links for navigation
<button onClick={handleDelete}>Delete</button>
<a href="/about">Go to About</a>

// ❌ DON'T: Use divs with onClick
<div onClick={handleDelete} role="button">
  Delete
</div>

// ❌ DON'T: Use links for actions
<a href="#" onClick={handleDelete}>
  Delete
</a>
```

### Form Validation

```tsx
// ✅ DO: Announce errors to screen readers
<input
  aria-invalid={hasError}
  aria-describedby={hasError ? 'error-message' : undefined}
/>
{hasError && (
  <p id="error-message" role="alert" className="text-red-600">
    Email is required
  </p>
)}

// ❌ DON'T: Only show error visually
<input style={{ borderColor: hasError ? 'red' : 'gray' }} />
<p className="text-red-600">Email is required</p>
```

### Images

```tsx
// ✅ DO: Always provide meaningful alt text
<img src="/logo.png" alt="Company logo" />
<img src="/chart.png" alt="Sales increased 25% in Q4" />

// ❌ DON'T: Omit alt or use placeholder text
<img src="/logo.png" />
<img src="/chart.png" alt="chart" />

// ✅ DO: Mark decorative images
<img src="/divider.png" alt="" aria-hidden="true" />

// ❌ DON'T: Hide meaningful images
<img src="/icon.png" alt="" aria-hidden="true" />
```

---

## Keyboard Support Checklist

### Required Keys by Component Type

#### Buttons
- [ ] Enter activates button
- [ ] Space activates button
- [ ] Tab navigates to button
- [ ] Shift+Tab navigates backwards
- [ ] Tab order is logical (left-to-right, top-to-bottom)

#### Links
- [ ] Enter follows link
- [ ] Tab navigates to link
- [ ] Shift+Tab navigates backwards
- [ ] Focus visible on the link

#### Dropdowns/Menus
- [ ] Down Arrow opens menu
- [ ] Down/Up Arrow navigates items
- [ ] Enter/Space selects item
- [ ] Escape closes menu
- [ ] Tab moves focus out of menu

#### Modals
- [ ] Tab stays within modal (focus trap)
- [ ] Shift+Tab goes backward within modal
- [ ] Escape closes modal
- [ ] Focus returns to trigger button when closed

#### Form Inputs
- [ ] Tab navigates between fields
- [ ] Shift+Tab goes backward
- [ ] Enter submits form (when appropriate)
- [ ] Arrow keys navigate options (for select-like components)
- [ ] Space toggles checkboxes/radio buttons

#### Tables
- [ ] Tab navigates to actionable cells
- [ ] Arrow keys navigate within sortable headers
- [ ] Enter/Space sorts when on header

---

## ARIA Usage Guide

### When to Use ARIA

Use ARIA **only when** semantic HTML doesn't provide the needed information.

```tsx
// ✅ GOOD: Semantic HTML first
<button onClick={handleClose}>Close</button>  // No ARIA needed

// ⚠️ WHEN NEEDED: ARIA for complex components
<div
  role="listbox"
  aria-label="Select option"
  aria-controls="listbox-popup"
>
  {/* Custom listbox implementation */}
</div>

// ❌ WRONG: ARIA on semantic elements
<button role="button">Close</button>  // Redundant!
```

### Common ARIA Attributes

#### `aria-label`
Provides accessible name for an element.

```tsx
// Icon-only button
<button aria-label="Close menu">×</button>

// Redundant with visible text
<button aria-label="Submit form">Submit</button>  // ❌ Redundant
```

#### `aria-labelledby`
Links element to a heading or label element by ID.

```tsx
<h2 id="modal-title">Confirm Delete</h2>
<div role="dialog" aria-labelledby="modal-title">
  Content here
</div>
```

#### `aria-describedby`
Provides additional description.

```tsx
<input
  aria-describedby="password-hint"
/>
<p id="password-hint">
  At least 8 characters, one uppercase, one number
</p>
```

#### `aria-required`
Indicates required form field.

```tsx
<input
  type="email"
  aria-required="true"
  required
/>
```

#### `aria-invalid`
Indicates form field has error.

```tsx
<input
  aria-invalid={hasError}
  aria-describedby="email-error"
/>
```

#### `aria-expanded`
Shows if collapsed/expandable element is open.

```tsx
<button
  aria-controls="submenu"
  aria-expanded={isOpen}
  onClick={() => setIsOpen(!isOpen)}
>
  Menu
</button>
<ul id="submenu" hidden={!isOpen}>
  {/* Menu items */}
</ul>
```

#### `aria-live`
Announces dynamic content changes.

```tsx
<div aria-live="polite" aria-atomic="true">
  {message && `Success: ${message}`}
</div>

// For loading states
<div role="status" aria-live="polite">
  {isLoading ? 'Loading...' : 'Ready'}
</div>
```

#### `aria-hidden`
Hides element from screen readers (rarely needed).

```tsx
// Decorative only
<span aria-hidden="true">→</span>

// Icon with visible label
<button>
  <span aria-hidden="true">×</span>
  <span className="sr-only">Close</span>
</button>
```

#### `role`
Defines custom interactive components.

```tsx
// Custom listbox
<div role="listbox">
  <div role="option" aria-selected={isSelected}>
    Option 1
  </div>
</div>

// Custom tab interface
<div role="tablist">
  <button role="tab" aria-selected={activeTab === 'tab1'}>
    Tab 1
  </button>
</div>
```

---

## Color Contrast Requirements

### WCAG 2.1 Standards

| Element | Level AA | Level AAA |
|---------|----------|----------|
| Normal Text | 4.5:1 | 7:1 |
| Large Text (18pt+) | 3:1 | 4.5:1 |
| UI Components | 3:1 | 3:1 |
| Graphical Elements | 3:1 | 3:1 |

### Checking Contrast

#### Online Tools
- [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)
- [Colour Contrast Analyser](https://www.tpgi.com/color-contrast-checker/)
- Chrome DevTools (automatic checking)

#### In Code
```tsx
// Use Tailwind utility for accessible colors
<button className="bg-blue-600 text-white">
  {/* Blue 600 on white = 4.5:1 contrast ✅ */}
</button>

<button className="bg-blue-300 text-white">
  {/* Blue 300 on white = 2.3:1 contrast ❌ */}
</button>
```

#### Testing Locally
```bash
# Using Chrome DevTools
1. Inspect element
2. Click computed
3. Look for contrast ratio in color picker
```

### Common Issues

**Gray text on white background:**
```tsx
// ❌ Too light - fails contrast check
<p className="text-gray-400">Light text</p>

// ✅ Better contrast
<p className="text-gray-600">Better text</p>
```

**Color-only distinctions:**
```tsx
// ❌ Red means error, but colorblind users can't see it
<input style={{ borderColor: isError ? 'red' : 'gray' }} />

// ✅ Color + icon + text
<input
  aria-invalid={isError}
  style={{ borderColor: isError ? 'red' : 'gray' }}
/>
{isError && <span className="text-red-600">⚠️ Required field</span>}
```

---

## Image Alt Text Guidelines

### Writing Effective Alt Text

#### Rule: Describe the image, not "image of"

```tsx
// ❌ DON'T
<img alt="image of book" src="/book.jpg" />

// ✅ DO
<img alt="The Great Gatsby book cover" src="/book.jpg" />
```

#### For charts and graphs

```tsx
// ❌ DON'T
<img alt="Chart" src="/chart.png" />

// ✅ DO
<img alt="Sales by quarter: Q1 $50K, Q2 $65K, Q3 $72K, Q4 $88K" src="/chart.png" />
```

#### For screenshots

```tsx
// ❌ DON'T
<img alt="Screenshot" src="/screenshot.png" />

// ✅ DO
<img alt="User registration form showing name, email, and password fields" src="/screenshot.png" />
```

#### For logos

```tsx
// ✅ Context dependent
<img alt="Company logo" src="/logo.png" />  // Standalone
<img alt="" aria-hidden="true" src="/logo.png" />  // In header with link text
```

#### Decorative images (rare)

```tsx
// ✅ Mark as decorative
<img alt="" aria-hidden="true" src="/decorative-line.png" />

// But prefer CSS for decoration
<div className="border-t-2 border-gray-300" aria-hidden="true"></div>
```

### Alt Text Length

- Keep under 125 characters when possible
- Screen readers may truncate longer text
- For complex images, use `<figure>` with `<figcaption>`

```tsx
<figure>
  <img
    src="/complex-chart.png"
    alt="Revenue trend chart 2020-2023"
  />
  <figcaption>
    Revenue growth from $1M to $4M over three years, with
    particular acceleration in Q4 2022 and Q1 2023.
  </figcaption>
</figure>
```

---

## Testing Locally Before Commit

### Automated Testing

#### Run accessibility tests
```bash
# Using jest-axe (built into project)
npm run test:a11y
```

Check test output for issues:
```
FAIL src/components/Button.test.tsx
  ✗ Button should be accessible
    - 'color' contrast is less than 4.5:1
```

#### Run E2E tests
```bash
# Using Playwright/Cypress
npm run test:e2e
```

### Manual Keyboard Testing

Before committing code, test keyboard navigation:

1. **Tab Navigation**
   - [ ] Press Tab repeatedly
   - [ ] Focus should move logically through page
   - [ ] No elements should be skipped
   - [ ] No focus traps (except in modals)

2. **Enter/Space**
   - [ ] All buttons respond to Enter and Space
   - [ ] Links respond to Enter only (Space scrolls page)
   - [ ] Form submits with Enter (but not inside textarea)

3. **Escape Key**
   - [ ] Modals close
   - [ ] Dropdowns collapse
   - [ ] Search cancels

4. **Arrow Keys** (for custom components)
   - [ ] Dropdown menus: Up/Down to navigate
   - [ ] Listbox: Up/Down to select
   - [ ] Tabs: Left/Right to switch tabs
   - [ ] Calendar: Arrow keys to change date

### Screen Reader Testing

#### Browser DevTools Accessibility Inspector

**Chrome:**
1. Open DevTools (F12)
2. Click Accessibility tab
3. Check for warnings and issues

**Firefox:**
1. Open DevTools (F12)
2. Click Accessibility tab
3. Review accessibility tree

#### Local Screen Reader Testing

**Windows - NVDA (free):**
```bash
# Download from https://www.nvaccess.org/download/
# After installation:
# Start NVDA (Ctrl + Alt + N)
# Test with browser
```

**Mac - VoiceOver (built-in):**
```bash
# Enable VoiceOver
Cmd + Fn + F5

# Common commands
Ctrl + Option + Right Arrow  # Next item
Ctrl + Option + Left Arrow   # Previous item
Ctrl + Option + Space        # Activate button
Ctrl + Option + Up/Down      # In table
```

### Visual Testing

1. **Zoom to 200%**
   - Browser Zoom to 200%
   - Text should remain readable
   - Layout shouldn't break

2. **High Contrast Mode** (Windows)
   - Right-click desktop → Display settings
   - Enable High Contrast mode
   - Check for missing information from styling

3. **Color Blindness**
   - Install Color Blindness Simulator extension
   - Test as Deuteranopia, Protanopia, Tritanopia
   - Color should not be only way to convey information

### Before Committing

```bash
# Complete checklist
npm run test:a11y          # ✅ Pass automated tests
npm run lint               # ✅ No ESLint errors
npm run build              # ✅ Build succeeds
git diff HEAD              # ✅ Review changes for a11y

# Manual checklist
# [ ] Tab through entire page - focus visible and logical
# [ ] All buttons/links work with keyboard
# [ ] Modals: Tab trapped, Escape closes
# [ ] Forms: Labels present, errors announced
# [ ] Images: Alt text present and meaningful
# [ ] Color contrast checked (4.5:1+)
# [ ] Screen reader tested (at least one item)
# [ ] Zoom to 200% - still readable
```

---

## Troubleshooting Common Issues

### Focus-Related Issues

**Issue: Focus invisible on button**

Diagnosis:
```tsx
// Check CSS
button:focus {
  outline: none;  // ❌ This hides focus
}
```

Solution:
```tsx
// Always show focus
button:focus {
  outline: 2px solid #ff6600;
  outline-offset: 2px;
}

// Or use Tailwind
<button className="focus:ring-2 focus:ring-lsc-orange focus:outline-none">
  Click me
</button>
```

**Issue: Tab order is wrong**

Diagnosis:
```tsx
// Components rendered in wrong order
<button tabIndex="0">Save</button>
<button tabIndex="0">Cancel</button>  // Should tab here second
<button tabIndex="1">Delete</button>  // But tabs here first
```

Solution:
```tsx
// Remove explicit tabIndex from static elements
// React renders in source order
<button>Save</button>
<button>Cancel</button>
<button>Delete</button>

// Only use tabIndex for dynamic reordering
<button tabIndex={isModalOpen ? 0 : -1}>Outside modal</button>
```

### Button/Link Issues

**Issue: Button text not announced to screen readers**

Diagnosis:
```tsx
// Icon-only button missing label
<button onClick={handleDelete}>🗑️</button>
```

Solution:
```tsx
// Option 1: Add aria-label
<button
  onClick={handleDelete}
  aria-label="Delete item"
>
  🗑️
</button>

// Option 2: Add visible text
<button onClick={handleDelete}>
  🗑️ Delete
</button>

// Option 3: Use sr-only class
<button onClick={handleDelete}>
  <span aria-hidden="true">🗑️</span>
  <span className="sr-only">Delete</span>
</button>
```

**Issue: Link not keyboard accessible**

Diagnosis:
```tsx
// Using div instead of link
<div onClick={() => navigate('/about')}>
  About Us
</div>
```

Solution:
```tsx
// Use semantic link
<a href="/about">About Us</a>

// Or use button if it's an action
<button onClick={handleAction}>Take Action</button>
```

### Form Issues

**Issue: Input label not associated**

Diagnosis:
```tsx
// Label not connected to input
<label>Email</label>
<input type="email" />
```

Solution:
```tsx
// Use htmlFor to connect
<label htmlFor="email-input">Email</label>
<input id="email-input" type="email" />
```

**Issue: Form error not announced**

Diagnosis:
```tsx
// Error shown but not announced
{hasError && <p className="text-red-600">{error}</p>}
```

Solution:
```tsx
// Add role="alert" for immediate announcement
{hasError && (
  <p role="alert" className="text-red-600">
    {error}
  </p>
)}

// Or use aria-invalid + aria-describedby
<input aria-invalid={hasError} aria-describedby="error-msg" />
{hasError && <p id="error-msg">{error}</p>}
```

### Image Issues

**Issue: Alt text not displaying**

Diagnosis:
```tsx
// Missing alt attribute
<img src="/icon.png" />

// Or empty alt
<img src="/icon.png" alt="" />  // ❌ For content image
```

Solution:
```tsx
// Add meaningful alt text
<img src="/icon.png" alt="Save document" />

// Empty alt only for decorative images
<img src="/divider.png" alt="" aria-hidden="true" />
```

### Modal Issues

**Issue: Cannot escape from modal with keyboard**

Diagnosis:
```tsx
// Modal doesn't handle Escape key
<div role="dialog">
  {/* No keyboard handler */}
</div>
```

Solution:
```tsx
// Use AccessibleModal component (recommended)
<AccessibleModal isOpen={isOpen} onClose={onClose}>
  {/* Content */}
</AccessibleModal>

// Or implement Escape handler manually
useEffect(() => {
  const handleEscape = (e) => {
    if (e.key === 'Escape') {
      onClose()
    }
  }
  if (isOpen) {
    document.addEventListener('keydown', handleEscape)
  }
  return () => document.removeEventListener('keydown', handleEscape)
}, [isOpen, onClose])
```

**Issue: Focus trap not working in modal**

Diagnosis:
```tsx
// Focus can escape modal
<div role="dialog">
  <input />
  <button />
  {/* Tab on last button goes outside modal */}
</div>
```

Solution:
```tsx
// Wrap in FocusTrap component
import FocusTrap from 'focus-trap-react'

<FocusTrap>
  <div role="dialog">
    <input />
    <button />
  </div>
</FocusTrap>

// Or use AccessibleModal (includes FocusTrap)
<AccessibleModal isOpen={isOpen} onClose={onClose}>
  {/* FocusTrap included */}
</AccessibleModal>
```

### Screen Reader Issues

**Issue: Screen reader not reading content**

Diagnosis:
```tsx
// Content hidden from screen readers
<div aria-hidden="true">
  Important information
</div>
```

Solution:
```tsx
// Remove aria-hidden for visible content
<div>Important information</div>

// Only use aria-hidden for decorative elements
<span aria-hidden="true">→</span>

// For visually hidden but screenreader-visible, use sr-only
<span className="sr-only">Required field</span>
```

**Issue: Dynamic content not announced**

Diagnosis:
```tsx
// Updated content not announced to screen readers
{message && <p>{message}</p>}
```

Solution:
```tsx
// Use aria-live for dynamic updates
{message && (
  <p role="status" aria-live="polite">
    {message}
  </p>
)}

// Or aria-alert for urgent messages
{error && (
  <p role="alert" aria-live="assertive">
    {error}
  </p>
)}
```

---

## Resources

- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [Web Accessibility by Google](https://www.udacity.com/course/web-accessibility--ud891)
- [MDN Accessibility](https://developer.mozilla.org/en-US/docs/Web/Accessibility)
- [A11y Project Checklist](https://www.a11yproject.com/checklist/)
- [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/)

---

**Last Updated:** 2026-02-02
**Version:** 1.0
**Status:** Active - Used for code review and team training
