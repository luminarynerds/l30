# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
# Staff API sub-routers
from . import (catalog, collection_alerts, directory, ebook_curation, error_recovery,
               knowledge, main, marc_authority, outreach, patrons_account, reports,
               rooms, staff_search, training)

# Expose main router for backward compatibility
router = main.router

__all__ = [
    "router",
    "catalog",
    "collection_alerts",
    "directory",
    "ebook_curation",
    "error_recovery",
    "knowledge",
    "main",
    "marc_authority",
    "outreach",
    "patrons_account",
    "reports",
    "rooms",
    "staff_search",
    "training",
]
