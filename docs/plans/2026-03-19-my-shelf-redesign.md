# My Shelf Redesign — Interactive Reading Dashboard

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Transform My Shelf from a passive book tracker into a personal reading dashboard that neurodivergent patrons want to visit daily — with progress tracking, personal tags, milestones, and an activity feed.

**Architecture:** Three-zone dashboard layout (Currently Reading hero, Activity/Milestones feed, Shelf tabs). New backend models for reading progress logs, activity feed entries, milestones, and patron shelf preferences. All new features gated behind the existing `reading_shelf_enabled` toggle. ND-friendly: low friction, no guilt, opt-in gamification, milestones by default.

**Tech Stack:** FastAPI + SQLAlchemy (backend), React + TypeScript + Tailwind (frontend), PostgreSQL, React Query, lucide-react icons, react-hot-toast

---

## Design Decisions

### Neurodivergent-First Principles
- **Low friction:** Quick-log = 4 taps max. Inline progress bars. Pre-filled inputs.
- **No guilt/shame:** Milestones celebrate achievements (backward-looking). No streak-break language. No "you missed a day."
- **Opt-in intensity:** Milestones by default. Streaks/activity stats opt-in via patron preference.
- **Visual dopamine:** Progress bar animations, confetti on milestones, warm color fills. All respect `prefers-reduced-motion`.
- **No overwhelm:** Clean zones, collapsible sections, max 5 items visible before "show more."

### Progress Tracking
- **Page-level primary:** Patron enters current page number. Progress bar shows percentage.
- **Percentage fallback:** If no total pages known, show 4-button picker (25% / 50% / 75% / Done).
- **Session history:** Each log creates a row — builds reading history over time.
- **Pace stats (opt-in):** Avg pages/day, estimated finish date. Only after 3+ log entries. Framed gently.

### Tags (not custom shelves)
- Freeform personal tags on each shelf entry — non-hierarchical, low decision fatigue.
- Tag autocomplete from patron's existing tags.
- Filter bar across all shelves.
- Max 10 tags per book, 30 chars per tag.

### Motivation Layer
- **Default:** Milestone celebrations only (books finished, genres explored, goal thresholds).
- **Opt-in:** "Show my reading activity" setting enables streaks/pace display.
- **Confetti + cards:** Instant confetti animation on milestone trigger, persistent milestone card in feed.
- **My Milestones:** Revisitable section for feel-good reflection.

### Page Layout (Three Zones)
1. **Zone 1 — Currently Reading Hero:** Active book cards with progress bars + FAB for quick-log.
2. **Zone 2 — Activity & Milestones Feed:** Recent activity timeline + milestone cards. Collapsible.
3. **Zone 3 — Shelf Tabs:** Existing 5 tabs with tag filter bar above.

---

## Task 1: Backend — Reading Progress Model & Migration

**Files:**
- Create: `backend/app/models/reading_progress.py`
- Modify: `backend/app/models/__init__.py` (add import + __all__ entry)
- Modify: `backend/app/models/reading_status.py` (add `personal_tags` column)
- Create: `backend/migrations/add_reading_progress_and_tags.sql`

**Step 1: Create the ReadingProgress model**

```python
# backend/app/models/reading_progress.py
"""Reading progress model — tracks page-level reading progress over time."""

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint, func
from sqlalchemy.orm import relationship

from ..core.database import Base
from .mixins import TimestampMixin


class ReadingProgress(Base, TimestampMixin):
    """A single progress log entry for a user's reading of a catalog item."""

    __tablename__ = "reading_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    catalog_item_id = Column(
        Integer,
        ForeignKey("catalog_items.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    current_page = Column(Integer, nullable=True)
    total_pages = Column(Integer, nullable=True)
    percent = Column(Integer, nullable=False)  # 0-100
    note = Column(String(280), nullable=True)
    logged_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    __table_args__ = (
        # Index for efficient "latest entry per book" queries
        # No unique constraint — multiple entries per user-book pair (history)
    )

    user = relationship("User")
    catalog_item = relationship("CatalogItem")
```

