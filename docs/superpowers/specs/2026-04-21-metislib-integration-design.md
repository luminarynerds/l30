# MetisLib Integration: L30 Indie Collection Migration

**Date:** 2026-04-21
**Status:** Draft
**Scope:** Migrate L30's standalone indie ebook system to use MetisLib as the single backend for indie authors, ebooks, lending, and payouts.

## Context

L30 currently runs two parallel indie ebook systems:

1. **Local indie system** -- 19 authors, 32 ebooks in L30's database. Full author portal (registration, applications, verification, MARC cataloging, Stripe payouts, royalties, lending). Frontend at `/indie/*`.
2. **MetisLib proxy** -- Already enabled (`METISLIB_ENABLED=true`, `METISLIB_MOCK=false`), pointing at `http://metislib-backend:8000`. Proxy layer at `/api/v1/ebooks/*` with search, checkout, returns, featured collections.

MetisLib has 64 authors, 141 ebooks, its own author portal, screening pipeline, Stripe Connect payouts, and a library-facing API.

Both systems have their own `IndieAuthor`, `IndieEbook`, `IndieEbookBorrow` tables. L30's `IndieEbook` has a `metislib_ebook_id` FK column for future sync, but it's unused.

## Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| What happens to L30's 19 authors/32 ebooks? | Migrate to MetisLib | Single source of truth |
| Where do authors register/manage books? | MetisLib (metislib.org) | One portal, one Stripe integration |
| How does L30 show indie catalog? | Full MetisLib proxy (existing layer) | Already built, same server, no latency concern |
| Local cache layer? | No | Adds sync complexity for a problem we don't have |
| Cutover strategy | Hard cutover | Low stakes (demo/pilot), no real active borrows |

## What Changes

### 1. Data Migration (L30 -> MetisLib)

Migrate L30's 19 indie authors and 32 ebooks into MetisLib's database.

