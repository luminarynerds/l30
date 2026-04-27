"""Public branding endpoint -- returns library identity for the frontend."""

from fastapi import APIRouter

from ...core.branding import branding

router = APIRouter()


@router.get("/branding", tags=["branding"], summary="Library branding config")
async def get_branding_config():
    """
    Public endpoint returning library branding, contact info, and colors.

    No authentication required -- this is public information the frontend
    needs to render the site correctly.
    """
    return {
        "library_name": branding.library_name,
        "library_short_name": branding.library_short_name,
        "domain": branding.domain,
        "contact_email": branding.contact_email,
        "privacy_email": branding.privacy_email,
        "indie_email": branding.indie_email,
        "giving_email": branding.giving_email,
        "phone": branding.phone,
        "address_line1": branding.address_line1,
        "address_line2": branding.address_line2,
        "primary_color": branding.primary_color,
        "accent_color": branding.accent_color,
        "card_prefix": branding.CARD_PREFIX,
        "product_name": branding.PRODUCT_NAME,
        "product_tagline": branding.PRODUCT_TAGLINE,
    }
