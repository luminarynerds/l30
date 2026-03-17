# Indie Ebook Procurement UI — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add an "Acquire Titles" tab to AdminIndieContentPage so library staff can browse, purchase, and manage indie ebook copy licenses through a procurement workflow that calls MetisLib order endpoints.

**Architecture:** L30 backend proxies order requests to MetisLib via the existing `MetisLibClient`. The frontend adds two tabs to the existing content page — one for browsing/purchasing, one for purchase history. MetisLib gets a PO number field on `IndieOrder` and a list/receipt endpoint. No real Stripe payments — the existing fallback auto-accepts orders when Stripe isn't configured.

**Tech Stack:** FastAPI (L30 + MetisLib backends), React/TypeScript/TanStack Query (L30 frontend), SQLAlchemy (MetisLib model change)

---

## Task 1: Add PO Number to MetisLib IndieOrder Model

**Files:**
- Modify: `/opt/metislib/backend/app/models/commerce.py:57-71`
- Modify: `/opt/metislib/backend/app/api/v1/orders.py:28-79`

**Step 1: Add `po_number` column to IndieOrder model**

In `/opt/metislib/backend/app/models/commerce.py`, add after line 66 (`stripe_payment_id`):

```python
    po_number = Column(String(50), nullable=True)
```

**Step 2: Add `po_number` to CreateOrderRequest and order creation**

In `/opt/metislib/backend/app/api/v1/orders.py`:

Update `CreateOrderRequest`:
```python
class CreateOrderRequest(BaseModel):
    ebook_id: int
    copies: int
    po_number: str | None = None
```

In `create_order`, add to the `IndieOrder(...)` constructor:
```python
    po_number=req.po_number,
```

And include in the response dict:
```python
    "po_number": order.po_number,
```

**Step 3: Add order list endpoint**

Add to `/opt/metislib/backend/app/api/v1/orders.py` after the confirm endpoint:

```python
@router.get("/history")
async def list_orders(
    page: int = 1,
    page_size: int = 20,
    library: Library = Depends(get_library),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy import func, desc
    from app.models.ebook import IndieEbook

    count_result = await db.execute(
        select(func.count(IndieOrder.id)).where(IndieOrder.library_id == library.id)
    )
    total = count_result.scalar() or 0

    result = await db.execute(
        select(IndieOrder)
        .where(IndieOrder.library_id == library.id)
        .order_by(desc(IndieOrder.created_at))
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    orders = result.scalars().all()

    items = []
    for order in orders:
        # Get ebook title
        ebook_result = await db.execute(
            select(IndieEbook.title, IndieEbook.author_id).where(IndieEbook.id == order.ebook_id)
        )
        ebook_row = ebook_result.first()

        items.append({
            "id": order.id,
            "order_number": order.order_number,
            "ebook_id": order.ebook_id,
            "title": ebook_row.title if ebook_row else "Unknown",
            "copies_purchased": order.copies_purchased,
            "amount": float(order.amount),
            "po_number": order.po_number,
            "status": order.status.value,
            "created_at": order.created_at.isoformat() if order.created_at else None,
        })

    return {"items": items, "total": total, "page": page, "pages": max(1, -(-total // page_size))}
```

**Step 4: Add column to live database**

```bash
cd /opt/metislib && docker compose exec -T metislib-database psql -U metislib -d metislib -c \
  "ALTER TABLE indie_orders ADD COLUMN IF NOT EXISTS po_number VARCHAR(50);"
```

**Step 5: Rebuild MetisLib backend**

```bash
cd /opt/metislib && docker compose build metislib-backend && docker compose up -d metislib-backend
```

**Step 6: Verify**

```bash
curl -s http://localhost:8803/api/v1/orders/history \
  -H "Authorization: Bearer ml_l30_2026_founding" \
  -H "X-Library-Id: 3" | python3 -m json.tool
```

Expected: `{"items": [...], "total": ..., "page": 1, "pages": 1}`