**Authors:**
- L30 `IndieAuthor` maps to MetisLib `IndieAuthor`
- Fields that map directly: `pen_name` -> `display_name`/`pen_name`, `bio`, `profile_image_url`, `verification_status`, `stripe_account_id`
- L30 authors are tied to `user_id` (L30 patron accounts). MetisLib authors have their own `email`/`password_hash`. Migration must create MetisLib author accounts using the email from L30's `User` table.
- Skip authors with `verification_status` != VERIFIED (don't migrate unfinished applications)

**Ebooks:**
- L30 `IndieEbook` maps to MetisLib `IndieEbook`
- Fields that map: `title`, `description`, `genre`, `cover_url`, `isbn`, `language`, `word_count`, `content_rating`, `content_warnings`, `subjects`, `file_format`, `lending_enabled`, `total_copies`, `borrow_duration_days`
- Only migrate ebooks with `submission_status` = APPROVED
- Ebook files: L30 stores files locally. These need to be copied/uploaded to MetisLib's storage.
- After migration, update L30's `IndieEbook.metislib_ebook_id` with the new MetisLib ID (for reference during transition)

**What NOT to migrate:**
- Borrow history (no active borrows to preserve)
- Royalty/payout history (reset -- this is a demo system)
- MARC cataloging data (can be re-cataloged in MetisLib)
- Draft/declined submissions
- Author applications and review call history

### 2. L30 Frontend Changes

**Remove/redirect author portal pages:**
- `/indie/author/register` -> redirect to `https://metislib.org/author/register`
- `/indie/dashboard` -> redirect to `https://metislib.org/author/dashboard`
- `/indie/earnings` -> redirect to `https://metislib.org/author/earnings`
- `/indie/analytics` -> redirect to `https://metislib.org/author/analytics`
- `/indie/tax` -> redirect to `https://metislib.org/author/tax`
- `/indie/book/new` -> redirect to `https://metislib.org/author/books/new`
- `/indie/book/edit/:id` -> redirect to MetisLib equivalent
- `/indie/audiobooks/upload` -> redirect to MetisLib

**Keep (patron-facing, backed by MetisLib proxy):**
- `/indie` -- catalog browsing (already uses MetisLib proxy via `/api/v1/ebooks`)
- `/indie/discover`, `/indie/feed`, `/indie/genre/:genre` -- discovery
- `/indie/book/:slug` -- book detail
- `/indie/author/:slug` -- author profile (read-only, from MetisLib)
- `/indie/author/browse` -- browse authors
- `/indie/my-borrows` -- patron's active borrows
- `/indie/collection/:slug` -- curated collections (local curation, MetisLib ebook data)
- `/indie/reading-lists` -- patron reading lists

**Remove entirely (L30 staff admin):**
- Staff indie review queue (submissions now go through MetisLib's screening)
- Staff author management pages
- Staff indie curation that references local ebook IDs (update to use MetisLib IDs)

### 3. L30 Backend Changes

**Keep:**
- `metislib_ebooks.py` -- the proxy layer (`/api/v1/ebooks/*`). This is the primary integration point.
- `metislib_client.py` -- the HTTP client to MetisLib
- `metislib_amas.py` -- AMA integration (already uses MetisLib client)
- `EbookFeatured`, `EbookCollection`, `EbookCollectionItem` models -- local curation tables that reference MetisLib ebook IDs
- `EbookCheckoutLog` -- local audit log of patron checkout events

**Remove (after migration):**
- `/api/v1/indie/*` routes -- the entire local indie API (authors, ebooks, content, lending, review, catalog, marc, engagement, tax, application)
- `IndieAuthor`, `IndieEbook`, `IndieEbookBorrow`, `IndieEbookWaitlist`, `IndieEbookVersion` models -- local indie tables
- `RoyaltyTransaction`, `AuthorBalance`, `AuthorPayoutHistory`, `AuthorPayoutSettings` models -- royalty system
- `IndieEngagement`, `IndieReadingList` models (if patron reading lists can move to MetisLib; otherwise keep locally)
- `indie_admin_*.py` routes -- staff admin for local indie system
- `metislib_mock.py` -- mock service (no longer needed)
- `metislib_publish_service.py` -- local publish-to-MetisLib bridge (authors publish directly on MetisLib now)
- Seed files: `seed_indie_ebooks.py`, `seed_indie_data.py`

**Update:**
- `indie_procurement.py` -- if L30 staff need to license specific MetisLib titles for their collection, this may need to call MetisLib's licensing API instead of local tables
- Feature flags: remove `metislib_mock` config, keep `metislib_enabled` as a kill switch

### 4. MetisLib Changes

**Minimal changes needed:**
- Ensure L30 is registered as a Library in MetisLib (check `METISLIB_LIBRARY_ID=1`)
- Ensure L30 has appropriate `LibraryIndieLicense` records for the migrated ebooks (so L30 can lend them)
- Verify the API endpoints L30's proxy layer calls all work correctly with real data

### 5. Database Migration

**Migration script (run on MetisLib):**
1. Read verified authors from L30's database
2. Create corresponding `IndieAuthor` records in MetisLib
3. Read approved ebooks from L30's database
4. Create corresponding `IndieEbook` records in MetisLib (status=APPROVED)
5. Copy ebook files to MetisLib storage
6. Create `LibraryIndieLicense` records for L30 (library_id=1) for each migrated ebook

**Migration script (run on L30):**
1. Update `IndieEbook.metislib_ebook_id` with new MetisLib IDs
2. Update `EbookFeatured` and `EbookCollectionItem` to reference MetisLib IDs

**Alembic migration (L30):**
- Don't drop tables immediately. Mark them as deprecated.
- Drop in a follow-up migration after confirming everything works.

## What Stays the Same

- **Patron accounts** -- L30 patrons still log in to l30.org. Their identity is hashed (`X-Patron-Ref`) when calling MetisLib.
- **Public domain ebooks** -- already served through MetisLib proxy
- **Local curation** -- featured ebooks, collections, staff picks remain L30-specific
- **The `/ebooks/*` API surface** -- frontend doesn't change its API calls
- **OPDS feed** -- L30 can proxy MetisLib's OPDS feed or use its own

## Risks

| Risk | Mitigation |
|------|------------|
| MetisLib API down = L30 indie catalog down | Both on same server, coupled anyway. Add circuit breaker (already exists in client). |
| Author data loss during migration | Run migration script with dry-run first. Verify counts match. |
| Ebook files not transferred | Verify file hashes match after copy. |
| Frontend pages still reference local API | Grep for `/indie/` API calls, ensure all point to proxy layer. |
| Existing bookmarks/links to L30 author pages break | Redirects handle this. |

## Success Criteria

- All 19 L30 verified authors exist in MetisLib with correct profiles
- All approved L30 ebooks are borrowable through MetisLib
- L30 patron can browse, borrow, and return indie ebooks via l30.org
- Author portal pages redirect to metislib.org
- No references to local `IndieAuthor`/`IndieEbook` tables in active L30 code
- L30's featured collections still render correctly with MetisLib ebook data
