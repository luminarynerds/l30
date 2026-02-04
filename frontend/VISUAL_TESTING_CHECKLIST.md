# Visual Testing Checklist
## Design Consistency Updates

Use this checklist to verify visual consistency after applying design updates.

---

## Pre-Testing Setup

- [ ] Create a new git branch for testing: `git checkout -b design-consistency-testing`
- [ ] Take screenshots of key pages BEFORE changes (store in `/screenshots/before/`)
- [ ] Ensure development server is running: `npm run dev`
- [ ] Open browser DevTools for responsive testing
- [ ] Test in both light and dark mode

---

## 1. Border Radius Testing

### Buttons

Test all button types across the application:

**Primary Buttons:**
- [ ] Login page - "Sign In" button has consistent rounded-button-primary
- [ ] Registration page - "Create Account" button
- [ ] Program registration modal - "Join Program" button
- [ ] Event registration - "Register" button
- [ ] Form submissions - "Save" / "Submit" buttons
- [ ] All primary CTAs use `rounded-button-primary` (pill shape)

**Secondary Buttons:**
- [ ] Cancel buttons use `rounded-button-secondary`
- [ ] "Go back" / "Maybe later" buttons
- [ ] Navigation buttons (Previous/Next)
- [ ] All secondary actions use `rounded-button-secondary`

**Small Buttons:**
- [ ] Compact buttons in tables/lists use `rounded-button-small`
- [ ] Icon-only buttons are consistent

**Visual Check:**
- [ ] Primary buttons are more pill-shaped than secondary buttons
- [ ] No mixed border radius on same page
- [ ] Buttons look intentionally different by hierarchy

---

### Cards

Test card components throughout the site:

**Standard Cards:**
- [ ] Homepage - Program cards use `rounded-card`
- [ ] Catalog page - Item cards use `rounded-card`
- [ ] Events page - Event cards use `rounded-card`
- [ ] Account page - Section cards use `rounded-card`
- [ ] Dashboard - Stats cards use `rounded-card`

**Compact Cards:**
- [ ] List items in tables/lists use `rounded-card-compact`
- [ ] Search results in compact view

**Visual Check:**
- [ ] All cards have consistent corner radius
- [ ] Cards look distinct from buttons
- [ ] No sharp corners on cards

---

### Form Inputs

Test all input types:

**Text Inputs:**
- [ ] Login form - Email/password fields use `rounded-input`
- [ ] Registration form - All input fields
- [ ] Search bars - Main search input
- [ ] Profile editing - All text fields

**Textareas:**
- [ ] Review forms - Comment boxes use `rounded-input`
- [ ] Response composer - Textarea field
- [ ] Contact form - Message area

**Select Dropdowns:**
- [ ] Filter dropdowns use `rounded-input`
- [ ] Form select elements
- [ ] Date pickers

**Visual Check:**
- [ ] All inputs have same border radius
- [ ] Inputs are distinct from buttons
- [ ] Focus states show proper border radius

---

### Modals & Dialogs

Test all modal types:

**Full Modals:**
- [ ] Program registration modal uses `rounded-modal`
- [ ] Response composer dialog uses `rounded-modal`
- [ ] Image viewers / lightboxes
- [ ] Confirmation dialogs (large)

**Compact Dialogs:**
- [ ] Small confirmation dialogs use `rounded-modal-compact`
- [ ] Alert dialogs
- [ ] Tooltips use `rounded-tooltip`

**Visual Check:**
- [ ] Modals have larger corner radius than other elements
- [ ] Modal corners are obviously rounded
- [ ] Consistent across all modal sizes

---

### Badges & Chips

Test status indicators and badges:

**Pill Badges:**
- [ ] Status badges use `rounded-badge` (fully pill-shaped)
- [ ] Availability badges (Available/Limited/Unavailable)
- [ ] Program status (Active/Completed/Upcoming)
- [ ] User role badges (Member/Staff/Admin)

**Square Badges:**
- [ ] Notification counts use `rounded-badge-square`
- [ ] Number indicators

**Visual Check:**
- [ ] Pill badges are fully rounded
- [ ] Square badges have slight rounding
- [ ] Badges stand out from buttons

---

## 2. Color Token Testing

### LSC Orange vs Amber

**Non-Alert Contexts (should use lsc-orange):**
- [ ] Catalog availability badge "Limited" uses lsc-orange
- [ ] Program status indicators use lsc-orange
- [ ] CTA buttons use bg-lsc-orange
- [ ] Active/selected states use lsc-orange
- [ ] Hover states use lsc-orange
- [ ] Brand accents use lsc-orange