**Step 2: Add personal_tags to ReadingStatus model**

In `backend/app/models/reading_status.py`, add after `private_notes` (line 41):
```python
from sqlalchemy import JSON
# ...
personal_tags = Column(JSON, nullable=False, server_default="[]")
```

**Step 3: Register in models/__init__.py**

Add `ReadingProgress` import and `__all__` entry alongside existing `ReadingStatus`.

**Step 4: Create SQL migration**

```sql
-- backend/migrations/add_reading_progress_and_tags.sql
-- Adds reading progress tracking and personal tags

-- Personal tags on reading_statuses
ALTER TABLE reading_statuses ADD COLUMN IF NOT EXISTS personal_tags JSONB NOT NULL DEFAULT '[]';

-- Reading progress log table
CREATE TABLE IF NOT EXISTS reading_progress (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    catalog_item_id INTEGER NOT NULL REFERENCES catalog_items(id) ON DELETE CASCADE,
    current_page INTEGER,
    total_pages INTEGER,
    percent INTEGER NOT NULL CHECK (percent >= 0 AND percent <= 100),
    note VARCHAR(280),
    logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_reading_progress_user_id ON reading_progress(user_id);
CREATE INDEX IF NOT EXISTS ix_reading_progress_catalog_item_id ON reading_progress(catalog_item_id);
CREATE INDEX IF NOT EXISTS ix_reading_progress_user_item_logged
    ON reading_progress(user_id, catalog_item_id, logged_at DESC);
```

**Step 5: Run migration against the database**

```bash
docker-compose exec backend python -c "
from app.core.database import Base, engine
from app import models
import asyncio
async def migrate():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await engine.dispose()
asyncio.run(migrate())
"
```

**Step 6: Commit**

```bash
git add backend/app/models/reading_progress.py backend/app/models/reading_status.py backend/app/models/__init__.py backend/migrations/add_reading_progress_and_tags.sql
git commit -m "feat: add reading progress model and personal tags column"
```

---

## Task 2: Backend — Activity Feed & Milestones Models

**Files:**
- Create: `backend/app/models/reading_activity.py`
- Create: `backend/app/models/reading_milestone.py`
- Create: `backend/app/models/patron_shelf_preferences.py`
- Modify: `backend/app/models/__init__.py` (add imports)
- Create: `backend/migrations/add_activity_milestones_preferences.sql`

**Step 1: Create ReadingActivity model**

```python
# backend/app/models/reading_activity.py
"""Reading activity model — feed entries for patron shelf activity."""

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import relationship

from ..core.database import Base
from .mixins import TimestampMixin


class ReadingActivity(Base, TimestampMixin):
    """A single activity feed entry."""

    __tablename__ = "reading_activities"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    catalog_item_id = Column(
        Integer,
        ForeignKey("catalog_items.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    activity_type = Column(
        String(50), nullable=False
    )  # progress_logged, status_changed, milestone_earned, book_finished, book_added
    summary = Column(String(500), nullable=False)
    metadata_json = Column(Text, nullable=True)  # JSON string for extra data
    occurred_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    user = relationship("User")
    catalog_item = relationship("CatalogItem")
```

**Step 2: Create ReadingMilestone model**

```python
# backend/app/models/reading_milestone.py
"""Reading milestone model — patron achievements and celebrations."""

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.orm import relationship

from ..core.database import Base
from .mixins import TimestampMixin


class ReadingMilestone(Base, TimestampMixin):
    """A milestone achievement for a patron."""

    __tablename__ = "reading_milestones"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    milestone_type = Column(
        String(50), nullable=False
    )  # books_finished, genre_explored, goal_percent, first_book, first_progress
    milestone_key = Column(
        String(100), nullable=False
    )  # e.g. "books_finished_10", "genre_sci-fi", "goal_50pct"
    title = Column(String(200), nullable=False)
    description = Column(String(500), nullable=True)
    earned_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    dismissed = Column(Boolean, nullable=False, default=False)

    __table_args__ = (
        # Prevent duplicate milestones
        # UniqueConstraint handled by milestone_key per user
    )

    user = relationship("User")
```

