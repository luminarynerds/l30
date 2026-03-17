"""
Indie Author Lending API Endpoints

Provides endpoints for:
- Ebook borrowing
- Active borrow management
- Returns and ratings
- Waitlist management
- File downloads (with HTTP 206 Partial Content support)
"""
import logging

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from datetime import datetime, timedelta, timezone as tz

from ...core.database import get_db
from ...models.user import User, UserRole
from ...models.indie_author import (
    IndieEbook, IndieEbookBorrow, IndieEbookWaitlist,
    EbookSubmissionStatus, EbookFormat, BorrowStatus
)
from ...models.ebook_access_card import EbookAccessCard, EbookCardStatus
from ...schemas.indie_author import (
    BorrowRequest, BorrowResponse, ActiveBorrowResponse,
    ReturnRequest, WaitlistResponse, ReviewDeleteRequest, ReviewRestoreRequest
)
from ...services.indie_ebook_service import get_file_service, get_lending_service
from ...utils.range_response import create_range_response
from .auth import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/indie/lending", tags=["indie-lending"])


async def _check_ebook_access(user: User, db: AsyncSession) -> None:
    """
    Verify user has indie ebook borrowing access.

    In-district patrons (those with a library card) borrow for free.
    Out-of-district patrons need an active EbookAccessCard subscription.
    Raises HTTPException if the user has neither.
    """
    # In-district patrons with a library card always have access
    if user.library_card:
        return

    # Out-of-district: check for an active ebook access card
    result = await db.execute(
        select(EbookAccessCard).where(
            EbookAccessCard.user_id == user.id,
            EbookAccessCard.status == EbookCardStatus.ACTIVE,
        )
    )
    card = result.scalar_one_or_none()
    if card and card.is_active:
        if not card.can_borrow:
            raise HTTPException(
                status_code=403,
                detail="Monthly borrow limit reached on your ebook access card.",
            )
        return

    raise HTTPException(
        status_code=403,
        detail=(
            "Indie ebook borrowing requires either a library card (in-district residents) "
            "or an Ebook Access Card subscription. Visit /api/v1/ebook-access-cards/tiers "
            "to see subscription options."
        ),
    )


async def _increment_ebook_card_usage(user: User, db: AsyncSession) -> None:
    """Increment borrow counters on the user's ebook access card, if applicable."""
    if user.library_card:
        return  # In-district, no card to track

    result = await db.execute(
        select(EbookAccessCard).where(
            EbookAccessCard.user_id == user.id,
            EbookAccessCard.status == EbookCardStatus.ACTIVE,
        )
    )
    card = result.scalar_one_or_none()
    if card:
        card.borrows_this_month += 1
        card.total_borrows += 1


# ============================================================================
# Lending Endpoints
# ============================================================================

