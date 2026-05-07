# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from fastapi import APIRouter
from . import browse, crud, search, images, opds, authority_reconciliation

router = APIRouter(prefix="/catalog", tags=["catalog"])
# Order matters: crud/search/images/opds before browse because browse has
# catch-all /{item_id} routes that would shadow specific paths.
router.include_router(crud.router)
router.include_router(search.router)
router.include_router(images.router)
router.include_router(opds.router)
router.include_router(authority_reconciliation.router)
router.include_router(browse.router)

__all__ = ["router", "browse", "crud", "search", "images", "opds", "authority_reconciliation"]
