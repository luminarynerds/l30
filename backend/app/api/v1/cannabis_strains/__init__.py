"""
Cannabis Strain Information and Education Resource API.

This API provides access to cannabis strain information, educational content,
and patron features for the library's cannabis information resource.

LEGAL NOTICE: This library provides educational information only in a legal jurisdiction.
We do not sell, distribute, or facilitate the acquisition of cannabis products.
All strain information requires age verification (21+).
"""

from fastapi import APIRouter, Depends

from .age_verification import router as age_verification_router
from .analytics import router as analytics_router
from .common import (
    PaginatedDiscussionsResponse,
    PaginatedEducationResponse,
    PaginatedJournalResponse,
    PaginatedReviewsResponse,
    PaginatedStrainsResponse,
    require_admin,
    require_seed_library_enabled,
    require_staff,
)
from .community import router as community_router
from .disclaimers import router as disclaimers_router
from .education import router as education_router
from .reviews import router as reviews_router
from .strains import router as strains_router

router = APIRouter(
    prefix="/cannabis",
    tags=["cannabis-strains"],
    dependencies=[Depends(require_seed_library_enabled)],
)

router.include_router(disclaimers_router)
router.include_router(age_verification_router)
router.include_router(strains_router)
router.include_router(education_router)
router.include_router(reviews_router)
router.include_router(community_router)
router.include_router(analytics_router)

__all__ = [
    "router",
    "require_seed_library_enabled",
    "require_staff",
    "require_admin",
    "PaginatedStrainsResponse",
    "PaginatedReviewsResponse",
    "PaginatedEducationResponse",
    "PaginatedDiscussionsResponse",
    "PaginatedJournalResponse",
]
