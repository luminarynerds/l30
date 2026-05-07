# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from fastapi import APIRouter
from . import batch_update, browse, crud, search, images, opds

router = APIRouter(prefix="/catalog", tags=["catalog"])
# Order matters: crud/search/images/opds/batch_update before browse because
# browse has catch-all /{item_id} routes that would shadow specific paths.
router.include_router(crud.router)
router.include_router(search.router)
router.include_router(images.router)
router.include_router(opds.router)
router.include_router(batch_update.router)
router.include_router(browse.router)

__all__ = ["router", "batch_update", "browse", "crud", "search", "images", "opds"]
