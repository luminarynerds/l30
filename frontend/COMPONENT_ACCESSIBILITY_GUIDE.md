<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Component Accessibility Guide

**Document Version:** 1.0
**Last Updated:** February 20, 2026
**Target Audience:** Frontend Developers, Component Designers

---

## Overview

This guide provides accessibility requirements and implementation details for all LSC components. Every component must meet WCAG 2.1 AA standards before merging.

### Quick Checklist for Any Component

Before submitting a PR, verify:

- [ ] All interactive elements are keyboard accessible (Tab, Enter, Space)
- [ ] Focus indicators are visible (3px minimum, 3:1 contrast)
- [ ] ARIA labels/roles are appropriate
- [ ] Color is not the only way to convey information
- [ ] Color contrast is 4.5:1 for normal text
- [ ] Form labels are associated with inputs
- [ ] Error messages are linked to inputs
- [ ] Component works in dark mode
- [ ] Component works in high contrast mode
- [ ] All tests pass: `npm run test:a11y`

---

## Universal Accessibility Standards

These apply to ALL components:

### 1. Keyboard Navigation

**Every interactive element must be reachable via keyboard:**

```tsx
// ✅ Good - Interactive elements are inherently keyboard accessible
<button onClick={handleClick}>Click me</button>
<a href="/page">Link</a>
<input type="text" />

// ❌ Bad - Div is not keyboard accessible
<div onClick={handleClick}>Click me</div>

// ✅ If using div, add keyboard support
<div
  role="button"
  tabIndex={0}
  onClick={handleClick}
  onKeyDown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') handleClick();
  }}
>
  Click me
</div>
```

### 2. Focus Indicators

**All interactive elements must show focus when tabbing:**

```tsx
// ✅ Good - Uses focus-visible
<button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange">
  Button
</button>

// ❌ Bad - No focus indicator
<button className="outline-none">Button</button>

// ❌ Bad - Uses :focus instead of :focus-visible
<button className="focus:ring-2">Button</button>
```

**Focus Ring Requirements:**
- Minimum 3px thickness
- 3:1 contrast with background
- Visible on light backgrounds
- Visible on dark backgrounds
- 2px gap from element

### 3. ARIA Labels

**Every element needs a label screen readers can announce:**

```tsx
// ✅ Good - Visual label + ARIA
<label htmlFor="email">Email:</label>
<input id="email" type="email" />

// ✅ Good - Icon button with label
<button aria-label="Close menu">
  <XIcon />
</button>

// ✅ Good - Complex label
<h2 id="modal-title">Confirm Action</h2>
<div role="dialog" aria-labelledby="modal-title">
  ...
</div>

// ❌ Bad - No label
<input type="text" />

// ❌ Bad - Label doesn't match input
<label htmlFor="first-name">Last name:</label>
<input id="email" />
```

### 4. Color Contrast

**All text must have 4.5:1 contrast ratio:**

```tsx
// ✅ Good - Dark text on light background (high contrast)
<div className="text-gray-900 bg-white">Dark text</div>

// ✅ Good - Light text on dark background
<div className="text-white bg-gray-900">Light text</div>

// ❌ Bad - Low contrast
<div className="text-gray-500 bg-white">Gray text</div>
// Contrast ratio: ~2.5:1 (fails)

// ✅ Verify with tools
// WebAIM Contrast Checker: https://webaim.org/resources/contrastchecker/
```

### 5. Color Independence

**Information must not be conveyed by color alone:**

```tsx
// ❌ Bad - Only color shows status
<div className={isValid ? "text-green-500" : "text-red-500"}>
  {isValid ? "Valid" : "Invalid"}
</div>

// ✅ Good - Color + icon/text
<div className={isValid ? "text-green-500" : "text-red-500"}>
  {isValid ? "✓ Valid" : "✗ Invalid"}
</div>

// ✅ Better - Text + icon
<span className="flex items-center gap-2">
  {isValid ? <CheckIcon /> : <XIcon />}
  {isValid ? "Valid" : "Invalid"}
</span>
```

---

## Component-Specific Accessibility

### Buttons

**Files:** `src/components/ui/Button.tsx`

**Requirements:**
- [ ] Keyboard accessible (Tab, Enter, Space)
- [ ] Focus indicator visible
- [ ] Clear button text (not just icon)
- [ ] Disabled state is visually distinct
- [ ] Loading state is announced

**Implementation:**

```tsx
interface ButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  aria-label?: string;  // Required for icon-only buttons
}

export function Button({
  children,
  onClick,
  disabled = false,
  loading = false,
  'aria-label': ariaLabel,
}: ButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      aria-label={ariaLabel}
      aria-busy={loading}
      className={`
        px-4 py-2 rounded-lg
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange
        disabled:opacity-50 disabled:cursor-not-allowed
      `}
    >
      {loading ? '...' : children}
    </button>
  )
}
```

