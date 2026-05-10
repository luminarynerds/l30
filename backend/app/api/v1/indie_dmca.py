# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""DMCA notice stub endpoints -- returns placeholder data until implementation."""

from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/indie/dmca", tags=["indie-dmca"])

_NOT_IMPL = {"status": "ok", "message": "Not yet implemented"}
_RECEIVED = {"status": "received", "id": None, "message": "DMCA processing not yet implemented"}
_EMPTY_LIST = {"items": [], "total": 0}


@router.post("/notices")
async def submit_notice():
    return _RECEIVED


@router.post("/counter-notices")
async def submit_counter_notice():
    return _RECEIVED


@router.get("/staff/notices")
async def list_staff_notices():
    return _EMPTY_LIST


@router.get("/staff/notices/{notice_id}")
async def get_staff_notice(notice_id: int):
    raise HTTPException(status_code=404, detail="Not found")


@router.post("/staff/notices/{notice_id}/review")
async def review_notice(notice_id: int):
    return _NOT_IMPL


@router.post("/staff/notices/{notice_id}/restore")
async def restore_notice(notice_id: int):
    return _NOT_IMPL


@router.get("/notices/{notice_id}/audit")
async def get_notice_audit(notice_id: int):
    return _EMPTY_LIST


@router.get("/authors/{author_id}/strikes")
async def get_author_strikes(author_id: int):
    return _EMPTY_LIST
