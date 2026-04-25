# Reading Shelf Phase 2 — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build the Reading Goals system (backend model + API + frontend), a shelf data export endpoint with CSV/JSON, and enhance the shelf page layout with StatsBar, progress ring, "Want to Read" availability actions, and export button.

**Architecture:** New `reading_goals` table with per-year targets. New `/shelf-export` endpoint using the existing `report_export.py` utility for CSV/JSON. Enhanced `ReadingShelfPage` with modular sections gated by feature toggles. All new backend endpoints gated by `require_reading_goals_enabled` / `require_shelf_data_export_enabled` guards from Phase 1.

**Tech Stack:** Python/FastAPI/SQLAlchemy (backend), React/TypeScript/Tailwind/TanStack Query (frontend), PostgreSQL 16, react-hot-toast, Lucide icons

**Design doc:** `docs/plans/2026-03-17-reading-shelf-expansion-design.md` (Workstreams 2, 3, 9)

**Depends on:** Phase 1 (`feat/reading-shelf-phase1`) — feature toggle columns and ShelfBookmark component

---

## Task 1: Create ReadingGoal Model (Backend)

**Files:**
- Create: `backend/app/models/reading_goal.py`
- Create: `backend/migrations/reading_goals.sql`
- Modify: `backend/app/models/__init__.py` (if it exists and imports models)

**Step 1: Create the model**

Create `backend/app/models/reading_goal.py`:

```python
"""Reading goal model — personal yearly reading targets."""

from sqlalchemy import Column, ForeignKey, Integer, UniqueConstraint
from sqlalchemy.orm import relationship

from ..core.database import Base
from .mixins import TimestampMixin


class ReadingGoal(Base, TimestampMixin):
    """Tracks a patron's yearly reading goal (e.g. read 24 books in 2026)."""

    __tablename__ = "reading_goals"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    year = Column(Integer, nullable=False)
    target_books = Column(Integer, nullable=False)

    __table_args__ = (
        UniqueConstraint("user_id", "year", name="uq_user_year_reading_goal"),
    )

    user = relationship("User")
```

**Step 2: Create SQL migration**

Create `backend/migrations/reading_goals.sql`:

```sql
-- Migration: Create reading_goals table
-- Feature: Reading Shelf Expansion (Phase 2 — Reading Goals)
-- Date: 2026-03-17
--
-- Run with:
--   docker exec -i l30-database psql -U l30 -d l30 < backend/migrations/reading_goals.sql

BEGIN;

CREATE TABLE IF NOT EXISTS reading_goals (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    year INTEGER NOT NULL,
    target_books INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_user_year_reading_goal UNIQUE (user_id, year)
);

CREATE INDEX IF NOT EXISTS ix_reading_goals_id ON reading_goals(id);
CREATE INDEX IF NOT EXISTS ix_reading_goals_user_id ON reading_goals(user_id);

COMMIT;
```

**Step 3: Commit**

```bash
git add backend/app/models/reading_goal.py backend/migrations/reading_goals.sql
git commit -m "feat: add ReadingGoal model and migration"
```

---

## Task 2: Create ReadingGoal Schemas (Backend)

**Files:**
- Create: `backend/app/schemas/reading_goal.py`

**Step 1: Create schemas**

Create `backend/app/schemas/reading_goal.py`:

```python
"""Pydantic schemas for reading goal endpoints."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class ReadingGoalSet(BaseModel):
    target_books: int = Field(..., ge=1, le=500, description="Number of books to read this year")


class ReadingGoalResponse(BaseModel):
    id: int
    year: int
    target_books: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ReadingGoalProgress(BaseModel):
    year: int
    target_books: int
    finished_count: int
    percent: float = Field(description="0.0 to 1.0 progress ratio")
```

**Step 2: Commit**

```bash
git add backend/app/schemas/reading_goal.py
git commit -m "feat: add ReadingGoal pydantic schemas"
```

---

## Task 3: Create ReadingGoalService (Backend)

**Files:**
- Create: `backend/app/services/reading_goal_service.py`

**Step 1: Create service**

Create `backend/app/services/reading_goal_service.py`:

