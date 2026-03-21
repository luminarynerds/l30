"""
Indie Ebook Favorites API.
Patrons can favorite indie ebooks for quick access and social signals.
"""
import logging

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func, delete
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User
from ....models.indie_author import IndieEbook, IndieAuthor
from ....models.indie_engagement import PatronFavorite
from ....schemas.indie_engagement import FavoriteResponse, FavoritesListResponse
from ..auth import get_current_user
from .error_codes import error_detail

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/favorites", tags=["indie-favorites"])


@router.post("/{ebook_id}", status_code=status.HTTP_201_CREATED)
async def favorite_ebook(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Favorite an indie ebook."""
    # Verify ebook exists
    result = await db.execute(select(IndieEbook.id).where(IndieEbook.id == ebook_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail=error_detail("EBOOK_NOT_FOUND"))

    stmt = (
        pg_insert(PatronFavorite)
        .values(patron_id=current_user.id, ebook_id=ebook_id)
        .on_conflict_do_nothing(constraint="patron_favorites_patron_id_ebook_id_key")
    )
    await db.execute(stmt)
    await db.commit()

    return {"status": "favorited", "ebook_id": ebook_id}


@router.delete("/{ebook_id}", status_code=status.HTTP_204_NO_CONTENT)
async def unfavorite_ebook(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Remove an ebook from favorites."""
    await db.execute(
        delete(PatronFavorite).where(
            PatronFavorite.patron_id == current_user.id,
            PatronFavorite.ebook_id == ebook_id,
        )
    )
    await db.commit()
    return None


@router.get("/", response_model=FavoritesListResponse)
async def list_favorites(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List the current patron's favorited ebooks (paginated)."""
    # Count total
    count_result = await db.execute(
        select(func.count(PatronFavorite.id)).where(
            PatronFavorite.patron_id == current_user.id
        )
    )
    total = count_result.scalar() or 0

    # Fetch page
    offset = (page - 1) * limit
    result = await db.execute(
        select(
            PatronFavorite.ebook_id,
            IndieEbook.title,
            IndieEbook.cover_url,
            IndieAuthor.pen_name,
            PatronFavorite.favorited_at,
        )
        .join(IndieEbook, PatronFavorite.ebook_id == IndieEbook.id)
        .join(IndieAuthor, IndieEbook.author_id == IndieAuthor.id)
        .where(PatronFavorite.patron_id == current_user.id)
        .order_by(PatronFavorite.favorited_at.desc())
        .offset(offset)
        .limit(limit)
    )
    rows = result.all()

    favorites = [
        FavoriteResponse(
            ebook_id=r.ebook_id,
            title=r.title,
            cover_image_url=r.cover_url,
            author_pen_name=r.pen_name,
            favorited_at=r.favorited_at,
        )
        for r in rows
    ]
    return FavoritesListResponse(favorites=favorites, total=total, page=page, limit=limit)


@router.get("/{ebook_id}/status")
async def check_favorite_status(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Check if the current patron has favorited a given ebook."""
    result = await db.execute(
        select(PatronFavorite.id).where(
            PatronFavorite.patron_id == current_user.id,
            PatronFavorite.ebook_id == ebook_id,
        )
    )
    exists = result.scalar_one_or_none()
    return {"favorited": exists is not None}


@router.get("/{ebook_id}/count")
async def get_favorite_count(
    ebook_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Public favorite count for an ebook."""
    result = await db.execute(
        select(func.count(PatronFavorite.id)).where(
            PatronFavorite.ebook_id == ebook_id
        )
    )
    count = result.scalar() or 0
    return {"ebook_id": ebook_id, "count": count}