**Step 3: Create PatronShelfPreferences model**

```python
# backend/app/models/patron_shelf_preferences.py
"""Patron shelf preferences — opt-in settings for activity display."""

from sqlalchemy import Boolean, Column, ForeignKey, Integer
from sqlalchemy.orm import relationship

from ..core.database import Base
from .mixins import TimestampMixin


class PatronShelfPreferences(Base, TimestampMixin):
    """Per-patron shelf display preferences."""

    __tablename__ = "patron_shelf_preferences"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True
    )
    show_reading_activity = Column(Boolean, nullable=False, default=False)
    show_pace_stats = Column(Boolean, nullable=False, default=False)

    user = relationship("User")
```

**Step 4: SQL migration, register models, commit**

Same pattern as Task 1. Create SQL migration, register all three models in `__init__.py`, run `create_all`.

```bash
git commit -m "feat: add activity feed, milestones, and shelf preferences models"
```

---

## Task 3: Backend — Reading Progress Service & API

**Files:**
- Create: `backend/app/services/reading_progress_service.py`
- Create: `backend/app/schemas/reading_progress.py`
- Create: `backend/app/api/v1/reading_progress.py`
- Modify: `backend/app/api/v1/registry.py` (register route)

**Step 1: Create schemas**

```python
# backend/app/schemas/reading_progress.py
"""Pydantic schemas for reading progress endpoints."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field, field_validator


class ProgressLog(BaseModel):
    current_page: Optional[int] = Field(None, ge=1)
    total_pages: Optional[int] = Field(None, ge=1)
    percent: Optional[int] = Field(None, ge=0, le=100)
    note: Optional[str] = Field(None, max_length=280)

    @field_validator("percent", mode="before")
    @classmethod
    def compute_percent(cls, v, info):
        if v is not None:
            return v
        data = info.data
        if data.get("current_page") and data.get("total_pages"):
            return min(round(data["current_page"] / data["total_pages"] * 100), 100)
        return None

    def model_post_init(self, __context):
        if self.percent is None and self.current_page is None:
            raise ValueError("Either percent or current_page is required")


class ProgressLogResponse(BaseModel):
    id: int
    catalog_item_id: int
    current_page: Optional[int]
    total_pages: Optional[int]
    percent: int
    note: Optional[str]
    logged_at: datetime
    created_at: datetime

    class Config:
        from_attributes = True


class ProgressSummary(BaseModel):
    catalog_item_id: int
    current_page: Optional[int]
    total_pages: Optional[int]
    percent: int
    entries_count: int
    avg_pages_per_day: Optional[float]
    estimated_finish_date: Optional[str]
    last_logged_at: datetime
```

**Step 2: Create service**

