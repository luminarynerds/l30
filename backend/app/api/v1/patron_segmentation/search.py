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


@router.get("/patrons/by-tag/{tag_id}")
async def get_patrons_by_tag(
    tag_id: int,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get all patrons with a specific tag."""
    # Verify tag exists
    tag = await get_or_404(db, Tag, tag_id, "Tag not found")

    # Count total
    count_result = await db.execute(
        select(func.count(PatronTag.id)).where(PatronTag.tag_id == tag_id)
    )
    total = count_result.scalar() or 0

    # Get patrons
    result = await db.execute(
        select(User)
        .join(PatronTag, PatronTag.patron_id == User.id)
        .where(PatronTag.tag_id == tag_id)
        .order_by(User.last_name, User.first_name)
        .offset(offset)
        .limit(limit)
    )
    patrons = result.scalars().all()

    return {
        "tag": {"id": tag.id, "name": tag.name, "color": tag.color},
        "patrons": [
            {
                "id": p.id,
                "first_name": p.first_name,
                "last_name": p.last_name,
                "email": p.email,
                "library_card": p.library_card,
                "is_active": p.is_active,
            }
            for p in patrons
        ],
        "total": total,
    }


@router.get("/patrons/by-group/{group_id}")
async def get_patrons_by_group(
    group_id: int,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    staff_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Get all patrons in a specific group."""
    # Verify group exists
    group = await get_or_404(db, PatronGroup, group_id, "Group not found")

    # Count total
    count_result = await db.execute(
        select(func.count(PatronGroupMember.id)).where(PatronGroupMember.group_id == group_id)
    )
    total = count_result.scalar() or 0

    # Get patrons
    result = await db.execute(
        select(User, PatronGroupMember)
        .join(PatronGroupMember, PatronGroupMember.patron_id == User.id)
        .where(PatronGroupMember.group_id == group_id)
        .order_by(User.last_name, User.first_name)
        .offset(offset)
        .limit(limit)
    )

    return {
        "group": {"id": group.id, "name": group.name},
        "patrons": [
            {
                "id": p.id,
                "first_name": p.first_name,
                "last_name": p.last_name,
                "email": p.email,
                "library_card": p.library_card,
                "is_active": p.is_active,
                "role_in_group": m.role,
            }
            for p, m in result.all()
        ],
        "total": total,
    }
