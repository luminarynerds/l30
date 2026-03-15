from fastapi import APIRouter

from .enhanced_analytics import router as enhanced_analytics_router
from .combined_service_analytics_dashboard import router as combined_service_analytics_dashboard_router
from .route_planning import router as route_planning_router
from .data_export import router as data_export_router

router = APIRouter(prefix="/home-delivery/reports", tags=["home-delivery-reports"])

router.include_router(enhanced_analytics_router)
router.include_router(combined_service_analytics_dashboard_router)
router.include_router(route_planning_router)
router.include_router(data_export_router)

__all__ = ["router"]
