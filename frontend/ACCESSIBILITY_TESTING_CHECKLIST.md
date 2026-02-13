# Accessibility Testing Checklist

Comprehensive checklist for testing keyboard navigation and focus states.

## Pre-Release Testing Checklist

Use this checklist before deploying any new features or major updates.

### ✅ Keyboard Navigation

#### Global Navigation
- [ ] Tab key moves focus to next interactive element
- [ ] Shift + Tab moves focus to previous interactive element
- [ ] Tab order is logical and follows visual layout
- [ ] Skip links are present and functional
  - [ ] "Skip to navigation" works
  - [ ] "Skip to main content" works
  - [ ] "Skip to footer" works
- [ ] Skip links are visible when focused
- [ ] All pages have skip links

#### Interactive Elements
- [ ] All buttons are keyboard accessible
- [ ] All links are keyboard accessible
- [ ] All form inputs are keyboard accessible
- [ ] All custom controls have keyboard support
- [ ] No keyboard traps exist (can Tab out of everything)
- [ ] Enter key activates buttons and links
- [ ] Space key activates buttons and checkboxes

#### Navigation Components
- [ ] Dropdown menus open with Enter/Space
- [ ] Dropdown items navigable with arrow keys
- [ ] Dropdown closes with Escape
- [ ] Mobile nav works with keyboard
- [ ] Breadcrumbs are keyboard accessible

### ✅ Focus Indicators

#### Visibility
- [ ] All interactive elements have visible focus indicators
- [ ] Focus indicators meet minimum 3px thickness
- [ ] Focus ring has 3:1 contrast ratio with background
- [ ] Focus is visible on light backgrounds
- [ ] Focus is visible on dark backgrounds
- [ ] Focus is visible on colored backgrounds
- [ ] Focus is not hidden by mouse/click events

#### Consistency
- [ ] Focus style is consistent across buttons
- [ ] Focus style is consistent across links
- [ ] Focus style is consistent across form inputs
- [ ] Focus style matches design system
- [ ] Focus offset prevents overlap with element

### ✅ Modal Dialogs

#### Focus Management
- [ ] Modal traps focus when open
- [ ] Tab cycles through modal elements only
- [ ] Focus moves to modal when opened
- [ ] Initial focus on appropriate element (button, input, etc.)
- [ ] Focus returns to trigger element when closed
- [ ] Can't Tab to background content while modal is open

#### Keyboard Controls
- [ ] Escape key closes modal (if dismissible)
- [ ] Enter key on close button closes modal
- [ ] Enter key on form submit works
- [ ] Clicking outside closes modal (if dismissible)

### ✅ Dropdowns & Menus

#### Keyboard Navigation
- [ ] Arrow Down opens dropdown
- [ ] Arrow Up/Down navigates items
- [ ] Home key goes to first item
- [ ] End key goes to last item
- [ ] Enter key selects item
- [ ] Escape key closes dropdown
- [ ] Tab key closes dropdown and moves to next element
- [ ] Type-ahead search works (if applicable)

#### Focus Management
- [ ] Focus indicator visible on trigger button
- [ ] Focus indicator visible on menu items
- [ ] Focus returns to trigger when closed
- [ ] Can navigate with both Tab and Arrow keys appropriately

### ✅ Forms

#### Navigation
- [ ] Tab moves between form fields in logical order
- [ ] Shift + Tab moves backwards through fields
- [ ] Enter key submits form (when appropriate)
- [ ] Radio buttons navigable with arrow keys
- [ ] Checkbox groups navigable with Tab

#### Validation
- [ ] Error messages are keyboard accessible
- [ ] Error messages are announced to screen readers
- [ ] Focus moves to first error on submit
- [ ] Inline validation doesn't break keyboard flow

#### Autocomplete
- [ ] Arrow keys navigate suggestions
- [ ] Enter selects suggestion
- [ ] Escape closes suggestions
- [ ] Tab closes suggestions and moves to next field

### ✅ Lists and Grids