```python
"""Service layer for reading goal operations."""

from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.reading_goal import ReadingGoal
from ..models.reading_status import ReadingStatus, ShelfStatus


class ReadingGoalService:
    """Business logic for reading goals."""

    @staticmethod
    async def get_goals(db: AsyncSession, user_id: int) -> list[ReadingGoal]:
        """Get all goals for a user, ordered by year descending."""
        result = await db.execute(
            select(ReadingGoal)
            .where(ReadingGoal.user_id == user_id)
            .order_by(ReadingGoal.year.desc())
        )
        return list(result.scalars().all())

    @staticmethod
    async def set_goal(
        db: AsyncSession, user_id: int, year: int, target_books: int
    ) -> ReadingGoal:
        """Create or update a reading goal for a given year."""
        result = await db.execute(
            select(ReadingGoal).where(
                ReadingGoal.user_id == user_id,
                ReadingGoal.year == year,
            )
        )
        goal = result.scalar_one_or_none()

        if goal:
            goal.target_books = target_books
        else:
            goal = ReadingGoal(
                user_id=user_id,
                year=year,
                target_books=target_books,
            )
            db.add(goal)

        await db.commit()
        await db.refresh(goal)
        return goal

    @staticmethod
    async def remove_goal(db: AsyncSession, user_id: int, year: int) -> bool:
        """Remove a reading goal."""
        result = await db.execute(
            select(ReadingGoal).where(
                ReadingGoal.user_id == user_id,
                ReadingGoal.year == year,
            )
        )
        goal = result.scalar_one_or_none()
        if not goal:
            return False
        await db.delete(goal)
        await db.commit()
        return True

    @staticmethod
    async def get_progress(
        db: AsyncSession, user_id: int, year: int
    ) -> dict | None:
        """Get goal progress — target vs finished count for a year."""
        # Get the goal
        result = await db.execute(
            select(ReadingGoal).where(
                ReadingGoal.user_id == user_id,
                ReadingGoal.year == year,
            )
        )
        goal = result.scalar_one_or_none()
        if not goal:
            return None

        # Count finished books in that year
        year_start = datetime(year, 1, 1, tzinfo=timezone.utc)
        year_end = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
        result = await db.execute(
            select(func.count(ReadingStatus.id)).where(
                ReadingStatus.user_id == user_id,
                ReadingStatus.status == ShelfStatus.finished,
                ReadingStatus.finished_at >= year_start,
                ReadingStatus.finished_at < year_end,
            )
        )
        finished_count = result.scalar() or 0

        target = goal.target_books
        percent = min(finished_count / target, 1.0) if target > 0 else 0.0

        return {
            "year": year,
            "target_books": target,
            "finished_count": finished_count,
            "percent": round(percent, 3),
        }
```

**Step 2: Commit**

```bash
git add backend/app/services/reading_goal_service.py
git commit -m "feat: add ReadingGoalService with CRUD and progress tracking"
```

---

## Task 4: Create Reading Goals API Endpoints (Backend)

**Files:**
- Create: `backend/app/api/v1/reading_goals.py`
- Modify: `backend/app/main.py` (register router)

**Step 1: Create endpoint file**

Create `backend/app/api/v1/reading_goals.py`:

```python
"""Reading goals API endpoints."""

from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User
from ...schemas.reading_goal import ReadingGoalProgress, ReadingGoalResponse, ReadingGoalSet
from ...services.reading_goal_service import ReadingGoalService
from .auth import get_current_user

router = APIRouter(tags=["reading-goals"])


@router.get("/reading-goals", response_model=List[ReadingGoalResponse])
async def get_reading_goals(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all reading goals for the current user."""
    return await ReadingGoalService.get_goals(db, current_user.id)


@router.get("/reading-goals/{year}/progress", response_model=ReadingGoalProgress)
async def get_goal_progress(
    year: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get reading goal progress for a specific year."""
    progress = await ReadingGoalService.get_progress(db, current_user.id, year)
    if not progress:
        raise HTTPException(status_code=404, detail="No goal set for this year")
    return ReadingGoalProgress(**progress)


@router.put("/reading-goals/{year}", response_model=ReadingGoalResponse)
async def set_reading_goal(
    year: int,
    data: ReadingGoalSet,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Set or update a reading goal for a specific year."""
    current_year = datetime.now(timezone.utc).year
    if year < current_year - 1 or year > current_year + 1:
        raise HTTPException(
            status_code=400, detail="Year must be within one year of current year"
        )
    return await ReadingGoalService.set_goal(
        db, current_user.id, year, data.target_books
    )


@router.delete("/reading-goals/{year}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_reading_goal(
    year: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Remove a reading goal."""
    removed = await ReadingGoalService.remove_goal(db, current_user.id, year)
    if not removed:
        raise HTTPException(status_code=404, detail="No goal set for this year")
```