**Icon-Only Buttons:**

```tsx
// ❌ Bad - No label
<button>
  <CloseIcon />
</button>

// ✅ Good - Has aria-label
<button aria-label="Close dialog">
  <CloseIcon />
</button>
```

---

### Forms

**Files:** `src/components/ui/FormComponents.tsx`

**Text Input Requirements:**
- [ ] Label associated with input via htmlFor
- [ ] Error message linked via aria-describedby
- [ ] Required indicator visible
- [ ] Help text included if needed
- [ ] Placeholder is not a substitute for label

**Implementation:**

```tsx
interface FormFieldProps {
  id: string;
  label: string;
  type?: string;
  required?: boolean;
  error?: string;
  help?: string;
  value: string;
  onChange: (value: string) => void;
}

export function FormField({
  id,
  label,
  type = 'text',
  required = false,
  error,
  help,
  value,
  onChange,
}: FormFieldProps) {
  const errorId = error ? `${id}-error` : undefined;
  const helpId = help ? `${id}-help` : undefined;
  const describedBy = [errorId, helpId].filter(Boolean).join(' ');

  return (
    <div>
      <label htmlFor={id} className="block font-medium">
        {label}
        {required && <span aria-label="required">*</span>}
      </label>

      {help && (
        <p id={helpId} className="text-sm text-gray-600">
          {help}
        </p>
      )}

      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={describedBy}
        aria-invalid={!!error}
        className={`
          w-full px-4 py-2 rounded-lg border
          focus:outline-none focus:ring-2 focus:ring-lsc-orange
          ${error ? 'border-red-500' : 'border-gray-300'}
        `}
      />

      {error && (
        <p id={errorId} className="text-red-600 text-sm mt-1" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
```

**Checkboxes:**

```tsx
// ❌ Bad - No label
<input type="checkbox" />

// ✅ Good - Has label
<label>
  <input type="checkbox" />
  I agree to terms
</label>

// ✅ Good - Separate label
<div>
  <input id="terms" type="checkbox" />
  <label htmlFor="terms">I agree to terms</label>
</div>
```

**Select Dropdowns:**

```tsx
// ✅ Good - Labeled select
<label htmlFor="country">Country:</label>
<select id="country" value={country} onChange={handleChange}>
  <option value="">Choose a country</option>
  <option value="us">United States</option>
  <option value="ca">Canada</option>
</select>
```

---

### Links

**Files:** `src/components/ui/Links.tsx`

**Requirements:**
- [ ] Descriptive link text (not "click here")
- [ ] Focus indicator visible
- [ ] External links indicated (optional but recommended)
- [ ] Keyboard accessible

**Implementation:**

```tsx
interface LinkProps {
  href: string;
  children: React.ReactNode;
  external?: boolean;
}

export function Link({ href, children, external = false }: LinkProps) {
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className={`
        text-lsc-orange underline
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange
        hover:text-lsc-orange-dark
      `}
    >
      {children}
      {external && <span aria-label="opens in new window"> ↗</span>}
    </a>
  )
}
```

**Link Text Guidelines:**

```tsx
// ❌ Bad - Non-descriptive
<a href="/page">Click here</a>

// ❌ Bad - Too generic
<a href="/docs">Read more</a>

// ✅ Good - Descriptive
<a href="/about">Learn more about our mission</a>

// ✅ Good - Context from surrounding text
<p>
  Our library offers free programming courses.{' '}
  <a href="/courses">Explore available courses</a>.
</p>
```

---

### Modals / Dialogs

**Files:** `src/components/ui/Modal.tsx`

**Requirements:**
- [ ] Focus trap (Tab only cycles within modal)
- [ ] Escape key closes modal
- [ ] Initial focus set to first interactive element
- [ ] Focus restored when closed
- [ ] aria-modal="true"
- [ ] aria-labelledby or aria-label set
- [ ] Proper role="dialog"

**Implementation:**

```tsx
import { useFocusTrap } from '@/hooks/useFocusTrap'

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export function Modal({ isOpen, onClose, title, children }: ModalProps) {
  const focusTrapRef = useFocusTrap({
    isActive: isOpen,
    initialFocus: true,
    restoreFocus: true,
    onEscape: onClose,
  })

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
      <div
        ref={focusTrapRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={`
          bg-white rounded-lg p-6 max-w-md
          focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lsc-orange
        `}
      >
        <h2 id="modal-title" className="text-xl font-bold mb-4">
          {title}
        </h2>

        {children}

        <button
          onClick={onClose}
          className="mt-4 px-4 py-2 bg-lsc-orange text-white rounded-lg focus-visible:ring-2"
        >
          Close
        </button>
      </div>
    </div>
  )
}
```

---

### Dropdowns / Menus

**Files:** `src/components/NavDropdown.tsx`

