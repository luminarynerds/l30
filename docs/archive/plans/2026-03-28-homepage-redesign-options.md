# L30 Homepage Redesign — Block Diagram Mockups

Two structural options for the homepage vs. dashboard question. Section-level layouts, not pixel-perfect wireframes. Goal is to compare information architecture.

![Mockup screenshot](2026-03-28-homepage-redesign-mockup.png)

## Option A: Shorter Homepage, Dashboard Stays

Keep personalized content on homepage. Collapse the massive card grids into a single tabbed "Explore" section. Page goes from ~12 sections to ~8.

| Section | Name | Notes |
|---------|------|-------|
| 1 - Above the fold | Hero + Status Bar | "The Best Things in The Creek are Free" - Open Now - Hours. 4 CTAs: Get Your Card, Book a Space, Borrow a Hotspot, Print & Scan |
| 2 - Above the fold | Catalog Search + Quick Links | Search bar + Digital Resources, Upcoming Events, Makerspace Hours |
| 3 - Kept | Announcements | Dismissible banners - time-neutral titles (already shipped) |
| 4 - Kept | Just Had a Baby? + I Need Help With... | Parent Mentors callout + 8 action links (Printing, Job Search, Get a Card, etc.) |
| 5 - Kept + Clarified | Community Pulse (Personal + Public) | Public: items checked out "across the whole library," 2-3 upcoming events, popular book. Personal: "YOUR Reading Challenge" - clearly labeled as Janet's data. Status: Open until 18:00 |
| 6 - Kept | Hours / Location + Library of Things | When We're Open, Where to Find Us, cake pans & tools (already moved up) |
| 7 - Restructured | Explore the Library | **CHANGED.** Replaces Popular Destinations + Read & Discover (5 cards) + Learn & Create (4 cards) + Get Help (5 cards) = 14 cards across 3 grids. New structure: Tabbed component with 3 tabs - "Read" / "Learn" / "Get Help" - each showing 4-5 links. Same content, ~60% less vertical space. "New Patron" and "Place a Hold" become compact CTAs, not full-width cards. |
| 8 - Kept | Quick Answers + Crisis Resources | FAQ accordion + "Not sure where to start?" + 211/988 (visually separated) |
| 9 - Kept | Coming Up + Just Added + Quote + Footer | Events list, new catalog items, Ciardi quote, donate CTA, footer nav |

**Result:** ~9 sections, ~5-6 scrolls on desktop (down from ~12 sections, ~8+ scrolls)

---

## Option B: Homepage + Dashboard Split

Homepage is the public front door only. All personalized content moves to /account. Dramatically shorter and more focused.

| Section | Name | Notes |
|---------|------|-------|
| 1 - Above the fold | Hero + Status Bar | Same as Option A |
| 2 - Above the fold | Catalog Search + Quick Links | Same as Option A |
| 3 - Kept | Announcements | Dismissible banners - time-neutral titles |
| 4 - Kept | Just Had a Baby? + I Need Help With... | Parent Mentors callout + 8 action links |
| 5 - Kept | Hours / Location + Library of Things | When We're Open, Where to Find Us, cake pans & tools |
| 6 - New | What Can You Do Here? | **NEW.** Replaces Popular Destinations + all 3 card grids (14 cards total). Structure: 6-8 top tasks as icon+label links in a tight grid: Browse Catalog - Digital Resources - Events - Makerspace - Kids & Teens - Book Clubs - Get Help - Legal Aid. No descriptions. No cards. Just scannable links. One click away, zero ambiguity. |
| 7 - Elevated | Quick Answers + Crisis Resources | **ELEVATED.** Now reachable in ~3 scrolls instead of ~7. FAQ + "Not sure where to start?" stays. + 211/988 |
| 8 - Kept | Coming Up + Just Added + Quote + Footer | Events (2-3 shown), new catalog items, Ciardi quote, donate, footer |

**Removed from homepage:** Community Pulse - personal data (YOUR Reading Challenge, Holds) moves to /account dashboard. Ambient community stats (checked-out count, popular books) can optionally remain as a slim single-line widget.

**Result:** Homepage ~8 sections, ~3-4 scrolls on desktop. /account: dedicated personal dashboard (new page).

### New Page: /account Dashboard

**My Library Dashboard** - Janet's personal space. Accessible from "Janet" nav button (already exists).

Contains: YOUR Reading Challenge - Checked-out items & due dates - Holds - Borrowing history - Saved lists - Notifications

This is where Community Pulse lives for logged-in users. Clear ownership: "This is your stuff."

---

## Key Tradeoffs for the Meeting

**Option A is the safer bet.** It preserves the "living homepage" feel that makes L30's site distinctive - the real-time checked-out count, the reading challenge, the community pulse. The tabbed "Explore" component saves significant vertical space while keeping everything one click (or one tab switch) away. Risk: the personal/public data still shares a page, and the dashboard section still requires explanation.

**Option B is the cleaner architecture.** It draws a hard line between "front door" and "my stuff." A first-time visitor and a 10-year patron see the same homepage. The personalized experience gets its own space that can grow (saved lists, borrowing history, recommendations) without bloating the homepage. Risk: the homepage loses the ambient community dashboard quality that makes it feel alive and differentiated. Engineering cost is higher - new /account page to build.

**The middle ground worth exploring:** Option B's structure, but keep one small ambient widget on the homepage - a single line like "37 items checked out across the whole library today - Board Game Night in 5h" as a community heartbeat. All personal data (reading challenge, holds) lives exclusively on /account. You get the clean separation without losing the warmth.

**What Carol will probably say:** She'll want crisis resources more reachable (Option B helps), Parent Mentors to stay high (both options keep it), and she'll miss the reading challenge on the homepage but agree it makes more sense on /account when she thinks about patron privacy. The "middle ground" single-line heartbeat will probably land well with her - it keeps the community feel without the confusion.
