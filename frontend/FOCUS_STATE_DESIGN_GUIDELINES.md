<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Focus State Design Guidelines

Design system guidelines for implementing consistent, accessible focus states across the L/30 Library application.

## Overview

Focus states are critical for keyboard navigation and accessibility. These guidelines ensure all interactive elements have clear, consistent focus indicators that meet WCAG 2.2 standards.

## Core Principles

### 1. **Always Visible**
Focus indicators must always be visible when an element receives keyboard focus. Never use `outline: none` without a replacement focus style.

### 2. **High Contrast**
Focus indicators must have at least 3:1 contrast ratio with adjacent colors (WCAG 2.2 SC 2.4.11).

### 3. **Minimum Size**
Focus indicators must be at least 3px thick around the element's perimeter or have equivalent area (WCAG 2.2 SC 2.4.11).

### 4. **Consistent Pattern**
Use the same focus pattern across similar components for predictable user experience.

### 5. **Keyboard Only**
Use `:focus-visible` to show focus only for keyboard navigation, not mouse clicks.

## Focus Ring Standard

### Default Focus Ring

**Specification:**
- 2px transparent gap (offset)
- 3px solid orange ring
- 4px border radius
- Color: `#9e5a2d` (light mode) / `#e9a466` (dark mode)

**Visual representation:**
```
┌─────────────────────────────────┐
│         Focused Element         │ ← Element
├─────────────────────────────────┤
│     2px transparent gap         │ ← Offset
├─────────────────────────────────┤
│     3px orange ring             │ ← Focus ring
└─────────────────────────────────┘
```

**CSS:**
```css
.element:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--bg-cream, #F9F6F0),
              0 0 0 5px var(--focus-ring-color, #9e5a2d);
  border-radius: 4px;
}
```

**Tailwind:**
```tsx
className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-lsc-orange"
```

### Strong Focus Ring

For primary actions and important interactive elements:

**Specification:**
- 2px transparent gap (offset)
- 4px solid orange ring (thicker)
- 4px border radius

**Tailwind:**
```tsx
className="focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-offset-2 focus-visible:ring-lsc-orange"
```

### Inset Focus Ring

For buttons and elements with existing borders:

**Specification:**
- No offset
- 2px solid orange ring inside element
- Follows element's border radius

**Tailwind:**
```tsx
className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lsc-orange"
```

## Component Focus Styles

### Buttons

#### Primary Button
```tsx
<button className="
  bg-lsc-orange text-white rounded-xl
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-offset-2
  focus-visible:ring-lsc-orange
">
  Primary Action
</button>
```

#### Secondary Button
```tsx
<button className="
  border-2 border-lsc-border text-lsc-dark rounded-xl
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-offset-2
  focus-visible:ring-lsc-orange
">
  Secondary Action
</button>
```

#### Icon Button
```tsx
<button className="
  p-2 rounded-full
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-offset-2
  focus-visible:ring-lsc-orange
">
  <IconComponent className="w-5 h-5" />
</button>
```

### Links

#### Text Link
```tsx
<a href="/path" className="
  text-lsc-orange underline
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-offset-2
  focus-visible:ring-lsc-orange
  focus-visible:rounded-sm
">
  Link Text
</a>
```

#### Card Link
```tsx
<Link to="/path" className="
  block p-6 bg-white rounded-2xl
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-offset-2
  focus-visible:ring-lsc-orange
">
  Card Content
</Link>
```

### Form Inputs

#### Text Input
```tsx
<input className="
  px-4 py-3 rounded-xl border border-lsc-border
  focus:outline-none
  focus:ring-2
  focus:ring-lsc-orange
  focus:border-transparent
" />
```

**Note:** Use `:focus` (not `:focus-visible`) for form inputs to show focus from both keyboard and mouse.

#### Checkbox
```tsx
<input type="checkbox" className="
  w-5 h-5 rounded border-2 border-lsc-border
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-offset-2
  focus-visible:ring-lsc-orange
" />
```

#### Radio Button
```tsx
<input type="radio" className="
  w-5 h-5 rounded-full border-2 border-lsc-border
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-offset-2
  focus-visible:ring-lsc-orange
" />
```

### Navigation Items

#### Desktop Nav Item
```tsx
<Link className="
  flex items-center gap-2 px-4 py-2.5 rounded-xl
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-lsc-orange
  focus-visible:z-10
">
  Nav Item
</Link>
```

**Note:** Add `z-10` to ensure focus ring appears above adjacent elements.

#### Dropdown Menu Item
```tsx
<Link className="
  flex items-center gap-3 px-4 py-3 text-sm
  focus-visible:outline-none
  focus-visible:bg-lsc-orange/10
">
  Menu Item
</Link>
```

**Note:** Use background color instead of ring for compact dropdown items.

### Cards

#### Interactive Card
```tsx
<article className="
  p-6 bg-white rounded-2xl
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-offset-2
  focus-visible:ring-lsc-orange
  focus-visible:z-10
" tabIndex={0}>
  Card Content
</article>
```

### Modals & Dialogs

Focus ring for the modal container:

```tsx
<div role="dialog" className="
  bg-white rounded-2xl
  focus-visible:outline-none
  focus-visible:ring-4
  focus-visible:ring-offset-2
  focus-visible:ring-lsc-orange
">
  Modal Content
</div>
```

## Dark Mode Focus States

All focus states automatically adapt to dark mode:

```tsx
// Tailwind classes handle dark mode automatically
className="
  focus-visible:ring-lsc-orange
  dark:focus-visible:ring-lsc-orange-light
"
```

**CSS Custom Properties:**
```css
:root {
  --focus-ring-color: #9e5a2d;
}

.dark {
  --focus-ring-color: #e9a466;
}
```

