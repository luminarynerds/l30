# Accessibility Code Review Checklist

Use this checklist when reviewing pull requests to ensure accessibility standards are maintained.

## Pre-Review Checks

- [ ] PR has no merge conflicts
- [ ] All CI checks pass (including accessibility tests)
- [ ] Type checking passes (`npm run typecheck`)
- [ ] Linting passes (`npm run lint`)
- [ ] Unit accessibility tests pass (`npm run test:a11y -- --run`)
- [ ] E2E accessibility tests pass (`npm run test:e2e -- e2e/public-pages.spec.ts`)

## HTML & Semantic Markup

- [ ] Uses semantic HTML elements
  - `<button>` for buttons (not `<div onclick>`)
  - `<a>` for links (not `<div onclick>`)
  - `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>` for structure
  - `<form>`, `<input>`, `<label>` for forms
- [ ] No divs or spans used as clickable elements
- [ ] Heading hierarchy is correct (h1 → h2 → h3, no skipping)
- [ ] Lists use `<ul>`, `<ol>`, `<li>` elements
- [ ] Tables use `<thead>`, `<tbody>`, `<th>`, `<tr>`, `<td>` properly
- [ ] No empty headings or decorative headings

## Forms & Input

- [ ] All form inputs have associated `<label>` elements
- [ ] Labels use `htmlFor` attribute matching input `id`
- [ ] Form inputs have descriptive names/labels
- [ ] Required fields are marked with `aria-required="true"` or HTML `required`
- [ ] Error messages are clearly associated with inputs
- [ ] Form validation messages are announced to screen readers
- [ ] No placeholder text used as label substitute
- [ ] Password fields are type="password"
- [ ] Search inputs use type="search"
- [ ] Inputs have proper autocomplete attributes

## Images & Media

- [ ] All `<img>` tags have `alt` text
- [ ] Alt text is descriptive (not "image" or "photo")
- [ ] Decorative images have `alt=""` (empty)
- [ ] SVGs have `<title>` or `aria-label`
- [ ] Icons have `aria-hidden="true"` if decorative
- [ ] Background images have text alternative if conveying information
- [ ] Videos have captions and transcripts
- [ ] Audio content has transcripts

## Keyboard Navigation

- [ ] All interactive elements are keyboard accessible
- [ ] Tab order is logical and visible
- [ ] No keyboard traps (can tab out of all elements)
- [ ] Dropdowns/modals don't trap focus unintentionally
- [ ] Menus can be navigated with arrow keys
- [ ] Escape key closes modals and dropdowns
- [ ] Enter/Space activates buttons and links
- [ ] No reliance on mouse-only interactions
- [ ] Custom components implement proper keyboard support
- [ ] Skip links work for keyboard users

## Focus Management

- [ ] Focus is always visible (blue outline or custom style)
- [ ] Focus visible on all interactive elements
- [ ] Focus indicator has sufficient contrast
- [ ] Focus indicator is at least 3px
- [ ] No `outline: none` without replacement
- [ ] Focus moves logically through page
- [ ] Modal/dialog management focuses correctly
- [ ] After action (delete, submit), focus moved to logical place
- [ ] No focus on non-interactive elements unless necessary
- [ ] Custom buttons/links show focus state

## ARIA Usage

- [ ] ARIA used only when semantic HTML isn't sufficient
- [ ] No redundant ARIA (button + role="button")
- [ ] `aria-label` not used on images (use alt instead)
- [ ] `aria-labelledby` properly connects elements
- [ ] `aria-describedby` provides additional context where needed
- [ ] `aria-hidden="true"` used for decorative elements
- [ ] `aria-live` regions properly implemented
  - `aria-live="polite"` for updates
  - `aria-live="assertive"` for urgent announcements
- [ ] `aria-expanded` on togglable elements
- [ ] `aria-pressed` on toggle buttons
- [ ] `aria-current="page"` on current navigation item
- [ ] `aria-controls` connects buttons to controlled elements
- [ ] No invalid ARIA (e.g., role on non-elements)
- [ ] ARIA attributes spelled correctly

