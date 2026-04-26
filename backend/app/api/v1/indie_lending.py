"""Indie ebook lending endpoints -- borrow, return, active borrows, waitlist, download."""
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ...core.database import get_db
from ...models.user import User
from ...models.indie_ebook_borrow import IndieEbook, IndieEbookBorrow, BorrowStatus
from ...services.indie_lending_service import get_lending_service
from ..v1.auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/lending", tags=["indie-lending"])


# ── Request/Response schemas ──────────────────────────────────

class BorrowRequest(BaseModel):
    ebook_id: int | None = None
    catalog_item_id: int | None = None

class BorrowResponse(BaseModel):
    id: int
    ebook_id: int
    ebook_title: str
    borrowed_at: str
    due_at: str
    access_token: str
    download_url: str
    status: str

class ActiveBorrowResponse(BaseModel):
    id: int
    ebook_id: int
    ebook_title: str
    ebook_cover_url: str | None
    author_pen_name: str
    borrowed_at: str
    due_at: str
    access_token: str
    status: str
    download_count: int
    max_downloads: int

class ReturnRequest(BaseModel):
    rating: int | None = None

class WaitlistResponse(BaseModel):
    ebook_id: int
    ebook_title: str
    position: int
    estimated_wait_days: int
    created_at: str


DEFAULT_BORROW_DAYS = 21


# ── Endpoints ─────────────────────────────────────────────────

@router.get("/borrows/active", response_model=list[ActiveBorrowResponse])
async def get_active_borrows(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get patron's active indie ebook borrows."""
    service = get_lending_service()
    return await service.get_active_borrows(current_user.id, db)


@router.post("/borrow", response_model=BorrowResponse)
async def borrow_ebook(
    req: BorrowRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Borrow an indie ebook."""
    ebook_id = req.ebook_id
    if not ebook_id and req.catalog_item_id:
        raise HTTPException(status_code=400, detail="catalog_item_id lookup not supported; use ebook_id")
    if not ebook_id:
        raise HTTPException(status_code=422, detail="ebook_id is required")

    service = get_lending_service()
    try:
        borrow = await service.borrow_ebook(ebook_id, current_user.id, db)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # Hydrate title from MetisLib for response
    ebook = await db.get(IndieEbook, ebook_id)
    title = "Indie Ebook"
    if ebook and ebook.metislib_ebook_id:
        try:
            from ...services.metislib_client import get_metislib_client
            client = get_metislib_client()
            meta = await client.get_ebook(ebook.metislib_ebook_id)
            title = meta.get("title", title)
        except Exception:
            pass

    return BorrowResponse(
        id=borrow.id,
        ebook_id=borrow.ebook_id,
        ebook_title=title,
        borrowed_at=borrow.borrowed_at.isoformat(),
        due_at=borrow.due_at.isoformat(),
        access_token=borrow.access_token,
        download_url=f"/api/v1/indie/lending/download/{borrow.access_token}",
        status=borrow.status.value if isinstance(borrow.status, BorrowStatus) else borrow.status,
    )


@router.post("/borrows/{borrow_id}/return", response_model=ActiveBorrowResponse)
async def return_ebook(
    borrow_id: int,
    body: ReturnRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return a borrowed indie ebook with optional rating."""
    result = await db.execute(
        select(IndieEbookBorrow)
        .options(selectinload(IndieEbookBorrow.ebook))
        .where(
            IndieEbookBorrow.id == borrow_id,
            IndieEbookBorrow.user_id == current_user.id,
        )
    )
    borrow = result.scalar_one_or_none()
    if not borrow:
        raise HTTPException(status_code=404, detail="Borrow not found")

    service = get_lending_service()
    try:
        borrow = await service.return_ebook(borrow, body.rating, db)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # Hydrate metadata
    meta = {}
    if borrow.ebook and borrow.ebook.metislib_ebook_id:
        try:
            from ...services.metislib_client import get_metislib_client
            client = get_metislib_client()
            meta = await client.get_ebook(borrow.ebook.metislib_ebook_id)
        except Exception:
            pass

    return ActiveBorrowResponse(
        id=borrow.id,
        ebook_id=borrow.ebook_id,
        ebook_title=meta.get("title", "Unavailable"),
        ebook_cover_url=meta.get("cover_url"),
        author_pen_name=meta.get("author_name", "Unknown"),
        borrowed_at=borrow.borrowed_at.isoformat(),
        due_at=borrow.due_at.isoformat(),
        access_token=borrow.access_token,
        status=borrow.status.value if isinstance(borrow.status, BorrowStatus) else borrow.status,
        download_count=borrow.download_count,
        max_downloads=borrow.max_downloads,
    )


@router.post("/waitlist/{ebook_id}", response_model=WaitlistResponse)
async def join_waitlist(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Join waitlist for an indie ebook."""
    service = get_lending_service()
    try:
        entry = await service.join_waitlist(ebook_id, current_user.id, db)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # Hydrate title
    ebook = await db.get(IndieEbook, ebook_id)
    title = "Indie Ebook"
    if ebook and ebook.metislib_ebook_id:
        try:
            from ...services.metislib_client import get_metislib_client
            client = get_metislib_client()
            meta = await client.get_ebook(ebook.metislib_ebook_id)
            title = meta.get("title", title)
        except Exception:
            pass

    return WaitlistResponse(
        ebook_id=ebook_id,
        ebook_title=title,
        position=entry.position,
        estimated_wait_days=entry.position * DEFAULT_BORROW_DAYS,
        created_at=entry.created_at.isoformat(),
    )


@router.get("/download/{access_token}")
async def download_ebook(
    access_token: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Download a borrowed indie ebook. Redirects to MetisLib download URL."""
    result = await db.execute(
        select(IndieEbookBorrow)
        .options(selectinload(IndieEbookBorrow.ebook))
        .where(
            IndieEbookBorrow.access_token == access_token,
            IndieEbookBorrow.user_id == current_user.id,
        )
    )
    borrow = result.scalar_one_or_none()
    if not borrow:
        raise HTTPException(status_code=404, detail="Invalid access token")

    if borrow.status != BorrowStatus.active:
        raise HTTPException(status_code=403, detail="Borrow expired or returned")

    if borrow.download_count >= borrow.max_downloads:
        raise HTTPException(status_code=403, detail="Download limit reached")

    # Get download URL from MetisLib
    if not borrow.ebook or not borrow.ebook.metislib_ebook_id:
        raise HTTPException(status_code=404, detail="Ebook file not available")

    try:
        from ...services.metislib_client import get_metislib_client
        from ...utils.patron_hash import generate_patron_hash
        client = get_metislib_client()
        download_info = await client.get_download_url(
            borrow.ebook.metislib_ebook_id,
            generate_patron_hash(current_user.id),
            patron_email=current_user.email,
        )
        download_url = download_info.get("download_url") if isinstance(download_info, dict) else None
        if not download_url:
            raise HTTPException(status_code=404, detail="Download URL not available")
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Failed to get download URL from MetisLib: %s", e)
        raise HTTPException(status_code=502, detail="Download service unavailable")

    # Increment download count
    borrow.download_count += 1
    await db.commit()

    return RedirectResponse(url=download_url, status_code=302)
