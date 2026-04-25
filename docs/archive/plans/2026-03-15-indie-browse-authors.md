# Indie Browse Authors Page — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a "Browse Authors" page at `/indie/author` with staff-curated author lists and a searchable author grid.

**Architecture:** New `StaffAuthorList` + `StaffAuthorListItem` models (following the `StaffPicksList` pattern). One new backend router for staff CRUD + public read. One new public browse endpoint on the existing catalog router. One new frontend page component wired into `IndieRoutes`.

**Tech Stack:** FastAPI, SQLAlchemy, React, TypeScript, TanStack Query, Tailwind CSS, Lucide icons

---

## Task 1: Backend Model — StaffAuthorList + StaffAuthorListItem

**Files:**
- Create: `/opt/l30/backend/app/models/staff_author_list.py`

**Step 1: Create the model file**

```python
"""
Staff-Curated Author Lists
Allows librarians to create named, ordered lists of indie authors
for display on the Browse Authors page.
"""
from sqlalchemy import (
    Column, Integer, String, Text, Boolean, DateTime,
    ForeignKey, UniqueConstraint
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base
from app.models.mixins import TimestampMixin


class StaffAuthorList(Base, TimestampMixin):
    """A curated list of indie authors created by library staff."""
    __tablename__ = "staff_author_lists"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    slug = Column(String(220), unique=True, nullable=False, index=True)
    is_active = Column(Boolean, default=True, nullable=False)
    display_order = Column(Integer, default=0, nullable=False)
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    created_by = relationship("User", foreign_keys=[created_by_id])
    items = relationship(
        "StaffAuthorListItem",
        back_populates="author_list",
        cascade="all, delete-orphan",
        order_by="StaffAuthorListItem.display_order",
    )


class StaffAuthorListItem(Base):
    """An author entry in a staff-curated list."""
    __tablename__ = "staff_author_list_items"

    id = Column(Integer, primary_key=True, index=True)
    list_id = Column(Integer, ForeignKey("staff_author_lists.id", ondelete="CASCADE"), nullable=False)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False)
    staff_note = Column(Text, nullable=True)
    display_order = Column(Integer, default=0, nullable=False)
    added_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    added_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    author_list = relationship("StaffAuthorList", back_populates="items")
    author = relationship("IndieAuthor")
    added_by = relationship("User", foreign_keys=[added_by_id])

    __table_args__ = (
        UniqueConstraint("list_id", "author_id", name="uq_staff_author_list_item"),
    )
```

**Step 2: Register model import so `create_all` picks it up**

Modify: `/opt/l30/backend/app/models/__init__.py` — add:
```python
from .staff_author_list import StaffAuthorList, StaffAuthorListItem  # noqa: F401
```

**Step 3: Create tables in the running database**

```bash
cd /opt/l30 && docker-compose exec backend python -c "
from app.core.database import engine, Base
import app.models.staff_author_list  # ensure model registered
import asyncio

async def create():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print('Tables created')

asyncio.run(create())
"
```

**Step 4: Commit**

```bash
git add backend/app/models/staff_author_list.py backend/app/models/__init__.py
git commit -m "feat: add StaffAuthorList model for curated author lists"
```

---

## Task 2: Backend — Public Browse Authors Endpoint

**Files:**
- Modify: `/opt/l30/backend/app/api/v1/indie/catalog.py` (add endpoint after existing `/authors/{author_id}`)

**Step 1: Add the browse endpoint**

Add this after the `get_author_public_profile` endpoint (~line 255):