## Color & Contrast

- [ ] Text contrast ratio >= 4.5:1 for normal text
- [ ] Text contrast ratio >= 3:1 for large text (18pt+ or 14pt+ bold)
- [ ] UI components contrast >= 3:1
- [ ] Color not the only way to convey information
  - Use icons, patterns, or text labels in addition
  - Links distinguished by more than color alone
- [ ] Focus indicators have sufficient contrast
- [ ] Buttons clearly distinguishable from background
- [ ] Form inputs clearly visible and distinguishable
- [ ] Disabled state is visually distinct
- [ ] Hover/active states have sufficient contrast

**Tools to check:**
- WebAIM Contrast Checker: https://webaim.org/resources/contrastchecker/
- Axe DevTools: https://www.deque.com/axe/devtools/
- Run jest-axe tests locally

## Dynamic Content & Updates

- [ ] Live regions use appropriate `aria-live` values
- [ ] Screen reader announcements are clear and concise
- [ ] Loading states are announced
- [ ] Error messages are announced
- [ ] Success messages are announced
- [ ] Updates without page reload are announced
- [ ] Spinners/loaders have text alternative
- [ ] Infinite scroll announces new content
- [ ] Filtering/sorting results are announced

## Modals & Dialogs

- [ ] Uses `<dialog>` element or proper ARIA
- [ ] Modal is properly focused when opened
- [ ] Focus trap prevents tabbing outside modal
- [ ] Escape key closes the modal
- [ ] Background is inert (aria-hidden="true")
- [ ] Modal has proper role and labels
- [ ] Close button is clearly visible and accessible
- [ ] Preferably uses `AccessibleModal` component
- [ ] Focus returns to trigger after closing

## Dropdowns & Menus

- [ ] Uses semantic `<select>` or proper ARIA menu
- [ ] Arrow keys navigate menu items
- [ ] Escape closes menu
- [ ] Tab moves out of menu properly
- [ ] Menu items are keyboard accessible
- [ ] Current selection is indicated
- [ ] Descriptive labels for dropdowns

## Buttons & Links

- [ ] Buttons have text content (not empty)
- [ ] Button text describes action (not "Click here")
- [ ] Links have visible, understandable text
- [ ] Link text makes sense out of context
- [ ] Skip links present and functional
- [ ] No "click here" or "read more" without context
- [ ] Icon buttons have `aria-label` or text
- [ ] Links vs buttons used correctly
  - `<button>` for actions
  - `<a>` for navigation
- [ ] Links have sufficient click target (48px recommended)
- [ ] Button disabled state properly indicated

## Tables

- [ ] Tables have `<caption>` or `aria-label`
- [ ] Header cells use `<th>` (not `<td>`)
- [ ] Data cells use `<td>`
- [ ] Complex tables have proper scope attributes
- [ ] Row/column headers clearly labeled
- [ ] No empty header cells
- [ ] Data cells associated with headers

## Lists

- [ ] Unordered lists use `<ul>`
- [ ] Ordered lists use `<ol>`
- [ ] Description lists use `<dl>`, `<dt>`, `<dd>`
- [ ] No fake lists using divs
- [ ] List structure is semantic

## Text & Content

- [ ] Language of page is set (lang attribute)
- [ ] Language changes are marked
- [ ] Text is not justified (alignment-justify)
- [ ] Line spacing is adequate
- [ ] Font sizes are readable (not less than 12px)
- [ ] Acronyms/abbreviations are expanded on first use
- [ ] Complex content has plain language summary
- [ ] Instructions don't rely on shape, size, or position alone

## Navigation & Page Structure

