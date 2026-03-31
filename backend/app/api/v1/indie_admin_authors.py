"""
Indie Admin Authors API

Author management for admins:
- List/search/filter authors
- Verify, suspend, reinstate authors
- View author details and stats
"""

import logging
from ._core.indie_audit import log_indie_action
from typing import Optional, List
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_

from ...core.database import get_db
from ...models.user import User
from ...models.indie_author import (
    IndieAuthor, AuthorVerificationStatus, IndieEbook, EbookSubmissionStatus,
    RoyaltyTransaction, AuthorBalance,
)
from .auth import get_current_user
from ._core.indie_auth import check_indie_admin
from .indie.error_codes import error_detail, PAGE_DEFAULT, PAGE_SIZE_DEFAULT, PAGE_SIZE_MAX

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/admin/authors", tags=["indie-admin-authors"])


class AuthorListItem(BaseModel):
    id: int
    pen_name: str
    user_id: int
    verification_status: str
    stripe_account_id: Optional[str] = None
    total_ebooks: int
    total_earnings: float
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class AuthorListResponse(BaseModel):
    authors: List[AuthorListItem]
    total: int
    page: int
    page_size: int



@router.get("", response_model=AuthorListResponse)
async def list_authors(
    page: int = Query(PAGE_DEFAULT, ge=1),
    page_size: int = Query(PAGE_SIZE_DEFAULT, ge=1, le=PAGE_SIZE_MAX),
    search: Optional[str] = None,
    status: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    check_indie_admin(current_user)

    query = select(IndieAuthor)
    count_query = select(func.count(IndieAuthor.id))

    if search:
        safe_search = search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(IndieAuthor.pen_name.ilike(f"%{safe_search}%"))
        count_query = count_query.where(IndieAuthor.pen_name.ilike(f"%{safe_search}%"))
    if status:
        query = query.where(IndieAuthor.verification_status == status)
        count_query = count_query.where(IndieAuthor.verification_status == status)

    total = (await db.execute(count_query)).scalar() or 0
    offset = (page - 1) * page_size
    result = await db.execute(query.offset(offset).limit(page_size).order_by(IndieAuthor.id.desc()))
    authors = result.scalars().all()

    items = []
    for a in authors:
        ebook_count = (await db.execute(
            select(func.count(IndieEbook.id)).where(IndieEbook.author_id == a.id)
        )).scalar() or 0
        bal = (await db.execute(
            select(AuthorBalance).where(AuthorBalance.author_id == a.id)
        )).scalar()
        items.append(AuthorListItem(
            id=a.id, pen_name=a.pen_name, user_id=a.user_id,
            verification_status=a.verification_status.value if hasattr(a.verification_status, 'value') else str(a.verification_status),
            stripe_account_id=a.stripe_account_id,
            total_ebooks=ebook_count,
            total_earnings=float(bal.available_balance + bal.paid_balance) if bal else 0.0,
            created_at=a.agreement_accepted_at,
        ))

    return AuthorListResponse(authors=items, total=total, page=page, page_size=page_size)


class AuthorEbookItem(BaseModel):
    id: int
    title: str
    submission_status: str
    cover_url: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


@router.get("/{author_id}/ebooks", response_model=List[AuthorEbookItem])
async def list_author_ebooks(
    author_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all ebooks for a specific author (staff use)."""
    check_indie_admin(current_user)
    author = await db.get(IndieAuthor, author_id)
    if not author:
        raise HTTPException(status_code=404, detail=error_detail("AUTHOR_NOT_FOUND"))
    result = await db.execute(
        select(IndieEbook).where(IndieEbook.author_id == author_id).order_by(IndieEbook.id.desc())
    )
    ebooks = result.scalars().all()
    return [
        AuthorEbookItem(
            id=e.id,
            title=e.title,
            submission_status=e.submission_status.value if hasattr(e.submission_status, 'value') else str(e.submission_status),
            cover_url=e.cover_url,
            created_at=e.created_at if hasattr(e, 'created_at') else None,
        )
        for e in ebooks
    ]


@router.post("/{author_id}/verify", response_model=dict)
async def verify_author(
    author_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    check_indie_admin(current_user)
    author = await db.get(IndieAuthor, author_id)
    if not author:
        raise HTTPException(status_code=404, detail=error_detail("AUTHOR_NOT_FOUND"))
    author.verification_status = AuthorVerificationStatus.VERIFIED
    await db.commit()
    await log_indie_action(db, current_user.id, "INDIE_AUTHOR_VERIFIED", "indie_author", author_id, {"pen_name": author.pen_name}, target_user_id=author.user_id)
    return {"status": "verified", "author_id": author_id}


@router.post("/{author_id}/suspend", response_model=dict)
async def suspend_author(
    author_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    check_indie_admin(current_user)
    author = await db.get(IndieAuthor, author_id)
    if not author:
        raise HTTPException(status_code=404, detail=error_detail("AUTHOR_NOT_FOUND"))
    author.verification_status = AuthorVerificationStatus.SUSPENDED
    await db.commit()
    await log_indie_action(db, current_user.id, "INDIE_AUTHOR_SUSPENDED", "indie_author", author_id, {"pen_name": author.pen_name}, target_user_id=author.user_id)
    return {"status": "suspended", "author_id": author_id}


@router.post("/{author_id}/reinstate", response_model=dict)
async def reinstate_author(
    author_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    check_indie_admin(current_user)
    author = await db.get(IndieAuthor, author_id)
    if not author:
        raise HTTPException(status_code=404, detail=error_detail("AUTHOR_NOT_FOUND"))
    author.verification_status = AuthorVerificationStatus.VERIFIED
    await db.commit()
    await log_indie_action(db, current_user.id, "INDIE_AUTHOR_REINSTATED", "indie_author", author_id, {"pen_name": author.pen_name}, target_user_id=author.user_id)
    return {"status": "reinstated", "author_id": author_id}
