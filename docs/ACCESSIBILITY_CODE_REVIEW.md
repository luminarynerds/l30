# Accessibility Code Review Checklist

**Use this checklist when reviewing pull requests to ensure accessibility standards are met.**

---

## Pre-Review: Setup

- [ ] Read the PR description to understand what changed
- [ ] Identify affected components (new, modified, or deleted)
- [ ] Run the code locally and test manually
- [ ] Check for test coverage changes

---

## Automated Checks

- [ ] All tests pass: `npm run test:a11y`
- [ ] No console accessibility warnings
- [ ] No ESLint accessibility rule violations
- [ ] Build succeeds without warnings: `npm run build`

---

## Semantic HTML

- [ ] Uses semantic elements (`<button>`, `<form>`, `<nav>`, `<article>`, etc.)
- [ ] No `<div>` or `<span>` used as interactive elements without proper ARIA
- [ ] Headings (`<h1>` through `<h6>`) are used for structure, not styling
- [ ] Heading hierarchy is correct (no skipping h2 → h4)
- [ ] Tables use `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<td>`
- [ ] Form labels are associated with inputs via `htmlFor` and `id`
- [ ] Lists use `<ul>`, `<ol>`, `<li>` when appropriate
- [ ] Links are `<a>` elements with `href`
- [ ] Buttons are `<button>` elements, not `<a href="#">`