@router.get("/borrow", response_model=dict)
async def get_borrow_info(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get information about borrowing ebooks from the indie catalog."""
    return {
        "borrow_period_days": 21,
        "max_concurrent_borrows": 5,
        "requires_approval": False,
        "formats_supported": ["epub", "pdf", "mobi"],
        "lending_service": "IndieLibrary"
    }


@router.post("/borrow", response_model=BorrowResponse)
async def borrow_ebook(
    borrow_request: BorrowRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Borrow an ebook from the indie catalog."""
    # Verify borrowing access (library card or ebook access card)
    await _check_ebook_access(current_user, db)

    result = await db.execute(
        select(IndieEbook)
        .options(selectinload(IndieEbook.author))
        .where(
            IndieEbook.id == borrow_request.ebook_id,
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED
        )
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    lending_service = get_lending_service()

    try:
        borrow = await lending_service.borrow_ebook(ebook, current_user.id, db)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # Track usage on ebook access card (no-op for in-district patrons)
    await _increment_ebook_card_usage(current_user, db)

    return BorrowResponse(
        id=borrow.id,
        ebook_id=ebook.id,
        ebook_title=ebook.title,
        borrowed_at=borrow.borrowed_at,
        due_at=borrow.due_at,
        access_token=borrow.access_token,
        download_url=f"/api/v1/indie/download/{borrow.access_token}",
        status=borrow.status
    )


@router.get("/borrows/active", response_model=list[ActiveBorrowResponse])
async def get_active_borrows(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get user's active ebook borrows."""
    result = await db.execute(
        select(IndieEbookBorrow)
        .options(
            selectinload(IndieEbookBorrow.ebook).selectinload(IndieEbook.author)
        )
        .where(
            IndieEbookBorrow.user_id == current_user.id,
            IndieEbookBorrow.status == BorrowStatus.ACTIVE
        )
        .order_by(IndieEbookBorrow.due_at.asc())
    )
    borrows = result.scalars().all()

    return [
        ActiveBorrowResponse(
            id=b.id,
            ebook_id=b.ebook.id,
            ebook_title=b.ebook.title,
            ebook_cover_url=b.ebook.cover_url,
            author_pen_name=b.ebook.author.pen_name,
            borrowed_at=b.borrowed_at,
            due_at=b.due_at,
            status=b.status,
            download_count=b.download_count,
            max_downloads=b.max_downloads
        )
        for b in borrows
    ]


@router.post("/borrows/{borrow_id}/return", response_model=ActiveBorrowResponse)
async def return_ebook(
    borrow_id: int,
    return_data: ReturnRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Return a borrowed ebook."""
    result = await db.execute(
        select(IndieEbookBorrow)
        .options(
            selectinload(IndieEbookBorrow.ebook).selectinload(IndieEbook.author)
        )
        .where(
            IndieEbookBorrow.id == borrow_id,
            IndieEbookBorrow.user_id == current_user.id
        )
    )
    borrow = result.scalar_one_or_none()
    if not borrow:
        raise HTTPException(status_code=404, detail="Borrow not found")

    lending_service = get_lending_service()

    try:
        borrow = await lending_service.return_ebook(borrow, return_data.rating, db, review_text=return_data.review_text)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    return ActiveBorrowResponse(
        id=borrow.id,
        ebook_id=borrow.ebook.id,
        ebook_title=borrow.ebook.title,
        ebook_cover_url=borrow.ebook.cover_url,
        author_pen_name=borrow.ebook.author.pen_name,
        borrowed_at=borrow.borrowed_at,
        due_at=borrow.due_at,
        status=borrow.status,
        download_count=borrow.download_count,
        max_downloads=borrow.max_downloads
    )


# ============================================================================
# Waitlist Endpoints
# ============================================================================

@router.get("/waitlist/{ebook_id}", response_model=WaitlistResponse)
@router.post("/waitlist/{ebook_id}", response_model=WaitlistResponse)
async def join_waitlist(
    ebook_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Join waitlist for an ebook that's fully borrowed."""
    result = await db.execute(
        select(IndieEbook).where(
            IndieEbook.id == ebook_id,
            IndieEbook.submission_status == EbookSubmissionStatus.APPROVED
        )
    )
    ebook = result.scalar_one_or_none()
    if not ebook:
        raise HTTPException(status_code=404, detail="Ebook not found")

    # Check if already on waitlist
    existing = await db.execute(
        select(IndieEbookWaitlist).where(
            IndieEbookWaitlist.ebook_id == ebook_id,
            IndieEbookWaitlist.user_id == current_user.id
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Already on waitlist")

    lending_service = get_lending_service()
    entry = await lending_service.join_waitlist(ebook_id, current_user.id, db)

    # Estimate wait time based on average borrow duration
    estimated_days = entry.position * ebook.borrow_duration_days // ebook.total_copies

    return WaitlistResponse(
        ebook_id=ebook_id,
        ebook_title=ebook.title,
        position=entry.position,
        estimated_wait_days=estimated_days,
        created_at=entry.created_at
    )


# ============================================================================
# Download Endpoint
# ============================================================================

@router.get("/download/{access_token}")
async def download_ebook(
    access_token: str,
    request: Request,
    db: AsyncSession = Depends(get_db)
):
    """
    Download borrowed ebook file.

    Supports HTTP 206 Partial Content for resumable downloads:
    - Use Range header to request specific byte ranges
    - Example: Range: bytes=0-1023 (first 1KB)
    - Example: Range: bytes=1024- (from 1KB to end)

    Returns:
    - 200 OK: Full file content (no Range header)
    - 206 Partial Content: Requested byte range(s)
    - 304 Not Modified: If ETag matches (cache hit)
    - 416 Range Not Satisfiable: Invalid range requested
    """
    result = await db.execute(
        select(IndieEbookBorrow)
        .options(selectinload(IndieEbookBorrow.ebook))
        .where(IndieEbookBorrow.access_token == access_token)
    )
    borrow = result.scalar_one_or_none()

    if not borrow:
        raise HTTPException(status_code=404, detail="Invalid access token")

    if not borrow.is_active():
        raise HTTPException(status_code=403, detail="Borrow has expired or been returned")

    if borrow.download_count >= borrow.max_downloads:
        raise HTTPException(status_code=403, detail="Download limit reached")

    ebook = borrow.ebook
    if not ebook.file_path:
        raise HTTPException(status_code=404, detail="File not found")

    file_service = get_file_service()
    file_path = file_service.get_file_path(ebook.file_path)

    if not file_path:
        raise HTTPException(status_code=404, detail="File not found on server")

    # Only increment download count on initial request (not range requests)
    range_header = request.headers.get("range")
    if not range_header:
        borrow.download_count += 1
        await db.commit()

    # Determine content type
    content_types = {
        EbookFormat.PDF: "application/pdf",
        EbookFormat.EPUB: "application/epub+zip",
        EbookFormat.MOBI: "application/x-mobipocket-ebook",
        EbookFormat.AZW3: "application/vnd.amazon.ebook",
    }
    content_type = content_types.get(ebook.file_format, "application/octet-stream")

    # Safe filename
    safe_filename = f"{ebook.title.replace('/', '_')}.{ebook.file_format.value}"

    # Return range-aware response with streaming support
    return await create_range_response(
        request=request,
        file_path=str(file_path),
        media_type=content_type,
        filename=safe_filename,
        include_etag=True
    )


# ============================================================================
# Review Management Endpoints
# ============================================================================


@router.delete("/borrows/{borrow_id}/review", status_code=204)
async def delete_review(
    borrow_id: int,
    delete_data: ReviewDeleteRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Delete a review from a borrow (author within 24h or staff always)."""
    result = await db.execute(
        select(IndieEbookBorrow)
        .where(IndieEbookBorrow.id == borrow_id)
    )
    borrow = result.scalar_one_or_none()

    if not borrow:
        raise HTTPException(status_code=404, detail="Borrow not found")

    # Check if review exists
    if not borrow.rating and not borrow.review_text:
        raise HTTPException(status_code=404, detail="No review found for this borrow")

    # Check authorization
    is_author = borrow.user_id == current_user.id
    is_staff = current_user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]

    if is_author and borrow.review_submitted_at:
        # Author can only delete within 24 hours
        time_elapsed = datetime.now(tz.utc) - borrow.review_submitted_at
        if time_elapsed > timedelta(hours=24):
            raise HTTPException(
                status_code=403,
                detail="Reviews can only be deleted within 24 hours of posting"
            )
    elif not is_staff:
        raise HTTPException(status_code=403, detail="Not authorized to delete this review")

    # Soft delete the review
    borrow.is_review_deleted = True
    borrow.review_deleted_at = datetime.now(tz.utc)
    borrow.review_deleted_by_id = current_user.id
    borrow.deletion_reason = delete_data.reason if delete_data else None

    await db.commit()
    return None


@router.post("/borrows/{borrow_id}/review/restore", status_code=200)
async def restore_review(
    borrow_id: int,
    restore_data: ReviewRestoreRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Restore a deleted review (staff only)."""
    # Check staff permission
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=403, detail="Staff access required")

    result = await db.execute(
        select(IndieEbookBorrow)
        .where(IndieEbookBorrow.id == borrow_id)
    )
    borrow = result.scalar_one_or_none()

    if not borrow:
        raise HTTPException(status_code=404, detail="Borrow not found")

    if not borrow.is_review_deleted:
        raise HTTPException(status_code=400, detail="Review is not deleted")

    # Restore the review
    borrow.is_review_deleted = False
    borrow.review_deleted_at = None
    borrow.review_deleted_by_id = None
    borrow.deletion_reason = None

    await db.commit()

    return {
        "message": "Review restored successfully",
        "borrow_id": borrow.id
    }


@router.get("/borrows/{borrow_id}/return")
async def get_borrows__borrow_id__return_status(
    borrow_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check eligibility to return a borrowed ebook.

    Returns:
    - eligible: True if borrow exists, belongs to user, and is active
    - reason: Explanation if not eligible
    """
    result = await db.execute(
        select(IndieEbookBorrow)
        .where(IndieEbookBorrow.id == borrow_id)
    )
    borrow = result.scalar_one_or_none()

    if not borrow:
        return {
            "eligible": False,
            "reason": "Borrow record not found"
        }

    # Must be the user who borrowed it
    if borrow.user_id != current_user.id:
        return {
            "eligible": False,
            "reason": "You do not have permission to return this borrow"
        }

    # Can only return active or expired borrows
    if borrow.status not in [BorrowStatus.ACTIVE, BorrowStatus.EXPIRED]:
        return {
            "eligible": False,
            "reason": f"Borrow has already been {borrow.status}"
        }

    # If already returned, cannot return again
    if borrow.returned_at:
        return {
            "eligible": False,
            "reason": "This borrow has already been returned"
        }

    return {
        "eligible": True,
        "reason": None
    }



@router.get("/borrows/{borrow_id}/review")
async def get_borrows__borrow_id__review_status(
    borrow_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check eligibility to post or edit a review for a borrowed ebook.

    Reviews can only be posted AFTER returning an ebook. Reviews can be edited
    within 24 hours of creation. Soft-deleted reviews cannot be directly edited
    but can be restored by staff.

    Returns:
    - eligible: True if user can post/edit a review
    - reason: Explanation if not eligible
    - can_edit_existing: True if user can edit an existing review
    - existing_review_submitted_at: When existing review was created (if any)
    """
    result = await db.execute(
        select(IndieEbookBorrow)
        .where(IndieEbookBorrow.id == borrow_id)
    )
    borrow = result.scalar_one_or_none()

    if not borrow:
        return {
            "eligible": False,
            "reason": "Borrow record not found",
            "can_edit_existing": False,
            "existing_review_submitted_at": None
        }

    # Must be the user who borrowed it
    if borrow.user_id != current_user.id:
        return {
            "eligible": False,
            "reason": "You do not have permission to review this borrow",
            "can_edit_existing": False,
            "existing_review_submitted_at": None
        }

    # Must have returned the book to review it
    if borrow.status == BorrowStatus.ACTIVE:
        return {
            "eligible": False,
            "reason": "You must return the ebook before posting a review",
            "can_edit_existing": False,
            "existing_review_submitted_at": None
        }

    # Check if review exists and if it's soft-deleted
    has_review = bool(borrow.rating or borrow.review_text)
    if has_review and borrow.is_review_deleted:
        return {
            "eligible": False,
            "reason": "This review has been deleted and cannot be edited (contact staff if you need it restored)",
            "can_edit_existing": False,
            "existing_review_submitted_at": borrow.review_submitted_at
        }

    # Check if existing review can be edited (within 24 hours)
    can_edit_existing = False
    if has_review and borrow.review_submitted_at and not borrow.is_review_deleted:
        time_elapsed = datetime.now(tz.utc) - borrow.review_submitted_at
        can_edit_existing = time_elapsed <= timedelta(hours=24)

    return {
        "eligible": True,
        "reason": None,
        "can_edit_existing": can_edit_existing,
        "existing_review_submitted_at": borrow.review_submitted_at
    }



@router.get("/borrows/{borrow_id}/review/restore")
async def get_borrows__borrow_id__review_restore_status(
    borrow_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check eligibility to restore a deleted review (staff only).

    Only staff members can restore reviews that have been soft-deleted.
    The review must exist and be in a deleted state to be restorable.

    Returns:
    - eligible: True if user is staff and review is deleted
    - reason: Explanation if not eligible
    - is_deleted: Current deletion status
    - deleted_by_id: ID of staff member who deleted it
    - deleted_at: When the review was deleted
    """
    # Check staff permission first
    is_staff = current_user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]

    result = await db.execute(
        select(IndieEbookBorrow)
        .where(IndieEbookBorrow.id == borrow_id)
    )
    borrow = result.scalar_one_or_none()

    if not borrow:
        return {
            "eligible": False,
            "reason": "Borrow record not found",
            "is_deleted": False,
            "deleted_by_id": None,
            "deleted_at": None
        }

    # Check if review exists
    has_review = bool(borrow.rating or borrow.review_text)
    if not has_review:
        return {
            "eligible": False,
            "reason": "No review exists for this borrow",
            "is_deleted": False,
            "deleted_by_id": None,
            "deleted_at": None
        }

    # Check if review is deleted
    if not borrow.is_review_deleted:
        return {
            "eligible": False,
            "reason": "This review is not deleted and does not need restoration",
            "is_deleted": False,
            "deleted_by_id": None,
            "deleted_at": None
        }

    # Check staff permission
    if not is_staff:
        return {
            "eligible": False,
            "reason": "Staff access required to restore reviews",
            "is_deleted": True,
            "deleted_by_id": borrow.review_deleted_by_id,
            "deleted_at": borrow.review_deleted_at
        }

    # All conditions met - review is deleted and user is staff
    return {
        "eligible": True,
        "reason": None,
        "is_deleted": True,
        "deleted_by_id": borrow.review_deleted_by_id,
        "deleted_at": borrow.review_deleted_at
    }

