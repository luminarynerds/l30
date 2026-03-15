import logging
from datetime import datetime, timedelta
from typing import List, Optional
from xml.etree import ElementTree as ET
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field
from sqlalchemy import select, func, or_, and_, desc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from ....core.database import get_db
from ....models.indie_author import *
from app.core.datetime_utils import utc_now
from ..auth import get_current_user, get_current_user_optional

logger = logging.getLogger(__name__)
router = APIRouter()

from .common import *

# ============================================================================

@router.get("/author/register", response_model=AuthorRegistrationInfoResponse)
async def get_author_registration_info():
    """
    Get public author registration information (unauthenticated).

    Returns registration requirements, tiers, and benefits for prospective authors.
    """
    return AuthorRegistrationInfoResponse(
        can_register=True,
        agreement_version="1.0",
        tiers=[
            {
                "name": "Standard",
                "description": "Perfect for independent authors",
                "features": [
                    "Unlimited book uploads",
                    "Full lending system integration",
                    "Analytics dashboard",
                    "Email support"
                ]
            },
            {
                "name": "Premium",
                "description": "For prolific or professional authors",
                "features": [
                    "All Standard features",
                    "Priority support",
                    "Marketing tools",
                    "Revenue insights",
                    "Author verification badge"
                ]
            }
        ],
        benefits=[
            "Reach thousands of library patrons",
            "Free lending platform",
            "No publishing fees",
            "Full author control",
            "Real-time analytics",
            "Community of indie authors"
        ]
    )


@router.get("/author/register/books", response_model=List[RegistrationBookResponse])
async def get_registration_books(
    db: AsyncSession = Depends(get_db)
):
    """
    Get list of available books for registration selection (unauthenticated).

    Returns lightweight book info showing current lending titles available in the system.
    This helps prospective authors see what kinds of books are already in the catalog.
    """
    result = await db.execute(
        select(IndieEbook)
        .where(
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True
        )
        .order_by(desc(IndieEbook.created_at))
        .limit(50)
    )
    ebooks = result.scalars().all()

    return [
        RegistrationBookResponse(
            id=e.id,
            title=e.title,
            genre=e.genre,
            status="APPROVED",
            submission_status=e.submission_status.value if e.submission_status else None
        )
        for e in ebooks
    ]


# ============================================================================
# Author Profile Page
# ============================================================================

@router.get("/author/{slug}", response_model=AuthorProfileResponse)
async def get_author_profile(
    slug: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Get full author profile for SEO-friendly public page.

    The slug format is: pen-name-{id}
    Example: /indie/public/author/jane-doe-456
    """
    author_id = parse_slug_id(slug)
    author = await get_verified_author(db, author_id)

    return AuthorProfileResponse(
        id=author.id,
        slug=generate_slug(author.pen_name, author.id),
        pen_name=author.pen_name,
        bio=author.bio,
        profile_image_url=author.profile_image_url,
        website_url=author.website_url,
        goodreads_url=author.goodreads_url,
        amazon_author_url=author.amazon_author_url,
        verified=True,
        approved_books=author.approved_books,
        total_borrows=author.total_borrows,
        follower_count=getattr(author, 'follower_count', 0),
        joined_at=author.created_at
    )


@router.get("/author/{slug}/books", response_model=List[BookCardResponse])
async def get_author_books(
    slug: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db)
):
    """Get all public books by an author"""
    author_id = parse_slug_id(slug)
    await get_verified_author(db, author_id)

    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(
            IndieEbook.author_id == author_id,
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED,
            IndieEbook.lending_enabled == True
        )
        .order_by(desc(IndieEbook.created_at))
        .offset((page - 1) * per_page)
        .limit(per_page)
    )
    ebooks = result.scalars().all()
    return [ebook_to_card(e) for e in ebooks]