**Guidance:** See [Semantic HTML section in ACCESSIBILITY_GUIDELINES.md](ACCESSIBILITY_GUIDELINES.md#semantic-html)

---

## Keyboard Navigation

### Tab Navigation
- [ ] All interactive elements are reachable by Tab
- [ ] Tab order is logical (left-to-right, top-to-bottom)
- [ ] No focus is trapped outside modals
- [ ] Focus is visible on all interactive elements
- [ ] `tabIndex` is not used on non-interactive elements
- [ ] If `tabIndex` is used, it's only for roving focus patterns
- [ ] `tabIndex` values are 0 or -1 only (no positive values like tabIndex="1")

### Enter and Space
- [ ] Buttons activate with Enter key
- [ ] Buttons activate with Space key
- [ ] Form submits with Enter
- [ ] Checkboxes toggle with Space
- [ ] Radio buttons select with Space

### Escape Key
- [ ] Modals close with Escape
- [ ] Dropdowns collapse with Escape
- [ ] Search/filters cancel with Escape (optional but nice)

### Arrow Keys
- [ ] Dropdown menus: Up/Down navigates
- [ ] Listbox: Up/Down selects
- [ ] Tabs: Left/Right switches tabs
- [ ] Calendar/date picker: Arrow keys navigate dates
- [ ] Grid tables: Arrow keys navigate cells (if interactive)

**Testing Method:**
```
Unplug mouse and test keyboard only:
1. Tab through entire page
2. Use arrow keys on dropdowns/tabs
3. Press Enter/Space on buttons
4. Press Escape on modals
```

**Guidance:** See [Keyboard Support Checklist in ACCESSIBILITY_GUIDELINES.md](ACCESSIBILITY_GUIDELINES.md#keyboard-support-checklist)

---

## ARIA Attributes

- [ ] `aria-label` only used when no visible text exists (icon-only buttons)
- [ ] No redundant ARIA on semantic elements (e.g., `<button role="button">`)
- [ ] `aria-labelledby` connects to existing element IDs
- [ ] `aria-describedby` provides help text or error messages
- [ ] `aria-required="true"` on required form inputs
- [ ] `aria-invalid="true"` when form input has error
- [ ] `aria-expanded` on collapsible elements
- [ ] `aria-selected` on listbox/tab options
- [ ] `aria-live` on dynamically updated content
- [ ] `role="alert"` on error messages
- [ ] `role="status"` on loading/success messages
- [ ] `role="dialog"` and `aria-modal="true"` on modals
- [ ] Custom interactive components have appropriate `role` attributes
- [ ] `aria-hidden="true"` only on decorative/redundant elements

**Test Method:**
```bash
# Check ARIA in DevTools
1. Open DevTools Accessibility tab
2. Inspect element
3. Review exposed ARIA in tree
4. Verify makes sense for screen reader user
```

**Guidance:** See [ARIA Usage Guide in ACCESSIBILITY_GUIDELINES.md](ACCESSIBILITY_GUIDELINES.md#aria-usage-guide)

---

## Color and Contrast

- [ ] Text contrast is at least 4.5:1 (AA standard)
- [ ] Large text (18pt+) contrast is at least 3:1
- [ ] UI components and graphical elements have 3:1 contrast
- [ ] Information is not conveyed by color alone
- [ ] Icon + text (not icon only) to convey status
- [ ] Success/Error/Warning shown by icon + text + color
- [ ] High contrast mode is supported (no hidden content due to CSS)

**Testing Method:**
```
Use Chrome DevTools:
1. Inspect element
2. Click color in DevTools
3. Check contrast ratio shown
4. Must be ≥ 4.5:1 for normal text

Or use WebAIM Contrast Checker:
https://webaim.org/resources/contrastchecker/
```

**Guidance:** See [Color Contrast Requirements in ACCESSIBILITY_GUIDELINES.md](ACCESSIBILITY_GUIDELINES.md#color-contrast-requirements)

---

## Images and Alt Text

- [ ] All images have `alt` attribute
- [ ] Alt text describes the image content (not "image of...")
- [ ] Chart/graph alt text includes data or key insight
- [ ] Decorative images have `alt=""` and `aria-hidden="true"`
- [ ] Image maps have `<area>` elements with alt text
- [ ] Icon fonts/emojis are labeled if meaningful
- [ ] No text embedded in images (or alternative provided)

**Examples:**
```tsx
// ✅ Good descriptive alt
<img alt="User account settings page with email and password fields" src="/settings.png" />

// ❌ Bad: Not descriptive
<img alt="Screenshot" src="/settings.png" />

// ✅ Good: Decorative
<img alt="" aria-hidden="true" src="/decorative-line.png" />

// ❌ Bad: Content image with empty alt
<img alt="" src="/important-chart.png" />
```

**Guidance:** See [Image Alt Text Guidelines in ACCESSIBILITY_GUIDELINES.md](ACCESSIBILITY_GUIDELINES.md#image-alt-text-guidelines)

---

## Form Accessibility

- [ ] All form inputs have associated `<label>` elements
- [ ] Labels use `htmlFor` matching input `id`
- [ ] Required fields are marked with `required` and `aria-required`
- [ ] Form errors displayed with `role="alert"`
- [ ] Error messages linked to inputs with `aria-describedby`
- [ ] Help text provided with `aria-describedby`
- [ ] Form validation happens on blur and submit
- [ ] Error messages are specific (not "Invalid form")
- [ ] Form is accessible without JavaScript
- [ ] Password fields can be toggled to show/hide (with accessible toggle)
- [ ] File inputs have accessible labels and file type hints
- [ ] Date inputs have `min`/`max` and `aria-describedby` with format info

**Guidance:** See [Accessible Form Component in ACCESSIBILITY_GUIDELINES.md](ACCESSIBILITY_GUIDELINES.md#3-accessible-form-component)

---

## Focus Management

- [ ] Focus indicator is always visible
- [ ] Focus has sufficient contrast (2:1 minimum)
- [ ] Focus outline is not removed (no `outline: none`)
- [ ] Focus outline is not too thin (min 2px)
- [ ] Focus ring has 2px offset (for visibility)
- [ ] Skip links exist for keyboard users
- [ ] Focus management is logical on page load
- [ ] Focus is restored when modals close
- [ ] Focus is managed in single-page app navigation

**Implementation:**
```tsx
// ✅ Always show focus
button:focus-visible {
  outline: 2px solid #ff6600;
  outline-offset: 2px;
}

// With Tailwind
<button className="focus:ring-2 focus:ring-lsc-orange focus:outline-none">
  Click me
</button>
```

**Guidance:** See [Focus Management in ACCESSIBILITY_GUIDELINES.md](ACCESSIBILITY_GUIDELINES.md#focus-management)

---

## Buttons

- [ ] All buttons use `<button>` element (not `<div>` with `onClick`)
- [ ] Button text is visible and descriptive
- [ ] Icon-only buttons have `aria-label`
- [ ] Buttons have visible focus indicator
- [ ] Buttons work with Enter and Space keys
- [ ] Button disabled state is clear visually and in ARIA
- [ ] No buttons are hidden from screen readers unless redundant

```tsx
// ✅ Good: Semantic button with descriptive text
<button onClick={handleDelete} className="focus:ring-2 focus:ring-orange">
  Delete Item
</button>

// ✅ Good: Icon button with aria-label
<button aria-label="Close menu" onClick={handleClose}>×</button>

// ❌ Bad: Div as button
<div onClick={handleDelete} role="button">Delete</div>
```

**Guidance:** See [Accessible Button Component in ACCESSIBILITY_GUIDELINES.md](ACCESSIBILITY_GUIDELINES.md#1-accessible-button-component)

---

## Links

- [ ] Links are `<a>` elements with `href`
- [ ] Link text is descriptive (not "Click here" or "Read more")
- [ ] Links have visible focus indicator
- [ ] Links can be activated with Enter key
- [ ] External links have visual indicator (icon, new window warning)
- [ ] If opening new window, use `target="_blank" rel="noopener noreferrer"`
- [ ] Links don't look like buttons and buttons don't look like links

```tsx
// ✅ Good: Descriptive link text
<a href="/blog/accessibility">Read about accessibility best practices</a>

// ❌ Bad: Non-descriptive link text
<a href="/blog/accessibility">Click here</a>

// ✅ Good: External link warning
<a href="https://example.com" target="_blank" rel="noopener noreferrer">
  External site (opens in new window)
</a>
```

---

## Modals and Dialogs

- [ ] Modal uses `AccessibleModal` component (project standard)
- [ ] Modal has `role="dialog"` and `aria-modal="true"`
- [ ] Modal has descriptive title with `aria-labelledby`
- [ ] Modal description with `aria-describedby`
- [ ] Focus is trapped within modal (Tab doesn't escape)
- [ ] Escape key closes modal
- [ ] Focus returns to trigger button when closed
- [ ] Modal has appropriate z-index over content
- [ ] Modal has visible close button
- [ ] Modal overlay (backdrop) is present and clickable to close
- [ ] No other page content is accessible while modal is open

**Implementation:**
```tsx
// ✅ Use AccessibleModal component
import { AccessibleModal } from '@/components/AccessibleModal'

<AccessibleModal
  isOpen={isOpen}
  onClose={onClose}
  title="Confirm Action"
>
  {/* Modal content */}
</AccessibleModal>
```

**Guidance:** See [Accessible Modal Component in ACCESSIBILITY_GUIDELINES.md](ACCESSIBILITY_GUIDELINES.md#2-accessible-modal-component)

---

## Tables

- [ ] Tables have descriptive `aria-label`
- [ ] Column headers use `<th scope="col">`
- [ ] Row headers use `<th scope="row">`
- [ ] Table structure is semantic (`<table>`, `<thead>`, `<tbody>`, `<tfoot>`)
- [ ] Cells are `<td>` not `<div>`
- [ ] Complex tables have caption with `<caption>`
- [ ] No data tables created with divs/CSS grid
- [ ] Action buttons in table have aria-labels

```tsx
// ✅ Good: Semantic table
<table aria-label="User accounts">
  <thead>
    <tr>
      <th scope="col">Name</th>
      <th scope="col">Email</th>
      <th scope="col">Actions</th>
    </tr>
  </thead>
  <tbody>
    {users.map(user => (
      <tr key={user.id}>
        <td>{user.name}</td>
        <td>{user.email}</td>
        <td>
          <button aria-label={`Edit ${user.name}`}>✏️</button>
        </td>
      </tr>
    ))}
  </tbody>
</table>
```

**Guidance:** See [Accessible Table Component in ACCESSIBILITY_GUIDELINES.md](ACCESSIBILITY_GUIDELINES.md#5-accessible-table-component)

---

## Navigation

- [ ] Navigation uses semantic `<nav>` element
- [ ] Multiple navs are distinguished with `aria-label`
- [ ] Navigation links are actual `<a>` elements
- [ ] Current page is marked (e.g., `aria-current="page"`)
- [ ] Mobile menu uses `aria-expanded` on toggle button
- [ ] Mobile menu uses `aria-controls` on toggle button
- [ ] Breadcrumbs use semantic `<nav>` with proper ARIA
- [ ] Skip navigation link is present and functional

```tsx
// ✅ Good: Semantic nav with ARIA
<nav aria-label="Main navigation">
  <ul>
    <li><a href="/about">About</a></li>
    <li><a href="/services" aria-current="page">Services</a></li>
  </ul>
</nav>
```

**Guidance:** See [Accessible Navigation Component in ACCESSIBILITY_GUIDELINES.md](ACCESSIBILITY_GUIDELINES.md#4-accessible-navigation-component)

---

## Dropdowns and Menus

- [ ] Dropdown uses semantic `<button>` for trigger
- [ ] Dropdown button shows open/close state with `aria-expanded`
- [ ] Dropdown button uses `aria-controls` to link to menu
- [ ] Menu uses `role="menu"` or `role="listbox"`
- [ ] Menu items use `role="menuitem"` or `role="option"`
- [ ] Up/Down arrows navigate menu items
- [ ] Enter/Space selects item
- [ ] Escape closes menu
- [ ] Focus moves back to button when menu closes

```tsx
// ✅ Good: Accessible dropdown
<button
  aria-controls="menu"
  aria-expanded={isOpen}
  onClick={() => setIsOpen(!isOpen)}
>
  Menu ▼
</button>
<ul
  id="menu"
  role="menu"
  hidden={!isOpen}
>
  {items.map(item => (
    <li key={item.id} role="menuitem">
      <button onClick={() => handleSelect(item)}>
        {item.name}
      </button>
    </li>
  ))}
</ul>
```

---

## Dynamic Content and Loading States

- [ ] Loading state is announced with `aria-live="polite"` and `role="status"`
- [ ] Content updates are announced to screen readers
- [ ] Skeleton loaders have `aria-hidden="true"` or `role="status"` with announcement
- [ ] Page changes (AJAX) announce what changed
- [ ] Error messages are immediately announced
- [ ] Success messages are announced
- [ ] No information lost when JavaScript disabled

```tsx
// ✅ Good: Announce loading and status
<div role="status" aria-live="polite">
  {isLoading ? 'Loading data...' : 'Ready'}
</div>

// ✅ Good: Announce errors
{error && (
  <p role="alert" aria-live="assertive">
    {error}
  </p>
)}
```

---

## Screen Reader Testing

**Before approving PR, test with at least one screen reader:**

### Windows - NVDA (free)
- [ ] Tested with NVDA
- [ ] All text content is readable
- [ ] All images have meaningful alt text
- [ ] Form labels are associated
- [ ] Buttons/links are clearly labeled
- [ ] Error messages are announced

### Mac - VoiceOver (built-in)
- [ ] Tested with VoiceOver (Cmd + Fn + F5)
- [ ] Same checklist as NVDA

### Browser - Built-in Accessibility Inspector
- [ ] DevTools Accessibility panel shows correct tree
- [ ] No warnings about missing labels
- [ ] No warnings about low contrast
- [ ] No warnings about missing ARIA

---

## Zoom and Responsive

- [ ] Zoom to 200% - layout doesn't break
- [ ] Zoom to 200% - text remains readable
- [ ] Mobile responsive (no horizontal scroll)
- [ ] Touch targets at least 44x44px
- [ ] High contrast mode works (Windows)
- [ ] Dark mode (if applicable) has sufficient contrast

---

## Code Quality

- [ ] No console errors or warnings
- [ ] No accessibility-related console warnings
- [ ] Code is clean and maintainable
- [ ] Comments explain non-obvious ARIA or focus management
- [ ] Tests include accessibility assertions
- [ ] No dependencies removed that provided accessibility

---

## Common Red Flags

Flag these for revision:

- [ ] `onclick` attribute (use `<button>` instead)
- [ ] `outline: none` without focus alternative
- [ ] `role="button"` on `<div>` without keyboard support
- [ ] Image without `alt` attribute
- [ ] Form input without associated label
- [ ] Hardcoded colors without contrast checking
- [ ] Color-only status indicators (needs icon + text)
- [ ] Modal without focus trap
- [ ] Tab order relying on positive `tabIndex` values
- [ ] Content hidden with `aria-hidden` that shouldn't be
- [ ] `aria-label` that just repeats visible text

---

## Review Tips

### For the Reviewer

1. **Test locally first** - Don't just read code
2. **Use DevTools Accessibility Inspector** - Check ARIA tree
3. **Test keyboard only** - Unplug mouse
4. **Test with screen reader** - At least one
5. **Check zoom** - Does 200% work?
6. **Check contrast** - Use color picker tool
7. **Ask questions** - "Why isn't this semantic HTML?"
8. **Be constructive** - Suggest solutions, not just problems

### For the Author

If reviewer asks for accessibility changes:
1. Ask for specific guidance if unclear
2. Refer to [ACCESSIBILITY_GUIDELINES.md](ACCESSIBILITY_GUIDELINES.md) for standards
3. Run tests to verify fix
4. Test locally before resubmitting
5. Add comment with reasoning if complex

---

## Resources for Reviewers

- [ACCESSIBILITY_GUIDELINES.md](ACCESSIBILITY_GUIDELINES.md) - Developer guide
- [WCAG 2.1 Quick Reference](https://www.w3.org/WAI/WCAG21/quickref/)
- [WebAIM Articles](https://webaim.org/articles/)
- [MDN Accessibility](https://developer.mozilla.org/en-US/docs/Web/Accessibility)
- [Chrome DevTools Accessibility](https://developer.chrome.com/docs/devtools/accessibility/reference/)

---

## Approval Criteria

**DO NOT APPROVE** if:
- [ ] Semantic HTML not used where appropriate
- [ ] Keyboard navigation is broken
- [ ] Focus is not visible
- [ ] Contrast is below 4.5:1 for text
- [ ] Images missing alt text
- [ ] Form inputs missing labels
- [ ] Screen reader tests show critical issues
- [ ] Automated tests fail

**APPROVE if:**
- [ ] All automated tests pass
- [ ] Keyboard navigation works
- [ ] Focus is always visible
- [ ] Contrast meets WCAG AA
- [ ] Images have proper alt text
- [ ] Forms are properly labeled
- [ ] Screen reader test successful
- [ ] Code quality is good

---

**Last Updated:** 2026-02-02
**Version:** 1.0
**Used by:** Code Review Process
