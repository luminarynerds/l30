# Exploratory Test Report — 2026-04-01

## Summary
- Pages scanned: 43
- Console errors: 43 pages affected (all pages have at least one)
- Broken images: 0 pages affected
- Findings: 7 issues, 5 notes, 31 passes

## Mechanical Findings

| Page(s) | Console Errors | Broken Images |
|---------|----------------|---------------|
| / (Home) | 401 + 2x CSP violation (`connect-src` blocks `http://localhost/api/v1/catalog/?is_new=true`) | 0 |
| /indie/discover | 401 + 2x CSP violation (`connect-src` blocks `http://localhost/api/v1/indie/editorial/`) + 404 | 0 |
| /indie/feed | 429 (Too Many Requests) | 0 |
| /staff/patrons, /staff/holds/shelf, /staff/reports, /staff/cataloging, /staff/inventory | 429 (Too Many Requests) | 0 |
| All other 36 pages | 401 (Unauthorized) — expected for unauthenticated scan | 0 |

**Pattern summary:** The 401 errors appear on every page and are the background auth-check failing for an unauthenticated session — expected behavior, not a bug. The 429 errors on 5 staff pages suggest rate limiting kicked in during the scan. The CSP violations on `/` and `/indie/discover` are real bugs — API calls use `http://localhost` instead of the production origin, which the `connect-src 'self' https:` policy blocks.

---

## AI Review Findings

### [ISSUE] / (Home) — "Just Added to the Catalog" section is empty due to CSP block
Screenshot: screenshots/home.png

The "Just Added to the Catalog" section at the bottom of the homepage renders with a heading and a "Browse the full catalog" link but no book cards. The accessibility snapshot confirms the section exists but contains no items. The console shows the API call to `/api/v1/catalog/?is_new=true&per_page=3` is blocked by CSP because the request URL uses `http://localhost` instead of the site's actual origin. This is a visible content gap on the most important page of the site — new patrons see an empty "new arrivals" area with no explanation.

### [ISSUE] /events — "Author Workshop: Writing Your First Novel" duplicated 14 times in Featured Events
Screenshot: screenshots/events.png

The Featured Events section renders one legitimate featured event (Sensory-Friendly Story Time) followed by the same "Author Workshop: Writing Your First Novel" card repeated 14 times. The accessibility snapshot confirms 14 identical article elements, all with the same title, date (Apr 10 10:00 AM), description, and Register button. This appears to be a data or rendering bug — possibly the API is returning duplicate records or the featured flag is set on all recurring instances. The visual result is a wall of identical cards that pushes real content far below the fold.

### [ISSUE] /events — WNBA Trivia Night shows "12:00 AM" start time
Screenshot: screenshots/events.png

The WNBA Trivia Night event on the homepage and events page shows a start time of "12:00 AM" (midnight). This is almost certainly a data entry error — a trivia night at midnight is implausible for a public library event. The tooltip confirms "12:00 AM - 2:00 AM." This would confuse patrons trying to attend.

### [ISSUE] /indie/discover — Genre links use raw enum values instead of display names
Screenshot: screenshots/indie-discover.png

The "Browse by Genre" section displays genre links using raw database enum values: `horror_and_suspense`, `literary_fiction`, `cozy_fantasy`, `middle_grade` (with underscores). Mixed in are properly formatted names like "Literary Fiction", "Romance", "Science Fiction", "Dark Romance" — suggesting some genres are using the enum key and others are using the display name. This inconsistency looks unprofessional and confusing for patrons.

### [ISSUE] /indie/discover — Curated collection "Summer Reads" says "1 books" (grammar)
Screenshot: screenshots/indie-discover.png

The "Summer Reads" curated collection card reads "1 books" instead of "1 book." Minor but visible grammatical error in a public-facing section.

### [ISSUE] Multiple pages — Inconsistent page titles using old "L/30" branding
Screenshot: (multiple)

Several pages use the old `L/30 - Community Library` title format instead of the current `L30 Community Library` pattern. Affected pages: /rooms, /help, /programs, /digital, /accessibility, /privacy, /donate, /careers, /indie, /indie/author/register. Meanwhile, /catalog uses `Browse the Catalog | L30 Community Library` and other pages use `[Page Name] | L30 Community Library` correctly. The inconsistency means browser tabs show different brand names depending on which page you're on.

### [ISSUE] Login page — Indie Author Collection book icons have no alt text
Screenshot: screenshots/account.png

