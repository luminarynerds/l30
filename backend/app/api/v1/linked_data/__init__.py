"""Linked Data API module."""
from fastapi import APIRouter
from .works import router as works_router
from .instances import router as instances_router
from .items import router as items_router
from .contributors_subjects import router as cs_router
from .conversion import router as conversion_router
from .schema_org import router as schema_org_router
from .bulk_export import router as bulk_export_router
from .authority import router as authority_router

router = APIRouter(prefix="/linked-data", tags=["Linked Data"])
router.include_router(works_router)
router.include_router(instances_router)
router.include_router(items_router)
router.include_router(cs_router)
router.include_router(conversion_router)
router.include_router(schema_org_router)
router.include_router(bulk_export_router)
router.include_router(authority_router)
__all__ = ["router"]