```python
# backend/app/services/reading_progress_service.py
"""Service layer for reading progress operations."""

from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.reading_progress import ReadingProgress


class ReadingProgressService:
    """Business logic for reading progress tracking."""

    @staticmethod
    async def log_progress(
        db: AsyncSession,
        user_id: int,
        catalog_item_id: int,
        current_page: Optional[int],
        total_pages: Optional[int],
        percent: int,
        note: Optional[str] = None,
    ) -> ReadingProgress:
        entry = ReadingProgress(
            user_id=user_id,
            catalog_item_id=catalog_item_id,
            current_page=current_page,
            total_pages=total_pages,
            percent=percent,
            note=note,
        )
        db.add(entry)
        await db.commit()
        await db.refresh(entry)
        return entry

    @staticmethod
    async def get_history(
        db: AsyncSession,
        user_id: int,
        catalog_item_id: int,
        limit: int = 20,
    ) -> list[ReadingProgress]:
        result = await db.execute(
            select(ReadingProgress)
            .where(
                ReadingProgress.user_id == user_id,
                ReadingProgress.catalog_item_id == catalog_item_id,
            )
            .order_by(ReadingProgress.logged_at.desc())
            .limit(limit)
        )
        return list(result.scalars().all())

    @staticmethod
    async def get_latest(
        db: AsyncSession,
        user_id: int,
        catalog_item_id: int,
    ) -> Optional[ReadingProgress]:
        result = await db.execute(
            select(ReadingProgress)
            .where(
                ReadingProgress.user_id == user_id,
                ReadingProgress.catalog_item_id == catalog_item_id,
            )
            .order_by(ReadingProgress.logged_at.desc())
            .limit(1)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def get_all_latest(
        db: AsyncSession,
        user_id: int,
    ) -> list[dict]:
        """Get latest progress entry for each currently-reading book."""
        # Subquery for max logged_at per book
        subq = (
            select(
                ReadingProgress.catalog_item_id,
                func.max(ReadingProgress.logged_at).label("max_logged"),
            )
            .where(ReadingProgress.user_id == user_id)
            .group_by(ReadingProgress.catalog_item_id)
            .subquery()
        )
        result = await db.execute(
            select(ReadingProgress)
            .join(
                subq,
                (ReadingProgress.catalog_item_id == subq.c.catalog_item_id)
                & (ReadingProgress.logged_at == subq.c.max_logged),
            )
            .where(ReadingProgress.user_id == user_id)
        )
        return list(result.scalars().all())

    @staticmethod
    async def compute_pace(
        db: AsyncSession,
        user_id: int,
        catalog_item_id: int,
    ) -> Optional[dict]:
        """Compute reading pace. Returns None if < 3 entries."""
        entries = await ReadingProgressService.get_history(
            db, user_id, catalog_item_id, limit=100
        )
        if len(entries) < 3:
            return None

        latest = entries[0]
        earliest = entries[-1]
        days = max((latest.logged_at - earliest.logged_at).days, 1)
        pages_read = (latest.current_page or 0) - (earliest.current_page or 0)

        if pages_read <= 0 or not latest.total_pages:
            return None

        avg_pages_per_day = round(pages_read / days, 1)
        remaining = latest.total_pages - (latest.current_page or 0)
        est_days = round(remaining / avg_pages_per_day) if avg_pages_per_day > 0 else None
        est_date = (
            (datetime.now(timezone.utc) + timedelta(days=est_days)).strftime("%b %d")
            if est_days
            else None
        )

        return {
            "avg_pages_per_day": avg_pages_per_day,
            "estimated_finish_date": est_date,
            "entries_count": len(entries),
        }
```

**Step 3: Create API endpoints**

```python
# backend/app/api/v1/reading_progress.py
"""Reading progress API — log and track page-level reading progress."""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User
from ...schemas.reading_progress import ProgressLog, ProgressLogResponse, ProgressSummary
from ...services.reading_progress_service import ReadingProgressService
from .auth import get_current_user

router = APIRouter(tags=["reading-progress"])


@router.post("/reading-progress/{catalog_item_id}", response_model=ProgressLogResponse, status_code=201)
async def log_reading_progress(
    catalog_item_id: int,
    data: ProgressLog,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Log a reading progress entry."""
    return await ReadingProgressService.log_progress(
        db, current_user.id, catalog_item_id,
        data.current_page, data.total_pages, data.percent, data.note,
    )


@router.get("/reading-progress/{catalog_item_id}", response_model=List[ProgressLogResponse])
async def get_progress_history(
    catalog_item_id: int,
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get progress history for a specific book."""
    return await ReadingProgressService.get_history(
        db, current_user.id, catalog_item_id, limit
    )


@router.get("/reading-progress/{catalog_item_id}/pace", response_model=Optional[dict])
async def get_reading_pace(
    catalog_item_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get reading pace stats (requires 3+ entries)."""
    return await ReadingProgressService.compute_pace(
        db, current_user.id, catalog_item_id
    )


@router.get("/reading-progress/all/latest", response_model=List[ProgressLogResponse])
async def get_all_latest_progress(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get latest progress for all books."""
    return await ReadingProgressService.get_all_latest(db, current_user.id)
```

**Step 4: Register in registry.py**

