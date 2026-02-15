# Board API sub-routers
from . import committees, main, motions, reports

# Expose main router for backward compatibility
router = main.router

__all__ = [
    "router",
    "committees",
    "main",
    "motions",
    "reports",
]
