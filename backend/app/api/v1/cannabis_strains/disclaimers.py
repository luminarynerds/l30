"""Legal disclaimers and age verification endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User
from ....schemas.cannabis_strain import (
    AgeVerificationRequest, AgeVerificationResponse, AgeVerificationStatus, LegalDisclaimers,
)
from ....services.cannabis import CannabisService as CannabisStrainService
from ..auth import get_current_user, get_current_user_optional
from ..dependencies import get_age_verified_user, verify_age_for_user
from .common import require_seed_library_enabled

router = APIRouter()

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
        official_state_resources_url=f"{branding.PRODUCT_URL}/seed-library"
    )


# ============================================================================
# AGE VERIFICATION
# ============================================================================


@router.get("/age-verification/status", response_model=AgeVerificationStatus)
async def check_age_verification_status(
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """Check if the current user has verified their age."""
    verification = await CannabisStrainService.check_age_verification(db, verified_user.id)
    return AgeVerificationStatus(
        is_verified=verification is not None,
        verified_at=verification.verified_at if verification else None,
        terms_version=verification.terms_version if verification else None,
    )


@router.get("/age-verification", response_model=AgeVerificationStatus)
async def get_age_verification(
    db: AsyncSession = Depends(get_db),
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Get the current age verification status for the user.

    Returns verification status, verified timestamp, and terms version.
    """
    verification = await CannabisStrainService.check_age_verification(db, verified_user.id)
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
    verified_user: User = Depends(get_age_verified_user),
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
        user_id=verified_user.id,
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
    verified_user: User = Depends(get_age_verified_user),
):
    """
    Revoke age verification.

    This will prevent access to strain information until re-verified.
    """
    success = await CannabisStrainService.revoke_age_verification(db, verified_user.id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No age verification found")
    return None

