from fastapi import APIRouter

from .policies import router as policies_router
from .filter_bypass import router as filter_bypass_router
from .sessions import router as sessions_router
from .reporting import router as reporting_router

router = APIRouter(prefix="/cipa", tags=["cipa-compliance"])

router.include_router(policies_router)
router.include_router(filter_bypass_router)
router.include_router(sessions_router)
router.include_router(reporting_router)

__all__ = ["router"]
