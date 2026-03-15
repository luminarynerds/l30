from fastapi import APIRouter

from .books import router as books_router
from .authors import router as authors_router
from .landing import router as landing_router
from .genres import router as genres_router
from .collections import router as collections_router
from .feed import router as feed_router
from .rss import router as rss_router
from .widgets import router as widgets_router
from .seo import router as seo_router

router = APIRouter(prefix="/indie/public", tags=["indie-discovery"])

router.include_router(books_router)
router.include_router(authors_router)
router.include_router(landing_router)
router.include_router(genres_router)
router.include_router(collections_router)
router.include_router(feed_router)
router.include_router(rss_router)
router.include_router(widgets_router)
router.include_router(seo_router)

__all__ = ["router"]