**Step 7: Commit (MetisLib)**

```bash
cd /opt/metislib && git add -A && git commit -m "feat: add PO number to orders and order history endpoint"
```

---

## Task 2: Add Order Proxy Methods to L30 MetisLibClient

**Files:**
- Modify: `/opt/l30/backend/app/services/metislib_client.py:207-260`

**Step 1: Add order methods to MetisLibClient**

Add after the `# ---- Holds ----` section (before `# ---- Analytics ----`):

```python
    # ---- Orders (Staff Procurement) ----

    async def create_order(self, ebook_id: int, copies: int, po_number: str | None = None) -> dict:
        body = {"ebook_id": ebook_id, "copies": copies}
        if po_number:
            body["po_number"] = po_number
        return await self._request("POST", "/orders/create", json_body=body)

    async def confirm_order(self, order_number: str) -> dict:
        return await self._request(
            "POST", "/orders/confirm",
            json_body={"order_number": order_number, "stripe_payment_id": "pending_stripe_integration"},
        )

    async def get_order_history(self, page: int = 1, page_size: int = 20) -> dict:
        return await self._request(
            "GET", "/orders/history",
            params={"page": page, "page_size": page_size},
        )
```

**Step 2: Commit**

```bash
cd /opt/l30 && git add backend/app/services/metislib_client.py && git commit -m "feat: add order proxy methods to MetisLib client"
```

---

## Task 3: Add L30 Backend Procurement API Endpoints

**Files:**
- Create: `/opt/l30/backend/app/api/v1/indie_procurement.py`
- Modify: `/opt/l30/backend/app/api/v1/registry.py`

**Step 1: Create the procurement router**

Create `/opt/l30/backend/app/api/v1/indie_procurement.py`:

```python
"""
Indie Ebook Procurement API

Staff endpoints for purchasing indie ebook copies from MetisLib.
Admin-only — requires authenticated user with admin or staff role.
"""
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from ...models.user import User, UserRole
from ...services.metislib_client import get_metislib_client
from ...services.metislib_errors import MetisLibError, MetisLibUnavailable
from .auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/procurement", tags=["indie-procurement"])


def _require_staff(user: User):
    if user.role not in (UserRole.ADMIN, UserRole.STAFF, UserRole.LIBRARIAN):
        raise HTTPException(status_code=403, detail="Staff access required")


class PurchaseRequest(BaseModel):
    ebook_id: int
    copies: int
    po_number: str | None = None


@router.get("/catalog")
async def browse_available(
    q: Optional[str] = None,
    page: int = 1,
    per_page: int = 20,
    current_user: User = Depends(get_current_user),
):
    """Browse indie titles available for purchase."""
    _require_staff(current_user)
    client = get_metislib_client()
    try:
        return await client.search_catalog(
            query=q,
            filters={"source_type": "indie"},
            page=page,
            per_page=per_page,
        )
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="MetisLib unavailable")
    except MetisLibError as e:
        logger.error(f"Procurement catalog error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching catalog")


@router.post("/purchase")
async def purchase_copies(
    req: PurchaseRequest,
    current_user: User = Depends(get_current_user),
):
    """Purchase copies of an indie ebook. Creates order and auto-confirms."""
    _require_staff(current_user)
    if req.copies < 1 or req.copies > 10:
        raise HTTPException(status_code=400, detail="Copies must be between 1 and 10")

    client = get_metislib_client()
    try:
        # Step 1: Create the order
        order = await client.create_order(
            ebook_id=req.ebook_id,
            copies=req.copies,
            po_number=req.po_number,
        )

        # Step 2: Immediately confirm (no real payment yet)
        confirmation = await client.confirm_order(order["order_number"])

        return {
            "order_number": order["order_number"],
            "copies": order["copies"],
            "price_per_copy": order["price_per_copy"],
            "amount": order["amount"],
            "po_number": req.po_number,
            "status": confirmation["status"],
            "copies_owned": confirmation["copies_owned"],
            "purchased_by": current_user.email,
        }
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="MetisLib unavailable")
    except MetisLibError as e:
        logger.error(f"Purchase error: {e}")
        raise HTTPException(status_code=502, detail=f"Purchase failed: {e}")


@router.get("/history")
async def purchase_history(
    page: int = 1,
    page_size: int = 20,
    current_user: User = Depends(get_current_user),
):
    """Get library's purchase history from MetisLib."""
    _require_staff(current_user)
    client = get_metislib_client()
    try:
        return await client.get_order_history(page=page, page_size=page_size)
    except MetisLibUnavailable:
        raise HTTPException(status_code=503, detail="MetisLib unavailable")
    except MetisLibError as e:
        logger.error(f"History error: {e}")
        raise HTTPException(status_code=502, detail="Error fetching history")
```

