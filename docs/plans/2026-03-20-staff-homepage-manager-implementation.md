# Staff-Managed Homepage Content — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Let library staff manage homepage quick-link tiles and library hours from a staff admin page, replacing hardcoded frontend content with API-driven data.

**Architecture:** Two dedicated tables (`homepage_quick_links`, `library_hours`, `library_hours_overrides`) with public read / staff write APIs. One new staff admin page with two tabs. Frontend swaps hardcoded arrays for `useQuery` calls. Migration seeds current hardcoded values.

**Tech Stack:** FastAPI, SQLAlchemy (async), PostgreSQL, React, TypeScript, TanStack Query, Tailwind CSS, Lucide icons

---

## Task 1: Database Migration

**Files:**
- Create: `backend/migrations/homepage_content_management.sql`

**Step 1: Write the migration SQL**

```sql
-- Homepage Content Management
-- Quick links + library hours, both staff-editable

BEGIN;

-- ======================================================================
-- homepage_quick_links
-- ======================================================================
CREATE TABLE IF NOT EXISTS homepage_quick_links (
    id SERIAL PRIMARY KEY,
    label VARCHAR(100) NOT NULL,
    icon VARCHAR(50) NOT NULL DEFAULT 'link',
    url VARCHAR(255) NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_homepage_quick_links_active_order
    ON homepage_quick_links (is_active, sort_order)
    WHERE is_active = true;

-- Seed with current hardcoded tiles
INSERT INTO homepage_quick_links (label, icon, url, sort_order, is_active) VALUES
    ('Printing', 'printer', '/tech', 1, true),
    ('Job Search', 'compass', '/business?tab=career', 2, true),
    ('Get a Card', 'credit-card', '/card-application', 3, true),
    ('WiFi & Computers', 'wifi', '/tech', 4, true),
    ('Book a Room', 'calendar', '/rooms', 5, true),
    ('Community Help', 'heart', '/community', 6, true),
    ('Ask a Librarian', 'message-circle', '/ask-librarian', 7, true),
    ('Life Situations', 'help-circle', '/help-guide', 8, true);

-- ======================================================================
-- library_hours (weekly schedule — exactly 7 rows)
-- ======================================================================
CREATE TABLE IF NOT EXISTS library_hours (
    id SERIAL PRIMARY KEY,
    day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    open_time TIME,
    close_time TIME,
    is_closed BOOLEAN NOT NULL DEFAULT false,
    label VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (day_of_week)
);

-- Seed with current hardcoded schedule
-- 0=Sunday, 1=Monday, ..., 6=Saturday
INSERT INTO library_hours (day_of_week, open_time, close_time, is_closed) VALUES
    (0, '09:00', '20:00', false),  -- Sunday
    (1, '09:00', '20:00', false),  -- Monday
    (2, '09:00', '20:00', false),  -- Tuesday
    (3, '09:00', '20:00', false),  -- Wednesday
    (4, '09:00', '20:00', false),  -- Thursday
    (5, '10:00', '18:00', false),  -- Friday
    (6, '10:00', '18:00', false);  -- Saturday

-- ======================================================================
-- library_hours_overrides (snow days, holidays, special hours)
-- ======================================================================
CREATE TABLE IF NOT EXISTS library_hours_overrides (
    id SERIAL PRIMARY KEY,
    date DATE NOT NULL UNIQUE,
    open_time TIME,
    close_time TIME,
    is_closed BOOLEAN NOT NULL DEFAULT false,
    reason VARCHAR(200),
    created_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_library_hours_overrides_date
    ON library_hours_overrides (date);

COMMIT;
```

**Step 2: Run the migration**

```bash
cd /opt/l30 && docker-compose exec -T database psql -U l30_user -d l30_db -f /dev/stdin < backend/migrations/homepage_content_management.sql
```

Expected: `CREATE TABLE` x3, `CREATE INDEX` x2, `INSERT 0 8`, `INSERT 0 7`

**Step 3: Verify seed data**