Add alongside existing reading_status router (line ~176):
```python
reading_progress = _lazy_import('app.api.v1.reading_progress')
app.include_router(reading_progress.router, prefix="/api/v1", dependencies=[Depends(require_reading_shelf_enabled)])
```

**Step 5: Commit**

```bash
git commit -m "feat: add reading progress API with page tracking and pace stats"
```

---

## Task 4: Backend — Personal Tags API & Activity/Milestone Services

**Files:**
- Modify: `backend/app/schemas/reading_status.py` (add personal_tags to request/response)
- Modify: `backend/app/services/reading_status_service.py` (handle tags in set_status)
- Create: `backend/app/services/reading_activity_service.py`
- Create: `backend/app/services/reading_milestone_service.py`
- Create: `backend/app/api/v1/reading_activity.py`
- Create: `backend/app/api/v1/reading_milestones.py`
- Create: `backend/app/api/v1/patron_shelf_preferences.py`
- Create: `backend/app/schemas/reading_activity.py`
- Create: `backend/app/schemas/reading_milestone.py`
- Create: `backend/app/schemas/patron_shelf_preferences.py`
- Modify: `backend/app/api/v1/registry.py` (register routes)

**Step 1: Update reading status schemas to include personal_tags**

In `backend/app/schemas/reading_status.py`:
- Add `personal_tags: list[str] = Field(default_factory=list, max_length=10)` to `ReadingStatusSet`
- Add `personal_tags: list[str] = []` to `ReadingStatusResponse`
- Add tag validation: max 30 chars per tag, max 10 tags

**Step 2: Update reading_status_service to handle tags**

In `set_status()`, accept `personal_tags` parameter and persist to the model.

**Step 3: Create activity service**

Key methods:
- `log_activity(db, user_id, catalog_item_id, activity_type, summary)` — creates feed entry
- `get_recent(db, user_id, limit=5, offset=0)` — returns recent activities with catalog item info
- Auto-called from progress logging, status changes, and milestone triggers

**Step 4: Create milestone service**

Key methods:
- `check_and_award(db, user_id)` — checks all milestone conditions, awards new ones
- `get_milestones(db, user_id, include_dismissed=False)` — returns earned milestones
- `dismiss_milestone(db, user_id, milestone_id)` — marks as dismissed

Milestone conditions:
- `books_finished_N` — N in [1, 5, 10, 25, 50, 100]
- `genre_explored_X` — first book finished in genre X
- `goal_N_pct` — reading goal at 25%, 50%, 75%, 100%
- `first_progress` — first progress log ever
- `first_book_finished` — first book marked finished

**Step 5: Create all API endpoints, schemas, register routes**

**Step 6: Commit**

```bash
git commit -m "feat: add personal tags, activity feed, milestones, and shelf preferences APIs"
```

---

## Task 5: Backend — Tag Management Endpoints

**Files:**
- Create: `backend/app/api/v1/patron_tags.py`
- Create: `backend/app/services/patron_tags_service.py`
- Modify: `backend/app/api/v1/registry.py`

**Endpoints:**
- `GET /patron-tags` — list all unique tags for current user (for autocomplete)
- `PUT /patron-tags/rename` — rename a tag across all shelf entries (`{old_name, new_name}`)
- `DELETE /patron-tags/{tag_name}` — remove a tag from all shelf entries

**Step 1: Create service with bulk tag operations**

```python
class PatronTagsService:
    @staticmethod
    async def get_all_tags(db, user_id) -> list[str]:
        """Get all unique tags across user's shelf entries."""
        # Query reading_statuses where user_id, aggregate personal_tags JSON

    @staticmethod
    async def rename_tag(db, user_id, old_name, new_name) -> int:
        """Rename a tag across all entries. Returns count updated."""

    @staticmethod
    async def delete_tag(db, user_id, tag_name) -> int:
        """Remove a tag from all entries. Returns count updated."""
```

**Step 2: Create API endpoints, register, commit**

```bash
git commit -m "feat: add patron tag management endpoints (list, rename, delete)"
```

---

## Task 6: Frontend — Reading Progress API Client & Hook

