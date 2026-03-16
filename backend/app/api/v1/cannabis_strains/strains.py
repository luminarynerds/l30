"""
Strain CRUD, terpene profiles, lineage, similar strains, dispensary links.
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....core.rate_limit import limiter
from ....models.cannabis_strain import StrainType
from ....models.user import User
from ....schemas.cannabis_strain import (
    CannabisStrainCreate,
    CannabisStrainResponse,
    CannabisStrainSummary,
    CannabisStrainUpdate,
    DispensaryLinkResponse,
    SimilarStrainResponse,
    StrainLineage,
    TerpeneProfileCreate,
    TerpeneProfileResponse,
)
from ....services.cannabis import CannabisService as CannabisStrainService
from ....utils.pagination_utils import PaginationHelper
from ..auth import get_current_user_optional
from ..dependencies import get_age_verified_user
from .common import (
    PaginatedStrainsResponse,
    require_admin,
    require_staff,
)

router = APIRouter()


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
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Search and filter cannabis strains.

    Requires age verification (21+).
    """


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
        total_pages=PaginationHelper.calculate_total_pages(total, per_page),
    )




@router.get("/strains/popular", response_model=List[CannabisStrainSummary])
@limiter.limit("60/minute")
async def get_popular_strains_public(
    request: Request,
    limit: int = Query(6, ge=1, le=20),
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """Get popular strains for public display, sorted by rating."""
    strains, _ = await CannabisStrainService.search_strains(
        db=db,
        sort_by="rating",
        sort_order="desc",
        page=1,
        per_page=limit,
    )
    return [CannabisStrainSummary.model_validate(s) for s in strains]


@router.get("/strains/{strain_id}", response_model=CannabisStrainResponse)
@limiter.limit("120/minute")
async def get_strain(
    request: Request,
    strain_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Get detailed information about a specific strain.

    Requires age verification (21+).
    """


    strain = await CannabisStrainService.get_strain(db, strain_id)
    if not strain:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Strain not found")

    if not strain.is_published:
        require_staff(verified_user)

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
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Get strain by URL slug.

    Requires age verification (21+).
    """


    strain = await CannabisStrainService.get_strain_by_slug(db, slug)
    if not strain:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Strain not found")

    if not strain.is_published:
        require_staff(verified_user)

    await CannabisStrainService.record_strain_view(db, strain.id)

    return CannabisStrainResponse.model_validate(strain)


@router.get("/strains/{strain_id}/similar", response_model=List[SimilarStrainResponse])
@limiter.limit("30/minute")
async def get_similar_strains(
    request: Request,
    strain_id: int,
    limit: int = Query(5, ge=1, le=20),
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Get strains similar to the given strain based on terpenes and effects.

    Requires age verification (21+).
    """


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
    current_user: Optional[User] = Depends(get_current_user_optional),
):
    """
    Get strain genetics/lineage tree.

    Requires age verification (21+).
    """


    lineage = await CannabisStrainService.get_strain_lineage(db, strain_id, depth)
    if not lineage:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Strain not found")

    return lineage


@router.get("/strains/{strain_id}/dispensaries", response_model=List[DispensaryLinkResponse])
async def get_strain_dispensary_links(
    strain_id: int,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Get local dispensary links for strain availability.

    Note: The library does not facilitate sales or earn commissions from dispensaries.
    These are informational links only.

    Requires age verification (21+).
    """


    links = await CannabisStrainService.get_dispensary_links(db, strain_id)
    return [DispensaryLinkResponse.model_validate(link) for link in links]


# ============================================================================
# STRAIN MANAGEMENT (STAFF)
# ============================================================================


@router.post("/strains", response_model=CannabisStrainResponse, status_code=status.HTTP_201_CREATED)
async def create_strain(
    strain_data: CannabisStrainCreate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Create a new cannabis strain (staff only)."""
    require_staff(verified_user)

    strain = await CannabisStrainService.create_strain(
        db=db,
        data=strain_data.model_dump(),
        created_by=verified_user,
    )
    return CannabisStrainResponse.model_validate(strain)


@router.put("/strains/{strain_id}", response_model=CannabisStrainResponse)
async def update_strain(
    strain_id: int,
    strain_data: CannabisStrainUpdate,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Update a cannabis strain (staff only)."""
    require_staff(verified_user)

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
    verified_user: User = Depends(get_age_verified_user),
):
    """Mark a strain as verified (staff only)."""
    require_staff(verified_user)

    strain = await CannabisStrainService.verify_strain(
        db=db,
        strain_id=strain_id,
        verified_by=verified_user,
    )
    if not strain:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Strain not found")

    return CannabisStrainResponse.model_validate(strain)


@router.delete("/strains/{strain_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_strain(
    strain_id: int,
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Delete a cannabis strain (admin only)."""
    require_admin(verified_user)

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
    verified_user: User = Depends(get_age_verified_user),
):
    """Add a terpene profile to a strain (staff only)."""
    require_staff(verified_user)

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
