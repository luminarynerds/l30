# Tech Support Page Refresh + Bankruptcy Filing Feed

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Refresh the /tech page with database-backed content (replacing all hardcoded data) and add a CourtListener-powered bankruptcy filing feed to the legal services.

**Architecture:** Backend gets new SQLAlchemy models for tech support content + a CourtListener integration service that fetches recent bankruptcy filings via their free REST API and caches them in Redis. Frontend TechSupportPage keeps its existing tab structure but pulls real data from the API. A new `/legal/bankruptcy` page displays the feed. The /tech page links to legal services.

**Tech Stack:** FastAPI, SQLAlchemy (asyncpg), Redis (caching), httpx (CourtListener API), React/TypeScript/Tailwind (frontend)

---

## Context

### Current State
- `/opt/l30/backend/app/api/v1/tech_support.py` — 3 endpoints returning hardcoded Python dicts (no DB)
- `/opt/l30/frontend/src/pages/TechSupportPage.tsx` — Has its own layer of hardcoded fallbacks + stale dates
- Frontend uses `StandardPageLayout` + 3 tabs (Resources, Classes, Help) — this structure matches the rest of the site and stays
- Legal infrastructure already exists: models in `app/models/legal/`, API in `app/api/v1/legal/`, pages at `/legal`
- `httpx` already in backend dependencies
- Redis already running in Docker stack

### CourtListener API
- **Base URL:** `https://www.courtlistener.com/api/rest/v4/`
- **Auth:** `Authorization: Token <token>` — free account, 5,000 requests/hour
- **Bankruptcy dockets:** `GET /api/rest/v4/dockets/?court__jurisdiction=BK&order_by=-date_filed`
- **Bankruptcy info:** `GET /api/rest/v4/bankruptcy-information/` — chapter, trustee, dates
- **Courts list:** `GET /api/rest/v4/courts/?jurisdiction=BK` — all bankruptcy courts
- Links go to `https://www.courtlistener.com/docket/<id>/` — free for patrons, no paywall

### Key Files
- Backend endpoint: `/opt/l30/backend/app/api/v1/tech_support.py`
- Frontend page: `/opt/l30/frontend/src/pages/TechSupportPage.tsx`
- Frontend API client: `/opt/l30/frontend/src/api/tech-support-api.ts`
- Legal models: `/opt/l30/backend/app/models/legal/`
- Legal API: `/opt/l30/backend/app/api/v1/legal/`
- Legal routes (frontend): `/opt/l30/frontend/src/routes/legal.tsx`
- Seed runner: `/opt/l30/backend/scripts/run_all_seeds.py`
- Existing seed example: `/opt/l30/backend/scripts/seed_legal_resources.py`
- Database config: `/opt/l30/backend/app/core/database.py`
- Redis config: check `app/core/config.py` for `REDIS_URL`

---

## Task 1: Create Tech Support Database Models

**Files:**
- Create: `backend/app/models/tech_support.py`
- Modify: `backend/app/models/__init__.py` (add imports)

**Step 1: Create the models file**

```python
"""Tech support content models — classes, resources, and help options."""

from datetime import datetime
from enum import Enum

from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.sql import func

from ..core.database import Base
from .mixins import TimestampMixin


class TechResourceCategory(str, Enum):
    basics = "basics"
    internet = "internet"
    mobile = "mobile"
    safety = "safety"
    apps = "apps"
    printing = "printing"
    digital = "digital"
    services = "services"


class TechClassLevel(str, Enum):
    beginner = "beginner"
    intermediate = "intermediate"
    advanced = "advanced"


class TechHelpResource(TimestampMixin, Base):
    """A tech support learning resource (guide, video, worksheet, etc.)."""
    __tablename__ = "tech_help_resources"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(SQLEnum(TechResourceCategory), nullable=False)
    format = Column(String(50), nullable=False)  # "Self-paced guide", "Video + worksheet", etc.
    duration = Column(String(20))  # "20 min", "1 hour"
    href = Column(String(500))  # Internal or external link
    difficulty_level = Column(String(20), default="beginner")
    is_active = Column(Boolean, default=True)
    sort_order = Column(Integer, default=0)


class TechClass(TimestampMixin, Base):
    """An upcoming tech support class or workshop."""
    __tablename__ = "tech_classes"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    date = Column(DateTime, nullable=False)
    location = Column(String(100), nullable=False)
    level = Column(SQLEnum(TechClassLevel), nullable=False, default=TechClassLevel.beginner)
    instructor = Column(String(100))
    capacity = Column(Integer, default=15)
    enrolled = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)


class TechHelpOption(TimestampMixin, Base):
    """A way to get tech help (drop-in, appointment, hotline)."""
    __tablename__ = "tech_help_options"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    schedule = Column(String(200), nullable=False)
    location = Column(String(100))
    phone = Column(String(20))
    icon = Column(String(50))  # lucide icon name
    is_active = Column(Boolean, default=True)
    sort_order = Column(Integer, default=0)


class TechQuickLink(TimestampMixin, Base):
    """A quick access link grouped by section."""
    __tablename__ = "tech_quick_links"

    id = Column(Integer, primary_key=True, index=True)
    section_title = Column(String(100), nullable=False)  # "Internet & WiFi", "Devices", etc.
    section_icon = Column(String(50))  # lucide icon name
    name = Column(String(200), nullable=False)
    url = Column(String(500), nullable=False)
    sort_order = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)
```

**Step 2: Add imports to models `__init__.py`**

Find the existing imports in `backend/app/models/__init__.py` and add:

```python
from .tech_support import (
    TechHelpResource, TechClass, TechHelpOption, TechQuickLink,
    TechResourceCategory, TechClassLevel
)
```

**Step 3: Generate and run migration**

