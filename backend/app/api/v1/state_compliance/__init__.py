from fastapi import APIRouter

from .pydantic_schemas import router as pydantic_schemas_router
from .helper_functions import router as helper_functions_router
from .endpoints import router as endpoints_router
from .local_county_municipal_compliance_endpoi import router as local_county_municipal_compliance_endpoi_router
from .regulation_monitoring_endpoints import router as regulation_monitoring_endpoints_router
from .compliance_dashboard_endpoints import router as compliance_dashboard_endpoints_router
from .vpat_accessibility_endpoints import router as vpat_accessibility_endpoints_router

router = APIRouter(prefix="/state-compliance", tags=["state-compliance"])

router.include_router(pydantic_schemas_router)
router.include_router(helper_functions_router)
router.include_router(endpoints_router)
router.include_router(local_county_municipal_compliance_endpoi_router)
router.include_router(regulation_monitoring_endpoints_router)
router.include_router(compliance_dashboard_endpoints_router)
router.include_router(vpat_accessibility_endpoints_router)

__all__ = ["router"]
