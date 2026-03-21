"""
Staff Author Lists API
CRUD for librarian-curated author lists + public endpoint for the browse page.
"""
from typing import List, Optional
from datetime import datetime, timezone
import re

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.exc import IntegrityError
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....models.staff_author_list import StaffAuthorList, StaffAuthorListItem
from ....models.indie_author import IndieAuthor, AuthorVerificationStatus
from ....models.user import User
from ..dependencies import require_staff
from .error_codes import error_detail

router = APIRouter(prefix="/indie", tags=["indie-staff-author-lists"])


# -- Schemas -------------------------------------------------------------------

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


# -- Staff CRUD ----------------------------------------------------------------

@router.get("/staff/author-lists", response_model=List[StaffAuthorListResponse])
async def list_staff_author_lists(
    active_only: bool = Query(False),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List all staff author lists (staff only)."""
    query = (
        select(StaffAuthorList)
        .options(selectinload(StaffAuthorList.items))
        .order_by(StaffAuthorList.display_order)
    )
    if active_only:
        query = query.where(StaffAuthorList.is_active == True)
    result = await db.execute(query)
    lists = result.scalars().all()
    return [
        StaffAuthorListResponse(
            id=l.id, title=l.title, description=l.description,
            slug=l.slug, is_active=l.is_active, display_order=l.display_order,
            items_count=len(l.items) if l.items else 0, created_at=l.created_at,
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
        raise HTTPException(status_code=404, detail=error_detail("AUTHOR_LIST_NOT_FOUND"))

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

    author_list = StaffAuthorList(
        title=body.title, description=body.description, slug=slug,
        is_active=body.is_active, display_order=body.display_order,
        created_by_id=staff_user.id,
    )
    db.add(author_list)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        slug = f"{slug}-{int(datetime.now(timezone.utc).timestamp())}"
        author_list.slug = slug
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
        raise HTTPException(status_code=404, detail=error_detail("AUTHOR_LIST_NOT_FOUND"))

    is_admin = staff_user.role in ("ADMIN", "SUPER_ADMIN")
    if author_list.created_by_id != staff_user.id and not is_admin:
        raise HTTPException(status_code=403, detail=error_detail("OWN_LIST_ONLY_EDIT"))

    update_data = body.model_dump(exclude_unset=True)
    if "title" in update_data:
        update_data["slug"] = _slugify(update_data["title"])
    for field, value in update_data.items():
        setattr(author_list, field, value)

    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        if "title" in update_data:
            author_list.slug = f"{_slugify(update_data['title'])}-{int(datetime.now(timezone.utc).timestamp())}"
            await db.commit()
        else:
            raise HTTPException(status_code=409, detail=error_detail("SLUG_CONFLICT"))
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
        raise HTTPException(status_code=404, detail=error_detail("AUTHOR_LIST_NOT_FOUND"))

    is_admin = staff_user.role in ("ADMIN", "SUPER_ADMIN")
    if author_list.created_by_id != staff_user.id and not is_admin:
        raise HTTPException(status_code=403, detail=error_detail("OWN_LIST_ONLY_DELETE"))

    await db.delete(author_list)
    await db.commit()


# -- Item management -----------------------------------------------------------

@router.post("/staff/author-lists/{list_id}/authors", response_model=StaffAuthorListItemResponse, status_code=201)
async def add_author_to_list(
    list_id: int,
    body: AddAuthorToList,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Add an author to a list."""
    list_q = select(StaffAuthorList).where(StaffAuthorList.id == list_id)
    list_result = await db.execute(list_q)
    author_list = list_result.scalar_one_or_none()
    if not author_list:
        raise HTTPException(status_code=404, detail=error_detail("AUTHOR_LIST_NOT_FOUND"))

    author_q = select(IndieAuthor).where(
        IndieAuthor.id == body.author_id,
        IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED,
    )
    author_result = await db.execute(author_q)
    author = author_result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail=error_detail("VERIFIED_AUTHOR_NOT_FOUND"))

    dup_q = select(StaffAuthorListItem).where(
        StaffAuthorListItem.list_id == list_id,
        StaffAuthorListItem.author_id == body.author_id,
    )
    if (await db.execute(dup_q)).scalar_one_or_none():
        raise HTTPException(status_code=409, detail=error_detail("AUTHOR_ALREADY_IN_LIST"))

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
        raise HTTPException(status_code=404, detail=error_detail("AUTHOR_NOT_IN_LIST"))

    await db.delete(item)
    await db.commit()


# -- Public endpoint -----------------------------------------------------------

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
