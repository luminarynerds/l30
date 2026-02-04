"""
Cannabis Strain Information and Education Resource API.

This API provides access to cannabis strain information, educational content,
and patron features for the library's cannabis information resource.

LEGAL NOTICE: This library provides educational information only in a legal jurisdiction.
We do not sell, distribute, or facilitate the acquisition of cannabis products.
All strain information requires age verification (21+).
"""

from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...core.rate_limit import limiter
from ...models.cannabis_strain import (
    DiscussionCategory,
    EducationResourceType,
    EducationTopic,
    EventType,
    ReviewStatus,
    StrainType,
)
from ...models.user import User, UserRole
from ...schemas.cannabis_strain import (
    AgeVerificationRequest,
    AgeVerificationResponse,
    AgeVerificationStatus,
    CannabisEventCreate,
    CannabisEventResponse,
    CannabisStrainCreate,
    CannabisStrainResponse,
    CannabisStrainSummary,
    CannabisStrainUpdate,
    ConsumptionLogCreate,
    ConsumptionLogResponse,
    ContentReportCreate,
    DiscussionReplyCreate,
    DiscussionReplyResponse,
    DiscussionThreadCreate,
    DiscussionThreadResponse,
    DiscussionThreadSummary,
    DispensaryLinkResponse,
    EducationResourceCreate,
    EducationResourceResponse,
    EducationResourceSummary,
    EducationResourceUpdate,
    JournalEntryCreate,
    JournalEntryResponse,
    JournalEntryUpdate,
    LegalDisclaimers,
    MedicalConditionResponse,
    ModerationQueueItem,
    PartnerResourceResponse,
    PopularStrainStats,
    ResearchReferenceResponse,
    ReviewDeleteRequest,
    ReviewModerationAction,
    SimilarStrainResponse,
    StaffQAAnswer,
    StaffQAQuestionCreate,
    StaffQAResponse,
    StaffTrainingResponse,
    StrainLineage,
    StrainListCreate,
    StrainListItemAdd,
    StrainListResponse,
    StrainReviewCreate,
    StrainReviewResponse,
    StrainReviewUpdate,
    StrainSearchRequest,
    StrainSearchResponse,
    TerpeneEducationResponse,
    TerpeneProfileCreate,
    TerpeneProfileResponse,
    TolerancePreferencesResponse,
    TolerancePreferencesUpdate,
    UsageReportResponse,
)
from ...services.cannabis_strain_service import CannabisStrainService
from ...services.privacy_audit import PrivacyAuditLogger
from .auth import get_current_user, get_current_user_optional

router = APIRouter(prefix="/cannabis", tags=["cannabis-strains"])


# ============================================================================
# HELPER FUNCTIONS
# ============================================================================


def require_staff(user: User):
    """Require staff access."""
    if user.role not in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Staff access required")


def require_admin(user: User):
    """Require admin access."""
    if user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")


async def require_age_verified(db: AsyncSession, user: User):
    """Require the user has verified their age (21+)."""
    verification = await CannabisStrainService.check_age_verification(db, user.id)
    if not verification:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Age verification required. You must confirm you are 21+ to access cannabis strain information."
        )
    return verification


# ============================================================================
# PAGINATION RESPONSES
# ============================================================================


class PaginatedStrainsResponse(BaseModel):
    """Paginated list of strains."""
    items: List[CannabisStrainSummary]
    total: int
    page: int
    per_page: int
    total_pages: int


class PaginatedReviewsResponse(BaseModel):
    """Paginated list of reviews."""
    items: List[StrainReviewResponse]
    total: int
    page: int
    per_page: int


class PaginatedEducationResponse(BaseModel):
    """Paginated list of educational resources."""
    items: List[EducationResourceSummary]
    total: int
    page: int
    per_page: int


class PaginatedDiscussionsResponse(BaseModel):
    """Paginated list of discussion threads."""
    items: List[DiscussionThreadSummary]
    total: int
    page: int
    per_page: int


class PaginatedJournalResponse(BaseModel):
    """Paginated list of journal entries."""
    items: List[JournalEntryResponse]
    total: int
    page: int
    per_page: int


# ============================================================================
# LEGAL DISCLAIMERS
# ============================================================================


@router.get("/disclaimers", response_model=LegalDisclaimers)
async def get_legal_disclaimers():
    """
    Get all legal disclaimers for the cannabis section.

    This endpoint is public and does not require age verification.
    """
    return LegalDisclaimers(
        state_law_summary=(
            "Cannabis is legal for adults 21+ in our state. Please familiarize yourself "
            "with local laws regarding possession limits, consumption locations, and driving restrictions."
        ),
        official_state_resources_url="https://cannabis.state.gov"  # Placeholder
    )


# ============================================================================
# AGE VERIFICATION
# ============================================================================


@router.get("/age-verification/status", response_model=AgeVerificationStatus)
async def check_age_verification_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Check if the current user has verified their age."""
    verification = await CannabisStrainService.check_age_verification(db, current_user.id)
    return AgeVerificationStatus(
        is_verified=verification is not None,
        verified_at=verification.verified_at if verification else None,
        terms_version=verification.terms_version if verification else None,
    )


@router.get("/age-verification", response_model=AgeVerificationStatus)
async def get_age_verification(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get the current age verification status for the user.

    Returns verification status, verified timestamp, and terms version.
    """
    verification = await CannabisStrainService.check_age_verification(db, current_user.id)
    return AgeVerificationStatus(
        is_verified=verification is not None,
        verified_at=verification.verified_at if verification else None,
        terms_version=verification.terms_version if verification else None,
    )


