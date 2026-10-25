# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Local tables for the staff "Get help" agent."""

import secrets
import string
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from ..core.database import Base


def letters_token(length: int) -> str:
    """Random ASCII-letters-only token. No digits, so the outbound scrubber's
    phone, card and address patterns can never rewrite it in transit."""
    return "".join(secrets.choice(string.ascii_letters) for _ in range(length))


def _new_patron_ref() -> str:
    return letters_token(20)


class HelpAgentPatronRef(Base):
    """Opaque token standing in for a patron in messages sent to the hub."""

    __tablename__ = "help_agent_patron_refs"

    ref: Mapped[str] = mapped_column(String(32), primary_key=True, default=_new_patron_ref)
    conversation_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    staff_user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    patron_user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


class HelpAgentProposal(Base):
    """A loan-rule change the agent proposed; applied only after an admin approves."""

    __tablename__ = "help_agent_proposals"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    conversation_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    staff_user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    policy_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("circulation_policy.id", ondelete="CASCADE"), nullable=False
    )
    field: Mapped[str] = mapped_column(String(40), nullable=False)
    old_value: Mapped[int] = mapped_column(Integer, nullable=False)
    new_value: Mapped[int] = mapped_column(Integer, nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    # awaiting_staff | applied | declined | failed
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="awaiting_staff")
    decided_by_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    audit_log_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