**Files:**
- Create: `frontend/src/api/domains/content/reading-progress-api.ts`
- Create: `frontend/src/hooks/useReadingProgress.ts`
- Modify: `frontend/src/api/domains/content/reading-status-api.ts` (add personal_tags to types)

**Step 1: Add personal_tags to existing ReadingStatusRecord**

In `reading-status-api.ts`, add to `ReadingStatusRecord`:
```typescript
personal_tags: string[]
```

Add to `setReadingStatus` function signature:
```typescript
personalTags?: string[]
```

**Step 2: Create reading progress API client**

```typescript
// frontend/src/api/domains/content/reading-progress-api.ts
export interface ProgressLogEntry {
  id: number
  catalog_item_id: number
  current_page: number | null
  total_pages: number | null
  percent: number
  note: string | null
  logged_at: string
  created_at: string
}

export interface PaceStats {
  avg_pages_per_day: number
  estimated_finish_date: string | null
  entries_count: number
}

export async function logProgress(token, catalogItemId, data): Promise<ProgressLogEntry>
export async function getProgressHistory(token, catalogItemId, limit?): Promise<ProgressLogEntry[]>
export async function getReadingPace(token, catalogItemId): Promise<PaceStats | null>
export async function getAllLatestProgress(token): Promise<ProgressLogEntry[]>
```

**Step 3: Create useReadingProgress hook**

```typescript
// frontend/src/hooks/useReadingProgress.ts
export function useReadingProgress(catalogItemId?: number) {
  // Queries: reading-progress-latest (all books), reading-progress-history (per book)
  // Mutations: logProgress with optimistic update on progress bar
  // Returns: latestProgress, progressMap, handleLogProgress, paceStats
}
```

**Step 4: Commit**

```bash
git commit -m "feat: add reading progress API client and hook"
```

---

## Task 7: Frontend — Activity Feed & Milestone API/Hooks

**Files:**
- Create: `frontend/src/api/domains/content/reading-activity-api.ts`
- Create: `frontend/src/api/domains/content/reading-milestones-api.ts`
- Create: `frontend/src/api/domains/content/patron-tags-api.ts`
- Create: `frontend/src/api/domains/content/shelf-preferences-api.ts`
- Create: `frontend/src/hooks/useReadingActivity.ts`
- Create: `frontend/src/hooks/useReadingMilestones.ts`
- Create: `frontend/src/hooks/usePatronTags.ts`
- Create: `frontend/src/hooks/useShelfPreferences.ts`

**Step 1: Create all API clients** — follow existing patterns in `reading-status-api.ts`

**Step 2: Create all hooks** — follow existing patterns in `useReadingStatus.ts`

**Step 3: Commit**

```bash
git commit -m "feat: add activity, milestones, tags, and preferences frontend hooks"
```

---

## Task 8: Frontend — Currently Reading Hero Zone (Zone 1)

**Files:**
- Create: `frontend/src/components/shelf/CurrentlyReadingHero.tsx`
- Create: `frontend/src/components/shelf/ProgressBar.tsx`
- Create: `frontend/src/components/shelf/QuickLogFAB.tsx`
- Create: `frontend/src/components/shelf/QuickLogSheet.tsx`

**Step 1: Create ProgressBar component**

- Accepts `percent`, `currentPage`, `totalPages`
- Animated gradient fill (green-to-teal), respects `prefers-reduced-motion`
- Clickable — opens inline page input
- Shows "pg 142 / 380 (37%)" or "~50%" for percentage-only
- Fallback: "No progress logged yet — tap to start"

**Step 2: Create CurrentlyReadingHero**

- Fetches `currently_reading` entries from `useReadingStatus`
- Fetches latest progress from `useReadingProgress`
- Renders full-width cards: cover (left), title/author, ProgressBar, personal tag chips
- Empty state: warm message + link to Want to Read or Catalog
- Reading goal progress ring (from existing StatsBar) embedded in hero header

**Step 3: Create QuickLogFAB**

- Fixed-position floating action button (bottom-right)
- Icon: pencil/book icon
- Visible only when patron has currently_reading books
- `aria-label="Log your reading"`

