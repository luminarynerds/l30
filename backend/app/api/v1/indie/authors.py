"""
Indie Author Portal - Author Registration and Profile Management

This module provides endpoints for:
- Author registration
- Profile viewing and editing
- Dashboard statistics

Related modules:
- indie_ebooks.py: Ebook creation and management
- indie_review.py: Staff review workflow
- indie_catalog.py: Public catalog browsing
- indie_lending.py: Borrowing and returns
- indie_marc.py: MARC cataloging and export
"""
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.config import get_settings
from ....core.database import get_db
from ....core.rate_limit import limiter
from ....models.user import User
from ....models.indie_author import (
    IndieAuthor, IndieEbook,
    AuthorVerificationStatus, EbookSubmissionStatus
)
from ....schemas.indie_author import (
    IndieAuthorCreate, IndieAuthorUpdate, IndieAuthorResponse,
    AuthorDashboardStats
)
from ....services.metislib_client import get_metislib_client
from ....services.metislib_errors import (
    MetisLibError, MetisLibUnavailable, MetisLibNotFound, MetisLibValidationError
)
from ....utils.patron_hash import generate_patron_hash
from ..auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie", tags=["indie-authors"])


# ============================================================================
# Helper Functions
# ============================================================================

async def get_author_profile(user: User, db: AsyncSession) -> IndieAuthor:
    """Get author profile for current user, raise 404 if not found."""
    result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == user.id)
    )
    author = result.scalar_one_or_none()
    if not author:
        raise HTTPException(status_code=404, detail="Author profile not found")
    return author


# ============================================================================
# Author Profile Endpoints
# ============================================================================

@router.get("/authors/register", response_model=dict)
async def get_registration_info(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Get indie author registration information and status.

    Returns registration requirements and current user's author status.
    """
    existing = await db.execute(
        select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
    )
    author = existing.scalar_one_or_none()

    return {
        "can_register": author is None,
        "is_registered": author is not None,
        "registration_status": author.verification_status if author else None,
        "agreement_version": "1.0",
        "agreement_accepted": author.agreement_accepted if author else False,
    }


@router.post("/authors/register", response_model=IndieAuthorResponse, status_code=status.HTTP_201_CREATED)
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
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        patron_hash = generate_patron_hash(current_user.id)
        try:
            return await client._request(
                "POST", "/authors/register",
                json_body=author_data.model_dump(),
                patron_hash=patron_hash,
            )
        except MetisLibValidationError as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))
    else:
        # Check if already registered
        existing = await db.execute(
            select(IndieAuthor).where(IndieAuthor.user_id == current_user.id)
        )
        if existing.scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You are already registered as an author")

        # Create author profile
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

        logger.info("New indie author registered: %s (user_id=%s)", author.pen_name, current_user.id)

        return author


@router.get("/authors/me", response_model=IndieAuthorResponse)
async def get_my_author_profile(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get current user's author profile."""
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        patron_hash = generate_patron_hash(current_user.id)
        try:
            return await client._request("GET", "/authors/me", patron_hash=patron_hash)
        except MetisLibNotFound:
            raise HTTPException(status_code=404, detail="Author profile not found")
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))
    else:
        return await get_author_profile(current_user, db)


@router.patch("/authors/me", response_model=IndieAuthorResponse)
async def update_my_author_profile(
    update_data: IndieAuthorUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update current user's author profile."""
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        patron_hash = generate_patron_hash(current_user.id)
        try:
            return await client._request(
                "PATCH", "/authors/me",
                json_body=update_data.model_dump(exclude_unset=True),
                patron_hash=patron_hash,
            )
        except MetisLibNotFound:
            raise HTTPException(status_code=404, detail="Author profile not found")
        except MetisLibValidationError as e:
            raise HTTPException(status_code=400, detail=str(e))
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))
    else:
        author = await get_author_profile(current_user, db)

        update_dict = update_data.model_dump(exclude_unset=True)
        for field, value in update_dict.items():
            setattr(author, field, value)

        await db.commit()
        await db.refresh(author)

        return author


@router.get("/authors/me/dashboard", response_model=AuthorDashboardStats)
async def get_author_dashboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get dashboard statistics for the author."""
    settings = get_settings()
    if settings.metislib_enabled:
        client = get_metislib_client()
        patron_hash = generate_patron_hash(current_user.id)
        try:
            return await client._request("GET", "/authors/me/dashboard", patron_hash=patron_hash)
        except MetisLibNotFound:
            raise HTTPException(status_code=404, detail="Author profile not found")
        except MetisLibUnavailable:
            raise HTTPException(status_code=503, detail="Indie ebook service temporarily unavailable")
        except MetisLibError as e:
            raise HTTPException(status_code=502, detail=str(e))
    else:
        author = await get_author_profile(current_user, db)

        # Get book stats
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