```python
@router.get("/authors/browse")
async def browse_indie_authors(
    q: Optional[str] = Query(None, max_length=200),
    page: int = Query(1, ge=1),
    per_page: int = Query(24, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """Browse all verified indie authors with optional search."""
    base_filter = IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED

    query = select(IndieAuthor).where(base_filter)
    count_query = select(func.count(IndieAuthor.id)).where(base_filter)

    if q:
        search_filter = or_(
            IndieAuthor.pen_name.ilike(f"%{q}%"),
            IndieAuthor.bio.ilike(f"%{q}%"),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = (
        query
        .order_by(IndieAuthor.total_borrows.desc(), IndieAuthor.pen_name.asc())
        .offset((page - 1) * per_page)
        .limit(per_page)
    )
    result = await db.execute(query)
    authors = result.scalars().all()

    items = [
        IndieAuthorPublicResponse(
            id=a.id,
            pen_name=a.pen_name,
            bio=a.bio,
            profile_image_url=a.profile_image_url,
            website_url=a.website_url,
            goodreads_url=a.goodreads_url,
            approved_books=a.approved_books,
            total_borrows=a.total_borrows,
            trust_level=a.trust_level,
        )
        for a in authors
    ]

    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": (total + per_page - 1) // per_page if total else 0,
    }
```

**IMPORTANT:** This endpoint must be defined BEFORE `/authors/{author_id}` in the file, because FastAPI matches routes in order and `browse` would otherwise match as an `{author_id}` path param. Move it above the existing `get_author_public_profile`.

**Step 2: Verify the endpoint responds**

```bash
curl -s http://localhost:8081/api/v1/indie/authors/browse | python3 -m json.tool | head -20
```

**Step 3: Commit**

```bash
git add backend/app/api/v1/indie/catalog.py
git commit -m "feat: add public browse authors endpoint"
```

---

## Task 3: Backend — Staff Author Lists CRUD + Public Read

**Files:**
- Create: `/opt/l30/backend/app/api/v1/indie/staff_author_lists.py`
- Modify: `/opt/l30/backend/app/api/v1/registry.py` (register the router)

**Step 1: Create the router file**

