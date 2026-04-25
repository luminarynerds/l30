# Indie Engagement Platform Design

**Date:** 2026-03-20
**Status:** Design Complete — Ready for Implementation Planning

---

## Vision

Transform the indie author area from a catalog-with-submission-pipeline into a living platform where authors build audiences and patrons discover books through personal connections. Staff controls the editorial front door; authors who earn trust get tools to grow their own following.

**Architecture principle:** Everything built in L30 today, but every service takes `patron_ref` / `metislib_author_id` / `metislib_content_id` — not L30 internal IDs — so the entire engagement layer can be extracted to MetisLib when a second library wants to connect. L30 is the proving ground, not the final home.

**Three-layer product model:**
1. **MetisLib** — Shared content marketplace + content API (exists)
2. **Indie Engagement Platform** — Author tools, patron engagement, discovery, events (this design)
3. **L30 / any ILS** — Circulation, catalog, patron accounts, staff tools (exists)

---

## System 1: Patron Engagement Layer

### Purpose
Give patrons lightweight, private-by-default tools to build a personal relationship with indie books and authors.

### New Tables

```sql
-- Follow an indie author
CREATE TABLE patron_author_follows (
    id SERIAL PRIMARY KEY,
    patron_id INTEGER NOT NULL REFERENCES users(id),
    author_id INTEGER NOT NULL REFERENCES indie_authors(id),
    metislib_author_id VARCHAR(255),  -- for future federation
    followed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (patron_id, author_id)
);

-- Favorite a book
CREATE TABLE patron_favorites (
    id SERIAL PRIMARY KEY,
    patron_id INTEGER NOT NULL REFERENCES users(id),
    ebook_id INTEGER NOT NULL REFERENCES indie_ebooks(id),
    metislib_content_id VARCHAR(255),  -- for future federation
    favorited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (patron_id, ebook_id)
);

-- Named reading lists
CREATE TABLE patron_reading_lists (
    id SERIAL PRIMARY KEY,
    patron_id INTEGER NOT NULL REFERENCES users(id),
    name VARCHAR(200) NOT NULL,
    description TEXT,
    is_public BOOLEAN NOT NULL DEFAULT false,
    share_token UUID,  -- generated on first share, not before
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Books in a reading list
CREATE TABLE reading_list_items (
    id SERIAL PRIMARY KEY,
    list_id INTEGER NOT NULL REFERENCES patron_reading_lists(id) ON DELETE CASCADE,
    ebook_id INTEGER NOT NULL REFERENCES indie_ebooks(id),
    metislib_content_id VARCHAR(255),
    source_type VARCHAR(20) NOT NULL DEFAULT 'indie',  -- 'indie' | 'metislib' | 'overdrive'
    added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    sort_order INTEGER NOT NULL DEFAULT 0,
    UNIQUE (list_id, ebook_id)
);
```

### Where It Surfaces (Frontend)

| Location | What's Added |
|----------|-------------|
| **Book detail page** | Heart icon to favorite. "Add to List" dropdown (existing lists + "Create New"). Follow author button in author section. |
| **Author profile page** | "Follow" button with follower count. Checkmark if already following. |
| **Account page — new "My Indie Library" tab** | Three sub-sections: Followed Authors, Favorites, My Reading Lists. The patron's personal indie hub. |
| **Reading list detail page** | `/indie/lists/{share_token}` — list name, description, books in order. Drag-to-reorder. Remove button. Share link (if public). |
| **Discover page** | "From Authors You Follow" section appears if patron follows anyone. |
| **Catalog cards** | Favorite count shown (respects existing FOMO toggle). |

### API Endpoints

```
POST   /indie/follows/{author_id}          — follow
DELETE /indie/follows/{author_id}          — unfollow
GET    /indie/follows                      — list followed authors

POST   /indie/favorites/{ebook_id}         — favorite
DELETE /indie/favorites/{ebook_id}         — unfavorite
GET    /indie/favorites                    — list favorites

POST   /indie/reading-lists                — create list
GET    /indie/reading-lists                — list my lists
GET    /indie/reading-lists/{id}           — get list with items
PUT    /indie/reading-lists/{id}           — update name/description/public
DELETE /indie/reading-lists/{id}           — delete list
POST   /indie/reading-lists/{id}/items     — add book
DELETE /indie/reading-lists/{id}/items/{ebook_id} — remove book
PUT    /indie/reading-lists/{id}/items/reorder    — reorder items
GET    /indie/lists/{share_token}          — public shared list (no auth required)
```

