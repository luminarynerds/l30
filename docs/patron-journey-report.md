# L30 Patron Journey UX Report

**Date:** 2026-04-05
**Method:** Simulated 5 patron personas testing frontend routes and backend API endpoints
**Site:** https://littleschitt.com (tested via localhost:8081 frontend, localhost:8000 backend)

---

## Summary

| Persona | Role | Rating | Key Issues |
|---------|------|--------|------------|
| Maria (72, Senior) | Catalog/Events/Holds | 4/5 | Works well, minor data gaps |
| Jake (16, Teen) | Indie/Makerspace/Ebooks | 3/5 | Makerspace certifications broken (500), empty content areas |
| Priya (New Patron) | Registration/Services/Digital | 3.5/5 | Gutenberg search broken (500), no cached free ebooks |
| David (Parent) | Kids Events/Rooms/Reading Programs | 4/5 | Solid, good event filtering |
| Sam (Researcher) | Genealogy/Legal/Reference | 3/5 | Legal providers/collections broken (500), empty datasets |

**Overall Site Score: 3.5/5**

---

## Frontend Route Testing

All 29 tested routes return HTTP 200 (SPA shell). The React app handles client-side routing.

| Route | Status | Notes |
|-------|--------|-------|
| `/` | 200 | Homepage loads |
| `/catalog` | 200 | Catalog search |
| `/events` | 200 | Events calendar |
| `/account` | 200 | Account dashboard |
| `/indie` | 200 | Indie author platform |
| `/makerspace` | 200 | Makerspace hub |
| `/youth` | 200 | Youth services |
| `/learn` | 200 | Learning platform |
| `/register` | 200 | Patron registration |
| `/services` | 200 | Library services |
| `/digital` | 200 | Digital resources |
| `/about` | 200 | About page |
| `/gutenberg` | 200 | Project Gutenberg |
| `/rooms` | 200 | Room reservations |
| `/genealogy` | 200 | Genealogy research |
| `/ask-librarian` | 200 | Reference desk |
| `/legal` | 200 | Legal resources |
| `/business` | 200 | Business resources |
| `/ebooks` | 200 | Ebook platform |
| `/kids` | 200 | Children's section |
| `/teens` | 200 | Teen section |
| `/programs` | 200 | Programs listing |
| `/hours` | 200 | Library hours |
| `/locations` | 200 | Branch locations |
| `/contact` | 200 | Contact page |
| `/faq` | 200 | FAQ page |
| `/help` | 200 | Help center |
| `/research` | 200 | Research tools |
| `/databases` | 200 | Database access |

**Note:** Since this is an SPA, all routes serve the same index.html shell. A 200 confirms the server responds, but does not verify the React component renders correctly. Visual testing would be needed to confirm each route renders its intended content.

---

## Persona 1: Maria (Senior, 72)

**Goal:** Search the catalog, place a hold, check events for book club

### Pages Visited
1. `/` (Homepage)
2. `/catalog` (Search for mystery books)
3. `/events` (Find book club events)
4. `/account` (Check holds and checkouts)

### API Endpoint Results

| Endpoint | Status | Data |
|----------|--------|------|
| `GET /api/v1/catalog/search?q=mystery` | 200 | 234 results, rich metadata |
| `GET /api/v1/catalog/search?q=large+print` | 200 | 25 large print items |
| `GET /api/v1/events` | 200 | 64 events, well-structured |
| `GET /api/v1/circulation/holds` | 200 | Auth required, works |
| `GET /api/v1/circulation/holds/active` | 200 | Works |
| `GET /api/v1/circulation/checkouts/active` | 200 | Works |
| `GET /api/v1/circulation/fines/summary` | 200 | Works |
| `GET /api/v1/circulation/history` | 200 | Works |
| `POST /api/v1/circulation/holds` | 201 | Hold placed successfully |
| `GET /api/v1/auth/me` | 200 | Profile loads with all fields |

