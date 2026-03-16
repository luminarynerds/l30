"""
Legal disclaimers endpoint for cannabis strains API.
"""

from fastapi import APIRouter

from ....schemas.cannabis_strain import LegalDisclaimers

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