```bash
cd /opt/l30 && docker-compose exec -T database psql -U l30_user -d l30_db -c "SELECT id, label, icon, url, sort_order FROM homepage_quick_links ORDER BY sort_order;"
cd /opt/l30 && docker-compose exec -T database psql -U l30_user -d l30_db -c "SELECT day_of_week, open_time, close_time, is_closed FROM library_hours ORDER BY day_of_week;"
```

---

## Task 2: Backend Models

**Files:**
- Create: `backend/app/models/homepage_content.py`
- Modify: `backend/app/models/__init__.py`

**Step 1: Create the SQLAlchemy models**

Create `backend/app/models/homepage_content.py`:

```python
"""Homepage content models — quick links and library hours."""

from sqlalchemy import (
    Boolean, Column, Date, DateTime, ForeignKey, Integer, SmallInteger,
    String, Time, UniqueConstraint, CheckConstraint,
)
from sqlalchemy.sql import func

from ..core.database import Base


class HomepageQuickLink(Base):
    """Staff-managed homepage quick-action tiles."""

    __tablename__ = "homepage_quick_links"

    id = Column(Integer, primary_key=True, index=True)
    label = Column(String(100), nullable=False)
    icon = Column(String(50), nullable=False, default="link")
    url = Column(String(255), nullable=False)
    sort_order = Column(Integer, nullable=False, default=0)
    is_active = Column(Boolean, nullable=False, default=True)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)


class LibraryHours(Base):
    """Weekly library schedule — exactly 7 rows, one per day."""

    __tablename__ = "library_hours"

    id = Column(Integer, primary_key=True, index=True)
    day_of_week = Column(SmallInteger, nullable=False, unique=True)
    open_time = Column(Time, nullable=True)
    close_time = Column(Time, nullable=True)
    is_closed = Column(Boolean, nullable=False, default=False)
    label = Column(String(100), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    __table_args__ = (
        CheckConstraint("day_of_week BETWEEN 0 AND 6", name="ck_library_hours_day"),
    )


class LibraryHoursOverride(Base):
    """Date-specific overrides for library hours (holidays, snow days)."""

    __tablename__ = "library_hours_overrides"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date, nullable=False, unique=True)
    open_time = Column(Time, nullable=True)
    close_time = Column(Time, nullable=True)
    is_closed = Column(Boolean, nullable=False, default=False)
    reason = Column(String(200), nullable=True)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
```

**Step 2: Register models in `__init__.py`**

Add to `backend/app/models/__init__.py`:

```python
from .homepage_content import HomepageQuickLink, LibraryHours, LibraryHoursOverride
```

---

## Task 3: Backend Schemas

**Files:**
- Create: `backend/app/schemas/homepage_content.py`

**Step 1: Create Pydantic schemas**

