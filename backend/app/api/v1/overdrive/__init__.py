from fastapi import APIRouter

from .status import router as status_router
from .auth import router as auth_router
from .search import router as search_router
from .checkouts import router as checkouts_router
from .holds import router as holds_router
from .account import router as account_router

router = APIRouter(prefix="/overdrive", tags=["overdrive"])

router.include_router(status_router)
router.include_router(auth_router)
router.include_router(search_router)
router.include_router(checkouts_router)
router.include_router(holds_router)
router.include_router(account_router)

__all__ = ["router"]
