# Indie Engagement Platform Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement the indie engagement platform — patron follows/favorites/lists, author updates/analytics, editorial content, discovery feed, and staff admin UI.

**Architecture:** All new code follows L30's existing patterns: SQLAlchemy models inheriting `Base`, FastAPI async routers with `Depends(get_db)` and `Depends(get_current_user)`, Pydantic schemas, services that accept `AsyncSession`. All engagement data uses MetisLib IDs as secondary keys for future extractability. Frontend uses React + TypeScript + Tailwind + React Query + lucide-react icons.

**Tech Stack:** Python 3.12 / FastAPI / SQLAlchemy (async) / PostgreSQL / React 18 / TypeScript / Tailwind CSS / @tanstack/react-query / lucide-react

**Design doc:** `docs/plans/2026-03-20-indie-engagement-platform-design.md`

---

## Task Overview (7 Independent Tasks)

| Task | Name | Dependencies | Can Parallel |
|------|------|-------------|-------------|
| 1 | Database Migration + Models | None | Yes |
| 2 | Platform Settings Backend + API | Task 1 | No |
| 3 | Patron Engagement Backend (follows, favorites, lists) | Task 1 | Yes (with 4,5) |
| 4 | Author Updates Backend (updates, reactions) | Task 1, 2 | Yes (with 3,5) |
| 5 | Author Analytics Backend | Task 1 | Yes (with 3,4) |
| 6 | Editorial + Discovery Backend | Task 1, 2 | After 2 |
| 7 | Frontend — All Pages | Tasks 2-6 | After backends |

**Parallelization strategy:** Tasks 1+2 first (foundation), then 3+4+5 in parallel, then 6, then 7 (or split 7 into sub-tasks per system).

---

## Task 1: Database Migration + SQLAlchemy Models

**Files:**
- Create: `/opt/l30/backend/migrations/indie_engagement_platform.sql`
- Create: `/opt/l30/backend/app/models/indie_engagement.py`
- Modify: `/opt/l30/backend/app/models/__init__.py` (add imports)
- Modify: `/opt/l30/backend/app/models/indie_author.py` (add `pinned_ebook_id` column + relationships)
- Modify: `/opt/l30/backend/app/models/event.py` (add `indie_author_id` column + relationship)

### Step 1: Create migration SQL

Create `/opt/l30/backend/migrations/indie_engagement_platform.sql`:

```sql
-- Indie Engagement Platform Migration
-- Design doc: docs/plans/2026-03-20-indie-engagement-platform-design.md

-- ============================================================================
-- System 1: Patron Engagement
-- ============================================================================

CREATE TABLE IF NOT EXISTS patron_author_follows (
    id SERIAL PRIMARY KEY,
    patron_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    author_id INTEGER NOT NULL REFERENCES indie_authors(id) ON DELETE CASCADE,
    metislib_author_id VARCHAR(255),
    followed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (patron_id, author_id)
);
CREATE INDEX IF NOT EXISTS ix_patron_author_follows_patron ON patron_author_follows (patron_id);
CREATE INDEX IF NOT EXISTS ix_patron_author_follows_author ON patron_author_follows (author_id);

CREATE TABLE IF NOT EXISTS patron_favorites (
    id SERIAL PRIMARY KEY,
    patron_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    ebook_id INTEGER NOT NULL REFERENCES indie_ebooks(id) ON DELETE CASCADE,
    metislib_content_id VARCHAR(255),
    favorited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (patron_id, ebook_id)
);
CREATE INDEX IF NOT EXISTS ix_patron_favorites_patron ON patron_favorites (patron_id);
CREATE INDEX IF NOT EXISTS ix_patron_favorites_ebook ON patron_favorites (ebook_id);

CREATE TABLE IF NOT EXISTS patron_reading_lists (
    id SERIAL PRIMARY KEY,
    patron_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    share_token UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_patron_reading_lists_patron ON patron_reading_lists (patron_id);
CREATE UNIQUE INDEX IF NOT EXISTS ix_patron_reading_lists_share_token ON patron_reading_lists (share_token) WHERE share_token IS NOT NULL;

CREATE TABLE IF NOT EXISTS reading_list_items (
    id SERIAL PRIMARY KEY,
    list_id INTEGER NOT NULL REFERENCES patron_reading_lists(id) ON DELETE CASCADE,
    ebook_id INTEGER NOT NULL REFERENCES indie_ebooks(id) ON DELETE CASCADE,
    metislib_content_id VARCHAR(255),
    source_type VARCHAR(20) NOT NULL DEFAULT 'indie',
    added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    sort_order INTEGER NOT NULL DEFAULT 0,
    UNIQUE (list_id, ebook_id)
);
CREATE INDEX IF NOT EXISTS ix_reading_list_items_list ON reading_list_items (list_id);

-- ============================================================================
-- System 2: Author Presence — Updates
-- ============================================================================

CREATE TABLE IF NOT EXISTS author_update_types (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(50) UNIQUE NOT NULL,
    label VARCHAR(100) NOT NULL,
    icon VARCHAR(50),
    description TEXT,
    requires_linked_ebook BOOLEAN NOT NULL DEFAULT FALSE,
    max_body_length INTEGER NOT NULL DEFAULT 500,
    allow_image BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0
);

-- Seed default update types
INSERT INTO author_update_types (slug, label, icon, description, sort_order) VALUES
    ('announcement', 'Announcement', 'megaphone', 'General announcements to your readers', 0),
    ('new_release', 'New Release', 'sparkles', 'Announce a new book or edition', 1),
    ('event', 'Event', 'calendar', 'Promote an upcoming event', 2),
    ('milestone', 'Milestone', 'trophy', 'Celebrate a milestone (borrows, reviews, etc.)', 3),
    ('behind_the_scenes', 'Behind the Scenes', 'eye', 'Share your writing process or inspiration', 4)
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE IF NOT EXISTS author_updates (
    id SERIAL PRIMARY KEY,
    author_id INTEGER NOT NULL REFERENCES indie_authors(id) ON DELETE CASCADE,
    metislib_author_id VARCHAR(255),
    update_type_id INTEGER NOT NULL REFERENCES author_update_types(id),
    title VARCHAR(200),
    body TEXT NOT NULL,
    image_url VARCHAR(500),
    linked_ebook_id INTEGER REFERENCES indie_ebooks(id) ON DELETE SET NULL,
    metislib_content_id VARCHAR(255),
    linked_event_id INTEGER REFERENCES events(id) ON DELETE SET NULL,
    is_draft BOOLEAN NOT NULL DEFAULT TRUE,
    staff_approved BOOLEAN NOT NULL DEFAULT FALSE,
    rejection_note TEXT,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_author_updates_author ON author_updates (author_id);
CREATE INDEX IF NOT EXISTS ix_author_updates_published ON author_updates (published_at) WHERE published_at IS NOT NULL AND is_draft = FALSE;
CREATE INDEX IF NOT EXISTS ix_author_updates_pending ON author_updates (created_at) WHERE is_draft = FALSE AND staff_approved = FALSE AND published_at IS NULL;

CREATE TABLE IF NOT EXISTS update_reactions (
    id SERIAL PRIMARY KEY,
    update_id INTEGER NOT NULL REFERENCES author_updates(id) ON DELETE CASCADE,
    patron_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    patron_ref VARCHAR(255),
    reaction_type VARCHAR(50) NOT NULL DEFAULT 'heart',
    reacted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (update_id, patron_id)
);
CREATE INDEX IF NOT EXISTS ix_update_reactions_update ON update_reactions (update_id);

-- ============================================================================
-- System 3: Discovery — Editorial Content
-- ============================================================================

CREATE TABLE IF NOT EXISTS editorial_feature_types (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(50) UNIQUE NOT NULL,
    label VARCHAR(100) NOT NULL,
    icon VARCHAR(50),
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0
);

-- Seed default editorial types
INSERT INTO editorial_feature_types (slug, label, icon, description, sort_order) VALUES
    ('author_spotlight', 'Author Spotlight', 'user', 'In-depth feature on an indie author', 0),
    ('staff_interview', 'Staff Interview', 'mic', 'Q&A with an author conducted by staff', 1),
    ('themed_collection', 'Themed Collection', 'library', 'Curated books around a theme', 2),
    ('new_author_welcome', 'New Author Welcome', 'heart', 'Welcome feature for newly approved authors', 3),
    ('seasonal_roundup', 'Seasonal Roundup', 'sun', 'Seasonal reading recommendations', 4)
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE IF NOT EXISTS editorial_features (
    id SERIAL PRIMARY KEY,
    title VARCHAR(300) NOT NULL,
    subtitle VARCHAR(500),
    body TEXT NOT NULL,
    feature_type_id INTEGER NOT NULL REFERENCES editorial_feature_types(id),
    cover_image_url VARCHAR(500),
    linked_author_id INTEGER REFERENCES indie_authors(id) ON DELETE SET NULL,
    metislib_author_id VARCHAR(255),
    linked_ebook_ids JSONB DEFAULT '[]'::jsonb,
    metislib_content_ids JSONB DEFAULT '[]'::jsonb,
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    published_at TIMESTAMPTZ,
    display_priority INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ,
    created_by_id INTEGER NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_editorial_features_published ON editorial_features (display_priority) WHERE is_published = TRUE;
CREATE INDEX IF NOT EXISTS ix_editorial_features_author ON editorial_features (linked_author_id) WHERE linked_author_id IS NOT NULL;

-- ============================================================================
-- Configuration System
-- ============================================================================

CREATE TABLE IF NOT EXISTS indie_platform_settings (
    key VARCHAR(100) PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL
);

-- Seed default settings
INSERT INTO indie_platform_settings (key, value) VALUES
    ('trust_level_auto_approve_updates', '{"0": false, "1": true, "2": true}'::jsonb),
    ('trust_level_create_events', '{"0": false, "1": "staff_approval", "2": true}'::jsonb),
    ('reactions_enabled', 'true'::jsonb),
    ('reaction_types', '[{"slug": "heart", "label": "Love"}]'::jsonb),
    ('follower_counts_public', 'true'::jsonb),
    ('favorite_counts_public', 'true'::jsonb),
    ('happening_now_enabled', 'true'::jsonb),
    ('for_you_feed_enabled', 'true'::jsonb),
    ('update_max_body_length', '500'::jsonb),
    ('editorial_hero_enabled', 'true'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- ============================================================================
-- Alter existing tables
-- ============================================================================

ALTER TABLE events ADD COLUMN IF NOT EXISTS indie_author_id INTEGER REFERENCES indie_authors(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS ix_events_indie_author ON events (indie_author_id) WHERE indie_author_id IS NOT NULL;

ALTER TABLE indie_authors ADD COLUMN IF NOT EXISTS pinned_ebook_id INTEGER REFERENCES indie_ebooks(id) ON DELETE SET NULL;
```

### Step 2: Create SQLAlchemy models

Create `/opt/l30/backend/app/models/indie_engagement.py` with all new models:

- `PatronAuthorFollow` — follows table
- `PatronFavorite` — favorites table
- `PatronReadingList` — reading lists
- `ReadingListItem` — list items
- `AuthorUpdateType` — configurable update types
- `AuthorUpdate` — author posts
- `UpdateReaction` — reactions to updates
- `EditorialFeatureType` — configurable editorial types
- `EditorialFeature` — staff editorial content
- `IndiePlatformSetting` — key-value settings

**Pattern to follow:** Inherit from `Base` (from `app.core.database`). Use `Column()`, `relationship()`, `ForeignKey()`. Add `__tablename__`. Use `SQLEnum` for any enum columns. Add `back_populates` on relationships.

### Step 3: Register models in `__init__.py`

Add to `/opt/l30/backend/app/models/__init__.py`:

```python
from .indie_engagement import (
    PatronAuthorFollow, PatronFavorite,
    PatronReadingList, ReadingListItem,
    AuthorUpdateType, AuthorUpdate, UpdateReaction,
    EditorialFeatureType, EditorialFeature,
    IndiePlatformSetting,
)
```

### Step 4: Add columns + relationships to existing models

