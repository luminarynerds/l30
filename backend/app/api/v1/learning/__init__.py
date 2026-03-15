from fastapi import APIRouter

from .courses import router as courses_router
from .modules_lessons import router as modules_lessons_router
from .enrollments import router as enrollments_router
from .external_resources import router as external_resources_router

router = APIRouter(prefix="/learning", tags=["learning"])

router.include_router(courses_router)
router.include_router(modules_lessons_router)
router.include_router(enrollments_router)
router.include_router(external_resources_router)

__all__ = ["router"]