```python
"""Pydantic schemas for homepage content management."""

from datetime import date, time
from pydantic import BaseModel, Field


# ==================== Quick Links ====================

class QuickLinkCreate(BaseModel):
    label: str = Field(max_length=100)
    icon: str = Field(max_length=50, default="link")
    url: str = Field(max_length=255)
    sort_order: int = 0
    is_active: bool = True


class QuickLinkUpdate(BaseModel):
    label: str | None = Field(None, max_length=100)
    icon: str | None = Field(None, max_length=50)
    url: str | None = Field(None, max_length=255)
    sort_order: int | None = None
    is_active: bool | None = None


class QuickLinkResponse(BaseModel):
    id: int
    label: str
    icon: str
    url: str
    sort_order: int
    is_active: bool
    created_at: str | None = None
    updated_at: str | None = None

    model_config = {"from_attributes": True}


class ReorderItem(BaseModel):
    id: int
    sort_order: int


class ReorderRequest(BaseModel):
    items: list[ReorderItem]


# ==================== Library Hours ====================

class DayHoursUpdate(BaseModel):
    day_of_week: int = Field(ge=0, le=6)
    open_time: str | None = None  # "09:00"
    close_time: str | None = None  # "20:00"
    is_closed: bool = False
    label: str | None = None


class WeeklyHoursUpdate(BaseModel):
    days: list[DayHoursUpdate] = Field(min_length=7, max_length=7)


class DayHoursResponse(BaseModel):
    id: int
    day_of_week: int
    open_time: str | None = None
    close_time: str | None = None
    is_closed: bool
    label: str | None = None

    model_config = {"from_attributes": True}


class HoursOverrideCreate(BaseModel):
    date: date
    open_time: str | None = None
    close_time: str | None = None
    is_closed: bool = False
    reason: str | None = Field(None, max_length=200)


class HoursOverrideUpdate(BaseModel):
    open_time: str | None = None
    close_time: str | None = None
    is_closed: bool | None = None
    reason: str | None = Field(None, max_length=200)


class HoursOverrideResponse(BaseModel):
    id: int
    date: date
    open_time: str | None = None
    close_time: str | None = None
    is_closed: bool
    reason: str | None = None
    created_at: str | None = None

    model_config = {"from_attributes": True}


class LibraryHoursPublicResponse(BaseModel):
    """Public response combining weekly hours + upcoming overrides."""
    weekly: list[DayHoursResponse]
    overrides: list[HoursOverrideResponse]


class IsOpenResponse(BaseModel):
    is_open: bool
    closes_at: str | None = None
    opens_at: str | None = None
    reason: str | None = None  # Only set when override is active
```

---

## Task 4: Backend API — Quick Links Router

**Files:**
- Create: `backend/app/api/v1/homepage_quick_links.py`

**Step 1: Create the router**

```python
"""Homepage quick links API — public read, staff write."""

import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.homepage_content import HomepageQuickLink
from ...models.user import User
from ...schemas.homepage_content import (
    QuickLinkCreate,
    QuickLinkResponse,
    QuickLinkUpdate,
    ReorderRequest,
)
from .dependencies import require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/homepage/quick-links", tags=["homepage-quick-links"])


@router.get("/", response_model=list[QuickLinkResponse])
async def get_active_quick_links(db: AsyncSession = Depends(get_db)):
    """Public — returns active links sorted by sort_order."""
    result = await db.execute(
        select(HomepageQuickLink)
        .where(HomepageQuickLink.is_active == True)
        .order_by(HomepageQuickLink.sort_order.asc())
    )
    return result.scalars().all()


@router.get("/all", response_model=list[QuickLinkResponse])
async def get_all_quick_links(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff — returns all links including inactive."""
    result = await db.execute(
        select(HomepageQuickLink).order_by(HomepageQuickLink.sort_order.asc())
    )
    return result.scalars().all()


@router.post("/", response_model=QuickLinkResponse, status_code=status.HTTP_201_CREATED)
async def create_quick_link(
    body: QuickLinkCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff — create a new quick link."""
    link = HomepageQuickLink(
        **body.model_dump(),
        created_by_id=current_user.id,
    )
    db.add(link)
    await db.commit()
    await db.refresh(link)
    return link


@router.put("/{link_id}", response_model=QuickLinkResponse)
async def update_quick_link(
    link_id: int,
    body: QuickLinkUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff — update a quick link."""
    result = await db.execute(
        select(HomepageQuickLink).where(HomepageQuickLink.id == link_id)
    )
    link = result.scalar_one_or_none()
    if not link:
        raise HTTPException(status_code=404, detail="Quick link not found")

    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(link, key, value)

    await db.commit()
    await db.refresh(link)
    return link


@router.delete("/{link_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_quick_link(
    link_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff — delete a quick link."""
    result = await db.execute(
        select(HomepageQuickLink).where(HomepageQuickLink.id == link_id)
    )
    link = result.scalar_one_or_none()
    if not link:
        raise HTTPException(status_code=404, detail="Quick link not found")

    await db.delete(link)
    await db.commit()
    return None


@router.put("/reorder")
async def reorder_quick_links(
    body: ReorderRequest,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff — bulk reorder quick links."""
    for item in body.items:
        await db.execute(
            update(HomepageQuickLink)
            .where(HomepageQuickLink.id == item.id)
            .values(sort_order=item.sort_order)
        )
    await db.commit()
    return {"status": "reordered", "count": len(body.items)}
```