**Alert Contexts (should use amber):**
- [ ] Warning messages use amber
- [ ] System alerts use amber
- [ ] Validation errors with warnings use amber
- [ ] Session timeout warnings use amber

**Visual Check:**
- [ ] Brand elements consistently use LSC orange
- [ ] Warnings/alerts use amber (distinct from brand)
- [ ] Color usage is intentional and clear

---

### Dark Mode Colors

Test all color tokens in dark mode:

**Background Colors:**
- [ ] Page background uses `dark:bg-dark-page`
- [ ] Card backgrounds use `dark:bg-dark-card`
- [ ] Elevated elements use `dark:bg-dark-elevated`

**Text Colors:**
- [ ] Body text uses `dark:text-lsc-cream`
- [ ] Headings use `dark:text-lsc-cream`
- [ ] Muted text uses `dark:text-lsc-cream/70`

**Brand Colors:**
- [ ] LSC orange elements use `dark:text-lsc-orange-light`
- [ ] Borders use `dark:border-earth-700`

**Visual Check:**
- [ ] All text is readable in dark mode
- [ ] Colors maintain hierarchy in dark mode
- [ ] No invisible text or elements

---

## 3. Microcopy Testing

### Cancel Button Replacements

**Form Editing Context:**
- [ ] Response composer uses "Keep editing" instead of "Cancel"
- [ ] Form editors use "Go back" or "Keep editing"
- [ ] Content creation forms use appropriate context

**Registration Context:**
- [ ] Program registration uses "Maybe later" instead of "Cancel"
- [ ] Event signup uses "Not now" or similar
- [ ] Account creation uses appropriate alternatives

**Confirmation Context:**
- [ ] Delete confirmations use "Keep it" instead of "Cancel"
- [ ] Unsaved changes use "Stay and save" instead of "Cancel"
- [ ] General confirmations use "Go back" or "Never mind"

**Visual Check:**
- [ ] No generic "Cancel" buttons remain (except where appropriate)
- [ ] Button text is warm and friendly
- [ ] Text accurately reflects the action

---

### Loading Messages

**Generic Loading States:**
- [ ] Page loads use `getRandomLoadingMessage()`
- [ ] No generic "Loading..." text
- [ ] Messages vary on refresh

**Context-Specific Loading:**
- [ ] Catalog search shows "Searching catalog..."
- [ ] Event search shows appropriate message
- [ ] Form submissions show "Saving..." or similar
- [ ] Button loading states show context-specific text

**Visual Check:**
- [ ] Loading messages are friendly and branded
- [ ] Messages make sense in context
- [ ] Spinners/loaders are visible with lsc-orange color

---

## 4. Component-Specific Testing

### CatalogSearchWidget

- [ ] Search input uses `rounded-input`
- [ ] Filter inputs use `rounded-input`
- [ ] Advanced filters button uses `rounded-button-secondary`
- [ ] Clear filters button uses `rounded-button-secondary`
- [ ] Item cards use `rounded-card`
- [ ] Availability badge uses lsc-orange (not amber) for "Limited"
- [ ] Loading state shows "Searching catalog..."
- [ ] Dark mode: all elements visible and styled

### ProgramRegistrationModal

- [ ] Modal container uses `rounded-modal`
- [ ] Input field uses `rounded-input`
- [ ] Goal display uses `rounded-card-compact` or `rounded-input`
- [ ] "Cancel" button changed to "Maybe later"
- [ ] "Cancel" button uses `rounded-button-secondary`
- [ ] "Join Program" button uses `rounded-button-primary`
- [ ] Loading state shows "Joining..."
- [ ] Success state uses checkmark with lsc-orange

### ResponseComposerDialog

- [ ] Modal container uses `rounded-modal`
- [ ] Textarea uses `rounded-input`
- [ ] "Cancel" button changed to "Keep editing" or "Never mind"
- [ ] "Cancel" button uses `rounded-button-secondary`
- [ ] "Submit Response" button uses `rounded-button-primary`
- [ ] Loading state shows "Submitting..."
- [ ] Dark mode: dialog visible and styled

### EventCard / ProgramCard

- [ ] Card container uses `rounded-card`
- [ ] Status badge uses `rounded-badge`
- [ ] Badge uses lsc-orange (not amber) for brand status
- [ ] CTA button uses `rounded-button-primary`
- [ ] Secondary button (if any) uses `rounded-button-secondary`
- [ ] Dark mode: card background and text visible

