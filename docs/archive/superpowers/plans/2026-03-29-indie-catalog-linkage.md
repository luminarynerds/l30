# Indie Catalog Linkage & Demand Momentum Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Link indie ebooks to catalog items so holds and demand momentum badges work with real hold data.

**Architecture:** When an indie ebook is approved, auto-create a `CatalogItem` and set `indie_ebook.catalog_item_id`. Sync catalog item status on borrow/return. Fix `get_active_holds_count()` to query through the catalog item link. Add hold button to frontend.

**Tech Stack:** Python/FastAPI/SQLAlchemy (backend), React/TypeScript (frontend), PostgreSQL 16

**Design Spec:** `docs/superpowers/specs/2026-03-29-indie-catalog-linkage-design.md`

---

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `backend/app/services/indie_catalog_service.py` | Create | Catalog item creation for indie ebooks |
| `backend/app/services/buy_now_service.py` | Modify | Fix holds query to use catalog_item_id |
| `backend/app/services/indie_ebook_service.py` | Modify | Add catalog item status sync on borrow/return |
| `backend/app/api/v1/indie/review.py` | Modify | Hook catalog creation on approval |
| `backend/scripts/backfill_indie_catalog_items.py` | Create | One-time backfill for existing approved ebooks |
| `frontend/src/components/indie/EbookActionPanel.tsx` | Modify | Add Place Hold button |

---

### Task 1: Create Indie Catalog Service

**Files:**
- Create: `/opt/l30/backend/app/services/indie_catalog_service.py`

- [ ] **Step 1: Create the service file**

Create `/opt/l30/backend/app/services/indie_catalog_service.py`:

```python
"""Service for creating and syncing catalog items for indie ebooks."""
import logging
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.catalog import CatalogItem, ItemType, ItemStatus
from ..models.indie_author import IndieEbook, IndieAuthor

logger = logging.getLogger(__name__)


async def create_catalog_item_for_ebook(
    db: AsyncSession, ebook: IndieEbook, author: IndieAuthor
) -> CatalogItem:
    """Create a CatalogItem linked to an approved indie ebook.

    If the ebook already has a catalog_item_id, returns the existing item.
    """
    if ebook.catalog_item_id:
        existing = await db.get(CatalogItem, ebook.catalog_item_id)
        if existing:
            return existing

    catalog_item = CatalogItem(
        title=ebook.title,
        author=author.pen_name,
        item_type=ItemType.ebook,
        status=ItemStatus.available,
        isbn=ebook.isbn,
        cover_url=ebook.cover_url,
        description=ebook.description,
        subjects=ebook.subjects if isinstance(ebook.subjects, str) else None,
        publication_year=ebook.publication_year,
        page_count=ebook.page_count_estimate,
    )
    db.add(catalog_item)
    await db.flush()

    ebook.catalog_item_id = catalog_item.id
    await db.flush()

    logger.info(
        "Created catalog item %d for indie ebook %d (%s)",
        catalog_item.id, ebook.id, ebook.title,
    )
    return catalog_item


async def sync_catalog_item_status(
    db: AsyncSession, ebook: IndieEbook
) -> None:
    """Sync the linked catalog item's status based on ebook availability."""
    if not ebook.catalog_item_id:
        return

    catalog_item = await db.get(CatalogItem, ebook.catalog_item_id)
    if not catalog_item:
        return

    if ebook.available_copies <= 0:
        if catalog_item.status != ItemStatus.checked_out:
            catalog_item.status = ItemStatus.checked_out
    else:
        if catalog_item.status == ItemStatus.checked_out:
            catalog_item.status = ItemStatus.available


async def withdraw_catalog_item(
    db: AsyncSession, ebook: IndieEbook
) -> None:
    """Mark the linked catalog item as withdrawn when ebook is unpublished."""
    if not ebook.catalog_item_id:
        return

    catalog_item = await db.get(CatalogItem, ebook.catalog_item_id)
    if not catalog_item:
        return

    catalog_item.status = ItemStatus.withdrawn
    logger.info(
        "Withdrew catalog item %d for unpublished ebook %d",
        catalog_item.id, ebook.id,
    )
```