```bash
cd /opt/l30/backend
docker compose exec -T backend alembic revision --autogenerate -m "add tech support content tables"
docker compose exec -T backend alembic upgrade head
```

**Step 4: Verify tables exist**

```bash
docker compose exec -T database psql -U lsc_user -d lsc_library -c "\dt tech_*"
```

Expected: 4 tables — `tech_help_resources`, `tech_classes`, `tech_help_options`, `tech_quick_links`

**Step 5: Commit**

```bash
git add backend/app/models/tech_support.py backend/app/models/__init__.py backend/alembic/versions/*.py
git commit -m "feat: add tech support content database models"
```

---

## Task 2: Create Tech Support Seed Script

**Files:**
- Create: `backend/scripts/seed_tech_support.py`
- Modify: `backend/scripts/run_all_seeds.py` (add to seed list)

**Step 1: Create the seed script**

Pattern: follow `seed_legal_resources.py` structure — async, uses `AsyncSessionLocal`, checks for existing data before inserting.

```python
#!/usr/bin/env python3
"""
Seed script for Tech Support content.

Populates:
- Tech help resources (guides, videos, worksheets)
- Upcoming tech classes with realistic future dates
- Help options (drop-in, appointments, hotline)
- Quick access links by section
"""
import asyncio
import sys
from datetime import datetime, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import AsyncSessionLocal
from app.models.tech_support import (
    TechHelpResource, TechClass, TechHelpOption, TechQuickLink,
    TechResourceCategory, TechClassLevel
)


async def seed_tech_resources(db: AsyncSession):
    """Seed learning resources."""
    existing = await db.execute(select(TechHelpResource).limit(1))
    if existing.scalar_one_or_none():
        print("  Tech resources already seeded, skipping")
        return

    resources = [
        TechHelpResource(
            title="Computer Basics: Getting Started",
            description="Learn to use a mouse, keyboard, and navigate your desktop. Perfect for first-time computer users.",
            category=TechResourceCategory.basics,
            format="Self-paced guide",
            duration="20 min",
            href="/guides/computer-basics",
            difficulty_level="beginner",
            sort_order=1,
        ),
        TechHelpResource(
            title="Internet Safety Checklist",
            description="Simple steps to avoid scams, protect your passwords, and stay safe online.",
            category=TechResourceCategory.safety,
            format="Printable PDF",
            duration="10 min",
            href="/guides/scam-recognition",
            difficulty_level="beginner",
            sort_order=2,
        ),
        TechHelpResource(
            title="Email Essentials",
            description="Practice creating an email account, sending messages, and managing your inbox.",
            category=TechResourceCategory.internet,
            format="Interactive lesson",
            duration="30 min",
            href="/guides/email-account",
            difficulty_level="beginner",
            sort_order=3,
        ),
        TechHelpResource(
            title="Smartphone Basics for Android & iPhone",
            description="Get confident with app installs, settings, contacts, and photos on your phone.",
            category=TechResourceCategory.mobile,
            format="Video + worksheet",
            duration="25 min",
            href="/guides/smartphone-basics",
            difficulty_level="beginner",
            sort_order=4,
        ),
        TechHelpResource(
            title="Job Search with Library Computers",
            description="Use browser bookmarks, cloud storage, and job sites to manage your search from the library.",
            category=TechResourceCategory.apps,
            format="Step-by-step guide",
            duration="35 min",
            href="/guides/job-search",
            difficulty_level="beginner",
            sort_order=5,
        ),
        TechHelpResource(
            title="Printing & Scanning Help",
            description="Find instructions for wireless printing, scanning documents, and checking print jobs.",
            category=TechResourceCategory.printing,
            format="Quick reference",
            duration="15 min",
            href="/guides/printing",
            difficulty_level="beginner",
            sort_order=6,
        ),
        TechHelpResource(
            title="Video Calling Made Easy",
            description="Learn to use Zoom, FaceTime, and Google Meet for video calls with family and friends.",
            category=TechResourceCategory.internet,
            format="Video tutorial",
            duration="20 min",
            href="/guides/video-calling",
            difficulty_level="beginner",
            sort_order=7,
        ),
        TechHelpResource(
            title="Streaming Music & Audiobooks",
            description="Set up Spotify, YouTube Music, and Libby for free music and audiobooks with your library card.",
            category=TechResourceCategory.digital,
            format="Self-paced guide",
            duration="15 min",
            href="/guides/streaming",
            difficulty_level="beginner",
            sort_order=8,
        ),
    ]
    db.add_all(resources)
    await db.flush()
    print(f"  Seeded {len(resources)} tech resources")


async def seed_tech_classes(db: AsyncSession):
    """Seed upcoming classes with future dates."""
    existing = await db.execute(select(TechClass).limit(1))
    if existing.scalar_one_or_none():
        print("  Tech classes already seeded, skipping")
        return

    # Generate dates starting from next week
    now = datetime.now()
    next_monday = now + timedelta(days=(7 - now.weekday()))

    classes = [
        TechClass(
            title="Computer Basics for Beginners",
            description="Learn essential computer skills including mouse and keyboard use, file management, and basic internet navigation. No experience needed.",
            date=next_monday.replace(hour=14, minute=0),
            location="Main Meeting Room",
            level=TechClassLevel.beginner,
            instructor="Sarah Chen",
            capacity=12,
            enrolled=8,
        ),
        TechClass(
            title="Email & Internet Safety",
            description="Set up email accounts and learn to spot scams, phishing attempts, and suspicious links. Bring your questions.",
            date=(next_monday + timedelta(days=3)).replace(hour=15, minute=0),
            location="Computer Lab",
            level=TechClassLevel.beginner,
            instructor="Marcus Rivera",
            capacity=10,
            enrolled=6,
        ),
        TechClass(
            title="Smartphone Essentials",
            description="Master your iPhone or Android device. Learn about apps, settings, photos, and staying connected. Bring your phone.",
            date=(next_monday + timedelta(days=7)).replace(hour=10, minute=0),
            location="Main Meeting Room",
            level=TechClassLevel.beginner,
            instructor="Library Staff",
            capacity=15,
            enrolled=3,
        ),
        TechClass(
            title="Resume Building Workshop",
            description="Create or update your resume using Google Docs. We'll cover formatting, content tips, and how to save and share your resume online.",
            date=(next_monday + timedelta(days=10)).replace(hour=13, minute=0),
            location="Computer Lab",
            level=TechClassLevel.beginner,
            instructor="Marcus Rivera",
            capacity=10,
            enrolled=4,
        ),
        TechClass(
            title="Online Banking & Bill Pay",
            description="Learn to safely manage your money online. We'll cover setting up accounts, paying bills, and recognizing fraud.",
            date=(next_monday + timedelta(days=14)).replace(hour=14, minute=0),
            location="Main Meeting Room",
            level=TechClassLevel.intermediate,
            instructor="Sarah Chen",
            capacity=12,
            enrolled=2,
        ),
        TechClass(
            title="Video Calling for Beginners",
            description="Stay connected with family and friends using Zoom and FaceTime. We'll practice making calls together.",
            date=(next_monday + timedelta(days=17)).replace(hour=11, minute=0),
            location="Computer Lab",
            level=TechClassLevel.beginner,
            instructor="Library Staff",
            capacity=8,
            enrolled=1,
        ),
    ]
    db.add_all(classes)
    await db.flush()
    print(f"  Seeded {len(classes)} tech classes")


async def seed_tech_help_options(db: AsyncSession):
    """Seed help options."""
    existing = await db.execute(select(TechHelpOption).limit(1))
    if existing.scalar_one_or_none():
        print("  Tech help options already seeded, skipping")
        return

    options = [
        TechHelpOption(
            title="Drop-In Tech Help",
            description="Walk in without an appointment for quick tech questions. Our staff and volunteers are here to help with computers, phones, printing, and more.",
            schedule="Mon\u2013Fri 10 AM\u20135 PM, Sat 11 AM\u20133 PM",
            location="Computer Lab",
            icon="help-circle",
            sort_order=1,
        ),
        TechHelpOption(
            title="Tech Appointments",
            description="Book a one-on-one session for in-depth help. Great for learning new skills, setting up devices, or troubleshooting problems.",
            schedule="By appointment",
            location="Tech Help Desk",
            phone="(555) 555-0100",
            icon="calendar",
            sort_order=2,
        ),
        TechHelpOption(
            title="Tech Help Hotline",
            description="Call us with your tech questions. We can walk you through solutions over the phone.",
            schedule="Tue\u2013Thu 2\u20134 PM",
            phone="(555) 555-0101",
            icon="phone",
            sort_order=3,
        ),
    ]
    db.add_all(options)
    await db.flush()
    print(f"  Seeded {len(options)} tech help options")


async def seed_tech_quick_links(db: AsyncSession):
    """Seed quick access links."""
    existing = await db.execute(select(TechQuickLink).limit(1))
    if existing.scalar_one_or_none():
        print("  Tech quick links already seeded, skipping")
        return

    links = [
        # Internet & WiFi
        TechQuickLink(section_title="Internet & WiFi", section_icon="wifi", name="Connect to Library WiFi", url="/wifi", sort_order=1),
        TechQuickLink(section_title="Internet & WiFi", section_icon="wifi", name="WiFi Hotspot Lending", url="/catalog?q=hotspot", sort_order=2),
        TechQuickLink(section_title="Internet & WiFi", section_icon="wifi", name="Internet Safety Guide", url="/guides/scam-recognition", sort_order=3),
        # Devices
        TechQuickLink(section_title="Devices", section_icon="laptop", name="Phone Setup Help", url="/guides/smartphone-basics", sort_order=1),
        TechQuickLink(section_title="Devices", section_icon="laptop", name="Tablet & iPad Guide", url="/guides/tablet-basics", sort_order=2),
        TechQuickLink(section_title="Devices", section_icon="laptop", name="Laptop Basics", url="/guides/computer-basics", sort_order=3),
        # Learning
        TechQuickLink(section_title="Learning", section_icon="book-open", name="Free Online Courses", url="/databases?category=learning", sort_order=1),
        TechQuickLink(section_title="Learning", section_icon="book-open", name="LinkedIn Learning Access", url="/databases?q=linkedin", sort_order=2),
        TechQuickLink(section_title="Learning", section_icon="book-open", name="Job Search Resources", url="/guides/job-search", sort_order=3),
        # Printing & Scanning
        TechQuickLink(section_title="Printing & Scanning", section_icon="printer", name="Wireless Printing Setup", url="/guides/printing", sort_order=1),
        TechQuickLink(section_title="Printing & Scanning", section_icon="printer", name="Check Print Jobs", url="/print-jobs", sort_order=2),
        TechQuickLink(section_title="Printing & Scanning", section_icon="printer", name="Scan Documents", url="/guides/scanning", sort_order=3),
    ]
    db.add_all(links)
    await db.flush()
    print(f"  Seeded {len(links)} tech quick links")


async def main():
    print("Seeding Tech Support content...")
    async with AsyncSessionLocal() as db:
        async with db.begin():
            await seed_tech_resources(db)
            await seed_tech_classes(db)
            await seed_tech_help_options(db)
            await seed_tech_quick_links(db)
    print("Tech Support seeding complete!")


if __name__ == "__main__":
    asyncio.run(main())
```