In `/opt/l30/backend/app/models/indie_author.py` — add to `IndieAuthor`:
```python
pinned_ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="SET NULL"), nullable=True)
pinned_ebook = relationship("IndieEbook", foreign_keys=[pinned_ebook_id])
updates = relationship("AuthorUpdate", back_populates="author", lazy="dynamic")
followers = relationship("PatronAuthorFollow", back_populates="author", lazy="dynamic")
```

In `/opt/l30/backend/app/models/event.py` — add to `Event`:
```python
indie_author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="SET NULL"), nullable=True)
indie_author = relationship("IndieAuthor", foreign_keys=[indie_author_id])
```

### Step 5: Run migration

```bash
cd /opt/l30 && docker-compose exec -T l30-backend python -c "
import asyncio
from app.core.database import engine
async def run():
    async with engine.begin() as conn:
        with open('/app/migrations/indie_engagement_platform.sql') as f:
            sql = f.read()
        for statement in sql.split(';'):
            stmt = statement.strip()
            if stmt and not stmt.startswith('--'):
                await conn.execute(text(stmt))
    print('Migration complete')
from sqlalchemy import text
asyncio.run(run())
"
```

### Step 6: Verify migration

```bash
cd /opt/l30 && docker-compose exec -T l30-database psql -U l30_user -d l30_db -c "\dt *patron_*; \dt *author_update*; \dt *editorial_*; \dt *indie_platform*;"
```

Expected: All 10 new tables visible.

### Step 7: Commit

```bash
git add backend/migrations/indie_engagement_platform.sql backend/app/models/indie_engagement.py
git commit -m "feat: add indie engagement platform database tables and models

Creates 10 new tables for patron engagement (follows, favorites, reading lists),
author presence (updates, reactions), editorial content, and platform settings.
Adds indie_author_id to events and pinned_ebook_id to indie_authors."
```

---

## Task 2: Platform Settings Backend + API

**Files:**
- Create: `/opt/l30/backend/app/services/indie_platform_settings_service.py`
- Create: `/opt/l30/backend/app/api/v1/indie/platform_settings.py`
- Create: `/opt/l30/backend/app/schemas/indie_platform_settings.py`
- Modify: `/opt/l30/backend/app/api/v1/registry.py` (register router)

### Step 1: Create service

`/opt/l30/backend/app/services/indie_platform_settings_service.py`:

```python
import logging
from typing import Any, Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.dialects.postgresql import insert as pg_insert
from ..models.indie_engagement import IndiePlatformSetting

logger = logging.getLogger(__name__)

# Default values — used when a key doesn't exist in the DB yet
SETTING_DEFAULTS: dict[str, Any] = {
    "trust_level_auto_approve_updates": {"0": False, "1": True, "2": True},
    "trust_level_create_events": {"0": False, "1": "staff_approval", "2": True},
    "reactions_enabled": True,
    "reaction_types": [{"slug": "heart", "label": "Love"}],
    "follower_counts_public": True,
    "favorite_counts_public": True,
    "happening_now_enabled": True,
    "for_you_feed_enabled": True,
    "update_max_body_length": 500,
    "editorial_hero_enabled": True,
}

# Keys that are safe to expose to the frontend (no secrets)
PUBLIC_KEYS = {
    "reactions_enabled", "reaction_types", "follower_counts_public",
    "favorite_counts_public", "happening_now_enabled", "for_you_feed_enabled",
    "update_max_body_length", "editorial_hero_enabled",
}


async def get_setting(db: AsyncSession, key: str) -> Any:
    """Get a single setting value. Returns default if not in DB."""
    result = await db.execute(
        select(IndiePlatformSetting.value).where(IndiePlatformSetting.key == key)
    )
    row = result.scalar_one_or_none()
    if row is not None:
        return row
    return SETTING_DEFAULTS.get(key)


async def get_all_settings(db: AsyncSession) -> dict[str, Any]:
    """Get all settings, merged with defaults."""
    result = await db.execute(select(IndiePlatformSetting))
    db_settings = {row.key: row.value for row in result.scalars().all()}
    merged = {**SETTING_DEFAULTS, **db_settings}
    return merged


async def get_public_settings(db: AsyncSession) -> dict[str, Any]:
    """Get only public-safe settings for frontend consumption."""
    all_settings = await get_all_settings(db)
    return {k: v for k, v in all_settings.items() if k in PUBLIC_KEYS}


async def set_setting(db: AsyncSession, key: str, value: Any, user_id: Optional[int] = None) -> None:
    """Upsert a setting."""
    stmt = pg_insert(IndiePlatformSetting).values(
        key=key, value=value, updated_by_id=user_id
    ).on_conflict_do_update(
        index_elements=["key"],
        set_={"value": value, "updated_by_id": user_id}
    )
    await db.execute(stmt)
```

### Step 2: Create Pydantic schemas

`/opt/l30/backend/app/schemas/indie_platform_settings.py`:

```python
from pydantic import BaseModel
from typing import Any


class SettingUpdate(BaseModel):
    key: str
    value: Any


class SettingsBulkUpdate(BaseModel):
    settings: list[SettingUpdate]


class SettingsResponse(BaseModel):
    settings: dict[str, Any]
```

### Step 3: Create API router

`/opt/l30/backend/app/api/v1/indie/platform_settings.py`:

```python
import logging
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User
from ....schemas.indie_platform_settings import SettingUpdate, SettingsBulkUpdate, SettingsResponse
from ....services.indie_platform_settings_service import (
    get_all_settings, get_public_settings, set_setting,
)
from ..auth import get_current_user
from ..dependencies import require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/settings", tags=["indie-platform-settings"])


@router.get("/public", response_model=SettingsResponse)
async def get_public_platform_settings(db: AsyncSession = Depends(get_db)):
    """Public endpoint — returns settings safe for frontend consumption."""
    settings = await get_public_settings(db)
    return SettingsResponse(settings=settings)


@router.get("/all", response_model=SettingsResponse)
async def get_all_platform_settings(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff-only — returns all settings including internal ones."""
    settings = await get_all_settings(db)
    return SettingsResponse(settings=settings)


@router.put("")
async def update_platform_settings(
    body: SettingsBulkUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff-only — bulk update settings."""
    for item in body.settings:
        await set_setting(db, item.key, item.value, current_user.id)
    return {"status": "ok", "updated": len(body.settings)}
```