**Step 2: Register router in main.py**

In `backend/app/main.py`, add the import near the other reading-related imports:

```python
from .api.v1 import reading_goals
```

And add the router registration near the reading_status router line, gated by the feature guard:

```python
app.include_router(reading_goals.router, prefix="/api/v1", dependencies=[Depends(require_reading_goals_enabled)])
```

Also add the import for the guard if not already present from Phase 1:

```python
from .api.v1.feature_guards import require_reading_goals_enabled
```

**Step 3: Commit**

```bash
git add backend/app/api/v1/reading_goals.py backend/app/main.py
git commit -m "feat: add reading goals API endpoints with feature guard"
```

---

## Task 5: Create Shelf Data Export Endpoint (Backend)

**Files:**
- Create: `backend/app/api/v1/shelf_export.py`
- Modify: `backend/app/main.py` (register router)

This uses the existing `report_export.py` utility for CSV, and manual JSON serialization for JSON format.

**Step 1: Create endpoint file**

Create `backend/app/api/v1/shelf_export.py`:

```python
"""Shelf data export endpoint — CSV and JSON export of patron reading data."""

import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...models.reading_goal import ReadingGoal
from ...models.reading_status import ReadingStatus
from ...models.user import User
from ...utils.report_export import export_csv
from .auth import get_current_user

router = APIRouter(tags=["shelf-export"])


@router.get("/shelf-export")
async def export_shelf_data(
    format: str = Query("json", regex="^(csv|json)$"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Export all patron shelf data as CSV or JSON.

    Includes reading statuses (with catalog item title, author, ISBN),
    private notes, ratings, and reading goals.
    """
    # Fetch reading statuses with catalog items
    statuses_result = await db.execute(
        select(ReadingStatus)
        .options(selectinload(ReadingStatus.catalog_item))
        .where(ReadingStatus.user_id == current_user.id)
        .order_by(ReadingStatus.updated_at.desc())
    )
    statuses = statuses_result.scalars().all()

    # Fetch reading goals
    goals_result = await db.execute(
        select(ReadingGoal)
        .where(ReadingGoal.user_id == current_user.id)
        .order_by(ReadingGoal.year.desc())
    )
    goals = goals_result.scalars().all()

    def _iso(dt):
        return dt.isoformat() if dt else None

    # Build export data
    shelf_items = []
    for s in statuses:
        item = s.catalog_item
        shelf_items.append({
            "title": item.title if item else "Unknown",
            "author": item.author if item else None,
            "isbn": getattr(item, "isbn", None),
            "item_type": item.item_type if item else None,
            "shelf_status": s.status.value,
            "started_at": _iso(s.started_at),
            "finished_at": _iso(s.finished_at),
            "private_notes": s.private_notes,
            "added_at": _iso(s.created_at),
            "updated_at": _iso(s.updated_at),
        })

    goal_items = [
        {"year": g.year, "target_books": g.target_books}
        for g in goals
    ]

    if format == "csv":
        # CSV exports shelf items only (flat tabular data)
        content = export_csv(shelf_items, title="My Reading Shelf")
        timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
        return Response(
            content=content,
            media_type="text/csv",
            headers={
                "Content-Disposition": f'attachment; filename="reading_shelf_{timestamp}.csv"'
            },
        )

    # JSON format — full structured export
    export_data = {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "patron_id": current_user.id,
        "shelf_items": shelf_items,
        "reading_goals": goal_items,
        "total_items": len(shelf_items),
    }
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    return Response(
        content=json.dumps(export_data, indent=2, default=str),
        media_type="application/json",
        headers={
            "Content-Disposition": f'attachment; filename="reading_shelf_{timestamp}.json"'
        },
    )
```