---

## Task 5: Backend API — Library Hours Router

**Files:**
- Create: `backend/app/api/v1/library_hours.py`

**Step 1: Create the router**

```python
"""Library hours API — public read, staff write."""

import logging
from datetime import date, datetime, time, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.homepage_content import LibraryHours, LibraryHoursOverride
from ...models.user import User
from ...schemas.homepage_content import (
    DayHoursResponse,
    HoursOverrideCreate,
    HoursOverrideResponse,
    HoursOverrideUpdate,
    IsOpenResponse,
    LibraryHoursPublicResponse,
    WeeklyHoursUpdate,
)
from .dependencies import require_staff

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/library-hours", tags=["library-hours"])


def _time_to_str(t: time | None) -> str | None:
    return t.strftime("%H:%M") if t else None


def _str_to_time(s: str | None) -> time | None:
    if not s:
        return None
    parts = s.split(":")
    return time(int(parts[0]), int(parts[1]))


def _day_to_response(row: LibraryHours) -> DayHoursResponse:
    return DayHoursResponse(
        id=row.id,
        day_of_week=row.day_of_week,
        open_time=_time_to_str(row.open_time),
        close_time=_time_to_str(row.close_time),
        is_closed=row.is_closed,
        label=row.label,
    )


def _override_to_response(row: LibraryHoursOverride) -> HoursOverrideResponse:
    return HoursOverrideResponse(
        id=row.id,
        date=row.date,
        open_time=_time_to_str(row.open_time),
        close_time=_time_to_str(row.close_time),
        is_closed=row.is_closed,
        reason=row.reason,
        created_at=row.created_at.isoformat() if row.created_at else None,
    )


# ============================================================================
# Public endpoints
# ============================================================================

@router.get("/", response_model=LibraryHoursPublicResponse)
async def get_library_hours(db: AsyncSession = Depends(get_db)):
    """Public — weekly schedule + upcoming overrides (next 30 days)."""
    weekly_result = await db.execute(
        select(LibraryHours).order_by(LibraryHours.day_of_week.asc())
    )
    weekly = weekly_result.scalars().all()

    today = date.today()
    overrides_result = await db.execute(
        select(LibraryHoursOverride)
        .where(LibraryHoursOverride.date >= today)
        .where(LibraryHoursOverride.date <= today + timedelta(days=30))
        .order_by(LibraryHoursOverride.date.asc())
    )
    overrides = overrides_result.scalars().all()

    return LibraryHoursPublicResponse(
        weekly=[_day_to_response(d) for d in weekly],
        overrides=[_override_to_response(o) for o in overrides],
    )


@router.get("/is-open", response_model=IsOpenResponse)
async def check_is_open(db: AsyncSession = Depends(get_db)):
    """Public — is the library open right now?"""
    now = datetime.now()
    today = now.date()
    current_time = now.time()

    # Check override first
    override_result = await db.execute(
        select(LibraryHoursOverride).where(LibraryHoursOverride.date == today)
    )
    override = override_result.scalar_one_or_none()

    if override:
        if override.is_closed:
            return IsOpenResponse(
                is_open=False,
                reason=override.reason or "Closed today",
            )
        if override.open_time and override.close_time:
            is_open = override.open_time <= current_time < override.close_time
            return IsOpenResponse(
                is_open=is_open,
                closes_at=_time_to_str(override.close_time) if is_open else None,
                opens_at=_time_to_str(override.open_time) if not is_open else None,
                reason=override.reason,
            )

    # Fall back to weekly schedule
    dow = now.weekday()  # Python: 0=Mon, 6=Sun
    # Convert to JS convention: 0=Sun, 1=Mon, ..., 6=Sat
    js_dow = (dow + 1) % 7

    hours_result = await db.execute(
        select(LibraryHours).where(LibraryHours.day_of_week == js_dow)
    )
    hours = hours_result.scalar_one_or_none()

    if not hours or hours.is_closed:
        return IsOpenResponse(is_open=False)

    if hours.open_time and hours.close_time:
        is_open = hours.open_time <= current_time < hours.close_time
        return IsOpenResponse(
            is_open=is_open,
            closes_at=_time_to_str(hours.close_time) if is_open else None,
            opens_at=_time_to_str(hours.open_time) if not is_open else None,
        )

    return IsOpenResponse(is_open=False)


# ============================================================================
# Staff endpoints — weekly schedule
# ============================================================================

@router.put("/weekly")
async def update_weekly_hours(
    body: WeeklyHoursUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff — bulk update all 7 days of the weekly schedule."""
    for day_data in body.days:
        result = await db.execute(
            select(LibraryHours).where(LibraryHours.day_of_week == day_data.day_of_week)
        )
        row = result.scalar_one_or_none()
        if row:
            row.open_time = _str_to_time(day_data.open_time)
            row.close_time = _str_to_time(day_data.close_time)
            row.is_closed = day_data.is_closed
            row.label = day_data.label

    await db.commit()
    return {"status": "updated", "days": 7}


# ============================================================================
# Staff endpoints — overrides
# ============================================================================

@router.get("/overrides", response_model=list[HoursOverrideResponse])
async def list_overrides(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff — list all overrides (past and future)."""
    result = await db.execute(
        select(LibraryHoursOverride).order_by(LibraryHoursOverride.date.desc())
    )
    return [_override_to_response(o) for o in result.scalars().all()]


@router.post("/overrides", response_model=HoursOverrideResponse, status_code=status.HTTP_201_CREATED)
async def create_override(
    body: HoursOverrideCreate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff — add a date-specific override."""
    # Check for existing override on that date
    existing = await db.execute(
        select(LibraryHoursOverride).where(LibraryHoursOverride.date == body.date)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Override already exists for that date")

    override = LibraryHoursOverride(
        date=body.date,
        open_time=_str_to_time(body.open_time),
        close_time=_str_to_time(body.close_time),
        is_closed=body.is_closed,
        reason=body.reason,
        created_by_id=current_user.id,
    )
    db.add(override)
    await db.commit()
    await db.refresh(override)
    return _override_to_response(override)


@router.put("/overrides/{override_id}", response_model=HoursOverrideResponse)
async def update_override(
    override_id: int,
    body: HoursOverrideUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff — edit an override."""
    result = await db.execute(
        select(LibraryHoursOverride).where(LibraryHoursOverride.id == override_id)
    )
    override = result.scalar_one_or_none()
    if not override:
        raise HTTPException(status_code=404, detail="Override not found")

    update_data = body.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        if key in ("open_time", "close_time"):
            value = _str_to_time(value)
        setattr(override, key, value)

    await db.commit()
    await db.refresh(override)
    return _override_to_response(override)


@router.delete("/overrides/{override_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_override(
    override_id: int,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Staff — remove an override."""
    result = await db.execute(
        select(LibraryHoursOverride).where(LibraryHoursOverride.id == override_id)
    )
    override = result.scalar_one_or_none()
    if not override:
        raise HTTPException(status_code=404, detail="Override not found")

    await db.delete(override)
    await db.commit()
    return None
```

