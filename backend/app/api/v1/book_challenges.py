"""API endpoints for book challenges and intellectual freedom resources."""

import logging
from math import ceil

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User, UserRole
from ...schemas.book_challenge import (
    BookChallengeCreate, BookChallengeUpdate, BookChallengeResponse,
    BookChallengeDetailResponse, BookChallengePublicResponse,
    BookChallengeNoteCreate, BookChallengeNoteResponse,
    BookChallengeStats, PaginatedBookChallenges,
    IntellectualFreedomResourceCreate, IntellectualFreedomResourceUpdate,
    IntellectualFreedomResourceResponse
)
from ...services.book_challenge_service import (
    BookChallengeService, IntellectualFreedomService
)
from ...services.organization_features_service import OrganizationFeaturesService
from .auth import get_current_user, get_optional_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/book-challenges", tags=["book-challenges"])


async def _check_banned_books_feature(db: AsyncSession) -> None:
    """Check if banned books tracking feature is enabled."""
    is_enabled = await OrganizationFeaturesService.is_feature_enabled(
        db, "banned_books_tracking_enabled"
    )
    if not is_enabled:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Banned books tracking feature is not enabled",
        )


def _ensure_staff(current_user: User) -> None:
    """Ensure user has staff or admin role."""
    if current_user.role not in [UserRole.STAFF, UserRole.ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Staff or admin access required",
        )


# ============================================================================
# Public Endpoints (for intellectual freedom page)
# ============================================================================