```python
"""
Staff Author Lists API
CRUD for librarian-curated author lists + public endpoint for the browse page.
"""
from typing import List, Optional
from datetime import datetime
import re

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....models.staff_author_list import StaffAuthorList, StaffAuthorListItem
from ....models.indie_author import IndieAuthor, AuthorVerificationStatus
from ....models.user import User
from ..dependencies import require_staff

router = APIRouter(prefix="/indie", tags=["indie-staff-author-lists"])


# ── Schemas ──────────────────────────────────────────────────────────────

class AuthorBriefResponse(BaseModel):
    id: int
    pen_name: str
    bio: Optional[str] = None
    profile_image_url: Optional[str] = None
    approved_books: int = 0
    total_borrows: int = 0
    trust_level: int = 0

    class Config:
        from_attributes = True


class StaffAuthorListItemResponse(BaseModel):
    id: int
    author_id: int
    author: AuthorBriefResponse
    staff_note: Optional[str] = None
    display_order: int
    added_at: datetime

    class Config:
        from_attributes = True


class StaffAuthorListResponse(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    slug: str
    is_active: bool
    display_order: int
    items_count: int = 0
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class StaffAuthorListDetailResponse(StaffAuthorListResponse):
    items: List[StaffAuthorListItemResponse] = []


class StaffAuthorListCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    is_active: bool = False
    display_order: int = 0


class StaffAuthorListUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    is_active: Optional[bool] = None
    display_order: Optional[int] = None


class AddAuthorToList(BaseModel):
    author_id: int
    staff_note: Optional[str] = Field(default=None, max_length=500)
    display_order: int = 0


def _slugify(title: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")[:200]
    return slug or "list"


# ── Staff CRUD ───────────────────────────────────────────────────────────

@router.get("/staff/author-lists", response_model=List[StaffAuthorListResponse])
async def list_staff_author_lists(
    active_only: bool = Query(False),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List all staff author lists (staff only)."""
    query = select(StaffAuthorList).order_by(StaffAuthorList.display_order)
    if active_only:
        query = query.where(StaffAuthorList.is_active == True)
    result = await db.execute(query)
    lists = result.scalars().all()
    return [
        StaffAuthorListResponse(
            id=l.id, title=l.title, description=l.description,
            slug=l.slug, is_active=l.is_active, display_order=l.display_order,
            items_count=0, created_at=l.created_at,
        )
        for l in lists
    ]


@router.get("/staff/author-lists/{list_id}", response_model=StaffAuthorListDetailResponse)
async def get_staff_author_list(
    list_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get a staff author list with its authors (staff only)."""
    query = (
        select(StaffAuthorList)
        .options(selectinload(StaffAuthorList.items).selectinload(StaffAuthorListItem.author))
        .where(StaffAuthorList.id == list_id)
    )
    result = await db.execute(query)
    author_list = result.scalar_one_or_none()
    if not author_list:
        raise HTTPException(status_code=404, detail="Author list not found")

    items = [
        StaffAuthorListItemResponse(
            id=item.id, author_id=item.author_id,
            author=AuthorBriefResponse(
                id=item.author.id, pen_name=item.author.pen_name,
                bio=item.author.bio, profile_image_url=item.author.profile_image_url,
                approved_books=item.author.approved_books,
                total_borrows=item.author.total_borrows,
                trust_level=item.author.trust_level,
            ),
            staff_note=item.staff_note, display_order=item.display_order,
            added_at=item.added_at,
        )
        for item in (author_list.items or [])
    ]

    return StaffAuthorListDetailResponse(
        id=author_list.id, title=author_list.title,
        description=author_list.description, slug=author_list.slug,
        is_active=author_list.is_active, display_order=author_list.display_order,
        items_count=len(items), items=items,
        created_at=author_list.created_at,
    )


@router.post("/staff/author-lists", response_model=StaffAuthorListResponse, status_code=201)
async def create_staff_author_list(
    body: StaffAuthorListCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a new author list."""
    slug = _slugify(body.title)
    # Ensure slug uniqueness
    existing = await db.execute(select(StaffAuthorList).where(StaffAuthorList.slug == slug))
    if existing.scalar_one_or_none():
        slug = f"{slug}-{int(datetime.utcnow().timestamp())}"

    author_list = StaffAuthorList(
        title=body.title, description=body.description, slug=slug,
        is_active=body.is_active, display_order=body.display_order,
        created_by_id=staff_user.id,
    )
    db.add(author_list)
    await db.commit()
    await db.refresh(author_list)
    return StaffAuthorListResponse(
        id=author_list.id, title=author_list.title,
        description=author_list.description, slug=author_list.slug,
        is_active=author_list.is_active, display_order=author_list.display_order,
        items_count=0, created_at=author_list.created_at,
    )


@router.patch("/staff/author-lists/{list_id}", response_model=StaffAuthorListResponse)
async def update_staff_author_list(
    list_id: int,
    body: StaffAuthorListUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update a staff author list."""
    query = select(StaffAuthorList).where(StaffAuthorList.id == list_id)
    result = await db.execute(query)
    author_list = result.scalar_one_or_none()
    if not author_list:
        raise HTTPException(status_code=404, detail="Author list not found")

    is_admin = staff_user.role in ("ADMIN", "SUPER_ADMIN")
    if author_list.created_by_id != staff_user.id and not is_admin:
        raise HTTPException(status_code=403, detail="You can only edit your own lists")

    update_data = body.model_dump(exclude_unset=True)
    if "title" in update_data:
        update_data["slug"] = _slugify(update_data["title"])
    for field, value in update_data.items():
        setattr(author_list, field, value)

    await db.commit()
    await db.refresh(author_list)
    return StaffAuthorListResponse(
        id=author_list.id, title=author_list.title,
        description=author_list.description, slug=author_list.slug,
        is_active=author_list.is_active, display_order=author_list.display_order,
        items_count=0, created_at=author_list.created_at,
    )


@router.delete("/staff/author-lists/{list_id}", status_code=204)
async def delete_staff_author_list(
    list_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Delete a staff author list."""
    query = select(StaffAuthorList).where(StaffAuthorList.id == list_id)
    result = await db.execute(query)
    author_list = result.scalar_one_or_none()
    if not author_list:
        raise HTTPException(status_code=404, detail="Author list not found")

    is_admin = staff_user.role in ("ADMIN", "SUPER_ADMIN")
    if author_list.created_by_id != staff_user.id and not is_admin:
        raise HTTPException(status_code=403, detail="You can only delete your own lists")

    await db.delete(author_list)
    await db.commit()


# ── Item management ──────────────────────────────────────────────────────

@router.post("/staff/author-lists/{list_id}/authors", response_model=StaffAuthorListItemResponse, status_code=201)
async def add_author_to_list(
    list_id: int,
    body: AddAuthorToList,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Add an author to a list."""
    # Verify list
    list_q = select(StaffAuthorList).where(StaffAuthorList.id == list_id)
    list_result = await db.execute(list_q)
    author_list = list_result.scalar_one_or_none()
    if not author_list:
        raise HTTPException(status_code=404, detail="Author list not found")

    # Verify author exists and is verified
    author_q = select(IndieAuthor).where(
        IndieAuthor.id == body.author_id,
        IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED,
    )
    author_result = await db.execute(author_q)
    author = author_result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail="Verified author not found")

    # Check for duplicate
    dup_q = select(StaffAuthorListItem).where(
        StaffAuthorListItem.list_id == list_id,
        StaffAuthorListItem.author_id == body.author_id,
    )
    if (await db.execute(dup_q)).scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Author already in this list")

    item = StaffAuthorListItem(
        list_id=list_id, author_id=body.author_id,
        staff_note=body.staff_note, display_order=body.display_order,
        added_by_id=staff_user.id,
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)

    return StaffAuthorListItemResponse(
        id=item.id, author_id=item.author_id,
        author=AuthorBriefResponse(
            id=author.id, pen_name=author.pen_name,
            bio=author.bio, profile_image_url=author.profile_image_url,
            approved_books=author.approved_books,
            total_borrows=author.total_borrows,
            trust_level=author.trust_level,
        ),
        staff_note=item.staff_note, display_order=item.display_order,
        added_at=item.added_at,
    )


@router.delete("/staff/author-lists/{list_id}/authors/{author_id}", status_code=204)
async def remove_author_from_list(
    list_id: int,
    author_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Remove an author from a list."""
    query = select(StaffAuthorListItem).where(
        StaffAuthorListItem.list_id == list_id,
        StaffAuthorListItem.author_id == author_id,
    )
    result = await db.execute(query)
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Author not in this list")

    await db.delete(item)
    await db.commit()


# ── Public endpoint ──────────────────────────────────────────────────────

@router.get("/author-lists", response_model=List[StaffAuthorListDetailResponse])
async def get_public_author_lists(
    db: AsyncSession = Depends(get_db),
):
    """Get all active author lists with their authors (public, for browse page)."""
    query = (
        select(StaffAuthorList)
        .options(selectinload(StaffAuthorList.items).selectinload(StaffAuthorListItem.author))
        .where(StaffAuthorList.is_active == True)
        .order_by(StaffAuthorList.display_order)
    )
    result = await db.execute(query)
    lists = result.scalars().all()

    response = []
    for al in lists:
        items = [
            StaffAuthorListItemResponse(
                id=item.id, author_id=item.author_id,
                author=AuthorBriefResponse(
                    id=item.author.id, pen_name=item.author.pen_name,
                    bio=item.author.bio, profile_image_url=item.author.profile_image_url,
                    approved_books=item.author.approved_books,
                    total_borrows=item.author.total_borrows,
                    trust_level=item.author.trust_level,
                ),
                staff_note=item.staff_note, display_order=item.display_order,
                added_at=item.added_at,
            )
            for item in (al.items or [])
        ]
        response.append(
            StaffAuthorListDetailResponse(
                id=al.id, title=al.title, description=al.description,
                slug=al.slug, is_active=al.is_active, display_order=al.display_order,
                items_count=len(items), items=items,
                created_at=al.created_at,
            )
        )

    return response
```

