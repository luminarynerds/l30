# Reading Shelf Expansion — Full Design

**Date:** 2026-03-17
**Status:** Approved
**Depends on:** 2026-03-17-reading-status-reviews-design.md (already implemented)

## Overview

Expand the reading shelf from a basic tracking tool into the central hub for a patron's reading life. Six workstreams, all independently toggleable by staff via a library feature flags admin panel.

### Feature Toggles (new admin panel section)

| Flag | Default | Controls |
|------|---------|----------|
| `reading_shelf` | ON | Shelf UI, bookmark icons, auto-shelf behaviors |
| `reading_goals` | OFF | Personal yearly reading goals on shelf page |
| `reading_challenges` | OFF | Staff-created reading challenges |
| `book_clubs` | OFF | Staff-created book clubs |
| `shelf_recommendations` | OFF | "You Might Like" algorithmic suggestions |
| `shelf_data_export` | ON | Patron data export button |

All UI sections check their toggle before rendering. If a toggle is OFF, the section doesn't render and the API returns 403 for that feature's endpoints.

---

## Workstream 1: Quick-Add Bookmark on Catalog Cards

### Interaction

- **Bookmark icon** on every catalog card cover image, top-left corner
- Unfilled outline when not shelved; filled + color-coded when shelved:
  - Green = Currently Reading
  - Blue = Want to Read
  - Amber = On Hold
  - Gray = Finished / Did Not Finish
- **Tap on unshelved item** → adds to "Want to Read"
  - Toast: "Added to Want to Read · Change · Undo" (4 seconds)
  - "Change" opens bottom sheet (mobile) or inline picker (desktop) with all 5 statuses
  - "Undo" removes from shelf
- **Tap on shelved item** → opens status picker popover anchored to icon
  - 5 status options + "Remove from shelf"
- **Unauthenticated** → redirect to login with return URL
- Controlled by `reading_shelf` feature toggle

### Component: `ShelfBookmark`

Shared component used in:
- `CatalogGridCard.tsx` — top-left of cover image
- `CatalogListCard.tsx` — top-left of cover thumbnail
- `PublicReadingListDetailPage.tsx` — on each item card
- `ReadingAdvisor.tsx` — on recommendation cards

### Layout (Grid Card)

```
┌──────────────┐
│🔖          OP│  ← bookmark top-left, source badge top-right
│              │
│   [cover]    │
│              │
│  ┌──────────┐│
│  │Available ││  ← status badge bottom-left (existing)
│  └──────────┘│
└──────────────┘
  Title
  Author
```

### Accessibility

- `aria-label="Add to shelf"` (unshelved) / `aria-label="On your Want to Read shelf. Change status."` (shelved)
- Toast: `role="status"` with `aria-live="polite"`
- Keyboard: Tab-focusable, Enter/Space activates, Escape dismisses popover
- Screen reader announces all status changes
- Touch targets minimum 44x44px
- Bottom sheet on mobile for status picker (avoids tiny popover targets)

### Files to Create

- `frontend/src/components/shelf/ShelfBookmark.tsx` — the bookmark icon + popover/bottom sheet
- `frontend/src/components/shelf/ShelfStatusPicker.tsx` — the 5-option status list (shared between bookmark popover, toast "Change", and shelf page)
- `frontend/src/components/shelf/ShelfToast.tsx` — custom toast with Change/Undo actions

### Files to Modify

- `frontend/src/pages/catalog/components/CatalogGridCard.tsx` — add ShelfBookmark overlay
- `frontend/src/pages/catalog/components/CatalogListCard.tsx` — add ShelfBookmark overlay
- `frontend/src/pages/catalog/components/ReadingAdvisor.tsx` — add ShelfBookmark to recommendation cards
- `frontend/src/hooks/useReadingStatus.ts` — add `quickAdd(catalogItemId)` method for one-tap default status

---

## Workstream 2: Shelf Page — Progressive Depth Layout

### Page Structure (top to bottom)