### Step 4: Register router in registry.py

In `/opt/l30/backend/app/api/v1/registry.py`, add in the indie platform section (near line 214):

```python
indie_platform_settings = _lazy_import('app.api.v1.indie.platform_settings')
app.include_router(indie_platform_settings.router, prefix="/api/v1", dependencies=_indie_deps)
```

### Step 5: Verify

```bash
curl -s http://localhost:8081/api/v1/indie/settings/public | python3 -m json.tool
```

Expected: JSON response with public settings.

### Step 6: Commit

```bash
git commit -m "feat: add indie platform settings service and API

Config-driven settings stored in indie_platform_settings table.
Public endpoint for frontend, staff-only endpoint for admin.
All behavioral config (trust levels, reactions, toggles) lives here."
```

---

## Task 3: Patron Engagement Backend (Follows, Favorites, Reading Lists)

**Files:**
- Create: `/opt/l30/backend/app/api/v1/indie/follows.py`
- Create: `/opt/l30/backend/app/api/v1/indie/favorites.py`
- Create: `/opt/l30/backend/app/api/v1/indie/patron_reading_lists.py`
- Create: `/opt/l30/backend/app/schemas/indie_engagement.py`
- Modify: `/opt/l30/backend/app/api/v1/registry.py` (register 3 routers)

### Step 1: Create Pydantic schemas

`/opt/l30/backend/app/schemas/indie_engagement.py`:

Schemas for:
- `FollowResponse` — author_id, pen_name, profile_image_url, followed_at
- `FollowedAuthorsResponse` — list of FollowResponse + total count
- `FavoriteResponse` — ebook_id, title, cover_image_url, favorited_at
- `FavoritesListResponse` — list of FavoriteResponse + total count
- `ReadingListCreate` — name, description
- `ReadingListUpdate` — name, description, is_public
- `ReadingListResponse` — id, name, description, is_public, share_token, item_count, created_at
- `ReadingListDetailResponse` — ReadingListResponse + items list
- `ReadingListItemResponse` — ebook_id, title, cover, author, source_type, sort_order, added_at
- `AddToListRequest` — ebook_id, metislib_content_id (optional), source_type (optional)
- `ReorderRequest` — list of {ebook_id, sort_order}

### Step 2: Create follows router

`/opt/l30/backend/app/api/v1/indie/follows.py`:

Endpoints:
- `POST /indie/follows/{author_id}` — follow (insert, return 201, ignore duplicate via ON CONFLICT DO NOTHING)
- `DELETE /indie/follows/{author_id}` — unfollow (delete, return 204)
- `GET /indie/follows` — list followed authors (join with indie_authors for pen_name, profile_image_url)
- `GET /indie/follows/{author_id}/status` — check if following (returns `{following: bool}`)
- `GET /indie/follows/{author_id}/count` — public follower count for an author

All require auth except the count endpoint. Use `Depends(get_current_user)` for auth. Use `Depends(get_optional_user)` for count (to check FOMO settings).

### Step 3: Create favorites router

`/opt/l30/backend/app/api/v1/indie/favorites.py`:

Endpoints:
- `POST /indie/favorites/{ebook_id}` — favorite (insert, populate metislib_content_id from ebook if available)
- `DELETE /indie/favorites/{ebook_id}` — unfavorite
- `GET /indie/favorites` — list favorites with pagination (join indie_ebooks for title, cover)
- `GET /indie/favorites/{ebook_id}/status` — check if favorited
- `GET /indie/favorites/{ebook_id}/count` — public favorite count for a book

### Step 4: Create reading lists router

`/opt/l30/backend/app/api/v1/indie/patron_reading_lists.py`:

Endpoints:
- `POST /indie/reading-lists` — create list (validate max 50 lists per patron)
- `GET /indie/reading-lists` — list my lists with item counts
- `GET /indie/reading-lists/{id}` — get list detail with items (verify ownership)
- `PUT /indie/reading-lists/{id}` — update name/description/is_public (generate share_token on first is_public=True)
- `DELETE /indie/reading-lists/{id}` — delete list (verify ownership)
- `POST /indie/reading-lists/{id}/items` — add book to list (verify ownership, validate max 200 items)
- `DELETE /indie/reading-lists/{id}/items/{ebook_id}` — remove book from list
- `PUT /indie/reading-lists/{id}/items/reorder` — bulk update sort_order
- `GET /indie/lists/{share_token}` — public shared list (no auth, returns 404 if not public)

**Important:** The public shared list endpoint has a DIFFERENT prefix (`/indie/lists/`) than the authenticated ones (`/indie/reading-lists/`). This keeps the public URL short and clean.

### Step 5: Register all 3 routers in registry.py

Add to the indie platform section:

```python
indie_follows = _lazy_import('app.api.v1.indie.follows')
indie_favorites = _lazy_import('app.api.v1.indie.favorites')
indie_patron_reading_lists = _lazy_import('app.api.v1.indie.patron_reading_lists')
app.include_router(indie_follows.router, prefix="/api/v1", dependencies=_indie_deps)
app.include_router(indie_favorites.router, prefix="/api/v1", dependencies=_indie_deps)
app.include_router(indie_patron_reading_lists.router, prefix="/api/v1", dependencies=_indie_deps)
```

### Step 6: Verify

```bash
# Test follow
curl -X POST http://localhost:8081/api/v1/indie/follows/1 -H "Authorization: Bearer $TOKEN"
# Test list follows
curl http://localhost:8081/api/v1/indie/follows -H "Authorization: Bearer $TOKEN"
# Test create reading list
curl -X POST http://localhost:8081/api/v1/indie/reading-lists \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "Summer Reads"}'
```

### Step 7: Commit

```bash
git commit -m "feat: add patron engagement API — follows, favorites, reading lists

Follows: follow/unfollow authors, list follows, check status, public count.
Favorites: favorite/unfavorite books, list favorites, public count.
Reading lists: CRUD, add/remove/reorder items, public sharing via UUID token.
All use MetisLib IDs as secondary keys for future extractability."
```