**Step 2: Register router in main.py**

In `backend/app/main.py`, add the import:

```python
from .api.v1 import shelf_export
```

And register near the other reading routers:

```python
app.include_router(shelf_export.router, prefix="/api/v1", dependencies=[Depends(require_shelf_data_export_enabled)])
```

Add the guard import if not already present:

```python
from .api.v1.feature_guards import require_shelf_data_export_enabled
```

**Step 3: Commit**

```bash
git add backend/app/api/v1/shelf_export.py backend/app/main.py
git commit -m "feat: add shelf data export endpoint (CSV/JSON)"
```

---

## Task 6: Create Frontend API Clients (Goals + Export)

**Files:**
- Create: `frontend/src/api/domains/content/reading-goals-api.ts`

**Step 1: Create reading goals API client**

Create `frontend/src/api/domains/content/reading-goals-api.ts`:

```typescript
import { fetchApi } from '@/lib/api-client'

export interface ReadingGoal {
  id: number
  year: number
  target_books: number
  created_at: string
  updated_at: string
}

export interface ReadingGoalProgress {
  year: number
  target_books: number
  finished_count: number
  percent: number
}

export async function getReadingGoals(token: string): Promise<ReadingGoal[]> {
  return fetchApi<ReadingGoal[]>('/reading-goals', { token })
}

export async function getGoalProgress(
  token: string,
  year: number,
): Promise<ReadingGoalProgress> {
  return fetchApi<ReadingGoalProgress>(`/reading-goals/${year}/progress`, { token })
}

export async function setReadingGoal(
  token: string,
  year: number,
  targetBooks: number,
): Promise<ReadingGoal> {
  return fetchApi<ReadingGoal>(`/reading-goals/${year}`, {
    method: 'PUT',
    token,
    body: { target_books: targetBooks },
  })
}

export async function removeReadingGoal(
  token: string,
  year: number,
): Promise<void> {
  await fetchApi(`/reading-goals/${year}`, { method: 'DELETE', token })
}

/** Trigger shelf data download as CSV or JSON. */
export function downloadShelfExport(token: string, format: 'csv' | 'json' = 'json') {
  const baseUrl = import.meta.env.VITE_API_URL || '/api/v1'
  const url = `${baseUrl}/shelf-export?format=${format}`

  // Use a hidden link to trigger browser download with auth header via fetch
  fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  })
    .then((res) => {
      if (!res.ok) throw new Error('Export failed')
      const disposition = res.headers.get('Content-Disposition') || ''
      const match = disposition.match(/filename="(.+)"/)
      const filename = match?.[1] || `reading_shelf.${format}`
      return res.blob().then((blob) => ({ blob, filename }))
    })
    .then(({ blob, filename }) => {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = filename
      a.click()
      URL.revokeObjectURL(a.href)
    })
}
```

**Step 2: Commit**

```bash
git add frontend/src/api/domains/content/reading-goals-api.ts
git commit -m "feat: add reading goals and shelf export API clients"
```

---

## Task 7: Create `useReadingGoal` Hook

**Files:**
- Create: `frontend/src/hooks/useReadingGoal.ts`

**Step 1: Create hook**

Create `frontend/src/hooks/useReadingGoal.ts`:

```typescript
import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/AuthContext'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'
import {
  getReadingGoals,
  getGoalProgress,
  setReadingGoal,
  removeReadingGoal,
  type ReadingGoalProgress,
} from '@/api/domains/content/reading-goals-api'

export function useReadingGoal(year: number) {
  const { token } = useAuth()
  const { announceToScreenReader } = useUnifiedAccessibility()
  const queryClient = useQueryClient()
  const [isSaving, setIsSaving] = useState(false)

  const { data: goals = [] } = useQuery({
    queryKey: ['reading-goals', token],
    queryFn: () => getReadingGoals(token!),
    enabled: !!token,
  })

  const { data: progress } = useQuery({
    queryKey: ['reading-goal-progress', year, token],
    queryFn: () => getGoalProgress(token!, year),
    enabled: !!token && goals.some((g) => g.year === year),
    retry: false,
  })

  const currentGoal = goals.find((g) => g.year === year)

  const handleSetGoal = async (targetBooks: number) => {
    if (!token) return
    setIsSaving(true)
    try {
      await setReadingGoal(token, year, targetBooks)
      toast.success(`Goal set: ${targetBooks} books in ${year}`)
      announceToScreenReader(`Reading goal set to ${targetBooks} books for ${year}`)
      queryClient.invalidateQueries({ queryKey: ['reading-goals'] })
      queryClient.invalidateQueries({ queryKey: ['reading-goal-progress'] })
    } catch {
      toast.error('Failed to save reading goal')
    } finally {
      setIsSaving(false)
    }
  }

  const handleRemoveGoal = async () => {
    if (!token) return
    setIsSaving(true)
    try {
      await removeReadingGoal(token, year)
      toast.success('Reading goal removed')
      announceToScreenReader('Reading goal removed')
      queryClient.invalidateQueries({ queryKey: ['reading-goals'] })
      queryClient.invalidateQueries({ queryKey: ['reading-goal-progress'] })
    } catch {
      toast.error('Failed to remove reading goal')
    } finally {
      setIsSaving(false)
    }
  }

  return {
    currentGoal,
    progress: progress as ReadingGoalProgress | undefined,
    goals,
    isSaving,
    handleSetGoal,
    handleRemoveGoal,
  }
}
```

**Step 2: Commit**

```bash
git add frontend/src/hooks/useReadingGoal.ts
git commit -m "feat: add useReadingGoal hook with progress tracking"
```

---

## Task 8: Create `ReadingGoalModal` Component

**Files:**
- Create: `frontend/src/components/shelf/ReadingGoalModal.tsx`

Simple modal: number input + year, save/delete.

**Step 1: Create component**

Create `frontend/src/components/shelf/ReadingGoalModal.tsx`:

```tsx
import { useState, useEffect, useRef } from 'react'
import { X, Target } from 'lucide-react'
import { clsx } from '@/utils/helpers'

interface ReadingGoalModalProps {
  year: number
  currentTarget?: number
  onSave: (target: number) => void
  onRemove?: () => void
  onClose: () => void
}

export default function ReadingGoalModal({
  year,
  currentTarget,
  onSave,
  onRemove,
  onClose,
}: ReadingGoalModalProps) {
  const [value, setValue] = useState(currentTarget?.toString() || '')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const num = parseInt(value, 10)
    if (num > 0 && num <= 500) {
      onSave(num)
      onClose()
    }
  }

  const parsed = parseInt(value, 10)
  const isValid = !isNaN(parsed) && parsed > 0 && parsed <= 500

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-label={`Set reading goal for ${year}`}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-xl border border-lsc-border dark:border-earth-700 w-full max-w-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
              <Target className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
              {currentTarget ? 'Edit' : 'Set'} Reading Goal
            </h2>
            <button
              onClick={onClose}
              aria-label="Close"
              className="text-lsc-dark/40 dark:text-lsc-cream/40 hover:text-lsc-dark dark:hover:text-lsc-cream"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <label
              htmlFor="goal-input"
              className="block text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2"
            >
              How many books would you like to finish in {year}?
            </label>
            <input
              ref={inputRef}
              id="goal-input"
              type="number"
              min={1}
              max={500}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="e.g. 24"
              className="w-full px-4 py-3 text-lg rounded-xl border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange/50"
            />
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-1">
              No pressure — you can change or remove this anytime.
            </p>

            <div className="flex gap-2 mt-5">
              <button
                type="submit"
                disabled={!isValid}
                className={clsx(
                  'flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors',
                  isValid
                    ? 'bg-lsc-orange text-white hover:bg-lsc-orange/90'
                    : 'bg-earth-200 dark:bg-earth-700 text-lsc-dark/40 dark:text-lsc-cream/40 cursor-not-allowed',
                )}
              >
                {currentTarget ? 'Update Goal' : 'Set Goal'}
              </button>
              {onRemove && currentTarget && (
                <button
                  type="button"
                  onClick={() => { onRemove(); onClose() }}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                >
                  Remove
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </>
  )
}
```