**Requirements:**
- [ ] Keyboard navigation (arrow keys, Home/End, Enter/Space)
- [ ] Escape closes menu
- [ ] Focus returns to trigger
- [ ] aria-expanded indicates open/closed
- [ ] Menu items have proper roles

**Implementation:**

```tsx
interface DropdownProps {
  trigger: React.ReactNode;
  items: DropdownItem[];
  onSelect: (item: DropdownItem) => void;
}

export function Dropdown({ trigger, items, onSelect }: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [focusIndex, setFocusIndex] = useState(0);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setFocusIndex((i) => Math.min(i + 1, items.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setFocusIndex((i) => Math.max(i - 1, 0));
        break;
      case 'Home':
        e.preventDefault();
        setFocusIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setFocusIndex(items.length - 1);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        onSelect(items[focusIndex]);
        setIsOpen(false);
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        break;
    }
  };

  return (
    <div className="relative">
      <button
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="focus-visible:ring-2"
      >
        {trigger}
      </button>

      {isOpen && (
        <div
          role="menu"
          onKeyDown={handleKeyDown}
          className="absolute bg-white border rounded-lg shadow-lg"
        >
          {items.map((item, index) => (
            <button
              key={item.id}
              role="menuitem"
              onClick={() => {
                onSelect(item);
                setIsOpen(false);
              }}
              className={`
                w-full text-left px-4 py-2
                ${
                  index === focusIndex
                    ? 'bg-lsc-orange bg-opacity-10'
                    : ''
                }
              `}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
```

---

### Cards

**Files:** `src/components/ui/Cards.tsx`

**Requirements:**
- [ ] If clickable, must be keyboard accessible
- [ ] Focus indicator visible
- [ ] Heading hierarchy proper
- [ ] Image alt text if present

**Implementation:**

```tsx
// ❌ Bad - Card div is not keyboard accessible
<div onClick={() => navigate('/item')}>
  <h3>Item Title</h3>
  <p>Item description</p>
</div>

// ✅ Good - Link-based card
<a href="/item" className="block p-6 rounded-lg focus-visible:ring-2">
  <h3 className="font-bold">Item Title</h3>
  <p>Item description</p>
</a>

// ✅ Good - Keyboard-accessible div
<div
  role="button"
  tabIndex={0}
  onClick={() => navigate('/item')}
  onKeyDown={(e) => {
    if (e.key === 'Enter') navigate('/item');
  }}
  className="p-6 rounded-lg focus-visible:ring-2 cursor-pointer"
>
  <h3 className="font-bold">Item Title</h3>
  <p>Item description</p>
</div>
```

---

### Lists

**Files:** `src/components/lists/`

**Requirements:**
- [ ] Use semantic `<ul>` or `<ol>` elements
- [ ] Roving tabindex pattern for arrow key navigation (if interactive)
- [ ] Items are keyboard accessible
- [ ] Focus indicator visible

**Implementation:**

```tsx
import { useRovingTabindex } from '@/hooks/useKeyboardNavigation'

interface ListProps {
  items: ListItem[];
  onSelect: (item: ListItem) => void;
}

export function List({ items, onSelect }: ListProps) {
  const { getItemProps, handleKeyDown } = useRovingTabindex({
    length: items.length,
    orientation: 'vertical',
  })

  return (
    <ul role="listbox" onKeyDown={handleKeyDown}>
      {items.map((item, index) => (
        <li key={item.id} {...getItemProps(index)}>
          <button
            onClick={() => onSelect(item)}
            className="w-full text-left p-4 focus-visible:ring-2"
          >
            {item.label}
          </button>
        </li>
      ))}
    </ul>
  )
}
```

---

### Tables

**Files:** `src/components/tables/`

**Requirements:**
- [ ] Proper table structure (thead, tbody, tfoot)
- [ ] Header cells are `<th>` with scope
- [ ] Caption or title provided
- [ ] Sortable headers are keyboard accessible
- [ ] Data cells properly associated with headers

**Implementation:**

```tsx
interface TableProps {
  caption: string;
  headers: string[];
  rows: string[][];
}

export function Table({ caption, headers, rows }: TableProps) {
  return (
    <table className="w-full border-collapse">
      <caption className="text-left font-bold mb-4">{caption}</caption>

      <thead>
        <tr>
          {headers.map((header) => (
            <th
              key={header}
              scope="col"
              className="text-left p-3 border-b-2 font-bold"
            >
              {header}
            </th>
          ))}
        </tr>
      </thead>

      <tbody>
        {rows.map((row, rowIndex) => (
          <tr key={rowIndex}>
            {row.map((cell, cellIndex) => (
              <td
                key={cellIndex}
                headers={headers[cellIndex]}
                className="p-3 border-b"
              >
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
```

---

## Dark Mode Support

**All components must work in dark mode:**