---

## Task 4: Author Updates Backend (Updates + Reactions)

**Files:**
- Create: `/opt/l30/backend/app/api/v1/indie/author_updates.py`
- Create: `/opt/l30/backend/app/schemas/author_updates.py`
- Modify: `/opt/l30/backend/app/api/v1/registry.py` (register router)

### Step 1: Create Pydantic schemas

`/opt/l30/backend/app/schemas/author_updates.py`:

Schemas for:
- `AuthorUpdateCreate` — update_type_id, title (optional), body, image_url (optional), linked_ebook_id (optional), linked_event_id (optional)
- `AuthorUpdateEdit` — same fields, all optional
- `AuthorUpdateResponse` — id, author (pen_name, profile_image_url, slug), update_type (slug, label, icon), title, body, image_url, linked_ebook (title, slug, cover if present), linked_event (title, starts_at if present), is_draft, staff_approved, published_at, reaction_count, user_reacted (bool, for logged-in patron)
- `UpdateTypeResponse` — id, slug, label, icon, description, requires_linked_ebook, max_body_length, allow_image, is_active
- `UpdateTypeCreate` — slug, label, icon, description, etc.
- `UpdateTypeEdit` — all optional
- `StaffRejectRequest` — note (string)

### Step 2: Create author updates router

`/opt/l30/backend/app/api/v1/indie/author_updates.py`:

**Author endpoints (require auth + verified author):**
- `POST /indie/updates` — create update draft. Validate: body length against update type's max_body_length, linked_ebook belongs to author, linked_event exists.
- `GET /indie/updates/mine` — list author's updates (drafts + published)
- `PUT /indie/updates/{id}` — edit update (must be draft or rejected, verify ownership)
- `DELETE /indie/updates/{id}` — delete update (verify ownership)
- `POST /indie/updates/{id}/publish` — publish update. Check trust level via `indie_platform_settings_service.get_setting(db, "trust_level_auto_approve_updates")`. If auto-approved, set `staff_approved=True` and `published_at=now()`. Otherwise set `is_draft=False`, leave `staff_approved=False`.

**Patron endpoints (require auth):**
- `GET /indie/updates/feed` — paginated feed of published, approved updates from followed authors. Join with `patron_author_follows`. Include reaction count and whether current user reacted.
- `POST /indie/updates/{id}/react` — add reaction (insert, ON CONFLICT DO NOTHING)
- `DELETE /indie/updates/{id}/react` — remove reaction

**Public endpoints (no auth):**
- `GET /indie/updates/author/{author_id}` — published updates for an author (for profile page)
- `GET /indie/updates/recent` — recent published updates (for Happening Now)

**Staff endpoints (require staff):**
- `GET /indie/updates/pending` — pending approval queue (is_draft=False, staff_approved=False, published_at IS NULL). Filterable by author, type, date range.
- `POST /indie/updates/{id}/approve` — set staff_approved=True, published_at=now()
- `POST /indie/updates/{id}/reject` — set rejection_note, keep staff_approved=False

**Update type management (require staff):**
- `GET /indie/updates/types` — list all types (include inactive)
- `POST /indie/updates/types` — create type
- `PUT /indie/updates/types/{id}` — edit type
- `DELETE /indie/updates/types/{id}` — soft delete (set is_active=False)

### Step 3: Register router

```python
indie_author_updates = _lazy_import('app.api.v1.indie.author_updates')
app.include_router(indie_author_updates.router, prefix="/api/v1", dependencies=_indie_deps)
```

### Step 4: Commit

```bash
git commit -m "feat: add author updates API — mini-blog with trust-level gating

Authors create updates (drafts → publish). Trust level determines auto-approval.
Patrons see feed of followed authors' updates. One-way reactions (no comments).
Staff approval queue for lower trust levels. Configurable update types."
```

---

## Task 5: Author Analytics Backend

**Files:**
- Create: `/opt/l30/backend/app/services/indie_analytics_service.py`
- Create: `/opt/l30/backend/app/api/v1/indie/author_analytics.py`
- Create: `/opt/l30/backend/app/schemas/indie_analytics.py`
- Modify: `/opt/l30/backend/app/api/v1/registry.py` (register router)

### Step 1: Create analytics service

`/opt/l30/backend/app/services/indie_analytics_service.py`:

The service replaces the hardcoded analytics page. All methods take `author_id` (resolves internally) and return data structures the frontend can chart.

```python
class IndieAnalyticsService:
    @staticmethod
    async def get_borrow_timeseries(db: AsyncSession, author_id: int, period: str, book_id: int | None = None) -> list[dict]:
        """Returns [{date: "2026-03-01", count: 5}, ...] for the given period."""
        # Query indie_ebook_borrows joined with indie_ebooks WHERE author_id
        # Group by date_trunc(period, borrowed_at)
        # period: "day" (last 30 days), "week" (last 12 weeks), "month" (last 12 months)

    @staticmethod
    async def get_follower_timeseries(db: AsyncSession, author_id: int, period: str) -> dict:
        """Returns {total: int, timeseries: [{date, count}]}."""
        # Query patron_author_follows WHERE author_id, group by date_trunc

    @staticmethod
    async def get_top_books(db: AsyncSession, author_id: int, sort_by: str = "borrows", limit: int = 10) -> list[dict]:
        """Returns [{title, borrows, favorites, avg_rating, earnings}, ...]."""
        # Join indie_ebooks with aggregates from borrows, favorites, royalty_transactions
        # Sort by: borrows, favorites, ratings, earnings

    @staticmethod
    async def get_engagement_summary(db: AsyncSession, author_id: int, period: str) -> dict:
        """Returns {favorites: int, reading_list_appearances: int, update_reactions: int, new_followers: int}."""
        # Count from patron_favorites, reading_list_items, update_reactions, patron_author_follows
        # Filtered to the given period

    @staticmethod
    async def get_earnings_timeseries(db: AsyncSession, author_id: int, period: str) -> list[dict]:
        """Returns [{date, amount}, ...] from royalty_transactions."""

    @staticmethod
    async def get_event_performance(db: AsyncSession, author_id: int) -> list[dict]:
        """Returns [{event_title, rsvp_count, questions_count}, ...] from events + ama_sessions."""
        # Join events WHERE indie_author_id = author_id
        # Count event_registrations and ama_questions per event
```