---

## Task 6: Register Routers

**Files:**
- Modify: `backend/app/api/v1/registry.py`

**Step 1: Register both new routers**

Add near the end of `register_all_routers()`, in the "Core infrastructure (no toggle)" section (around line 635-662), since these are core homepage features that should always be available:

```python
    # --- Homepage content management (no toggle) ---
    homepage_quick_links = _lazy_import('app.api.v1.homepage_quick_links')
    library_hours = _lazy_import('app.api.v1.library_hours')
    app.include_router(homepage_quick_links.router, prefix="/api/v1")
    app.include_router(library_hours.router, prefix="/api/v1")
```

---

## Task 7: Frontend API Client

**Files:**
- Create: `frontend/src/api/domains/content/homepage-content-api.ts`

**Step 1: Create the API client**

```typescript
/**
 * Homepage Content Management API
 * Quick links + library hours — staff-managed homepage content.
 */

import { fetchApi } from '@/lib/api-client'

// ==================== Quick Links ====================

export interface QuickLink {
  id: number
  label: string
  icon: string
  url: string
  sort_order: number
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export interface QuickLinkCreate {
  label: string
  icon: string
  url: string
  sort_order?: number
  is_active?: boolean
}

export interface QuickLinkUpdate {
  label?: string
  icon?: string
  url?: string
  sort_order?: number
  is_active?: boolean
}

export function getActiveQuickLinks(): Promise<QuickLink[]> {
  return fetchApi<QuickLink[]>('/homepage/quick-links')
}

export function getAllQuickLinks(): Promise<QuickLink[]> {
  return fetchApi<QuickLink[]>('/homepage/quick-links/all')
}

export function createQuickLink(data: QuickLinkCreate): Promise<QuickLink> {
  return fetchApi<QuickLink>('/homepage/quick-links', { method: 'POST', body: data })
}

export function updateQuickLink(id: number, data: QuickLinkUpdate): Promise<QuickLink> {
  return fetchApi<QuickLink>(`/homepage/quick-links/${id}`, { method: 'PUT', body: data })
}

export function deleteQuickLink(id: number): Promise<void> {
  return fetchApi<void>(`/homepage/quick-links/${id}`, { method: 'DELETE' })
}

export function reorderQuickLinks(items: { id: number; sort_order: number }[]): Promise<void> {
  return fetchApi<void>('/homepage/quick-links/reorder', { method: 'PUT', body: { items } })
}

// ==================== Library Hours ====================

export interface DayHours {
  id: number
  day_of_week: number
  open_time: string | null
  close_time: string | null
  is_closed: boolean
  label: string | null
}

export interface HoursOverride {
  id: number
  date: string
  open_time: string | null
  close_time: string | null
  is_closed: boolean
  reason: string | null
  created_at?: string
}

export interface LibraryHoursResponse {
  weekly: DayHours[]
  overrides: HoursOverride[]
}

export interface IsOpenResponse {
  is_open: boolean
  closes_at: string | null
  opens_at: string | null
  reason: string | null
}

export function getLibraryHours(): Promise<LibraryHoursResponse> {
  return fetchApi<LibraryHoursResponse>('/library-hours')
}

export function getIsOpen(): Promise<IsOpenResponse> {
  return fetchApi<IsOpenResponse>('/library-hours/is-open')
}

export function updateWeeklyHours(days: {
  day_of_week: number
  open_time: string | null
  close_time: string | null
  is_closed: boolean
  label?: string | null
}[]): Promise<void> {
  return fetchApi<void>('/library-hours/weekly', { method: 'PUT', body: { days } })
}

export function getHoursOverrides(): Promise<HoursOverride[]> {
  return fetchApi<HoursOverride[]>('/library-hours/overrides')
}

export function createHoursOverride(data: {
  date: string
  open_time?: string | null
  close_time?: string | null
  is_closed?: boolean
  reason?: string | null
}): Promise<HoursOverride> {
  return fetchApi<HoursOverride>('/library-hours/overrides', { method: 'POST', body: data })
}

export function updateHoursOverride(id: number, data: {
  open_time?: string | null
  close_time?: string | null
  is_closed?: boolean
  reason?: string | null
}): Promise<HoursOverride> {
  return fetchApi<HoursOverride>(`/library-hours/overrides/${id}`, { method: 'PUT', body: data })
}

export function deleteHoursOverride(id: number): Promise<void> {
  return fetchApi<void>(`/library-hours/overrides/${id}`, { method: 'DELETE' })
}
```