```
┌─────────────────────────────────────────────┐
│  Stats Bar                                   │
│  [progress ring if goal set] [shelf counts]  │
│  [Set a reading goal] link if no goal        │
├─────────────────────────────────────────────┤
│  Active Challenge Banner (if any)            │
│  "Summer Reading: 3 of 5 books · 12 days"   │
├─────────────────────────────────────────────┤
│  Shelf Tabs (existing, enhanced)             │
│  [Currently Reading] [Want] [Hold] [Done] [DNF]
│                                              │
│  "Want to Read" items show:                  │
│    - "Available now" badge + Borrow/Hold btn │
│    - "Place Hold" link if checked out        │
│                                              │
│  Book list with status/notes/remove          │
├─────────────────────────────────────────────┤
│  "You Might Like" (3-4 horizontal cards)     │
│  Based on shelved genres/authors             │
│  Staff-pinned items first                    │
│  "Not interested" dismiss per card           │
├─────────────────────────────────────────────┤
│  My Book Clubs (if any joined)               │
│  Club name · current book · member count     │
├─────────────────────────────────────────────┤
│  [Export My Data]                             │
└─────────────────────────────────────────────┘
```

### Stats Bar

- Left side: progress ring if goal set ("8 of 24 books in 2026"), plain count if not ("8 books finished in 2026")
- Right side: per-shelf counts as small pills
- "Set a reading goal" link → simple modal: number input + year selector
- Goal editable/removable anytime
- No streak language, no shame, no "you're behind"
- Controlled by `reading_goals` toggle (falls back to plain count if OFF)

### "Want to Read" Enhancements

- Each item on the "Want to Read" tab shows availability status:
  - Available → green "Available" badge + "Borrow" button (or "Place Hold" depending on item type)
  - Checked out → "Place Hold" link
  - This turns "Want to Read" into an actionable queue
- Availability data fetched via existing catalog availability API

### Recommendations Section

- Only renders if `shelf_recommendations` toggle is ON and patron has 3+ shelved items
- Horizontal scroll, 3-4 cards
- Algorithm: shared subjects/genres/authors from patron's shelved items
- Staff-pinned recommendations appear first (new field on catalog_items or separate table)
- "Not interested" dismiss per card (stored per patron, excluded from future recs)
- Cards use the same ShelfBookmark component for one-tap shelving

### Export Button

- Bottom of page, understated styling
- Exports ALL patron data: shelf items, private notes, ratings, goal history, challenge participation
- Format options: CSV and JSON
- Single click → download, no modal
- Controlled by `shelf_data_export` toggle
- Always available regardless of other feature toggles (patron data rights)

### Files to Create

- `frontend/src/components/shelf/StatsBar.tsx`
- `frontend/src/components/shelf/ReadingGoalModal.tsx`
- `frontend/src/components/shelf/ChallengeBanner.tsx`
- `frontend/src/components/shelf/RecommendationsRow.tsx`
- `frontend/src/components/shelf/BookClubsSection.tsx`
- `frontend/src/components/shelf/ExportButton.tsx`
- `frontend/src/components/shelf/WantToReadActions.tsx` — availability badge + hold/borrow buttons

### Files to Modify

- `frontend/src/pages/ReadingShelfPage.tsx` — integrate all new sections
- `frontend/src/hooks/useReadingStatus.ts` — add goal-related queries

---

## Workstream 3: Reading Goals

### Backend

**New model: `reading_goals`**

| Column | Type | Notes |
|--------|------|-------|
| id | Integer PK | auto |
| user_id | Integer FK(users) | CASCADE, indexed |
| year | Integer | e.g. 2026 |
| target_books | Integer | patron's goal |
| created_at | DateTime(tz) | TimestampMixin |
| updated_at | DateTime(tz) | TimestampMixin |

- Unique constraint: `(user_id, year)`

