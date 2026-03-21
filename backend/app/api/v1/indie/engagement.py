"""
Indie Author Engagement API

Handles patron following of indie authors, reviews, ratings, and analytics.
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc, update
from typing import List, Optional
from datetime import datetime
from ....core.database import get_db
from ..auth import get_current_user
from ....models.user import User
from ....models.indie_author import IndieAuthor, IndieEbook, IndieEbookBorrow
from ....models.indie_features import IndieAuthorFollow, IndieBorrowHistory
from pydantic import BaseModel, Field
from app.core.datetime_utils import utc_now
from .error_codes import error_detail

router = APIRouter(prefix="/indie", tags=["indie-engagement"])


# ============================================================================
# Schemas
# ============================================================================

class IndieAuthorPublicWithStats(BaseModel):
    """Author profile with follower and rating stats"""
    id: int
    pen_name: str
    bio: Optional[str] = None
    profile_image_url: Optional[str] = None
    website_url: Optional[str] = None
    total_followers: int = 0
    average_rating: Optional[float] = None
    rating_count: int = 0
    monthly_borrows: int = 0
    approved_books: int = 0
    is_followed: bool = False

    class Config:
        from_attributes = True


class BookRatingRequest(BaseModel):
    """Request to rate/review a book"""
    rating: int = Field(..., ge=1, le=5, description="Rating from 1-5 stars")
    review_text: Optional[str] = Field(None, max_length=1000)


class BookRatingResponse(BaseModel):
    """Response for book rating"""
    ebook_id: int
    rating: int
    review_text: Optional[str] = None
    rated_at: datetime

    class Config:
        from_attributes = True


# ============================================================================
# Author Following Endpoints
# ============================================================================

@router.get("/authors/{author_id}/follow", response_model=dict)
async def get_follow_status(
    author_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get follow status for an indie author
    """
    # Check if author exists
    author_result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.id == author_id)
    )
    author = author_result.scalars().first()

    if not author:
        raise HTTPException(status_code=404, detail=error_detail("AUTHOR_NOT_FOUND"))

    # Check if already following
    following = await db.execute(
        select(IndieAuthorFollow).where(
            IndieAuthorFollow.user_id == current_user.id,
            IndieAuthorFollow.author_id == author_id,
        )
    )

    return {
        "author_id": author_id,
        "is_following": following.scalars().first() is not None,
        "author_name": author.pen_name,
        "total_followers": author.total_followers or 0,
    }


@router.post("/authors/{author_id}/follow", status_code=status.HTTP_201_CREATED)
async def follow_author(
    author_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Follow an indie author
    """
    # Check if author exists
    author_result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.id == author_id)
    )
    author = author_result.scalars().first()

    if not author:
        raise HTTPException(status_code=404, detail=error_detail("AUTHOR_NOT_FOUND"))

    # Check if already following
    existing = await db.execute(
        select(IndieAuthorFollow).where(
            IndieAuthorFollow.user_id == current_user.id,
            IndieAuthorFollow.author_id == author_id,
        )
    )

    if existing.scalars().first():
        raise HTTPException(status_code=400, detail=error_detail("ALREADY_FOLLOWING"))

    # Create follow relationship
    follow = IndieAuthorFollow(
        user_id=current_user.id,
        author_id=author_id,
    )
    db.add(follow)

    # Update author follower count (atomic SQL increment)
    await db.execute(
        update(IndieAuthor)
        .where(IndieAuthor.id == author_id)
        .values(total_followers=func.coalesce(IndieAuthor.total_followers, 0) + 1)
    )

    await db.commit()

    return {"message": f"Now following {author.pen_name}"}


@router.delete("/authors/{author_id}/follow", status_code=status.HTTP_200_OK)
async def unfollow_author(
    author_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Unfollow an indie author
    """
    result = await db.execute(
        select(IndieAuthorFollow).where(
            IndieAuthorFollow.user_id == current_user.id,
            IndieAuthorFollow.author_id == author_id,
        )
    )
    follow = result.scalars().first()

    if not follow:
        raise HTTPException(status_code=404, detail=error_detail("NOT_FOLLOWING"))

    # Update author follower count (atomic SQL decrement, floor at 0)
    await db.execute(
        update(IndieAuthor)
        .where(IndieAuthor.id == author_id)
        .values(total_followers=func.greatest(func.coalesce(IndieAuthor.total_followers, 0) - 1, 0))
    )

    await db.delete(follow)
    await db.commit()

    return {"message": "Unfollowed author"}


@router.get("/followed-authors", response_model=List[IndieAuthorPublicWithStats])
async def get_followed_authors(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get list of authors the current user is following
    """
    result = await db.execute(
        select(IndieAuthor).join(
            IndieAuthorFollow,
            IndieAuthorFollow.author_id == IndieAuthor.id,
        ).where(
            IndieAuthorFollow.user_id == current_user.id
        )
    )
    authors = result.scalars().all()

    return [
        IndieAuthorPublicWithStats(
            **author.__dict__,
            is_followed=True
        )
        for author in authors
    ]


@router.get("/authors/{author_id}", response_model=IndieAuthorPublicWithStats)
async def get_author_profile(
    author_id: int,
    current_user: Optional[User] = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get indie author profile with stats
    """
    author_result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.id == author_id)
    )
    author = author_result.scalars().first()

    if not author:
        raise HTTPException(status_code=404, detail=error_detail("AUTHOR_NOT_FOUND"))

    # Check if user is following
    is_followed = False
    if current_user:
        follow_result = await db.execute(
            select(IndieAuthorFollow).where(
                IndieAuthorFollow.user_id == current_user.id,
                IndieAuthorFollow.author_id == author_id,
            )
        )
        is_followed = follow_result.scalars().first() is not None

    return IndieAuthorPublicWithStats(
        **author.__dict__,
        is_followed=is_followed
    )


