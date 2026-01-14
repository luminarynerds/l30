from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, func
from typing import List
from ...core.database import get_db
from ...models.catalog import CatalogItem, ItemType, ItemStatus
from ...schemas.catalog import CatalogItemCreate, CatalogItemResponse, CatalogItemUpdate

router = APIRouter(prefix="/catalog", tags=["catalog"])


@router.get("", response_model=dict)
async def search_catalog(
    q: str | None = Query(None, description="Search query"),
    item_type: ItemType | None = Query(None),
    status: ItemStatus | None = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
):
    query = select(CatalogItem)
    count_query = select(func.count(CatalogItem.id))
    
    # Search filter
    if q:
        search = f"%{q}%"
        search_filter = or_(
            CatalogItem.title.ilike(search),
            CatalogItem.author.ilike(search),
            CatalogItem.isbn.ilike(search),
            CatalogItem.subjects.ilike(search),
        )
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)
    
    # Type filter
    if item_type:
        query = query.where(CatalogItem.item_type == item_type)
        count_query = count_query.where(CatalogItem.item_type == item_type)
    
    # Status filter
    if status:
        query = query.where(CatalogItem.status == status)
        count_query = count_query.where(CatalogItem.status == status)
    
    # Get total count
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0
    
    # Pagination
    offset = (page - 1) * per_page
    query = query.offset(offset).limit(per_page).order_by(CatalogItem.title)
    
    result = await db.execute(query)
    items = result.scalars().all()
    
    return {
        "items": [CatalogItemResponse.model_validate(item) for item in items],
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": (total + per_page - 1) // per_page,
    }


@router.get("/{item_id}", response_model=CatalogItemResponse)
async def get_catalog_item(item_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


@router.post("", response_model=CatalogItemResponse)
async def create_catalog_item(
    item_in: CatalogItemCreate,
    db: AsyncSession = Depends(get_db)
):
    item = CatalogItem(**item_in.model_dump())
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.patch("/{item_id}", response_model=CatalogItemResponse)
async def update_catalog_item(
    item_id: int,
    item_in: CatalogItemUpdate,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    update_data = item_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)
    
    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/{item_id}")
async def delete_catalog_item(item_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(CatalogItem).where(CatalogItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    await db.delete(item)
    await db.commit()
    return {"ok": True}
