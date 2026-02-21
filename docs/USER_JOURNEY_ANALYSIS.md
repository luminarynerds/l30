# User Journey Analysis: Top 5 Friction Points

An audit of the 5 most critical user journeys in the LSC Library System, identifying where users get stuck, confused, or drop off.

---

## Journey 1: Patron Searches Catalog and Places a Hold

**Path:** Homepage -> `/catalog` -> search -> item card -> `/catalog/:id` -> Place Hold -> `PlaceHoldModal`

### What works well
- Debounced search with faceted filtering is responsive
- "Place Hold" / "Check Availability" button is visible on each card (desktop)
- Keyboard shortcuts (`/` to search, `f` for filters) are helpful for power users
- Screen reader announcements and text-to-speech are strong accessibility features
- Skeleton loaders prevent layout shift during loading

### Where users get stuck or drop off

| Issue | Severity | Location |
|-------|----------|----------|
| **Search requires explicit submit** | High | `CatalogPage.tsx:817-825` |
| Users must press Enter or click "Search" to see results. The search input does not trigger results as the user types (search-as-you-type). Many users will type, wait, and think nothing is happening. The `submittedQuery` vs `searchQuery` split means the input updates visually but nothing loads until form submission. |
| **"Place Hold" button hidden on mobile** | High | `CatalogPage.tsx:389-398` |
| The `Place Hold` / `Check Availability` action span has `hidden md:flex`, meaning it is invisible on phones. Mobile users must tap the entire card, navigate to the detail page, then find the hold button there -- an extra full page load that isn't obvious. |
| **No inline hold from search results** | Medium | `CatalogPage.tsx:241` |
| On desktop the "Place Hold" label is rendered as a `<span>` inside a `<Link>`, not a `<button>`. Clicking it navigates to the detail page rather than opening a hold modal directly. Users expecting a one-click hold from search results will be sent away from their search. |
| **Filters default to closed and "More options" is buried** | Medium | `CatalogPage.tsx:1117-1242` |
| Location, year range, character, and publisher filters are behind two levels of disclosure: the filter panel toggle AND the "More options" expander. Users who need to filter by branch location -- a very common need -- must click twice to reach that field. |
| **PlaceHoldModal format/location selects have only one option** | Low | `PlaceHoldModal.tsx:106-124` |
| The Format and Pickup Location dropdowns each show a single pre-filled option derived from the item's own data. They appear interactive but offer no real choice. This creates confusion about whether the user can change the pickup branch. |
| **"Staff Picks" button triggers `setShowNewArrivals(true)`** | Low | `CatalogPage.tsx:1032` |
| The button labeled "Staff Picks" actually enables the "new arrivals" filter. This is a labeling mismatch that will confuse users expecting curated staff recommendations. |

### Recommendations
1. Add search-as-you-type with debounce (use `searchQuery` directly in the query key instead of requiring submit)
2. Show a "Place Hold" button on mobile item cards, or add a swipe action
3. Make the "Place Hold" span a real button that opens `PlaceHoldModal` inline without navigation
4. Promote the Location filter out of "More options" into the primary filter row
5. Populate the pickup location dropdown with actual branch data from the API

---

## Journey 2: New Patron Registers and Onboards

**Path:** `/register` -> fill form -> success screen -> `PatronWelcomeWizard` (5 steps) -> `/account`

### What works well
- Email typo detection (`gmial.com` -> `gmail.com`) catches real mistakes
- Password strength indicator gives clear feedback
- Duplicate email check runs in the background with helpful guidance
- Address autocomplete reduces friction for address entry
- Optional fields are tucked behind a `<details>` element to reduce cognitive load

### Where users get stuck or drop off

