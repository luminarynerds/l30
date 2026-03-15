# BookTok Indie Author Acquisition — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build the Patron Request Tool and Librarian Pitch Page to enable demand-side growth via BookTok indie authors.

**Architecture:** Two new systems — (1) a patron-facing request tool in MetisLib's backend with a white-label frontend page served by L30, and (2) a librarian-facing pitch/connect page on L30. MetisLib gets new tables and API endpoints for request tracking and a public library directory. L30 gets two new public pages (no auth required) and a backend proxy to MetisLib for request submission.

**Tech Stack:** FastAPI (MetisLib + L30 backends), PostgreSQL, React + Tailwind (L30 frontend), SendGrid (email notifications)

---

## Task 1: MetisLib — Library Directory Model & Migration

Add a `library_directory` table for ALL libraries (not just connected ones). This tracks libraries that patrons request books at, even if they haven't connected to MetisLib yet.

**Files:**
- Create: `/opt/metislib/backend/app/models/library_directory.py`
- Modify: `/opt/metislib/backend/app/models/__init__.py` (if exists, to import new model)

**Step 1: Create the model file**

```python
# /opt/metislib/backend/app/models/library_directory.py
from sqlalchemy import Column, Integer, String, Boolean, Text
from app.models.base import Base, TimestampMixin


class LibraryDirectoryEntry(Base, TimestampMixin):
    """All known libraries — connected or not.

    Connected libraries have a matching row in the `libraries` table.
    Unconnected libraries are added when patrons submit requests.
    """
    __tablename__ = "library_directory"

    id = Column(Integer, primary_key=True)
    name = Column(String(500), nullable=False)
    city = Column(String(255))
    state = Column(String(100))
    country = Column(String(100), default="US")
    website_url = Column(String(500))
    contact_email = Column(String(255))
    connected_library_id = Column(Integer, nullable=True)  # FK to libraries.id if connected
    is_connected = Column(Boolean, default=False, nullable=False)
    total_requests = Column(Integer, default=0, nullable=False)  # denormalized count
```

**Step 2: Run migration to create the table**

```bash
cd /opt/metislib && docker compose exec backend python -c "
from app.database import sync_engine
from app.models.base import Base
from app.models.library_directory import LibraryDirectoryEntry
Base.metadata.create_all(sync_engine, tables=[LibraryDirectoryEntry.__table__])
print('library_directory table created')
"
```

Expected: `library_directory table created`

**Step 3: Verify table exists**

```bash
cd /opt/metislib && docker compose exec database psql -U metislib -d metislib -c "\d library_directory"
```

Expected: Table columns displayed

**Step 4: Commit**

```bash
cd /opt/metislib && git add backend/app/models/library_directory.py
git commit -m "feat: add library_directory model for tracking all known libraries"
```

---

## Task 2: MetisLib — Patron Requests Model

Add a `patron_requests` table to track book requests from patrons at specific libraries.

**Files:**
- Create: `/opt/metislib/backend/app/models/patron_request.py`

**Step 1: Create the model file**

```python
# /opt/metislib/backend/app/models/patron_request.py
from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, func
from app.models.base import Base, TimestampMixin


class PatronRequest(Base, TimestampMixin):
    """A patron requesting a specific ebook at a specific library."""
    __tablename__ = "patron_requests"

    id = Column(Integer, primary_key=True)
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id"), nullable=False)
    library_directory_id = Column(Integer, ForeignKey("library_directory.id"), nullable=False)
    patron_email = Column(String(255), nullable=True)  # optional, for notification
    patron_name = Column(String(255), nullable=True)  # optional
    source = Column(String(50), default="web")  # web, booktok, link, etc.
    status = Column(String(50), default="pending")  # pending, notified, fulfilled
    notified_at = Column(DateTime, nullable=True)  # when library was emailed
```

**Step 2: Run migration**

```bash
cd /opt/metislib && docker compose exec backend python -c "
from app.database import sync_engine
from app.models.base import Base
from app.models.patron_request import PatronRequest
Base.metadata.create_all(sync_engine, tables=[PatronRequest.__table__])
print('patron_requests table created')
"
```

**Step 3: Verify**

```bash
cd /opt/metislib && docker compose exec database psql -U metislib -d metislib -c "\d patron_requests"
```

**Step 4: Commit**

```bash
cd /opt/metislib && git add backend/app/models/patron_request.py
git commit -m "feat: add patron_requests model for tracking book requests per library"
```

---

## Task 3: MetisLib — Request API Endpoints

Public endpoints (no API key required) for submitting and querying patron requests.

