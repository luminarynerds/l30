# Board API sub-routers
from . import committees, main, motions, public_comments, reports

# Expose main router for backward compatibility
router = main.router

__all__ = [
    "router",
    "committees",
    "main",
    "motions",
    "public_comments",
    "reports",
]
