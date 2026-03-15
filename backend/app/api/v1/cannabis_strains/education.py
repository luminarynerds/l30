"""Educational content, terpenes, research, drug interactions, and medical conditions."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.cannabis_strain import EducationResourceType, EducationTopic
from ....models.user import User, UserRole
from ....schemas.cannabis_strain import (
    EducationResourceCreate, EducationResourceResponse, EducationResourceSummary,
    EducationResourceUpdate, MedicalConditionResponse, ResearchReferenceResponse,
    TerpeneEducationResponse,
)
from ....services.cannabis import CannabisService as CannabisStrainService
from ..auth import get_current_user, get_current_user_optional
from ..dependencies import get_age_verified_user, verify_age_for_user
from .common import PaginatedEducationResponse, PaginatedStrainsResponse, require_seed_library_enabled, require_staff

router = APIRouter()

@router.get("/terpenes", response_model=List[TerpeneEducationResponse])
@limiter.limit("60/minute")
async def list_terpenes(
    request: Request,
    query: Optional[str] = Query(None, max_length=100),
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Get terpene educational information.

    Requires age verification (21+).
    """
    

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
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Get strains containing a specific terpene.

    Requires age verification (21+).
    """
    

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
        total_pages=PaginationHelper.calculate_total_pages(total, per_page),
    )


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
# MEDICAL CONDITIONS
# ============================================================================


@router.get("/conditions", response_model=List[MedicalConditionResponse])
@limiter.limit("60/minute")
async def list_medical_conditions(
    request: Request,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Get medical condition resources.

    Includes disclaimers that this is not medical advice.
    Requires age verification (21+).
    """
    

    conditions = await CannabisStrainService.get_medical_conditions(db)
    return [MedicalConditionResponse.model_validate(c) for c in conditions]


@router.get("/conditions/{condition_id}", response_model=MedicalConditionResponse)
async def get_medical_condition(
    condition_id: int,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Get a medical condition resource with suggested strains."""
    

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
    verified_user: User = Depends(get_age_verified_user),
):
    """Get suggested strains for a medical condition."""
    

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
        total_pages=PaginationHelper.calculate_total_pages(total, per_page),
    )



# ============================================================================
# DRUG INTERACTIONS
# ============================================================================


@router.get("/drug-interactions")
@limiter.limit("60/minute")
async def get_drug_interactions(
    request: Request,
    drug_name: Optional[str] = Query(None, max_length=200),
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Get drug interaction warnings.

    Important: Always consult a pharmacist or doctor about drug interactions.
    Requires age verification (21+).
    """
    

    interactions = await CannabisStrainService.get_drug_interactions(db, drug_name)
    return {
        "interactions": interactions,
        "disclaimer": (
            "This information is for educational purposes only. Always consult with "
            "a pharmacist or doctor about potential drug interactions before using cannabis "
            "with any medication."
        ),
    }

@router.get("/research", response_model=List[ResearchReferenceResponse])
@limiter.limit("60/minute")
async def list_research_references(
    request: Request,
    topic: Optional[str] = Query(None),
    condition: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Get peer-reviewed research references.

    Requires age verification (21+).
    """
    

    references, _ = await CannabisStrainService.get_research_references(
        db=db,
        topic=topic,
        condition=condition,
        page=page,
        per_page=per_page,
    )
    return [ResearchReferenceResponse.model_validate(r) for r in references]


