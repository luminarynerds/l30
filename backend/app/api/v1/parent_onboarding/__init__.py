# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Parent-onboarding API router package (assembled from per-subdomain sub-routers)."""
from fastapi import APIRouter
from ._legacy import legacy_router

router = APIRouter(prefix="/parent-onboarding", tags=["parent-onboarding"])
router.include_router(legacy_router)
