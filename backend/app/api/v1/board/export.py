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


# ============ Full Board Data Export (ZIP) ============

import zipfile
from datetime import timezone
from fastapi.responses import StreamingResponse
from ....models.board import (
    AgendaItem, BoardCOIDisclosure, BoardMember,
    BoardRecusalDeclaration, CommitteeMember, PublicComment,
)
try:
    from ....models.board import BoardMinutesAmendment
except ImportError:
    BoardMinutesAmendment = None


def _json_bytes(data):
    return json_lib.dumps(data, indent=2, default=_serialize, ensure_ascii=False).encode("utf-8")


@router.get("/full")
async def full_board_export(
    export_from: Optional[date] = Query(None),
    export_to: Optional[date] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Export ALL board records as a ZIP archive."""
    if current_user.role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Admin access required")

    buf = io.BytesIO()
    counts = {}

    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        # Meetings + agenda items
        q = select(BoardMeeting)
        if export_from:
            q = q.where(BoardMeeting.scheduled_date >= export_from)
        if export_to:
            q = q.where(BoardMeeting.scheduled_date <= export_to)
        result = await db.execute(q)
        meetings = result.scalars().all()
        meetings_data = []
        for m in meetings:
            d = _model_to_dict(m)
            aq = await db.execute(select(AgendaItem).where(AgendaItem.meeting_id == m.id))
            d["agenda_items"] = [_model_to_dict(a) for a in aq.scalars().all()]
            meetings_data.append(d)
        zf.writestr("meetings.json", _json_bytes(meetings_data))
        counts["meetings"] = len(meetings_data)

        # Motions + resolutions
        result = await db.execute(select(BoardMotion))
        motions = [_model_to_dict(m) for m in result.scalars().all()]
        result = await db.execute(select(BoardResolution))
        resolutions = [_model_to_dict(r) for r in result.scalars().all()]
        zf.writestr("motions.json", _json_bytes({"motions": motions, "resolutions": resolutions}))
        counts["motions"] = len(motions)

        # Votes + casts
        result = await db.execute(select(BoardVote))
        votes_data = []
        for v in result.scalars().all():
            d = _model_to_dict(v)
            cq = await db.execute(select(BoardVoteCast).where(BoardVoteCast.vote_id == v.id))
            d["votes_cast"] = [_model_to_dict(c) for c in cq.scalars().all()]
            votes_data.append(d)
        zf.writestr("votes.json", _json_bytes(votes_data))
        counts["votes"] = len(votes_data)

        # Minutes
        result = await db.execute(select(BoardMinutes))
        minutes_data = []
        for m in result.scalars().all():
            d = _model_to_dict(m)
            if BoardMinutesAmendment:
                aq = await db.execute(select(BoardMinutesAmendment).where(BoardMinutesAmendment.minutes_id == m.id))
                d["amendments"] = [_model_to_dict(a) for a in aq.scalars().all()]
            minutes_data.append(d)
        zf.writestr("minutes.json", _json_bytes(minutes_data))
        counts["minutes"] = len(minutes_data)

        # Members
        result = await db.execute(select(BoardMember))
        members = [_model_to_dict(m) for m in result.scalars().all()]
        zf.writestr("members.json", _json_bytes(members))
        counts["members"] = len(members)

        # Committees
        result = await db.execute(select(Committee))
        committees_data = []
        for c in result.scalars().all():
            d = _model_to_dict(c)
            mq = await db.execute(select(CommitteeMember).where(CommitteeMember.committee_id == c.id))
            d["memberships"] = [_model_to_dict(cm) for cm in mq.scalars().all()]
            committees_data.append(d)
        zf.writestr("committees.json", _json_bytes(committees_data))
        counts["committees"] = len(committees_data)

        # Documents metadata
        result = await db.execute(select(BoardDocument))
        docs = [_model_to_dict(d) for d in result.scalars().all()]
        zf.writestr("documents/metadata.json", _json_bytes(docs))
        counts["documents"] = len(docs)

        # Public comments
        result = await db.execute(select(PublicComment))
        comments = [_model_to_dict(c) for c in result.scalars().all()]
        zf.writestr("public_comments.json", _json_bytes(comments))
        counts["public_comments"] = len(comments)

        # Attendance
        result = await db.execute(select(MeetingAttendance))
        attendance = [_model_to_dict(a) for a in result.scalars().all()]
        zf.writestr("attendance.json", _json_bytes(attendance))
        counts["attendance"] = len(attendance)

        # Action items
        result = await db.execute(select(MeetingActionItem))
        actions = [_model_to_dict(a) for a in result.scalars().all()]
        zf.writestr("action_items.json", _json_bytes(actions))
        counts["action_items"] = len(actions)

        # COI disclosures
        result = await db.execute(select(BoardCOIDisclosure))
        coi = [_model_to_dict(c) for c in result.scalars().all()]
        zf.writestr("coi_disclosures.json", _json_bytes(coi))
        counts["coi_disclosures"] = len(coi)

        # Recusals
        result = await db.execute(select(BoardRecusalDeclaration))
        recusals = [_model_to_dict(r) for r in result.scalars().all()]
        zf.writestr("recusals.json", _json_bytes(recusals))
        counts["recusals"] = len(recusals)

        # Manifest
        manifest = {
            "exported_at": datetime.now(timezone.utc).isoformat(),
            "exported_by": current_user.email,
            "date_range": {"from": str(export_from) if export_from else None, "to": str(export_to) if export_to else None},
            "record_counts": counts,
        }
        zf.writestr("manifest.json", _json_bytes(manifest))

    buf.seek(0)
    filename = f"board-export-{datetime.now(timezone.utc).strftime('%Y%m%d')}.zip"
    return StreamingResponse(buf, media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'})
