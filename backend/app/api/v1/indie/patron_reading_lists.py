"""
Patron Reading Lists API.
Patrons can create named lists of indie ebooks, share them publicly via UUID token.
"""
import logging
import uuid as uuid_lib

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, delete, update
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....models.user import User
from ....models.indie_author import IndieEbook, IndieAuthor
from ....models.indie_engagement import PatronReadingList, ReadingListItem
from ....schemas.indie_engagement import (
    ReadingListCreate,
    ReadingListUpdate,
    ReadingListResponse,
    ReadingListDetailResponse,
    ReadingListItemResponse,
    AddToListRequest,
    ReorderRequest,
)
from ..auth import get_current_user
from .error_codes import error_detail

logger = logging.getLogger(__name__)

MAX_LISTS_PER_PATRON = 50
MAX_ITEMS_PER_LIST = 200

router = APIRouter(prefix="/indie/reading-lists", tags=["indie-reading-lists"])
public_router = APIRouter(prefix="/indie/lists", tags=["indie-reading-lists-public"])


# ============================================================================
# Helpers
# ============================================================================

async def _get_owned_list(
    list_id: int, user_id: int, db: AsyncSession
) -> PatronReadingList:
    """Fetch a reading list and verify ownership."""
    result = await db.execute(
        select(PatronReadingList).where(PatronReadingList.id == list_id)
    )
    reading_list = result.scalar_one_or_none()
    if not reading_list:
        raise HTTPException(status_code=404, detail=error_detail("LIST_NOT_FOUND"))
    if reading_list.patron_id != user_id:
        raise HTTPException(status_code=403, detail=error_detail("NOT_YOUR_LIST"))
    return reading_list


async def _build_list_response(reading_list: PatronReadingList, db: AsyncSession) -> ReadingListResponse:
    """Build a ReadingListResponse with item count."""
    count_result = await db.execute(
        select(func.count(ReadingListItem.id)).where(
            ReadingListItem.list_id == reading_list.id
        )
    )
    item_count = count_result.scalar() or 0

    return ReadingListResponse(
        id=reading_list.id,
        name=reading_list.name,
        description=reading_list.description,
        is_public=reading_list.is_public,
        share_token=str(reading_list.share_token) if reading_list.share_token else None,
        item_count=item_count,
        created_at=reading_list.created_at,
        updated_at=reading_list.updated_at,
    )


async def _build_detail_response(
    reading_list: PatronReadingList, db: AsyncSession, patron_name: str | None = None
) -> ReadingListDetailResponse:
    """Build a ReadingListDetailResponse with items."""
    result = await db.execute(
        select(
            ReadingListItem.ebook_id,
            IndieEbook.title,
            IndieEbook.cover_url,
            IndieAuthor.pen_name,
            ReadingListItem.source_type,
            ReadingListItem.sort_order,
            ReadingListItem.added_at,
        )
        .join(IndieEbook, ReadingListItem.ebook_id == IndieEbook.id)
        .join(IndieAuthor, IndieEbook.author_id == IndieAuthor.id)
        .where(ReadingListItem.list_id == reading_list.id)
        .order_by(ReadingListItem.sort_order.asc(), ReadingListItem.added_at.asc())
    )
    rows = result.all()

    items = [
        ReadingListItemResponse(
            ebook_id=r.ebook_id,
            title=r.title,
            cover_image_url=r.cover_url,
            author_pen_name=r.pen_name,
            source_type=r.source_type,
            sort_order=r.sort_order,
            added_at=r.added_at,
        )
        for r in rows
    ]

    count_result = await db.execute(
        select(func.count(ReadingListItem.id)).where(
            ReadingListItem.list_id == reading_list.id
        )
    )
    item_count = count_result.scalar() or 0

    return ReadingListDetailResponse(
        id=reading_list.id,
        name=reading_list.name,
        description=reading_list.description,
        is_public=reading_list.is_public,
        share_token=str(reading_list.share_token) if reading_list.share_token else None,
        item_count=item_count,
        created_at=reading_list.created_at,
        updated_at=reading_list.updated_at,
        items=items,
        patron_display_name=patron_name,
    )


# ============================================================================
# Authenticated endpoints
# ============================================================================