**Step 2: Register the router in registry.py**

In `register_indie_extended_routers` (around line 445), add:

```python
indie_staff_author_lists = _lazy_import('app.api.v1.indie.staff_author_lists')
app.include_router(indie_staff_author_lists.router, prefix="/api/v1", dependencies=_indie_deps)
```

**Step 3: Verify endpoints**

```bash
# Public (no auth)
curl -s http://localhost:8081/api/v1/indie/author-lists | python3 -m json.tool

# Browse authors (no auth)
curl -s http://localhost:8081/api/v1/indie/authors/browse | python3 -m json.tool
```

**Step 4: Commit**

```bash
git add backend/app/api/v1/indie/staff_author_lists.py backend/app/api/v1/registry.py
git commit -m "feat: add staff author lists CRUD and public endpoints"
```

---

## Task 4: Frontend — API Functions

**Files:**
- Modify: `/opt/l30/frontend/src/api/domains/content/indie-api.ts`

**Step 1: Add types and functions**

Add near the bottom of the file (before `generateSlug`):

```typescript
// ==================== Browse Authors ====================

export interface AuthorBrief {
  id: number
  pen_name: string
  bio: string | null
  profile_image_url: string | null
  approved_books: number
  total_borrows: number
  trust_level: number
}

export interface StaffAuthorListItem {
  id: number
  author_id: number
  author: AuthorBrief
  staff_note: string | null
  display_order: number
  added_at: string
}

export interface StaffAuthorListDetail {
  id: number
  title: string
  description: string | null
  slug: string
  is_active: boolean
  display_order: number
  items_count: number
  items: StaffAuthorListItem[]
  created_at: string | null
}

export interface BrowseAuthorsResponse {
  items: AuthorBrief[]
  total: number
  page: number
  per_page: number
  pages: number
}

export async function browseIndieAuthors(params: {
  q?: string
  page?: number
  per_page?: number
} = {}): Promise<BrowseAuthorsResponse> {
  const searchParams = new URLSearchParams()
  if (params.q) searchParams.set('q', params.q)
  if (params.page) searchParams.set('page', String(params.page))
  if (params.per_page) searchParams.set('per_page', String(params.per_page))
  const qs = searchParams.toString()
  return fetchApi<BrowseAuthorsResponse>(`/indie/authors/browse${qs ? `?${qs}` : ''}`)
}

export async function getStaffAuthorLists(): Promise<StaffAuthorListDetail[]> {
  return fetchApi<StaffAuthorListDetail[]>('/indie/author-lists')
}
```

