"""API endpoints for organization-wide feature management."""

import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.database import get_db
from ...models.user import User, UserRole
from ...schemas.organization_features import (OrganizationFeaturesResponse,
                                              OrganizationFeaturesUpdate)
from ...services.organization_features_service import \
    OrganizationFeaturesService
from .auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/organization-features", tags=["organization-features"])


def _ensure_admin(current_user: User) -> None:
    """Ensure user has admin role."""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required to modify organization features",
        )


@router.get("", response_model=OrganizationFeaturesResponse)
async def get_organization_features(
    db: AsyncSession = Depends(get_db),
) -> OrganizationFeaturesResponse:
    """
    Get organization-wide feature settings.

    Public endpoint - no authentication required.
    Frontend needs this data before login to render available features correctly.
    Contains only non-sensitive feature flags and configuration.
    """
    features = await OrganizationFeaturesService.get_or_create_features(db)
    return OrganizationFeaturesResponse.from_orm(features)


@router.put("", response_model=OrganizationFeaturesResponse)
async def update_organization_features(
    payload: OrganizationFeaturesUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> OrganizationFeaturesResponse:
    """
    Update organization-wide feature settings.

    Admin-only endpoint. Performs partial update - only provided fields are changed.
    Requires the organization_features table to exist in the database.
    """
    _ensure_admin(current_user)

    try:
        update_data = payload.dict(exclude_unset=True)
        features = await OrganizationFeaturesService.update_features(
            db=db, update_data=update_data, updated_by=current_user
        )
        return OrganizationFeaturesResponse.from_orm(features)

    except ProgrammingError as e:
        # Table doesn't exist - cannot perform updates without it
        if "organization_features" in str(e) or "relation" in str(e).lower():
            logger.error(
                f"Update failed: organization_features table does not exist. "
                f"Admin {current_user.email} attempted to update features."
            )
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Organization features table not initialized. "
                "Please run database migrations before attempting updates.",
            )
        else:
            raise


@router.patch("", response_model=OrganizationFeaturesResponse)
async def patch_organization_features(
    payload: OrganizationFeaturesUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> OrganizationFeaturesResponse:
    """
    Partially update organization-wide feature settings.

    Admin-only endpoint. Same behavior as PUT - only provided fields are changed.
    """
    return await update_organization_features(payload, db, current_user)


@router.get("/check/{feature_name}")
async def check_feature_enabled(
    feature_name: str,
    db: AsyncSession = Depends(get_db),
) -> dict:
    """
    Check if a specific feature is enabled.

    Public endpoint (no auth required) for quick feature checks.
    """
    is_enabled = await OrganizationFeaturesService.is_feature_enabled(db, feature_name)
    return {"feature_name": feature_name, "enabled": is_enabled}
