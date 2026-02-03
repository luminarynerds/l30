"""
Staff Picks API Endpoints
Allows staff to create and manage curated reading lists for patrons
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, delete
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...models.user import User
from ...models.staff_picks import StaffPicksList, StaffPicksItem
from ...models.catalog import CatalogItem
from .auth import get_current_user
from .dependencies import require_staff, get_current_user_optional
from ...schemas.staff_picks import (
from .auth import get_current_user
    StaffPicksListCreate,
    StaffPicksListUpdate,
    StaffPicksListResponse,
    StaffPicksListWithItems,
    StaffPicksItemCreate,
    StaffPicksItemUpdate,
    StaffPicksItemResponse,
    ReorderItemsRequest,
)

router = APIRouter(prefix="/staff-picks", tags=["Staff Picks"])


# ==================== Helper Functions ====================

def _build_list_response(list_obj: StaffPicksList, item_count: int = 0) -> StaffPicksListResponse:
    """Build a list response from a StaffPicksList object"""
    return StaffPicksListResponse(
        id=list_obj.id,
        title=list_obj.title,
        description=list_obj.description,
        is_active=list_obj.is_active,
        display_order=list_obj.display_order,
        item_count=item_count,
        created_at=list_obj.created_at,
        updated_at=list_obj.updated_at,
        created_by_name=list_obj.created_by.first_name if list_obj.created_by else None,
    )


def _build_item_response(item: StaffPicksItem) -> StaffPicksItemResponse:
    """Build an item response from a StaffPicksItem object"""
    from app.schemas.staff_picks import CatalogItemSummary
    return StaffPicksItemResponse(
        id=item.id,
        catalog_item_id=item.catalog_item_id,
        catalog_item=CatalogItemSummary(
            id=item.catalog_item.id,
            title=item.catalog_item.title,
            author=item.catalog_item.author,
            item_type=item.catalog_item.item_type,
        ),
        staff_notes=item.staff_notes,
        display_order=item.display_order,
        added_at=item.added_at,
        added_by_name=item.added_by.first_name if item.added_by else None,
    )


# ==================== Staff Endpoints (Authenticated) ====================

@router.get("/lists", response_model=List[StaffPicksListResponse])
async def get_all_staff_picks_lists(
    include_inactive: bool = Query(False, description="Include inactive lists"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get all staff picks lists (staff only)"""
    query = select(StaffPicksList).options(selectinload(StaffPicksList.created_by))

    if not include_inactive:
        query = query.where(StaffPicksList.is_active == True)

    query = query.order_by(StaffPicksList.display_order, StaffPicksList.created_at.desc())

    result = await db.execute(query)
    lists = result.scalars().all()

    # Get item counts
    responses = []
    for lst in lists:
        count_result = await db.execute(
            select(func.count(StaffPicksItem.id)).where(StaffPicksItem.list_id == lst.id)
        )
        item_count = count_result.scalar() or 0
        responses.append(_build_list_response(lst, item_count))

    return responses


