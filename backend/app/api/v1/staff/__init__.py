# Staff API sub-routers
from . import (catalog, collection_alerts, directory, error_recovery,
               knowledge, main, outreach, patrons_account, reports, rooms, staff_search, training)

# Expose main router for backward compatibility
router = main.router

__all__ = [
    "router",
    "catalog",
    "collection_alerts",
    "directory",
    "error_recovery",
    "knowledge",
    "main",
    "outreach",
    "patrons_account",
    "reports",
    "rooms",
    "staff_search",
    "training",
]
