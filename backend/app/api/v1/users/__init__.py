from fastapi import APIRouter

from .current_user import router as current_user_router
from .admin import router as admin_router
from .bulk import router as bulk_router

router = APIRouter(prefix="/users", tags=["users"])

router.include_router(current_user_router)
router.include_router(admin_router)
router.include_router(bulk_router)

__all__ = ["router"]