#### Roving Tabindex
- [ ] Tab enters list/grid on current item
- [ ] Arrow keys navigate between items
- [ ] Only one item is in tab order at a time
- [ ] Home/End keys work
- [ ] Focus indicator clearly shows current item

#### Grid Navigation (if applicable)
- [ ] Arrow Up/Down navigates rows
- [ ] Arrow Left/Right navigates columns
- [ ] Home goes to first cell in row
- [ ] End goes to last cell in row
- [ ] Ctrl + Home goes to first cell
- [ ] Ctrl + End goes to last cell

### ✅ Tables

#### Navigation
- [ ] Tab moves to next cell or interactive element
- [ ] Headers are properly associated with cells
- [ ] Sortable headers are keyboard accessible
- [ ] Filterable columns are keyboard accessible

### ✅ Carousels & Sliders

#### Controls
- [ ] Previous/next buttons are keyboard accessible
- [ ] Arrow keys navigate slides (if applicable)
- [ ] Pause/play button is keyboard accessible
- [ ] Tab moves to carousel content
- [ ] Carousel doesn't trap focus

### ✅ Search

#### Functionality
- [ ] Search input is keyboard accessible
- [ ] Slash key (/) focuses search
- [ ] Ctrl/Cmd + K focuses search
- [ ] Enter submits search
- [ ] Escape clears/closes search
- [ ] Autocomplete suggestions are keyboard navigable

### ✅ Tooltips & Popovers

#### Display
- [ ] Tooltip shows on focus (not just hover)
- [ ] Tooltip doesn't block focused element
- [ ] Tooltip content is readable
- [ ] Escape closes tooltip (if dismissible)

### ✅ Notifications

#### Focus Management
- [ ] Toast notifications don't steal focus
- [ ] Notification actions are keyboard accessible
- [ ] Notifications can be dismissed with keyboard
- [ ] Notifications dropdown navigable with keyboard

### ✅ Focus Order

#### Page Structure
- [ ] Header comes before main content
- [ ] Main content comes before sidebar
- [ ] Footer comes last
- [ ] Tab order matches visual layout
- [ ] No unexpected focus jumps

#### Dynamic Content
- [ ] Adding content doesn't break tab order
- [ ] Removing content doesn't create focus traps
- [ ] Lazy-loaded content is properly ordered

### ✅ WCAG 2.2 Compliance

#### Level A
- [ ] 2.1.1 Keyboard - All functionality keyboard accessible
- [ ] 2.1.2 No Keyboard Trap - No focus traps exist
- [ ] 2.4.3 Focus Order - Logical tab order

#### Level AA
- [ ] 2.4.7 Focus Visible - Visible focus indicators
- [ ] 2.4.11 Focus Appearance (Minimum) - 3px minimum, 3:1 contrast
- [ ] 2.4.12 Focus Not Obscured (Minimum) - Focus not hidden by sticky elements
- [ ] 2.5.8 Target Size (Minimum) - 24x24px minimum

### ✅ Browser Testing

Test keyboard navigation in all supported browsers:

- [ ] **Chrome** (latest)
  - [ ] Tab navigation works
  - [ ] Focus indicators visible
  - [ ] Keyboard shortcuts work
- [ ] **Firefox** (latest)
  - [ ] Tab navigation works
  - [ ] Focus indicators visible
  - [ ] Keyboard shortcuts work
- [ ] **Safari** (latest)
  - [ ] Tab navigation works (enable in Preferences > Advanced)
  - [ ] Focus indicators visible
  - [ ] Keyboard shortcuts work
- [ ] **Edge** (latest)
  - [ ] Tab navigation works
  - [ ] Focus indicators visible
  - [ ] Keyboard shortcuts work

### ✅ Screen Reader Testing

Test with popular screen readers:

- [ ] **NVDA** (Windows)
  - [ ] Navigation works
  - [ ] Focus states announced
  - [ ] ARIA labels read correctly
- [ ] **JAWS** (Windows)
  - [ ] Navigation works
  - [ ] Focus states announced
  - [ ] ARIA labels read correctly