**Step 2: Add to `run_all_seeds.py`**

Add this line to the `SEED_SCRIPTS` list in Phase 8 (Specialized Services):

```python
    ("seed_tech_support.py", "Tech support resources, classes, and help options"),
```

**Step 3: Run the seed script**

```bash
cd /opt/l30
docker compose exec -T backend python scripts/seed_tech_support.py
```

Expected output:
```
Seeding Tech Support content...
  Seeded 8 tech resources
  Seeded 6 tech classes
  Seeded 3 tech help options
  Seeded 12 tech quick links
Tech Support seeding complete!
```

**Step 4: Commit**

```bash
git add backend/scripts/seed_tech_support.py backend/scripts/run_all_seeds.py
git commit -m "feat: add tech support seed script with realistic content"
```

---

## Task 3: Wire Backend Endpoints to Database

**Files:**
- Modify: `backend/app/api/v1/tech_support.py`

**Step 1: Rewrite the endpoint file to query the database**

Replace the entire file with:

```python
"""Tech Support API — classes, resources, help options, quick links from database."""

from typing import List, Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db


router = APIRouter(prefix="/tech-support", tags=["tech-support"])


# ---------- Schemas ----------

class HelpOptionOut(BaseModel):
    id: int
    title: str
    description: str
    schedule: str
    location: Optional[str] = None
    phone: Optional[str] = None
    icon: Optional[str] = None

    model_config = {"from_attributes": True}


class TechResourceOut(BaseModel):
    id: int
    title: str
    description: str
    category: str
    format: str
    duration: Optional[str] = None
    href: Optional[str] = None
    difficulty_level: Optional[str] = None

    model_config = {"from_attributes": True}


class TechClassOut(BaseModel):
    id: int
    title: str
    description: str
    date: str  # Formatted for frontend
    time: str  # Formatted for frontend
    location: str
    level: str
    instructor: Optional[str] = None
    capacity: Optional[int] = None
    enrolled: int = 0

    model_config = {"from_attributes": True}


class QuickLinkOut(BaseModel):
    name: str
    url: str

    model_config = {"from_attributes": True}


class QuickAccessSectionOut(BaseModel):
    title: str
    icon: Optional[str] = None
    links: List[QuickLinkOut]


# ---------- Endpoints ----------

@router.get("/help-options", response_model=List[HelpOptionOut])
async def get_help_options(db: AsyncSession = Depends(get_db)):
    """Get available tech support help options."""
    from ...models.tech_support import TechHelpOption
    result = await db.execute(
        select(TechHelpOption)
        .where(TechHelpOption.is_active == True)
        .order_by(TechHelpOption.sort_order)
    )
    return result.scalars().all()


@router.get("/resources", response_model=List[TechResourceOut])
async def get_resources(category: Optional[str] = None, db: AsyncSession = Depends(get_db)):
    """Get tech support learning resources."""
    from ...models.tech_support import TechHelpResource
    query = select(TechHelpResource).where(TechHelpResource.is_active == True)
    if category:
        query = query.where(TechHelpResource.category == category)
    query = query.order_by(TechHelpResource.sort_order)
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/classes", response_model=List[TechClassOut])
async def get_classes(db: AsyncSession = Depends(get_db)):
    """Get upcoming tech support classes."""
    from ...models.tech_support import TechClass
    from datetime import datetime
    result = await db.execute(
        select(TechClass)
        .where(TechClass.is_active == True)
        .where(TechClass.date >= datetime.now())
        .order_by(TechClass.date)
    )
    classes = result.scalars().all()
    # Format date/time for frontend
    out = []
    for cls in classes:
        out.append(TechClassOut(
            id=cls.id,
            title=cls.title,
            description=cls.description,
            date=cls.date.strftime("%b %d, %Y"),
            time=cls.date.strftime("%-I:%M %p"),
            location=cls.location,
            level=cls.level.value,
            instructor=cls.instructor,
            capacity=cls.capacity,
            enrolled=cls.enrolled,
        ))
    return out


@router.get("/quick-links", response_model=List[QuickAccessSectionOut])
async def get_quick_links(db: AsyncSession = Depends(get_db)):
    """Get quick access links grouped by section."""
    from ...models.tech_support import TechQuickLink
    result = await db.execute(
        select(TechQuickLink)
        .where(TechQuickLink.is_active == True)
        .order_by(TechQuickLink.section_title, TechQuickLink.sort_order)
    )
    links = result.scalars().all()

    # Group by section
    sections: dict = {}
    for link in links:
        if link.section_title not in sections:
            sections[link.section_title] = {
                "title": link.section_title,
                "icon": link.section_icon,
                "links": [],
            }
        sections[link.section_title]["links"].append({
            "name": link.name,
            "url": link.url,
        })
    return list(sections.values())
```

