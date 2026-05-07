<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# 60-Second Demo Video Script

## Purpose
Show librarians and indie authors the complete ebook lending flow in under 60 seconds.
Embed on "How It Works" page. Captions, no narration.

---

## Scene 1: OPDS Feed in Palace Project (0:00–0:12)
**Caption:** "Add one URL to your library app. That's it."

1. Open Palace Project (or Thorium Reader) on desktop
2. Paste OPDS feed URL: `https://metislib.com/api/v1/opds/catalog`
3. Show the feed loading — categories appear: New Additions, Popular, Indie Authors, All Titles
4. Click "All Titles" — grid of ebook covers populates

**Why:** Proves interoperability. Librarians use Palace Project. This is their language.

---

## Scene 2: Patron Browses the Catalog (0:12–0:25)
**Caption:** "228 titles. Public domain classics. Indie originals."

1. Switch to browser → https://l30.org/ebooks
2. Show the Digital Library page — Featured carousel, Trending section
3. Click the filter: "Indie" — catalog filters to indie ebooks only
4. Type "Venetians" in search → results narrow to "The Venetians" by M.E. Braddon
5. Click the ebook card

**Why:** Shows the patron experience — modern, fast, searchable.

---

## Scene 3: Patron Borrows an Ebook (0:25–0:40)
**Caption:** "Borrow in one click. 21-day loan. Auto-returns."

1. On ebook detail page: show cover, title, author, 4.0★ rating
2. Show availability: "8 copies available"
3. Click "Read Now" button
4. Success toast: "Ebook borrowed successfully!"
5. "Download Ebook" button appears → click it
6. File downloads (`.epub` or `.lcpl` license)

**Why:** Proves the lending model works end-to-end. One click, real file.

---

## Scene 4: Indie Author Dashboard (0:40–0:52)
**Caption:** "Authors earn $9.41 per $10 checkout. Track every borrow."

1. Switch to author dashboard (logged in as indie author)
2. Show stats: Published books count, Total borrows, Avg rating, Total earned
3. Show book list with "Published" badges
4. Click "Earnings" → show per-book breakdown and transaction history
5. Highlight: earnings are transparent, per-borrow, no hidden fees

**Why:** This is the pitch to authors. Math, not promises.

---

## Scene 5: Closing (0:52–0:60)
**Caption:** "Your catalog. Your authors. Your community."

1. Show the indie author profile page — bio, books, verified badge
2. Quick montage: OPDS feed → catalog → borrow → earnings
3. End card: MetisLib logo + "metislib.com" + "For libraries and indie authors"

---

## Technical Notes

### URLs to visit in recording
| Step | URL | Notes |
|------|-----|-------|
| OPDS feed | `https://metislib.com/api/v1/opds/catalog` | In Palace Project app |
| Ebooks catalog | `https://l30.org/ebooks` | Hero + featured + trending |
| Search result | `https://l30.org/ebooks?q=Venetians` | Live-filters as you type |
| Ebook detail (open access) | `https://l30.org/ebooks/1` | The Venetians — has cover, 8 copies |
| Indie ebook (with cover) | `https://l30.org/indie/book/the-quiet-ones-4` | Use this, NOT /ebooks/109 (no cover) |
| Author profile | `https://l30.org/indie/author/amara-osei` | Name-only slug works! |
| Indie landing | `https://l30.org/indie` | Featured book + staff picks |
| Author dashboard | `https://l30.org/indie/dashboard` | Auth required |
| Author earnings | `https://l30.org/indie/earnings` | Auth required |

### Visual quality notes from Chrome walkthrough (Apr 6)
- `/ebooks` — **Polished**. No issues.
- `/ebooks` search — **Polished**. Live filter is smooth.
- `/ebooks/1` — **Polished**. Cover, rating, borrow button all render.
- `/ebooks/109` — **Needs cover**. Placeholder icon only. Use `/indie/book/the-quiet-ones-4` instead.
- `/indie` — **Polished**. Featured book, staff picks, new this week.
- `/indie/author/amara-osei` — **Polished**. Bio, 3 books, verified badge, follow button.
- `/indie/author/browse` — **Mostly polished**. Some authors show 0 books, repeated staff quotes.
- All pages have consistent dark-glass design, skip links, keyboard navigation.

### What's working in production right now
- ✅ OPDS feed (Atom+XML, Palace Project compatible)
- ✅ Catalog browsing (228 ebooks, featured, trending, search, filters)
- ✅ Ebook detail pages (both open access and indie)
- ✅ Borrow flow (mock client returns access_id + download_url)
- ✅ Author profiles with book listings
- ✅ AMA sessions (1 archived session)
- ✅ Indie ebook slugs (name-based resolution, no trailing ID needed)

### What needs a real account for recording
- Author dashboard + earnings page (requires logged-in indie author)
- Borrow button (requires logged-in patron)
- Download flow (requires active borrow)

### Suggested recording tools
- OBS Studio (free, screen recording with region select)
- Or QuickTime Player (Mac) → File → New Screen Recording
- Add captions in Kapwing (free tier) or CapCut
- Export as MP4, embed via `<video>` tag on site (no YouTube needed)

### Demo account (verified working)
Login: `patron.reader@l30.org` / `Patron123!`
- This account is linked to indie author **J.T. Morales** (2 published books, 22 borrows, 4.2 avg rating)
- Can borrow ebooks (tested: access_id returned, checkout tracked)
- Can view author dashboard at `/indie/dashboard`
- Can view earnings at `/indie/earnings` ($4.05 total across 11 months)

### Pre-flight checklist (all verified Apr 6)
- [x] OPDS feed at `metislib.com` returns 200 with valid Atom+XML
- [x] Catalog browsing: 228 ebooks, featured/trending/search all work
- [x] Ebook detail: covers load, ratings show, borrow button functional
- [x] Borrow flow: POST returns access_id + "granted" status
- [x] My Checkouts: returns active borrows list
- [x] Author dashboard API: returns stats (books, borrows, ratings)
- [x] Author earnings API: returns timeseries + $4.05 total
- [x] Indie ebook detail: `/ebooks/109` returns 200 (fixed this session)
- [x] Author profile: `/indie/author/amara-osei` works (name-only slug)
- [x] `/indie/authors` redirects to `/indie/author/browse`
- [ ] Palace Project app test (need to install Palace and add feed URL)
- [ ] Screen recording tool installed