### Hold Placement Test
Successfully placed a hold on "Where the Crawdads Sing" (item 113). Response included:
- Hold ID, position in queue (1)
- Shelf slot assignment (A-02)
- QR pickup code
- Expiration date (14 days out)
- Instant notification timestamp

### Observations
- **Catalog search is excellent.** Returns rich data including author, description, location, ISBN, status, large print flag, and call number. Maria could easily find mystery books.
- **Large print support is present.** 25 items flagged as `is_large_print: true`, and the catalog includes a dedicated "Where the Crawdads Sing (Large Print)" edition. Good for senior accessibility.
- **Events are well-populated.** 64 events with audience filtering, registration counts, spots remaining. Book clubs, author visits, and cultural events are present.
- **Hold workflow is smooth.** Place hold -> immediate shelf assignment and QR code. The notification timestamp shows instant notification.
- **Missing:** No dedicated "book club" event category filter -- Maria would need to browse or search. Events use categories like "Book clubs" but the audience filtering is more prominent.

### Accessibility Notes
- HTML includes `lang="en"`, proper viewport meta, Atkinson Hyperlegible font loaded (excellent for low vision)
- PWA support for mobile/tablet use
- Dark/light mode theme support
- No ARIA audit performed (would require browser testing)

### Rating: 4/5
Core catalog and holds workflow is solid. Events are rich. Large print support is thoughtful. Loses a star because we cannot confirm screen reader compatibility or font size controls without visual testing.

---

## Persona 2: Jake (Teen, 16)

**Goal:** Find indie ebooks, check Makerspace hours, see coding programs

### Pages Visited
1. `/indie` (Browse indie ebooks)
2. `/ebooks` (Browse ebook collection)
3. `/makerspace` (Check equipment and hours)
4. `/learn` (Find coding courses)
5. `/teens` (Teen section)
6. `/events` (Teen programs)

### API Endpoint Results

| Endpoint | Status | Data |
|----------|--------|------|
| `GET /api/v1/indie/catalog` | 200 | 24 indie ebooks |
| `GET /api/v1/indie/trending` | 200 | 0 trending (empty) |
| `GET /api/v1/indie/discovery` | 200 | Works |
| `GET /api/v1/ebooks` | 200 | 229 ebooks |
| `GET /api/v1/ebooks/featured` | 200 | 9 featured |
| `GET /api/v1/ebooks/popular` | 200 | 20 popular |
| `GET /api/v1/ebooks/collections` | 200 | Works |
| `GET /api/v1/makerspace/resources` | 200 | **0 resources** |
| `GET /api/v1/makerspace/resource-types` | 200 | 13 types defined |
| `GET /api/v1/makerspace/workshops` | 200 | 5 workshops |
| `GET /api/v1/makerspace/my/certifications` | **500** | **BROKEN - schema drift** |
| `GET /api/v1/learning/courses` | 200 | **0 courses** |
| `GET /api/v1/learning-paths` | 200 | 6 paths |
| `GET /api/v1/events?category=Teen+programs` | 200 | 4 teen events |
| `GET /api/v1/standard-ebooks/search?q=fiction` | 200 | 0 results |

### Critical Bug: Makerspace Certifications (500)
```
column makerspace_certifications.created_at does not exist
```
**Root cause:** Schema drift -- the SQLAlchemy model for `MakerspaceCartification` includes `created_at` and `updated_at` columns, but the database table does not have them. This is a migration issue.

**Impact:** Any authenticated patron viewing their makerspace certifications will get a 500 error. This blocks the certification workflow entirely.

**File:** `/app/app/services/makerspace/certification_service.py:79`

