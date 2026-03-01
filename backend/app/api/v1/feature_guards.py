"""Shared feature toggle dependency guards for API routers.

Each guard function checks if a specific organization feature is enabled.
Used as router-level dependencies via `dependencies=[Depends(guard)]`
either on individual routers or at `app.include_router()` call sites.
"""

from fastapi import Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...services.organization_features_service import OrganizationFeaturesService


def _make_feature_guard(feature_name: str, label: str):
    """Factory to create a feature guard dependency."""

    async def _guard(db: AsyncSession = Depends(get_db)) -> None:
        enabled = await OrganizationFeaturesService.is_feature_enabled(
            db, feature_name
        )
        if not enabled:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"{label} feature is not enabled",
            )

    _guard.__name__ = f"require_{feature_name}"
    _guard.__doc__ = f"Require {label} feature to be enabled."
    return _guard


# New feature guards for previously ungated modules
require_acquisition_enabled = _make_feature_guard(
    "acquisition_enabled", "Acquisition"
)
require_indie_platform_enabled = _make_feature_guard(
    "indie_platform_enabled", "Indie platform"
)
require_learning_platform_enabled = _make_feature_guard(
    "learning_platform_enabled", "Learning platform"
)
require_home_delivery_enabled = _make_feature_guard(
    "home_delivery_enabled", "Home delivery"
)
require_ai_tools_enabled = _make_feature_guard(
    "ai_tools_enabled", "AI tools"
)
require_makerspace_enabled = _make_feature_guard(
    "makerspace_enabled", "Makerspace"
)
require_meeting_rooms_enabled = _make_feature_guard(
    "meeting_rooms_enabled", "Meeting rooms"
)
require_events_enabled = _make_feature_guard(
    "events_enabled", "Events"
)
require_ill_enabled = _make_feature_guard(
    "ill_enabled", "Interlibrary loan"
)
require_genealogy_enabled = _make_feature_guard(
    "genealogy_enabled", "Genealogy"
)
require_free_ebooks_enabled = _make_feature_guard(
    "free_ebooks_enabled", "Free ebooks"
)
require_outreach_enabled = _make_feature_guard(
    "outreach_enabled", "Outreach"
)

# Guards for existing toggles that need enforcement in additional places
require_board_features_enabled = _make_feature_guard(
    "board_features_enabled", "Board features"
)
require_training_modules_enabled = _make_feature_guard(
    "training_modules_enabled", "Training modules"
)
require_patron_portal_enabled = _make_feature_guard(
    "patron_portal_enabled", "Patron portal"
)
require_self_checkout_enabled = _make_feature_guard(
    "self_checkout_enabled", "Self-checkout"
)