**Step 2: Test the endpoints**

```bash
curl -s http://localhost:8081/api/v1/tech-support/resources | python3 -m json.tool | head -20
curl -s http://localhost:8081/api/v1/tech-support/classes | python3 -m json.tool | head -20
curl -s http://localhost:8081/api/v1/tech-support/help-options | python3 -m json.tool | head -20
curl -s http://localhost:8081/api/v1/tech-support/quick-links | python3 -m json.tool | head -20
```

Expected: JSON arrays with the seeded data.

**Step 3: Commit**

```bash
git add backend/app/api/v1/tech_support.py
git commit -m "feat: wire tech support endpoints to database (remove hardcoded data)"
```

---

## Task 4: Update Frontend API Client + Remove Hardcoded Fallbacks

**Files:**
- Modify: `frontend/src/api/tech-support-api.ts`
- Modify: `frontend/src/pages/TechSupportPage.tsx`

**Step 1: Update the API client to include the new quick-links endpoint**

Replace `frontend/src/api/tech-support-api.ts` with:

```typescript
import * as Sentry from "@sentry/browser"
import { fetchApi, isApiError } from '@/lib/api-client'

export interface TechClass {
  id?: number
  title: string
  date: string
  time: string
  location: string
  level: string
  description: string
  instructor?: string
  capacity?: number
  enrolled?: number
}

export interface QuickLink {
  name: string
  url: string
}

export interface QuickAccessSection {
  title: string
  icon?: string
  links: QuickLink[]
}

export interface TechHelpOption {
  id?: number
  title: string
  description: string
  schedule: string
  location?: string
  phone?: string
  icon?: string
}

export interface TechResource {
  id?: number
  title: string
  description: string
  category: string
  format: string
  duration?: string
  href?: string
  difficulty_level?: string
}

export async function getUpcomingClasses(): Promise<TechClass[]> {
  try {
    return await fetchApi<TechClass[]>('/tech-support/classes')
  } catch (error: unknown) {
    if (isApiError(error)) {
      Sentry.captureException(new Error(error.detail))
    }
    return []
  }
}

export async function getTechHelpOptions(): Promise<TechHelpOption[]> {
  try {
    return await fetchApi<TechHelpOption[]>('/tech-support/help-options')
  } catch (error: unknown) {
    if (isApiError(error)) {
      Sentry.captureException(new Error(error.detail))
    }
    return []
  }
}

export async function getQuickAccessSections(): Promise<QuickAccessSection[]> {
  try {
    return await fetchApi<QuickAccessSection[]>('/tech-support/quick-links')
  } catch (error: unknown) {
    if (isApiError(error)) {
      Sentry.captureException(new Error(error.detail))
    }
    return []
  }
}

export async function getTechResources(category?: string): Promise<TechResource[]> {
  try {
    const params = category ? `?category=${category}` : ''
    return await fetchApi<TechResource[]>(`/tech-support/resources${params}`)
  } catch (error: unknown) {
    if (isApiError(error)) {
      Sentry.captureException(new Error(error.detail))
    }
    return []
  }
}
```

