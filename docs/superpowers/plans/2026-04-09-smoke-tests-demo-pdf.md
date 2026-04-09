# Smoke Tests + Demo Mode + PDF Leave-Behind — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Three deliverables: (1) Playwright smoke tests for all 7 sidebar categories, (2) auto-playing guided demo at `/demo/walkthrough`, (3) server-generated 1-page PDF leave-behind for library pitches.

**Tech Stack:** Playwright (existing), React + Tailwind (existing), ReportLab + qrcode (existing in backend)

---

## Part A: Playwright Smoke Tests for Sidebar Categories

**Goal:** After every deploy, verify that every sidebar category's primary page loads without console errors. Catches StaffLayout-in-map bugs, missing imports, and broken routes before they ship.

**Existing patterns:** Follow `e2e/smoke/personas/` structure. Use the `smoke` project in `playwright.config.ts`. Auth fixtures already exist in `e2e/fixtures/`.

---

### Task A1: Create sidebar smoke test file

**Files:**
- Create: `/opt/l30/frontend/e2e/smoke/sidebar-categories.spec.ts`
- Reference: `/opt/l30/frontend/e2e/smoke/personas/` (existing pattern)
- Reference: `/opt/l30/frontend/e2e/fixtures/` (auth fixtures)
- Reference: `/opt/l30/frontend/src/components/staff/UnifiedStaffSidebar.tsx` (route paths)

- [ ] **Step 1: Read existing smoke test pattern**

Read one of the persona smoke tests (e.g., `e2e/smoke/personas/patron.spec.ts`) to understand the test structure, auth setup, and assertion patterns. Also read `e2e/fixtures/` to understand how auth is handled.

- [ ] **Step 2: Create the sidebar smoke test**

Create `e2e/smoke/sidebar-categories.spec.ts` that:

1. Authenticates as an admin user (has access to all 7 categories)
2. For each sidebar category, navigates to the primary route and asserts:
   - Page loads (no network error)
   - No console errors (capture and fail on `console.error`)
   - The `#main-content` element exists
   - Page title or heading contains expected text

The 7 categories and their primary routes to test:

```typescript
const SIDEBAR_ROUTES = [
  { category: 'Dashboard', path: '/staff', expectText: 'Dashboard' },
  { category: 'Front Desk', path: '/staff/circulation', expectText: 'Circulation' },
  { category: 'Collection', path: '/staff/cataloging', expectText: 'Catalog' },
  { category: 'Library', path: '/staff/events', expectText: 'Event' },
  { category: 'Board', path: '/staff/admin/board', expectText: 'Board' },
  { category: 'Reports', path: '/staff/admin/analytics', expectText: 'Analytics' },
  { category: 'Admin', path: '/staff/admin/features', expectText: 'Feature' },
]
```

For each route, the test should:
- Navigate to the URL
- Wait for network idle
- Collect any console errors
- Assert `#main-content` is visible
- Assert the page contains the expected text
- Fail if there are any console.error messages (filter out known noise like React dev warnings)

Follow the existing test patterns exactly — use the same describe/test structure, auth setup, and timeout conventions.

- [ ] **Step 3: Add sub-routes for deeper coverage**

Extend the test with one representative sub-route per category to catch StaffLayout bugs:

```typescript
const SUB_ROUTES = [
  { path: '/staff/checkout/streamlined', expectText: 'Checkout' },
  { path: '/staff/acquisition', expectText: 'Acquisition' },
  { path: '/staff/home-delivery', expectText: 'Home Delivery' },
  { path: '/staff/admin/board-treasurer', expectText: 'Treasurer' },
  { path: '/staff/reports/unified', expectText: 'Report' },
  { path: '/staff/admin/settings', expectText: 'Settings' },
]
```

- [ ] **Step 4: Verify test runs locally**

Run: `cd /opt/l30/frontend && npx playwright test e2e/smoke/sidebar-categories.spec.ts --project=smoke --reporter=list`

