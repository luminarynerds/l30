# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Parent-onboarding API router package (assembled from per-subdomain sub-routers)."""
from fastapi import APIRouter
from ._legacy import (
    legacy_router,
    # Private helpers referenced by unit tests — re-exported for backward compat
    _serialize_group,
    _CONFIDENTIAL_STRIPPED_KEYS,
    get_childcare_roster,
    update_childcare_registration,
    update_childcare_session,
)

router = APIRouter(prefix="/parent-onboarding", tags=["parent-onboarding"])
router.include_router(legacy_router)

__all__ = [
    "router",
    "_serialize_group",
    "_CONFIDENTIAL_STRIPPED_KEYS",
    "get_childcare_roster",
    "update_childcare_registration",
    "update_childcare_session",
]