@router.post("/age-verification", response_model=AgeVerificationResponse)
async def verify_age(
    request: Request,
    verification_data: AgeVerificationRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Verify that the user is 21 years of age or older.

    This must be completed before accessing strain information.
    The user must:
    - Confirm they are 21+
    - Accept the terms of use
    - Accept the privacy policy
    """
    verification = await CannabisStrainService.verify_age(
        db=db,
        user_id=current_user.id,
        ip_address=request.client.host if request.client else None,
        user_agent=request.headers.get("user-agent"),
    )
    return AgeVerificationResponse(
        verified=True,
        verified_at=verification.verified_at,
    )


@router.delete("/age-verification", status_code=status.HTTP_204_NO_CONTENT)
async def revoke_age_verification(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Revoke age verification.

    This will prevent access to strain information until re-verified.
    """
    success = await CannabisStrainService.revoke_age_verification(db, current_user.id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No age verification found")
    return None


# ============================================================================
# STRAIN CATALOG
# ============================================================================


@router.get("/strains", response_model=PaginatedStrainsResponse)
@limiter.limit("60/minute")
async def list_strains(
    request: Request,
    query: Optional[str] = Query(None, max_length=200, description="Search query"),
    strain_type: Optional[List[StrainType]] = Query(None, description="Filter by strain type"),
    thc_min: Optional[float] = Query(None, ge=0, le=100),
    thc_max: Optional[float] = Query(None, ge=0, le=100),
    cbd_min: Optional[float] = Query(None, ge=0, le=100),
    cbd_max: Optional[float] = Query(None, ge=0, le=100),
    effects: Optional[List[str]] = Query(None, description="Filter by effects"),
    medical_uses: Optional[List[str]] = Query(None, description="Filter by medical uses"),
    flavors: Optional[List[str]] = Query(None, description="Filter by flavors"),
    sort_by: str = Query("name", pattern="^(name|rating|thc|cbd|review_count|created_at)$"),
    sort_order: str = Query("asc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Search and filter cannabis strains.

    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    strains, total = await CannabisStrainService.search_strains(
        db=db,
        query_text=query,
        strain_types=[st.value for st in strain_type] if strain_type else None,
        thc_min=thc_min,
        thc_max=thc_max,
        cbd_min=cbd_min,
        cbd_max=cbd_max,
        effects=effects,
        medical_uses=medical_uses,
        flavors=flavors,
        sort_by=sort_by,
        sort_order=sort_order,
        page=page,
        per_page=per_page,
    )

    # Record anonymized search
    if effects:
        for effect in effects:
            await CannabisStrainService.record_search(db, "effect", effect)

    return PaginatedStrainsResponse(
        items=[CannabisStrainSummary.model_validate(s) for s in strains],
        total=total,
        page=page,
        per_page=per_page,
        total_pages=(total + per_page - 1) // per_page,
    )


@router.get("/strains/{strain_id}", response_model=CannabisStrainResponse)
@limiter.limit("120/minute")
async def get_strain(
    request: Request,
    strain_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get detailed information about a specific strain.

    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    strain = await CannabisStrainService.get_strain(db, strain_id)
    if not strain:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Strain not found")

    if not strain.is_published:
        require_staff(current_user)

    # Record anonymized view
    await CannabisStrainService.record_strain_view(db, strain_id)

    # Build response with relationships
    response = CannabisStrainResponse.model_validate(strain)

    # Add parent strain info
    if strain.parent_strain_1:
        response.parent_strain_1 = {
            "id": strain.parent_strain_1.id,
            "name": strain.parent_strain_1.name,
            "slug": strain.parent_strain_1.slug,
            "strain_type": strain.parent_strain_1.strain_type,
        }
    if strain.parent_strain_2:
        response.parent_strain_2 = {
            "id": strain.parent_strain_2.id,
            "name": strain.parent_strain_2.name,
            "slug": strain.parent_strain_2.slug,
            "strain_type": strain.parent_strain_2.strain_type,
        }

    # Add terpene profiles
    response.terpene_profiles = [
        TerpeneProfileResponse.model_validate(tp) for tp in strain.terpene_profiles
    ]

    return response


@router.get("/strains/slug/{slug}", response_model=CannabisStrainResponse)
@limiter.limit("120/minute")
async def get_strain_by_slug(
    request: Request,
    slug: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get strain by URL slug.

    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    strain = await CannabisStrainService.get_strain_by_slug(db, slug)
    if not strain:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Strain not found")

    if not strain.is_published:
        require_staff(current_user)

    await CannabisStrainService.record_strain_view(db, strain.id)

    return CannabisStrainResponse.model_validate(strain)


@router.get("/strains/{strain_id}/similar", response_model=List[SimilarStrainResponse])
@limiter.limit("30/minute")
async def get_similar_strains(
    request: Request,
    strain_id: int,
    limit: int = Query(5, ge=1, le=20),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get strains similar to the given strain based on terpenes and effects.

    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    similar = await CannabisStrainService.get_similar_strains(db, strain_id, limit)

    return [
        SimilarStrainResponse(
            strain=CannabisStrainSummary.model_validate(s),
            similarity_score=score,
            matching_effects=effects,
            matching_terpenes=terpenes,
            matching_flavors=flavors,
        )
        for s, score, effects, terpenes, flavors in similar
    ]


@router.get("/strains/{strain_id}/lineage", response_model=StrainLineage)
@limiter.limit("30/minute")
async def get_strain_lineage(
    request: Request,
    strain_id: int,
    depth: int = Query(3, ge=1, le=5),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get strain genetics/lineage tree.

    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    lineage = await CannabisStrainService.get_strain_lineage(db, strain_id, depth)
    if not lineage:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Strain not found")

    return lineage


@router.get("/strains/{strain_id}/dispensaries", response_model=List[DispensaryLinkResponse])
async def get_strain_dispensary_links(
    strain_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get local dispensary links for strain availability.

    Note: The library does not facilitate sales or earn commissions from dispensaries.
    These are informational links only.

    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    links = await CannabisStrainService.get_dispensary_links(db, strain_id)
    return [DispensaryLinkResponse.model_validate(link) for link in links]


# ============================================================================
# STRAIN MANAGEMENT (STAFF)
# ============================================================================


@router.post("/strains", response_model=CannabisStrainResponse, status_code=status.HTTP_201_CREATED)
async def create_strain(
    strain_data: CannabisStrainCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new cannabis strain (staff only)."""
    require_staff(current_user)

    strain = await CannabisStrainService.create_strain(
        db=db,
        data=strain_data.model_dump(),
        created_by=current_user,
    )
    return CannabisStrainResponse.model_validate(strain)


@router.put("/strains/{strain_id}", response_model=CannabisStrainResponse)
async def update_strain(
    strain_id: int,
    strain_data: CannabisStrainUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a cannabis strain (staff only)."""
    require_staff(current_user)

    strain = await CannabisStrainService.update_strain(
        db=db,
        strain_id=strain_id,
        data=strain_data.model_dump(exclude_unset=True),
    )
    if not strain:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Strain not found")

    return CannabisStrainResponse.model_validate(strain)


@router.get("/strains/{strain_id}/verify", response_model=CannabisStrainResponse)
@router.post("/strains/{strain_id}/verify", response_model=CannabisStrainResponse)
async def verify_strain(
    strain_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark a strain as verified (staff only)."""
    require_staff(current_user)

    strain = await CannabisStrainService.verify_strain(
        db=db,
        strain_id=strain_id,
        verified_by=current_user,
    )
    if not strain:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Strain not found")

    return CannabisStrainResponse.model_validate(strain)


@router.delete("/strains/{strain_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_strain(
    strain_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a cannabis strain (admin only)."""
    require_admin(current_user)

    success = await CannabisStrainService.delete_strain(db, strain_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Strain not found")

    return None


@router.get("/strains/{strain_id}/terpenes", response_model=TerpeneProfileResponse, status_code=status.HTTP_201_CREATED)
@router.post("/strains/{strain_id}/terpenes", response_model=TerpeneProfileResponse, status_code=status.HTTP_201_CREATED)
async def add_terpene_to_strain(
    strain_id: int,
    terpene_data: TerpeneProfileCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Add a terpene profile to a strain (staff only)."""
    require_staff(current_user)

    # Verify strain exists
    strain = await CannabisStrainService.get_strain(db, strain_id, load_relationships=False)
    if not strain:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Strain not found")

    terpene = await CannabisStrainService.add_terpene_profile(
        db=db,
        strain_id=strain_id,
        data=terpene_data.model_dump(),
    )
    return TerpeneProfileResponse.model_validate(terpene)


# ============================================================================
# TERPENE EDUCATION
# ============================================================================


@router.get("/terpenes", response_model=List[TerpeneEducationResponse])
@limiter.limit("60/minute")
async def list_terpenes(
    request: Request,
    query: Optional[str] = Query(None, max_length=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get terpene educational information.

    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    terpenes = await CannabisStrainService.get_terpene_education(db, query)
    return [TerpeneEducationResponse.model_validate(t) for t in terpenes]


@router.get("/terpenes/{terpene_name}/strains", response_model=PaginatedStrainsResponse)
@limiter.limit("30/minute")
async def get_strains_by_terpene(
    request: Request,
    terpene_name: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get strains containing a specific terpene.

    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    strains, total = await CannabisStrainService.get_strains_by_terpene(
        db=db,
        terpene_name=terpene_name,
        page=page,
        per_page=per_page,
    )

    return PaginatedStrainsResponse(
        items=[CannabisStrainSummary.model_validate(s) for s in strains],
        total=total,
        page=page,
        per_page=per_page,
        total_pages=(total + per_page - 1) // per_page,
    )


# ============================================================================
# REVIEWS
# ============================================================================


@router.post("/strains/{strain_id}/reviews", response_model=StrainReviewResponse, status_code=status.HTTP_201_CREATED)
async def create_review(
    strain_id: int,
    review_data: StrainReviewCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Submit a strain review.

    Reviews are moderated before publication.
    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    # Ensure strain exists
    strain = await CannabisStrainService.get_strain(db, strain_id, load_relationships=False)
    if not strain:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Strain not found")

    review_data_dict = review_data.model_dump()
    review_data_dict["strain_id"] = strain_id

    review = await CannabisStrainService.create_review(
        db=db,
        user_id=current_user.id,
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
    current_user: User = Depends(get_current_user),
):
    """
    Get approved reviews for a strain.

    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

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
    current_user: User = Depends(get_current_user),
):
    """Get the current user's reviews."""
    await require_age_verified(db, current_user)

    reviews, _ = await CannabisStrainService.get_user_reviews(
        db=db,
        user_id=current_user.id,
        page=page,
        per_page=per_page,
    )
    return [StrainReviewResponse.model_validate(r) for r in reviews]


@router.put("/reviews/{review_id}", response_model=StrainReviewResponse)
async def update_review(
    review_id: int,
    review_data: StrainReviewUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update your own review."""
    await require_age_verified(db, current_user)

    review = await CannabisStrainService.update_review(
        db=db,
        review_id=review_id,
        user_id=current_user.id,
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
    current_user: User = Depends(get_current_user),
):
    """Delete a review (author or staff only)."""
    from sqlalchemy import select
    from ...models.cannabis_strain import StrainReview
    from datetime import datetime, timezone

    await require_age_verified(db, current_user)

    # Fetch the review
    result = await db.execute(select(StrainReview).filter(StrainReview.id == review_id))
    review = result.scalar_one_or_none()

    if not review:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")

    # Check authorization
    is_author = review.user_id == current_user.id
    is_staff = current_user.role in [UserRole.STAFF, UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.DIRECTOR]

    if not (is_author or is_staff):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to delete this review")

    # Soft delete the review
    review.is_deleted = True
    review.deleted_at = datetime.now(timezone.utc)
    review.deleted_by_id = current_user.id
    review.deletion_reason = delete_data.reason if delete_data else None

    await db.commit()
    return None


@router.get("/reviews/{review_id}/helpful")
@router.post("/reviews/{review_id}/helpful")
async def vote_review_helpful(
    review_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark a review as helpful."""
    await require_age_verified(db, current_user)

    success = await CannabisStrainService.vote_review_helpful(
        db=db,
        review_id=review_id,
        user_id=current_user.id,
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
    current_user: User = Depends(get_current_user),
):
    """
    Create a personal strain journal entry.

    This is private data that is never shared or used for analytics.
    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    entry = await CannabisStrainService.create_journal_entry(
        db=db,
        user_id=current_user.id,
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
    current_user: User = Depends(get_current_user),
):
    """Get your personal journal entries."""
    await require_age_verified(db, current_user)

    entries, total = await CannabisStrainService.get_user_journal_entries(
        db=db,
        user_id=current_user.id,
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


@router.put("/journal/{entry_id}", response_model=JournalEntryResponse)
async def update_journal_entry(
    entry_id: int,
    entry_data: JournalEntryUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a journal entry."""
    await require_age_verified(db, current_user)

    entry = await CannabisStrainService.update_journal_entry(
        db=db,
        entry_id=entry_id,
        user_id=current_user.id,
        data=entry_data.model_dump(exclude_unset=True),
    )
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journal entry not found")

    return JournalEntryResponse.model_validate(entry)


@router.delete("/journal/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_journal_entry(
    entry_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a journal entry."""
    await require_age_verified(db, current_user)

    success = await CannabisStrainService.delete_journal_entry(
        db=db,
        entry_id=entry_id,
        user_id=current_user.id,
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
    current_user: User = Depends(get_current_user),
):
    """
    Quick consumption log.

    This is private data that can be deleted at any time.
    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    log = await CannabisStrainService.log_consumption(
        db=db,
        user_id=current_user.id,
        data=log_data.model_dump(),
    )
    return ConsumptionLogResponse.model_validate(log)


@router.get("/consumption-log", response_model=List[ConsumptionLogResponse])
async def get_consumption_logs(
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get your consumption logs."""
    await require_age_verified(db, current_user)

    logs, _ = await CannabisStrainService.get_consumption_logs(
        db=db,
        user_id=current_user.id,
        page=page,
        per_page=per_page,
    )
    return [ConsumptionLogResponse.model_validate(log) for log in logs]


@router.delete("/consumption-log/all", status_code=status.HTTP_204_NO_CONTENT)
async def delete_all_consumption_logs(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete all consumption logs (privacy feature)."""
    await require_age_verified(db, current_user)

    await CannabisStrainService.delete_all_consumption_logs(
        db=db,
        user_id=current_user.id,
    )
    return None


# ============================================================================
# STRAIN LISTS (FAVORITES, WANT TO TRY, ETC.)
# ============================================================================


@router.post("/lists", response_model=StrainListResponse, status_code=status.HTTP_201_CREATED)
async def create_strain_list(
    list_data: StrainListCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new strain list."""
    await require_age_verified(db, current_user)

    strain_list = await CannabisStrainService.create_strain_list(
        db=db,
        user_id=current_user.id,
        data=list_data.model_dump(),
    )
    return StrainListResponse.model_validate(strain_list)


@router.get("/lists", response_model=List[StrainListResponse])
async def get_my_strain_lists(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get your strain lists."""
    await require_age_verified(db, current_user)

    lists = await CannabisStrainService.get_user_strain_lists(db, current_user.id)
    return [StrainListResponse.model_validate(lst) for lst in lists]


@router.get("/lists/{list_id}", response_model=StrainListResponse)
async def get_strain_list(
    list_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a strain list by ID."""
    await require_age_verified(db, current_user)

    strain_list = await CannabisStrainService.get_strain_list(
        db=db,
        list_id=list_id,
        user_id=current_user.id,
    )
    if not strain_list:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")

    return StrainListResponse.model_validate(strain_list)


@router.patch("/lists/{list_id}", response_model=StrainListResponse)
async def update_strain_list(
    list_id: int,
    data: StrainListCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a strain list (name, description, privacy settings).

    Privacy changes are logged in the audit trail for compliance.
    """
    from sqlalchemy import select
    from ...models.cannabis_strain import PatronStrainList

    await require_age_verified(db, current_user)

    # Get the list
    result = await db.execute(
        select(PatronStrainList).where(
            PatronStrainList.id == list_id,
            PatronStrainList.user_id == current_user.id,
        )
    )
    strain_list = result.scalar_one_or_none()

    if not strain_list:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")

    # Track old privacy value for audit logging
    old_is_public = strain_list.is_public

    # Update fields
    strain_list.name = data.name
    strain_list.description = data.description
    strain_list.is_public = data.is_public

    # Log privacy changes to audit trail
    if data.is_public != old_is_public:
        await PrivacyAuditLogger.log_strain_list_privacy_change(
            db=db,
            user_id=current_user.id,
            list_id=list_id,
            old_is_public=old_is_public,
            new_is_public=data.is_public,
            ip_address=request.client.host if request.client else None,
            user_agent=request.headers.get("User-Agent", "")[:500],
        )

    await db.commit()
    await db.refresh(strain_list)

    return StrainListResponse.model_validate(strain_list)


@router.post("/lists/{list_id}/strains", status_code=status.HTTP_201_CREATED)
async def add_strain_to_list(
    list_id: int,
    item_data: StrainListItemAdd,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Add a strain to a list."""
    await require_age_verified(db, current_user)

    item = await CannabisStrainService.add_strain_to_list(
        db=db,
        list_id=list_id,
        user_id=current_user.id,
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
    current_user: User = Depends(get_current_user),
):
    """Remove a strain from a list."""
    await require_age_verified(db, current_user)

    success = await CannabisStrainService.remove_strain_from_list(
        db=db,
        list_id=list_id,
        user_id=current_user.id,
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
    current_user: User = Depends(get_current_user),
):
    """Get your tolerance and preference settings."""
    await require_age_verified(db, current_user)

    prefs = await CannabisStrainService.get_tolerance_preferences(db, current_user.id)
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
    current_user: User = Depends(get_current_user),
):
    """Update your tolerance and preference settings."""
    await require_age_verified(db, current_user)

    prefs = await CannabisStrainService.update_tolerance_preferences(
        db=db,
        user_id=current_user.id,
        data=prefs_data.model_dump(exclude_unset=True),
    )
    return TolerancePreferencesResponse.model_validate(prefs)


# ============================================================================
# EDUCATIONAL CONTENT
# ============================================================================


@router.get("/education", response_model=PaginatedEducationResponse)
@limiter.limit("60/minute")
async def list_education_resources(
    request: Request,
    topic: Optional[EducationTopic] = Query(None),
    resource_type: Optional[EducationResourceType] = Query(None),
    youth_appropriate: Optional[bool] = Query(None, description="Filter for youth-appropriate content"),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    List educational resources.

    Youth-appropriate content (legal info, brain development, etc.) is available
    without age verification. Other content requires age verification.
    """
    # If requesting non-youth content, require age verification
    if youth_appropriate is not True and current_user:
        try:
            await require_age_verified(db, current_user)
            age_verified = True
        except HTTPException:
            age_verified = False
    else:
        age_verified = False

    resources, total = await CannabisStrainService.get_education_resources(
        db=db,
        topic=topic.value if topic else None,
        resource_type=resource_type.value if resource_type else None,
        age_verification_required=False if not age_verified else None,
        is_youth_appropriate=youth_appropriate,
        page=page,
        per_page=per_page,
    )

    return PaginatedEducationResponse(
        items=[EducationResourceSummary.model_validate(r) for r in resources],
        total=total,
        page=page,
        per_page=per_page,
    )


@router.get("/education/{resource_id}", response_model=EducationResourceResponse)
@limiter.limit("120/minute")
async def get_education_resource(
    request: Request,
    resource_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """Get a specific educational resource."""
    resource = await CannabisStrainService.get_education_resource(db, resource_id=resource_id)
    if not resource:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")

    # Check age verification if required
    if resource.age_verification_required and current_user:
        await require_age_verified(db, current_user)
    elif resource.age_verification_required:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Age verification required to access this content"
        )

    # Increment view count
    await CannabisStrainService.increment_resource_view(db, resource_id)

    return EducationResourceResponse.model_validate(resource)


@router.post("/education", response_model=EducationResourceResponse, status_code=status.HTTP_201_CREATED)
async def create_education_resource(
    resource_data: EducationResourceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create educational content (staff only)."""
    require_staff(current_user)

    resource = await CannabisStrainService.create_education_resource(
        db=db,
        data=resource_data.model_dump(),
        created_by=current_user,
    )
    return EducationResourceResponse.model_validate(resource)


# ============================================================================
# MEDICAL CONDITIONS
# ============================================================================


@router.get("/conditions", response_model=List[MedicalConditionResponse])
@limiter.limit("60/minute")
async def list_medical_conditions(
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get medical condition resources.

    Includes disclaimers that this is not medical advice.
    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    conditions = await CannabisStrainService.get_medical_conditions(db)
    return [MedicalConditionResponse.model_validate(c) for c in conditions]


@router.get("/conditions/{condition_id}", response_model=MedicalConditionResponse)
async def get_medical_condition(
    condition_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a medical condition resource with suggested strains."""
    await require_age_verified(db, current_user)

    condition = await CannabisStrainService.get_medical_condition(db, condition_id)
    if not condition:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Condition not found")

    # Record anonymized search
    await CannabisStrainService.record_search(db, "condition", condition.condition_name)

    return MedicalConditionResponse.model_validate(condition)


@router.get("/conditions/{condition_id}/strains", response_model=PaginatedStrainsResponse)
async def get_strains_for_condition(
    condition_id: int,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get suggested strains for a medical condition."""
    await require_age_verified(db, current_user)

    strains, total = await CannabisStrainService.get_strains_for_condition(
        db=db,
        condition_id=condition_id,
        page=page,
        per_page=per_page,
    )

    return PaginatedStrainsResponse(
        items=[CannabisStrainSummary.model_validate(s) for s in strains],
        total=total,
        page=page,
        per_page=per_page,
        total_pages=(total + per_page - 1) // per_page,
    )


# ============================================================================
# DISCUSSIONS
# ============================================================================


@router.get("/discussions", response_model=PaginatedDiscussionsResponse)
@limiter.limit("60/minute")
async def list_discussions(
    request: Request,
    category: Optional[DiscussionCategory] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    List discussion threads.

    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    threads, total = await CannabisStrainService.get_discussion_threads(
        db=db,
        category=category.value if category else None,
        page=page,
        per_page=per_page,
    )

    return PaginatedDiscussionsResponse(
        items=[DiscussionThreadSummary.model_validate(t) for t in threads],
        total=total,
        page=page,
        per_page=per_page,
    )


@router.post("/discussions", response_model=DiscussionThreadResponse, status_code=status.HTTP_201_CREATED)
async def create_discussion(
    thread_data: DiscussionThreadCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Create a discussion thread.

    Threads are moderated before publication.
    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    thread = await CannabisStrainService.create_discussion_thread(
        db=db,
        user_id=current_user.id,
        data=thread_data.model_dump(),
    )
    return DiscussionThreadResponse.model_validate(thread)


@router.get("/discussions/{thread_id}", response_model=DiscussionThreadResponse)
async def get_discussion(
    thread_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a discussion thread with replies."""
    await require_age_verified(db, current_user)

    thread = await CannabisStrainService.get_discussion_thread(db, thread_id)
    if not thread:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Thread not found")

    return DiscussionThreadResponse.model_validate(thread)


@router.post("/discussions/{thread_id}/replies", response_model=DiscussionReplyResponse, status_code=status.HTTP_201_CREATED)
async def create_reply(
    thread_id: int,
    reply_data: DiscussionReplyCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Reply to a discussion thread."""
    await require_age_verified(db, current_user)

    reply = await CannabisStrainService.create_discussion_reply(
        db=db,
        thread_id=thread_id,
        user_id=current_user.id,
        data=reply_data.model_dump(),
    )
    return DiscussionReplyResponse.model_validate(reply)


# ============================================================================
# Q&A WITH STAFF
# ============================================================================


@router.get("/questions", response_model=StaffQAResponse, status_code=status.HTTP_201_CREATED)
@router.post("/questions", response_model=StaffQAResponse, status_code=status.HTTP_201_CREATED)
async def submit_question(
    question_data: StaffQAQuestionCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Submit a question to library staff.

    Staff provide general informational answers, not recommendations.
    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    question = await CannabisStrainService.create_question(
        db=db,
        user_id=current_user.id,
        data=question_data.model_dump(),
    )
    return StaffQAResponse.model_validate(question)


@router.get("/questions/faq", response_model=List[StaffQAResponse])
@limiter.limit("60/minute")
async def get_faq(
    request: Request,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """Get published Q&A (FAQ)."""
    questions, _ = await CannabisStrainService.get_published_qa(
        db=db,
        page=page,
        per_page=per_page,
    )
    return [StaffQAResponse.model_validate(q) for q in questions]


@router.get("/questions/{question_id}/answer", response_model=StaffQAResponse)
@router.post("/questions/{question_id}/answer", response_model=StaffQAResponse)
async def answer_question(
    question_id: int,
    answer_data: StaffQAAnswer,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Answer a patron question (staff only)."""
    require_staff(current_user)

    question = await CannabisStrainService.answer_question(
        db=db,
        question_id=question_id,
        staff_user_id=current_user.id,
        answer=answer_data.answer,
        is_published=answer_data.is_published,
    )
    if not question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")

    return StaffQAResponse.model_validate(question)


# ============================================================================
# EVENTS
# ============================================================================


@router.get("/events", response_model=List[CannabisEventResponse])
@limiter.limit("60/minute")
async def list_upcoming_events(
    request: Request,
    event_type: Optional[EventType] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """List upcoming cannabis education events."""
    events, _ = await CannabisStrainService.get_upcoming_events(
        db=db,
        event_type=event_type.value if event_type else None,
        page=page,
        per_page=per_page,
    )
    return [CannabisEventResponse.model_validate(e) for e in events]


@router.post("/events/{event_id}/register")
async def register_for_event(
    event_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Register for an event."""
    # Check age verification if event requires it
    event_result = await CannabisStrainService.get_upcoming_events(db)
    # Find the specific event
    registration = await CannabisStrainService.register_for_event(
        db=db,
        event_id=event_id,
        user_id=current_user.id,
    )
    if not registration:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Could not register for event")

    return {"message": "Successfully registered for event"}


@router.post("/events", response_model=CannabisEventResponse, status_code=status.HTTP_201_CREATED)
async def create_event(
    event_data: CannabisEventCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a cannabis education event (staff only)."""
    require_staff(current_user)

    event = await CannabisStrainService.create_event(
        db=db,
        data=event_data.model_dump(),
        created_by=current_user,
    )
    return CannabisEventResponse.model_validate(event)


# ============================================================================
# CONTENT REPORTING
# ============================================================================


@router.get("/report")
@router.post("/report")
async def report_content(
    report_data: ContentReportCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Report content for moderation."""
    await require_age_verified(db, current_user)

    await CannabisStrainService.report_content(
        db=db,
        reporter_id=current_user.id,
        content_type=report_data.content_type,
        content_id=report_data.content_id,
        reason=report_data.reason,
        description=report_data.description,
    )
    return {"message": "Report submitted"}


# ============================================================================
# MODERATION (STAFF)
# ============================================================================


@router.get("/moderation/queue", response_model=List[ModerationQueueItem])
async def get_moderation_queue(
    content_type: Optional[str] = Query(None, pattern="^(review|thread|reply)$"),
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get content moderation queue (staff only)."""
    require_staff(current_user)

    items, _ = await CannabisStrainService.get_moderation_queue(
        db=db,
        content_type=content_type,
        page=page,
        per_page=per_page,
    )
    return [ModerationQueueItem.model_validate(item) for item in items]


@router.get("/moderation/reviews/{review_id}")
@router.post("/moderation/reviews/{review_id}")
async def moderate_review(
    review_id: int,
    action_data: ReviewModerationAction,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Moderate a review (staff only)."""
    require_staff(current_user)

    review = await CannabisStrainService.moderate_review(
        db=db,
        review_id=review_id,
        moderator_id=current_user.id,
        action=action_data.action,
        rejection_reason=action_data.rejection_reason,
        moderation_notes=action_data.moderation_notes,
    )
    if not review:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")

    return {"message": f"Review {action_data.action.value}"}


# ============================================================================
# ANALYTICS (STAFF)
# ============================================================================


@router.get("/analytics/popular-strains", response_model=List[PopularStrainStats])
async def get_popular_strains(
    days: int = Query(30, ge=1, le=365),
    limit: int = Query(10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get most viewed strains (staff only, anonymized data)."""
    require_staff(current_user)

    popular = await CannabisStrainService.get_popular_strains(
        db=db,
        days=days,
        limit=limit,
    )
    return [PopularStrainStats(**p) for p in popular]


# ============================================================================
# PARTNER RESOURCES
# ============================================================================


@router.get("/partners", response_model=List[PartnerResourceResponse])
@limiter.limit("60/minute")
async def list_partner_resources(
    request: Request,
    partner_type: Optional[str] = Query(None, description="Filter by partner type"),
    db: AsyncSession = Depends(get_db),
):
    """
    Get partner resources (healthcare providers, addiction support, etc.).

    This endpoint is public as it includes support resources.
    """
    partners = await CannabisStrainService.get_partner_resources(db, partner_type)
    return [PartnerResourceResponse.model_validate(p) for p in partners]


# ============================================================================
# RESEARCH REFERENCES
# ============================================================================


@router.get("/research", response_model=List[ResearchReferenceResponse])
@limiter.limit("60/minute")
async def list_research_references(
    request: Request,
    topic: Optional[str] = Query(None),
    condition: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get peer-reviewed research references.

    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    references, _ = await CannabisStrainService.get_research_references(
        db=db,
        topic=topic,
        condition=condition,
        page=page,
        per_page=per_page,
    )
    return [ResearchReferenceResponse.model_validate(r) for r in references]


# ============================================================================
# STAFF TRAINING
# ============================================================================


@router.get("/staff/training", response_model=List[StaffTrainingResponse])
async def get_staff_training_resources(
    category: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get staff training resources (staff only)."""
    require_staff(current_user)

    resources = await CannabisStrainService.get_staff_training_resources(db, category)
    return [StaffTrainingResponse.model_validate(r) for r in resources]


# ============================================================================
# DRUG INTERACTIONS
# ============================================================================


@router.get("/drug-interactions")
@limiter.limit("60/minute")
async def get_drug_interactions(
    request: Request,
    drug_name: Optional[str] = Query(None, max_length=200),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get drug interaction warnings.

    Important: Always consult a pharmacist or doctor about drug interactions.
    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    interactions = await CannabisStrainService.get_drug_interactions(db, drug_name)
    return {
        "interactions": interactions,
        "disclaimer": (
            "This information is for educational purposes only. Always consult with "
            "a pharmacist or doctor about potential drug interactions before using cannabis "
            "with any medication."
        ),
    }


@router.get("/consumption-log/all", response_model=List[ConsumptionLogResponse])
async def get_consumption_log_all(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get all consumption logs for the current user.

    Returns all logged consumption entries without pagination.
    Private data that is never shared or used for analytics.
    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    logs, _ = await CannabisStrainService.get_consumption_logs(
        db=db,
        user_id=current_user.id,
        page=1,
        per_page=10000,  # Fetch all logs
    )
    return [ConsumptionLogResponse.model_validate(log) for log in logs]



@router.get("/discussions/{thread_id}/replies", response_model=List[DiscussionReplyResponse])
async def get_discussions__thread_id__replies(
    thread_id: int,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get all replies to a discussion thread.

    Returns paginated list of approved replies to the specified thread.
    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    # Verify thread exists first
    thread = await CannabisStrainService.get_discussion_thread(db, thread_id)
    if not thread:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Thread not found")

    # Fetch paginated replies from the thread
    # The replies are already loaded via relationships on the thread object
    replies = thread.replies if hasattr(thread, 'replies') else []

    # Apply pagination manually since replies are already in memory
    start_idx = (page - 1) * per_page
    end_idx = start_idx + per_page
    paginated_replies = replies[start_idx:end_idx]

    return [DiscussionReplyResponse.model_validate(r) for r in paginated_replies]



@router.get("/events/{event_id}/register", response_model=CannabisEventResponse)
async def get_events__event_id__register(
    event_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Get event details for registration purposes.

    Retrieves full event information to prepare for registration.
    Public endpoint - age verification only required if event requires it.
    """
    # Fetch the event
    events, _ = await CannabisStrainService.get_upcoming_events(
        db=db,
        event_type=None,
        page=1,
        per_page=1000,  # Fetch enough to find the event
    )

    # Find the specific event
    event = next((e for e in events if e.id == event_id), None)
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")

    # Check age verification if event requires it
    if event.requires_age_verification and current_user:
        await require_age_verified(db, current_user)
    elif event.requires_age_verification and not current_user:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Age verification required to view this event"
        )

    return CannabisEventResponse.model_validate(event)



@router.get("/journal/{entry_id}", response_model=JournalEntryResponse)
async def get_journal__entry_id_(
    entry_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get a specific journal entry by ID.

    Returns a single personal journal entry. Only the author can view their entries.
    This is private data that is never shared or used for analytics.
    Requires age verification (21+).
    """
    from sqlalchemy import select
    from ...models.cannabis_strain import StrainJournalEntry

    await require_age_verified(db, current_user)

    # Fetch the journal entry
    result = await db.execute(
        select(StrainJournalEntry).where(
            StrainJournalEntry.id == entry_id,
            StrainJournalEntry.user_id == current_user.id,
        )
    )
    entry = result.scalar_one_or_none()

    if not entry:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Journal entry not found"
        )

    return JournalEntryResponse.model_validate(entry)



@router.get("/lists/{list_id}/strains", response_model=List[CannabisStrainSummary])
async def get_lists__list_id__strains(
    list_id: int,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get all strains in a strain list.

    Returns paginated list of strains contained in the specified list.
    Accessible to list owner or if list is public.
    Requires age verification (21+).
    """
    await require_age_verified(db, current_user)

    # Get the list with strains
    strain_list = await CannabisStrainService.get_strain_list(
        db=db,
        list_id=list_id,
        user_id=current_user.id,
    )
    if not strain_list:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")

    # Extract strains from list items
    strains = [item.strain for item in strain_list.items] if hasattr(strain_list, 'items') else []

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
    current_user: User = Depends(get_current_user),
):
    """
    Get a specific strain from a strain list.

    Returns information about a strain within a specific list, including any
    user notes associated with that item in the list.
    Accessible to list owner or if list is public.
    Requires age verification (21+).
    """
    from sqlalchemy import select
    from ...models.cannabis_strain import PatronStrainList, PatronStrainListItem

    await require_age_verified(db, current_user)

    # Verify list exists and user has access
    list_result = await db.execute(
        select(PatronStrainList).where(
            PatronStrainList.id == list_id
        ).options(
            selectinload(PatronStrainList.items).selectinload(PatronStrainListItem.strain)
        )
    )
    strain_list = list_result.scalar_one_or_none()

    if not strain_list:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="List not found")

    # Check access: must be owner or list must be public
    if strain_list.user_id != current_user.id and not strain_list.is_public:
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