- [ ] Skip to main content link present
- [ ] Navigation is logical and consistent
- [ ] Page title is descriptive
- [ ] Page has clear structure
- [ ] Breadcrumbs present where helpful
- [ ] Search functionality present
- [ ] Current page indicated in navigation
- [ ] No mysterious redirects
- [ ] Error pages are accessible

## Responsive & Mobile

- [ ] Site works on mobile browsers
- [ ] Touch targets are at least 48px x 48px
- [ ] Text is readable on mobile without zooming
- [ ] Zoom is not disabled (no user-scalable=no)
- [ ] Orientation changes work properly
- [ ] No horizontal scrolling on mobile
- [ ] Mobile navigation is accessible

## Components (LSC Specific)

- [ ] Uses `AccessibleModal` for modals
- [ ] Uses semantic button components
- [ ] Uses proper form components with labels
- [ ] Custom components have accessibility props
- [ ] Storybook stories test accessibility variants
- [ ] Icon components have aria-label or aria-hidden
- [ ] Card components have proper semantics
- [ ] Toast notifications are announced

## Testing

- [ ] New code has accessibility tests
- [ ] Tests cover happy and error paths
- [ ] Tests check keyboard navigation
- [ ] Tests check screen reader announcements
- [ ] jest-axe tests included for new components
- [ ] E2E tests cover accessibility scenarios
- [ ] Tests pass locally before pushing
- [ ] No console accessibility warnings

## Documentation

- [ ] Component docs explain accessibility features
- [ ] Examples show accessible usage
- [ ] Accessibility requirements documented
- [ ] Known limitations documented
- [ ] Migration guide provided if refactoring
- [ ] Comments explain complex accessibility code

## Performance Considerations

- [ ] No excessive JavaScript for accessibility
- [ ] aria-live regions don't cause performance issues
- [ ] Focus management doesn't cause jank
- [ ] Animations are accessible
  - Respect `prefers-reduced-motion`
  - Don't trap focus in animations

## Acceptance Criteria

Code review is approved when:

- All CI checks pass
- Checklist items are completed (or documented as N/A)
- No accessibility regressions introduced
- Tests provide coverage for accessibility features
- Code follows established patterns
- Documentation is clear and complete

## Blocking Issues

Do not approve if:

- CI accessibility tests fail
- Color contrast issues exist (< 4.5:1)
- Keyboard navigation broken
- Form inputs not properly labeled
- ARIA used incorrectly
- Images missing alt text
- Focus not visible
- Modals not properly trapped
- No tests for accessibility features

## Common Patterns

### Accessible Button

```typescript
<button
  onClick={handleClick}
  aria-label="Close dialog"
  className="focus:outline-2"
>
  Close
</button>
```

### Accessible Link

```typescript
<a href="/page" className="underline focus:outline-2">
  Descriptive link text
</a>
```

### Accessible Form Input

```typescript
<div>
  <label htmlFor="email">Email Address</label>
  <input
    id="email"
    type="email"
    required
    aria-required="true"
  />
</div>
```

### Accessible Modal

```typescript
<AccessibleModal
  isOpen={isOpen}
  onClose={handleClose}
  title="Confirm Action"
  role="alertdialog"
>
  <p>Are you sure?</p>
  <button onClick={handleConfirm}>Yes</button>
  <button onClick={handleClose}>No</button>
</AccessibleModal>
```

### Accessible Image

```typescript
<img src="chart.png" alt="Q3 sales increased 15% vs Q2" />
```

### Decorative Image

```typescript
<img src="divider.svg" alt="" aria-hidden="true" />
```

## Resources for Reviewers

- [WCAG 2.1 Quick Reference](https://www.w3.org/WAI/WCAG21/quickref/)
- [WebAIM Articles](https://webaim.org/articles/)
- [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/)
- [Deque University](https://dequeuniversity.com/)
- [WCAG Contrast Checker](https://webaim.org/resources/contrastchecker/)
- [Axe DevTools](https://www.deque.com/axe/devtools/)

## Questions?

Ask in #accessibility Slack channel or contact the accessibility team.