**Step 2: Update TechSupportPage.tsx**

Key changes:
- Remove the local `techResourceCatalog` useMemo (lines 70-119) — fetch from API via `getTechResources()`
- Remove all hardcoded fallback defaults in the `useEffect` (lines 142-224) — if API returns empty, show empty states
- Remove the duplicate `QuickAccessSection` and `TechResource` interface declarations (lines 27-45) — use the ones from the API file
- Add `getTechResources` to the data fetch
- Update the resources tab to use API data instead of local array
- Keep the same tab structure, search, category filters, and visual layout

The page should import from the API:
```typescript
import {
  getUpcomingClasses, getTechHelpOptions, getQuickAccessSections, getTechResources,
  TechClass, TechHelpOption, QuickAccessSection, TechResource
} from '@/api/tech-support-api'
```

Remove from the component:
- The `techResourceCatalog` useMemo block
- All fallback arrays in the useEffect (the `classes.length > 0 ? classes : [...]` pattern)
- The duplicate interface declarations at the top

The useEffect becomes:
```typescript
useEffect(() => {
  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)
      const [classes, helpOptions, sections, resources] = await Promise.all([
        getUpcomingClasses(),
        getTechHelpOptions(),
        getQuickAccessSections(),
        getTechResources(),
      ])
      setUpcomingClasses(classes)
      setTechHelpOptions(helpOptions)
      setQuickAccessSections(sections)
      setTechResources(resources)
    } catch (err: unknown) {
      setError('We had trouble loading some tech support information. Please try refreshing the page.')
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)))
    } finally {
      setLoading(false)
    }
  }
  fetchData()
}, [])
```

Add a new state for resources:
```typescript
const [techResources, setTechResources] = useState<TechResource[]>([])
```

Update `filteredResources` to use `techResources` state instead of `techResourceCatalog`.

**Step 3: Verify the page loads in browser**

Navigate to `https://librarians.cloud/tech` and confirm:
- Quick access section shows 4 sections with real links (not `#`)
- Resources tab shows 8 resources from DB
- Classes tab shows future-dated classes
- Help tab shows 3 options
- Search and category filters still work

**Step 4: Commit**

```bash
git add frontend/src/api/tech-support-api.ts frontend/src/pages/TechSupportPage.tsx
git commit -m "feat: tech page pulls from database, remove all hardcoded fallbacks"
```

---

## Task 5: CourtListener Integration Service (Backend)

**Files:**
- Create: `backend/app/services/courtlistener_service.py`

**Step 1: Create the service**

This service fetches recent bankruptcy filings from CourtListener's API and caches results in Redis.

