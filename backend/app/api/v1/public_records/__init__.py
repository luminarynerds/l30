from fastapi import APIRouter

from .pydantic_schemas import router as pydantic_schemas_router
from .helper_functions import router as helper_functions_router
from .endpoints import router as endpoints_router

router = APIRouter(prefix="/public-records", tags=["public-records"])

router.include_router(pydantic_schemas_router)
router.include_router(helper_functions_router)
router.include_router(endpoints_router)

__all__ = ["router"]
