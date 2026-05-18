# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
PII Access Audit Logging.

Every time a user accesses patron PII above the PUBLIC level, an audit record
is created.  Records capture *who* accessed *what* fields, which fields were
redacted for them, and when.

The log is written both to Python's standard logging (structured JSON) and to
the ``pii_access_log`` database table so it can be queried for compliance
reviews.

The same table also stores granular per-record events written from the
frontend hook -- those rows populate ``patron_id`` / ``subject_type`` /
``subject_id`` / ``action`` / ``reason`` instead of (or alongside) the
existing batched fields.
"""

from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from typing import Any, Sequence

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import ARRAY, JSON
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import func

from ..core.database import Base
from ..models.user import UserRole

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Database model
# ---------------------------------------------------------------------------

class PIIAccessLog(Base):
    """Persistent audit trail for PII access on report endpoints.

    Two write paths populate this table:

    1. Middleware / staff endpoint flow (``log_pii_access``):
       writes ``endpoint``, ``fields_accessed``, ``fields_redacted``,
       ``patron_ids_accessed`` (JSON array). One row per request.

    2. Per-record granular flow (``pii_access_log_service.log_access``):
       writes ``patron_id``, ``subject_type``, ``subject_id``, ``action``,
       and optionally ``reason``. One row per individual PII access event,
       typically initiated by a staff-facing frontend surface.

    Either set of fields can be present (or both); reviewers filter by
    whichever they're investigating.
    """

    __tablename__ = "pii_access_log"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )
    user_id = Column(Integer, nullable=False, index=True)
    user_role = Column(String(50), nullable=False, index=True)
    endpoint = Column(String(500), nullable=False)
    fields_accessed = Column(JSON, nullable=False, default=list)
    fields_redacted = Column(JSON, nullable=False, default=list)
    patron_ids_accessed = Column(JSON, nullable=True, default=list)
    ip_address = Column(String(45), nullable=True)
    additional_context = Column(JSON, nullable=True)

    # Granular per-record fields (added by pii_access_log_002).
    # Nullable so the existing batched flow keeps writing rows without them.
    patron_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    subject_type = Column(String(64), nullable=True)
    subject_id = Column(Integer, nullable=True)
    action = Column(String(32), nullable=True)
    reason = Column(Text, nullable=True)


# ---------------------------------------------------------------------------
# Logging helper
# ---------------------------------------------------------------------------

async def log_pii_access(
    *,
    db: AsyncSession | None = None,
    user_id: int,
    user_role: UserRole | str,
    endpoint: str,
    fields_accessed: Sequence[str],
    fields_redacted: Sequence[str],
    patron_ids_accessed: Sequence[int] | None = None,
    ip_address: str | None = None,
    additional_context: dict[str, Any] | None = None,
) -> None:
    """Record a PII access event.

    This writes to *both* structured Python logging and -- if a database
    session is provided -- the ``pii_access_log`` table.

    Parameters
    ----------
    db : AsyncSession or None
        If provided, an ORM record is persisted.  When ``None`` the event
        is only logged to standard logging.
    user_id : int
        The ID of the user who made the request.
    user_role : UserRole or str
        The requesting user's role.
    endpoint : str
        The API path that was called (e.g. ``"/api/v1/reports/circulation/overdue"``).
    fields_accessed : sequence of str
        Field names the user *was allowed* to see.
    fields_redacted : sequence of str
        Field names that were redacted or masked for this user.
    patron_ids_accessed : sequence of int, optional
        IDs of patrons whose data appeared in the response.
    ip_address : str, optional
        The client IP address.
    additional_context : dict, optional
        Arbitrary extra context to attach to the log entry.
    """
    role_str = user_role.value if isinstance(user_role, UserRole) else str(user_role)

    log_entry = {
        "event": "pii_access",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "user_id": user_id,
        "user_role": role_str,
        "endpoint": endpoint,
        "fields_accessed": list(fields_accessed),
        "fields_redacted": list(fields_redacted),
        "patron_ids_accessed": list(patron_ids_accessed) if patron_ids_accessed else [],
        "ip_address": ip_address,
    }
    if additional_context:
        log_entry["additional_context"] = additional_context

    # Always emit a structured log line
    logger.info("PII access: %s", json.dumps(log_entry))

    # Persist to database when a session is available
    if db is not None:
        try:
            record = PIIAccessLog(
                user_id=user_id,
                user_role=role_str,
                endpoint=endpoint,
                fields_accessed=list(fields_accessed),
                fields_redacted=list(fields_redacted),
                patron_ids_accessed=list(patron_ids_accessed) if patron_ids_accessed else [],
                ip_address=ip_address,
                additional_context=additional_context,
            )
            db.add(record)
            await db.flush()
        except Exception:
            # Audit failures must never break the actual request
            logger.exception("Failed to persist PII access log to database")