All endpoints accept `X-Patron-Ref` header as the identity mechanism (same as MetisLib). L30 resolves it to a local user internally.

### Privacy Model
- All engagement data is **private by default**
- Reading lists can be toggled `is_public` — generates a `share_token` UUID on first share
- Shared lists are accessible via `/indie/lists/{share_token}` — no auth required, but URL is unguessable
- Follower counts on author profiles are public (aggregate only, no patron names)
- Favorite counts on books are public (aggregate only, respects FOMO toggle)

---

## System 2: Author Presence Layer

### Purpose
Give authors tools to build an audience: post updates, see real analytics, and leverage the existing event/AMA system.

### 2a: Author Updates (Mini-Blog)

```sql
-- Configurable update types (staff-managed)
CREATE TABLE author_update_types (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(50) UNIQUE NOT NULL,
    label VARCHAR(100) NOT NULL,
    icon VARCHAR(50),
    description TEXT,
    requires_linked_ebook BOOLEAN NOT NULL DEFAULT false,
    max_body_length INTEGER NOT NULL DEFAULT 500,
    allow_image BOOLEAN NOT NULL DEFAULT true,
    is_active BOOLEAN NOT NULL DEFAULT true,
    sort_order INTEGER NOT NULL DEFAULT 0
);

-- Author broadcasts
CREATE TABLE author_updates (
    id SERIAL PRIMARY KEY,
    author_id INTEGER NOT NULL REFERENCES indie_authors(id),
    metislib_author_id VARCHAR(255),
    update_type_id INTEGER NOT NULL REFERENCES author_update_types(id),
    title VARCHAR(200),
    body TEXT NOT NULL,
    image_url VARCHAR(500),
    linked_ebook_id INTEGER REFERENCES indie_ebooks(id),
    metislib_content_id VARCHAR(255),
    linked_event_id INTEGER REFERENCES events(id),  -- wire to existing events
    is_draft BOOLEAN NOT NULL DEFAULT true,
    staff_approved BOOLEAN NOT NULL DEFAULT false,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One-way patron reactions (no comments, no replies)
CREATE TABLE update_reactions (
    id SERIAL PRIMARY KEY,
    update_id INTEGER NOT NULL REFERENCES author_updates(id) ON DELETE CASCADE,
    patron_ref VARCHAR(255) NOT NULL,  -- MetisLib-compatible patron identity
    reaction_type_id INTEGER NOT NULL DEFAULT 1,  -- FK to reaction types in settings
    reacted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (update_id, patron_ref)
);
```

#### Trust-Level Gating (Config-Driven)

Stored in `indie_platform_settings` as JSONB — no hardcoded trust logic:

| Setting Key | Default Value |
|-------------|--------------|
| `trust_level_auto_approve_updates` | `{"0": false, "1": true, "2": true}` |
| `trust_level_create_events` | `{"0": false, "1": "staff_approval", "2": true}` |
| `update_max_body_length_default` | `500` |
| `reactions_enabled` | `true` |
| `reaction_types` | `[{"slug": "heart", "label": "Love", "emoji": "heart"}]` |

All configurable by staff via admin UI. No code deploys needed to change behavior.

#### Where Updates Surface

- **Author profile page** — pinned "Updates" section
- **Discover page** — "From Authors You Follow" feed (for logged-in patrons with follows)
- **"Happening Now" hub** — recent updates from all authors (last 7 days)
- **Author dashboard** — manage drafts, view reaction counts

#### API Endpoints

```
POST   /indie/updates                  — create update (draft)
GET    /indie/updates/mine             — list my updates (author)
PUT    /indie/updates/{id}             — edit update
DELETE /indie/updates/{id}             — delete update
POST   /indie/updates/{id}/publish     — publish (triggers approval check)
GET    /indie/updates/feed             — patron feed (followed authors' updates)
POST   /indie/updates/{id}/react       — add reaction
DELETE /indie/updates/{id}/react       — remove reaction
GET    /indie/updates/pending          — staff approval queue
POST   /indie/updates/{id}/approve     — staff approve
POST   /indie/updates/{id}/reject      — staff reject (with note)
```