**Step 2: Register the router in registry.py**

In `/opt/l30/backend/app/api/v1/registry.py`, find where `indie_admin_content` is imported (around line 460) and add nearby:

```python
    indie_procurement = _lazy_import('app.api.v1.indie_procurement')
```

And where the routers are included (around line 470), add:

```python
    app.include_router(indie_procurement.router, prefix="/api/v1", dependencies=_indie_deps)
```

**Step 3: Verify endpoint**

```bash
cd /opt/l30 && docker compose build backend && docker compose up -d backend
```

Then test:
```bash
curl -s http://localhost:8081/api/v1/indie/procurement/catalog | python3 -m json.tool
```

**Step 4: Commit**

```bash
cd /opt/l30 && git add backend/app/api/v1/indie_procurement.py backend/app/api/v1/registry.py && \
  git commit -m "feat: add indie procurement API endpoints"
```

---

## Task 4: Add Frontend API Functions

**Files:**
- Create: `/opt/l30/frontend/src/api/domains/content/procurement-api.ts`

**Step 1: Create the procurement API module**

```typescript
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'

export interface ProcurementEbook {
  id: number
  title: string
  author_name: string
  cover_url: string | null
  price_per_copy: number
  copies_owned: number
  copies_available: number
  average_rating: number | null
  total_ratings: number
  source_type: string
}

export interface ProcurementCatalogResponse {
  items: ProcurementEbook[]
  total: number
  page: number
  pages: number
}

export interface PurchaseResponse {
  order_number: string
  copies: number
  price_per_copy: number
  amount: number
  po_number: string | null
  status: string
  copies_owned: number
  purchased_by: string
}

export interface OrderHistoryItem {
  id: number
  order_number: string
  ebook_id: number
  title: string
  copies_purchased: number
  amount: number
  po_number: string | null
  status: string
  created_at: string | null
}

export interface OrderHistoryResponse {
  items: OrderHistoryItem[]
  total: number
  page: number
  pages: number
}

export async function getProcurementCatalog(params: {
  q?: string
  page?: number
  per_page?: number
}): Promise<ProcurementCatalogResponse> {
  const searchParams = new URLSearchParams()
  if (params.q) searchParams.set('q', params.q)
  if (params.page) searchParams.set('page', String(params.page))
  if (params.per_page) searchParams.set('per_page', String(params.per_page))
  return api.get(`${API_BASE}/indie/procurement/catalog?${searchParams}`)
}

export async function purchaseCopies(data: {
  ebook_id: number
  copies: number
  po_number?: string
}): Promise<PurchaseResponse> {
  return api.post(`${API_BASE}/indie/procurement/purchase`, data)
}

export async function getPurchaseHistory(params: {
  page?: number
  page_size?: number
}): Promise<OrderHistoryResponse> {
  const searchParams = new URLSearchParams()
  if (params.page) searchParams.set('page', String(params.page))
  if (params.page_size) searchParams.set('page_size', String(params.page_size))
  return api.get(`${API_BASE}/indie/procurement/history?${searchParams}`)
}
```

**Step 2: Commit**