- [ ] **Step 2: Verify import works**

```bash
cd /opt/l30 && docker compose exec backend python -c "from app.services.indie_catalog_service import create_catalog_item_for_ebook; print('OK')"
```

Expected: `OK`

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add backend/app/services/indie_catalog_service.py
git commit -m "feat: add indie catalog service for ebook→catalog_item linking"
```

---

### Task 2: Fix get_active_holds_count to Use catalog_item_id

**Files:**
- Modify: `/opt/l30/backend/app/services/buy_now_service.py`

- [ ] **Step 1: Fix the holds count query**

In `/opt/l30/backend/app/services/buy_now_service.py`, replace the `get_active_holds_count` function (lines 51-60):

Current code:
```python
async def get_active_holds_count(db: AsyncSession, ebook_id: int) -> int:
    """Count active holds for an indie ebook."""
    from ..models.circulation import Hold
    result = await db.execute(
        select(func.count(Hold.id)).where(
            Hold.item_id == ebook_id,
            Hold.status.in_(["pending", "ready"]),
        )
    )
    return result.scalar() or 0
```

Replace with:
```python
async def get_active_holds_count(db: AsyncSession, ebook_id: int) -> int:
    """Count active holds for an indie ebook via its linked catalog item."""
    from ..models.circulation import Hold
    from ..models.indie_author import IndieEbook

    # Look up the ebook's catalog_item_id
    ebook_result = await db.execute(
        select(IndieEbook.catalog_item_id).where(IndieEbook.id == ebook_id)
    )
    catalog_item_id = ebook_result.scalar_one_or_none()
    if not catalog_item_id:
        return 0

    result = await db.execute(
        select(func.count(Hold.id)).where(
            Hold.item_id == catalog_item_id,
            Hold.status.in_(["pending", "ready"]),
        )
    )
    return result.scalar() or 0
```

- [ ] **Step 2: Verify backend starts**

```bash
cd /opt/l30 && docker compose restart backend && sleep 8 && docker compose logs backend --tail=3
```

Expected: `Application startup complete.`

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add backend/app/services/buy_now_service.py
git commit -m "fix: query holds via catalog_item_id for demand momentum"
```

---

### Task 3: Hook Catalog Creation on Ebook Approval

**Files:**
- Modify: `/opt/l30/backend/app/api/v1/indie/review.py`

- [ ] **Step 1: Add catalog item creation after approval**

In `/opt/l30/backend/app/api/v1/indie/review.py`, find the approval block (around lines 152-160 where `ebook.submission_status = EbookSubmissionStatus.APPROVED`).

After the trust level update block (after line 160), add:

```python
        # Create catalog item for the approved ebook
        from ....services.indie_catalog_service import create_catalog_item_for_ebook
        try:
            await create_catalog_item_for_ebook(db, ebook, ebook.author)
        except Exception as e:
            logger.error("Failed to create catalog item for ebook %d: %s", ebook.id, e)
```

Also check: if there's an unpublish endpoint in the same file or elsewhere that sets `submission_status = UNPUBLISHED`, add the withdraw call there:

```python
        from ....services.indie_catalog_service import withdraw_catalog_item
        await withdraw_catalog_item(db, ebook)
```

Search for unpublish logic in `review.py` or `submissions.py` and add it at the right place.

- [ ] **Step 2: Verify backend starts**

```bash
cd /opt/l30 && docker compose restart backend && sleep 8 && docker compose logs backend --tail=3
```

Expected: `Application startup complete.`

- [ ] **Step 3: Commit**

```bash
cd /opt/l30 && git add backend/app/api/v1/indie/review.py
git commit -m "feat: auto-create catalog item on indie ebook approval"
```

---

