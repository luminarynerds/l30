# Accessibility Audit — Catalog Item Detail Page

Scope: `frontend/src/pages/CatalogItemPage.tsx` and related components used on the catalog item detail view, including `frontend/src/components/StreamingAvailability.tsx`.

## Findings (issues with location, impact, exact fix)

1. **Heading hierarchy skips levels inside the Similar Items list.**
   - **Location:** Similar items cards render item titles in an `<h4>` even though the nearest section header is an `<h2>` (no `<h3>` between them). See Similar Items section and card heading markup. 
   - **Impact:** Screen reader users rely on heading levels to understand page structure; skipping levels makes navigation less predictable and can be flagged by automated auditing tools.
   - **Exact fix:** Change the item card title element from `<h4>` to `<h3>` (or add a parent `<h3>` within the card list) so headings follow H2 → H3 progression within the Similar Items section.

2. **Cover image is missing an actual `<img>` and therefore has no alt text.**
   - **Location:** The “cover image placeholder” section renders only an icon inside a decorative container. There is no `<img>` for `item.cover_url` or alt text. 
   - **Impact:** Screen reader users cannot identify the cover or know whether a cover exists. This also prevents zoom and image extraction features from working.
   - **Exact fix:** Render an `<img src={item.cover_url}>` when available with meaningful alt text (e.g., `alt={`${item.title} cover`}`), and provide a visually-hidden fallback label for the icon placeholder (or `alt=""` if purely decorative).

3. **Availability is presented as badges/cards instead of a screen-reader-friendly table.**
   - **Location:** Availability is shown through a single status badge (physical) and streaming availability cards. There is no `<table>` with headers or a `<dl>` that describes availability attributes per copy/service. 
   - **Impact:** Screen reader users cannot easily scan availability by copy/service, and the lack of header associations reduces comprehension (WCAG 1.3.1).
   - **Exact fix:** Build an availability table (or structured `<dl>` with headings and grouping) with clear column headers (Location, Status, Due date, Format/Service). Ensure each row is keyboard focusable if actions exist.

4. **Status badge relies on `title` for description and lacks an accessible description relationship.**
   - **Location:** The status badge uses `title={statusConfig.description}` without `aria-describedby` or visible help text. 
   - **Impact:** Tooltips are not consistently announced by screen readers and are not accessible on touch devices.
   - **Exact fix:** Add a visually-visible or screen-reader-only description element and link it with `aria-describedby` on the status badge.

5. **“Borrow” action label is ambiguous for streaming items and does not reference the item/service.**
   - **Location:** Streaming availability actions use “Check Out” with only an icon link for “Open in browser/app.”
   - **Impact:** Screen reader users cannot distinguish what is being checked out or opened; “Check Out” can be interpreted as an account action rather than a borrow action.
   - **Exact fix:** Rename to “Borrow” or “Borrow on {Service}” in visible text, and add `aria-label` for the app/browser links (e.g., `aria-label="Open {Service} in browser"`).

6. **Add-to-list dropdown lacks keyboard interaction patterns expected for listbox widgets.**
   - **Location:** The “Add to List” dropdown renders `role="listbox"` but has no keyboard handling for arrow keys, Home/End, or focus movement into the list.
   - **Impact:** Keyboard-only users must tab through items, and screen reader users expect listbox behavior but get a simple list of buttons, which can be confusing and inconsistent.
   - **Exact fix:** Either (a) implement full listbox interaction (roving `tabIndex`, arrow keys, `aria-activedescendant`), or (b) remove listbox roles and use a semantic menu (`role="menu"`) with appropriate keyboard behavior.

7. **Missing focus restoration when the Add-to-list dropdown closes.**
   - **Location:** When the dropdown is closed (Escape key in global handler), focus does not return to the trigger button.
   - **Impact:** Keyboard users can lose their place in the tab order and become disoriented.
   - **Exact fix:** On close, programmatically return focus to the “Add to List” button.

8. **Pickup location and format selectors are absent (or inaccessible) on the hold flow.**
   - **Location:** The hold modal only has confirmation and no format selector or pickup location dropdown.
   - **Impact:** If the product requirement expects these controls, keyboard users and screen reader users cannot access or change them.
   - **Exact fix:** Add labeled `<select>` inputs for format and pickup location inside the modal, ensure they are reachable via keyboard, and announce selection changes.

9. **Color contrast for availability badges may fail in dark mode.**
   - **Location:** Status badge styles like `dark:text-lsc-orange-light/50` and `dark:text-gray-600` on dark backgrounds appear low-contrast.
   - **Impact:** Users with low vision may not be able to read availability status reliably (WCAG 1.4.3).
   - **Exact fix:** Adjust color tokens to meet 4.5:1 contrast ratio (e.g., use brighter text colors for dark backgrounds and verify with a contrast checker).

10. **Error messaging is not consistently announced to screen readers.**
    - **Location:** Error paths for add-to-list, favorites, and streaming checkout use `toast.error(...)` without an SR announcement; streaming availability errors silently fail.
    - **Impact:** Screen reader users may not know that an action failed.
    - **Exact fix:** Add `announceToScreenReader` or a shared aria-live region for errors; surface streaming errors with a polite message instead of returning `null`.

## Top 10 “Must Fix” Items Before Launch

1. Implement accessible cover image rendering with alt text (use `item.cover_url` when present).
2. Build a screen-reader-friendly availability table with headers and row associations.
3. Fix heading level skip in Similar Items (H2 → H3 for item titles).
4. Add accessible, descriptive labels for streaming “Borrow” actions and “Open in browser/app” links.
5. Provide accessible descriptions for the status badge (replace `title` with `aria-describedby`).
6. Implement proper keyboard interaction for the Add-to-list listbox (or convert to a menu).
7. Restore focus to the dropdown trigger when the list closes.
8. Add format and pickup location selectors in the hold modal (if required by product requirements) with proper labels and keyboard access.
9. Update availability badge colors to meet 4.5:1 contrast in both light and dark themes.
10. Ensure all error messages are announced to screen readers via aria-live.

## Regression Checklist (for future releases)

- Verify a single H1 on the page and no heading level skips within sections.
- Confirm cover image is an `<img>` with accurate alt text or `alt=""` when decorative.
- Ensure availability information is structured with headers (table, list, or definition list) and supports screen readers.
- Validate all action buttons/links have clear, context-rich labels in visible text and `aria-label` where needed.
- Check keyboard access for dropdowns, listboxes, and modal controls (Tab/Shift+Tab/Arrow keys/Escape).
- Confirm focus is visible on all interactive elements and returns logically when modals/dropdowns close.
- Audit color contrast for badges and status indicators in both themes.
- Ensure all error and success messages are announced via aria-live (not just visual toasts).
- Confirm tabs/accordions (if added) are keyboard-navigable and expose correct ARIA roles/states.
- Re-test with screen reader (NVDA/VoiceOver) after any UI refactors.