**New endpoints:**

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/reading-goals` | Required | Get current user's goals |
| PUT | `/reading-goals/{year}` | Required | Set/update goal for a year |
| DELETE | `/reading-goals/{year}` | Required | Remove goal |

**Service:** `ReadingGoalService`
- `get_goals(db, user_id)` — all goals
- `set_goal(db, user_id, year, target)` — upsert
- `remove_goal(db, user_id, year)` — delete
- `get_progress(db, user_id, year)` — returns `{ target, finished_count }` by counting finished items with `finished_at` in that year

### Frontend

- `reading-goals-api.ts` — API client
- `useReadingGoal(year)` — hook returning goal + progress
- `ReadingGoalModal.tsx` — simple number input + year, save/delete
- `StatsBar.tsx` — renders progress ring or plain count

---

## Workstream 4: Reading Challenges

### Backend

**New model: `reading_challenges`**

| Column | Type | Notes |
|--------|------|-------|
| id | Integer PK | auto |
| title | String(255) | "Summer Sci-Fi Challenge" |
| description | Text | nullable |
| target_books | Integer | how many books to complete |
| start_date | Date | challenge start |
| end_date | Date | challenge end |
| criteria_type | Enum | 'any', 'genre', 'subject', 'format' |
| criteria_value | String(255) | nullable, e.g. "Science Fiction" |
| is_active | Boolean | staff can deactivate |
| created_by_id | Integer FK(users) | staff who created it |
| created_at | DateTime(tz) | TimestampMixin |
| updated_at | DateTime(tz) | TimestampMixin |

**New model: `challenge_participants`**

| Column | Type | Notes |
|--------|------|-------|
| id | Integer PK | auto |
| challenge_id | Integer FK(reading_challenges) | CASCADE |
| user_id | Integer FK(users) | CASCADE |
| joined_at | DateTime(tz) | auto |

- Unique constraint: `(challenge_id, user_id)`

**Matching logic:** When a patron finishes a book (shelf status → "finished"), check if it matches any active challenge criteria they've joined. Progress is calculated dynamically from `reading_statuses` joined against challenge criteria — no separate progress table needed.

**Endpoints:**

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/challenges` | Public | List active challenges |
| GET | `/challenges/{id}` | Public | Challenge detail + progress if logged in |
| POST | `/challenges/{id}/join` | Patron | Join a challenge |
| DELETE | `/challenges/{id}/leave` | Patron | Leave a challenge |
| POST | `/admin/challenges` | Staff | Create challenge |
| PUT | `/admin/challenges/{id}` | Staff | Update challenge |
| DELETE | `/admin/challenges/{id}` | Staff | Deactivate challenge |

**Service:** `ReadingChallengeService`
- `list_active(db)` — active challenges within date range
- `get_detail(db, challenge_id, user_id?)` — challenge + patron progress
- `join(db, user_id, challenge_id)` — add participant
- `leave(db, user_id, challenge_id)` — remove participant
- `calculate_progress(db, user_id, challenge)` — count matching finished books in date range
- `create/update/deactivate` — staff CRUD

### Frontend

**Patron-facing:**
- `frontend/src/pages/ChallengesPage.tsx` — browse active challenges, join
- `frontend/src/pages/ChallengeDetailPage.tsx` — detail view with progress, matching books
- `frontend/src/components/shelf/ChallengeBanner.tsx` — compact banner on shelf page

**Staff-facing:**
- `frontend/src/pages/staff/ManageChallengesPage.tsx` — CRUD for challenges
- New route under staff admin

**API/hooks:**
- `challenges-api.ts`
- `useChallenges()` — list active
- `useChallengeDetail(id)` — detail + progress
- `useChallengeAdmin()` — staff CRUD

---

## Workstream 5: Book Clubs

### Backend

**New model: `book_clubs`**

| Column | Type | Notes |
|--------|------|-------|
| id | Integer PK | auto |
| name | String(255) | "March Mystery Club" |
| description | Text | nullable |
| current_book_id | Integer FK(catalog_items) | nullable |
| meeting_schedule | String(255) | nullable, e.g. "First Tuesday, 7pm" |
| max_members | Integer | nullable (no limit if null) |
| is_active | Boolean | default true |
| created_by_id | Integer FK(users) | staff who created |
| created_at | DateTime(tz) | TimestampMixin |
| updated_at | DateTime(tz) | TimestampMixin |

