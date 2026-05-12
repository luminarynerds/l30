# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Board Data Portability Export Service

Generates a ZIP archive of all board governance records in JSON + PDF format
with SHA-256 checksums for data integrity verification.
"""

import hashlib
import io
import json
import logging
import os
import zipfile
from datetime import date, datetime, timezone
from typing import Any, Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..core.config import get_settings
from ..models.board import (
    AgendaItem,
    BoardCOIDisclosure,
    BoardDocument,
    BoardMeeting,
    BoardMember,
    BoardMinutes,
    BoardMinutesAmendment,
    BoardMotion,
    BoardRecusalDeclaration,
    BoardResolution,
    BoardVote,
    BoardVoteCast,
    Committee,
    CommitteeMember,
    MeetingActionItem,
    MeetingAttendance,
    PublicComment,
)
from ..models.board_audit_log import BoardAuditLog

logger = logging.getLogger(__name__)

BATCH_SIZE = 100
MAX_TOTAL_RECORDS = 50_000


def _serialize(obj: Any) -> Any:
    if isinstance(obj, datetime):
        return obj.isoformat()
    if isinstance(obj, date):
        return obj.isoformat()
    if hasattr(obj, "value"):
        return obj.value
    return str(obj)


def _model_to_dict(obj: Any, exclude: set[str] | None = None) -> dict:
    exclude = exclude or set()
    result = {}
    for col in obj.__table__.columns:
        if col.name not in exclude:
            val = getattr(obj, col.name, None)
            result[col.name] = _serialize(val) if val is not None else None
    return result


def _json_bytes(data: Any) -> bytes:
    return json.dumps(
        data, indent=2, default=_serialize, ensure_ascii=False
    ).encode("utf-8")


def _sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


class BoardExportService:
    """Generates a complete ZIP archive of all board governance records."""

    def __init__(self, db: AsyncSession):
        self.db = db
        self._files: list[dict] = []
        self._counts: dict[str, int] = {}
        self._total_records = 0

    async def _batched_query(self, stmt):
        """Execute a query in batches to avoid loading everything at once."""
        offset = 0
        while True:
            if self._total_records >= MAX_TOTAL_RECORDS:
                break
            batch_stmt = stmt.offset(offset).limit(BATCH_SIZE)
            result = await self.db.execute(batch_stmt)
            rows = result.scalars().all()
            if not rows:
                break
            yield rows
            offset += BATCH_SIZE
            if len(rows) < BATCH_SIZE:
                break

    def _track_count(self, category: str, count: int) -> None:
        self._counts[category] = self._counts.get(category, 0) + count
        self._total_records += count

    def _add_to_zip(
        self, zf: zipfile.ZipFile, prefix: str, path: str, data: bytes
    ) -> None:
        full_path = f"{prefix}/{path}"
        zf.writestr(full_path, data)
        self._files.append({
            "path": full_path,
            "sha256": _sha256(data),
            "size": len(data),
        })

    async def generate_full_export(self) -> io.BytesIO:
        """Generate ZIP archive of all board data with checksums."""
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        prefix = f"l30-board-export-{today}"
        buf = io.BytesIO()

        with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
            await self._export_meetings(zf, prefix)
            await self._export_votes(zf, prefix)
            await self._export_members(zf, prefix)
            await self._export_motions_resolutions(zf, prefix)
            await self._export_minutes(zf, prefix)
            await self._export_documents(zf, prefix)
            await self._export_public_comments(zf, prefix)
            await self._export_committees(zf, prefix)
            await self._export_attendance(zf, prefix)
            await self._export_action_items(zf, prefix)
            await self._export_coi_disclosures(zf, prefix)
            await self._export_recusals(zf, prefix)
            await self._export_audit_log(zf, prefix)
            await self._export_attachments(zf, prefix)

            # Write manifest last (includes checksums of all other files)
            self._write_manifest(zf, prefix)

        buf.seek(0)
        return buf

    # ------------------------------------------------------------------
    # Meetings
    # ------------------------------------------------------------------

    async def _export_meetings(
        self, zf: zipfile.ZipFile, prefix: str
    ) -> None:
        from ..services.board_pdf import (
            generate_meeting_agenda_pdf,
            generate_meeting_minutes_pdf,
        )

        stmt = (
            select(BoardMeeting)
            .options(
                selectinload(BoardMeeting.agenda_items),
                selectinload(BoardMeeting.minutes),
            )
            .order_by(BoardMeeting.id)
        )
        count = 0

        async for batch in self._batched_query(stmt):
            for meeting in batch:
                mid = meeting.id
                agenda_items = sorted(
                    meeting.agenda_items, key=lambda a: a.sort_order
                )
                data = _model_to_dict(meeting)
                data["agenda_items"] = [_model_to_dict(a) for a in agenda_items]

                json_data = _json_bytes(data)
                self._add_to_zip(
                    zf, prefix, f"meetings/meeting-{mid}.json", json_data
                )

                # Agenda PDF
                try:
                    agenda_pdf = generate_meeting_agenda_pdf(
                        meeting=meeting, agenda_items=agenda_items
                    )
                    self._add_to_zip(
                        zf,
                        prefix,
                        f"meetings/meeting-{mid}-agenda.pdf",
                        agenda_pdf,
                    )
                except Exception:
                    logger.debug(
                        "Could not generate agenda PDF for meeting %d", mid
                    )

                # Minutes PDF
                if meeting.minutes:
                    try:
                        minutes_pdf = generate_meeting_minutes_pdf(
                            meeting=meeting,
                            minutes=meeting.minutes,
                            agenda_items=agenda_items,
                        )
                        self._add_to_zip(
                            zf,
                            prefix,
                            f"meetings/meeting-{mid}-minutes.pdf",
                            minutes_pdf,
                        )
                    except Exception:
                        logger.debug(
                            "Could not generate minutes PDF for meeting %d",
                            mid,
                        )

                count += 1

        self._track_count("meetings", count)

    # ------------------------------------------------------------------
    # Votes (tallies only, no individual cast records)
    # ------------------------------------------------------------------

    async def _export_votes(self, zf: zipfile.ZipFile, prefix: str) -> None:
        stmt = select(BoardVote).order_by(BoardVote.id)
        count = 0

        async for batch in self._batched_query(stmt):
            for vote in batch:
                data = _model_to_dict(vote)
                data["tally"] = {
                    "yes": vote.final_tally_yes,
                    "no": vote.final_tally_no,
                    "abstain": vote.final_tally_abstain,
                    "recusal": vote.final_tally_recusal,
                }
                json_data = _json_bytes(data)
                self._add_to_zip(
                    zf, prefix, f"votes/vote-{vote.id}.json", json_data
                )
                count += 1

        self._track_count("votes", count)

    # ------------------------------------------------------------------
    # Members
    # ------------------------------------------------------------------

    async def _export_members(self, zf: zipfile.ZipFile, prefix: str) -> None:
        stmt = select(BoardMember).order_by(BoardMember.id)
        members = []

        async for batch in self._batched_query(stmt):
            for member in batch:
                members.append(_model_to_dict(member))

        self._add_to_zip(
            zf, prefix, "members/members.json", _json_bytes(members)
        )
        self._track_count("members", len(members))

    # ------------------------------------------------------------------
    # Motions & Resolutions
    # ------------------------------------------------------------------

    async def _export_motions_resolutions(
        self, zf: zipfile.ZipFile, prefix: str
    ) -> None:
        motions = []
        stmt = select(BoardMotion).order_by(BoardMotion.id)
        async for batch in self._batched_query(stmt):
            for m in batch:
                motions.append(_model_to_dict(m))
        self._add_to_zip(
            zf, prefix, "motions/motions.json", _json_bytes(motions)
        )
        self._track_count("motions", len(motions))

        resolutions = []
        stmt = select(BoardResolution).order_by(BoardResolution.id)
        async for batch in self._batched_query(stmt):
            for r in batch:
                resolutions.append(_model_to_dict(r))
        self._add_to_zip(
            zf, prefix, "motions/resolutions.json", _json_bytes(resolutions)
        )
        self._track_count("resolutions", len(resolutions))

    # ------------------------------------------------------------------
    # Minutes
    # ------------------------------------------------------------------

    async def _export_minutes(self, zf: zipfile.ZipFile, prefix: str) -> None:
        stmt = select(BoardMinutes).order_by(BoardMinutes.id)
        minutes_list = []

        async for batch in self._batched_query(stmt):
            for m in batch:
                data = _model_to_dict(m)
                amend_result = await self.db.execute(
                    select(BoardMinutesAmendment).where(
                        BoardMinutesAmendment.minutes_id == m.id
                    )
                )
                data["amendments"] = [
                    _model_to_dict(a) for a in amend_result.scalars().all()
                ]
                minutes_list.append(data)

        self._add_to_zip(
            zf, prefix, "minutes/minutes.json", _json_bytes(minutes_list)
        )
        self._track_count("minutes", len(minutes_list))

    # ------------------------------------------------------------------
    # Documents metadata
    # ------------------------------------------------------------------

    async def _export_documents(
        self, zf: zipfile.ZipFile, prefix: str
    ) -> None:
        stmt = select(BoardDocument).order_by(BoardDocument.id)
        docs = []

        async for batch in self._batched_query(stmt):
            for d in batch:
                docs.append(_model_to_dict(d))

        self._add_to_zip(
            zf, prefix, "documents/documents.json", _json_bytes(docs)
        )
        self._track_count("documents", len(docs))

    # ------------------------------------------------------------------
    # Public comments
    # ------------------------------------------------------------------

    async def _export_public_comments(
        self, zf: zipfile.ZipFile, prefix: str
    ) -> None:
        stmt = select(PublicComment).order_by(PublicComment.id)
        comments = []

        async for batch in self._batched_query(stmt):
            for c in batch:
                comments.append(_model_to_dict(c))

        self._add_to_zip(
            zf,
            prefix,
            "public-comments/public-comments.json",
            _json_bytes(comments),
        )
        self._track_count("public_comments", len(comments))

    # ------------------------------------------------------------------
    # Committees
    # ------------------------------------------------------------------

    async def _export_committees(
        self, zf: zipfile.ZipFile, prefix: str
    ) -> None:
        stmt = select(Committee).order_by(Committee.id)
        committees = []

        async for batch in self._batched_query(stmt):
            for c in batch:
                data = _model_to_dict(c)
                mq = await self.db.execute(
                    select(CommitteeMember).where(
                        CommitteeMember.committee_id == c.id
                    )
                )
                data["memberships"] = [
                    _model_to_dict(cm) for cm in mq.scalars().all()
                ]
                committees.append(data)

        self._add_to_zip(
            zf,
            prefix,
            "committees/committees.json",
            _json_bytes(committees),
        )
        self._track_count("committees", len(committees))

    # ------------------------------------------------------------------
    # Attendance
    # ------------------------------------------------------------------

    async def _export_attendance(
        self, zf: zipfile.ZipFile, prefix: str
    ) -> None:
        stmt = select(MeetingAttendance).order_by(MeetingAttendance.id)
        records = []

        async for batch in self._batched_query(stmt):
            for a in batch:
                records.append(_model_to_dict(a))

        self._add_to_zip(
            zf, prefix, "attendance/attendance.json", _json_bytes(records)
        )
        self._track_count("attendance", len(records))

    # ------------------------------------------------------------------
    # Action items
    # ------------------------------------------------------------------

    async def _export_action_items(
        self, zf: zipfile.ZipFile, prefix: str
    ) -> None:
        stmt = select(MeetingActionItem).order_by(MeetingActionItem.id)
        items = []

        async for batch in self._batched_query(stmt):
            for a in batch:
                items.append(_model_to_dict(a))

        self._add_to_zip(
            zf, prefix, "action-items/action-items.json", _json_bytes(items)
        )
        self._track_count("action_items", len(items))

    # ------------------------------------------------------------------
    # COI disclosures
    # ------------------------------------------------------------------

    async def _export_coi_disclosures(
        self, zf: zipfile.ZipFile, prefix: str
    ) -> None:
        stmt = select(BoardCOIDisclosure).order_by(BoardCOIDisclosure.id)
        disclosures = []

        async for batch in self._batched_query(stmt):
            for d in batch:
                disclosures.append(_model_to_dict(d))

        self._add_to_zip(
            zf,
            prefix,
            "coi-disclosures/coi-disclosures.json",
            _json_bytes(disclosures),
        )
        self._track_count("coi_disclosures", len(disclosures))

    # ------------------------------------------------------------------
    # Recusals
    # ------------------------------------------------------------------

    async def _export_recusals(
        self, zf: zipfile.ZipFile, prefix: str
    ) -> None:
        stmt = select(BoardRecusalDeclaration).order_by(
            BoardRecusalDeclaration.id
        )
        recusals = []

        async for batch in self._batched_query(stmt):
            for r in batch:
                recusals.append(_model_to_dict(r))

        self._add_to_zip(
            zf, prefix, "recusals/recusals.json", _json_bytes(recusals)
        )
        self._track_count("recusals", len(recusals))

    # ------------------------------------------------------------------
    # Audit log (full chain)
    # ------------------------------------------------------------------

    async def _export_audit_log(
        self, zf: zipfile.ZipFile, prefix: str
    ) -> None:
        stmt = select(BoardAuditLog).order_by(BoardAuditLog.id)
        entries = []

        async for batch in self._batched_query(stmt):
            for entry in batch:
                entries.append(_model_to_dict(entry))

        self._add_to_zip(
            zf,
            prefix,
            "audit-log/audit-log.json",
            _json_bytes(entries),
        )
        self._track_count("audit_log_entries", len(entries))

    # ------------------------------------------------------------------
    # Attachments (actual files from disk)
    # ------------------------------------------------------------------

    async def _export_attachments(
        self, zf: zipfile.ZipFile, prefix: str
    ) -> None:
        settings = get_settings()
        storage_root = settings.storage_local_path

        stmt = (
            select(BoardDocument)
            .where(BoardDocument.file_path.isnot(None))
            .order_by(BoardDocument.id)
        )
        count = 0

        async for batch in self._batched_query(stmt):
            for doc in batch:
                file_path = doc.file_path
                if not os.path.isabs(file_path):
                    file_path = os.path.join(storage_root, file_path)

                if not os.path.isfile(file_path):
                    logger.debug(
                        "Attachment file not found for doc %d: %s",
                        doc.id,
                        file_path,
                    )
                    continue

                try:
                    with open(file_path, "rb") as f:
                        file_data = f.read()
                    safe_name = doc.filename or os.path.basename(file_path)
                    archive_name = f"attachments/{doc.id}-{safe_name}"
                    self._add_to_zip(zf, prefix, archive_name, file_data)
                    count += 1
                except OSError:
                    logger.warning(
                        "Failed to read attachment for doc %d: %s",
                        doc.id,
                        file_path,
                    )

        self._track_count("attachments", count)

    # ------------------------------------------------------------------
    # Manifest
    # ------------------------------------------------------------------

    def _write_manifest(self, zf: zipfile.ZipFile, prefix: str) -> None:
        settings = get_settings()

        cap_warning = None
        if self._total_records >= MAX_TOTAL_RECORDS:
            cap_warning = (
                f"Export capped at {MAX_TOTAL_RECORDS} total records. "
                "Some records may have been omitted."
            )

        manifest = {
            "export_version": "1.0",
            "l30_version": settings.l30_version,
            "exported_at": datetime.now(timezone.utc).isoformat(),
            "record_counts": self._counts,
            "total_records": self._total_records,
            "files": self._files,
        }
        if cap_warning:
            manifest["warning"] = cap_warning

        manifest_bytes = _json_bytes(manifest)
        full_path = f"{prefix}/manifest.json"
        zf.writestr(full_path, manifest_bytes)
