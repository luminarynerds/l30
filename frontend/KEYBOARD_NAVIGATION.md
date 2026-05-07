<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Keyboard Navigation Guide

Complete guide to keyboard navigation and shortcuts in the LSC Library application.

## Table of Contents

- [Global Keyboard Shortcuts](#global-keyboard-shortcuts)
- [Navigation Patterns](#navigation-patterns)
- [Component-Specific Shortcuts](#component-specific-shortcuts)
- [Focus Management](#focus-management)
- [Accessibility Standards](#accessibility-standards)
- [Testing Checklist](#testing-checklist)

## Global Keyboard Shortcuts

### Navigation

| Shortcut | Action | Context |
|----------|--------|---------|
| `Tab` | Move to next focusable element | Always |
| `Shift + Tab` | Move to previous focusable element | Always |
| `Enter` | Activate focused element (buttons, links) | Interactive elements |
| `Space` | Activate focused element (buttons, checkboxes) | Buttons, checkboxes |
| `Escape` | Close modal, dropdown, or overlay | Overlays |
| `?` | Show keyboard shortcuts help | Always (not in inputs) |

### Skip Links

| Shortcut | Action |
|----------|--------|
| `Skip to navigation` | Jump to main navigation |
| `Skip to main content` | Jump to main content area |
| `Skip to footer` | Jump to page footer |

**Note:** Skip links are hidden but become visible when focused with keyboard.

### Search and Quick Actions

| Shortcut | Action | Context |
|----------|--------|---------|
| `/` or `Ctrl/Cmd + K` | Focus search field | Global |
| `G then H` | Go to home page | Global |
| `G then B` | Go back | Global |
| `Alt + A` | Toggle accessibility widget | Global |

### Accessibility Features

| Shortcut | Action | Context |
|----------|--------|---------|
| `Alt + T` | Cycle through color themes | Global |
| `Alt + F` | Toggle focus mode | Global |
| `Alt + R` | Toggle reading guide | Global |
| `Alt + V` | Toggle voice control | Global (when enabled) |

### Reading Tools (when active)

| Shortcut | Action |
|----------|--------|
| `↑` / `↓` | Move reading guide up/down |
| `Shift + ↑` / `↓` | Move reading guide faster |
| `+` / `-` | Resize reading mask window |
| `PageUp` / `PageDown` | Move reading guide by page |
| `Home` | Move to top of page |
| `End` | Move to bottom of page |

## Navigation Patterns

### Dropdown Menus

All dropdown menus support full keyboard navigation:

1. **Open:** Press `Enter` or `Space` on trigger button
2. **Navigate:** Use `↑` / `↓` arrow keys to move between items
3. **Select:** Press `Enter` on highlighted item
4. **Close:** Press `Escape` or `Tab` away
5. **Jump to first/last:** Press `Home` / `End`

**Example:** Main navigation dropdowns (Events & Programs, Resources, Account)

### Modal Dialogs

Modal dialogs trap focus and support:

1. **Focus trap:** Tab cycles only within modal
2. **Close:** Press `Escape` to close (if dismissible)
3. **Initial focus:** First interactive element or designated element
4. **Restore focus:** Returns to trigger element when closed

**Example:** Confirm dialogs, event registration modals, login/register modals

### Lists and Grids

Lists and grids use **roving tabindex** pattern:

1. **Tab to list:** Tab brings focus to the currently selected item
2. **Arrow keys:** Navigate between items
   - `↑` / `↓` for vertical lists
   - `←` / `→` for horizontal lists
   - All arrows for grids
3. **Home / End:** Jump to first/last item
4. **Enter / Space:** Activate item

**Example:** Book carousels, event grids, search results

### Tables

Data tables support keyboard navigation:

1. **Tab through:** Tab moves to next cell or interactive element
2. **Arrow keys:** Navigate between cells (when implemented)
3. **Home / End:** Jump to first/last cell in row
4. **Enter:** Activate row action

### Forms

Form fields follow standard keyboard behavior:

1. **Tab:** Move between fields
2. **Enter:** Submit form (when on submit button)
3. **Space:** Toggle checkboxes/radio buttons
4. **Arrow keys:** Navigate radio button groups
5. **Escape:** Clear autocomplete suggestions

## Component-Specific Shortcuts

### Catalog Search

| Shortcut | Action |
|----------|--------|
| `↑` / `↓` | Navigate autocomplete suggestions |
| `Enter` | Select suggestion or submit search |
| `Escape` | Close autocomplete |

### Event Calendar

| Shortcut | Action |
|----------|--------|
| `←` / `→` | Navigate to previous/next month |
| `↑` / `↓` / `←` / `→` | Navigate between days (in calendar view) |
| `Enter` / `Space` | Select focused day |
| `Escape` | Close calendar picker |

### Book Carousel

| Shortcut | Action |
|----------|--------|
| `←` / `→` | Navigate to previous/next book |
| `Tab` | Move to next carousel |
| `Enter` | View book details |

### Notifications Dropdown

| Shortcut | Action |
|----------|--------|
| `↑` / `↓` | Navigate between notifications |
| `Enter` | Open notification |
| `Delete` / `Backspace` | Dismiss notification (when focused) |

## Focus Management

### Focus Indicators

All interactive elements show a **visible focus indicator** when navigated with keyboard:

- **Default:** 2px gap + 3px orange ring
- **Strong:** 3px gap + 4px orange ring (for important actions)
- **Inset:** Inside border (for compact buttons)

**WCAG 2.2 Compliance:**
- Minimum 3px thickness (SC 2.4.11)
- 3:1 contrast ratio with background (SC 2.4.11)
- Focus never obscured by sticky elements (SC 2.4.12)

### Focus Order

Focus order follows visual layout (left to right, top to bottom):

1. Skip links (hidden, visible on focus)
2. Header/navigation
3. Main content
4. Sidebar (if present)
5. Footer

### Focus Restoration

When closing modals, dropdowns, or overlays, focus returns to the element that triggered them.

**Example:**
1. Click "Register for Event" button → Button is focused
2. Modal opens → Focus moves to modal
3. Close modal → Focus returns to "Register for Event" button

## Accessibility Standards

### WCAG 2.2 Compliance

All keyboard navigation implements WCAG 2.2 Level AA standards:

| Criterion | Level | Implementation |
|-----------|-------|----------------|
| 2.1.1 Keyboard | A | All functionality available via keyboard |
| 2.1.2 No Keyboard Trap | A | Focus can always exit components |
| 2.4.3 Focus Order | A | Logical, predictable tab order |
| 2.4.7 Focus Visible | AA | Clear visual focus indicators |
| 2.4.11 Focus Appearance (Minimum) | AA | 3px minimum, 3:1 contrast |
| 2.4.12 Focus Not Obscured (Minimum) | AA | Scroll margin ensures visibility |
| 2.5.8 Target Size (Minimum) | AA | 24x24px minimum touch targets |

### Screen Reader Support

All interactive elements include:
- Proper ARIA labels (`aria-label`, `aria-labelledby`)
- Role attributes (`role="button"`, `role="dialog"`, etc.)
- State indicators (`aria-expanded`, `aria-selected`, etc.)
- Live regions for dynamic updates (`aria-live`)

## Testing Checklist

### Manual Testing

Test keyboard navigation on all major features:

- [ ] **Tab through entire page** - verify logical order
- [ ] **All interactive elements reachable** via keyboard
- [ ] **No keyboard traps** - can Tab out of all components
- [ ] **Focus indicators visible** on all elements
- [ ] **Modals trap focus** and restore on close
- [ ] **Dropdowns navigable** with arrow keys
- [ ] **Skip links work** and are visible on focus
- [ ] **Form submission** works with Enter key
- [ ] **Escape key closes** overlays and modals
- [ ] **Arrow keys navigate** lists and grids

### Browser Testing

Test in multiple browsers:
- [ ] Chrome
- [ ] Firefox
- [ ] Safari
- [ ] Edge

### Screen Reader Testing

Test with screen readers:
- [ ] NVDA (Windows)
- [ ] JAWS (Windows)
- [ ] VoiceOver (macOS/iOS)
- [ ] TalkBack (Android)

### Automated Testing

Run automated accessibility tests:
```bash
npm run test:a11y
```

Tests include:
- axe-core accessibility checks
- Focus order validation
- ARIA attribute verification
- Color contrast analysis

## Common Issues and Solutions

### Issue: Focus Ring Not Visible

**Solution:** Ensure element has `focus-visible:outline-none` and appropriate `focus-visible:ring-*` classes.

```tsx
// ✅ Good
<button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange">
  Click me
</button>

// ❌ Bad
<button className="outline-none">
  Click me
</button>
```

### Issue: Modal Not Trapping Focus

**Solution:** Use the `useFocusTrap` hook or `FocusTrap` component.

```tsx
import { useFocusTrap } from '@/hooks/useFocusTrap'

function Modal({ isOpen, onClose }) {
  const focusTrapRef = useFocusTrap({
    isActive: isOpen,
    onEscape: onClose,
  })

  if (!isOpen) return null

  return (
    <div ref={focusTrapRef} role="dialog" aria-modal="true">
      {/* Modal content */}
    </div>
  )
}
```

### Issue: Dropdown Doesn't Close with Escape

**Solution:** Use `useEscapeKey` hook or handle in keyDown event.

```tsx
import { useEscapeKey } from '@/hooks/useKeyboardNavigation'

function Dropdown({ isOpen, onClose }) {
  useEscapeKey(onClose, isOpen)

  return (
    // Dropdown content
  )
}
```

### Issue: Tab Order Is Confusing

**Solution:**
1. Check DOM order matches visual order
2. Remove unnecessary `tabIndex` attributes
3. Use `tabIndex={-1}` for elements that shouldn't be in tab order
4. Use roving tabindex pattern for lists/grids

## Resources

### Documentation
- [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/)
- [WCAG 2.2 Guidelines](https://www.w3.org/WAI/WCAG22/quickref/)
- [Focus Visible Specification](https://www.w3.org/TR/selectors-4/#the-focus-visible-pseudo)

### Tools
- [axe DevTools](https://www.deque.com/axe/devtools/) - Browser extension for accessibility testing
- [WAVE](https://wave.webaim.org/) - Web accessibility evaluation tool
- [Lighthouse](https://developers.google.com/web/tools/lighthouse) - Automated audits

### Code Examples
- `/src/hooks/useFocusTrap.ts` - Focus trap implementation
- `/src/hooks/useKeyboardNavigation.ts` - Keyboard navigation utilities
- `/src/utils/focusStyles.ts` - Focus style utilities
- `/src/components/ui/Modal.tsx` - Modal with focus trap example
- `/src/components/NavDropdown.tsx` - Dropdown with keyboard navigation example

## Support

For questions or issues with keyboard navigation:
1. Check this documentation
2. Review component examples in Storybook
3. Run automated accessibility tests
4. Contact the accessibility team

---

**Last Updated:** 2026-02-13
**Version:** 1.0