**New model: `book_club_members`**

| Column | Type | Notes |
|--------|------|-------|
| id | Integer PK | auto |
| club_id | Integer FK(book_clubs) | CASCADE |
| user_id | Integer FK(users) | CASCADE |
| joined_at | DateTime(tz) | auto |

- Unique constraint: `(club_id, user_id)`

**New model: `book_club_discussions`**

| Column | Type | Notes |
|--------|------|-------|
| id | Integer PK | auto |
| club_id | Integer FK(book_clubs) | CASCADE |
| user_id | Integer FK(users) | CASCADE |
| body | Text | the comment |
| created_at | DateTime(tz) | TimestampMixin |
| updated_at | DateTime(tz) | TimestampMixin |

**Endpoints:**

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/book-clubs` | Public | List active clubs |
| GET | `/book-clubs/{id}` | Public | Club detail |
| POST | `/book-clubs/{id}/join` | Patron | Join club |
| DELETE | `/book-clubs/{id}/leave` | Patron | Leave club |
| GET | `/book-clubs/{id}/discussions` | Member | Get discussion thread |
| POST | `/book-clubs/{id}/discussions` | Member | Post a comment |
| DELETE | `/book-clubs/{id}/discussions/{did}` | Author/Staff | Delete comment |
| POST | `/admin/book-clubs` | Staff | Create club |
| PUT | `/admin/book-clubs/{id}` | Staff | Update club (change current book, etc.) |
| DELETE | `/admin/book-clubs/{id}` | Staff | Deactivate club |

**Service:** `BookClubService`
- `list_active(db)` — active clubs with member counts
- `get_detail(db, club_id)` — club + current book + members
- `join/leave` — membership management
- `get_discussions(db, club_id, limit, offset)` — paginated thread
- `post_discussion(db, user_id, club_id, body)` — add comment
- `delete_discussion(db, discussion_id, user_id)` — author or staff can delete
- `create/update/deactivate` — staff CRUD

### Frontend

**Patron-facing:**
- `frontend/src/pages/BookClubsPage.tsx` — browse clubs
- `frontend/src/pages/BookClubDetailPage.tsx` — club detail + discussion thread + current book
- `frontend/src/components/shelf/BookClubsSection.tsx` — compact cards on shelf page

**Staff-facing:**
- `frontend/src/pages/staff/ManageBookClubsPage.tsx` — CRUD for clubs

**API/hooks:**
- `book-clubs-api.ts`
- `useBookClubs()` — list active
- `useBookClubDetail(id)` — detail + discussions
- `useBookClubAdmin()` — staff CRUD

### Content Moderation

- Discussion posts are visible only to club members
- Staff can delete any discussion post
- Authors can delete their own posts
- No editing after post (prevents stealth edits) — delete and repost
- Simple text only, no rich text/images (keep it safe)

---

## Workstream 6: Feature Connectivity (Auto-Shelf Behaviors)

### A) Place Hold → Auto-Add "Want to Read"

- **Trigger:** successful hold placement (backend `HoldService.place_hold()`)
- **Logic:** check if `reading_statuses` record exists for `(user_id, catalog_item_id)`
  - If no record → create with status `want_to_read`
  - If record exists → no change
- **Frontend:** toast shows "Hold placed · Added to your Want to Read shelf" (or just "Hold placed" if already shelved)
- Respects `reading_shelf` feature toggle

### B) Checkout → Auto-Add "Currently Reading"

- **Trigger:** successful checkout (backend `CirculationService.checkout()`)
- **Logic:**
  - If not shelved → create with status `currently_reading`, set `started_at`
  - If shelved as `want_to_read` → update to `currently_reading`, set `started_at`
  - If shelved as anything else → no change
- **No patron-facing toast** (checkout happens at staff desk)
- Respects `reading_shelf` feature toggle

### C) Favorite → Auto-Add "Want to Read"

- **Trigger:** patron favorites a catalog item (backend `FavoriteService.toggle_favorite()`)
- **Logic:** one-way sync, favorite → shelf only
  - If not shelved → create with status `want_to_read`
  - If already shelved → no change
- **Frontend:** toast shows "Favorited · Added to Want to Read" (or just "Favorited" if already shelved)
- Shelving does NOT auto-favorite (keeps the relationship one-directional)
- Respects `reading_shelf` feature toggle

### D) Reading List → Shelf

- **No backend change** — uses existing `ShelfBookmark` component on reading list detail pages
- **Frontend only:** add `ShelfBookmark` to items on `PublicReadingListDetailPage.tsx`
- Same interaction as catalog cards

### E) All Auto-Shelf Behaviors Are Undoable

- Every toast includes "Undo" link
- Account settings: future option for "Don't auto-shelf on hold/checkout/favorite" if patrons request it

### Files to Modify (Backend)

- `backend/app/services/hold_service.py` — call `ReadingStatusService.auto_shelf()` after hold placed
- `backend/app/services/circulation_service.py` — call `ReadingStatusService.auto_shelf()` after checkout
- `backend/app/services/favorite_service.py` — call `ReadingStatusService.auto_shelf()` after favorite toggled on

### New Backend Method

- `ReadingStatusService.auto_shelf(db, user_id, catalog_item_id, trigger)` — handles the conditional logic for all auto-shelf behaviors. `trigger` is one of `hold`, `checkout`, `favorite`.

---

## Workstream 7: Admin Panel — Feature Toggles

### Backend

**New model: `library_settings`** (if not already exists — check first)

| Column | Type | Notes |
|--------|------|-------|
| id | Integer PK | auto |
| key | String(255) | unique, e.g. "feature.reading_shelf" |
| value | String(255) | "true" / "false" |
| updated_by_id | Integer FK(users) | staff who last changed |
| updated_at | DateTime(tz) | TimestampMixin |

**Endpoints:**

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/admin/settings/features` | Staff | Get all feature flags |
| PUT | `/admin/settings/features/{key}` | Admin | Toggle a feature |