---

## Task 8: Frontend — Update HomePage to use API

**Files:**
- Modify: `frontend/src/pages/HomePage.tsx`

**Step 1: Replace hardcoded quick links with API data**

Add import at top:
```typescript
import { getActiveQuickLinks, getIsOpen, type QuickLink } from '@/api/domains/content/homepage-content-api'
```

Add icon lookup map (after existing imports):
```typescript
import {
  Printer, Compass, CreditCard, Wifi, Calendar, Heart, MessageCircle,
  HelpCircle, BookOpen, Search as SearchIcon, Phone, Users, Baby,
  Building2, Gavel, GraduationCap, Globe, Package, PenTool, Monitor,
  Cpu, MapPin, Clock, Coffee, Music, Palette, Bookmark, Shield, Truck,
  Utensils, Link as LinkIcon,
} from 'lucide-react'

const ICON_MAP: Record<string, React.ComponentType<any>> = {
  'printer': Printer,
  'compass': Compass,
  'credit-card': CreditCard,
  'wifi': Wifi,
  'calendar': Calendar,
  'heart': Heart,
  'message-circle': MessageCircle,
  'help-circle': HelpCircle,
  'book-open': BookOpen,
  'search': SearchIcon,
  'phone': Phone,
  'users': Users,
  'baby': Baby,
  'building-2': Building2,
  'gavel': Gavel,
  'graduation-cap': GraduationCap,
  'globe': Globe,
  'package': Package,
  'pen-tool': PenTool,
  'monitor': Monitor,
  'cpu': Cpu,
  'map-pin': MapPin,
  'clock': Clock,
  'coffee': Coffee,
  'music': Music,
  'palette': Palette,
  'bookmark': Bookmark,
  'shield': Shield,
  'truck': Truck,
  'utensils': Utensils,
  'link': LinkIcon,
}
```

