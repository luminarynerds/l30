# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Admin material-costs stub router.

The public material-costs router lives at /material-costs. The frontend admin
panel calls /admin/material-costs/* which needs these stubs until the admin
CRUD is built out.
"""

from fastapi import APIRouter, HTTPException
from .dependencies import require_admin
from fastapi import Depends
from ...models.user import User

router = APIRouter(prefix="/admin/material-costs", tags=["admin-material-costs"])

_EMPTY_LIST = {"items": [], "total": 0}
_NOT_IMPL = {"status": "ok", "message": "Not yet implemented"}


# -- Dashboard --
@router.get("/dashboard")
async def get_dashboard():
    return {
        "total_entries": 0,
        "categories_count": 0,
        "last_updated": None,
        "avg_cost_per_circ": None,
    }


# -- Categories (before /{cost_id} to avoid path conflicts) --
@router.get("/categories")
async def list_categories():
    return []


@router.post("/categories")
async def create_category(_guard: User = Depends(require_admin)):
    return _NOT_IMPL


@router.post("/categories/reorder")
async def reorder_categories(_guard: User = Depends(require_admin)):
    return _NOT_IMPL


@router.put("/categories/{category_id}")
async def update_category(category_id: int, _guard: User = Depends(require_admin)):
    return _NOT_IMPL


@router.delete("/categories/{category_id}")
async def delete_category(category_id: int, _guard: User = Depends(require_admin)):
    return _NOT_IMPL


# -- Reports --
@router.get("/reports/trends")
async def get_trends():
    return {"items": [], "period": None}


@router.get("/reports/comparison")
async def get_comparison():
    return {"items": [], "period": None}


# -- Export / Import --
@router.get("/export")
async def export_costs(format: str = "csv"):
    raise HTTPException(status_code=501, detail="Export not yet implemented")


@router.post("/import")
async def import_costs(_guard: User = Depends(require_admin)):
    return _NOT_IMPL


# -- Bulk update --
@router.post("/bulk-update")
async def bulk_update(_guard: User = Depends(require_admin)):
    return _NOT_IMPL


# -- Data sources --
@router.get("/data-sources")
async def list_data_sources():
    return []


@router.put("/data-sources/{source_id}")
async def update_data_source(source_id: int, _guard: User = Depends(require_admin)):
    return _NOT_IMPL


# -- Methodology --
@router.get("/methodology")
async def list_methodology():
    return []


@router.post("/methodology")
async def create_methodology(_guard: User = Depends(require_admin)):
    return _NOT_IMPL


# -- Audit log --
@router.get("/audit-log")
async def get_audit_log():
    return _EMPTY_LIST


# -- CRUD (parametric routes last) --
@router.get("")
async def list_costs():
    return _EMPTY_LIST


@router.post("")
async def create_cost(_guard: User = Depends(require_admin)):
    return _NOT_IMPL


@router.get("/{cost_id}")
async def get_cost(cost_id: int):
    raise HTTPException(status_code=404, detail="Not found")


@router.put("/{cost_id}")
async def update_cost(cost_id: int, _guard: User = Depends(require_admin)):
    return _NOT_IMPL


@router.delete("/{cost_id}")
async def delete_cost(cost_id: int, _guard: User = Depends(require_admin)):
    return _NOT_IMPL


@router.patch("/{cost_id}/status")
async def update_cost_status(cost_id: int, _guard: User = Depends(require_admin)):
    return _NOT_IMPL
