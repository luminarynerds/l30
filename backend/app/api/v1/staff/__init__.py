# Staff API sub-routers
from . import (catalog, circulation, collection_alerts, dashboard, error_recovery, fines,
               knowledge, lost_damaged, main, makerspace, outreach, patrons_account, picks, reports, rooms)

# Expose main router for backward compatibility
router = main.router

__all__ = [
    "router",
    "catalog",
    "circulation",
    "collection_alerts",
    "dashboard",
    "error_recovery",
    "fines",
    "knowledge",
    "lost_damaged",
    "main",
    "makerspace",
    "medical_emergency_alerts",
    "outreach",
    "patrons_account",
    "picks",
    "reports",
    "rooms",
]