## Focus State on Different Backgrounds

### Light Backgrounds (Cream, White)
```tsx
className="focus-visible:ring-lsc-orange"
```

### Dark Backgrounds (Brown, Earth)
```tsx
className="
  focus-visible:ring-lsc-orange-light
  focus-visible:ring-offset-earth-900
"
```

### Transparent/Overlay Backgrounds
```tsx
className="
  focus-visible:ring-lsc-orange
  focus-visible:ring-offset-transparent
"
```

## Utility Classes

### Pre-built Focus Utilities

Import from `/src/utils/focusStyles.ts`:

```tsx
import { focusRing, focusStyles } from '@/utils/focusStyles'

// Use in components
<button className={focusStyles.button}>Click me</button>
<a href="/path" className={focusStyles.link}>Link</a>
<input className={focusStyles.input} />
```

### Available Utilities

```typescript
focusRing.default    // Standard focus ring
focusRing.strong     // Stronger focus ring (4px)
focusRing.inset      // Inset focus ring
focusRing.subtle     // Subtle focus ring (1px)
focusRing.darkBg     // For dark backgrounds
focusRing.noOffset   // No gap between element and ring

focusStyles.button   // Button focus style
focusStyles.link     // Link focus style
focusStyles.input    // Input focus style
focusStyles.card     // Card focus style
focusStyles.navItem  // Navigation item focus style
```

## Common Patterns

### Skip Links

```tsx
<a href="#main-content" className="
  sr-only
  focus:not-sr-only
  focus:absolute
  focus:top-4
  focus:left-4
  focus:z-[60]
  focus:px-4
  focus:py-2
  focus:bg-lsc-orange
  focus:text-white
  focus:rounded-xl
  focus:shadow-lg
">
  Skip to main content
</a>
```

### Focus Trap in Modal

```tsx
import { useFocusTrap } from '@/hooks/useFocusTrap'

function Modal({ isOpen }) {
  const focusTrapRef = useFocusTrap({
    isActive: isOpen,
    initialFocus: true,
    restoreFocus: true,
  })

  return (
    <div ref={focusTrapRef} role="dialog">
      {/* Modal content */}
    </div>
  )
}
```

### Roving Tabindex for Lists

```tsx
import { useRovingTabindex } from '@/hooks/useKeyboardNavigation'

function List({ items }) {
  const { getItemProps, handleKeyDown } = useRovingTabindex({
    length: items.length,
    orientation: 'vertical'
  })

  return (
    <ul onKeyDown={handleKeyDown}>
      {items.map((item, index) => (
        <li {...getItemProps(index)}>
          {item.label}
        </li>
      ))}
    </ul>
  )
}
```

## Testing Focus States

### Visual Testing

1. **Tab through the page** - ensure focus ring is visible
2. **Compare to design** - verify size, color, offset
3. **Test on all backgrounds** - light, dark, colored
4. **Check browser DevTools** - inspect computed styles

### Automated Testing

```typescript
// Example test
test('button has visible focus indicator', async () => {
  render(<Button>Click me</Button>)
  const button = screen.getByRole('button')

  // Focus the button
  await userEvent.tab()

  // Check focus ring is visible
  expect(button).toHaveClass('focus-visible:ring-2')
  expect(button).toHaveFocus()
})
```

### Contrast Testing

Use a contrast checker to verify:
- Focus ring color vs. background ≥ 3:1
- Element color vs. focus ring ≥ 3:1

Tools:
- [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)
- Browser DevTools > Accessibility > Contrast

## Troubleshooting

### Issue: Focus ring not visible

**Problem:** Used `outline: none` without replacement.

**Solution:**
```tsx
// ❌ Bad
<button className="outline-none">

// ✅ Good
<button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange">
```

### Issue: Focus ring behind other elements

**Problem:** Z-index stacking context.

**Solution:**
```tsx
// Add z-index to bring focus ring forward
<button className="... focus-visible:z-10">
```

### Issue: Focus ring too subtle

**Problem:** Insufficient contrast or thickness.

**Solution:**
```tsx
// Use stronger focus ring
<button className="focus-visible:ring-4 ...">
```

### Issue: Mouse click shows focus ring

**Problem:** Using `:focus` instead of `:focus-visible`.

**Solution:**
```tsx
// ❌ Bad - shows on mouse click
<button className="focus:ring-2">

// ✅ Good - keyboard only
<button className="focus-visible:ring-2">
```

### Issue: Can't see focus in dark mode

**Problem:** Using light mode color in dark mode.

**Solution:**
```tsx
// Add dark mode variant
<button className="
  focus-visible:ring-lsc-orange
  dark:focus-visible:ring-lsc-orange-light
">
```

## Design Checklist

Before implementing a new component:

- [ ] All interactive elements have focus states
- [ ] Focus ring is 3px minimum thickness
- [ ] Focus ring has 3:1 contrast ratio
- [ ] Focus ring has 2px offset from element
- [ ] Using `:focus-visible` not `:focus` (except inputs)
- [ ] Focus state works in light mode
- [ ] Focus state works in dark mode
- [ ] Focus order is logical
- [ ] Focus is never trapped
- [ ] Focus restores after modal closes

## Resources

- **Code Examples:** `/src/utils/focusStyles.ts`
- **Hooks:** `/src/hooks/useFocusTrap.ts`, `/src/hooks/useKeyboardNavigation.ts`
- **WCAG 2.2:** [Focus Appearance (SC 2.4.11)](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance-minimum.html)
- **MDN:** [:focus-visible](https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible)

---

**Last Updated:** 2026-02-13
**Version:** 1.0
