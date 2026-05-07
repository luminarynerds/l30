# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Curated shelves API -- public browse + staff management.

Shelves are themed collections of catalog items displayed on the catalog landing page.
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select, func, text
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User
from .dependencies import require_staff

router = APIRouter(tags=["curated-shelves"])


# --- Schemas ---

class ShelfItem(BaseModel):
    id: int
    title: str
    author: Optional[str] = None
    item_type: str = ""
    status: str = ""
    cover_url: Optional[str] = None
    page_count: Optional[int] = None


class ShelfPublic(BaseModel):
    id: int
    title: str
    items: List[ShelfItem] = []


class ShelfAdmin(BaseModel):
    id: int
    title: str
    sort_order: int
    is_active: bool
    item_count: int = 0


class ShelfCreate(BaseModel):
    title: str


class ShelfUpdate(BaseModel):
    title: Optional[str] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None


class ShelfItemAdd(BaseModel):
    catalog_item_id: int


# --- Public endpoints ---

@router.get("/curated-shelves", response_model=List[ShelfPublic])
async def list_shelves_public(db: AsyncSession = Depends(get_db)):
    """Get active curated shelves with their catalog items."""
    rows = await db.execute(text("""
        SELECT s.id, s.title,
               COALESCE(json_agg(
                   json_build_object(
                       'id', ci.id, 'title', ci.title, 'author', ci.author,
                       'item_type', ci.item_type, 'status', ci.status,
                       'cover_url', ci.cover_url, 'page_count', ci.page_count
                   ) ORDER BY csi.sort_order
               ) FILTER (WHERE ci.id IS NOT NULL), '[]') AS items
        FROM curated_shelves s
        LEFT JOIN curated_shelf_items csi ON csi.shelf_id = s.id
        LEFT JOIN catalog_items ci ON ci.id = csi.catalog_item_id
        WHERE s.is_active = true
        GROUP BY s.id, s.title, s.sort_order
        ORDER BY s.sort_order
    """))
    return [ShelfPublic(id=r[0], title=r[1], items=r[2]) for r in rows]


# --- Admin endpoints ---