### Task 4: Sync Catalog Item Status on Borrow/Return

**Files:**
- Modify: `/opt/l30/backend/app/services/indie_ebook_service.py`

- [ ] **Step 1: Add sync call to borrow_ebook**

In `/opt/l30/backend/app/services/indie_ebook_service.py`, in the `borrow_ebook` method, after line 1050 (`ebook.current_borrows += 1`), add:

```python
        # Sync catalog item status
        from .indie_catalog_service import sync_catalog_item_status
        await sync_catalog_item_status(db, ebook)
```

- [ ] **Step 2: Add sync call to return_ebook**

In the `return_ebook` method, after line 1098 (`ebook.current_borrows = max(0, ebook.current_borrows - 1)`), add:

```python
        # Sync catalog item status
        from .indie_catalog_service import sync_catalog_item_status
        await sync_catalog_item_status(db, ebook)
```

- [ ] **Step 3: Verify backend starts**

```bash
cd /opt/l30 && docker compose restart backend && sleep 8 && docker compose logs backend --tail=3
```

Expected: `Application startup complete.`

- [ ] **Step 4: Commit**

```bash
cd /opt/l30 && git add backend/app/services/indie_ebook_service.py
git commit -m "feat: sync catalog item status on indie ebook borrow/return"
```

---

### Task 5: Backfill Script for Existing Approved Ebooks

**Files:**
- Create: `/opt/l30/backend/scripts/backfill_indie_catalog_items.py`

- [ ] **Step 1: Create the backfill script**

Create `/opt/l30/backend/scripts/backfill_indie_catalog_items.py`:

```python
"""One-time backfill: create catalog items for approved indie ebooks missing one."""
import asyncio
import logging
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from sqlalchemy import select, func, text
from sqlalchemy.orm import selectinload

from app.database import get_async_session
from app.models.indie_author import IndieEbook, IndieAuthor, EbookSubmissionStatus
from app.services.indie_catalog_service import create_catalog_item_for_ebook

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


async def backfill():
    async with get_async_session() as db:
        # Find approved ebooks without a catalog item
        result = await db.execute(
            select(IndieEbook)
            .options(selectinload(IndieEbook.author))
            .where(
                IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
                IndieEbook.catalog_item_id.is_(None),
            )
        )
        ebooks = result.scalars().all()

        if not ebooks:
            logger.info("No approved ebooks missing catalog items. Nothing to do.")
            return

        logger.info("Found %d approved ebooks without catalog items.", len(ebooks))

        created = 0
        for ebook in ebooks:
            try:
                await create_catalog_item_for_ebook(db, ebook, ebook.author)
                created += 1
            except Exception as e:
                logger.error("Failed for ebook %d (%s): %s", ebook.id, ebook.title, e)

        await db.commit()

        # Fix sequence
        await db.execute(
            text("SELECT setval('catalog_items_id_seq', (SELECT COALESCE(MAX(id), 1) FROM catalog_items))")
        )
        await db.commit()

        logger.info("Backfill complete: %d catalog items created.", created)


if __name__ == "__main__":
    asyncio.run(backfill())
```

- [ ] **Step 2: Run the backfill**

```bash
cd /opt/l30 && docker compose exec backend python scripts/backfill_indie_catalog_items.py
```

Expected: Log lines showing how many ebooks were backfilled.

- [ ] **Step 3: Verify linkage**

```bash
cd /opt/l30 && docker compose exec database sh -c "psql -U \$POSTGRES_USER -d \$POSTGRES_DB -c \"SELECT ie.id, ie.title, ie.catalog_item_id, ci.status FROM indie_ebooks ie LEFT JOIN catalog_items ci ON ie.catalog_item_id = ci.id WHERE ie.submission_status = 'approved' LIMIT 10;\""
```

Expected: All approved ebooks have a non-null `catalog_item_id` with status `available`.

- [ ] **Step 4: Commit**