**Step 4: Create QuickLogSheet**

- Bottom sheet (mobile) / popover (desktop) — same pattern as ShelfStatusPicker
- Shows currently_reading books as cover thumbnails — tap to select
- Page input: large numeric input, pre-filled with last logged page
- Optional note: single-line input, 280 chars
- Percentage fallback: 4 buttons (25/50/75/Done) if no total_pages
- Save triggers: progress bar animation + milestone check + activity log

**Step 5: Commit**

```bash
git commit -m "feat: add Currently Reading hero zone with progress bars and quick-log"
```

---

## Task 9: Frontend — Activity Feed & Milestones Zone (Zone 2)

**Files:**
- Create: `frontend/src/components/shelf/ActivityFeed.tsx`
- Create: `frontend/src/components/shelf/MilestoneCard.tsx`
- Create: `frontend/src/components/shelf/ConfettiCelebration.tsx`

**Step 1: Create MilestoneCard**

- Warm card design: soft gradient background (peach/amber), small icon, title + description
- Dismissible (X button) but doesn't delete — marks as dismissed
- Share/screenshot-friendly layout

**Step 2: Create ConfettiCelebration**

- Lightweight confetti animation using CSS only (no heavy library)
- Triggered when a milestone is earned
- Respects `prefers-reduced-motion`: falls back to simple "tada" text toast
- Auto-clears after 3 seconds

**Step 3: Create ActivityFeed**

- Compact timeline: "Read 30 pages of *Title*" with timestamp
- Interleaves milestone cards when present
- Shows last 5 entries by default, "Show more" loads next 5
- Opt-in streak display: "You've been reading 4 of the last 7 days" (only if preference enabled)
- Collapsible section header

**Step 4: Commit**

```bash
git commit -m "feat: add activity feed and milestone celebrations"
```

---

## Task 10: Frontend — Tag System UI

**Files:**
- Create: `frontend/src/components/shelf/TagInput.tsx`
- Create: `frontend/src/components/shelf/TagFilterBar.tsx`
- Create: `frontend/src/components/shelf/TagManager.tsx`

**Step 1: Create TagInput**

- Inline chip input on each book card
- Type text, press Enter to add tag
- Autocomplete dropdown from patron's existing tags
- Max 10 tags per book, 30 chars per tag
- Colorful chips with X to remove
- `aria-label`, keyboard accessible

**Step 2: Create TagFilterBar**

- Horizontal scrollable row of tag chips above shelf tabs
- Tap to toggle filter — active tags highlighted
- "Clear all" button when filters active
- Filters across all shelves (Zone 1 + Zone 3)

**Step 3: Create TagManager**

- Accessible from gear icon in TagFilterBar
- List all tags with counts
- Rename tag inline (click to edit)
- Delete tag (with confirmation)
- Bulk operations via checkboxes

**Step 4: Commit**

```bash
git commit -m "feat: add personal tag input, filter bar, and tag manager"
```

---

## Task 11: Frontend — Redesign ReadingShelfPage (Assemble Dashboard)

**Files:**
- Modify: `frontend/src/pages/ReadingShelfPage.tsx` (major rewrite)

**Step 1: Restructure page into three zones**

Replace current flat tab layout with:

```tsx
<div className="max-w-5xl mx-auto px-4 py-8">
  {/* Header with title + preferences gear */}
  <ShelfHeader />

  {/* Zone 1: Currently Reading Hero */}
  <CurrentlyReadingHero />

  {/* Zone 2: Activity & Milestones Feed */}
  <ActivityFeed />

  {/* Tag filter bar */}
  <TagFilterBar />

  {/* Zone 3: Remaining shelf tabs (Want to Read, On Hold, Finished, DNF) */}
  <ShelfTabs />

  {/* Quick-log FAB */}
  <QuickLogFAB />

  {/* Confetti overlay */}
  <ConfettiCelebration />

  {/* Export button */}
  <ExportButton />
</div>
```

**Step 2: Extract existing tab logic into ShelfTabs component**