- [ ] **VoiceOver** (macOS)
  - [ ] Navigation works
  - [ ] Focus states announced
  - [ ] ARIA labels read correctly

### ✅ Assistive Technology

- [ ] Dragon NaturallySpeaking (voice control)
- [ ] Switch control devices
- [ ] Eye tracking software

### ✅ Automated Testing

Run automated tests:

```bash
npm run test:a11y
npm run test:e2e:keyboard
```

Automated checks:
- [ ] axe-core violations = 0
- [ ] Focus order is logical
- [ ] All interactive elements are focusable
- [ ] No elements with `tabindex > 0`
- [ ] Proper ARIA attributes

### ✅ Visual Inspection

#### Focus Indicators
- [ ] Take screenshots of all component focus states
- [ ] Verify 3px minimum thickness
- [ ] Verify 3:1 contrast ratio
- [ ] Compare against design system

#### Dark Mode
- [ ] Test all focus states in dark mode
- [ ] Focus rings visible on dark backgrounds
- [ ] Contrast ratios maintained

#### High Contrast Mode
- [ ] Test in Windows High Contrast Mode
- [ ] Focus indicators still visible
- [ ] Borders and outlines maintained

### ✅ Mobile/Touch Devices

- [ ] Touch targets minimum 44x44px
- [ ] Focus indicators on external keyboard
- [ ] Virtual keyboard doesn't hide focused inputs
- [ ] Tab order works with external keyboard

## Component-Specific Checklists

### Buttons

- [ ] Keyboard accessible (Tab to focus)
- [ ] Enter/Space activates
- [ ] Visible focus indicator
- [ ] Loading state keyboard accessible
- [ ] Disabled state not focusable

### Links

- [ ] Keyboard accessible (Tab to focus)
- [ ] Enter activates
- [ ] Visible focus indicator
- [ ] href attribute present
- [ ] Link purpose clear from text

### Form Inputs

- [ ] Keyboard accessible (Tab to focus)
- [ ] Associated label
- [ ] Error messages keyboard accessible
- [ ] Clear focus indicator
- [ ] Validation doesn't trap focus

### Modals

- [ ] Focus trap active
- [ ] Initial focus set
- [ ] Escape closes (if dismissible)
- [ ] Focus restored on close
- [ ] Can't reach background with Tab

### Dropdowns

- [ ] Keyboard opens/closes
- [ ] Arrow keys navigate
- [ ] Home/End work
- [ ] Escape closes
- [ ] Focus returns to trigger

## Issue Tracking Template

When you find an issue, document it:

```markdown
### Issue: [Brief Description]

**Component:** [Component name]
**Page:** [Page URL or name]
**Severity:** [Critical / High / Medium / Low]

**Steps to Reproduce:**
1. Navigate to [page]
2. Press Tab to [element]
3. Press [key]

**Expected Behavior:**
[What should happen]

**Actual Behavior:**
[What actually happens]

**Impact:**
[Who is affected and how]

**Suggested Fix:**
[How to fix the issue]

**WCAG Criterion:**
[Which WCAG criterion is violated]
```

## Testing Tools

### Browser Extensions
- [axe DevTools](https://www.deque.com/axe/devtools/)
- [WAVE](https://wave.webaim.org/extension/)
- [Accessibility Insights](https://accessibilityinsights.io/)

### Command Line Tools
```bash
# Run automated accessibility tests
npm run test:a11y

# Run keyboard navigation tests
npm run test:e2e:keyboard

# Generate accessibility report
npm run a11y:report
```

### Manual Testing Tools
- Keyboard only (unplug mouse!)
- Screen reader
- Browser DevTools (Accessibility pane)
- Color contrast analyzer

## Sign-Off

Once all items are checked, the feature is ready for release.

**Tested by:** _________________
**Date:** _________________
**Browsers tested:** _________________
**Screen readers tested:** _________________
**Issues found:** _______ Critical _______ High _______ Medium _______ Low
**Ready for release:** ☐ Yes ☐ No

---

**Last Updated:** 2026-02-13
**Version:** 1.0
