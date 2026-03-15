"""Catalog API module.

Module structure:
- common.py          - Shared helpers and dependencies
- items.py           - Item CRUD, listing, retrieval
- search.py          - Search, suggest, advanced search
- bulk_operations.py - Bulk update operations
- marc_export.py     - MARC record export
- covers.py          - Cover image fetching and population
- images.py          - Image upload, listing, reorder, deletion
"""

from fastapi import APIRouter

from .items import router as items_router
from .search import router as search_router
from .bulk_operations import router as bulk_operations_router
from .marc_export import router as marc_export_router
from .covers import router as covers_router
from .images import router as images_router

router = APIRouter(prefix="/catalog", tags=["catalog"])

router.include_router(items_router)
router.include_router(search_router)
router.include_router(bulk_operations_router)
router.include_router(marc_export_router)
router.include_router(covers_router)
router.include_router(images_router)

__all__ = ["router"]