**Files:**
- Create: `/opt/metislib/backend/app/api/v1/requests.py`
- Modify: `/opt/metislib/backend/app/api/v1/__init__.py` (register router)

**Step 1: Create the requests router**

```python
# /opt/metislib/backend/app/api/v1/requests.py
"""Public patron request endpoints — no API key required."""
import logging
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional

from app.database import get_db
from app.models.patron_request import PatronRequest
from app.models.library_directory import LibraryDirectoryEntry
from app.models.ebook import IndieEbook

logger = logging.getLogger(__name__)
router = APIRouter()


class LibrarySearchResult(BaseModel):
    id: int
    name: str
    city: Optional[str] = None
    state: Optional[str] = None
    is_connected: bool


class PatronRequestCreate(BaseModel):
    ebook_id: int
    library_directory_id: int
    patron_email: Optional[EmailStr] = None
    patron_name: Optional[str] = None
    source: str = "web"


class PatronRequestResponse(BaseModel):
    success: bool
    message: str
    library_name: str
    is_connected: bool


class LibraryRequestStats(BaseModel):
    library_id: int
    library_name: str
    total_requests: int
    unique_titles_requested: int


@router.get("/libraries/search", response_model=list[LibrarySearchResult])
async def search_libraries(
    q: str,
    db: AsyncSession = Depends(get_db),
):
    """Search library directory by name. Public — no auth required."""
    if len(q) < 2:
        raise HTTPException(status_code=400, detail="Query must be at least 2 characters")
    result = await db.execute(
        select(LibraryDirectoryEntry)
        .where(LibraryDirectoryEntry.name.ilike(f"%{q}%"))
        .order_by(LibraryDirectoryEntry.is_connected.desc(), LibraryDirectoryEntry.name)
        .limit(20)
    )
    libraries = result.scalars().all()
    return [
        LibrarySearchResult(
            id=lib.id, name=lib.name, city=lib.city,
            state=lib.state, is_connected=lib.is_connected,
        )
        for lib in libraries
    ]


@router.post("/", response_model=PatronRequestResponse)
async def submit_request(
    data: PatronRequestCreate,
    db: AsyncSession = Depends(get_db),
):
    """Submit a patron request for a book at a library. Public — no auth required."""
    # Verify ebook exists and is approved
    ebook = await db.get(IndieEbook, data.ebook_id)
    if not ebook or ebook.submission_status.value != "approved":
        raise HTTPException(status_code=404, detail="Ebook not found")

    # Verify library exists in directory
    library = await db.get(LibraryDirectoryEntry, data.library_directory_id)
    if not library:
        raise HTTPException(status_code=404, detail="Library not found")

    # Create request
    request = PatronRequest(
        ebook_id=data.ebook_id,
        library_directory_id=data.library_directory_id,
        patron_email=data.patron_email,
        patron_name=data.patron_name,
        source=data.source,
    )
    db.add(request)

    # Increment denormalized count
    library.total_requests = (library.total_requests or 0) + 1

    await db.flush()

    logger.info(f"Patron request submitted: ebook={data.ebook_id} library={library.name}")

    if library.is_connected:
        message = f"Great news — {library.name} already has access to this title! Visit their website to get your ebook card."
    else:
        message = f"We've let {library.name} know you want this book. We'll notify you when it's available."

    return PatronRequestResponse(
        success=True,
        message=message,
        library_name=library.name,
        is_connected=library.is_connected,
    )


@router.get("/stats/{library_directory_id}", response_model=LibraryRequestStats)
async def get_library_request_stats(
    library_directory_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get request stats for a library. Used by librarian pitch page."""
    library = await db.get(LibraryDirectoryEntry, library_directory_id)
    if not library:
        raise HTTPException(status_code=404, detail="Library not found")

    unique_titles = await db.execute(
        select(func.count(func.distinct(PatronRequest.ebook_id)))
        .where(PatronRequest.library_directory_id == library_directory_id)
    )

    return LibraryRequestStats(
        library_id=library.id,
        library_name=library.name,
        total_requests=library.total_requests or 0,
        unique_titles_requested=unique_titles.scalar() or 0,
    )
```

**Step 2: Register the router in `/opt/metislib/backend/app/api/v1/__init__.py`**

Add this line after the existing imports and router registrations:

```python
from app.api.v1 import requests
api_router.include_router(requests.router, prefix="/requests", tags=["requests"])
```

**Step 3: Rebuild and test**

```bash
cd /opt/metislib && docker compose up -d --build backend
# Wait for healthy
sleep 5
# Test library search
curl -s http://localhost:8803/api/v1/requests/libraries/search?q=test | python3 -m json.tool
```