| Issue | Severity | Location |
|-------|----------|----------|
| **7 visible fields before submit** | High | `RegisterPage.tsx:509-855` |
| The form shows first name, last name, email, password, confirm password, card delivery preference, and an optional section -- all on one long scrolling page. There is no multi-step breakdown for the required fields. On mobile, users face a wall of inputs. Registration forms with 5+ visible fields have significantly higher abandonment rates. |
| **Confirm password adds friction without security benefit** | Medium | `RegisterPage.tsx:708-747` |
| The password is already shown/hidden via a toggle. The confirm password field adds a 6th required field. Combined with the strength indicator, users are managing three password-related UI elements. |
| **Card delivery preference asked too early** | Medium | `RegisterPage.tsx:749-779` |
| Users who haven't created an account yet are asked "How would you like your library card?" before they've even submitted the form. This is a decision best deferred to post-registration or the welcome wizard. |
| **Welcome wizard action links navigate away from the wizard** | Medium | `PatronWelcomeWizard.tsx:66-68, 82-84` |
| Steps 2-4 of the wizard have action buttons like "Search the Catalog" and "Set Preferences" that navigate to different pages (`/catalog`, `/help/holds`, `/account`). Clicking these mid-wizard abandons the wizard flow entirely. Users won't know they can come back to it. |
| **Email verification is shown but not enforced** | Low | `RegisterPage.tsx:469-497` |
| After registration, the success screen says "Check your email" for verification, but then immediately shows the welcome wizard and navigates to `/account`. Users have no incentive to verify their email since they already have full access. |
| **No progress indicator on the registration form** | Low | `RegisterPage.tsx:507` |
| The form is a single step with no visual indicator of how much is left. Users can't estimate effort before starting. |

### Recommendations
1. Split registration into 2 steps: (1) name + email + password, (2) preferences + optional info
2. Remove confirm password; rely on the show/hide toggle instead
3. Move card delivery preference into the welcome wizard or account settings
4. Make wizard action buttons open in a new tab, or defer them to a "Getting Started" checklist shown after wizard completion
5. Gate at least one feature (e.g., placing holds) behind email verification to incentivize it

---

## Journey 3: Staff Checks Out Items for a Patron

**Path:** `/staff/checkout/streamlined` -> scan patron card -> scan items -> done -> print receipt

### What works well
- Three-phase flow (patron -> items -> done) is clear and linear
- Audio feedback (success/error beeps) gives instant confirmation without looking at screen
- "Undo Last" button allows quick correction
- Auto-focus on barcode input reduces clicks
- Re-scanning patron card signals "done" -- a clever shortcut for barcode-scanner workflows

### Where users get stuck or drop off

| Issue | Severity | Location |
|-------|----------|----------|
| **No way to search for patron by name** | High | `StreamlinedCheckoutPage.tsx:79-160` |
| The patron identification step only accepts a barcode scan (`handlePatronCardScan`). If a patron doesn't have their card, there is no fallback to search by name, email, or phone number. Staff must abandon this page and use the full circulation page instead. |
| **"Done & Print" button is misleadingly labeled** | High | `StreamlinedCheckoutPage.tsx:496-503` |
| The button labeled "Done & Print" calls `handleReset()` which resets the entire session for the next patron. But if the mode is still `items`, this does not actually trigger receipt printing or the completion screen -- it just clears everything. The "print" label suggests it will print, but it silently discards the session. |
| **Receipt auto-print opens popup that gets blocked** | Medium | `StreamlinedCheckoutPage.tsx:326-339` |
| `printReceipt()` uses `window.open()` to open a print dialog. Most browsers block popups by default. If the popup is blocked, no receipt prints and there is no error feedback to the staff member. The auto-print in `handleCheckoutComplete` (line 247-249) fires after 500ms, which may race with popup blockers. |
| **Errors accumulate without a clear resolution path** | Medium | `StreamlinedCheckoutPage.tsx:88-95` |
| Errors are appended to an array (`[...errors, newError]`) and only the last 3 are shown in items mode (line 557). Old errors don't auto-dismiss. In a busy checkout session, the error list can grow and clutter the interface. There's also no guidance on what to do when a patron is blocked or suspended. |
| **No session timeout or idle reset** | Low | `StreamlinedCheckoutPage.tsx` |
| If a staff member walks away mid-session with a patron identified, there is no idle timeout. The next patron approaching the station would see the previous patron's name and checkout list. For a shared station, this is a privacy concern. |
| **Three separate action buttons on completion screen** | Low | `StreamlinedCheckoutPage.tsx:665-686` |
| The "done" screen shows "Print Receipt", "Next Patron", and "Exit" side by side. "Next Patron" is the most common action but isn't visually prioritized. The three equal-weight buttons force a decision at the moment when workflow should be most automatic. |