The login page (shown for /account, /notifications, /suggest-purchase, and all 20 /staff/* routes) displays an "Indie Author Collection" promo section with 6 book icon images. The accessibility snapshot shows these as bare `img` elements with no alt text. Screen reader users would hear six unlabeled images. These should have descriptive alt text or be marked as decorative with `alt=""`.

---

### [NOTE] /about/library — Duplicate staff role "Library Director" for both Marlene Richardson and Margaret Chen
Screenshot: screenshots/about-library.png

The Meet the Staff section lists both "Marlene Richardson — Library Director" and "Margaret Chen — Library Director." A library of this size would not have two Library Directors. One of these is likely a seed data issue — Margaret Chen appears to be from a different seed template. Not a layout bug but would confuse visitors who notice.

### [NOTE] /about/library — Phone number inconsistency between footer and body
Screenshot: screenshots/about-library.png

The contact section at the bottom of the About page lists phone number "(555) 123-4567" while the footer and other pages use "(555) 867-5309." The Rooms page also uses "(555) 123-4567" for the front desk. This may be intentional (main line vs. general) but could confuse patrons. The Contact page clarifies with labeled numbers.

### [NOTE] / (Home) — Announcement "Library Closed for Renovations" may be stale or alarming
Screenshot: screenshots/home.png

The announcements banner includes "Library Closed for Renovations" alongside "New Hours Starting February 1st" (which is now 2 months old). If the library is not actually closed, this announcement would prevent people from visiting. The February hours announcement also appears stale. These should be reviewed for currency.

### [NOTE] /indie/discover — Featured section book cover images are all placeholder icons
Screenshot: screenshots/indie-discover.png

The Featured books row and Staff Picks row on the Discover page show book icon placeholders rather than actual cover images. The accessibility snapshot confirms these are generic `img` elements. The /indie main page and /indie/feed do show actual cover images for the newer titles. This suggests the original seed books lack cover image URLs while newer submissions have them. Not broken, but the discover page is meant to be a visual showcase.

### [NOTE] /rooms — Room type labels are concatenated without spaces
Screenshot: screenshots/rooms.png

The room selection radio buttons show labels like "MakerspaceMeeting Room", "Meeting Room AMeeting Room", "Quiet Study RoomStudy Room", "Study Room 1Study Room" etc. The room name and room type are joined without a separator. For example, it should read "Makerspace — Meeting Room" or just show the room name with the type as a subtitle. This makes the form harder to scan.

---

### [PASS] Pages with no issues

**Public pages (clean renders, proper layouts, good content):**
- /catalog — Full catalog with rich filters (format, reading time, sensory, topic), keyboard shortcuts, quiet mode suggestion. Well-structured.
- /contact — Clean form with labeled fields, system status link, phone directory, directions, parking info. 
- /help — Knowledge base with search, category filters, paginated articles. Well-organized.
- /ask-librarian — Four AI librarian personas with clear specialties, proper ARIA labels, accessible card layout.
- /branches — Branch listing with search, type filter, find-nearby, directions links. Clean.
- /programs — Reading programs with featured program, filters, age groups. Good layout.
- /digital — Comprehensive digital resources page with honest explanations, expandable cards, FAQ section.
- /accessibility — Accessibility statement with assistive tech info, feedback contact, proper structure.
- /privacy — Clear privacy policy with plain-language explanations of cookies and analytics.
- /donate — Donation page with giving levels, fund-a-book, indie vault cards, multiple giving methods.
- /careers — Well-designed careers page with open positions, benefits, application instructions.
- /indie — Full indie catalog with featured book, staff picks, new this week carousel, search, pagination.
- /indie/author/register — Clean auth gate with "Sign In Required" message and breadcrumb navigation.
- /indie/feed — Discovery feed with cover images, genre tags, content ratings, borrow counts.

**Auth-gated pages (all correctly redirect to login):**
- /account, /notifications, /suggest-purchase — Patron pages correctly show login form with Email/Library Card/Magic Link tabs, "Create one now" link, "Forgot Password?" link, and Indie Author Collection promo.
- /staff, /staff/circulation, /staff/book-drop, /staff/patrons, /staff/holds/shelf, /staff/reports, /staff/cataloging, /staff/inventory, /staff/events, /staff/attendance, /staff/program-planning, /staff/positivity, /staff/acquisition, /staff/selection-list, /staff/funds, /staff/vendors, /staff/purchase-requests, /staff/knowledge-base, /staff/analytics, /staff/message-board — All 20 staff pages correctly redirect to the same login screen. Auth guard is working.
- /indie/dashboard — Correctly redirects to login.

---

## Cross-cutting observations

1. **Accessibility infrastructure is strong.** Skip links, breadcrumbs, ARIA landmarks, proper heading hierarchy, screen reader labels on buttons, keyboard shortcut hints, and a quiet mode toggle are present across all public pages.

2. **Login page is well-designed** but the Indie Author Collection promo images need alt text to complete the accessibility story.

3. **CSP policy needs adjustment.** The `connect-src` directive blocks `http://localhost` API calls. This is breaking real content on the homepage and the indie discover editorial section. The frontend is generating `http://localhost` URLs instead of relative or `https://` URLs — likely an environment variable misconfiguration.

4. **The 429 rate limiting during scan** is not a user-facing issue but suggests the scan hit pages too fast. The staff pages behind auth wouldn't trigger API calls anyway, so the 429 is likely from the auth-check endpoint being hammered.

5. **No placeholder/lorem ipsum text found** on any page. All content is real, contextual, and well-written.