**Step 2: Commit**

```bash
git add frontend/src/components/shelf/ReadingGoalModal.tsx
git commit -m "feat: add ReadingGoalModal component"
```

---

## Task 9: Create `StatsBar` Component

**Files:**
- Create: `frontend/src/components/shelf/StatsBar.tsx`

Shows progress ring (if goal set) or plain "finished this year" count, plus per-shelf count pills. Links to "Set a reading goal."

**Step 1: Create component**

Create `frontend/src/components/shelf/StatsBar.tsx`:

```tsx
import { useState } from 'react'
import { CheckCircle, Target } from 'lucide-react'
import { useOrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'
import { useReadingGoal } from '@/hooks/useReadingGoal'
import ReadingGoalModal from './ReadingGoalModal'
import type { ReadingStats } from '@/api/domains/content/reading-status-api'

const CURRENT_YEAR = new Date().getFullYear()

interface StatsBarProps {
  stats: ReadingStats | undefined
}

/** SVG progress ring — size 48x48, no animation if prefers-reduced-motion. */
function ProgressRing({ percent }: { percent: number }) {
  const radius = 18
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - Math.min(percent, 1))

  return (
    <svg
      width={48}
      height={48}
      className="transform -rotate-90"
      aria-hidden="true"
    >
      {/* Background ring */}
      <circle
        cx={24}
        cy={24}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
        className="text-earth-200 dark:text-earth-700"
      />
      {/* Progress arc */}
      <circle
        cx={24}
        cy={24}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        className="text-lsc-orange transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none"
      />
    </svg>
  )
}

export default function StatsBar({ stats }: StatsBarProps) {
  const { isFeatureEnabled } = useOrganizationFeatures()
  const goalsEnabled = isFeatureEnabled('reading_goals_enabled')
  const { currentGoal, progress, handleSetGoal, handleRemoveGoal } =
    useReadingGoal(CURRENT_YEAR)
  const [showGoalModal, setShowGoalModal] = useState(false)

  const finishedThisYear = stats?.finished_this_year ?? 0

  const shelfCounts = [
    { label: 'Reading', count: stats?.currently_reading ?? 0 },
    { label: 'Want', count: stats?.want_to_read ?? 0 },
    { label: 'Hold', count: stats?.on_hold ?? 0 },
    { label: 'Done', count: stats?.finished ?? 0 },
    { label: 'DNF', count: stats?.did_not_finish ?? 0 },
  ]

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-sm border border-lsc-border/60 dark:border-earth-700/80 p-4 mb-6">
      <div className="flex flex-wrap items-center gap-4">
        {/* Left: progress ring or plain count */}
        {goalsEnabled && progress ? (
          <div className="flex items-center gap-3">
            <div className="relative">
              <ProgressRing percent={progress.percent} />
              <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-lsc-dark dark:text-lsc-cream">
                {progress.finished_count}
              </span>
            </div>
            <div>
              <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                {progress.finished_count} of {progress.target_books} books in {CURRENT_YEAR}
              </p>
              <button
                onClick={() => setShowGoalModal(true)}
                className="text-xs text-lsc-orange dark:text-lsc-orange-light hover:underline"
              >
                Edit goal
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-sm text-lsc-orange dark:text-lsc-orange-light">
              <CheckCircle className="w-4 h-4" aria-hidden="true" />
              {finishedThisYear} finished this year
            </span>
            {goalsEnabled && !currentGoal && (
              <>
                <span className="text-lsc-border dark:text-earth-600" aria-hidden="true">·</span>
                <button
                  onClick={() => setShowGoalModal(true)}
                  className="inline-flex items-center gap-1 text-xs text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-orange dark:hover:text-lsc-orange-light"
                >
                  <Target className="w-3.5 h-3.5" aria-hidden="true" />
                  Set a reading goal
                </button>
              </>
            )}
          </div>
        )}

        {/* Divider */}
        <span className="hidden sm:inline text-lsc-border dark:text-earth-600" aria-hidden="true">|</span>

        {/* Right: per-shelf pills */}
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {shelfCounts.map(({ label, count }) => (
            <span key={label} className="text-lsc-dark/70 dark:text-lsc-cream/80">
              {label}: <span className="font-medium text-lsc-dark dark:text-lsc-cream">{count}</span>
            </span>
          ))}
        </div>
      </div>

      {showGoalModal && (
        <ReadingGoalModal
          year={CURRENT_YEAR}
          currentTarget={currentGoal?.target_books}
          onSave={handleSetGoal}
          onRemove={currentGoal ? handleRemoveGoal : undefined}
          onClose={() => setShowGoalModal(false)}
        />
      )}
    </div>
  )
}
```