**Step 2: Commit**

```bash
git add frontend/src/api/domains/content/indie-api.ts
git commit -m "feat: add browseIndieAuthors and getStaffAuthorLists API functions"
```

---

## Task 5: Frontend — IndieAuthorBrowsePage Component

**Files:**
- Create: `/opt/l30/frontend/src/pages/IndieAuthorBrowsePage.tsx`

**Step 1: Create the page component**

```tsx
/**
 * Browse Indie Authors Page
 * Staff-curated author lists + searchable author grid
 */
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Search,
  Users,
  BookMarked,
  ShieldCheck,
  Loader2,
  AlertCircle,
  ChevronRight,
  ChevronLeft,
  User,
  Heart,
  Star,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import {
  browseIndieAuthors,
  getStaffAuthorLists,
  generateSlug,
  type AuthorBrief,
  type StaffAuthorListDetail,
} from '@/api/indie-api'

function AuthorCard({ author }: { author: AuthorBrief }): React.ReactElement {
  const slug = generateSlug(author.pen_name, author.id)

  return (
    <Link
      to={`/indie/author/${slug}`}
      className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 hover:shadow-md transition-shadow text-center group"
    >
      {/* Avatar */}
      <div className="w-20 h-20 mx-auto mb-3 bg-lsc-cream dark:bg-earth-700 rounded-full overflow-hidden">
        {author.profile_image_url ? (
          <img
            src={author.profile_image_url}
            alt={author.pen_name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-2xl font-serif font-bold text-lsc-orange">
            {author.pen_name?.charAt(0) ?? '?'}
          </div>
        )}
      </div>

      {/* Name + verified */}
      <div className="flex items-center justify-center gap-1 mb-1">
        <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream truncate">
          {author.pen_name}
        </h3>
        {author.trust_level >= 1 && (
          <ShieldCheck className="w-4 h-4 text-earth-500 flex-shrink-0" title="Verified" />
        )}
      </div>

      {/* Stats */}
      <div className="flex items-center justify-center gap-3 text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
        <span className="flex items-center gap-1">
          <BookMarked className="w-3 h-3" />
          {author.approved_books}
        </span>
        <span className="flex items-center gap-1">
          <Users className="w-3 h-3" />
          {author.total_borrows}
        </span>
      </div>

      {/* Bio snippet */}
      {author.bio && (
        <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60 mt-2 line-clamp-2">
          {author.bio}
        </p>
      )}
    </Link>
  )
}

function CuratedListSection({ list }: { list: StaffAuthorListDetail }): React.ReactElement {
  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
            <Star className="w-5 h-5 text-lsc-orange" />
            {list.title}
          </h2>
          {list.description && (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
              {list.description}
            </p>
          )}
        </div>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2 -mx-1 px-1 snap-x">
        {list.items.map((item) => (
          <div key={item.id} className="flex-shrink-0 w-44 snap-start">
            <AuthorCard author={item.author} />
            {item.staff_note && (
              <p className="text-xs text-lsc-orange italic mt-1 px-1 line-clamp-2">
                {item.staff_note}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

export default function IndieAuthorBrowsePage(): React.ReactElement {
  const [searchQuery, setSearchQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [page, setPage] = useState(1)

  const { data: curatedLists } = useQuery({
    queryKey: ['indie-author-lists'],
    queryFn: getStaffAuthorLists,
  })

  const { data, isLoading, error } = useQuery({
    queryKey: ['indie-browse-authors', submittedQuery, page],
    queryFn: () => browseIndieAuthors({ q: submittedQuery || undefined, page, per_page: 24 }),
  })

  useEffect(() => {
    document.title = 'Browse Local Authors | Indie Authors'
    return () => { document.title = 'L30 Library' }
  }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setSubmittedQuery(searchQuery)
    setPage(1)
  }

  const activeLists = curatedLists?.filter((l) => l.items.length > 0) ?? []

  return (
    <div className="space-y-10">
      {/* Hero */}
      <div className="text-center py-8 bg-gradient-to-b from-lsc-orange/10 to-transparent dark:from-lsc-orange/5 rounded-xl">
        <Users className="w-12 h-12 mx-auto mb-4 text-lsc-orange" />
        <h1 className="text-4xl md:text-5xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
          Local Authors
        </h1>
        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/80 max-w-2xl mx-auto mb-6">
          Meet the writers in your community. Every story starts with someone who lives near you.
        </p>
        <Link
          to="/indie/author/register"
          className="inline-flex items-center gap-2 px-6 py-3 border-2 border-lsc-orange text-lsc-orange rounded-xl font-medium hover:bg-lsc-orange/10"
        >
          <User className="w-5 h-5" />
          Become an Author
        </Link>
      </div>

      {/* Curated Lists */}
      {activeLists.map((list) => (
        <CuratedListSection key={list.id} list={list} />
      ))}

      {/* Search */}
      <div>
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <Search className="w-6 h-6 text-lsc-orange" />
          All Authors
        </h2>
        <form onSubmit={handleSearch} className="max-w-xl mb-6">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/50 dark:text-lsc-cream/50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search authors by name..."
                aria-label="Search authors"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90"
            >
              Search
            </button>
          </div>
        </form>

        {/* Results */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
          </div>
        )}

        {error && (
          <div className="text-center py-8">
            <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-500" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              Unable to load authors. Please try again.
            </p>
          </div>
        )}

        {data && (
          <>
            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mb-4">
              {data.total === 0 ? 'No authors found' : `${data.total} author${data.total !== 1 ? 's' : ''}`}
            </p>

            {data.items.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {data.items.map((author) => (
                  <AuthorCard key={author.id} author={author} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <User className="w-16 h-16 mx-auto mb-4 text-lsc-dark/20 dark:text-lsc-cream/20" />
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                  No authors found. Try a different search.
                </p>
              </div>
            )}

            {/* Pagination */}
            {data.pages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-6">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 disabled:opacity-50 flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </button>
                <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  Page {page} of {data.pages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
                  disabled={page === data.pages}
                  className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 disabled:opacity-50 flex items-center gap-1"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* CTA */}
      <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-8 text-center">
        <Heart className="w-10 h-10 mx-auto mb-3 text-lsc-orange" />
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Got a Story to Tell?
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4 max-w-lg mx-auto">
          We're always looking for local voices. Apply to become an author and share your work with the community.
        </p>
        <Link
          to="/indie/author/register"
          className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange text-white rounded-xl font-medium hover:bg-lsc-orange/90"
        >
          <ShieldCheck className="w-5 h-5" />
          Apply Now
        </Link>
      </div>
    </div>
  )
}
```