```python
"""CourtListener API integration for bankruptcy filing data.

Uses the free CourtListener REST API (https://www.courtlistener.com/help/api/rest/)
to fetch recent bankruptcy filings. Results cached in Redis for 1 hour.

API token stored in settings as COURTLISTENER_API_TOKEN.
Rate limit: 5,000 requests/hour (authenticated).
"""

import logging
from datetime import datetime, timedelta
from typing import Optional

import httpx
from pydantic import BaseModel

from ..core.config import get_settings

logger = logging.getLogger(__name__)

COURTLISTENER_BASE = "https://www.courtlistener.com/api/rest/v4"
CACHE_TTL = 3600  # 1 hour


class BankruptcyFiling(BaseModel):
    """A bankruptcy filing from CourtListener."""
    docket_id: int
    case_name: str
    docket_number: str
    date_filed: Optional[str] = None
    court_name: str
    court_id: str
    chapter: Optional[str] = None
    trustee: Optional[str] = None
    courtlistener_url: str


class BankruptcyCourt(BaseModel):
    """A bankruptcy court."""
    id: str
    short_name: str
    full_name: str
    url: str


class CourtListenerService:
    """Fetches bankruptcy data from CourtListener API."""

    def __init__(self):
        settings = get_settings()
        self.api_token = getattr(settings, 'courtlistener_api_token', None) or ""
        self.headers = {}
        if self.api_token:
            self.headers["Authorization"] = f"Token {self.api_token}"

    async def get_bankruptcy_courts(self) -> list[BankruptcyCourt]:
        """Fetch list of bankruptcy courts."""
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.get(
                    f"{COURTLISTENER_BASE}/courts/",
                    params={"jurisdiction": "FB", "page_size": 100},
                    headers=self.headers,
                )
                resp.raise_for_status()
                data = resp.json()

            courts = []
            for court in data.get("results", []):
                courts.append(BankruptcyCourt(
                    id=court["id"],
                    short_name=court.get("short_name", ""),
                    full_name=court.get("full_name", ""),
                    url=court.get("url", ""),
                ))
            return courts
        except Exception as e:
            logger.error(f"Failed to fetch bankruptcy courts: {e}")
            return []

    async def get_recent_filings(
        self,
        court_id: Optional[str] = None,
        days: int = 7,
        page_size: int = 20,
    ) -> list[BankruptcyFiling]:
        """Fetch recent bankruptcy filings.

        Args:
            court_id: Optional court code to filter (e.g., 'cacd' for Central District of California)
            days: Number of days back to search
            page_size: Results per page (max 20)
        """
        try:
            params: dict = {
                "court__jurisdiction": "FB",
                "order_by": "-date_filed",
                "page_size": min(page_size, 20),
            }
            if court_id:
                params["court"] = court_id

            since = (datetime.now() - timedelta(days=days)).strftime("%Y-%m-%d")
            params["date_filed__gte"] = since

            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.get(
                    f"{COURTLISTENER_BASE}/dockets/",
                    params=params,
                    headers=self.headers,
                )
                resp.raise_for_status()
                data = resp.json()

            filings = []
            for docket in data.get("results", []):
                filings.append(BankruptcyFiling(
                    docket_id=docket["id"],
                    case_name=docket.get("case_name", "Unknown"),
                    docket_number=docket.get("docket_number", ""),
                    date_filed=docket.get("date_filed"),
                    court_name=docket.get("court_citation_string", "") or docket.get("court", ""),
                    court_id=docket.get("court", ""),
                    courtlistener_url=f"https://www.courtlistener.com/docket/{docket['id']}/",
                ))
            return filings
        except Exception as e:
            logger.error(f"Failed to fetch bankruptcy filings: {e}")
            return []

    async def search_filings(
        self,
        query: str,
        court_id: Optional[str] = None,
        page_size: int = 20,
    ) -> list[BankruptcyFiling]:
        """Search bankruptcy filings by party/case name."""
        try:
            params: dict = {
                "court__jurisdiction": "FB",
                "q": query,
                "order_by": "-date_filed",
                "page_size": min(page_size, 20),
            }
            if court_id:
                params["court"] = court_id

            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.get(
                    f"{COURTLISTENER_BASE}/dockets/",
                    params=params,
                    headers=self.headers,
                )
                resp.raise_for_status()
                data = resp.json()

            filings = []
            for docket in data.get("results", []):
                filings.append(BankruptcyFiling(
                    docket_id=docket["id"],
                    case_name=docket.get("case_name", "Unknown"),
                    docket_number=docket.get("docket_number", ""),
                    date_filed=docket.get("date_filed"),
                    court_name=docket.get("court_citation_string", "") or docket.get("court", ""),
                    court_id=docket.get("court", ""),
                    courtlistener_url=f"https://www.courtlistener.com/docket/{docket['id']}/",
                ))
            return filings
        except Exception as e:
            logger.error(f"Failed to search bankruptcy filings: {e}")
            return []
```

**Step 2: Add the config setting**

In `backend/app/core/config.py`, add to the Settings class:

```python
courtlistener_api_token: str = ""
```

And in `/opt/l30/backend/.env` (or Docker env), add:

```
COURTLISTENER_API_TOKEN=
```

(Left blank for now — the service works without a token but with stricter rate limits. A free token can be obtained later from courtlistener.com.)

**Step 3: Commit**

```bash
git add backend/app/services/courtlistener_service.py backend/app/core/config.py
git commit -m "feat: add CourtListener integration service for bankruptcy filings"
```

---

## Task 6: Bankruptcy API Endpoints

**Files:**
- Create: `backend/app/api/v1/legal/bankruptcy.py`
- Modify: `backend/app/api/v1/legal/__init__.py` (register router)

**Step 1: Create the bankruptcy endpoint file**

```python
"""Bankruptcy filing search powered by CourtListener / RECAP."""

from typing import Optional
from fastapi import APIRouter, Query
from pydantic import BaseModel

from ....services.courtlistener_service import (
    CourtListenerService, BankruptcyFiling, BankruptcyCourt
)

router = APIRouter(prefix="/bankruptcy", tags=["legal-bankruptcy"])


class BankruptcyFilingOut(BaseModel):
    docket_id: int
    case_name: str
    docket_number: str
    date_filed: Optional[str] = None
    court_name: str
    court_id: str
    chapter: Optional[str] = None
    trustee: Optional[str] = None
    courtlistener_url: str


class BankruptcyCourtOut(BaseModel):
    id: str
    short_name: str
    full_name: str


class BankruptcySearchResponse(BaseModel):
    filings: list[BankruptcyFilingOut]
    source: str = "CourtListener / RECAP Archive"
    source_url: str = "https://www.courtlistener.com/recap/"


@router.get("/courts", response_model=list[BankruptcyCourtOut])
async def list_bankruptcy_courts():
    """List all federal bankruptcy courts."""
    service = CourtListenerService()
    courts = await service.get_bankruptcy_courts()
    return [BankruptcyCourtOut(id=c.id, short_name=c.short_name, full_name=c.full_name) for c in courts]


@router.get("/recent", response_model=BankruptcySearchResponse)
async def recent_filings(
    court_id: Optional[str] = Query(None, description="Court code, e.g. 'cacb' for Central District of California Bankruptcy"),
    days: int = Query(7, ge=1, le=30, description="Number of days back to search"),
):
    """Get recent bankruptcy filings, optionally filtered by court."""
    service = CourtListenerService()
    filings = await service.get_recent_filings(court_id=court_id, days=days)
    return BankruptcySearchResponse(filings=filings)


@router.get("/search", response_model=BankruptcySearchResponse)
async def search_filings(
    q: str = Query(..., min_length=2, description="Search by party name or case number"),
    court_id: Optional[str] = Query(None, description="Optional court code filter"),
):
    """Search bankruptcy filings by party name or case number."""
    service = CourtListenerService()
    filings = await service.search_filings(query=q, court_id=court_id)
    return BankruptcySearchResponse(filings=filings)
```

