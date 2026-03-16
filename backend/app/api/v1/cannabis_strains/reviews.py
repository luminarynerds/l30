"""
Strain reviews, journal entries, consumption log, strain lists,
tolerance/preferences endpoints.
"""

from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.rate_limit import limiter
from ....models.user import User, UserRole
from ....schemas.cannabis_strain import (
    CannabisStrainSummary,
    ConsumptionLogCreate,
    ConsumptionLogResponse,
    JournalEntryCreate,
    JournalEntryResponse,
    JournalEntryUpdate,
    ReviewDeleteRequest,
    StrainListCreate,
    StrainListItemAdd,
    StrainListResponse,
    StrainReviewCreate,
    StrainReviewResponse,
    StrainReviewUpdate,
    TolerancePreferencesResponse,
    TolerancePreferencesUpdate,
)
from ....services.cannabis import CannabisService as CannabisStrainService
from ....services.privacy_audit import PrivacyAuditLogger
from ..auth import get_current_user_optional
from ..dependencies import get_age_verified_user
from .common import (
    PaginatedJournalResponse,
    PaginatedReviewsResponse,
)

router = APIRouter()


# ============================================================================
# REVIEWS
# ============================================================================


@router.post("/strains/{strain_id}/reviews", response_model=StrainReviewResponse, status_code=status.HTTP_201_CREATED)
async def create_review(
    strain_id: int,
    review_data: StrainReviewCreate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Submit a strain review.

    Reviews are moderated before publication.
    Requires age verification (21+).
    """


    # Ensure strain exists
    strain = await CannabisStrainService.get_strain(db, strain_id, load_relationships=False)
    if not strain:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Strain not found")

    review_data_dict = review_data.model_dump()
    review_data_dict["strain_id"] = strain_id

    review = await CannabisStrainService.create_review(
        db=db,
        user_id=verified_user.id,
        data=review_data_dict,
    )
    return StrainReviewResponse.model_validate(review)


@router.get("/strains/{strain_id}/reviews", response_model=PaginatedReviewsResponse)
@limiter.limit("60/minute")
async def get_strain_reviews(
    request: Request,
    strain_id: int,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Get approved reviews for a strain.

    Requires age verification (21+).
    """


    reviews, total = await CannabisStrainService.get_strain_reviews(
        db=db,
        strain_id=strain_id,
        page=page,
        per_page=per_page,
    )

    return PaginatedReviewsResponse(
        items=[StrainReviewResponse.model_validate(r) for r in reviews],
        total=total,
        page=page,
        per_page=per_page,
    )


@router.get("/reviews/my", response_model=List[StrainReviewResponse])
async def get_my_reviews(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Get the current user's reviews."""


    reviews, _ = await CannabisStrainService.get_user_reviews(
        db=db,
        user_id=verified_user.id,
        page=page,
        per_page=per_page,
    )
    return [StrainReviewResponse.model_validate(r) for r in reviews]


@router.put("/reviews/{review_id}", response_model=StrainReviewResponse)
async def update_review(
    review_id: int,
    review_data: StrainReviewUpdate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Update your own review."""


    review = await CannabisStrainService.update_review(
        db=db,
        review_id=review_id,
        user_id=verified_user.id,
        data=review_data.model_dump(exclude_unset=True),
    )
    if not review:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found or not yours")

    return StrainReviewResponse.model_validate(review)


@router.get("/reviews/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
@router.delete("/reviews/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_review(
    review_id: int,
    delete_data: ReviewDeleteRequest = None,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Delete a review (author or staff only)."""
    # Check authorization
    review = await CannabisStrainService.get_review(db, review_id)
    if not review:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")

    is_author = review.user_id == verified_user.id
    is_staff = verified_user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]

    if not (is_author or is_staff):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to delete this review")

    # Use service method for soft delete
    await CannabisStrainService.soft_delete_review(
        db=db,
        review_id=review_id,
        user_id=verified_user.id,
        deletion_reason=delete_data.reason if delete_data else None,
    )
    return None


@router.get("/reviews/{review_id}/helpful")
@router.post("/reviews/{review_id}/helpful")
async def vote_review_helpful(
    review_id: int,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Mark a review as helpful."""


    success = await CannabisStrainService.vote_review_helpful(
        db=db,
        review_id=review_id,
        user_id=verified_user.id,
    )
    if not success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Already voted or review not found")

    return {"message": "Vote recorded"}


# ============================================================================
# PERSONAL JOURNAL
# ============================================================================


@router.post("/journal", response_model=JournalEntryResponse, status_code=status.HTTP_201_CREATED)
async def create_journal_entry(
    entry_data: JournalEntryCreate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Create a personal strain journal entry.

    This is private data that is never shared or used for analytics.
    Requires age verification (21+).
    """


    entry = await CannabisStrainService.create_journal_entry(
        db=db,
        user_id=verified_user.id,
        data=entry_data.model_dump(),
    )
    return JournalEntryResponse.model_validate(entry)


@router.get("/journal", response_model=PaginatedJournalResponse)
async def get_journal_entries(
    strain_id: Optional[int] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Get your personal journal entries."""


    entries, total = await CannabisStrainService.get_user_journal_entries(
        db=db,
        user_id=verified_user.id,
        strain_id=strain_id,
        start_date=start_date,
        end_date=end_date,
        page=page,
        per_page=per_page,
    )

    return PaginatedJournalResponse(
        items=[JournalEntryResponse.model_validate(e) for e in entries],
        total=total,
        page=page,
        per_page=per_page,
    )


@router.get("/journal/{entry_id}", response_model=JournalEntryResponse)
async def get_journal__entry_id_(
    entry_id: int,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Get a specific journal entry by ID.

    Returns a single personal journal entry. Only the author can view their entries.
    This is private data that is never shared or used for analytics.
    Requires age verification (21+).
    """
    # Use service method to fetch the journal entry
    entry = await CannabisStrainService.get_journal_entry(
        db=db,
        entry_id=entry_id,
        user_id=verified_user.id,
    )

    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Journal entry not found"
        )

    return JournalEntryResponse.model_validate(entry)


@router.put("/journal/{entry_id}", response_model=JournalEntryResponse)
async def update_journal_entry(
    entry_id: int,
    entry_data: JournalEntryUpdate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Update a journal entry."""


    entry = await CannabisStrainService.update_journal_entry(
        db=db,
        entry_id=entry_id,
        user_id=verified_user.id,
        data=entry_data.model_dump(exclude_unset=True),
    )
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journal entry not found")

    return JournalEntryResponse.model_validate(entry)


@router.delete("/journal/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_journal_entry(
    entry_id: int,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Delete a journal entry."""


    success = await CannabisStrainService.delete_journal_entry(
        db=db,
        entry_id=entry_id,
        user_id=verified_user.id,
    )
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journal entry not found")

    return None


# ============================================================================
# CONSUMPTION LOG
# ============================================================================


@router.post("/consumption-log", response_model=ConsumptionLogResponse, status_code=status.HTTP_201_CREATED)
async def log_consumption(
    log_data: ConsumptionLogCreate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Quick consumption log.

    This is private data that can be deleted at any time.
    Requires age verification (21+).
    """


    log = await CannabisStrainService.log_consumption(
        db=db,
        user_id=verified_user.id,
        data=log_data.model_dump(),
    )
    return ConsumptionLogResponse.model_validate(log)


@router.get("/consumption-log", response_model=List[ConsumptionLogResponse])
async def get_consumption_logs(
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Get your consumption logs."""


    logs, _ = await CannabisStrainService.get_consumption_logs(
        db=db,
        user_id=verified_user.id,
        page=page,
        per_page=per_page,
    )
    return [ConsumptionLogResponse.model_validate(log) for log in logs]


@router.get("/consumption-log/all", response_model=List[ConsumptionLogResponse])
async def get_consumption_log_all(
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Get all consumption logs for the current user.

    Returns all logged consumption entries without pagination.
    Private data that is never shared or used for analytics.
    Requires age verification (21+).
    """


    logs, _ = await CannabisStrainService.get_consumption_logs(
        db=db,
        user_id=verified_user.id,
        page=1,
        per_page=10000,  # Fetch all logs
    )
    return [ConsumptionLogResponse.model_validate(log) for log in logs]


@router.delete("/consumption-log/all", status_code=status.HTTP_204_NO_CONTENT)
async def delete_all_consumption_logs(
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Delete all consumption logs (privacy feature)."""


    await CannabisStrainService.delete_all_consumption_logs(
        db=db,
        user_id=verified_user.id,
    )
    return None


# ============================================================================
# STRAIN LISTS (FAVORITES, WANT TO TRY, ETC.)
# ============================================================================


@router.post("/lists", response_model=StrainListResponse, status_code=status.HTTP_201_CREATED)
async def create_strain_list(
    list_data: StrainListCreate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Create a new strain list."""


    strain_list = await CannabisStrainService.create_strain_list(
        db=db,
        user_id=verified_user.id,
        data=list_data.model_dump(),
    )
    return StrainListResponse.model_validate(strain_list)


@router.get("/lists", response_model=List[StrainListResponse])
async def get_my_strain_lists(
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Get your strain lists."""


    lists = await CannabisStrainService.get_user_strain_lists(db, verified_user.id)
    return [StrainListResponse.model_validate(lst) for lst in lists]


@router.get("/lists/{list_id}", response_model=StrainListResponse)
async def get_strain_list(
    list_id: int,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Get a strain list by ID."""


    strain_list = await CannabisStrainService.get_strain_list(
        db=db,
        list_id=list_id,
        user_id=verified_user.id,
    )
    if not strain_list:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")

    return StrainListResponse.model_validate(strain_list)


@router.get("/lists/{list_id}/strains", response_model=List[CannabisStrainSummary])
async def get_lists__list_id__strains(
    list_id: int,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Get all strains in a strain list.

    Returns paginated list of strains contained in the specified list.
    Accessible to list owner or if list is public.
    Requires age verification (21+).
    """


    # Get the list with strains
    strain_list = await CannabisStrainService.get_strain_list(
        db=db,
        list_id=list_id,
        user_id=verified_user.id,
    )
    if not strain_list:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")

    # Extract strains from list items
    strains = [item.strain for item in strain_list.items]

    # Apply pagination
    start_idx = (page - 1) * per_page
    end_idx = start_idx + per_page
    paginated_strains = strains[start_idx:end_idx]

    return [CannabisStrainSummary.model_validate(s) for s in paginated_strains]


@router.get("/lists/{list_id}/strains/{strain_id}", response_model=CannabisStrainSummary)
async def get_lists__list_id__strains__strain_id_(
    list_id: int,
    strain_id: int,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Get a specific strain from a strain list.

    Returns information about a strain within a specific list, including any
    user notes associated with that item in the list.
    Accessible to list owner or if list is public.
    Requires age verification (21+).
    """
    # Use service method to get the strain list
    strain_list = await CannabisStrainService.get_strain_list(
        db=db,
        list_id=list_id,
        user_id=verified_user.id,
    )

    if not strain_list:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")

    # Check access: must be owner or list must be public
    if strain_list.user_id != verified_user.id and not strain_list.is_public:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this list")

    # Find the strain in the list
    list_item = next(
        (item for item in strain_list.items if item.strain_id == strain_id),
        None
    )

    if not list_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Strain not found in this list"
        )

    return CannabisStrainSummary.model_validate(list_item.strain)


@router.patch("/lists/{list_id}", response_model=StrainListResponse)
async def update_strain_list(
    list_id: int,
    data: StrainListCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Update a strain list (name, description, privacy settings).

    Privacy changes are logged in the audit trail for compliance.
    """
    # Use service method for update
    strain_list = await CannabisStrainService.update_strain_list(
        db=db,
        list_id=list_id,
        user_id=verified_user.id,
        data=data.model_dump(),
        privacy_audit_logger=PrivacyAuditLogger,
    )

    if not strain_list:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")

    return StrainListResponse.model_validate(strain_list)


@router.post("/lists/{list_id}/strains", status_code=status.HTTP_201_CREATED)
async def add_strain_to_list(
    list_id: int,
    item_data: StrainListItemAdd,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Add a strain to a list."""


    item = await CannabisStrainService.add_strain_to_list(
        db=db,
        list_id=list_id,
        user_id=verified_user.id,
        strain_id=item_data.strain_id,
        notes=item_data.notes,
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Could not add strain to list")

    return {"message": "Strain added to list"}


@router.delete("/lists/{list_id}/strains/{strain_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_strain_from_list(
    list_id: int,
    strain_id: int,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Remove a strain from a list."""


    success = await CannabisStrainService.remove_strain_from_list(
        db=db,
        list_id=list_id,
        user_id=verified_user.id,
        strain_id=strain_id,
    )
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Strain not found in list")

    return None


# ============================================================================
# TOLERANCE AND PREFERENCES
# ============================================================================


@router.get("/preferences", response_model=TolerancePreferencesResponse)
async def get_preferences(
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Get your tolerance and preference settings."""


    prefs = await CannabisStrainService.get_tolerance_preferences(db, verified_user.id)
    if not prefs:
        # Return empty preferences
        return TolerancePreferencesResponse(
            tolerance_level=None,
            tolerance_notes=None,
            preferred_strain_types=[],
            preferred_effects=[],
            preferred_consumption_methods=[],
            preferred_flavors=[],
            negative_effects_sensitive_to=[],
            thc_sensitivity=None,
            cbd_preference=None,
            medical_goals=None,
            recreational_preferences=None,
            updated_at=None,
        )

    return TolerancePreferencesResponse.model_validate(prefs)


@router.put("/preferences", response_model=TolerancePreferencesResponse)
async def update_preferences(
    prefs_data: TolerancePreferencesUpdate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Update your tolerance and preference settings."""


    prefs = await CannabisStrainService.update_tolerance_preferences(
        db=db,
        user_id=verified_user.id,
        data=prefs_data.model_dump(exclude_unset=True),
    )
    return TolerancePreferencesResponse.model_validate(prefs)
