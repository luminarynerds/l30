<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Accessibility Quick Reference for Developers

**One-page guide for building accessible components**

---

## 🚀 Quick Start Checklist

Before submitting PR:

- [ ] All interactive elements have focus indicators (`focus-visible:ring-2`)
- [ ] All interactive elements keyboard accessible (buttons, links, custom)
- [ ] Form labels properly associated (`<label htmlFor="id">`)
- [ ] Images have alt text
- [ ] Color contrast 4.5:1 (normal text)
- [ ] No keyboard traps (can always Tab out)
- [ ] ARIA labels/roles where needed
- [ ] Tests passing: `npm run test:a11y`

---

## 🎯 Common Patterns

### Button

```tsx
// ✅ Good
<button className="focus-visible:outline-none focus-visible:ring-2">
  Click me
</button>

// ❌ Bad
<div onClick={() => {}}>Click me</div>
```

### Link

```tsx
// ✅ Good - Descriptive text
<a href="/page">Learn more about our mission</a>

// ❌ Bad - Generic text
<a href="/page">Click here</a>
```

### Form Input

```tsx
// ✅ Good - Label associated
<label htmlFor="email">Email:</label>
<input id="email" type="email" />

// ❌ Bad - No label
<input type="email" placeholder="Email" />
```

### Icon Button

```tsx
// ✅ Good - Has label
<button aria-label="Close">
  <CloseIcon />
</button>

// ❌ Bad - No label
<button>
  <CloseIcon />
</button>
```

### Modal

```tsx
// ✅ Good - Focus trap + keyboard support
<div role="dialog" aria-modal="true" aria-labelledby="title">
  <h2 id="title">Confirm</h2>
</div>

// ❌ Bad - No keyboard support
<div className="overlay">
  <div>Confirm?</div>
</div>
```

### Dropdown Menu

```tsx
// ✅ Good - Keyboard navigation
<button aria-expanded={isOpen}>Menu</button>
{isOpen && (
  <div role="menu" onKeyDown={handleKeys}>
    <button role="menuitem">Option 1</button>
  </div>
)}

// ❌ Bad - No keyboard
<button onClick={() => setOpen(!open)}>Menu</button>
```

---

## 🎨 Focus Indicators

### Default (Most components)

```tsx
className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange"
```

### Strong (Important actions)

```tsx
className="focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lsc-orange"
```

### Form Inputs

```tsx
className="focus:outline-none focus:ring-2 focus:ring-lsc-orange"
// Note: Use :focus not :focus-visible for inputs
```

---

## ♿ ARIA Essentials

### Labels

```tsx
// On buttons
<button aria-label="Close">✕</button>

// On inputs
<label htmlFor="email">Email</label>
<input id="email" />

// Complex elements
<h2 id="title">Dialog Title</h2>
<div role="dialog" aria-labelledby="title" />
```

### States

```tsx
// Buttons that toggle
<button aria-expanded={isOpen}>Menu</button>

// Selected items
<div role="option" aria-selected={isSelected}>Item</div>

// Disabled
<button disabled aria-disabled="true">Submit</button>

// Loading
<button aria-busy={isLoading}>{isLoading ? '...' : 'Save'}</button>
```

### Descriptions

```tsx
// Help text
<input aria-describedby="help" />
<p id="help">Must be 8+ characters</p>

// Error messages
<input aria-describedby="error" />
<p id="error" role="alert">Invalid email</p>
```

---

## 🌈 Color & Contrast

### Check Contrast

Use [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)

**Targets:**
- Normal text: **4.5:1**
- Large text (18pt+): **3:1**
- UI components: **3:1**

### Color Not Alone

```tsx
// ❌ Bad - Only red
<div className="text-red-500">{isValid ? "✓" : "✗"}</div>

// ✅ Good - Color + icon + text
<div className="text-red-500">
  <XIcon /> Invalid
</div>
```

---

## ⌨️ Keyboard Support

### Basic Keys

```tsx
// Tab support (automatic for buttons, links, inputs)
<button>Automatic</button>

// Custom interactive elements need handlers
<div
  role="button"
  onKeyDown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      handleClick();
    }
  }}
>
  Custom
</div>
```

### Menu Navigation

```tsx
const handleMenuKeyDown = (e: React.KeyboardEvent) => {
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
      e.preventDefault();
      selectItem(items[focusIndex]);
      break;
    case 'Escape':
      e.preventDefault();
      closeMenu();
      break;
  }
};
```

