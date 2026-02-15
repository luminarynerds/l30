# Board API sub-routers
from . import attendance, committees, documents, main, motions, reports

# Expose main router for backward compatibility
router = main.router

__all__ = [
    "router",
    "attendance",
    "committees",
    "documents",
    "main",
    "motions",
    "reports",
]