# ============================================================================
# Book Rating/Review Endpoints
# ============================================================================

@router.get("/books/{ebook_id}/rate", response_model=dict)
async def get_rating_info(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get rating information for an indie ebook
    """
    # Check if book exists
    book_result = await db.execute(
        select(IndieEbook).where(IndieEbook.id == ebook_id)
    )
    book = book_result.scalars().first()

    if not book:
        raise HTTPException(status_code=404, detail=error_detail("BOOK_NOT_FOUND"))

    # Check user's current rating
    rating_result = await db.execute(
        select(IndieEbookBorrow).where(
            IndieEbookBorrow.user_id == current_user.id,
            IndieEbookBorrow.ebook_id == ebook_id,
        )
    )
    user_rating = rating_result.scalars().first()

    return {
        "ebook_id": ebook_id,
        "book_title": book.title,
        "average_rating": book.average_rating or 0,
        "total_ratings": book.total_ratings or 0,
        "user_rating": user_rating.rating if user_rating else None,
        "user_has_rated": user_rating is not None,
        "can_rate": True,
        "min_rating": 1,
        "max_rating": 5,
    }


@router.post("/books/{ebook_id}/rate", response_model=BookRatingResponse)
async def rate_book(
    ebook_id: int,
    rating_data: BookRatingRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Rate and optionally review an indie ebook
    """
    # Check if book exists
    book_result = await db.execute(
        select(IndieEbook).where(IndieEbook.id == ebook_id)
    )
    book = book_result.scalars().first()

    if not book:
        raise HTTPException(status_code=404, detail=error_detail("BOOK_NOT_FOUND"))

    # Find or create borrow history entry
    history_result = await db.execute(
        select(IndieBorrowHistory).where(
            IndieBorrowHistory.user_id == current_user.id,
            IndieBorrowHistory.ebook_id == ebook_id,
        )
    )
    history = history_result.scalars().first()

    if not history:
        # Create new history entry for rating
        history = IndieBorrowHistory(
            user_id=current_user.id,
            ebook_id=ebook_id,
            author_id=book.author_id,
            borrowed_at=utc_now(),
        )
        db.add(history)

    # Update rating
    history.rating = rating_data.rating
    history.review_text = rating_data.review_text

    # Update book rating stats
    await _update_book_ratings(db, book)

    # Update author rating stats
    await _update_author_ratings(db, book.author_id)

    await db.commit()

    return BookRatingResponse(
        ebook_id=ebook_id,
        rating=rating_data.rating,
        review_text=rating_data.review_text,
        rated_at=utc_now()
    )


@router.get("/books/{ebook_id}/reviews")
async def get_book_reviews(
    ebook_id: int,
    limit: int = Query(10, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """
    Get reviews for an indie ebook
    """
    result = await db.execute(
        select(IndieBorrowHistory).where(
            IndieBorrowHistory.ebook_id == ebook_id,
            IndieBorrowHistory.rating.isnot(None),
        ).order_by(
            desc(IndieBorrowHistory.borrowed_at)
        ).limit(limit)
    )
    reviews = result.scalars().all()

    return [
        {
            "user_id": review.user_id,
            "rating": review.rating,
            "review_text": review.review_text,
            "rated_at": review.borrowed_at,
        }
        for review in reviews
    ]


# ============================================================================
# Helper Functions
# ============================================================================

async def _update_book_ratings(db: AsyncSession, book: IndieEbook):
    """Recalculate book average rating"""
    result = await db.execute(
        select(
            func.avg(IndieBorrowHistory.rating).label('avg_rating'),
            func.count(IndieBorrowHistory.id).label('count')
        ).where(
            IndieBorrowHistory.ebook_id == book.id,
            IndieBorrowHistory.rating.isnot(None),
        )
    )
    stats = result.one()

    book.average_rating = float(stats.avg_rating) if stats.avg_rating else None
    book.rating_count = int(stats.count) if stats.count else 0


async def _update_author_ratings(db: AsyncSession, author_id: int):
    """Recalculate author average rating across all books"""
    result = await db.execute(
        select(
            func.avg(IndieBorrowHistory.rating).label('avg_rating'),
            func.count(IndieBorrowHistory.id).label('count')
        ).where(
            IndieBorrowHistory.author_id == author_id,
            IndieBorrowHistory.rating.isnot(None),
        )
    )
    stats = result.one()

    author_result = await db.execute(
        select(IndieAuthor).where(IndieAuthor.id == author_id)
    )
    author = author_result.scalars().first()

    if author:
        author.average_rating = float(stats.avg_rating) if stats.avg_rating else None
        author.rating_count = int(stats.count) if stats.count else 0