**Step 2: Register the router**

In `backend/app/api/v1/legal/__init__.py`, add:

```python
from .bankruptcy import router as bankruptcy_router
router.include_router(bankruptcy_router)
```

**Step 3: Test the endpoints**

```bash
curl -s "http://localhost:8081/api/v1/legal/bankruptcy/recent?days=7" | python3 -m json.tool | head -30
curl -s "http://localhost:8081/api/v1/legal/bankruptcy/search?q=smith" | python3 -m json.tool | head -30
curl -s "http://localhost:8081/api/v1/legal/bankruptcy/courts" | python3 -m json.tool | head -20
```

**Step 4: Commit**

```bash
git add backend/app/api/v1/legal/bankruptcy.py backend/app/api/v1/legal/__init__.py
git commit -m "feat: add bankruptcy filing search endpoints via CourtListener"
```

---

## Task 7: Redis Caching for CourtListener Responses

**Files:**
- Modify: `backend/app/services/courtlistener_service.py`

**Step 1: Find the existing Redis client pattern**

Check how other services use Redis in the codebase (likely `app/core/redis.py` or similar). Use the same pattern.

**Step 2: Add caching to `get_recent_filings` and `search_filings`**

Pattern:
```python
import json
from ..core.redis import get_redis  # or however Redis is accessed

# In get_recent_filings:
cache_key = f"cl:bankruptcy:recent:{court_id or 'all'}:{days}"
cached = await redis.get(cache_key)
if cached:
    return [BankruptcyFiling(**f) for f in json.loads(cached)]

# ... fetch from API ...

await redis.setex(cache_key, CACHE_TTL, json.dumps([f.model_dump() for f in filings]))
```

Cache TTL: 1 hour for recent filings, 30 minutes for search results.

**Step 3: Test cache behavior**

```bash
# First call — hits CourtListener
curl -s "http://localhost:8081/api/v1/legal/bankruptcy/recent?days=7" | python3 -m json.tool | head -5
# Second call — should be faster (cached)
time curl -s "http://localhost:8081/api/v1/legal/bankruptcy/recent?days=7" > /dev/null
```

**Step 4: Commit**

```bash
git add backend/app/services/courtlistener_service.py
git commit -m "feat: add Redis caching for CourtListener API responses"
```

---

## Task 8: Frontend Bankruptcy Filing Page

**Files:**
- Create: `frontend/src/pages/BankruptcyFilingsPage.tsx`
- Create: `frontend/src/api/domains/reference/bankruptcy-api.ts`
- Modify: `frontend/src/routes/legal.tsx` (add route)

**Step 1: Create the API client**

```typescript
import * as Sentry from "@sentry/browser"
import { fetchApi, isApiError } from '@/lib/api-client'

export interface BankruptcyFiling {
  docket_id: number
  case_name: string
  docket_number: string
  date_filed: string | null
  court_name: string
  court_id: string
  chapter: string | null
  trustee: string | null
  courtlistener_url: string
}

export interface BankruptcyCourt {
  id: string
  short_name: string
  full_name: string
}

export interface BankruptcySearchResponse {
  filings: BankruptcyFiling[]
  source: string
  source_url: string
}

export async function getRecentFilings(courtId?: string, days = 7): Promise<BankruptcySearchResponse> {
  try {
    const params = new URLSearchParams()
    if (courtId) params.set('court_id', courtId)
    params.set('days', String(days))
    return await fetchApi<BankruptcySearchResponse>(`/legal/bankruptcy/recent?${params}`)
  } catch (error: unknown) {
    if (isApiError(error)) Sentry.captureException(new Error(error.detail))
    return { filings: [], source: "CourtListener / RECAP Archive", source_url: "https://www.courtlistener.com/recap/" }
  }
}

export async function searchFilings(query: string, courtId?: string): Promise<BankruptcySearchResponse> {
  try {
    const params = new URLSearchParams({ q: query })
    if (courtId) params.set('court_id', courtId)
    return await fetchApi<BankruptcySearchResponse>(`/legal/bankruptcy/search?${params}`)
  } catch (error: unknown) {
    if (isApiError(error)) Sentry.captureException(new Error(error.detail))
    return { filings: [], source: "CourtListener / RECAP Archive", source_url: "https://www.courtlistener.com/recap/" }
  }
}

export async function getBankruptcyCourts(): Promise<BankruptcyCourt[]> {
  try {
    return await fetchApi<BankruptcyCourt[]>('/legal/bankruptcy/courts')
  } catch (error: unknown) {
    if (isApiError(error)) Sentry.captureException(new Error(error.detail))
    return []
  }
}
```

**Step 2: Create the page**

Build `BankruptcyFilingsPage.tsx` following the site's established patterns:
- `StandardPageLayout` wrapper with `Scale` (or `Landmark`) icon
- Search bar at top (search by name/case number)
- Court filter dropdown (populated from `/bankruptcy/courts`)
- Date range selector (7/14/30 days)
- Results displayed as cards matching the site's card pattern:
  - `bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700`
  - Case name as title, docket number, date filed, court, chapter
  - "View on CourtListener" link (opens new tab, free, no paywall)