### Step 2: Create Pydantic schemas

`/opt/l30/backend/app/schemas/indie_analytics.py`:

- `TimeseriesPoint` — date (str), count (int)
- `BorrowTimeseries` — period, timeseries list, total
- `FollowerStats` — total, timeseries list
- `TopBook` — title, slug, borrows, favorites, avg_rating, earnings
- `EngagementSummary` — favorites, reading_list_appearances, update_reactions, new_followers
- `EarningsPoint` — date, amount (Decimal)
- `EventPerformance` — event_title, rsvp_count, attendance_count, questions_count

### Step 3: Create analytics router

`/opt/l30/backend/app/api/v1/indie/author_analytics.py`:

All endpoints require auth + verified author:

- `GET /indie/analytics/borrows?period=week&book_id=` → `get_borrow_timeseries`
- `GET /indie/analytics/followers?period=month` → `get_follower_timeseries`
- `GET /indie/analytics/top-books?sort_by=borrows&limit=10` → `get_top_books`
- `GET /indie/analytics/engagement?period=month` → `get_engagement_summary`
- `GET /indie/analytics/earnings?period=month` → `get_earnings_timeseries`
- `GET /indie/analytics/events` → `get_event_performance`

**Validate period:** Must be "day", "week", or "month". Default "week".

**Auth pattern:** Get current user, look up their indie_author record, pass author_id to service. Return 403 if not a verified author.

### Step 4: Register router + commit

```bash
git commit -m "feat: add author analytics API — real timeseries replacing scaffold

Borrow/follower/earnings timeseries by day/week/month.
Top books by borrows/favorites/ratings/earnings.
Engagement summary (favorites, list appearances, reactions, followers).
Event performance from existing event/AMA data."
```

---

## Task 6: Editorial + Discovery Backend

**Files:**
- Create: `/opt/l30/backend/app/api/v1/indie/editorial.py`
- Create: `/opt/l30/backend/app/schemas/editorial.py`
- Create: `/opt/l30/backend/app/services/discovery_feed_service.py`
- Create: `/opt/l30/backend/app/api/v1/indie/discovery_feed.py`
- Modify: `/opt/l30/backend/app/api/v1/registry.py` (register 2 routers)

### Step 1: Create editorial schemas

`/opt/l30/backend/app/schemas/editorial.py`:

- `EditorialFeatureCreate` — title, subtitle, body, feature_type_id, cover_image_url, linked_author_id, linked_ebook_ids, is_published, expires_at
- `EditorialFeatureUpdate` — all optional
- `EditorialFeatureResponse` — all fields + feature_type (slug, label, icon), linked_author (pen_name, slug if present), created_by (display_name)
- `EditorialFeatureTypeCreate` — slug, label, icon, description
- `EditorialFeatureTypeUpdate` — all optional
- `ReorderRequest` — list of {id, display_priority}

### Step 2: Create editorial router

`/opt/l30/backend/app/api/v1/indie/editorial.py`:

**Public endpoints:**
- `GET /indie/editorial` — list published features (filter by type, exclude expired). Paginated. Sort by display_priority.
- `GET /indie/editorial/{id}` — get feature detail with linked author and ebook data.

**Staff endpoints:**
- `POST /indie/editorial` — create feature (set created_by_id)
- `PUT /indie/editorial/{id}` — update (set published_at on first publish)
- `DELETE /indie/editorial/{id}` — delete
- `PUT /indie/editorial/reorder` — bulk update display_priority
- `GET /indie/editorial/types` — list feature types
- `POST /indie/editorial/types` — create type
- `PUT /indie/editorial/types/{id}` — update type

### Step 3: Create discovery feed service

`/opt/l30/backend/app/services/discovery_feed_service.py`:

```python
class DiscoveryFeedService:
    @staticmethod
    async def get_personalized_feed(db: AsyncSession, patron_id: int | None, page: int, limit: int) -> dict:
        """Returns mixed feed with feed_reason tags."""
        items = []
        if patron_id:
            # 1. New releases from followed authors (last 30 days)
            # 2. Updates from followed authors
            # 3. Collaborative filtering: books favorited by similar patrons
            # 4. Genre affinity: books in genres patron borrows most
        # 5. Backfill: staff picks, trending, new releases
        # Deduplicate, paginate, return with feed_reason

    @staticmethod
    async def get_happening_now(db: AsyncSession) -> dict:
        """Aggregates live activity for the Happening Now section."""
        # events: upcoming 30 days, limit 3
        # live_amas: ama_sessions WHERE status = 'LIVE'
        # recent_updates: author_updates WHERE published_at > now() - 7d
        # new_releases: indie_ebooks WHERE approved_at > now() - 7d
        # active_readers: COUNT(indie_ebook_borrows WHERE status = 'ACTIVE')

    @staticmethod
    async def get_genre_affinity(db: AsyncSession, patron_id: int) -> list[str]:
        """Returns patron's top genres by borrow count."""

    @staticmethod
    async def get_similar_patrons_favorites(db: AsyncSession, patron_id: int, limit: int) -> list:
        """Collaborative filtering: books favorited by patrons with similar taste."""
```

### Step 4: Create discovery feed router

`/opt/l30/backend/app/api/v1/indie/discovery_feed.py`:

- `GET /indie/discovery/for-you?page=1&limit=20` — personalized feed (auth optional; anonymous gets staff picks)
- `GET /indie/discovery/happening-now` — public, cached 60s in Redis

**Redis caching for happening-now:**
```python
import json
from ....core.redis import get_redis

HAPPENING_NOW_KEY = "indie:happening_now"
HAPPENING_NOW_TTL = 60

@router.get("/indie/discovery/happening-now")
async def happening_now(db: AsyncSession = Depends(get_db)):
    redis = await get_redis()
    cached = await redis.get(HAPPENING_NOW_KEY)
    if cached:
        return json.loads(cached)
    data = await DiscoveryFeedService.get_happening_now(db)
    await redis.setex(HAPPENING_NOW_KEY, HAPPENING_NOW_TTL, json.dumps(data, default=str))
    return data
```