```bash
cd /opt/l30 && git add backend/scripts/backfill_indie_catalog_items.py
git commit -m "feat: add backfill script for indie ebook catalog items"
```

---

### Task 6: Frontend — Place Hold Button

**Files:**
- Modify: `/opt/l30/frontend/src/components/indie/EbookActionPanel.tsx`

- [ ] **Step 1: Read the existing file**

Read `/opt/l30/frontend/src/components/indie/EbookActionPanel.tsx` to understand the full structure, imports, and how `book` props are typed.

- [ ] **Step 2: Add hold functionality**

The existing code (around lines 172-184) shows a "Join Waitlist" button when `!isAvailable`. Modify this section to add a "Place Hold" option when the ebook has a `catalog_item_id`.

Replace the waitlist button section with:

```tsx
) : book.catalog_item_id ? (
    <button
        onClick={() => holdMutation.mutate(book.catalog_item_id!)}
        disabled={holdMutation.isPending}
        className="w-full py-3 bg-lsc-orange text-white rounded-xl font-medium hover:bg-lsc-orange/90 disabled:opacity-50 flex items-center justify-center gap-2"
    >
        {holdMutation.isPending ? (
            <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
        ) : (
            <Clock className="w-5 h-5" />
        )}
        Place Hold
    </button>
) : (
    <button
        onClick={() => waitlistMutation.mutate(book.id)}
        disabled={waitlistMutation.isPending}
        className="w-full py-3 border-2 border-lsc-orange text-lsc-orange rounded-xl font-medium hover:bg-lsc-orange/10 disabled:opacity-50 flex items-center justify-center gap-2"
    >
        {waitlistMutation.isPending ? (
            <Clock className="w-5 h-5 motion-safe:animate-spin" />
        ) : (
            <Clock className="w-5 h-5" />
        )}
        {t('indieBookDetail.joinWaitlist')}
    </button>
```

Add a `holdMutation` using `useMutation` that calls the standard holds API:

```tsx
const holdMutation = useMutation({
    mutationFn: async (itemId: number) => {
        return fetchApi('/holds', {
            method: 'POST',
            token,
            body: { item_id: itemId },
        })
    },
    onSuccess: () => {
        toast.success('Hold placed successfully!')
        queryClient.invalidateQueries({ queryKey: ['indie-ebook', book.id] })
    },
    onError: (err: Error) => {
        toast.error(err.message || 'Failed to place hold')
    },
})
```

Make sure:
- `catalog_item_id` is included in the book type (check the TypeScript interface — it should already be there from the indie catalog integration work)
- Import `fetchApi` if not already imported
- The holds API endpoint path matches the existing holds endpoint (check `/opt/l30/frontend/src/api/` for holds API)

- [ ] **Step 3: Verify frontend builds**

```bash
cd /opt/l30 && docker compose exec frontend sh -c "cd /app && npx tsc --noEmit 2>&1" | tail -10
```

Or rebuild:
```bash
cd /opt/l30 && docker compose up -d --build frontend && sleep 5 && docker compose logs frontend --tail=5
```

- [ ] **Step 4: Commit**

```bash
cd /opt/l30 && git add frontend/src/components/indie/EbookActionPanel.tsx
git commit -m "feat: add Place Hold button for indie ebooks in catalog"
```

---

## Verification Checklist

After all tasks complete:

- [ ] **Backfill worked:** All approved indie ebooks have `catalog_item_id` set
- [ ] **Approval hook:** Create a new test indie ebook submission, approve it, verify catalog item created
- [ ] **Holds work:** Place a hold on an indie ebook through the holds API using its `catalog_item_id`
- [ ] **Demand momentum:** Check `/api/v1/indie/catalog` — ebooks with holds should show `demand_level != "none"`
- [ ] **Borrow/return sync:** Borrow an ebook, check catalog item status changes to `checked_out` when copies exhausted
- [ ] **Frontend:** Hold button appears on unavailable indie ebooks