- Attribution footer: "Data provided by CourtListener / RECAP Archive — a project of Free Law Project" with link to `https://free.law/recap/`
- Empty state when no results

**Step 3: Add the route**

In `frontend/src/routes/legal.tsx`, add:

```typescript
const BankruptcyFilingsPage = lazy(() => import('../pages/BankruptcyFilingsPage'))

// Inside the routes:
<Route path="bankruptcy" element={<BankruptcyFilingsPage />} />
```

This creates the page at `/legal/bankruptcy`.

**Step 4: Verify in browser**

Navigate to `https://librarians.cloud/legal/bankruptcy`:
- Page loads with court selector and search
- Recent filings display in cards
- "View on CourtListener" links work (opens free page, no paywall)
- Attribution visible

**Step 5: Commit**

```bash
git add frontend/src/pages/BankruptcyFilingsPage.tsx frontend/src/api/domains/reference/bankruptcy-api.ts frontend/src/routes/legal.tsx
git commit -m "feat: add bankruptcy filing search page with CourtListener integration"
```

---

## Task 9: Add Legal Services Link to /tech Page

**Files:**
- Modify: `frontend/src/pages/TechSupportPage.tsx`

**Step 1: Add a CTA card linking to legal services**

After the "Self-Service Tech Guides" CTA banner and before the Quick Access section, add a similar card linking to `/legal/bankruptcy`:

```tsx
{/* Legal Services CTA */}
<Link to="/legal/bankruptcy" className="block mb-8">
  <div className="bg-gradient-to-r from-sage-100/50 to-sage-50/30 dark:from-sage-900/20 dark:to-sage-800/10 border-2 border-sage-300/40 dark:border-sage-700/30 rounded-xl p-6 hover:border-sage-400/60 dark:hover:border-sage-600/50 transition-colors">
    <div className="flex items-start justify-between gap-4">
      <div>
        <h2 className="text-xl font-semibold text-lsc-dark dark:text-earth-50 mb-2">
          Bankruptcy Filing Search
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">
          Search recent federal bankruptcy filings for free. Powered by CourtListener and the RECAP Archive.
        </p>
        <div className="flex items-center gap-2 text-sage-700 dark:text-sage-400 font-medium">
          Search Filings
          <ArrowRight aria-hidden="true" className="w-4 h-4" />
        </div>
      </div>
      <div className="p-3 bg-sage-200/50 dark:bg-sage-800/30 rounded-xl flex-shrink-0">
        <Scale aria-hidden="true" className="w-6 h-6 text-sage-700 dark:text-sage-400" />
      </div>
    </div>
  </div>
</Link>
```

Add `Scale` to the lucide-react imports.

**Step 2: Also add a link in the LegalResourcesPage**

In the existing `/legal` page (LegalResourcesPage.tsx), add a card or link to `/legal/bankruptcy` in an appropriate section so it's discoverable from both pages.

**Step 3: Commit**

```bash
git add frontend/src/pages/TechSupportPage.tsx frontend/src/pages/LegalResourcesPage.tsx
git commit -m "feat: add bankruptcy filing search links to tech and legal pages"
```

---

## Task 10: Final Verification

**Step 1: Run backend container rebuild**

```bash
cd /opt/l30
docker compose up -d --build backend
```

**Step 2: Run the seed script**

```bash
docker compose exec -T backend python scripts/seed_tech_support.py
```

**Step 3: Verify all endpoints**

```bash
# Tech support endpoints
curl -s http://localhost:8081/api/v1/tech-support/resources | python3 -m json.tool | head -5
curl -s http://localhost:8081/api/v1/tech-support/classes | python3 -m json.tool | head -5
curl -s http://localhost:8081/api/v1/tech-support/help-options | python3 -m json.tool | head -5
curl -s http://localhost:8081/api/v1/tech-support/quick-links | python3 -m json.tool | head -5

# Bankruptcy endpoints
curl -s "http://localhost:8081/api/v1/legal/bankruptcy/recent" | python3 -m json.tool | head -10
curl -s "http://localhost:8081/api/v1/legal/bankruptcy/courts" | python3 -m json.tool | head -10
```

**Step 4: Verify frontend pages**

- `https://librarians.cloud/tech` — All data from DB, no stale dates, no `#` links
- `https://librarians.cloud/legal/bankruptcy` — Shows recent filings, search works
- Links between pages work

**Step 5: Frontend build check**

```bash
cd /opt/l30
docker compose exec -T frontend npx tsc --noEmit 2>&1 | head -20
```

(Note: frontend container may not have npx — if so, run locally or check build output.)

**Step 6: Commit any final adjustments**

```bash
git add -A
git commit -m "chore: final verification and cleanup for tech page refresh"
```

---

## Summary

| Task | What | Files |
|------|------|-------|
| 1 | DB models for tech content | `models/tech_support.py` |
| 2 | Seed script with real data | `scripts/seed_tech_support.py` |
| 3 | Wire endpoints to DB | `api/v1/tech_support.py` |
| 4 | Update frontend, remove hardcoded data | `TechSupportPage.tsx`, `tech-support-api.ts` |
| 5 | CourtListener service | `services/courtlistener_service.py` |
| 6 | Bankruptcy API endpoints | `api/v1/legal/bankruptcy.py` |
| 7 | Redis caching | `courtlistener_service.py` |
| 8 | Bankruptcy filing page | `BankruptcyFilingsPage.tsx` |
| 9 | Cross-link tech ↔ legal | `TechSupportPage.tsx`, `LegalResourcesPage.tsx` |
| 10 | Final verification | All |