### Recommendations
1. Add a "Search by name" link or fallback input below the barcode field for patrons without cards
2. Fix the "Done & Print" button to trigger `handleCheckoutComplete()` instead of `handleReset()`
3. Use `iframe` printing instead of `window.open()` to avoid popup blockers
4. Auto-dismiss errors after 10 seconds and add a "Clear all errors" button
5. Add a 3-minute idle timeout that returns to the patron scan screen
6. Make "Next Patron" the primary (large, colored) button on the completion screen

---

## Journey 4: Patron Manages Their Account

**Path:** `/account` -> sidebar navigation (12 tabs) -> tab content

### What works well
- Tab-based sidebar with keyboard navigation (arrow keys, Home/End) is well-implemented
- Badge counts on Checkouts and Holds tabs surface urgent info
- Red badge for overdue items creates appropriate urgency
- Lazy-loading tab data only when activated reduces initial load
- Self-checkout feature is gated behind a feature flag for progressive rollout

### Where users get stuck or drop off

| Issue | Severity | Location |
|-------|----------|----------|
| **12 tabs is overwhelming** | High | `AccountPage.tsx:352-365` |
| The sidebar lists: Overview, Self-Checkout, Checkouts, Equipment, Holds, Favorites, Lists, History, Accessibility, Settings, Notifications, Security. This is information architecture for staff, not patrons. Most library patrons care about 3-4 things: what they have checked out, their holds, and their fines. |
| **Unauthenticated view shows a stripped-down login/register form** | Medium | `AccountPage.tsx:242-335` |
| If a user navigates to `/account` without being logged in, they see a basic inline login form instead of being redirected to the dedicated `/login` page. This inline form lacks the card login, magic link options, session expired handling, and validation that the dedicated login page has. It's a degraded experience. |
| **No fines tab despite fines being loaded** | Medium | `AccountPage.tsx:57-62` |
| `useFinesSummary` is called and fines data is loaded for the overview, but there is no dedicated "Fines" or "Fees" tab. Patrons with outstanding fines have to rely on the overview section to see amounts. There's no clear path to pay fines or view fine history. |
| **Two duplicate registration forms exist** | Low | `RegisterPage.tsx` vs `AccountPage.tsx:254-267` |
| The account page has its own inline register form (just name + email + password, no validation) that differs from the full registration page. A patron who clicks "Sign up" here gets a lesser experience than one who goes through `/register`. |
| **History and Favorites require extra clicks to load** | Low | `AccountPage.tsx:101-111` |
| These tabs use lazy loading triggered by tab activation, but there's no prefetching. Users see a loading spinner every time they switch to these tabs. Prefetching on hover or after initial page load would eliminate the perceived delay. |
| **Equipment tab always visible even if library has no equipment lending** | Low | `AccountPage.tsx:354` |
| The Equipment tab is shown unconditionally, unlike Self-Checkout which is feature-flagged. Libraries that don't lend equipment show an empty tab. |

### Recommendations
1. Reduce visible tabs to 4-5 for patrons (Overview, Checkouts & Holds, History, Settings). Move Favorites, Lists, Equipment, and Accessibility into sub-sections
2. Redirect unauthenticated `/account` visits to `/login?redirect=/account` instead of showing an inline form
3. Add a "Fines & Fees" tab with payment history and a pay-now action
4. Remove the inline register form; link to `/register` instead
5. Prefetch Favorites and History data on initial page load or on hover
6. Feature-flag the Equipment tab like Self-Checkout

---

## Journey 5: Staff Catalogs a New Item

**Path:** `/staff/cataloging` -> "Add Item" -> fill form (30+ fields) -> optional Z39.50 import -> save