@router.post("/", response_model=ReadingListResponse, status_code=status.HTTP_201_CREATED)
async def create_reading_list(
    body: ReadingListCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new reading list."""
    # Enforce max lists per patron
    count_result = await db.execute(
        select(func.count(PatronReadingList.id)).where(
            PatronReadingList.patron_id == current_user.id
        )
    )
    count = count_result.scalar() or 0
    if count >= MAX_LISTS_PER_PATRON:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum of {MAX_LISTS_PER_PATRON} reading lists reached",
        )

    reading_list = PatronReadingList(
        patron_id=current_user.id,
        name=body.name,
        description=body.description,
    )
    db.add(reading_list)
    await db.commit()
    await db.refresh(reading_list)

    return await _build_list_response(reading_list, db)


@router.get("/", response_model=list[ReadingListResponse])
async def list_my_reading_lists(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all reading lists owned by the current patron."""
    result = await db.execute(
        select(PatronReadingList)
        .where(PatronReadingList.patron_id == current_user.id)
        .order_by(PatronReadingList.updated_at.desc())
    )
    lists = result.scalars().all()

    responses = []
    for rl in lists:
        responses.append(await _build_list_response(rl, db))
    return responses


@router.get("/{list_id}", response_model=ReadingListDetailResponse)
async def get_reading_list(
    list_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a reading list with items (must be owner)."""
    reading_list = await _get_owned_list(list_id, current_user.id, db)
    return await _build_detail_response(reading_list, db)


@router.put("/{list_id}", response_model=ReadingListResponse)
async def update_reading_list(
    list_id: int,
    body: ReadingListUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a reading list's name, description, or public status."""
    reading_list = await _get_owned_list(list_id, current_user.id, db)

    if body.name is not None:
        reading_list.name = body.name
    if body.description is not None:
        reading_list.description = body.description
    if body.is_public is not None:
        reading_list.is_public = body.is_public
        # Generate share_token on first publish
        if body.is_public and reading_list.share_token is None:
            reading_list.share_token = uuid_lib.uuid4()

    await db.commit()
    await db.refresh(reading_list)

    return await _build_list_response(reading_list, db)


@router.delete("/{list_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_reading_list(
    list_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a reading list and all its items."""
    reading_list = await _get_owned_list(list_id, current_user.id, db)
    await db.delete(reading_list)
    await db.commit()
    return None


@router.post("/{list_id}/items", status_code=status.HTTP_201_CREATED)
async def add_item_to_list(
    list_id: int,
    body: AddToListRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Add a book to a reading list."""
    reading_list = await _get_owned_list(list_id, current_user.id, db)

    # Verify ebook exists
    ebook_result = await db.execute(
        select(IndieEbook.id).where(IndieEbook.id == body.ebook_id)
    )
    if not ebook_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail=error_detail("EBOOK_NOT_FOUND"))

    # Enforce max items
    count_result = await db.execute(
        select(func.count(ReadingListItem.id)).where(
            ReadingListItem.list_id == list_id
        )
    )
    count = count_result.scalar() or 0
    if count >= MAX_ITEMS_PER_LIST:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum of {MAX_ITEMS_PER_LIST} items per list reached",
        )

    # Get next sort order
    max_order_result = await db.execute(
        select(func.coalesce(func.max(ReadingListItem.sort_order), -1)).where(
            ReadingListItem.list_id == list_id
        )
    )
    next_order = (max_order_result.scalar() or 0) + 1

    stmt = (
        pg_insert(ReadingListItem)
        .values(
            list_id=list_id,
            ebook_id=body.ebook_id,
            liberlibrary_content_id=body.liberlibrary_content_id,
            source_type=body.source_type,
            sort_order=next_order,
        )
        .on_conflict_do_nothing(constraint="uq_reading_list_items_list_ebook")
    )
    await db.execute(stmt)
    await db.commit()

    return {"status": "added", "list_id": list_id, "ebook_id": body.ebook_id}


@router.delete("/{list_id}/items/{ebook_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_item_from_list(
    list_id: int,
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Remove a book from a reading list."""
    await _get_owned_list(list_id, current_user.id, db)

    await db.execute(
        delete(ReadingListItem).where(
            ReadingListItem.list_id == list_id,
            ReadingListItem.ebook_id == ebook_id,
        )
    )
    await db.commit()
    return None


@router.put("/{list_id}/items/reorder")
async def reorder_list_items(
    list_id: int,
    body: ReorderRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Bulk update sort_order for items in a reading list."""
    await _get_owned_list(list_id, current_user.id, db)

    for item in body.items:
        await db.execute(
            update(ReadingListItem)
            .where(
                ReadingListItem.list_id == list_id,
                ReadingListItem.ebook_id == item.ebook_id,
            )
            .values(sort_order=item.sort_order)
        )
    await db.commit()

    return {"status": "reordered", "list_id": list_id}


# ============================================================================
# Public endpoint (no auth required)
# ============================================================================

@public_router.get("/{share_token}", response_model=ReadingListDetailResponse)
async def get_shared_list(
    share_token: str,
    db: AsyncSession = Depends(get_db),
):
    """Get a publicly shared reading list by its share token (no auth required)."""
    try:
        uuid_lib.UUID(share_token)
    except (ValueError, AttributeError):
        raise HTTPException(status_code=404, detail=error_detail("SHARED_LIST_NOT_FOUND"))

    result = await db.execute(
        select(PatronReadingList)
        .where(
            PatronReadingList.share_token == share_token,
            PatronReadingList.is_public == True,
        )
    )
    reading_list = result.scalar_one_or_none()
    if not reading_list:
        raise HTTPException(status_code=404, detail=error_detail("SHARED_LIST_NOT_FOUND"))

    # Get patron display name for public view
    from ....models.user import User as UserModel
    user_result = await db.execute(
        select(UserModel.first_name, UserModel.last_name).where(UserModel.id == reading_list.patron_id)
    )
    user_row = user_result.one_or_none()
    patron_name = f"{user_row[0]} {user_row[1]}" if user_row else None

    return await _build_detail_response(reading_list, db, patron_name=patron_name)
