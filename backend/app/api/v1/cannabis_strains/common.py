"""Cannabis strains module shared helpers, dependencies, and pagination schemas."""

from datetime import date
from typing import List, Optional

from fastapi import Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from ....core.database import get_db
from ....models.user import User, UserRole
from ....services.cannabis import CannabisService as CannabisStrainService
from ....services.organization_features_service import OrganizationFeaturesService
from ....services.privacy_audit import PrivacyAuditLogger
from ....utils.pagination_utils import PaginationHelper
from ..auth import get_current_user, get_current_user_optional
from ..dependencies import get_age_verified_user, verify_age_for_user


async def require_seed_library_enabled(db: AsyncSession = Depends(get_db)) -> None:
    """Dependency that checks if the seed library feature flag is enabled."""
    enabled = await OrganizationFeaturesService.is_feature_enabled(db, "seed_library_enabled")
    if not enabled:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Seed library feature is not enabled",
        )

router = APIRouter(
    prefix="/cannabis",
    tags=["cannabis-strains"],
    dependencies=[Depends(require_seed_library_enabled)],
)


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


