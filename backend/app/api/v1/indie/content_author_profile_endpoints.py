"""
Indie Content Management - Consolidated Author & Ebook Management

Unified endpoints for:
- Author registration and profile management
- Author dashboard and statistics
- Ebook creation and metadata management
- File upload and validation
- Submission workflow
- Lending configuration
- Version history management
- Ebook deletion

This module consolidates indie_authors.py and indie_ebooks.py
for better code organization and reduced duplication.
"""
import logging
from datetime import datetime, timezone
from typing import Optional
from io import BytesIO

from fastapi import APIRouter, Depends, HTTPException, Request, Query, UploadFile, File, BackgroundTasks, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....core.rate_limit import limiter
from ....models.user import User
from ....models.indie_author import (
    IndieAuthor, IndieEbook, IndieEbookVersion,
    AuthorVerificationStatus, EbookSubmissionStatus
)
from ....schemas.indie_author import (
    IndieAuthorCreate, IndieAuthorUpdate, IndieAuthorResponse,
    AuthorDashboardStats,
    IndieEbookCreate, IndieEbookUpdate, IndieEbookResponse,
    IndieEbookLendingConfig, FileUploadResponse, AuthorEbookSummary,
    IndieEbookVersionResponse, IndieEbookVersionListResponse,
    IndieEbookRevertRequest, IndieEbookRevertResponse,
    IndieEbookDeleteRequest, IndieEbookDeleteResponse, FileCleanupDetail
)
from ..auth import get_current_user
from ....services.indie_ebook_service import get_file_service
from ....services.metislib_client import get_metislib_client
from ....services.metislib_errors import (
    MetisLibError, MetisLibUnavailable, MetisLibNotFound, MetisLibValidationError
)
from ....utils.patron_hash import generate_patron_hash
from ....services.virus_scanner import get_virus_scanner, ScanResult
from ....core.file_validation import validate_file_type, validate_file_size
from .._core.indie_common import (
    get_author_profile, get_author_ebook, check_duplicate_title,
    log_author_action, log_ebook_action
)

logger = logging.getLogger(__name__)


router = APIRouter()


@router.post("/authors/register", response_model=IndieAuthorResponse)
@limiter.limit("5/hour")
async def register_as_author(
    request: Request,
    author_data: IndieAuthorCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Register current user as an indie author.
    Requires accepting the author agreement.
    """
    existing = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="You are already registered as an author")

    author = IndieAuthor(
        user_id=current_user.id,
        pen_name=author_data.pen_name,
        bio=author_data.bio,
        website_url=author_data.website_url,
        goodreads_url=author_data.goodreads_url,
        amazon_author_url=author_data.amazon_author_url,
        agreement_accepted=True,
        agreement_accepted_at=datetime.now(timezone.utc),
        agreement_version="1.0",
        verification_status=AuthorVerificationStatus.PENDING
    )

    db.add(author)
    await db.commit()
    await db.refresh(author)

    log_author_action("author_registered", author.id, current_user.id)

    return author


@router.get("/authors/me", response_model=IndieAuthorResponse)
async def get_my_author_profile(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's author profile."""
    return await get_author_profile(current_user, db)


@router.patch("/authors/me", response_model=IndieAuthorResponse)
async def update_my_author_profile(
    update_data: IndieAuthorUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update current user's author profile."""
    author = await get_author_profile(current_user, db)

    update_dict = update_data.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(author, field, value)

    await db.commit()
    await db.refresh(author)

    log_author_action("author_updated", author.id, current_user.id)

    return author


@router.get("/authors/me/dashboard", response_model=AuthorDashboardStats)
async def get_author_dashboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get dashboard statistics for the author."""
    author = await get_author_profile(current_user, db)

    result = await db.execute(
        select(
            func.count(IndieEbook.id).label("total"),
            func.count(IndieEbook.id).filter(
                IndieEbook.submission_status == EbookSubmissionStatus.APPROVED
            ).label("published"),
            func.count(IndieEbook.id).filter(
                IndieEbook.submission_status.in_([
                    EbookSubmissionStatus.SUBMITTED,
                    EbookSubmissionStatus.AI_REVIEW,
                    EbookSubmissionStatus.STAFF_REVIEW
                ])
            ).label("pending"),
            func.sum(IndieEbook.total_borrows).label("total_borrows"),
            func.sum(IndieEbook.current_borrows).label("current_borrows"),
            func.avg(IndieEbook.average_rating).label("avg_rating"),
            func.sum(IndieEbook.rating_count).label("total_ratings")
        ).where(IndieEbook.author_id == author.id)
    )
    stats = result.one()

    return AuthorDashboardStats(
        total_books=stats.total or 0,
        published_books=stats.published or 0,
        pending_review=stats.pending or 0,
        total_borrows=stats.total_borrows or 0,
        current_borrows=stats.current_borrows or 0,
        average_rating=float(stats.avg_rating) if stats.avg_rating else None,
        total_ratings=stats.total_ratings or 0,
        trust_level=author.trust_level,
        verification_status=author.verification_status
    )