### Step 5: Register routers + commit

```bash
git commit -m "feat: add editorial content + discovery feed APIs

Editorial: CRUD for staff-authored features with type management.
Discovery feed: personalized For You feed with feed_reason tags.
Happening Now: aggregated live activity cached in Redis (60s TTL).
Collaborative filtering via SQL — no ML required."
```

---

## Task 7: Frontend — All Pages and Components

This is the largest task. It should be split into sub-tasks and potentially further parallelized. Each sub-task produces one page or component group.

**New files to create:**

### 7a: API Client Layer

Create `/opt/l30/frontend/src/api/domains/content/indie-engagement-api.ts`:

All API functions for the engagement platform:
```typescript
// Follows
export async function followAuthor(authorId: number): Promise<void>
export async function unfollowAuthor(authorId: number): Promise<void>
export async function getFollowedAuthors(): Promise<FollowedAuthorsResponse>
export async function getFollowStatus(authorId: number): Promise<{following: boolean}>
export async function getFollowerCount(authorId: number): Promise<{count: number}>

// Favorites
export async function favoriteEbook(ebookId: number): Promise<void>
export async function unfavoriteEbook(ebookId: number): Promise<void>
export async function getFavorites(page?: number): Promise<FavoritesListResponse>
export async function getFavoriteStatus(ebookId: number): Promise<{favorited: boolean}>
export async function getFavoriteCount(ebookId: number): Promise<{count: number}>

// Reading Lists
export async function createReadingList(data: {name: string, description?: string}): Promise<ReadingListResponse>
export async function getMyReadingLists(): Promise<ReadingListResponse[]>
export async function getReadingList(id: number): Promise<ReadingListDetailResponse>
export async function updateReadingList(id: number, data: Partial<ReadingListUpdate>): Promise<ReadingListResponse>
export async function deleteReadingList(id: number): Promise<void>
export async function addToReadingList(listId: number, ebookId: number): Promise<void>
export async function removeFromReadingList(listId: number, ebookId: number): Promise<void>
export async function reorderReadingList(listId: number, items: {ebook_id: number, sort_order: number}[]): Promise<void>
export async function getSharedReadingList(shareToken: string): Promise<ReadingListDetailResponse>

// Author Updates
export async function getUpdateFeed(page?: number): Promise<AuthorUpdateResponse[]>
export async function getAuthorUpdates(authorId: number): Promise<AuthorUpdateResponse[]>
export async function getRecentUpdates(): Promise<AuthorUpdateResponse[]>
export async function reactToUpdate(updateId: number): Promise<void>
export async function unreactToUpdate(updateId: number): Promise<void>
// Author-facing
export async function createUpdate(data: AuthorUpdateCreate): Promise<AuthorUpdateResponse>
export async function editUpdate(id: number, data: Partial<AuthorUpdateCreate>): Promise<AuthorUpdateResponse>
export async function deleteUpdate(id: number): Promise<void>
export async function publishUpdate(id: number): Promise<AuthorUpdateResponse>
export async function getMyUpdates(): Promise<AuthorUpdateResponse[]>
export async function getUpdateTypes(): Promise<UpdateTypeResponse[]>

// Analytics
export async function getBorrowTimeseries(period: string, bookId?: number): Promise<BorrowTimeseries>
export async function getFollowerTimeseries(period: string): Promise<FollowerStats>
export async function getTopBooks(sortBy?: string, limit?: number): Promise<TopBook[]>
export async function getEngagementSummary(period: string): Promise<EngagementSummary>
export async function getEarningsTimeseries(period: string): Promise<EarningsPoint[]>
export async function getEventPerformance(): Promise<EventPerformance[]>

// Editorial
export async function getEditorialFeatures(page?: number, typeSlug?: string): Promise<EditorialFeatureResponse[]>
export async function getEditorialFeature(id: number): Promise<EditorialFeatureResponse>

// Discovery
export async function getForYouFeed(page?: number): Promise<ForYouFeedResponse>
export async function getHappeningNow(): Promise<HappeningNowResponse>

// Platform settings
export async function getPublicSettings(): Promise<Record<string, any>>
```

### 7b: Patron Engagement UI

**Modify existing pages:**

1. **IndieBookDetailPage.tsx** — Add:
   - Heart icon button (toggle favorite) next to share button
   - "Add to List" dropdown button
   - Follow author button in the author section
   - Favorite count (if setting enabled)

2. **IndieAuthorProfilePage.tsx** — Add:
   - Follow/Unfollow button with follower count
   - "Upcoming Events" section (query events by indie_author_id)
   - "Recent Updates" section (author_updates)
   - "Pinned Book" hero section (if pinned_ebook_id set)
   - Editorial spotlight section (if editorial_feature links to this author)

3. **Account page** — Add new "My Indie Library" tab with:
   - Followed Authors grid (cards with unfollow button)
   - Favorites grid (book cards with unfavorite button)
   - My Reading Lists (list cards with item counts, edit/delete/share)

**Create new pages:**

4. **IndieReadingListPage.tsx** — `/indie/reading-lists/{id}`:
   - List name, description, edit button (if owner)
   - Share toggle + copy link button
   - Drag-to-reorder book cards
   - Remove button per item

5. **IndieSharedListPage.tsx** — `/indie/lists/{shareToken}`:
   - Public view, no auth required
   - List name, description, creator name
   - Read-only book grid

### 7c: Author Updates UI

**Modify existing pages:**

1. **IndieAuthorDashboardPage.tsx** — Add:
   - "My Updates" section showing recent drafts and published updates
   - "Create Update" button → modal or inline form
   - Reaction counts on published updates

**Create new components:**

2. **AuthorUpdateCard.tsx** — Reusable card for update feed:
   - Author avatar + pen name + timestamp
   - Update type badge (icon + label)
   - Title (if present), body text
   - Linked book card (if present)
   - Linked event card (if present)
   - Image (if present)
   - Reaction button + count