@router.get("/admin/curated-shelves", response_model=List[ShelfAdmin])
async def list_shelves_admin(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """List all shelves with item counts (staff only)."""
    rows = await db.execute(text("""
        SELECT s.id, s.title, s.sort_order, s.is_active,
               COUNT(csi.id) AS item_count
        FROM curated_shelves s
        LEFT JOIN curated_shelf_items csi ON csi.shelf_id = s.id
        GROUP BY s.id
        ORDER BY s.sort_order
    """))
    return [ShelfAdmin(id=r[0], title=r[1], sort_order=r[2], is_active=r[3], item_count=r[4]) for r in rows]


@router.post("/admin/curated-shelves", response_model=ShelfAdmin, status_code=201)
async def create_shelf(
    data: ShelfCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Create a new curated shelf."""
    max_order = await db.execute(text("SELECT COALESCE(MAX(sort_order), -1) + 1 FROM curated_shelves"))
    next_order = max_order.scalar()
    result = await db.execute(
        text("INSERT INTO curated_shelves (title, sort_order) VALUES (:title, :sort_order) RETURNING id"),
        {"title": data.title, "sort_order": next_order},
    )
    shelf_id = result.scalar()
    await db.commit()
    return ShelfAdmin(id=shelf_id, title=data.title, sort_order=next_order, is_active=True, item_count=0)


@router.patch("/admin/curated-shelves/{shelf_id}", response_model=ShelfAdmin)
async def update_shelf(
    shelf_id: int,
    data: ShelfUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Update shelf title, active status, or sort order."""
    existing = await db.execute(text("SELECT id FROM curated_shelves WHERE id = :id"), {"id": shelf_id})
    if not existing.scalar():
        raise HTTPException(status_code=404, detail="Shelf not found")

    ALLOWED_COLUMNS = {"title", "is_active", "sort_order"}
    set_parts = []
    safe_params = {"id": shelf_id}
    if data.title is not None:
        set_parts.append("title = :title")
        safe_params["title"] = data.title
    if data.is_active is not None:
        set_parts.append("is_active = :is_active")
        safe_params["is_active"] = data.is_active
    if data.sort_order is not None:
        set_parts.append("sort_order = :sort_order")
        safe_params["sort_order"] = data.sort_order
    if set_parts:
        set_parts.append("updated_at = now()")
        await db.execute(
            text("UPDATE curated_shelves SET " + ", ".join(set_parts) + " WHERE id = :id"),
            safe_params,
        )
        await db.commit()

    row = await db.execute(text("""
        SELECT s.id, s.title, s.sort_order, s.is_active, COUNT(csi.id)
        FROM curated_shelves s LEFT JOIN curated_shelf_items csi ON csi.shelf_id = s.id
        WHERE s.id = :id GROUP BY s.id
    """), {"id": shelf_id})
    r = row.one()
    return ShelfAdmin(id=r[0], title=r[1], sort_order=r[2], is_active=r[3], item_count=r[4])


@router.delete("/admin/curated-shelves/{shelf_id}", status_code=204)
async def delete_shelf(
    shelf_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Delete a curated shelf and its items."""
    existing = await db.execute(text("SELECT id FROM curated_shelves WHERE id = :id"), {"id": shelf_id})
    if not existing.scalar():
        raise HTTPException(status_code=404, detail="Shelf not found")
    await db.execute(text("DELETE FROM curated_shelves WHERE id = :id"), {"id": shelf_id})
    await db.commit()


@router.get("/admin/curated-shelves/{shelf_id}/items", response_model=List[ShelfItem])
async def get_shelf_items(
    shelf_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Get items in a shelf with catalog details."""
    rows = await db.execute(text("""
        SELECT ci.id, ci.title, ci.author, ci.item_type, ci.status, ci.cover_url, ci.page_count
        FROM curated_shelf_items csi
        JOIN catalog_items ci ON ci.id = csi.catalog_item_id
        WHERE csi.shelf_id = :shelf_id
        ORDER BY csi.sort_order
    """), {"shelf_id": shelf_id})
    return [ShelfItem(id=r[0], title=r[1], author=r[2], item_type=r[3], status=r[4], cover_url=r[5], page_count=r[6]) for r in rows]


@router.post("/admin/curated-shelves/{shelf_id}/items", status_code=201)
async def add_shelf_item(
    shelf_id: int,
    data: ShelfItemAdd,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Add a catalog item to a shelf."""
    existing = await db.execute(text("SELECT id FROM curated_shelves WHERE id = :id"), {"id": shelf_id})
    if not existing.scalar():
        raise HTTPException(status_code=404, detail="Shelf not found")

    catalog_check = await db.execute(text("SELECT id FROM catalog_items WHERE id = :id"), {"id": data.catalog_item_id})
    if not catalog_check.scalar():
        raise HTTPException(status_code=404, detail="Catalog item not found")

    dupe = await db.execute(text(
        "SELECT id FROM curated_shelf_items WHERE shelf_id = :shelf_id AND catalog_item_id = :item_id"
    ), {"shelf_id": shelf_id, "item_id": data.catalog_item_id})
    if dupe.scalar():
        raise HTTPException(status_code=409, detail="Item already in shelf")

    max_order = await db.execute(text(
        "SELECT COALESCE(MAX(sort_order), -1) + 1 FROM curated_shelf_items WHERE shelf_id = :shelf_id"
    ), {"shelf_id": shelf_id})
    next_order = max_order.scalar()

    await db.execute(text(
        "INSERT INTO curated_shelf_items (shelf_id, catalog_item_id, sort_order) VALUES (:shelf_id, :item_id, :sort_order)"
    ), {"shelf_id": shelf_id, "item_id": data.catalog_item_id, "sort_order": next_order})
    await db.commit()
    return {"message": "Item added"}


@router.delete("/admin/curated-shelves/{shelf_id}/items/{catalog_item_id}", status_code=204)
async def remove_shelf_item(
    shelf_id: int,
    catalog_item_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_staff),
):
    """Remove an item from a shelf."""
    result = await db.execute(text(
        "DELETE FROM curated_shelf_items WHERE shelf_id = :shelf_id AND catalog_item_id = :item_id"
    ), {"shelf_id": shelf_id, "item_id": catalog_item_id})
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Item not in shelf")
    await db.commit()
