# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Board records bulk export API -- data portability for all governance records."""

import csv
import io
import json as json_lib
from datetime import date, datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ....core.database import get_db
from ....models.board import (
    BoardMeeting, BoardMinutes, BoardMotion, BoardResolution,
    BoardVote, BoardVoteCast, BoardDocument, Committee,
    MeetingAttendance, MeetingActionItem,
)
from ....models.user import User, UserRole
from ..auth import get_current_user

router = APIRouter(prefix="/board/export", tags=["board-export"])


def _serialize(obj):
    """JSON serializer for objects not serializable by default."""
    if isinstance(obj, datetime):
        return obj.isoformat()
    if isinstance(obj, date):
        return obj.isoformat()
    if hasattr(obj, "value"):  # Enum
        return obj.value
    return str(obj)


def _model_to_dict(obj, exclude=None):
    """Convert SQLAlchemy model to dict, excluding relationships."""
    exclude = exclude or set()
    result = {}
    for col in obj.__table__.columns:
        if col.name not in exclude:
            val = getattr(obj, col.name, None)
            result[col.name] = _serialize(val) if val is not None else None
    return result


def _require_director_or_admin(current_user: User):
    """Raise 403 if user is not director or admin."""
    if current_user.role not in [UserRole.DIRECTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Director or admin access required")


@router.get("/meetings")
async def export_meetings(
    format: str = Query("json", pattern="^(csv|json)$"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export all board meetings as JSON or CSV (director/admin only)."""
    _require_director_or_admin(current_user)

    result = await db.execute(
        select(BoardMeeting).order_by(BoardMeeting.scheduled_date.desc()).limit(10000)
    )
    meetings = result.scalars().all()
    return _export_records([_model_to_dict(m) for m in meetings], "board-meetings", format)


@router.get("/minutes")
async def export_minutes(
    format: str = Query("json", pattern="^(csv|json)$"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export all board minutes as JSON or CSV (director/admin only)."""
    _require_director_or_admin(current_user)

    result = await db.execute(
        select(BoardMinutes).order_by(BoardMinutes.created_at.desc()).limit(10000)
    )
    minutes = result.scalars().all()
    return _export_records([_model_to_dict(m) for m in minutes], "board-minutes", format)


@router.get("/motions")
async def export_motions(
    format: str = Query("json", pattern="^(csv|json)$"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export all board motions as JSON or CSV (director/admin only)."""
    _require_director_or_admin(current_user)

    result = await db.execute(
        select(BoardMotion).order_by(BoardMotion.created_at.desc()).limit(10000)
    )
    motions = result.scalars().all()
    return _export_records([_model_to_dict(m) for m in motions], "board-motions", format)


@router.get("/resolutions")
async def export_resolutions(
    format: str = Query("json", pattern="^(csv|json)$"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export all board resolutions as JSON or CSV (director/admin only)."""
    _require_director_or_admin(current_user)

    result = await db.execute(
        select(BoardResolution).order_by(BoardResolution.created_at.desc()).limit(10000)
    )
    resolutions = result.scalars().all()
    return _export_records([_model_to_dict(m) for m in resolutions], "board-resolutions", format)


@router.get("/votes")
async def export_votes(
    format: str = Query("json", pattern="^(csv|json)$"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export all board votes with individual cast votes (director/admin only)."""
    _require_director_or_admin(current_user)

    result = await db.execute(
        select(BoardVote)
        .options(selectinload(BoardVote.votes_cast))
        .order_by(BoardVote.created_at.desc())
        .limit(10000)
    )
    votes = result.scalars().all()
    records = []
    for v in votes:
        d = _model_to_dict(v)
        d["votes_cast"] = [_model_to_dict(vc) for vc in v.votes_cast]
        records.append(d)
    return _export_records(records, "board-votes", format)


@router.get("/documents")
async def export_documents(
    format: str = Query("json", pattern="^(csv|json)$"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export all board documents metadata (director/admin only)."""
    _require_director_or_admin(current_user)

    result = await db.execute(
        select(BoardDocument).order_by(BoardDocument.created_at.desc()).limit(10000)
    )
    docs = result.scalars().all()
    return _export_records([_model_to_dict(d) for d in docs], "board-documents", format)


def _export_records(records: list[dict], name: str, format: str) -> Response:
    """Render records as CSV or JSON download."""
    today = date.today().isoformat()

    if format == "csv":
        if not records:
            return Response(content="", media_type="text/csv")
        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=records[0].keys())
        writer.writeheader()
        for row in records:
            flat = {}
            for k, v in row.items():
                if isinstance(v, (dict, list)):
                    flat[k] = json_lib.dumps(v, default=_serialize)
                else:
                    flat[k] = v
            writer.writerow(flat)
        return Response(
            content=output.getvalue(),
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="{name}-{today}.csv"'},
        )
    else:
        return Response(
            content=json_lib.dumps(records, indent=2, default=_serialize),
            media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="{name}-{today}.json"'},
        )