**Step 2: Commit**

```bash
git add frontend/src/components/shelf/StatsBar.tsx
git commit -m "feat: add StatsBar with progress ring and reading goal integration"
```

---

## Task 10: Create `ExportButton` Component

**Files:**
- Create: `frontend/src/components/shelf/ExportButton.tsx`

**Step 1: Create component**

Create `frontend/src/components/shelf/ExportButton.tsx`:

```tsx
import { useState } from 'react'
import { Download } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useOrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'
import { downloadShelfExport } from '@/api/domains/content/reading-goals-api'
import { clsx } from '@/utils/helpers'

export default function ExportButton() {
  const { token } = useAuth()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const { announceToScreenReader } = useUnifiedAccessibility()
  const [format, setFormat] = useState<'json' | 'csv'>('csv')

  if (!isFeatureEnabled('shelf_data_export_enabled')) return null

  const handleExport = () => {
    if (!token) return
    downloadShelfExport(token, format)
    announceToScreenReader(`Downloading shelf data as ${format.toUpperCase()}`)
  }

  return (
    <div className="flex items-center gap-3 pt-6 mt-6 border-t border-lsc-border/40 dark:border-earth-700/60">
      <select
        value={format}
        onChange={(e) => setFormat(e.target.value as 'json' | 'csv')}
        aria-label="Export format"
        className="text-sm rounded-lg border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream px-3 py-2 focus:outline-none focus:ring-2 focus:ring-lsc-orange/50"
      >
        <option value="csv">CSV</option>
        <option value="json">JSON</option>
      </select>
      <button
        onClick={handleExport}
        className={clsx(
          'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors',
          'text-lsc-dark/60 dark:text-lsc-cream/60 border border-lsc-border dark:border-earth-600',
          'hover:text-lsc-dark dark:hover:text-lsc-cream hover:bg-earth-50 dark:hover:bg-earth-700',
        )}
      >
        <Download className="w-4 h-4" aria-hidden="true" />
        Export My Data
      </button>
    </div>
  )
}
```

**Step 2: Commit**

```bash
git add frontend/src/components/shelf/ExportButton.tsx
git commit -m "feat: add ExportButton component with CSV/JSON format selection"
```

---

## Task 11: Create `WantToReadActions` Component

**Files:**
- Create: `frontend/src/components/shelf/WantToReadActions.tsx`

Shows availability badge + Place Hold / Borrow button for items on the "Want to Read" tab.

**Step 1: Create component**

Create `frontend/src/components/shelf/WantToReadActions.tsx`:

```tsx
import { CircleCheck, Clock } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import type { CatalogItem } from '@/api/api'

interface WantToReadActionsProps {
  item: CatalogItem
  onPlaceHold: (itemId: number) => void
}

export default function WantToReadActions({ item, onPlaceHold }: WantToReadActionsProps) {
  const isAvailable = item.status === 'available'

  return (
    <div className="flex items-center gap-2 mt-1">
      {/* Availability badge */}
      <span
        className={clsx(
          'inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full',
          isAvailable
            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
            : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
        )}
      >
        {isAvailable ? (
          <CircleCheck className="w-3 h-3" aria-hidden="true" />
        ) : (
          <Clock className="w-3 h-3" aria-hidden="true" />
        )}
        {isAvailable ? 'Available' : 'Checked Out'}
      </span>

      {/* Action button */}
      <button
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); onPlaceHold(item.id) }}
        className={clsx(
          'text-xs font-semibold px-2.5 py-1 rounded-lg transition-colors',
          isAvailable
            ? 'bg-lsc-orange/10 text-lsc-orange hover:bg-lsc-orange/20'
            : 'bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-200 dark:hover:bg-earth-600',
        )}
      >
        {isAvailable ? 'Place Hold' : 'Join Waitlist'}
      </button>
    </div>
  )
}
```

