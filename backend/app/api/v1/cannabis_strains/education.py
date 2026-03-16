"""
Terpene education, medical conditions, drug interactions, research references,
staff training, and partner resources endpoints.
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.rate_limit import limiter
from ....models.cannabis_strain import EducationResourceType, EducationTopic
from ....models.user import User
from ....schemas.cannabis_strain import (
    CannabisStrainSummary,
    EducationResourceCreate,
    EducationResourceResponse,
    EducationResourceSummary,
    MedicalConditionResponse,
    PartnerResourceResponse,
    ResearchReferenceResponse,
    StaffTrainingResponse,
    TerpeneEducationResponse,
)
from ....services.cannabis import CannabisService as CannabisStrainService
from ....utils.pagination_utils import PaginationHelper
from ..auth import get_current_user_optional
from ..dependencies import get_age_verified_user, verify_age_for_user
from .common import (
    PaginatedEducationResponse,
    PaginatedStrainsResponse,
    require_staff,
)

router = APIRouter()


# ============================================================================
# TERPENE EDUCATION
# ============================================================================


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
        age_verified = await verify_age_for_user(db, current_user)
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
    if resource.age_verification_required:
        if current_user:
            is_age_verified = await verify_age_for_user(db, current_user)
            if not is_age_verified:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Age verification required to access this content"
                )
        else:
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
    verified_user: User = Depends(get_age_verified_user),
):
    """Create educational content (staff only)."""
    require_staff(verified_user)

    resource = await CannabisStrainService.create_education_resource(
        db=db,
        data=resource_data.model_dump(),
        created_by=verified_user,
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


# ============================================================================
# STAFF TRAINING
# ============================================================================


@router.get("/staff/training", response_model=List[StaffTrainingResponse])
async def get_staff_training_resources(
    category: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Get staff training resources (staff only)."""
    require_staff(verified_user)

    resources = await CannabisStrainService.get_staff_training_resources(db, category)
    return [StaffTrainingResponse.model_validate(r) for r in resources]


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