Add query inside component (after the existing queries around line 102-113):
```typescript
  // Fetch staff-managed quick links
  const { data: quickLinks } = useQuery({
    queryKey: ['homepage-quick-links'],
    queryFn: getActiveQuickLinks,
    staleTime: 5 * 60_000, // 5 minutes
    enabled: !isEssentialsMode,
  })

  // Fetch real-time library open status
  const { data: openStatus } = useQuery({
    queryKey: ['library-is-open'],
    queryFn: getIsOpen,
    staleTime: 60_000,
    refetchInterval: 60_000,
    enabled: !isEssentialsMode,
  })
```

Replace the hardcoded "I Need Help With..." section (lines ~309-334) with:
```tsx
      {/* I Need Help With... Quick Links */}
      <section className="scroll-reveal">
        <h2 className="font-serif text-xl md:text-2xl text-lsc-dark dark:text-lsc-cream mb-4">
          I Need Help With...
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {(quickLinks || []).map((link) => {
            const Icon = ICON_MAP[link.icon] || LinkIcon
            return (
              <Link
                key={link.id}
                to={link.url}
                className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-white dark:bg-earth-800/40 border border-earth-200 dark:border-earth-700/30 hover:border-lsc-orange dark:hover:border-lsc-orange/40 hover:bg-lsc-orange/5 dark:hover:bg-earth-800/70 transition-all text-sm font-medium text-lsc-dark dark:text-lsc-cream group"
              >
                <Icon className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0" aria-hidden="true" />
                <span className="group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light transition-colors">{link.label}</span>
              </Link>
            )
          })}
        </div>
      </section>
```

Replace the `isLibraryOpen()` calls with `openStatus?.is_open`:
- In the `InfoCard` rendering: pass `isOpen={openStatus?.is_open ?? isLibraryOpen()}` (keep the function as fallback)
- In `CommunityPulse` prop area: no changes needed since CommunityPulse fetches its own status

---

## Task 9: Frontend — Update InfoCard to use API hours