Expected: All tests pass. If any fail, investigate and fix the test (not the app — if the app is broken that's a separate issue).

- [ ] **Step 5: Commit**

```bash
git add frontend/e2e/smoke/sidebar-categories.spec.ts
git commit -m "test: add Playwright smoke tests for all 7 sidebar categories"
```

---

## Part B: Guided Demo Walkthrough

**Goal:** A `/demo/walkthrough` page with an auto-advancing scripted tour showing: patron searches → finds indie book → gets a card → author sees payout. Embeddable on landing page. Shareable via URL. Can be paused/resumed.

**Existing:** `/demo` is a signup form, `/demo/dashboard` is a feature toggle page. We're adding `/demo/walkthrough` as a new route alongside them.

**Approach:** Pure frontend — no backend changes. Pre-baked mock data, animated step panels with transitions. Not a real app interaction (too fragile) — scripted panels with screenshots/mockups of each step.

---

### Task B1: Create the walkthrough page component

**Files:**
- Create: `/opt/l30/frontend/src/pages/DemoWalkthroughPage.tsx`
- Modify: `/opt/l30/frontend/src/routes/public.tsx` (add route)

- [ ] **Step 1: Define the walkthrough steps data**

Create the page with these 6 steps (each step has a title, description, and a mockup panel):

```typescript
const STEPS = [
  {
    id: 'search',
    title: 'Patron searches the catalog',
    description: 'A patron types "local fiction" into the catalog search. Indie titles appear alongside the regular collection, with a subtle badge marking them as locally authored.',
    mockup: 'catalog-search', // determines which mockup panel to render
  },
  {
    id: 'discover',
    title: 'They find an indie book',
    description: 'The book detail page shows the author bio, Creative Commons license, and a "Support This Author" section. The eBook is available instantly — no waitlist.',
    mockup: 'book-detail',
  },
  {
    id: 'card',
    title: 'They grab a collectible card',
    description: 'An Access It Now Card costs $25. The patron gets the eBook immediately plus a numbered physical card with original cover art, unique to this library.',
    mockup: 'card-purchase',
  },
  {
    id: 'breakdown',
    title: 'Every dollar is transparent',
    description: 'The patron sees exactly where their $25 goes: $9 to the author, $9 to the library, $2.50 for card printing, $1.75 shipping, $1.03 Stripe, $1.72 platform.',
    mockup: 'price-breakdown',
  },
  {
    id: 'author',
    title: 'The author sees the payout',
    description: 'The author dashboard shows real-time earnings. One library, ten cards sold this month — that\'s $90 in the author\'s pocket from a single title.',
    mockup: 'author-dashboard',
  },
  {
    id: 'library',
    title: 'The library\'s collection grows',
    description: 'Card revenue funds new title purchases. 20 titles generating 2 card sales each per month = $4,320/year in self-sustaining collection growth. No budget impact.',
    mockup: 'library-roi',
  },
]
```

- [ ] **Step 2: Build the walkthrough UI**

The page layout:
- Full-width, centered, max-w-4xl
- Step indicator (dots or numbered pills) at top
- Current step: title + description on left, mockup panel on right (stacked on mobile)
- Auto-advance every 8 seconds (configurable)
- Pause on hover or click
- Play/pause button
- "Previous" / "Next" buttons
- Progress bar at bottom showing auto-advance timer
- Final step has CTA buttons: "I'm a librarian" → /contact, "I'm an author" → /indie/author/register

The mockup panels should be styled HTML mockups (not screenshots) using the app's existing design tokens. They don't need to be functional — just visually representative. Use the same card styles, colors, and fonts as the real app.

Each mockup panel:
- `catalog-search`: A mock search bar with results showing 3 book cards, one with an "Indie" badge
- `book-detail`: A mock book detail with cover, author bio snippet, CC license badge, "Borrow" and "Get Card" buttons
- `card-purchase`: A mock card image (use existing `/images/indie/vault/` assets if available) with price and "Add to Cart"
- `price-breakdown`: Reuse the `PriceBar` component from `IndieVaultSubscriptionPage.tsx` with the $25 card breakdown
- `author-dashboard`: A mock stats grid showing earnings ($90 this month, $540 YTD), books (1 title), libraries (1)
- `library-roi`: A mock ROI card showing $200 invested → $4,320/yr revenue with a simple chart mockup

Use `motion-safe:animate-` classes for transitions between steps. Respect `prefers-reduced-motion`.

- [ ] **Step 3: Add the route**

In `/opt/l30/frontend/src/routes/public.tsx`, add:

```tsx
const DemoWalkthroughPage = lazy(() => import('../pages/DemoWalkthroughPage'))
```

And in the routes:

```tsx
<Route path="demo/walkthrough" element={<DemoWalkthroughPage />} />
```

Place it near the existing demo routes (around line 317-318).

- [ ] **Step 4: Add usePageMeta**

```typescript
usePageMeta({
  title: 'See How It Works',
  description: 'Watch a 60-second walkthrough of the Indie Author Vault — from patron search to author payout.',
  canonicalPath: '/demo/walkthrough',
  ogTitle: 'Indie Author Vault — See How It Works',
  ogDescription: 'Patron searches, discovers indie book, grabs a collectible card. Author gets paid. Library collection grows. 60-second walkthrough.',
})
```

- [ ] **Step 5: Build and verify**

Build frontend, navigate to `/demo/walkthrough`, confirm:
- All 6 steps render with mockups
- Auto-advance works (8s per step)
- Pause on hover works
- Previous/Next buttons work
- Final CTA buttons link correctly
- Mobile layout stacks properly
- Dark mode works

- [ ] **Step 6: Commit**

```bash
git add frontend/src/pages/DemoWalkthroughPage.tsx frontend/src/routes/public.tsx
git commit -m "feat: add guided demo walkthrough at /demo/walkthrough

6-step auto-advancing tour: patron search → indie book → card purchase →
price breakdown → author payout → library ROI. Embeddable, shareable,
pause on hover. Pure frontend with mock data."
```

---

## Part C: 1-Page PDF Leave-Behind

**Goal:** A server-generated PDF that a librarian can print or email after a pitch meeting. Always current (generated on demand). Contains: OverDrive comparison table, budget impact graphic, two-step setup, QR code to website.

**Existing:** ReportLab is installed and used in 8+ services. qrcode library is installed. Follow the pattern in `backend/app/services/board_pdf.py`.

---

### Task C1: Create the PDF generation service

**Files:**
- Create: `/opt/l30/backend/app/services/library_pitch_pdf.py`
- Reference: `/opt/l30/backend/app/services/board_pdf.py` (existing ReportLab pattern)

- [ ] **Step 1: Read the existing board_pdf.py pattern**

Read `/opt/l30/backend/app/services/board_pdf.py` to understand:
- How ReportLab is used (imports, canvas vs platypus, page setup)
- How BytesIO buffers are used
- The return type (bytes)

- [ ] **Step 2: Create the pitch PDF service**

Create `/opt/l30/backend/app/services/library_pitch_pdf.py` with a single function:

```python
async def generate_library_pitch_pdf() -> bytes:
```

The PDF should be a single US Letter page (8.5" x 11") with:

**Header (top 1.5 inches):**
- L30 logo (text-based if no image: "L30" in large serif font + "Indie Author Vault" subtitle)
- Tagline: "Indie books. Fair royalties. Your library's catalog, expanded."

**Section 1: Why It's Different (left column, ~3 inches tall)**
A comparison table:

| | OverDrive | L30 Indie Vault |
|---|---|---|
| Cost per eBook | $15-65 (license) | $10 (own forever) |
| License term | 1-2 years / 26 checkouts | Perpetual |
| Author royalty | ~10-25% | 94% |
| Platform fee | Yes | $0 |
| Listing fee | N/A | $0 |
| Local authors | Rarely | Primary focus |

**Section 2: Budget Impact (right column, ~3 inches tall)**
A simple box showing:
- "Start with $200 → Buy 20 indie titles"
- "Card revenue: ~$360/month (40 cards across all titles)"  
- "Year 1: $4,320 in self-sustaining revenue"
- Small footnote: "Assumes 2 card sales per title per month"

**Section 3: How to Get Started (bottom, full width, ~2 inches)**
Two steps:
1. "We send you an OPDS feed URL. Add it to your ILS (Palace Project, SimplyE, or any OPDS reader)."
2. "Your patrons see indie titles in the catalog alongside your regular collection. Done."

**Footer:**
- QR code (generated with qrcode library) pointing to `https://l30.org/indie/vault/subscribe`
- Contact: "Questions? hello@l30.org"
- URL: "l30.org/indie"

Use ReportLab's `canvas` approach (not platypus) for precise single-page layout. Use `reportlab.lib.colors` for the orange accent color (#D4783C or closest).

- [ ] **Step 3: Verify PDF renders correctly**

Write a quick test script or use the Python REPL to generate the PDF and save to /tmp:

```python
import asyncio
from app.services.library_pitch_pdf import generate_library_pitch_pdf

async def test():
    pdf_bytes = await generate_library_pitch_pdf()
    with open('/tmp/pitch.pdf', 'wb') as f:
        f.write(pdf_bytes)
    print(f"Generated {len(pdf_bytes)} bytes")

asyncio.run(test())
```

Open the PDF and verify layout, text, table, QR code.

- [ ] **Step 4: Commit**

```bash
git add backend/app/services/library_pitch_pdf.py
git commit -m "feat: add library pitch PDF generation service

Single-page leave-behind with OverDrive comparison table, budget
impact projection, 2-step setup guide, and QR code. Generated
on demand with ReportLab."
```

### Task C2: Create the API endpoint

**Files:**
- Create: `/opt/l30/backend/app/api/v1/library_pitch.py`
- Modify: `/opt/l30/backend/app/api/v1/registry.py` (register router)

- [ ] **Step 1: Create the router**

Create `/opt/l30/backend/app/api/v1/library_pitch.py`:

```python
"""Library pitch PDF endpoint — generates a 1-page leave-behind for librarian meetings."""

from fastapi import APIRouter
from fastapi.responses import Response

from ...services.library_pitch_pdf import generate_library_pitch_pdf

router = APIRouter(prefix="/library-pitch", tags=["library-pitch"])


@router.get("/pdf", response_class=Response)
async def get_pitch_pdf():
    """Generate and return the library pitch PDF."""
    pdf_bytes = await generate_library_pitch_pdf()
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": "inline; filename=l30-indie-vault-overview.pdf",
            "Cache-Control": "public, max-age=3600",
        },
    )
```

- [ ] **Step 2: Register the router**

In `/opt/l30/backend/app/api/v1/registry.py`, add under core routers (no feature guard — this is a public marketing asset):

```python
library_pitch = _lazy_import('app.api.v1.library_pitch')
app.include_router(library_pitch.router, prefix="/api/v1")
```

- [ ] **Step 3: Build and test**

Rebuild backend, then test:

```bash
curl -s http://localhost:8081/api/v1/library-pitch/pdf -o /tmp/pitch.pdf
file /tmp/pitch.pdf
```

Expected: `PDF document, version 1.4` (or similar)

- [ ] **Step 4: Add a download link to the vault page**

In `/opt/l30/frontend/src/pages/IndieVaultSubscriptionPage.tsx`, add a download link in the CTA section at the bottom:

```tsx
<a
  href="/api/v1/library-pitch/pdf"
  target="_blank"
  rel="noopener noreferrer"
  className="inline-flex items-center justify-center gap-2 px-8 py-3 border-2 border-earth-300 dark:border-earth-600 text-earth-700 dark:text-earth-300 rounded-lg hover:bg-earth-100 dark:hover:bg-earth-800 font-semibold transition-colors"
>
  Download 1-page overview (PDF)
  <ChevronRight className="w-4 h-4" />
</a>
```

Add it as a 4th CTA button after the existing three.

- [ ] **Step 5: Commit**

```bash
git add backend/app/api/v1/library_pitch.py backend/app/api/v1/registry.py frontend/src/pages/IndieVaultSubscriptionPage.tsx
git commit -m "feat: add /api/v1/library-pitch/pdf endpoint + download link

Public endpoint generates 1-page PDF leave-behind for library pitches.
Added download button to vault subscription page."
```
