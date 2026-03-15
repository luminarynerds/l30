"""Auto-generated package init."""
from fastapi import APIRouter

from .crud import router as crud_router
from .reviews import router as reviews_router
from .moderation import router as moderation_router

router = APIRouter(prefix="/events", tags=["events"])

router.include_router(crud_router)
router.include_router(reviews_router)
router.include_router(moderation_router)

__all__ = ["router"]