---

## 🎯 Semantic HTML

```tsx
// Use semantic elements when possible
<button>             // Instead of <div onClick>
<a href="/page">    // Instead of <span onClick>
<input type="text"> // Instead of <div contentEditable>
<label htmlFor>     // Instead of <span>
<h1>, <h2>, <h3>    // Heading hierarchy
<ul>, <ol>, <li>    // Lists
<table>, <th>, <td> // Tables

// Avoid
<div onClick>       // Not keyboard accessible
<span role="button"> // Use <button> instead
<div role="link">   // Use <a> instead
```

---

## 🧪 Testing

### Run Tests Locally

```bash
# Unit accessibility tests (36 tests)
npm run test:a11y

# E2E keyboard tests
npm run test:e2e -- e2e/keyboard-navigation.spec.ts

# All tests
npm run test:a11y && npm run test:e2e

# Linting
npm run lint
```

### Manual Testing

```
1. Tab through page (no mouse)
2. Check focus is visible everywhere
3. Try Escape to close modals
4. Try arrow keys in menus
5. Enable dark mode (Alt+T)
6. Check colors still readable
```

---

## 📋 Common Issues & Fixes

| Issue | Fix |
|-------|-----|
| **No focus ring** | Add `focus-visible:ring-2` class |
| **Icon button unclear** | Add `aria-label="description"` |
| **Input has no label** | Add `<label htmlFor="id">` |
| **Can't escape modal** | Add Escape key handler |
| **Low contrast** | Use colors with 4.5:1 ratio |
| **`<div onClick>`** | Use `<button>` instead |
| **Keyboard trap** | Ensure can Tab out |
| **No alt text** | Add `alt="description"` |
| **Wrong heading level** | Use h1, h2, h3 in order |
| **Error not linked** | Use `aria-describedby` |

---

## 🔗 Useful Imports

```tsx
// Focus management
import { useFocusTrap } from '@/hooks/useFocusTrap'

// Keyboard navigation
import { useKeyboardNavigation } from '@/hooks/useKeyboardNavigation'
import { useRovingTabindex } from '@/hooks/useKeyboardNavigation'

// Accessibility settings
import { useAccessibility } from '@/features/accessibility'

// Announcements
import { useAnnouncement } from '@/hooks/useAnnouncement'
```

---

## 📚 Links

- **Component Guide:** `COMPONENT_ACCESSIBILITY_GUIDE.md`
- **Keyboard Shortcuts:** `KEYBOARD_NAVIGATION.md`
- **Focus Design:** `FOCUS_STATE_DESIGN_GUIDELINES.md`
- **Testing:** `ACCESSIBILITY_TESTING_CHECKLIST.md`
- **CI/CD:** `docs/ACCESSIBILITY_CI_CD.md`
- **WCAG 2.1:** https://www.w3.org/WAI/WCAG21/quickref/
- **ARIA Practices:** https://www.w3.org/WAI/ARIA/apg/

---

## ❓ Quick Answers

**Q: Why does my button need focus ring?**
A: People using keyboards need to see where they are. Without focus rings, they can't navigate.

**Q: Do I need alt text for images?**
A: Yes, every image needs alt text. Describe what the image shows.

**Q: What about decorative images?**
A: Use `alt=""` (empty) so screen readers skip them.

**Q: Why form labels?**
A: Screen readers announce labels. Placeholders aren't reliable.

**Q: Do I need ARIA if I use semantic HTML?**
A: Usually no. Use ARIA only when HTML isn't enough.

**Q: How do I test with screen readers?**
A: Install NVDA (Windows) or use VoiceOver (Mac). Enable in accessibility settings.

**Q: Is keyboard navigation only for disabled users?**
A: No! Power users, developers, and many others prefer keyboard.

---

## 🚨 Before You Merge

```
☐ Tests pass: npm run test:a11y
☐ Linting clean: npm run lint
☐ Manual testing done
☐ Dark mode works
☐ High contrast works
☐ Focus indicators visible
☐ Keyboard navigation works
☐ Screen reader tested (if major change)
☐ PR comment is green (all checks pass)
☐ Code reviewer approved
```

---

**Saved to:** `frontend/ACCESSIBILITY_QUICK_REFERENCE.md`
**Print & Keep Handy!** 📌