Expected: Empty list `[]` (no libraries in directory yet)

**Step 4: Commit**

```bash
cd /opt/metislib && git add backend/app/api/v1/requests.py backend/app/api/v1/__init__.py
git commit -m "feat: add public patron request API endpoints"
```

---

## Task 4: MetisLib — Seed Library Directory

Seed the library directory with some US public libraries so the autocomplete has data. Also add the 3 founding libraries as connected.

**Files:**
- Create: `/opt/metislib/backend/app/seeds/seed_library_directory.py`

**Step 1: Create seed script**

```python
# /opt/metislib/backend/app/seeds/seed_library_directory.py
"""Seed the library_directory table with known US public libraries."""
import asyncio
from app.database import AsyncSessionLocal
from app.models.library_directory import LibraryDirectoryEntry
from sqlalchemy import select


FOUNDING_LIBRARIES = [
    {"name": "Bébé Memorial Public Library", "city": "Schitt's Creek", "state": "ON", "country": "CA", "is_connected": True, "connected_library_id": 1},
    {"name": "Atlas Public Library", "city": "Demo City", "state": "NY", "country": "US", "is_connected": True, "connected_library_id": 2},
    {"name": "Library 2030", "city": "Demo City", "state": "CA", "country": "US", "is_connected": True, "connected_library_id": 3},
]

# A sample of real US public libraries for autocomplete
SAMPLE_LIBRARIES = [
    {"name": "New York Public Library", "city": "New York", "state": "NY"},
    {"name": "Los Angeles Public Library", "city": "Los Angeles", "state": "CA"},
    {"name": "Chicago Public Library", "city": "Chicago", "state": "IL"},
    {"name": "Houston Public Library", "city": "Houston", "state": "TX"},
    {"name": "Phoenix Public Library", "city": "Phoenix", "state": "AZ"},
    {"name": "Philadelphia Free Library", "city": "Philadelphia", "state": "PA"},
    {"name": "San Antonio Public Library", "city": "San Antonio", "state": "TX"},
    {"name": "San Diego Public Library", "city": "San Diego", "state": "CA"},
    {"name": "Dallas Public Library", "city": "Dallas", "state": "TX"},
    {"name": "Austin Public Library", "city": "Austin", "state": "TX"},
    {"name": "Denver Public Library", "city": "Denver", "state": "CO"},
    {"name": "Seattle Public Library", "city": "Seattle", "state": "WA"},
    {"name": "Portland Public Library", "city": "Portland", "state": "OR"},
    {"name": "Nashville Public Library", "city": "Nashville", "state": "TN"},
    {"name": "Miami-Dade Public Library", "city": "Miami", "state": "FL"},
    {"name": "Atlanta-Fulton Public Library", "city": "Atlanta", "state": "GA"},
    {"name": "Brooklyn Public Library", "city": "Brooklyn", "state": "NY"},
    {"name": "Queens Public Library", "city": "Queens", "state": "NY"},
    {"name": "Boston Public Library", "city": "Boston", "state": "MA"},
    {"name": "Detroit Public Library", "city": "Detroit", "state": "MI"},
    {"name": "Minneapolis Public Library", "city": "Minneapolis", "state": "MN"},
    {"name": "Cleveland Public Library", "city": "Cleveland", "state": "OH"},
    {"name": "St. Louis Public Library", "city": "St. Louis", "state": "MO"},
    {"name": "Pittsburgh Carnegie Library", "city": "Pittsburgh", "state": "PA"},
    {"name": "San Francisco Public Library", "city": "San Francisco", "state": "CA"},
    {"name": "Charlotte Mecklenburg Library", "city": "Charlotte", "state": "NC"},
    {"name": "Columbus Metropolitan Library", "city": "Columbus", "state": "OH"},
    {"name": "Indianapolis Public Library", "city": "Indianapolis", "state": "IN"},
    {"name": "Milwaukee Public Library", "city": "Milwaukee", "state": "WI"},
    {"name": "Kansas City Public Library", "city": "Kansas City", "state": "MO"},
]


async def seed():
    async with AsyncSessionLocal() as session:
        # Check if already seeded
        result = await session.execute(select(LibraryDirectoryEntry).limit(1))
        if result.scalar_one_or_none():
            print("Library directory already seeded, skipping")
            return

        for lib in FOUNDING_LIBRARIES:
            session.add(LibraryDirectoryEntry(**lib))

        for lib in SAMPLE_LIBRARIES:
            session.add(LibraryDirectoryEntry(
                name=lib["name"], city=lib["city"],
                state=lib["state"], country="US",
                is_connected=False,
            ))

        await session.commit()
        print(f"Seeded {len(FOUNDING_LIBRARIES)} founding + {len(SAMPLE_LIBRARIES)} sample libraries")


if __name__ == "__main__":
    asyncio.run(seed())
```