### What works well
- Z39.50 integration for importing Library of Congress records saves significant data entry
- Automatic duplicate detection while typing prevents accidental duplicates
- Cover image auto-fetch from external sources reduces manual image uploading
- Dynamic form fields based on item type (books show ISBN, DVDs show director/runtime, etc.)
- Bulk operations for status and location changes across multiple items

### Where users get stuck or drop off

| Issue | Severity | Location |
|-------|----------|----------|
| **30+ form fields on a single flat page** | High | `StaffCatalogingPage.tsx:54-72` |
| The `FormData` interface has 30 fields. While type-specific fields are conditionally shown, the form for a book still presents title, author, ISBN, type, year, publisher, description, subjects, location, barcode, status, and cover URL -- 12 fields minimum -- with no progressive disclosure, grouping, or tabs. |
| **Bulk status change uses `window.prompt()`** | High | `StaffCatalogingPage.tsx:367-369` |
| The bulk "Change Status" action calls `prompt("Enter new status...")`, requiring staff to type a raw status value like `checked_out`. There's no dropdown, no validation, and a typo means the operation fails. Same for "Change Location" (line 392). This is error-prone and feels unpolished. |
| **No autosave or draft mode** | Medium | `StaffCatalogingPage.tsx:282-341` |
| If a staff member spends time filling out the 12+ field form and accidentally navigates away or the browser refreshes, all work is lost. There is no draft saving, no unsaved-changes warning, and no form state persistence. |
| **Z39.50 import is hidden and requires prior knowledge** | Medium | `StaffCatalogingPage.tsx:93-97, 172-196` |
| The Z39.50 import feature exists but is behind a toggle (`showZ3950Search`). A staff member must know what Z39.50 is and actively look for this feature. For new staff, the natural workflow is to start typing manually rather than importing from an external database. |
| **Title is the only required field** | Medium | `StaffCatalogingPage.tsx:285-288` |
| The form validation only checks that `title` is non-empty. A staff member can create catalog items missing author, ISBN, item type beyond the default "book", barcode, and location. This leads to incomplete records that hurt catalog quality. |
| **No keyboard shortcut to open the add form** | Low | `StaffCatalogingPage.tsx:239-245` |
| Staff who catalog items all day must click "Add Item" for each new record. There's no keyboard shortcut (e.g., `Ctrl+N` or `N` when not in an input) to open the form quickly. |
| **Duplicate warning blocks save but doesn't explain well** | Low | `StaffCatalogingPage.tsx:291-294` |
| When duplicates are found, the first submit sets `showDuplicateWarning = true` and returns without saving. The user must click save again to proceed. This "click twice to confirm" pattern is non-standard and confusing without a clear "proceed anyway" button. |

### Recommendations
1. Group form fields into collapsible sections: Essential (title, author, ISBN, type), Details (year, publisher, description), Physical (location, barcode, status), Media-specific fields
2. Replace `window.prompt()` with a proper modal containing a dropdown of valid statuses
3. Add `beforeunload` handler and `localStorage` draft persistence for the form
4. Make Z39.50 import the primary workflow: show an "Import from Library of Congress" button prominently at the top of the add form, before manual fields
5. Add required field validation for author, barcode, and location in addition to title
6. Add a dedicated "Proceed despite duplicates" button in the duplicate warning UI

---

## Cross-Journey Themes

These issues recur across multiple journeys:

| Theme | Affected Journeys | Impact |
|-------|------------------|--------|
| **Too many options shown at once** | Account (12 tabs), Cataloging (30 fields), Catalog filters (2 levels of disclosure) | Cognitive overload, especially for infrequent users |
| **Mobile experience is degraded** | Catalog (hidden hold button), Registration (long form), Account (sidebar tabs collapse poorly) | Mobile is likely 40%+ of patron traffic |
| **No progressive disclosure for forms** | Registration (7 fields), Cataloging (12+ fields) | High abandonment on forms |
| **Inconsistent patterns for the same action** | Two login forms (LoginPage vs AccountPage inline), two ways to reach holds (catalog vs account) | Users learn one pattern and get confused by the other |
| **Missing confirmation/feedback loops** | Checkout receipt popup blocked silently, wizard links navigate away without warning | Users don't know if their action succeeded |