Move the existing tab bar + tab panel logic (lines 158-352) into a new `ShelfTabs.tsx` component. Remove "Currently Reading" from the tab list since it's now Zone 1.

**Step 3: Handle empty state (new patron)**

If patron has zero shelf entries across all statuses:
- Show warm onboarding: illustration + "Start your reading journey" message
- Quick actions: "Browse the catalog" link, inline search shortcut
- No empty zones visible — single welcoming state

**Step 4: Handle data migration gracefully**

- Progress bars show "Tap to log your first page" for existing entries without progress data
- Tags show empty (no broken state)
- Activity feed shows "Your reading activity will appear here"

**Step 5: Commit**

```bash
git commit -m "feat: redesign My Shelf as three-zone reading dashboard"
```

---

## Task 12: Frontend — Shelf Preferences & Mobile Polish

**Files:**
- Create: `frontend/src/components/shelf/ShelfPreferences.tsx`
- Modify: various shelf components for mobile responsiveness

**Step 1: Create ShelfPreferences panel**

- Accessible from gear icon in page header
- Toggle: "Show my reading activity" (streak display)
- Toggle: "Show pace estimates" (avg pages/day, finish date)
- Auto-saves via `useShelfPreferences` hook

**Step 2: Mobile polish**

- QuickLogSheet: full-width bottom sheet with large touch targets
- Page number input: `inputMode="numeric"` for numeric keypad
- Progress bars: tap area at least 44x44px
- FAB: 56px, positioned above mobile nav if present
- Tag chips: horizontal scroll, no wrapping overflow

**Step 3: Commit**

```bash
git commit -m "feat: add shelf preferences and mobile UX polish"
```

---

## Task 13: Integration — Wire Milestone Checks into Progress & Status Flows

**Files:**
- Modify: `backend/app/services/reading_status_service.py` (trigger milestone check on status change)
- Modify: `backend/app/services/reading_progress_service.py` (trigger milestone check on progress log)
- Modify: `backend/app/api/v1/reading_progress.py` (return milestone if triggered)
- Modify: `backend/app/api/v1/reading_status.py` (return milestone if triggered)

**Step 1: Wire milestone checks**

After `set_status()` — check for:
- `first_book_finished` on first finished book
- `books_finished_N` thresholds
- `genre_explored_X` if finished book is in a new genre
- `goal_N_pct` if reading goal exists

After `log_progress()` — check for:
- `first_progress` on first ever progress log

**Step 2: Wire activity logging**

Auto-create activity entries on:
- Progress logged → "Read to page X of *Title*"
- Status changed → "Moved *Title* to Finished"
- Milestone earned → "Earned: 10 books finished!"

**Step 3: Return milestone in API response**

Add optional `milestone_earned` field to progress and status responses so frontend can trigger confetti.

**Step 4: Commit**

```bash
git commit -m "feat: wire milestone checks and activity logging into progress and status flows"
```

---

## Task 14: Testing & Edge Cases

**Step 1: Backend tests**

- Test progress logging (page-level, percentage fallback)
- Test milestone triggers (each condition)
- Test tag CRUD (add, rename, delete across entries)
- Test activity feed ordering
- Test pace calculation (< 3 entries returns null)
- Test empty patron (no shelf entries)

**Step 2: Frontend smoke tests**

- Verify empty state renders for new patron
- Verify Currently Reading hero with 0, 1, 3 books
- Verify quick-log flow end-to-end
- Verify tag add/filter/remove
- Verify milestone card display + dismiss
- Verify `prefers-reduced-motion` disables confetti

**Step 3: Commit**

```bash
git commit -m "test: add reading progress, milestones, and dashboard tests"
```

---

## Task 15: Shelf Export Update

**Files:**
- Modify: `backend/app/api/v1/shelf_export.py` (include progress data + tags in export)

**Step 1: Extend export**

- CSV: add columns for `current_page`, `total_pages`, `percent`, `personal_tags`
- JSON: add `progress` array per book, `personal_tags` array

**Step 2: Commit**

```bash
git commit -m "feat: include progress data and personal tags in shelf export"
```
