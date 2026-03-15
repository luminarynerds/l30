from fastapi import APIRouter

from .authorization_helpers import router as authorization_helpers_router
from .author_search_discovery import router as author_search_discovery_router
from .patron_release_feed import router as patron_release_feed_router
from .librarian_endpoints import router as librarian_endpoints_router
from .staff_author_management import router as staff_author_management_router
from .helper_functions import router as helper_functions_router

router = APIRouter(prefix="/releases", tags=["releases"])

router.include_router(authorization_helpers_router)
router.include_router(author_search_discovery_router)
router.include_router(patron_release_feed_router)
router.include_router(librarian_endpoints_router)
router.include_router(staff_author_management_router)
router.include_router(helper_functions_router)

__all__ = ["router"]