3. **AuthorUpdateForm.tsx** — Create/edit form:
   - Update type selector (from types API)
   - Title input (optional)
   - Body textarea with character counter (max from type config)
   - Image URL input (if type allows)
   - Link ebook dropdown (author's books)
   - Link event dropdown (author's events)
   - Save draft / Publish buttons

### 7d: Author Analytics Page Replacement

**Replace** `IndieAuthorAnalyticsPage.tsx` entirely:

- Period selector (day/week/month) — actually wired to API
- Borrow timeseries chart (use a lightweight chart: either CSS-only bar chart or a small charting lib if one exists in the project)
- Follower growth chart
- Top books table (sortable by borrows/favorites/ratings/earnings)
- Engagement summary cards (favorites, list appearances, reactions, new followers)
- Earnings timeseries chart
- Event performance table (if author has events)

**Check if a charting library exists in the project first.** If not, use simple CSS bar charts or HTML tables with visual indicators. Do not add a new dependency without checking.

### 7e: Editorial Pages

**Create new pages:**

1. **IndieEditorialPage.tsx** — `/indie/editorial`:
   - Grid of published editorial features
   - Filter by type
   - Each card: cover image, title, subtitle, type badge, linked author

2. **IndieEditorialDetailPage.tsx** — `/indie/editorial/{id}`:
   - Full feature with markdown body
   - Linked author profile card
   - Linked book cards grid

### 7f: Discovery Page Enhancements

**Modify** `IndieDiscoverPage.tsx`:

- Add "For You" section (if authenticated and following anyone) — personalized feed
- Add "Happening Now" section — live AMAs, upcoming events, recent updates, active reader count
- Add "From the Library" section — editorial features
- Add "From Authors You Follow" section — followed authors' updates

**Create new components:**

1. **HappeningNowSection.tsx** — compact display of live activity
2. **ForYouFeedSection.tsx** — personalized book/update cards with "Because you follow [Author]" labels
3. **EditorialFeatureCard.tsx** — card for editorial content

### 7g: Staff Admin Pages

**Create new pages:**

1. **StaffEditorialManagerPage.tsx** — `/staff/indie-editorial`:
   - Table of editorial features (all, not just published)
   - Create/edit modal with markdown editor
   - Drag-to-reorder display priority
   - Type management section

2. **StaffIndiePlatformSettingsPage.tsx** — `/staff/indie-settings`:
   - Settings form reading from `/indie/settings/all`
   - Toggle switches for boolean settings
   - Trust level permission matrix (grid of checkboxes)
   - Update type management (CRUD table)
   - Reaction type management

3. **StaffAuthorUpdatesQueuePage.tsx** — `/staff/indie-updates`:
   - Table of pending updates
   - Preview modal
   - Approve/reject buttons
   - Filter by author, type, date

**Modify existing pages:**

4. **AdminIndieAuthorsPage.tsx** — Add follower count column, trust level edit
5. **AdminIndieAnalyticsPage.tsx** — Add engagement metrics section
6. **AdminIndieContentPage.tsx** — Add favorites/list appearance counts

### 7h: Route Registration

**Modify** `/opt/l30/frontend/src/routes/IndieRoutes.tsx`:

Add routes:
```typescript
<Route path="reading-lists/:id" element={<RequireAuth><IndieReadingListPage /></RequireAuth>} />
<Route path="lists/:shareToken" element={<IndieSharedListPage />} />
<Route path="editorial" element={<IndieEditorialPage />} />
<Route path="editorial/:id" element={<IndieEditorialDetailPage />} />
```

**Modify staff routes** (wherever staff routes are registered):

Add routes:
```
/staff/indie-editorial → StaffEditorialManagerPage
/staff/indie-settings → StaffIndiePlatformSettingsPage
/staff/indie-updates → StaffAuthorUpdatesQueuePage
```

### Step final: Rebuild and verify

```bash
cd /opt/l30 && docker-compose exec -T l30-frontend npm run build
```

Fix any TypeScript errors, then:

```bash
cd /opt/l30 && docker-compose restart l30-frontend l30-nginx
```

### Commit strategy for Task 7

Commit each sub-task separately:
- `feat: add indie engagement API client and TypeScript types`
- `feat: add patron engagement UI — follows, favorites, reading lists`
- `feat: add author update cards and creation form`
- `feat: replace author analytics page with real timeseries data`
- `feat: add editorial content pages`
- `feat: add discovery page enhancements — For You, Happening Now, editorial`
- `feat: add staff admin pages — editorial manager, settings, update queue`

---

## Implementation Order

```
Phase 1 (foundation):
  Task 1: Migration + Models
  Task 2: Platform Settings

Phase 2 (backends — parallel):
  Task 3: Patron Engagement API  ┐
  Task 4: Author Updates API     ├── run in parallel
  Task 5: Author Analytics API   ┘

Phase 3 (editorial + discovery):
  Task 6: Editorial + Discovery API

Phase 4 (frontend — can sub-parallelize):
  Task 7a: API client layer
  Task 7b-7h: UI pages (parallel after 7a)
```

---

## Key Codebase References

| What | Where |
|------|-------|
| Base model class | `from app.core.database import Base` |
| DB session dep | `from ....core.database import get_db` |
| Auth dep | `from ..auth import get_current_user` / `from ..auth.helpers import get_optional_user` |
| Staff dep | `from ..dependencies import require_staff` |
| Router registration | `/opt/l30/backend/app/api/v1/registry.py` (indie section ~line 204) |
| Indie feature guard | `require_indie_platform_enabled` (already imported in registry) |
| Model registration | `/opt/l30/backend/app/models/__init__.py` |
| Frontend API pattern | `fetchApi<T>(path, { method, token: getAccessToken() })` from `@/lib/api-client` |
| Frontend routes | `/opt/l30/frontend/src/routes/IndieRoutes.tsx` |
| Existing indie API types | `/opt/l30/frontend/src/api/domains/content/indie-api.ts` |
| Dark mode | `dark:` prefix, `lsc-*` colors, `brand-*` aliases |
| Auth context | `useAuth()` from `@/contexts/AuthContext` |
| React Query | `useQuery` / `useMutation` from `@tanstack/react-query` |
| Icons | `lucide-react` — import individually |
| Redis | `from ....core.redis import get_redis` (check actual import path) |
