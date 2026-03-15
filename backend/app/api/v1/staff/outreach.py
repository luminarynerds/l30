"""Staff outreach - router aggregator."""
from fastapi import APIRouter
from .outreach_bulk import router as bulk_router
from .outreach_export import router as export_router
from .outreach_stats import router as stats_router
from .outreach_audit import router as audit_router
from .outreach_templates import router as templates_router
from .outreach_logs import router as logs_router

router = APIRouter(prefix="/staff/outreach", tags=["staff-outreach"])
router.include_router(bulk_router)
router.include_router(export_router)
router.include_router(stats_router)
router.include_router(audit_router)
router.include_router(templates_router)
router.include_router(logs_router)
__all__ = ["router"]