### 2b: Author Analytics (Replacing the Scaffold)

The current analytics page has hardcoded values and a nonfunctional period selector. This replaces it entirely.

#### Service Design (Extractable)

```python
class IndieAnalyticsService:
    async def get_borrow_timeseries(author_ref, period, book_id=None)
    async def get_follower_timeseries(author_ref, period)
    async def get_top_books(author_ref, sort_by, limit)
    async def get_engagement_summary(author_ref, period)
    async def get_earnings_timeseries(author_ref, period)
    async def get_event_performance(author_ref)
```

All methods take `author_ref` (MetisLib author ID), not L30 internal ID. Period is an enum — the service computes date ranges server-side.

#### Metrics Displayed

| Category | Metrics |
|----------|---------|
| **Reads** | Borrows per day/week/month (line chart), filterable by book |
| **Followers** | New follows over time, total count |
| **Top books** | Ranked by borrows, favorites, or ratings (author chooses sort) |
| **Reader signals** | Favorite count per book, reading list appearances, update reactions |
| **Earnings** | Revenue per period, aligned with borrow data |
| **Events** | RSVPs, attendance rate, questions received (from existing AMA data) |

#### API Endpoints

```
GET /indie/analytics/borrows?period=week&book_id=optional
GET /indie/analytics/followers?period=month
GET /indie/analytics/top-books?sort_by=borrows&limit=10
GET /indie/analytics/engagement?period=month
GET /indie/analytics/earnings?period=month
GET /indie/analytics/events
```

### 2c: Wiring Events Into Engagement

**No new event/AMA infrastructure.** The existing system is comprehensive. We connect it to the engagement layer.

#### One New Field on Events Table

```sql
ALTER TABLE events ADD COLUMN indie_author_id INTEGER REFERENCES indie_authors(id);
```

This links an event to an indie author, enabling author-created events and "this author's events" queries.

#### Connections

| From | To | How |
|------|-----|-----|
| Author updates | Events | `linked_event_id` on `author_updates` — update card renders event details |
| Followed authors | Event surfacing | Discover page queries events where linked author is followed by current patron |
| Events | Author analytics | `get_event_performance()` aggregates from existing `event_registrations` and `ama_questions` |
| Trust level | Event creation | Level 2 authors get "Create Event" on dashboard → existing `POST /events` with author ID pre-filled. Level 1 goes through staff approval. Level 0 cannot create. |

### 2d: Enhanced Author Profile

Additions to the existing public profile page:

| Section | What's Added |
|---------|-------------|
| **Pinned book** | Author can pin one book as their featured title (new `pinned_ebook_id` field on `indie_authors`) |
| **Upcoming events** | Query events linked to this author, show next 3 |
| **Recent updates** | Last 5 published updates |
| **Follower count** | Aggregate count displayed |
| **Editorial spotlight** | If staff has written a spotlight about this author, it appears here |

---

## System 3: Discovery Enhancement Layer

### Purpose
Make discovery feel alive, personalized, and editorially rich — without building a recommendation engine.

### 3a: Personalized "For You" Feed

Simple query-based personalization, no ML:

```
Feed priority (top to bottom):
1. New releases from followed authors (last 30 days)
2. Updates from followed authors
3. Books favorited by patrons who favorited the same books you did
   (collaborative filtering via SQL — shared favorites as signal)
4. Books in genres you've borrowed from most
5. Backfill with staff picks / trending (existing content)
```

For anonymous or new patrons: falls back to staff-curated content (the current discover page). No cold-start problem.

#### Service Design

```python
class DiscoveryFeedService:
    async def get_personalized_feed(patron_ref, page, limit)
    async def get_followed_authors_activity(patron_ref, since)
    async def get_genre_affinity(patron_ref)  # → ranked genre list
    async def get_similar_patrons_favorites(patron_ref, limit)
```

#### API Endpoint

```
GET /indie/discovery/for-you?page=1&limit=20
```

Returns a mixed feed of books, updates, and events — each item tagged with `feed_reason` ("followed_author", "genre_match", "similar_readers", "staff_pick") so the frontend can show "Because you follow [Author]" labels.

### 3b: "Happening Now" Hub

A single endpoint that aggregates activity signals to make the platform feel alive.

