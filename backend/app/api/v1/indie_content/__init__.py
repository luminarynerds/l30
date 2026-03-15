from fastapi import APIRouter

from .helper_functions_author_verification import router as helper_functions_author_verification_router
from .version_history_helpers import router as version_history_helpers_router
from .author_profile_endpoints import router as author_profile_endpoints_router
from .ebook_management_endpoints import router as ebook_management_endpoints_router
from .version_history_endpoints import router as version_history_endpoints_router
from .ebook_deletion_endpoint import router as ebook_deletion_endpoint_router

router = APIRouter(prefix="/indie", tags=["indie-content"])

router.include_router(helper_functions_author_verification_router)
router.include_router(version_history_helpers_router)
router.include_router(author_profile_endpoints_router)
router.include_router(ebook_management_endpoints_router)
router.include_router(version_history_endpoints_router)
router.include_router(ebook_deletion_endpoint_router)

__all__ = ["router"]
