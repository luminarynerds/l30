from fastapi import APIRouter

from .dashboard_endpoints import router as dashboard_endpoints_router
from .circulation_statistics import router as circulation_statistics_router
from .collection_statistics import router as collection_statistics_router
from .patron_statistics import router as patron_statistics_router
from .program_statistics import router as program_statistics_router
from .computer_usage_statistics import router as computer_usage_statistics_router
from .reference_questions import router as reference_questions_router
from .visit_statistics import router as visit_statistics_router
from .trend_analysis import router as trend_analysis_router
from .peer_comparison import router as peer_comparison_router
from .reports_exports import router as reports_exports_router
from .settings import router as settings_router

router = APIRouter(prefix="/usage-statistics", tags=["usage-statistics"])

router.include_router(dashboard_endpoints_router)
router.include_router(circulation_statistics_router)
router.include_router(collection_statistics_router)
router.include_router(patron_statistics_router)
router.include_router(program_statistics_router)
router.include_router(computer_usage_statistics_router)
router.include_router(reference_questions_router)
router.include_router(visit_statistics_router)
router.include_router(trend_analysis_router)
router.include_router(peer_comparison_router)
router.include_router(reports_exports_router)
router.include_router(settings_router)

__all__ = ["router"]
