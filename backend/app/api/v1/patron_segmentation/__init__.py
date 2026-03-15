"""Auto-generated package init."""
from fastapi import APIRouter

from .tags import router as tags_router
from .tag_assignments import router as tag_assignments_router
from .groups import router as groups_router
from .group_members import router as group_members_router
from .group_features import router as group_features_router
from .search import router as search_router

router = APIRouter(prefix="/staff", tags=["patron-segmentation"])

router.include_router(tags_router)
router.include_router(tag_assignments_router)
router.include_router(groups_router)
router.include_router(group_members_router)
router.include_router(group_features_router)
router.include_router(search_router)

__all__ = ["router"]