### Login/Register Pages

- [ ] Form inputs use `rounded-input`
- [ ] Primary submit button uses `rounded-button-primary`
- [ ] "Cancel" or "Go back" button uses `rounded-button-secondary`
- [ ] Brand colors use lsc-orange
- [ ] Loading states show appropriate messages
- [ ] Dark mode: form visible and usable

---

## 5. Responsive Testing

Test across different screen sizes:

**Mobile (320px - 767px):**
- [ ] All border radius values scale appropriately
- [ ] Buttons are large enough to tap (44px min)
- [ ] Cards don't look cramped
- [ ] Modals fit screen width
- [ ] Text is readable

**Tablet (768px - 1023px):**
- [ ] Layout adjusts properly
- [ ] Border radius looks appropriate
- [ ] Touch targets are adequate

**Desktop (1024px+):**
- [ ] Border radius looks intentional
- [ ] Elements have proper spacing
- [ ] Hover states work correctly

**Visual Check:**
- [ ] Nothing looks broken at any breakpoint
- [ ] Design consistency maintained across sizes

---

## 6. Accessibility Testing

### Keyboard Navigation:

- [ ] Tab through all interactive elements
- [ ] Focus states show proper border radius
- [ ] Focus rings don't clip corners
- [ ] Modal focus trap works

### Screen Reader:

- [ ] Button labels make sense without context
- [ ] Microcopy changes still make semantic sense
- [ ] Loading messages are announced properly

### Color Contrast:

- [ ] LSC orange meets contrast requirements (4.58:1)
- [ ] LSC orange-light meets dark mode requirements (4.52:1)
- [ ] All text is readable
- [ ] Status indicators are distinguishable

---

## 7. Cross-Browser Testing

Test in multiple browsers:

**Chrome:**
- [ ] All border radius renders correctly
- [ ] Colors appear as expected
- [ ] Dark mode switches properly

**Firefox:**
- [ ] Border radius consistent with Chrome
- [ ] Colors match design
- [ ] No rendering issues

**Safari:**
- [ ] Border radius works (test vendor prefixes)
- [ ] Colors accurate
- [ ] Dark mode works

**Edge:**
- [ ] All styles apply correctly
- [ ] No compatibility issues

---

## 8. Performance Testing

- [ ] Page load times unchanged or improved
- [ ] No CSS bloat from changes
- [ ] Smooth animations and transitions
- [ ] No layout shifts on load

---

## 9. Regression Testing

### Ensure existing functionality still works:

- [ ] Forms submit successfully
- [ ] Modals open and close
- [ ] Search works properly
- [ ] Navigation functions
- [ ] Authentication flow works
- [ ] Registration process works
- [ ] All interactive elements responsive

---

## 10. Screenshot Comparison

**Take AFTER screenshots and compare:**

- [ ] Login page - Before/After side-by-side
- [ ] Registration page - Before/After
- [ ] Catalog page - Before/After
- [ ] Program registration modal - Before/After
- [ ] Event cards - Before/After
- [ ] Account page - Before/After
- [ ] Dark mode versions of above

**Visual Check:**
- [ ] Changes are noticeable but not jarring
- [ ] Design looks more polished and consistent
- [ ] Brand identity is stronger
- [ ] No unintended visual breaks

---

## 11. Final Review

- [ ] All TODO items in this checklist are complete
- [ ] No console errors or warnings
- [ ] Git diff reviewed and understood
- [ ] Changes documented in commit message
- [ ] Team members can review screenshots
- [ ] Ready for PR submission

---

## Reporting Issues

If you find issues during testing:

1. **Document:** Take screenshot, note browser/device, describe issue
2. **Categorize:** Visual bug, functional bug, accessibility issue, etc.
3. **File:** Create GitHub issue or add to existing tracking
4. **Fix:** Address high-priority issues before merging
5. **Retest:** Verify fix and check for new issues

---

## Sign-Off

**Tester:** ___________________________
**Date:** ___________________________
**Environment:** ___________________________
**All tests passed:** [ ] Yes [ ] No
**Issues found:** ___________________________
**Ready for production:** [ ] Yes [ ] No

---

## Additional Notes

Space for tester to add observations, concerns, or recommendations:

_____________________________________________________________________________

_____________________________________________________________________________

_____________________________________________________________________________

_____________________________________________________________________________