**Step 2: Commit**

```bash
git add frontend/src/pages/IndieAuthorBrowsePage.tsx
git commit -m "feat: add IndieAuthorBrowsePage component"
```

---

## Task 6: Frontend — Wire Up Route

**Files:**
- Modify: `/opt/l30/frontend/src/routes/IndieRoutes.tsx`

**Step 1: Add lazy import at top of file (after existing imports, ~line 33)**

```typescript
const IndieAuthorBrowsePage = lazy(() => import('../pages/IndieAuthorBrowsePage'))
```

**Step 2: Add route BEFORE `author/:slug` (line 88)**

Insert before the `author/:slug` route so the static path matches first:

```tsx
<Route path="author" element={<IndieAuthorBrowsePage />} />
```

The route block should now read:
```tsx
<Route path="author/register" element={<IndieAuthorRegisterPage />} />
<Route path="author" element={<IndieAuthorBrowsePage />} />
<Route path="author/:slug" element={<IndieAuthorProfilePage />} />
```

**Step 3: Commit**

```bash
git add frontend/src/routes/IndieRoutes.tsx
git commit -m "feat: wire IndieAuthorBrowsePage to /indie/author route"
```

---

## Task 7: Build + Verify

**Step 1: Build frontend to catch TypeScript errors**

```bash
cd /opt/l30 && docker-compose exec frontend npm run build
```

