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


@router.get("/patrons/{patron_id}/tags", response_model=list[PatronTagResponse])
async def get_patron_tags(
    patron_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get all tags assigned to a patron."""
    # Verify patron exists
    patron_result = await db.execute(select(User).where(User.id == patron_id))
    if not patron_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Patron not found")

    result = await db.execute(
        select(PatronTag, Tag)
        .join(Tag, PatronTag.tag_id == Tag.id)
        .where(PatronTag.patron_id == patron_id)
        .order_by(Tag.name)
    )

    return [
        PatronTagResponse(
            id=pt.id,
            tag_id=tag.id,
            tag_name=tag.name,
            tag_color=tag.color,
            assigned_at=pt.assigned_at,
            notes=pt.notes,
        )
        for pt, tag in result.all()
    ]


@router.post("/patrons/{patron_id}/tags", response_model=PatronTagResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("60/minute")
async def assign_tag_to_patron(
    request: Request,
    patron_id: int,
    assignment: PatronTagAssignment,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Assign a tag to a patron."""
    # Verify patron exists
    patron_result = await db.execute(select(User).where(User.id == patron_id))
    if not patron_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Patron not found")

    # Verify tag exists and is active
    tag_result = await db.execute(select(Tag).where(Tag.id == assignment.tag_id, Tag.is_active == True))
    tag = tag_result.scalar_one_or_none()
    if not tag:
        raise HTTPException(status_code=404, detail="Tag not found or inactive")

    # Check if already assigned
    existing = await db.execute(
        select(PatronTag).where(
            PatronTag.patron_id == patron_id,
            PatronTag.tag_id == assignment.tag_id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tag already assigned to this patron",
        )

    patron_tag = PatronTag(
        patron_id=patron_id,
        tag_id=assignment.tag_id,
        assigned_by_id=staff_user.id,
        notes=assignment.notes,
    )
    db.add(patron_tag)
    await db.commit()
    await db.refresh(patron_tag)

    return PatronTagResponse(
        id=patron_tag.id,
        tag_id=tag.id,
        tag_name=tag.name,
        tag_color=tag.color,
        assigned_at=patron_tag.assigned_at,
        notes=patron_tag.notes,
    )


@router.delete("/patrons/{patron_id}/tags/{tag_id}", status_code=status.HTTP_204_NO_CONTENT)
@router.get("/patrons/{patron_id}/tags/{tag_id}", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("60/minute")
async def remove_tag_from_patron(
    request: Request,
    patron_id: int,
    tag_id: int,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Remove a tag from a patron."""
    result = await db.execute(
        select(PatronTag).where(
            PatronTag.patron_id == patron_id,
            PatronTag.tag_id == tag_id,
        )
    )
    patron_tag = result.scalar_one_or_none()

    if not patron_tag:
        raise HTTPException(status_code=404, detail="Tag assignment not found")

    await db.delete(patron_tag)
    await db.commit()


@router.post("/tags/bulk-assign", response_model=BulkTagAssignmentResponse)
@router.get("/tags/bulk-assign", response_model=BulkTagAssignmentResponse)
@limiter.limit("10/minute")
async def bulk_assign_tag(
    request: Request,
    assignment: BulkTagAssignment,
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Assign a tag to multiple patrons at once."""
    # Verify tag exists and is active
    tag_result = await db.execute(select(Tag).where(Tag.id == assignment.tag_id, Tag.is_active == True))
    tag = tag_result.scalar_one_or_none()
    if not tag:
        raise HTTPException(status_code=404, detail="Tag not found or inactive")

    assigned_count = 0
    skipped_count = 0

    for patron_id in assignment.patron_ids:
        # Check if patron exists
        patron_result = await db.execute(select(User).where(User.id == patron_id))
        if not patron_result.scalar_one_or_none():
            skipped_count += 1
            continue

        # Check if already assigned
        existing = await db.execute(
            select(PatronTag).where(
                PatronTag.patron_id == patron_id,
                PatronTag.tag_id == assignment.tag_id,
            )
        )
        if existing.scalar_one_or_none():
            skipped_count += 1
            continue

        patron_tag = PatronTag(
            patron_id=patron_id,
            tag_id=assignment.tag_id,
            assigned_by_id=staff_user.id,
            notes=assignment.notes,
        )
        db.add(patron_tag)
        assigned_count += 1

    await db.commit()

    return BulkTagAssignmentResponse(
        assigned=assigned_count,
        skipped=skipped_count,
        total_requested=len(assignment.patron_ids),
    )