**Files:**
- Modify: `frontend/src/components/InfoCard.tsx`

**Step 1: Replace hardcoded hours with API data**

Add imports and query:
```typescript
import { useQuery } from '@tanstack/react-query'
import { getLibraryHours, type DayHours } from '@/api/domains/content/homepage-content-api'

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function formatTimeRange(day: DayHours): string {
  if (day.is_closed) return 'Closed'
  if (!day.open_time || !day.close_time) return 'Closed'
  const fmt = (t: string) => {
    const [h, m] = t.split(':').map(Number)
    const ampm = h >= 12 ? 'PM' : 'AM'
    const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h
    return `${h12}:${m.toString().padStart(2, '0')} ${ampm}`
  }
  return `${fmt(day.open_time)} – ${fmt(day.close_time)}`
}

function groupDays(days: DayHours[]): { label: string; hours: string }[] {
  // Group consecutive days with the same hours
  const sorted = [...days].sort((a, b) => a.day_of_week - b.day_of_week)
  const groups: { label: string; hours: string }[] = []
  let i = 0
  while (i < sorted.length) {
    const current = sorted[i]
    const currentHours = formatTimeRange(current)
    let j = i + 1
    while (j < sorted.length && formatTimeRange(sorted[j]) === currentHours) {
      j++
    }
    // Days i..j-1 have the same hours
    if (j - i === 1) {
      groups.push({ label: DAY_NAMES[current.day_of_week], hours: currentHours })
    } else {
      groups.push({
        label: `${DAY_NAMES[sorted[i].day_of_week]}–${DAY_NAMES[sorted[j - 1].day_of_week]}`,
        hours: currentHours,
      })
    }
    i = j
  }
  return groups
}
```

Replace the hardcoded hours rows in the `type === 'hours'` branch with dynamic data from the query, falling back to the existing hardcoded display if the query hasn't loaded yet.

---

## Task 10: Frontend — Staff Homepage Manager Page

**Files:**
- Create: `frontend/src/pages/StaffHomepageManagerPage.tsx`
- Modify: `frontend/src/routes/StaffRoutes.tsx`

**Step 1: Create the staff admin page**

The page has two tabs: **Quick Links** and **Library Hours**.

Quick Links tab:
- Table showing: icon preview, label, URL, active toggle, sort order
- Up/down arrows for reorder (or drag if you prefer)
- Add new link button → inline form or modal
- Edit button → inline edit
- Delete button with confirmation
- Icon picker: dropdown of ~30 curated Lucide icons with visual preview

Hours tab:
- 7 rows for weekly schedule: day name (read-only), open time input, close time input, closed toggle
- "Save Weekly Hours" button
- Overrides section: table of upcoming overrides
- "Add Override" button → date picker, open/close times, closed toggle, reason text
- Edit/delete overrides

**Step 2: Add route in StaffRoutes.tsx**

Add lazy import:
```typescript
const StaffHomepageManagerPage = lazy(() => import('../pages/StaffHomepageManagerPage'))
```

Add route (near the other staff admin routes):
```tsx
<Route path="homepage" element={<Auth><StaffHomepageManagerPage /></Auth>} />
```

---

## Task 11: Build and Deploy

**Step 1: Rebuild backend**

```bash
cd /opt/l30 && docker-compose build backend
cd /opt/l30 && docker-compose up -d backend
```

**Step 2: Verify backend endpoints**

```bash
curl -s http://localhost:8081/api/v1/homepage/quick-links | python3 -m json.tool | head -20
curl -s http://localhost:8081/api/v1/library-hours | python3 -m json.tool | head -20
curl -s http://localhost:8081/api/v1/library-hours/is-open | python3 -m json.tool
```

**Step 3: Rebuild frontend**

```bash
cd /opt/l30 && docker-compose build frontend
cd /opt/l30 && docker-compose up -d frontend
```

**Step 4: Verify all containers healthy**

```bash
cd /opt/l30 && docker-compose ps
```