**Step 2: Rebuild containers**

```bash
cd /opt/l30 && docker-compose up -d --build frontend
```

**Step 3: Verify the page loads**

Navigate to `https://littleschitt.com/indie/author` and verify:
- Hero section renders
- "All Authors" section shows grid (may be empty if no verified authors)
- Search works
- Curated lists section shows (if any active lists exist)
- Links to `/indie/author/:slug` work
- "Become an Author" CTA links work

**Step 4: Verify existing routes still work**

- `/indie/author/register` still loads registration page
- `/indie/author/:slug` still loads individual profiles
- `/indie` still loads the catalog

**Step 5: Final commit if any fixes needed, then done**

---

## Summary

| Task | What | Files |
|------|------|-------|
| 1 | Model: `StaffAuthorList` + `StaffAuthorListItem` | `models/staff_author_list.py`, `models/__init__.py` |
| 2 | Endpoint: `GET /indie/authors/browse` | `api/v1/indie/catalog.py` |
| 3 | Router: staff CRUD + `GET /indie/author-lists` | `api/v1/indie/staff_author_lists.py`, `registry.py` |
| 4 | Frontend API: `browseIndieAuthors`, `getStaffAuthorLists` | `indie-api.ts` |
| 5 | Page: `IndieAuthorBrowsePage` | `pages/IndieAuthorBrowsePage.tsx` |
| 6 | Route: `/indie/author` → new page | `IndieRoutes.tsx` |
| 7 | Build + verify | — |