**Service:** `FeatureToggleService`
- `is_enabled(db, feature_key)` — returns boolean, cached in Redis (60s TTL)
- `set_toggle(db, key, value, admin_id)` — update + invalidate cache
- `get_all_toggles(db)` — for admin panel display

### Frontend

- New section in staff admin: "Patron Features" with toggle switches
- Each toggle shows name, description, current state
- `useFeatureToggle(key)` hook — checks flag before rendering feature sections
- `useFeatureToggles()` — bulk fetch for admin panel

### Files to Create

- `backend/app/models/library_settings.py`
- `backend/app/services/feature_toggle_service.py`
- `backend/app/api/v1/admin/feature_toggles.py`
- `frontend/src/api/domains/admin/feature-toggles-api.ts`
- `frontend/src/hooks/useFeatureToggle.ts`
- `frontend/src/pages/staff/FeatureTogglesPage.tsx`

---

## Workstream 8: Shelf Recommendations Engine

### Backend

**New model: `recommendation_dismissals`**

| Column | Type | Notes |
|--------|------|-------|
| id | Integer PK | auto |
| user_id | Integer FK(users) | CASCADE |
| catalog_item_id | Integer FK(catalog_items) | CASCADE |
| created_at | DateTime(tz) | TimestampMixin |

- Unique constraint: `(user_id, catalog_item_id)`

**New model: `staff_recommendations`** (staff-pinned recs)

| Column | Type | Notes |
|--------|------|-------|
| id | Integer PK | auto |
| catalog_item_id | Integer FK(catalog_items) | CASCADE |
| reason | String(255) | "Great summer read" |
| priority | Integer | ordering, lower = higher priority |
| created_by_id | Integer FK(users) | staff |
| is_active | Boolean | default true |
| created_at | DateTime(tz) | TimestampMixin |