**Step 2: Run the seed**

```bash
cd /opt/metislib && docker compose exec backend python -m app.seeds.seed_library_directory
```

Expected: `Seeded 3 founding + 30 sample libraries`

**Step 3: Verify autocomplete works**

```bash
curl -s "http://localhost:8803/api/v1/requests/libraries/search?q=new+york" | python3 -m json.tool
```

Expected: `New York Public Library` in results

**Step 4: Commit**

```bash
cd /opt/metislib && git add backend/app/seeds/seed_library_directory.py
git commit -m "feat: seed library directory with founding + sample US libraries"
```

---

## Task 5: MetisLib — Library Notification Email Endpoint

Add an internal endpoint that triggers an email to a library when they receive requests. This will be called by a background task or manually by admin.

**Files:**
- Create: `/opt/metislib/backend/app/services/library_notify.py`

**Step 1: Create notification service**

Note: MetisLib doesn't currently have email infrastructure. For now, log the notification and store it. Email sending can be wired up later (via SendGrid or by proxying through L30's email service).

```python
# /opt/metislib/backend/app/services/library_notify.py
"""Notification service for library outreach."""
import logging
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.patron_request import PatronRequest
from app.models.library_directory import LibraryDirectoryEntry

logger = logging.getLogger(__name__)


async def get_libraries_needing_notification(
    db: AsyncSession, min_requests: int = 5
) -> list[dict]:
    """Find unconnected libraries with enough requests to warrant outreach."""
    result = await db.execute(
        select(
            LibraryDirectoryEntry.id,
            LibraryDirectoryEntry.name,
            LibraryDirectoryEntry.contact_email,
            LibraryDirectoryEntry.total_requests,
        )
        .where(
            LibraryDirectoryEntry.is_connected == False,
            LibraryDirectoryEntry.total_requests >= min_requests,
            LibraryDirectoryEntry.contact_email.isnot(None),
        )
    )
    return [
        {"id": row[0], "name": row[1], "email": row[2], "requests": row[3]}
        for row in result.all()
    ]


async def log_notification(db: AsyncSession, library_directory_id: int):
    """Mark requests as notified for a library."""
    from sqlalchemy import update
    from datetime import datetime

    await db.execute(
        update(PatronRequest)
        .where(
            PatronRequest.library_directory_id == library_directory_id,
            PatronRequest.status == "pending",
        )
        .values(status="notified", notified_at=datetime.utcnow())
    )
    logger.info(f"Marked requests as notified for library_directory_id={library_directory_id}")
```

**Step 2: Commit**

```bash
cd /opt/metislib && git add backend/app/services/library_notify.py
git commit -m "feat: add library notification service for outreach tracking"
```

---

## Task 6: L30 Backend — MetisLib Request Proxy

L30's backend proxies the request endpoints from MetisLib so the frontend doesn't talk to MetisLib directly.

**Files:**
- Create: `/opt/l30/backend/app/api/v1/patron_requests.py`
- Modify: `/opt/l30/backend/app/main.py` (register router)

**Step 1: Create the proxy router**

```python
# /opt/l30/backend/app/api/v1/patron_requests.py
"""Proxy patron request endpoints to MetisLib. Public — no auth required."""
import logging
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, EmailStr
from typing import Optional

from ...services.metislib_client import get_metislib_client

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/patron-requests", tags=["patron-requests"])


class LibrarySearchResult(BaseModel):
    id: int
    name: str
    city: Optional[str] = None
    state: Optional[str] = None
    is_connected: bool


class PatronRequestCreate(BaseModel):
    ebook_id: int
    library_directory_id: int
    patron_email: Optional[EmailStr] = None
    patron_name: Optional[str] = None
    source: str = "web"


class PatronRequestResponse(BaseModel):
    success: bool
    message: str
    library_name: str
    is_connected: bool


@router.get("/libraries/search", response_model=list[LibrarySearchResult])
async def search_libraries(q: str = Query(min_length=2)):
    """Search libraries for autocomplete. Public — no auth."""
    client = get_metislib_client()
    try:
        response = await client._request("GET", f"/requests/libraries/search?q={q}")
        return response
    except Exception as e:
        logger.error(f"Library search failed: {e}")
        raise HTTPException(status_code=502, detail="Library search unavailable")


@router.post("/", response_model=PatronRequestResponse)
async def submit_patron_request(data: PatronRequestCreate):
    """Submit a book request at a library. Public — no auth."""
    client = get_metislib_client()
    try:
        response = await client._request("POST", "/requests/", json_body=data.model_dump())
        return response
    except Exception as e:
        logger.error(f"Request submission failed: {e}")
        raise HTTPException(status_code=502, detail="Request submission unavailable")


@router.get("/stats/{library_directory_id}")
async def get_request_stats(library_directory_id: int):
    """Get request stats for a library. Used by pitch page."""
    client = get_metislib_client()
    try:
        response = await client._request("GET", f"/requests/stats/{library_directory_id}")
        return response
    except Exception as e:
        logger.error(f"Stats fetch failed: {e}")
        raise HTTPException(status_code=502, detail="Stats unavailable")
```

