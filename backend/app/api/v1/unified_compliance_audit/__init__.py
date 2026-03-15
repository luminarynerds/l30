from fastapi import APIRouter

from .dashboard import router as dashboard_router
from .requirements import router as requirements_router
from .audit_trail import router as audit_trail_router
from .scanning import router as scanning_router
from .violations import router as violations_router
from .retention import router as retention_router
from .access_logs import router as access_logs_router
from .incidents import router as incidents_router
from .reports import router as reports_router

router = APIRouter(prefix="/compliance-audit", tags=["compliance-audit"])

router.include_router(dashboard_router)
router.include_router(requirements_router)
router.include_router(audit_trail_router)
router.include_router(scanning_router)
router.include_router(violations_router)
router.include_router(retention_router)
router.include_router(access_logs_router)
router.include_router(incidents_router)
router.include_router(reports_router)

__all__ = ["router"]