@router.get("/public", response_model=list[BookChallengePublicResponse])
async def list_public_challenges(
    limit: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """
    List publicly visible book challenges for the intellectual freedom page.

    This endpoint is public and returns sanitized challenge information
    that the library has chosen to share.
    """
    await _check_banned_books_feature(db)
    challenges = await BookChallengeService.list_public_challenges(db, limit=limit)
    return [
        BookChallengePublicResponse(
            id=c.id,
            public_title=c.public_title,
            title=c.title,
            author=c.author,
            primary_reason=c.primary_reason.value if c.primary_reason else "OTHER",
            outcome=c.outcome.value if c.outcome else "PENDING",
            public_summary=c.public_summary,
            lessons_learned=c.lessons_learned,
            date_received=c.date_received,
            date_resolved=c.date_resolved,
        )
        for c in challenges
    ]


@router.get("/public/stats", response_model=BookChallengeStats)
async def get_public_stats(
    db: AsyncSession = Depends(get_db),
):
    """
    Get public statistics about book challenges.

    Returns aggregate data about challenges without exposing sensitive details.
    """
    await _check_banned_books_feature(db)
    stats = await BookChallengeService.get_statistics(db)
    return BookChallengeStats(**stats)


# ============================================================================
# Staff Endpoints (require authentication)
# ============================================================================

@router.get("", response_model=PaginatedBookChallenges)
async def list_challenges(
    status: str | None = Query(None, description="Filter by status"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    List all book challenges (staff only).

    Returns full challenge information including challenger details.
    """
    await _check_banned_books_feature(db)
    _ensure_staff(current_user)

    challenges, total = await BookChallengeService.list_challenges(
        db, status=status, page=page, per_page=per_page
    )

    return PaginatedBookChallenges(
        items=[BookChallengeResponse.model_validate(c) for c in challenges],
        total=total,
        page=page,
        per_page=per_page,
        pages=ceil(total / per_page) if total > 0 else 1,
    )


@router.post("", response_model=BookChallengeResponse, status_code=status.HTTP_201_CREATED)
async def create_challenge(
    challenge_data: BookChallengeCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Create a new book challenge (staff only).

    Used when a formal reconsideration request is received.
    """
    await _check_banned_books_feature(db)
    _ensure_staff(current_user)

    challenge = await BookChallengeService.create_challenge(
        db, challenge_data.model_dump()
    )
    return BookChallengeResponse.model_validate(challenge)


@router.get("/stats", response_model=BookChallengeStats)
async def get_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get detailed statistics about book challenges (staff only)."""
    await _check_banned_books_feature(db)
    _ensure_staff(current_user)
    stats = await BookChallengeService.get_statistics(db)
    return BookChallengeStats(**stats)


@router.get("/{challenge_id}", response_model=BookChallengeDetailResponse)
async def get_challenge(
    challenge_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get a specific book challenge with full details (staff only)."""
    await _check_banned_books_feature(db)
    _ensure_staff(current_user)

    challenge = await BookChallengeService.get_challenge(
        db, challenge_id, include_notes=True
    )
    if not challenge:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Book challenge not found",
        )

    return BookChallengeDetailResponse.model_validate(challenge)


@router.put("/{challenge_id}", response_model=BookChallengeResponse)
async def update_challenge(
    challenge_id: int,
    update_data: BookChallengeUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a book challenge (staff only)."""
    await _check_banned_books_feature(db)
    _ensure_staff(current_user)

    challenge = await BookChallengeService.update_challenge(
        db, challenge_id, update_data.model_dump(exclude_unset=True),
        resolved_by=current_user
    )
    if not challenge:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Book challenge not found",
        )

    return BookChallengeResponse.model_validate(challenge)


@router.get("/{challenge_id}/notes", response_model=BookChallengeNoteResponse)
@router.post("/{challenge_id}/notes", response_model=BookChallengeNoteResponse)
async def add_challenge_note(
    challenge_id: int,
    note_data: BookChallengeNoteCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Add a note to a book challenge (staff only)."""
    await _check_banned_books_feature(db)
    _ensure_staff(current_user)

    # Verify challenge exists
    challenge = await BookChallengeService.get_challenge(db, challenge_id)
    if not challenge:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Book challenge not found",
        )

    note = await BookChallengeService.add_note(
        db, challenge_id,
        note=note_data.note,
        is_internal=note_data.is_internal,
        created_by=current_user
    )
    return BookChallengeNoteResponse.model_validate(note)


# ============================================================================
# Intellectual Freedom Resources Endpoints
# ============================================================================

resources_router = APIRouter(
    prefix="/intellectual-freedom-resources",
    tags=["intellectual-freedom"]
)


@resources_router.get("", response_model=list[IntellectualFreedomResourceResponse])
async def list_resources(
    resource_type: str | None = Query(None, description="Filter by type"),
    db: AsyncSession = Depends(get_db),
):
    """
    List intellectual freedom resources.

    Public endpoint for the banned books information page.
    """
    await _check_banned_books_feature(db)
    resources = await IntellectualFreedomService.list_resources(
        db, active_only=True, resource_type=resource_type
    )
    return [IntellectualFreedomResourceResponse.model_validate(r) for r in resources]


@resources_router.post(
    "",
    response_model=IntellectualFreedomResourceResponse,
    status_code=status.HTTP_201_CREATED
)
async def create_resource(
    resource_data: IntellectualFreedomResourceCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new intellectual freedom resource (staff only)."""
    await _check_banned_books_feature(db)
    _ensure_staff(current_user)

    resource = await IntellectualFreedomService.create_resource(
        db, resource_data.model_dump()
    )
    return IntellectualFreedomResourceResponse.model_validate(resource)


@resources_router.get("/{resource_id}", response_model=IntellectualFreedomResourceResponse)
async def get_resource(
    resource_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Get a specific intellectual freedom resource."""
    await _check_banned_books_feature(db)
    resource = await IntellectualFreedomService.get_resource(db, resource_id)
    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource not found",
        )
    return IntellectualFreedomResourceResponse.model_validate(resource)


@resources_router.put("/{resource_id}", response_model=IntellectualFreedomResourceResponse)
async def update_resource(
    resource_id: int,
    update_data: IntellectualFreedomResourceUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update an intellectual freedom resource (staff only)."""
    await _check_banned_books_feature(db)
    _ensure_staff(current_user)

    resource = await IntellectualFreedomService.update_resource(
        db, resource_id, update_data.model_dump(exclude_unset=True)
    )
    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource not found",
        )
    return IntellectualFreedomResourceResponse.model_validate(resource)


@resources_router.delete("/{resource_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_resource(
    resource_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete an intellectual freedom resource (staff only)."""
    await _check_banned_books_feature(db)
    _ensure_staff(current_user)

    success = await IntellectualFreedomService.delete_resource(db, resource_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource not found",
        )