**Step 2: Register the router in main.py**

Find where other routers are included in `/opt/l30/backend/app/main.py` and add:

```python
from app.api.v1.patron_requests import router as patron_requests_router
app.include_router(patron_requests_router, prefix="/api/v1")
```

**Step 3: Rebuild and test**

```bash
cd /opt/l30 && docker compose up -d --build backend
sleep 5
curl -s "http://localhost:8081/api/v1/patron-requests/libraries/search?q=new+york" | python3 -m json.tool
```

Expected: Library search results proxied from MetisLib

**Step 4: Commit**

```bash
cd /opt/l30 && git add backend/app/api/v1/patron_requests.py
git commit -m "feat: add patron request proxy endpoints to L30 backend"
```

---

## Task 7: L30 Frontend — Request Page (White-Label)

A public page at `/request/:slug` where BookTok authors can link their audience. Clean, minimal, no library branding — just a simple "request this book at your library" form.

**Files:**
- Create: `/opt/l30/frontend/src/pages/BookRequestPage.tsx`
- Create: `/opt/l30/frontend/src/api/domains/patron-requests-api.ts`
- Modify: `/opt/l30/frontend/src/routes/public.tsx` (add route)

**Step 1: Create the API module**

```typescript
// /opt/l30/frontend/src/api/domains/patron-requests-api.ts
const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';

export interface LibrarySearchResult {
  id: number;
  name: string;
  city: string | null;
  state: string | null;
  is_connected: boolean;
}

export interface PatronRequestResponse {
  success: boolean;
  message: string;
  library_name: string;
  is_connected: boolean;
}

export const patronRequestsApi = {
  searchLibraries: async (query: string): Promise<LibrarySearchResult[]> => {
    const res = await fetch(`${API_BASE}/patron-requests/libraries/search?q=${encodeURIComponent(query)}`);
    if (!res.ok) throw new Error('Search failed');
    return res.json();
  },

  submitRequest: async (data: {
    ebook_id: number;
    library_directory_id: number;
    patron_email?: string;
    patron_name?: string;
    source?: string;
  }): Promise<PatronRequestResponse> => {
    const res = await fetch(`${API_BASE}/patron-requests/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Request failed');
    return res.json();
  },
};
```

**Step 2: Create the BookRequestPage component**

```tsx
// /opt/l30/frontend/src/pages/BookRequestPage.tsx
import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { BookOpen, Search, CheckCircle, Library } from 'lucide-react';
import { patronRequestsApi, LibrarySearchResult } from '../api/domains/patron-requests-api';