**Step 2: Commit**

```bash
git add frontend/src/components/shelf/WantToReadActions.tsx
git commit -m "feat: add WantToReadActions component with availability badges"
```

---

## Task 12: Enhance ReadingShelfPage with New Sections

**Files:**
- Modify: `frontend/src/pages/ReadingShelfPage.tsx`

Replace the existing inline stats bar with the new `StatsBar` component, add `WantToReadActions` to the "Want to Read" tab, and add `ExportButton` at the bottom.

**Step 1: Read the current file** (already known from Phase 1 exploration)

**Step 2: Update imports**

Add at the top of `ReadingShelfPage.tsx`:

```typescript
import StatsBar from '@/components/shelf/StatsBar'
import ExportButton from '@/components/shelf/ExportButton'
import WantToReadActions from '@/components/shelf/WantToReadActions'
import { useOrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'
import { placeHold } from '@/api/domains/circulation/circulation-api'
```

**Step 3: Replace inline stats bar**

Replace the existing stats bar `<div>` (lines 140-153, the `bg-lsc-white dark:bg-earth-800 rounded-2xl` block containing shelf counts and "finished this year") with:

```tsx
      <StatsBar stats={stats} />
```

**Step 4: Add hold placement handler and feature context**

Inside the component function, add:

```typescript
  const { isFeatureEnabled } = useOrganizationFeatures()

  const handlePlaceHold = async (itemId: number) => {
    if (!token) return
    try {
      await placeHold(token, itemId)
      toast.success('Hold placed')
      announceToScreenReader('Hold placed successfully')
    } catch {
      toast.error('Failed to place hold')
    }
  }
```

**Step 5: Add WantToReadActions to book list items**

In the book list rendering (inside the `filteredBooks.map` block), after the author line and before the actions row, add conditionally for the "want_to_read" tab:

```tsx
                      {currentShelf === 'want_to_read' && (
                        <WantToReadActions item={item} onPlaceHold={handlePlaceHold} />
                      )}
```

**Step 6: Add ExportButton at the bottom**

After the closing `</div>` of the tab panel, before the final closing `</div>`, add:

```tsx
      <ExportButton />
```

**Step 7: Commit**

```bash
git add frontend/src/pages/ReadingShelfPage.tsx
git commit -m "feat: enhance ReadingShelfPage with StatsBar, WantToReadActions, and ExportButton"
```

---

## Summary of Deliverables

| # | Task | Files Changed | Key Outcome |
|---|------|--------------|-------------|
| 1 | ReadingGoal model | 1 model + 1 migration | `reading_goals` table |
| 2 | ReadingGoal schemas | 1 new file | Pydantic validation |
| 3 | ReadingGoalService | 1 new file | CRUD + progress calculation |
| 4 | Reading Goals API | 1 new + 1 modified | GET/PUT/DELETE endpoints gated by toggle |
| 5 | Shelf Export API | 1 new + 1 modified | CSV/JSON download endpoint |
| 6 | Frontend API clients | 1 new file | Goals + export fetch functions |
| 7 | useReadingGoal hook | 1 new file | React Query hook for goals |
| 8 | ReadingGoalModal | 1 new component | Number input + year modal |
| 9 | StatsBar | 1 new component | Progress ring + shelf counts |
| 10 | ExportButton | 1 new component | Format picker + download trigger |
| 11 | WantToReadActions | 1 new component | Availability badge + hold button |
| 12 | ReadingShelfPage enhancement | 1 modified file | Integrate StatsBar, WantToReadActions, ExportButton |

**Total: 10 new files, 3 modified files, 1 migration**
