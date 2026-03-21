"""
Indie Author Follow/Unfollow API.
Patrons can follow indie authors to see their updates in the feed.
"""
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func, delete
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User
from ....models.indie_author import IndieAuthor
from ....models.indie_engagement import PatronAuthorFollow
from ....schemas.indie_engagement import FollowResponse, FollowedAuthorsResponse
from ..auth import get_current_user, get_optional_user
from .error_codes import error_detail

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/follows", tags=["indie-follows"])


@router.post("/{author_id}", status_code=status.HTTP_201_CREATED)
async def follow_author(
    author_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Follow an indie author."""
    # Verify author exists
    result = await db.execute(
        select(IndieAuthor.id, IndieAuthor.pen_name)
        .where(IndieAuthor.id == author_id)
    )
    author = result.first()
    if not author:
        raise HTTPException(status_code=404, detail=error_detail("AUTHOR_NOT_FOUND"))

    # Insert or ignore duplicate
    stmt = (
        pg_insert(PatronAuthorFollow)
        .values(patron_id=current_user.id, author_id=author_id)
        .on_conflict_do_nothing(constraint="patron_author_follows_patron_id_author_id_key")
    )
    await db.execute(stmt)
    await db.commit()

    return {"status": "following", "author_id": author_id}


@router.delete("/{author_id}", status_code=status.HTTP_204_NO_CONTENT)
async def unfollow_author(
    author_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Unfollow an indie author."""
    await db.execute(
        delete(PatronAuthorFollow).where(
            PatronAuthorFollow.patron_id == current_user.id,
            PatronAuthorFollow.author_id == author_id,
        )
    )
    await db.commit()
    return None


@router.get("/", response_model=FollowedAuthorsResponse)
async def list_followed_authors(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all authors the current patron follows."""
    result = await db.execute(
        select(
            PatronAuthorFollow.author_id,
            IndieAuthor.pen_name,
            IndieAuthor.profile_image_url,
            PatronAuthorFollow.followed_at,
        )
        .join(IndieAuthor, PatronAuthorFollow.author_id == IndieAuthor.id)
        .where(PatronAuthorFollow.patron_id == current_user.id)
        .order_by(PatronAuthorFollow.followed_at.desc())
    )
    rows = result.all()

    authors = [
        FollowResponse(
            author_id=r.author_id,
            pen_name=r.pen_name,
            profile_image_url=r.profile_image_url,
            followed_at=r.followed_at,
        )
        for r in rows
    ]
    return FollowedAuthorsResponse(authors=authors, total=len(authors))


@router.get("/{author_id}/status")
async def check_follow_status(
    author_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Check if the current patron follows a given author."""
    result = await db.execute(
        select(PatronAuthorFollow.id).where(
            PatronAuthorFollow.patron_id == current_user.id,
            PatronAuthorFollow.author_id == author_id,
        )
    )
    exists = result.scalar_one_or_none()
    return {"following": exists is not None}


@router.get("/{author_id}/count")
async def get_follower_count(
    author_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Public follower count for an author."""
    result = await db.execute(
        select(func.count(PatronAuthorFollow.id)).where(
            PatronAuthorFollow.author_id == author_id
        )
    )
    count = result.scalar() or 0
    return {"author_id": author_id, "count": count}
