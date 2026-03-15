"""Indie discovery - router aggregator."""
from fastapi import APIRouter

from .discovery_books import router as books_router
from .discovery_authors import router as authors_router
from .discovery_landing import router as landing_router
from .discovery_genres import router as genres_router
from .discovery_collections import router as collections_router
from .discovery_feed import router as feed_router
from .discovery_rss import router as rss_router
from .discovery_widgets import router as widgets_router
from .discovery_seo import router as seo_router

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