```bash
cd /opt/l30 && git add frontend/src/api/domains/content/procurement-api.ts && \
  git commit -m "feat: add procurement API client functions"
```

---

## Task 5: Add "Acquire Titles" Tab to AdminIndieContentPage

**Files:**
- Modify: `/opt/l30/frontend/src/pages/AdminIndieContentPage.tsx`

This is the main UI task. Convert the page to a tabbed layout with three tabs:
1. **Content Review** (existing content, moved into tab)
2. **Acquire Titles** (new — browse + purchase)
3. **Purchase History** (new — order log)

**Step 1: Rewrite AdminIndieContentPage with tabs**

The page currently has no tabs — it's a flat content review list. Wrap the existing content in a tab and add two new tabs.

Key UI elements for the **Acquire Titles** tab:
- Search input for filtering titles
- Grid of indie ebook cards showing: cover, title, author, price, copies owned
- Each card has a quantity selector (1-10) and "Purchase" button
- Clicking "Purchase" opens a confirmation modal with:
  - Title, quantity, unit price, total
  - Optional PO number text input
  - "Confirm Purchase" / "Cancel" buttons
- Success toast with order number

Key UI elements for the **Purchase History** tab:
- Table with columns: Date, Order #, Title, Qty, Amount, PO #, Status
- Pagination
- Each row has a "Download Receipt" button (future — just show the data for now)

**Implementation guidance:**

Use the existing tab pattern from other L30 admin pages. The content review tab keeps ALL existing code unchanged — just wrapped in a conditional render based on active tab.

For the purchase confirmation, use the existing `ConfirmDialog` component pattern but with a custom modal that includes the PO number input and order summary.

Use TanStack Query (`useQuery` for catalog/history, `useMutation` for purchases) consistent with the existing page patterns.

The full component code is large — the implementer should:
1. Add `activeTab` state with three values: `'review' | 'acquire' | 'history'`
2. Add tab bar at the top (matching L30 admin tab styling)
3. Wrap existing content review in `{activeTab === 'review' && (...)}`
4. Add acquire tab with search, grid, purchase modal
5. Add history tab with table and pagination

**Step 2: Rebuild frontend and verify**

```bash
cd /opt/l30 && docker compose build frontend && docker compose up -d frontend
```

Navigate to the admin indie content page and verify all three tabs work.

**Step 3: Commit**

```bash
cd /opt/l30 && git add frontend/src/pages/AdminIndieContentPage.tsx && \
  git commit -m "feat: add Acquire Titles and Purchase History tabs to indie content page"
```

---

## Task 6: End-to-End Test

**Step 1: Test the full purchase flow**

1. Open L30 admin → Indie Content → Acquire Titles tab
2. Browse indie titles (should show titles from MetisLib catalog)
3. Select a title, set quantity to 2
4. Enter PO number "PO-2026-001"
5. Click Purchase → Confirm
6. Verify success toast with order number
7. Switch to Purchase History tab
8. Verify the order appears with correct details

**Step 2: Verify MetisLib state**

```bash
cd /opt/metislib && docker compose exec -T metislib-database psql -U metislib -d metislib -c \
  "SELECT order_number, copies_purchased, amount, po_number, status FROM indie_orders ORDER BY created_at DESC LIMIT 5;"
```

**Step 3: Verify license was created**

```bash
cd /opt/metislib && docker compose exec -T metislib-database psql -U metislib -d metislib -c \
  "SELECT l.copies_owned, l.copies_checked_out, e.title FROM library_ebook_licenses l JOIN ebooks e ON e.id = l.ebook_id ORDER BY l.created_at DESC LIMIT 5;"
```

**Step 4: Verify royalty pool increased**

```bash
cd /opt/metislib && docker compose exec -T metislib-database psql -U metislib -d metislib -c \
  "SELECT balance, total_funded FROM royalty_pool;"
```

Expected: Balance should be $500 + 10% of purchase amount.
