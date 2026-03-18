"""
Indie Admin Analytics API

Platform-wide analytics:
- Overview stats (authors, ebooks, borrows, revenue)
- Top performing books and authors
- Submission pipeline stats
"""

import logging
from typing import List
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from ...core.database import get_db
from ...models.user import User, UserRole
from ...models.indie_author import (
    IndieAuthor, AuthorVerificationStatus, IndieEbook, EbookSubmissionStatus,
    IndieEbookBorrow, BorrowStatus, RoyaltyTransaction, AuthorBalance,
)
from .auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/admin/analytics", tags=["indie-admin-analytics"])


class PlatformOverview(BaseModel):
    total_authors: int
    verified_authors: int
    total_ebooks: int
    approved_ebooks: int
    total_borrows: int
    active_borrows: int
    total_revenue: float


class TopBook(BaseModel):
    id: int
    title: str
    author_pen_name: str
    borrow_count: int


class TopAuthor(BaseModel):
    id: int
    pen_name: str
    ebook_count: int
    total_borrows: int
    total_earnings: float


class AnalyticsDashboard(BaseModel):
    overview: PlatformOverview
    top_books: List[TopBook]
    top_authors: List[TopAuthor]


def _require_admin(user: User):
    if user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR, UserRole.STAFF]:
        raise HTTPException(status_code=403, detail="Admin access required")


@router.get("/dashboard", response_model=AnalyticsDashboard)
async def get_analytics_dashboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _require_admin(current_user)

    total_authors = (await db.execute(select(func.count(IndieAuthor.id)))).scalar() or 0
    verified = (await db.execute(
        select(func.count(IndieAuthor.id)).where(IndieAuthor.verification_status == AuthorVerificationStatus.VERIFIED)
    )).scalar() or 0
    total_ebooks = (await db.execute(select(func.count(IndieEbook.id)))).scalar() or 0
    approved = (await db.execute(
        select(func.count(IndieEbook.id)).where(IndieEbook.submission_status == EbookSubmissionStatus.APPROVED)
    )).scalar() or 0
    total_borrows = (await db.execute(select(func.count(IndieEbookBorrow.id)))).scalar() or 0
    active_borrows = (await db.execute(
        select(func.count(IndieEbookBorrow.id)).where(IndieEbookBorrow.status == BorrowStatus.ACTIVE)
    )).scalar() or 0
    total_revenue = (await db.execute(
        select(func.coalesce(func.sum(RoyaltyTransaction.amount), 0))
    )).scalar() or 0

    overview = PlatformOverview(
        total_authors=total_authors, verified_authors=verified,
        total_ebooks=total_ebooks, approved_ebooks=approved,
        total_borrows=total_borrows, active_borrows=active_borrows,
        total_revenue=float(total_revenue),
    )

    # Top books by borrow count
    top_books_q = await db.execute(
        select(IndieEbook.id, IndieEbook.title, IndieEbook.author_id, func.count(IndieEbookBorrow.id).label("cnt"))
        .outerjoin(IndieEbookBorrow, IndieEbookBorrow.ebook_id == IndieEbook.id)
        .group_by(IndieEbook.id, IndieEbook.title, IndieEbook.author_id)
        .order_by(func.count(IndieEbookBorrow.id).desc())
        .limit(10)
    )
    top_books = []
    for row in top_books_q:
        author = await db.get(IndieAuthor, row.author_id)
        top_books.append(TopBook(
            id=row.id, title=row.title,
            author_pen_name=author.pen_name if author else "Unknown",
            borrow_count=row.cnt,
        ))

    # Top authors by earnings
    top_authors_q = await db.execute(
        select(IndieAuthor.id, IndieAuthor.pen_name)
        .order_by(IndieAuthor.id.desc())
        .limit(10)
    )
    top_authors = []
    for row in top_authors_q:
        ebook_count = (await db.execute(
            select(func.count(IndieEbook.id)).where(IndieEbook.author_id == row.id)
        )).scalar() or 0
        borrow_count = (await db.execute(
            select(func.count(IndieEbookBorrow.id))
            .join(IndieEbook, IndieEbookBorrow.ebook_id == IndieEbook.id)
            .where(IndieEbook.author_id == row.id)
        )).scalar() or 0
        bal = (await db.execute(
            select(AuthorBalance).where(AuthorBalance.author_id == row.id)
        )).scalar()
        top_authors.append(TopAuthor(
            id=row.id, pen_name=row.pen_name,
            ebook_count=ebook_count, total_borrows=borrow_count,
            total_earnings=float(bal.total_earned) if bal else 0.0,
        ))

    top_authors.sort(key=lambda x: x.total_earnings, reverse=True)

    return AnalyticsDashboard(overview=overview, top_books=top_books, top_authors=top_authors)
