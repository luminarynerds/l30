"""Indie Reading Lists API endpoints.

Allows patrons to create, manage, and share indie ebook reading lists.
Privacy-first design: lists are private by default.
"""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...core.shortcuts import get_or_404
from ...models.indie_reading_list import IndieReadingList, IndieReadingListItem
from ...models.indie_author import IndieEbook
from ...models.user import User
from ...schemas.indie_reading_list import (
    ReadingListCreate,
    ReadingListResponse,
    ReadingListUpdate,
    ReadingListDetailResponse,
    ReadingListItemResponse,
    ReadingListItemAdd,
    ReadingListItemUpdate,
)
from ...services.privacy_audit import PrivacyAuditLogger
from .auth import get_current_user
from .indie.error_codes import error_detail

router = APIRouter(prefix="/indie/reading-lists", tags=["indie-reading-lists"])


# ============================================================================
# INDIE READING LIST ENDPOINTS
# ============================================================================


@router.get("", response_model=List[ReadingListResponse])
async def get_my_indie_lists(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get current user's indie reading lists with item counts and privacy status.

    Returns only the user's own lists (private). Lists are returned with their
    current privacy status clearly indicated.
    """
    result = await db.execute(
        select(IndieReadingList, func.count(IndieReadingListItem.id).label("item_count"))
        .outerjoin(IndieReadingListItem)
        .where(IndieReadingList.user_id == current_user.id)
        .group_by(IndieReadingList.id)
        .order_by(IndieReadingList.created_at.desc())
    )
    lists = []
    for row in result:
        reading_list = row[0]
        reading_list.item_count = row[1]
        lists.append(reading_list)
    return lists


@router.post("", response_model=ReadingListResponse, status_code=status.HTTP_201_CREATED)
async def create_indie_list(
    data: ReadingListCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new indie reading list.

    Privacy-first: Lists default to private (is_public=False).
    Users must explicitly make lists public if desired.
    """
    reading_list = IndieReadingList(
        user_id=current_user.id,
        title=data.title,
        description=data.description,
        is_public=data.is_public,  # Defaults to False if not specified
    )
    db.add(reading_list)
    await db.commit()
    await db.refresh(reading_list)
    reading_list.item_count = 0
    return reading_list


@router.get("/{list_id}", response_model=ReadingListDetailResponse)
async def get_indie_list(
    list_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get an indie reading list with all items.

    Only the list owner can view their lists. Public lists can be viewed via
    the separate public browsing endpoint (not implemented here).
    """
    result = await db.execute(
        select(IndieReadingList)
        .options(
            selectinload(IndieReadingList.items).selectinload(IndieReadingListItem.ebook)
        )
        .where(
            IndieReadingList.id == list_id,
            IndieReadingList.user_id == current_user.id,
        )
    )
    reading_list = result.scalar_one_or_none()
    if not reading_list:
        raise HTTPException(status_code=404, detail=error_detail("LIST_NOT_FOUND"))
    reading_list.item_count = len(reading_list.items)
    return reading_list


@router.patch("/{list_id}", response_model=ReadingListResponse)
async def update_indie_list(
    list_id: int,
    data: ReadingListUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update an indie reading list.

    Allows updating title, description, and privacy status (is_public).
    Only the list owner can update their lists.

    Privacy changes are logged in the audit trail for compliance.
    """
    result = await db.execute(
        select(IndieReadingList).where(
            IndieReadingList.id == list_id,
            IndieReadingList.user_id == current_user.id,
        )
    )
    reading_list = result.scalar_one_or_none()
    if not reading_list:
        raise HTTPException(status_code=404, detail=error_detail("LIST_NOT_FOUND"))

    # Track old privacy value for audit logging
    old_is_public = reading_list.is_public

    # Update fields if provided
    if data.title is not None:
        reading_list.title = data.title
    if data.description is not None:
        reading_list.description = data.description
    if data.is_public is not None:
        reading_list.is_public = data.is_public

    # Log privacy changes to audit trail
    if data.is_public is not None and data.is_public != old_is_public:
        await PrivacyAuditLogger.log_reading_list_privacy_change(
            db=db,
            user_id=current_user.id,
            list_id=list_id,
            old_is_public=old_is_public,
            new_is_public=data.is_public,
            ip_address=request.client.host if request.client else None,
            user_agent=request.headers.get("User-Agent", "")[:500],
        )

    await db.commit()
    await db.refresh(reading_list)
    return reading_list


@router.delete("/{list_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_indie_list(
    list_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete an indie reading list.

    This will also delete all items in the list (cascade delete).
    Only the list owner can delete their lists.
    """
    result = await db.execute(
        select(IndieReadingList).where(
            IndieReadingList.id == list_id,
            IndieReadingList.user_id == current_user.id,
        )
    )
    reading_list = result.scalar_one_or_none()
    if not reading_list:
        raise HTTPException(status_code=404, detail=error_detail("LIST_NOT_FOUND"))

    await db.delete(reading_list)
    await db.commit()


# ============================================================================
# LIST ITEM ENDPOINTS
# ============================================================================


@router.post(
    "/{list_id}/items",
    response_model=ReadingListItemResponse,
    status_code=status.HTTP_201_CREATED,
)
async def add_to_indie_list(
    list_id: int,
    data: ReadingListItemAdd,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Add an indie ebook to a reading list.

    The ebook must exist and the list must belong to the current user.
    """
    # Check list ownership
    result = await db.execute(
        select(IndieReadingList).where(
            IndieReadingList.id == list_id,
            IndieReadingList.user_id == current_user.id,
        )
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail=error_detail("LIST_NOT_FOUND"))

    # Check ebook exists
    await get_or_404(db, IndieEbook, data.ebook_id, "Ebook not found")

    # Check if already in list
    existing = await db.execute(
        select(IndieReadingListItem).where(
            IndieReadingListItem.list_id == list_id,
            IndieReadingListItem.ebook_id == data.ebook_id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail=error_detail("EBOOK_IN_LIST"))

    list_item = IndieReadingListItem(
        list_id=list_id,
        ebook_id=data.ebook_id,
        notes=data.notes,
        personal_tags=data.personal_tags,
        display_order=data.display_order,
    )
    db.add(list_item)
    await db.commit()
    await db.refresh(list_item)

    # Load ebook relationship
    result = await db.execute(
        select(IndieReadingListItem)
        .options(selectinload(IndieReadingListItem.ebook))
        .where(IndieReadingListItem.id == list_item.id)
    )
    return result.scalar_one()


@router.delete(
    "/{list_id}/items/{ebook_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def remove_from_indie_list(
    list_id: int,
    ebook_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Remove an indie ebook from a reading list.

    Only the list owner can remove items from their lists.
    """
    # Check list ownership
    result = await db.execute(
        select(IndieReadingList).where(
            IndieReadingList.id == list_id,
            IndieReadingList.user_id == current_user.id,
        )
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail=error_detail("LIST_NOT_FOUND"))

    # Find and delete the item
    result = await db.execute(
        select(IndieReadingListItem).where(
            IndieReadingListItem.list_id == list_id,
            IndieReadingListItem.ebook_id == ebook_id,
        )
    )
    list_item = result.scalar_one_or_none()
    if not list_item:
        raise HTTPException(status_code=404, detail=error_detail("EBOOK_NOT_IN_LIST"))

    await db.delete(list_item)
    await db.commit()


@router.patch(
    "/{list_id}/items/{item_id}",
    response_model=ReadingListItemResponse,
)
async def update_indie_list_item(
    list_id: int,
    item_id: int,
    data: ReadingListItemUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a reading list item (notes, personal tags, display order).

    Only the list owner can update items in their lists.
    """
    # Check list ownership
    result = await db.execute(
        select(IndieReadingList).where(
            IndieReadingList.id == list_id,
            IndieReadingList.user_id == current_user.id,
        )
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail=error_detail("LIST_NOT_FOUND"))

    # Get the item
    result = await db.execute(
        select(IndieReadingListItem).where(
            IndieReadingListItem.id == item_id,
            IndieReadingListItem.list_id == list_id,
        )
    )
    list_item = result.scalar_one_or_none()
    if not list_item:
        raise HTTPException(status_code=404, detail=error_detail("ITEM_NOT_FOUND"))

    if data.notes is not None:
        list_item.notes = data.notes
    if data.personal_tags is not None:
        list_item.personal_tags = data.personal_tags
    if data.display_order is not None:
        list_item.display_order = data.display_order

    await db.commit()

    # Reload with ebook relationship
    result = await db.execute(
        select(IndieReadingListItem)
        .options(selectinload(IndieReadingListItem.ebook))
        .where(IndieReadingListItem.id == list_item.id)
    )
    return result.scalar_one()