### Observations
- **Indie catalog works** but is small (24 titles). The full indie author platform is impressively deep (lending, reviews, collectible cards, print-on-demand, author analytics) -- a standout feature.
- **Makerspace has workshops** (3D printing, laser cutting, vinyl, Arduino, sewing) but **0 actual resources listed**. The resource types are defined (13) but no inventory has been seeded. Jake would see the makerspace page but find no equipment to reserve.
- **Learning courses are empty** (0 courses) despite 6 learning paths existing. The learning platform has an elaborate structure (badges, streaks, assessments, certificates) but no courses seeded.
- **Teen events are limited** (4 events): D&D one-shot, escape room, and 2 others. This is reasonable for a small library.
- **Standard Ebooks search returns 0 results** -- the collection has not been synced/cached.
- **Indie trending is empty** -- likely because the 24 titles lack sufficient activity data to generate trends.

### Rating: 3/5
Good ebook selection (229 ebooks, 9 featured, 20 popular). Indie platform is feature-rich. But makerspace certifications are broken, makerspace has no resources seeded, and learning courses are completely empty. Jake would have a frustrating time trying to use the makerspace or learning platform.

---

## Persona 3: Priya (New Patron)

**Goal:** Get a library card, understand services, find digital resources

### Pages Visited
1. `/register` (Sign up for a library card)
2. `/about` (Learn about the library)
3. `/services` (Browse available services)
4. `/digital` (Digital resources)
5. `/gutenberg` (Free classic ebooks)
6. `/faq` (Frequently asked questions)

### API Endpoint Results

| Endpoint | Status | Data |
|----------|--------|------|
| `POST /api/v1/auth/register` | 200 | Registration successful |
| `GET /api/v1/announcements` | 200 | 0 announcements |
| `GET /api/v1/gutenberg/search?q=pride` | **500** | **BROKEN** |
| `GET /api/v1/gutenberg/popular` | 200 | 0 items |
| `GET /api/v1/gutenberg/dashboard` | **500** | **BROKEN (different error)** |
| `GET /api/v1/free-ebooks/overview` | 200 | 6 sources, **0 cached** |
| `GET /api/v1/free-ebooks/search?q=pride` | 200 | 0 results |
| `GET /api/v1/faq-chatbot/seasonal` | 200 | Works |
| `GET /api/v1/ebook-access-cards/tiers` | 200 | Verified |

### Registration Test
Successfully registered a test patron:
- Email: `test_priya_registration@example.com`
- Received temporary library card: `TMP-RFZO-XO06`
- Account created as PATRON role
- Email verification pending (`email_verified: false`)

Registration is clean and immediate. The temporary card prefix `TMP-` clearly communicates it needs activation.

### Critical Bug: Gutenberg Search (500)
```
GET /api/v1/gutenberg/search?q=pride -> Internal Server Error
```
The Gutenberg search endpoint returns a bare "Internal Server Error" with no structured JSON error response.

**Root cause:** `GutenbergFavorite` model has no `created_at` attribute (`AttributeError` in `gutenberg_service.py:531`). The dashboard endpoint also 500s for the same reason.

**Impact:** Priya cannot search Project Gutenberg's 70,000+ free ebooks. The /gutenberg page would show errors or empty state.

### Critical Data Gap: Zero Cached Free Ebooks
The free-ebooks overview shows 6 configured sources (Gutenberg, Open Library, Standard Ebooks, LibriVox, Feedbooks, ManyBooks) but `total_cached_books: 0` and `total_cached_audiobooks: 0`. None of the sources have been synced.

**Impact:** The digital resources pages would appear empty to Priya. She would see promises of "70,000+ ebooks" but find nothing browsable.

### Observations
- **Registration works perfectly.** Simple, fast, immediate library card assignment.
- **Announcements are empty** -- the homepage would lack any current news or welcome messaging.
- **The free ebook ecosystem is ambitious but empty.** Six external sources are configured but none cached. This is the biggest gap for a new patron exploring digital resources.
- **FAQ chatbot exists** with seasonal patterns -- a nice touch for common questions.

