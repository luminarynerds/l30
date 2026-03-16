from fastapi import APIRouter
from . import browse, crud, search, images

router = APIRouter(prefix="/catalog", tags=["catalog"])
# Order matters: crud/search/images before browse because browse has
# catch-all /{item_id} routes that would shadow specific paths.
router.include_router(crud.router)
router.include_router(search.router)
router.include_router(images.router)
router.include_router(browse.router)

# Re-export anything other modules import from catalog
from .helpers import require_staff_role

__all__ = ["router", "browse", "crud", "search", "images", "require_staff_role"]