```
GET /indie/discovery/happening-now

Response:
{
  "events": [],           // upcoming events, next 30 days, limit 3
  "live_amas": [],        // ama_sessions WHERE status = 'LIVE'
  "recent_updates": [],   // author_updates, last 7 days
  "new_releases": [],     // indie_ebooks approved in last 7 days
  "active_readers": int   // COUNT of active borrows right now
}
```

Cached in Redis (60s TTL). Cheap to query, compact payload.

**Where it surfaces:**
- Discover page — dedicated "Happening Now" section with live indicators
- Main catalog page — optional sidebar/banner (staff toggle)

### 3c: Editorial Content

Staff-written features that give the library an editorial voice alongside author-driven content.

```sql
-- Configurable feature types (staff-managed)
CREATE TABLE editorial_feature_types (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(50) UNIQUE NOT NULL,
    label VARCHAR(100) NOT NULL,
    icon VARCHAR(50),
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    sort_order INTEGER NOT NULL DEFAULT 0
);

-- Staff-authored editorial content
CREATE TABLE editorial_features (
    id SERIAL PRIMARY KEY,
    title VARCHAR(300) NOT NULL,
    subtitle VARCHAR(500),
    body TEXT NOT NULL,  -- markdown
    feature_type_id INTEGER NOT NULL REFERENCES editorial_feature_types(id),
    cover_image_url VARCHAR(500),
    linked_author_id INTEGER REFERENCES indie_authors(id),
    metislib_author_id VARCHAR(255),
    linked_ebook_ids JSONB DEFAULT '[]',      -- array of local ebook IDs
    metislib_content_ids JSONB DEFAULT '[]',   -- array of MetisLib content IDs
    is_published BOOLEAN NOT NULL DEFAULT false,
    published_at TIMESTAMPTZ,
    display_priority INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ,  -- nullable, for seasonal content
    created_by_id INTEGER NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

**Initial feature types (staff-configurable, not hardcoded):**
- Author spotlight
- Staff interview
- Themed collection ("Summer Beach Reads", "Local History")
- New author welcome
- Seasonal roundup

#### Where Editorial Surfaces

| Location | What's Shown |
|----------|-------------|
| Discover page | "From the Library" section — published features sorted by display_priority |
| Author profile | If author has a linked spotlight, it appears on their profile |
| Catalog page | Featured editorial rotates in hero area alongside featured books |
| Dedicated page | `/indie/editorial` — browse all published features |
| Individual page | `/indie/editorial/{id}` — full feature with linked books and author |

#### API Endpoints

```
GET    /indie/editorial                — list published features (public)
GET    /indie/editorial/{id}           — get feature detail (public)
POST   /indie/editorial                — create (staff)
PUT    /indie/editorial/{id}           — update (staff)
DELETE /indie/editorial/{id}           — delete (staff)
PUT    /indie/editorial/reorder        — bulk update display_priority (staff)
GET    /indie/editorial/types          — list feature types (staff)
POST   /indie/editorial/types          — create type (staff)
PUT    /indie/editorial/types/{id}     — update type (staff)
```

---

## System 4: Staff Admin UI

### New Staff Pages

#### 1. Staff Editorial Manager (`/staff/indie-editorial`)
- Create / edit / delete editorial features
- Rich text editor (markdown) for body content
- Link authors and books via searchable dropdowns
- Drag-to-reorder display priority
- Set expiration dates for seasonal content
- Preview before publishing
- Manage feature types (add / rename / disable / reorder)

#### 2. Staff Indie Platform Settings (`/staff/indie-settings`)
- Manage `author_update_types` — add, rename, disable, reorder
- Manage `editorial_feature_types` — same
- Manage reaction types — add / remove options
- Trust-level permissions matrix — per-level toggles for: can post updates, can create events, requires approval
- Platform-wide toggles — reactions enabled, FOMO hiding, follower counts visible
- All reads from / writes to `indie_platform_settings` table

#### 3. Staff Author Updates Queue (`/staff/indie-updates`)
- Pending updates from level 0-1 authors awaiting approval
- Preview update as patron would see it
- Approve / reject with optional note to author
- Filter by author, update type, date range
- Bulk approve

### Additions to Existing Staff Pages

| Existing Page | What's Added |
|---------------|-------------|
| `AdminIndieAuthorsPage` | Follower count column, trust level inline edit, links to author's updates and events |
| `AdminIndieAnalyticsPage` | Platform-wide engagement metrics: total follows, favorites, reading lists created, update reactions, event RSVPs |
| `AdminIndieContentPage` | "Times favorited" and "Reading list appearances" columns per book |
| `EventManagementPage` | Filter by indie-author-created events, approval queue for level 1 author-submitted events |

---

## Configuration System

### `indie_platform_settings` Table

```sql
CREATE TABLE indie_platform_settings (
    key VARCHAR(100) PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_by_id INTEGER REFERENCES users(id)
);
```

**All behavioral configuration lives here — nothing hardcoded:**

| Key | Default Value | Controls |
|-----|--------------|----------|
| `trust_level_auto_approve_updates` | `{"0": false, "1": true, "2": true}` | Which trust levels skip approval for updates |
| `trust_level_create_events` | `{"0": false, "1": "staff_approval", "2": true}` | Event creation permissions |
| `reactions_enabled` | `true` | Global toggle for reactions |
| `reaction_types` | `[{"slug": "heart", "label": "Love"}]` | Available reaction types |
| `follower_counts_public` | `true` | Show follower counts on author profiles |
| `favorite_counts_public` | `true` | Show favorite counts on books |
| `happening_now_enabled` | `true` | Show "Happening Now" section |
| `for_you_feed_enabled` | `true` | Enable personalized feed |
| `update_max_body_length` | `500` | Default max chars for updates |
| `editorial_hero_enabled` | `true` | Show editorial in catalog hero |

Frontend reads public settings from `GET /indie/settings/public` — adapts UI without redeploy.

---

## Extractability Checklist

When a second library (e.g., Brooklyn Public) wants to connect:

| Component | Extraction Effort | What Moves |
|-----------|------------------|------------|
| Patron engagement (follows, favorites, lists) | Medium | Tables + service move to MetisLib. `patron_ref` is already the identity key. |
| Author updates + reactions | Medium | Tables + service move to MetisLib. `metislib_author_id` is already the FK. |
| Analytics service | Low | Pure query layer — point at MetisLib database instead of L30. |
| Editorial features | Low | Staff content, self-contained. Could stay library-local or share via MetisLib. |
| Discovery feed | Medium | Service logic moves. Feed algorithm queries MetisLib instead of L30 tables. |
| Platform settings | Low | Each library gets its own settings. No sharing needed. |
| Events/AMA | Already in L30 | Events are library-local. Cross-library event discovery is a future feature. |

**Design guarantee:** Every new service method accepts `patron_ref` or `metislib_author_id` as primary identity. L30 resolves these to local IDs internally. The API contract is MetisLib-compatible from day one.

---

## New Tables Summary

| Table | Purpose | System |
|-------|---------|--------|
| `patron_author_follows` | Track author follows | Patron Engagement |
| `patron_favorites` | Track book favorites | Patron Engagement |
| `patron_reading_lists` | Named reading lists | Patron Engagement |
| `reading_list_items` | Books in lists | Patron Engagement |
| `author_update_types` | Configurable update categories | Author Presence |
| `author_updates` | Author mini-blog posts | Author Presence |
| `update_reactions` | Patron reactions to updates | Author Presence |
| `editorial_feature_types` | Configurable editorial categories | Discovery |
| `editorial_features` | Staff-written editorial content | Discovery |
| `indie_platform_settings` | All platform configuration | Configuration |

**Altered tables:**
| Table | Change |
|-------|--------|
| `events` | Add `indie_author_id` FK |
| `indie_authors` | Add `pinned_ebook_id` FK |

---

## What's Explicitly NOT in This Design

- **Comments / replies / threads** — No patron-to-patron or patron-to-author conversation. One-way signals only.
- **Notification system** — Future addition. Authors will need email/in-app notifications for follows, reactions, reviews. Not designed here.
- **Data export** — Future addition. Authors should be able to export earnings (tax), analytics, reviews. Not designed here.
- **Recommendation ML** — No machine learning. Personalization is SQL-based collaborative filtering + genre affinity.
- **Cross-library federation** — Designed for, not built. MetisLib IDs are the join key for when this happens.
- **Indie Card gating** — Access model for indie borrowing (free vs subscription) is a separate design decision.
- **Author-to-author features** — No peer discovery, messaging, or collaboration between authors.