@router.post("/lists", response_model=StaffPicksListResponse, status_code=status.HTTP_201_CREATED)
async def create_staff_picks_list(
    list_data: StaffPicksListCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Create a new staff picks list"""
    new_list = StaffPicksList(
        title=list_data.title,
        description=list_data.description,
        is_active=list_data.is_active,
        display_order=list_data.display_order,
        created_by_id=staff_user.id,
    )
    db.add(new_list)
    await db.commit()
    await db.refresh(new_list)

    # Reload with relationship
    result = await db.execute(
        select(StaffPicksList)
        .options(selectinload(StaffPicksList.created_by))
        .where(StaffPicksList.id == new_list.id)
    )
    new_list = result.scalar_one()

    return _build_list_response(new_list, 0)


@router.get("/lists/{list_id}", response_model=StaffPicksListWithItems)
async def get_staff_picks_list(
    list_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get a staff picks list with all items"""
    result = await db.execute(
        select(StaffPicksList)
        .options(
            selectinload(StaffPicksList.created_by),
            selectinload(StaffPicksList.items).selectinload(StaffPicksItem.catalog_item),
            selectinload(StaffPicksList.items).selectinload(StaffPicksItem.added_by),
        )
        .where(StaffPicksList.id == list_id)
    )
    lst = result.scalar_one_or_none()

    if not lst:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")

    return StaffPicksListWithItems(
        id=lst.id,
        title=lst.title,
        description=lst.description,
        is_active=lst.is_active,
        display_order=lst.display_order,
        item_count=len(lst.items),
        created_at=lst.created_at,
        updated_at=lst.updated_at,
        created_by_name=lst.created_by.first_name if lst.created_by else None,
        items=[_build_item_response(item) for item in lst.items],
    )


@router.patch("/lists/{list_id}", response_model=StaffPicksListResponse)
async def update_staff_picks_list(
    list_id: int,
    update_data: StaffPicksListUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update a staff picks list"""
    result = await db.execute(
        select(StaffPicksList)
        .options(selectinload(StaffPicksList.created_by))
        .where(StaffPicksList.id == list_id)
    )
    lst = result.scalar_one_or_none()

    if not lst:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")

    update_dict = update_data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        setattr(lst, key, value)

    await db.commit()
    await db.refresh(lst)

    count_result = await db.execute(
        select(func.count(StaffPicksItem.id)).where(StaffPicksItem.list_id == lst.id)
    )
    item_count = count_result.scalar() or 0

    return _build_list_response(lst, item_count)


@router.delete("/lists/{list_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_staff_picks_list(
    list_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Delete a staff picks list and all its items"""
    result = await db.execute(
        select(StaffPicksList).where(StaffPicksList.id == list_id)
    )
    lst = result.scalar_one_or_none()

    if not lst:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")

    await db.delete(lst)
    await db.commit()


# ==================== Item Management ====================

@router.post("/lists/{list_id}/items", response_model=StaffPicksItemResponse, status_code=status.HTTP_201_CREATED)
async def add_item_to_staff_picks(
    list_id: int,
    item_data: StaffPicksItemCreate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Add a catalog item to a staff picks list"""
    # Verify list exists
    list_result = await db.execute(
        select(StaffPicksList).where(StaffPicksList.id == list_id)
    )
    lst = list_result.scalar_one_or_none()
    if not lst:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")

    # Verify catalog item exists
    item_result = await db.execute(
        select(CatalogItem).where(CatalogItem.id == item_data.catalog_item_id)
    )
    catalog_item = item_result.scalar_one_or_none()
    if not catalog_item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Catalog item not found")

    # Check if already in list
    existing = await db.execute(
        select(StaffPicksItem).where(
            StaffPicksItem.list_id == list_id,
            StaffPicksItem.catalog_item_id == item_data.catalog_item_id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Item already in list")

    new_item = StaffPicksItem(
        list_id=list_id,
        catalog_item_id=item_data.catalog_item_id,
        staff_notes=item_data.staff_notes,
        display_order=item_data.display_order,
        added_by_id=staff_user.id,
    )
    db.add(new_item)
    await db.commit()
    await db.refresh(new_item)

    # Reload with relationships
    result = await db.execute(
        select(StaffPicksItem)
        .options(
            selectinload(StaffPicksItem.catalog_item),
            selectinload(StaffPicksItem.added_by),
        )
        .where(StaffPicksItem.id == new_item.id)
    )
    new_item = result.scalar_one()

    return _build_item_response(new_item)


@router.patch("/lists/{list_id}/items/{item_id}", response_model=StaffPicksItemResponse)
async def update_staff_picks_item(
    list_id: int,
    item_id: int,
    update_data: StaffPicksItemUpdate,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Update a staff picks item"""
    result = await db.execute(
        select(StaffPicksItem)
        .options(
            selectinload(StaffPicksItem.catalog_item),
            selectinload(StaffPicksItem.added_by),
        )
        .where(
            StaffPicksItem.id == item_id,
            StaffPicksItem.list_id == list_id,
        )
    )
    item = result.scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")

    update_dict = update_data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        setattr(item, key, value)

    await db.commit()
    await db.refresh(item)

    return _build_item_response(item)


@router.delete("/lists/{list_id}/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_item_from_staff_picks(
    list_id: int,
    item_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Remove an item from a staff picks list"""
    result = await db.execute(
        select(StaffPicksItem).where(
            StaffPicksItem.id == item_id,
            StaffPicksItem.list_id == list_id,
        )
    )
    item = result.scalar_one_or_none()

    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")

    await db.delete(item)
    await db.commit()


@router.post("/lists/{list_id}/reorder", response_model=List[StaffPicksItemResponse])
async def reorder_staff_picks_items(
    list_id: int,
    reorder_data: ReorderItemsRequest,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Reorder items in a staff picks list"""
    # Verify list exists
    list_result = await db.execute(
        select(StaffPicksList).where(StaffPicksList.id == list_id)
    )
    if not list_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")

    # Update display_order for each item
    for order, item_id in enumerate(reorder_data.item_ids):
        await db.execute(
            select(StaffPicksItem)
            .where(StaffPicksItem.id == item_id, StaffPicksItem.list_id == list_id)
        )
        result = await db.execute(
            select(StaffPicksItem).where(
                StaffPicksItem.id == item_id,
                StaffPicksItem.list_id == list_id,
            )
        )
        item = result.scalar_one_or_none()
        if item:
            item.display_order = order

    await db.commit()

    # Return updated items
    result = await db.execute(
        select(StaffPicksItem)
        .options(
            selectinload(StaffPicksItem.catalog_item),
            selectinload(StaffPicksItem.added_by),
        )
        .where(StaffPicksItem.list_id == list_id)
        .order_by(StaffPicksItem.display_order)
    )
    items = result.scalars().all()

    return [_build_item_response(item) for item in items]


# ==================== Public Endpoints ====================

@router.get("/public", response_model=List[StaffPicksListResponse])
async def get_public_staff_picks_lists(
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    """Get all active staff picks lists (public endpoint for patrons)"""
    result = await db.execute(
        select(StaffPicksList)
        .options(selectinload(StaffPicksList.created_by))
        .where(StaffPicksList.is_active == True)
        .order_by(StaffPicksList.display_order, StaffPicksList.created_at.desc())
        .limit(limit)
    )
    lists = result.scalars().all()

    responses = []
    for lst in lists:
        count_result = await db.execute(
            select(func.count(StaffPicksItem.id)).where(StaffPicksItem.list_id == lst.id)
        )
        item_count = count_result.scalar() or 0
        responses.append(_build_list_response(lst, item_count))

    return responses


@router.get("/public/{list_id}", response_model=StaffPicksListWithItems)
async def get_public_staff_picks_list(
    list_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get a specific staff picks list with items (public endpoint)"""
    result = await db.execute(
        select(StaffPicksList)
        .options(
            selectinload(StaffPicksList.created_by),
            selectinload(StaffPicksList.items).selectinload(StaffPicksItem.catalog_item),
            selectinload(StaffPicksList.items).selectinload(StaffPicksItem.added_by),
        )
        .where(
            StaffPicksList.id == list_id,
            StaffPicksList.is_active == True,
        )
    )
    lst = result.scalar_one_or_none()

    if not lst:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")

    return StaffPicksListWithItems(
        id=lst.id,
        title=lst.title,
        description=lst.description,
        is_active=lst.is_active,
        display_order=lst.display_order,
        item_count=len(lst.items),
        created_at=lst.created_at,
        updated_at=lst.updated_at,
        created_by_name=lst.created_by.first_name if lst.created_by else None,
        items=[_build_item_response(item) for item in lst.items],
    )


@router.get("/lists/{list_id}/items")
async def get_lists__list_id__items(
    list_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /lists/{list_id}/items information."""
    # TODO: Implement based on domain logic
    raise HTTPException(status_code=404, detail="Resource not found")



@router.get("/lists/{list_id}/items/{item_id}")
async def get_lists__list_id__items__item_id_(
    list_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /lists/{list_id}/items/{item_id} information."""
    # TODO: Implement based on domain logic
    raise HTTPException(status_code=404, detail="Resource not found")



@router.get("/lists/{list_id}/reorder")
async def get_lists__list_id__reorder(
    list_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get /lists/{list_id}/reorder information."""
    # TODO: Implement based on domain logic
    raise HTTPException(status_code=404, detail="Resource not found")