```tsx
// ✅ Good - Dark mode aware
<div className="text-gray-900 dark:text-white bg-white dark:bg-gray-900">
  Content
</div>

// ❌ Bad - Doesn't work in dark mode
<div className="text-gray-900 bg-white">
  Content (hard to read in dark mode)
</div>

// ✅ Verify with:
// 1. Toggle dark mode in accessibility settings
// 2. Check Windows High Contrast mode
// 3. Run: npm run test:a11y
```

---

## Testing Components for Accessibility

### Unit Tests

```bash
# Run all accessibility tests
npm run test:a11y

# Run specific test file
npm run test:a11y -- Button

# Watch mode
npm run test:a11y -- --watch Button
```

### E2E Tests

```bash
# Run keyboard navigation E2E tests
npm run test:e2e -- e2e/keyboard-navigation.spec.ts

# Run in headed mode to see browser
npm run test:e2e:headed -- e2e/keyboard-navigation.spec.ts

# Run specific test
npm run test:e2e -- -g "Button keyboard navigation"
```

### Manual Testing

```
1. Keyboard only (no mouse)
   - Tab through all interactive elements
   - Verify focus indicators visible
   - Try arrow keys in lists/dropdowns
   - Try Escape in modals

2. Screen reader (NVDA, VoiceOver)
   - Start screen reader
   - Navigate page with arrow keys
   - Verify all elements announced
   - Check labels make sense

3. Dark mode
   - Enable dark mode
   - Check contrast ratios
   - Verify focus indicators visible
   - Check colors are not only info source

4. High contrast (Windows)
   - Enable High Contrast mode
   - Check all borders visible
   - Check focus indicators prominent
   - Check no information lost
```

---

## Common Mistakes to Avoid

| Mistake | Why Bad | Fix |
|---------|-----------|-----|
| `<div onClick>` | Not keyboard accessible | Use `<button>` or add keyboard handler |
| No `aria-label` | Icon buttons unclear | Add `aria-label="description"` |
| Low color contrast | Hard to read | Increase contrast to 4.5:1 |
| `placeholder="Label"` | Not real label | Add `<label>` element |
| Keyboard trap | Can't escape element | Ensure Escape key works |
| Missing `alt=""` | Images redundant | Add descriptive alt text |
| No focus indicator | Can't see where you are | Add `focus-visible:ring` |
| Wrong heading level | Structure confusing | Use h1, h2, h3 in order |
| Color-only info | Color blind can't see | Add icon or text |
| No error association | Unclear what failed | Link error to input with aria-describedby |

---

## Accessibility Hooks

**Pre-built hooks to help:**

```bash
# Keyboard navigation
import { useFocusTrap } from '@/hooks/useFocusTrap'
import { useKeyboardNavigation } from '@/hooks/useKeyboardNavigation'

# Accessibility settings
import { useAccessibility } from '@/features/accessibility'

# Screen reader announcements
import { useAnnouncement } from '@/hooks/useAnnouncement'
```

---

## Resources

### WCAG Guidelines
- [WCAG 2.1 Quick Reference](https://www.w3.org/WAI/WCAG21/quickref/)
- [Understanding WCAG](https://www.w3.org/WAI/WCAG21/Understanding/)
- [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/)

### Tools
- [axe DevTools](https://www.deque.com/axe/devtools/) - Browser extension
- [WAVE](https://wave.webaim.org/) - Web accessibility evaluation
- [Lighthouse](https://developers.google.com/web/tools/lighthouse) - Chrome DevTools
- [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)

### Documentation
- [Keyboard Navigation Guide](./KEYBOARD_NAVIGATION.md)
- [Focus State Design Guidelines](./FOCUS_STATE_DESIGN_GUIDELINES.md)
- [Accessibility Testing Checklist](./ACCESSIBILITY_TESTING_CHECKLIST.md)
- [CI/CD Documentation](./docs/ACCESSIBILITY_CI_CD.md)

---

## Checklist Before PR

```markdown
- [ ] All interactive elements are keyboard accessible
- [ ] Focus indicators are visible (3px minimum)
- [ ] ARIA labels are appropriate
- [ ] Color contrast is 4.5:1+ (or 3:1 for large text)
- [ ] Form labels are associated with inputs
- [ ] Error messages are linked to inputs
- [ ] Component works in dark mode
- [ ] Component works in high contrast mode
- [ ] No keyboard traps exist
- [ ] Tests pass: npm run test:a11y
- [ ] Storybook story is updated
- [ ] Manual keyboard testing done
- [ ] Reviewed by accessibility team
```

---

## Questions or Issues?

1. Check this guide first
2. Review WCAG guidelines
3. Ask in team Slack
4. Create GitHub issue with `accessibility` label

---

**Document Version:** 1.0
**Last Updated:** February 20, 2026
**Maintained By:** Accessibility Team
