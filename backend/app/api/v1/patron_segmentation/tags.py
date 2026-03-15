from datetime import datetime
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....core.shortcuts import get_or_404
from ....core.rate_limit import limiter
from ....models.circulation import Checkout, CheckoutStatus
from ....models.fine import Fine, FineStatus
from ....models.patron_segmentation import *
from ....models.user import User, UserRole
from ..dependencies import is_admin, require_admin, require_staff
from app.core.datetime_utils import utc_now

router = APIRouter()

from .common import *

# =============================================================================


@router.get("/tags", response_model=TagListResponse)
async def list_tags(
    search: Optional[str] = Query(None, description="Search by tag name"),
    include_inactive: bool = Query(False, description="Include inactive tags"),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """List all tags with patron counts."""
    query = select(Tag)
    count_query = select(func.count(Tag.id))

    if not include_inactive:
        query = query.where(Tag.is_active == True)
        count_query = count_query.where(Tag.is_active == True)

    if search:
        query = query.where(Tag.name.ilike(f"%{search}%"))
        count_query = count_query.where(Tag.name.ilike(f"%{search}%"))

    # Get total count
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Get tags with patron counts
    result = await db.execute(query.order_by(Tag.name))
    tags = result.scalars().all()

    # Calculate patron counts for each tag
    tag_responses = []
    for tag in tags:
        count_result = await db.execute(
            select(func.count(PatronTag.id)).where(PatronTag.tag_id == tag.id)
        )
        patron_count = count_result.scalar() or 0
        tag_responses.append(TagResponse(
            id=tag.id,
            name=tag.name,
            color=tag.color,
            description=tag.description,
            is_custom=tag.is_custom,
            is_active=tag.is_active,
            created_at=tag.created_at,
            patron_count=patron_count,
        ))

    return TagListResponse(tags=tag_responses, total=total)


@router.post("/tags", response_model=TagResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("30/minute")
async def create_tag(
    request: Request,
    tag_data: TagCreate,
    staff_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Create a custom tag (admin only)."""
    # Check for duplicate name
    existing = await db.execute(select(Tag).where(Tag.name.ilike(tag_data.name)))
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A tag with this name already exists",
        )

    # Validate color
    valid_colors = [c.value for c in TagColor]
    if tag_data.color not in valid_colors:
        tag_data.color = TagColor.BLUE.value

    tag = Tag(
        name=tag_data.name,
        color=tag_data.color,
        description=tag_data.description,
        is_custom=True,
        created_by_id=staff_user.id,
    )
    db.add(tag)
    await db.commit()
    await db.refresh(tag)

    return TagResponse(
        id=tag.id,
        name=tag.name,
        color=tag.color,
        description=tag.description,
        is_custom=tag.is_custom,
        is_active=tag.is_active,
        created_at=tag.created_at,
        patron_count=0,
    )


@router.put("/tags/{tag_id}", response_model=TagResponse)
@limiter.limit("30/minute")
async def update_tag(
    request: Request,
    tag_id: int,
    tag_data: TagUpdate,
    staff_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Update a tag (admin only)."""
    tag = await get_or_404(db, Tag, tag_id, "Tag not found")

    # Check for duplicate name if changing
    if tag_data.name and tag_data.name != tag.name:
        existing = await db.execute(
            select(Tag).where(Tag.name.ilike(tag_data.name), Tag.id != tag_id)
        )
        if existing.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A tag with this name already exists",
            )

    update_data = tag_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(tag, field, value)

    await db.commit()
    await db.refresh(tag)

    # Get patron count
    count_result = await db.execute(
        select(func.count(PatronTag.id)).where(PatronTag.tag_id == tag.id)
    )
    patron_count = count_result.scalar() or 0

    return TagResponse(
        id=tag.id,
        name=tag.name,
        color=tag.color,
        description=tag.description,
        is_custom=tag.is_custom,
        is_active=tag.is_active,
        created_at=tag.created_at,
        patron_count=patron_count,
    )


@router.delete("/tags/{tag_id}", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("10/minute")
async def delete_tag(
    request: Request,
    tag_id: int,
    staff_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Delete a custom tag (admin only). System tags cannot be deleted."""
    tag = await get_or_404(db, Tag, tag_id, "Tag not found")

    if not tag.is_custom:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="System tags cannot be deleted",
        )

    await db.delete(tag)
    await db.commit()


@router.get("/tags/seed", response_model=TagListResponse)
@router.post("/tags/seed", response_model=TagListResponse)
async def seed_system_tags(
    staff_user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Seed system tags if they don't exist (admin only)."""
    created_tags = []

    for tag_data in SYSTEM_TAGS:
        existing = await db.execute(select(Tag).where(Tag.name == tag_data["name"]))
        if not existing.scalar_one_or_none():
            tag = Tag(**tag_data)
            db.add(tag)
            created_tags.append(tag)

    await db.commit()

    # Refresh and return all system tags
    result = await db.execute(select(Tag).where(Tag.is_custom == False).order_by(Tag.name))
    tags = result.scalars().all()

    tag_responses = []
    for tag in tags:
        count_result = await db.execute(
            select(func.count(PatronTag.id)).where(PatronTag.tag_id == tag.id)
        )
        patron_count = count_result.scalar() or 0
        tag_responses.append(TagResponse(
            id=tag.id,
            name=tag.name,
            color=tag.color,
            description=tag.description,
            is_custom=tag.is_custom,
            is_active=tag.is_active,
            created_at=tag.created_at,
            patron_count=patron_count,
        ))

    return TagListResponse(tags=tag_responses, total=len(tag_responses))