export default function BookRequestPage() {
  const { ebookId } = useParams<{ ebookId: string }>();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LibrarySearchResult[]>([]);
  const [selected, setSelected] = useState<LibrarySearchResult | null>(null);
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [response, setResponse] = useState<{ message: string; is_connected: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);

  // Debounced library search
  useEffect(() => {
    if (query.length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const libs = await patronRequestsApi.searchLibraries(query);
        setResults(libs);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSubmit = useCallback(async () => {
    if (!selected || !ebookId) return;
    setLoading(true);
    try {
      const res = await patronRequestsApi.submitRequest({
        ebook_id: parseInt(ebookId),
        library_directory_id: selected.id,
        patron_email: email || undefined,
        source: 'booktok',
      });
      setResponse({ message: res.message, is_connected: res.is_connected });
      setSubmitted(true);
    } catch {
      setResponse({ message: 'Something went wrong. Please try again.', is_connected: false });
    } finally {
      setLoading(false);
    }
  }, [selected, ebookId, email]);

  if (submitted && response) {
    return (
      <div className="min-h-screen bg-cream-50 dark:bg-earth-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-earth-900 rounded-2xl shadow-soft-md p-8 text-center">
          <CheckCircle className="w-16 h-16 mx-auto mb-4 text-sage-600" />
          <h2 className="text-2xl font-serif font-bold text-earth-900 dark:text-earth-50 mb-3">
            {response.is_connected ? 'Available Now!' : 'Request Sent!'}
          </h2>
          <p className="text-earth-600 dark:text-earth-300 leading-relaxed">
            {response.message}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-50 dark:bg-earth-950 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white dark:bg-earth-900 rounded-2xl shadow-soft-md p-8">
        <div className="text-center mb-8">
          <BookOpen className="w-12 h-12 mx-auto mb-3 text-amber-600" />
          <h1 className="text-2xl font-serif font-bold text-earth-900 dark:text-earth-50 mb-2">
            Request This Book at Your Library
          </h1>
          <p className="text-earth-500 dark:text-earth-400 text-sm">
            Find your library and let them know you want this title.
          </p>
        </div>

        {/* Library search */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
            Your Library
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-earth-400" />
            <input
              type="text"
              value={selected ? selected.name : query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelected(null);
              }}
              placeholder="Search by library name..."
              className="w-full pl-10 pr-4 py-2.5 border border-earth-200 dark:border-earth-700 rounded-lg
                bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-50
                focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
            />
          </div>

          {/* Dropdown results */}
          {results.length > 0 && !selected && (
            <ul className="mt-1 border border-earth-200 dark:border-earth-700 rounded-lg
              bg-white dark:bg-earth-800 max-h-48 overflow-y-auto">
              {results.map((lib) => (
                <li key={lib.id}>
                  <button
                    onClick={() => {
                      setSelected(lib);
                      setResults([]);
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-cream-50 dark:hover:bg-earth-700
                      flex items-center justify-between"
                  >
                    <div>
                      <span className="text-earth-900 dark:text-earth-50 font-medium">{lib.name}</span>
                      {lib.city && lib.state && (
                        <span className="text-earth-500 dark:text-earth-400 text-sm ml-2">
                          {lib.city}, {lib.state}
                        </span>
                      )}
                    </div>
                    {lib.is_connected && (
                      <span className="text-xs bg-sage-100 dark:bg-sage-900 text-sage-700 dark:text-sage-300
                        px-2 py-0.5 rounded-full">
                        Available
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {searching && (
            <p className="mt-2 text-sm text-earth-400">Searching...</p>
          )}
        </div>

        {/* Email (optional) */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
            Your Email <span className="text-earth-400 font-normal">(optional)</span>
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Get notified when available"
            className="w-full px-4 py-2.5 border border-earth-200 dark:border-earth-700 rounded-lg
              bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-50
              focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
          />
        </div>

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={!selected || loading}
          className="w-full py-3 bg-amber-600 hover:bg-amber-700 disabled:bg-earth-300
            dark:disabled:bg-earth-700 text-white font-medium rounded-lg
            motion-safe:transition-colors disabled:cursor-not-allowed"
        >
          {loading ? 'Sending...' : 'Request This Book'}
        </button>

        <p className="mt-4 text-xs text-earth-400 dark:text-earth-500 text-center">
          Don't see your library? It takes 10 seconds to add it.
        </p>
      </div>
    </div>
  );
}
```

**Step 3: Add the route in `/opt/l30/frontend/src/routes/public.tsx`**

Add to the public layout routes (no auth required):

```tsx
<Route path="request/:ebookId" element={<BookRequestPage />} />
```

Import at the top with lazy loading:

```tsx
const BookRequestPage = lazy(() => import('../pages/BookRequestPage'));
```

**Step 4: Build and verify**

```bash
cd /opt/l30 && docker compose up -d --build frontend
```

Navigate to `https://librarians.cloud/request/1` — should show the request form.

**Step 5: Commit**

```bash
cd /opt/l30 && git add frontend/src/pages/BookRequestPage.tsx frontend/src/api/domains/patron-requests-api.ts frontend/src/routes/public.tsx
git commit -m "feat: add public book request page for BookTok author links"
```

---

## Task 8: L30 Frontend — Librarian Connect Page

A page at `/connect` for librarians. Shows request stats, catalog info, and a setup guide. Public but targeted at librarians who clicked through from a notification email.

**Files:**
- Create: `/opt/l30/frontend/src/pages/LibrarianConnectPage.tsx`
- Modify: `/opt/l30/frontend/src/routes/public.tsx` (add route)

**Step 1: Create the LibrarianConnectPage component**

```tsx
// /opt/l30/frontend/src/pages/LibrarianConnectPage.tsx
import { BookOpen, Users, DollarSign, Clock, Shield, Mail } from 'lucide-react';

export default function LibrarianConnectPage() {
  return (
    <div className="min-h-screen bg-cream-50 dark:bg-earth-950">
      {/* Hero */}
      <section className="py-20 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-earth-900 dark:text-earth-50 mb-6">
            Your Patrons Want Indie Ebooks
          </h1>
          <p className="text-xl text-earth-600 dark:text-earth-300 mb-8 leading-relaxed">
            Patrons are requesting indie titles at your library. Connect to our shared
            lending platform and start fulfilling those requests today.
          </p>
          <a
            href="mailto:connect@librarians.cloud?subject=Library%20Connection%20Inquiry"
            className="inline-flex items-center gap-2 px-8 py-4 bg-amber-600 hover:bg-amber-700
              text-white font-medium rounded-lg text-lg motion-safe:transition-colors"
          >
            <Mail className="w-5 h-5" />
            Get Connected
          </a>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16 px-4 bg-white dark:bg-earth-900">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-serif font-bold text-earth-900 dark:text-earth-50 mb-12 text-center">
            How It Works
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-14 h-14 mx-auto mb-4 bg-amber-100 dark:bg-amber-900/30 rounded-xl
                flex items-center justify-center">
                <BookOpen className="w-7 h-7 text-amber-600" />
              </div>
              <h3 className="font-bold text-earth-900 dark:text-earth-50 mb-2">Browse & Buy Copies</h3>
              <p className="text-earth-600 dark:text-earth-400 text-sm">
                Browse the indie catalog. Buy copies at $10 each — the full amount goes
                directly to the author. One copy = one concurrent user.
              </p>
            </div>
            <div className="text-center">
              <div className="w-14 h-14 mx-auto mb-4 bg-sage-100 dark:bg-sage-900/30 rounded-xl
                flex items-center justify-center">
                <Users className="w-7 h-7 text-sage-600" />
              </div>
              <h3 className="font-bold text-earth-900 dark:text-earth-50 mb-2">Patrons Borrow</h3>
              <p className="text-earth-600 dark:text-earth-400 text-sm">
                Patrons borrow through your library's website. They see your brand, never ours.
                Ebook cards can be funded by your Friends group or Foundation.
              </p>
            </div>
            <div className="text-center">
              <div className="w-14 h-14 mx-auto mb-4 bg-earth-100 dark:bg-earth-800 rounded-xl
                flex items-center justify-center">
                <Shield className="w-7 h-7 text-earth-600" />
              </div>
              <h3 className="font-bold text-earth-900 dark:text-earth-50 mb-2">Own It Forever</h3>
              <p className="text-earth-600 dark:text-earth-400 text-sm">
                Licenses are perpetual. No expirations, no re-purchasing. Your copies are yours
                forever — transferable to another 501(c)(3) if needed.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-16 px-4">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-serif font-bold text-earth-900 dark:text-earth-50 mb-8 text-center">
            Simple, Transparent Pricing
          </h2>
          <div className="bg-white dark:bg-earth-900 rounded-2xl shadow-soft-md p-8">
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <DollarSign className="w-6 h-6 text-amber-600 mt-1 shrink-0" />
                <div>
                  <h3 className="font-bold text-earth-900 dark:text-earth-50">$10 per copy</h3>
                  <p className="text-earth-600 dark:text-earth-400 text-sm">
                    Flat rate. Goes directly to the author (minus payment processing).
                    Buy as many copies as you need for concurrent lending.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <Clock className="w-6 h-6 text-sage-600 mt-1 shrink-0" />
                <div>
                  <h3 className="font-bold text-earth-900 dark:text-earth-50">Free to connect</h3>
                  <p className="text-earth-600 dark:text-earth-400 text-sm">
                    Open access titles (Project Gutenberg, Standard Ebooks) are free immediately.
                    No platform fees to get started — browse the full catalog at no cost.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4 bg-earth-900 dark:bg-earth-950">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-serif font-bold text-white mb-4">
            Ready to Connect?
          </h2>
          <p className="text-earth-300 mb-8">
            Setup takes about 15 minutes. We'll walk you through everything.
          </p>
          <a
            href="mailto:connect@librarians.cloud?subject=Library%20Connection%20Inquiry"
            className="inline-flex items-center gap-2 px-8 py-4 bg-amber-600 hover:bg-amber-700
              text-white font-medium rounded-lg text-lg motion-safe:transition-colors"
          >
            <Mail className="w-5 h-5" />
            Email Us to Get Started
          </a>
        </div>
      </section>
    </div>
  );
}
```

**Step 2: Add the route in `/opt/l30/frontend/src/routes/public.tsx`**

```tsx
<Route path="connect" element={<LibrarianConnectPage />} />
```

Import with lazy loading:

```tsx
const LibrarianConnectPage = lazy(() => import('../pages/LibrarianConnectPage'));
```

**Step 3: Build and verify**

```bash
cd /opt/l30 && docker compose up -d --build frontend
```

Navigate to `https://librarians.cloud/connect` — should show the pitch page.

**Step 4: Commit**

```bash
cd /opt/l30 && git add frontend/src/pages/LibrarianConnectPage.tsx frontend/src/routes/public.tsx
git commit -m "feat: add librarian connect/pitch page for library outreach"
```

---

## Task 9: MetisLib — Add Library Self-Registration Endpoint

So librarians who visit the pitch page can add their library to the directory (not connecting — just registering interest so requests can be tracked).

**Files:**
- Modify: `/opt/metislib/backend/app/api/v1/requests.py`

**Step 1: Add the endpoint**

Add to the existing `requests.py` router:

```python
class LibraryDirectoryAdd(BaseModel):
    name: str
    city: Optional[str] = None
    state: Optional[str] = None
    contact_email: Optional[EmailStr] = None
    website_url: Optional[str] = None


class LibraryDirectoryAddResponse(BaseModel):
    id: int
    name: str
    message: str


@router.post("/libraries/add", response_model=LibraryDirectoryAddResponse)
async def add_library_to_directory(
    data: LibraryDirectoryAdd,
    db: AsyncSession = Depends(get_db),
):
    """Add a library to the directory. Public — for patrons whose library isn't listed."""
    # Check for duplicate by name (case-insensitive)
    existing = await db.execute(
        select(LibraryDirectoryEntry)
        .where(func.lower(LibraryDirectoryEntry.name) == data.name.lower())
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Library already in directory")

    library = LibraryDirectoryEntry(
        name=data.name,
        city=data.city,
        state=data.state,
        contact_email=data.contact_email,
        website_url=data.website_url,
        is_connected=False,
    )
    db.add(library)
    await db.flush()
    await db.refresh(library)

    logger.info(f"Library added to directory: {library.name} (id={library.id})")

    return LibraryDirectoryAddResponse(
        id=library.id,
        name=library.name,
        message=f"{library.name} has been added. You can now submit requests for this library.",
    )
```

**Step 2: Rebuild MetisLib**

```bash
cd /opt/metislib && docker compose up -d --build backend
sleep 5
curl -s -X POST http://localhost:8803/api/v1/requests/libraries/add \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Library","city":"Testville","state":"TX"}' | python3 -m json.tool
```

Expected: `{"id": ..., "name": "Test Library", "message": "..."}`

**Step 3: Commit**

```bash
cd /opt/metislib && git add backend/app/api/v1/requests.py
git commit -m "feat: add public library self-registration to directory"
```

---

## Task 10: Wire Up L30 Proxy for Library Add

**Files:**
- Modify: `/opt/l30/backend/app/api/v1/patron_requests.py`

**Step 1: Add proxy endpoint**

Add to the existing `patron_requests.py`:

```python
class LibraryDirectoryAdd(BaseModel):
    name: str
    city: Optional[str] = None
    state: Optional[str] = None
    contact_email: Optional[EmailStr] = None


@router.post("/libraries/add")
async def add_library(data: LibraryDirectoryAdd):
    """Add a library to the directory. Public — no auth."""
    client = get_metislib_client()
    try:
        response = await client._request("POST", "/requests/libraries/add", json_body=data.model_dump())
        return response
    except Exception as e:
        logger.error(f"Library add failed: {e}")
        raise HTTPException(status_code=502, detail="Could not add library")
```

**Step 2: Rebuild L30 backend**

```bash
cd /opt/l30 && docker compose up -d --build backend
```

**Step 3: Commit**

```bash
cd /opt/l30 && git add backend/app/api/v1/patron_requests.py
git commit -m "feat: proxy library self-registration through L30 backend"
```

---

## Summary

| Task | What | Where | Status |
|------|------|-------|--------|
| 1 | Library Directory model | MetisLib | |
| 2 | Patron Requests model | MetisLib | |
| 3 | Request API endpoints | MetisLib | |
| 4 | Seed library directory | MetisLib | |
| 5 | Library notification service | MetisLib | |
| 6 | Request proxy endpoints | L30 backend | |
| 7 | Book Request page (white-label) | L30 frontend | |
| 8 | Librarian Connect page | L30 frontend | |
| 9 | Library self-registration endpoint | MetisLib | |
| 10 | Library add proxy | L30 backend | |

Tasks 1-5 are MetisLib-only. Tasks 6-8 are L30-only (after MetisLib tasks). Tasks 9-10 are a paired MetisLib + L30 addition.