**Endpoints:**

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/recommendations` | Patron | Get personalized recs (3-4 items) |
| POST | `/recommendations/{catalog_item_id}/dismiss` | Patron | "Not interested" |
| POST | `/admin/recommendations` | Staff | Pin a recommendation |
| DELETE | `/admin/recommendations/{id}` | Staff | Remove pinned rec |

**Algorithm (`RecommendationService.get_recommendations`):**
1. Collect subjects/genres/authors from patron's shelved items
2. Query catalog_items matching those attributes
3. Exclude already-shelved items
4. Exclude dismissed items
5. Prepend staff-pinned recommendations (if any active)
6. Return top 4
7. If fewer than 3 shelved items → return empty (not enough signal)

### Frontend

- `recommendations-api.ts`
- `useRecommendations()` — fetches recs for current user
- `RecommendationsRow.tsx` — horizontal card scroll with ShelfBookmark + "Not interested" button

---

## Workstream 9: Data Export

### Backend

**Endpoints:**

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/export/my-data?format=csv` | Patron | Export all patron shelf data as CSV |
| GET | `/export/my-data?format=json` | Patron | Export all patron shelf data as JSON |

**Service:** `DataExportService`
- `export_patron_data(db, user_id, format)` — collects:
  - All reading statuses (with catalog item title, author, ISBN)
  - All private notes
  - All ratings
  - Reading goals and progress
  - Challenge participation and progress
  - Book club memberships
- Returns as streaming response (CSV or JSON)
- No PII beyond what the patron themselves entered

### Frontend

- `ExportButton.tsx` — simple button at bottom of shelf page
- Dropdown for format (CSV / JSON)
- Single click → browser download
- Controlled by `shelf_data_export` toggle

---

## Implementation Order

Recommended sequence for agents to work through:

### Phase 1: Foundation (do first, everything depends on it)
1. **Workstream 7: Feature Toggles** — admin panel + `useFeatureToggle` hook
2. **Workstream 1: Quick-Add Bookmark** — `ShelfBookmark` component + integration into catalog cards

### Phase 2: Shelf Page Enhancements (parallel-safe)
3. **Workstream 3: Reading Goals** — backend + frontend + StatsBar
4. **Workstream 9: Data Export** — backend + ExportButton
5. **Workstream 2: Shelf Page Layout** — integrate StatsBar, WantToReadActions, RecommendationsRow, etc.

### Phase 3: Social Features (parallel-safe)
6. **Workstream 4: Reading Challenges** — backend + patron pages + staff admin
7. **Workstream 5: Book Clubs** — backend + patron pages + staff admin + discussions

### Phase 4: Intelligence & Connectivity
8. **Workstream 8: Recommendations Engine** — backend algorithm + RecommendationsRow
9. **Workstream 6: Feature Connectivity** — auto-shelf hooks in hold/checkout/favorite services

### Phase 5: Polish
10. Onboarding wizard update (add shelf step to PatronWelcomeWizard)
11. Command palette entries for staff (manage challenges, clubs)
12. Mobile responsiveness pass on all new components

---

## Accessibility Requirements (All Workstreams)

- WCAG 2.1 AA compliance
- All interactive elements: minimum 44x44px touch targets
- Keyboard navigable: Tab, Enter/Space, Escape, Arrow keys where appropriate
- Screen reader announcements via `announceToScreenReader` for all state changes
- No streak/shame language anywhere — progress is always positive or neutral
- Reduce motion respected on all animations
- Color is never the only indicator — always paired with text/icon
- Bottom sheets on mobile for any picker/popover with more than 2 options
- Plain language throughout — no jargon, short sentences

## Testing Requirements

- Unit tests for all new services (backend)
- Integration tests for auto-shelf triggers
- Component tests for ShelfBookmark, StatsBar, ExportButton
- E2E test: patron registers → browses → shelves a book → sets goal → joins challenge → exports data
- Feature toggle tests: verify each section hides when toggle is OFF
- Accessibility: axe-core scan on all new pages/components