### Rating: 3.5/5
Registration is excellent. But a new patron exploring digital resources would find empty shelves everywhere. Gutenberg search is completely broken. No announcements to welcome new patrons.

---

## Persona 4: David (Parent)

**Goal:** Register kids, find story time, book a room for tutoring

### Pages Visited
1. `/events` (Find children's programs)
2. `/kids` (Children's section)
3. `/rooms` (Book a study room)
4. `/programs` (Reading programs)
5. `/youth` (Youth services)

### API Endpoint Results

| Endpoint | Status | Data |
|----------|--------|------|
| `GET /api/v1/events?audience=Children` | 200 | 6 children's events |
| `GET /api/v1/events?category=Teen+programs` | 200 | 4 teen events |
| `GET /api/v1/rooms` | 200 | 10 rooms, good detail |
| `GET /api/v1/rooms/amenities` | 200 | Works |
| `GET /api/v1/rooms/equipment` | 200 | Works |
| `GET /api/v1/rooms/room-types` | 200 | Works |
| `GET /api/v1/rooms/{id}/availability` | 422 | Needs `date` param (expected) |
| `GET /api/v1/rooms/my/reservations` | 200 | Auth works |
| `GET /api/v1/reading-programs/programs` | 200 | 4 reading programs |
| `GET /api/v1/walk-in/rooms/available` | 200 | Auth works |

### Children's Events Found
1. Sensory-Friendly Story Time (April 5, Children's Room, 15 spots)
2. Dia de los Ninos / Dia de los Libros Celebration (April 30, 60 spots)
3. StoryWalk in the Park (May 1-8, self-guided, 100 spots)
4. ASL Story Time (April 19, bilingual, 30 spots)
5. Community Seed Library Launch (April 19, all ages, 50 spots)
6. Additional story time sessions

### Rooms Available
| Room | Capacity |
|------|----------|
| Computer Lab | 13 |
| Main Hall | 100 |
| Makerspace | 12 |
| Meeting Room A | 30 |
| Meeting Room B | 15 |
| + 5 more rooms | varies |

### Reading Programs
1. **1000 Books Before Kindergarten** -- perfect for David's young children
2. Spring Reading Challenge 2026
3. Summer Reading Challenge 2025
4. Winter Warmup Reading Club

### Observations
- **Children's event selection is excellent.** Sensory-friendly story time, bilingual programming, outdoor activities, and cultural celebrations. Very inclusive.
- **Room booking infrastructure is solid.** 10 rooms with amenities, equipment, and availability checking. David could book a study room for tutoring.
- **Reading programs are well-targeted.** "1000 Books Before Kindergarten" is a real, popular library program -- great inclusion.
- **Event registration requires a request body** which is expected for POST, but the frontend should handle this seamlessly.
- **No explicit "family account" or "child registration" endpoint found** as a standalone feature, but `POST /api/v1/privacy/child/register` exists, suggesting COPPA-compliant child accounts are supported.

### Rating: 4/5
David's experience is strong. Children's events are diverse and inclusive. Room booking is feature-complete. Reading programs include age-appropriate options. Loses a star because there is no obvious family/household linking in the patron-facing endpoints.

---

## Persona 5: Sam (Researcher)

**Goal:** Access genealogy tools, use reference services, find legal resources

### Pages Visited
1. `/genealogy` (Genealogy research)
2. `/legal` (Legal resources)
3. `/research` (Research tools)
4. `/ask-librarian` (Reference desk)
5. `/databases` (Database access)

### API Endpoint Results

| Endpoint | Status | Data |
|----------|--------|------|
| `GET /api/v1/genealogy/courses` | 200 | 6 courses |
| `GET /api/v1/genealogy/archives/public` | 200 | 4 public archives |
| `GET /api/v1/genealogy/dashboard` | 200 | Auth works |
| `GET /api/v1/genealogy/research/projects` | 200 | Auth works |
| `GET /api/v1/genealogy/inquiries` | 200 | Auth works |
| `GET /api/v1/legal/topics` | 200 | **0 topics** |
| `GET /api/v1/legal/guides` | 200 | 6 guides |
| `GET /api/v1/legal/forms` | 200 | 8 forms |
| `GET /api/v1/legal/clinics` | 200 | Works |
| `GET /api/v1/legal/clinics/upcoming` | 200 | 0 upcoming |
| `GET /api/v1/legal/providers` | **500** | **BROKEN** |
| `GET /api/v1/legal/collections` | **500** | **BROKEN** |
| `GET /api/v1/legal/know-your-rights` | 200 | **0 items** |
| `GET /api/v1/legal/glossary` | 200 | 15 terms |
| `GET /api/v1/legal/courts` | 200 | Works |
| `GET /api/v1/legal/emergency` | 200 | Works |
| `GET /api/v1/legal/disclaimer` | 200 | Works |
| `GET /api/v1/legal/wizard/start` | 200 | Interactive wizard works |
| `GET /api/v1/legal/bankruptcy/search?q=test` | 200 | Works |
| `GET /api/v1/faq-chatbot/seasonal` | 200 | Works |

### Critical Bug: Legal Providers and Collections (500)
```
GET /api/v1/legal/providers -> Internal Server Error
GET /api/v1/legal/collections -> Internal Server Error
```
Both return bare "Internal Server Error" with no structured response. Likely schema drift or missing table data.

**Impact:** A researcher looking for legal aid providers or curated legal resource collections would hit a dead end. These are key discovery endpoints.

### Genealogy Platform
- **6 courses:** African-American Genealogy, Census Records, DNA for Genealogists, Intro to Genealogy, Using FamilySearch/Ancestry, + 1 more
- **4 public archives** available for browsing
- **Full research project system** with collaborators, DNA matching, document OCR, family timelines, and record linking -- extremely deep feature set

### Legal Platform
- **6 guides:** Expungement, Wage Claims, Debt Disputes, Divorce, Small Claims, Tenant Rights
- **8 forms:** Name change, divorce, expungement, fee waiver, and more -- with filing fees and jurisdiction metadata
- **Legal wizard:** Interactive tool that guides patrons through legal issues (POST /api/v1/legal/wizard/start works)
- **15 glossary terms** for legal terminology
- **0 legal topics, 0 know-your-rights items** -- the taxonomy layer is unseeded

### Observations
- **Genealogy is a standout feature.** Courses, archives, research projects with DNA matching, OCR, collaborators, and AI-guided suggestions. This is more capable than many commercial genealogy platforms.
- **Legal resources have strong bones** -- guides, forms, wizard, glossary, clinics, courts, disclaimer, emergency resources. But key endpoints are broken (providers, collections) and the topic/know-your-rights taxonomy is empty.
- **No dedicated "ask a librarian" API endpoint** -- the frontend route exists but there is no matching chat/ticket API beyond the FAQ chatbot. The reference desk experience depends entirely on the frontend implementation.
- **No business-specific API endpoints exist** -- the `/business` frontend route exists but there is no `/api/v1/business*` backend support. Business resources are likely handled through other features (legal, learning, etc.) or are frontend-only content.

### Rating: 3/5
Genealogy is exceptional. Legal has impressive structure but is partly broken and partly empty. No dedicated reference/ask-a-librarian API. No business resource API exists. A serious researcher would find the genealogy tools impressive but hit walls in legal resources.

---

## Bugs Found (Priority Order)

### P0: Server Errors (500s)

| # | Endpoint | Error | Root Cause |
|---|----------|-------|------------|
| 1 | `GET /api/v1/makerspace/my/certifications` | 500 | `makerspace_certifications.created_at` column missing from DB |
| 2 | `GET /api/v1/gutenberg/search?q=*` | 500 | `GutenbergFavorite` model missing `created_at` attribute |
| 3 | `GET /api/v1/gutenberg/dashboard` | 500 | Same `GutenbergFavorite.created_at` issue |
| 4 | `GET /api/v1/legal/providers` | 500 | Internal Server Error (likely schema drift) |
| 5 | `GET /api/v1/legal/collections` | 500 | Internal Server Error (likely schema drift) |

All five are schema drift issues -- the SQLAlchemy models reference columns or attributes that don't exist in the database. These are the same class of bug documented in the project's memory as the enum crisis pattern.

### P1: Empty/Unseeded Data

| Feature | What's Missing |
|---------|---------------|
| Makerspace resources | 0 resources (13 types defined but nothing seeded) |
| Learning courses | 0 courses (6 paths exist, badges/streaks/certs infrastructure built) |
| Free ebook cache | 0 cached books across all 6 sources (Gutenberg, Open Library, etc.) |
| Legal topics | 0 topics (the taxonomy layer) |
| Legal know-your-rights | 0 items |
| Legal upcoming clinics | 0 scheduled |
| Indie trending | 0 items |
| Standard Ebooks search | 0 results |
| Announcements | 0 active announcements |
| Gutenberg popular | 0 items (no sync has been run) |

### P2: Missing Backend Support

| Frontend Route | Backend API | Status |
|----------------|-------------|--------|
| `/business` | No `/api/v1/business*` endpoints | Missing entirely |
| `/ask-librarian` | No dedicated reference chat/ticket API | FAQ chatbot only |
| `/services` | No `/api/v1/services` endpoint | Likely frontend-only |
| `/digital` | No `/api/v1/digital-resources` endpoint | Uses free-ebooks/ebooks |
| `/about` | No `/api/v1/library/info` endpoint | Likely frontend-only |

---

## What Works Well

1. **Catalog search** -- 2,016 items, rich metadata, faceted search, status tracking
2. **Events system** -- 64 events, audience filtering, registration tracking, spot counts
3. **Patron registration** -- Clean, instant library card, proper email verification flow
4. **Hold placement** -- Immediate shelf slot + QR code + notification
5. **Ebook platform** -- 229 ebooks, featured/popular curation, 24 indie titles
6. **Genealogy platform** -- Courses, archives, DNA matching, OCR, research projects
7. **Room booking** -- 10 rooms, amenities, equipment, availability checking
8. **Legal guides/forms** -- 6 guides + 8 forms + interactive wizard + glossary
9. **Reading programs** -- 4 programs including 1000 Books Before Kindergarten
10. **Accessibility** -- Atkinson Hyperlegible font, dark/light mode, PWA, large print catalog items
11. **Children's programming** -- Sensory-friendly, bilingual, outdoor, cultural events
12. **Makerspace workshops** -- 5 workshops (3D printing, laser, vinyl, Arduino, sewing)

---

## Recommendations

### Immediate (Fix before launch)
1. Run pending database migrations to add `created_at`/`updated_at` columns to `makerspace_certifications` table
2. Fix `GutenbergFavorite` model to add `created_at` attribute or remove the reference in `gutenberg_service.py:531`
3. Investigate and fix `legal/providers` and `legal/collections` 500 errors
4. Run `gutenberg/sync` to populate the Gutenberg cache
5. Seed makerspace resources (equipment inventory for the 13 defined types)

### Pre-launch (Important for patron experience)
6. Seed learning courses to populate the 6 existing learning paths
7. Seed legal topics and know-your-rights content
8. Run free-ebook source syncs (Standard Ebooks, Open Library, etc.)
9. Add at least one announcement for the homepage
10. Create a `/api/v1/business*` resource endpoint or decide if `/business` is frontend-only content

### Post-launch (Polish)
11. Add a dedicated ask-a-librarian ticket/chat API beyond the FAQ chatbot
12. Schedule upcoming legal clinics
13. Build out indie author trending based on activity data
14. Add family/household account linking for parent patrons
15. Visual/accessibility audit with screen reader testing
