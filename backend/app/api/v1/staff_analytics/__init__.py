from fastapi import APIRouter

from .section_1_circulation_trends import router as section_1_circulation_trends_router
from .section_2_popular_items import router as section_2_popular_items_router
from .section_3_fines_summary import router as section_3_fines_summary_router
from .section_4_fine_aging import router as section_4_fine_aging_router
from .section_5_payment_methods import router as section_5_payment_methods_router
from .section_6_waived_fines import router as section_6_waived_fines_router
from .section_7_patron_statistics import router as section_7_patron_statistics_router
from .section_8_collection_usage import router as section_8_collection_usage_router

router = APIRouter(prefix="/analytics", tags=["staff-analytics"])

router.include_router(section_1_circulation_trends_router)
router.include_router(section_2_popular_items_router)
router.include_router(section_3_fines_summary_router)
router.include_router(section_4_fine_aging_router)
router.include_router(section_5_payment_methods_router)
router.include_router(section_6_waived_fines_router)
router.include_router(section_7_patron_statistics_router)
router.include_router(section_8_collection_usage_router)

__all__ = ["router"]
