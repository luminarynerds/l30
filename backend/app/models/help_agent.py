# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Local tables for the staff "Get help" agent."""

import secrets
import string

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text, func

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

    ref = Column(String(32), primary_key=True, default=_new_patron_ref)
    conversation_id = Column(String(64), nullable=False, index=True)
    staff_user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    patron_user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class HelpAgentProposal(Base):
    """A loan-rule change the agent proposed; applied only after an admin approves."""

    __tablename__ = "help_agent_proposals"

    id = Column(String(36), primary_key=True)
    conversation_id = Column(String(64), nullable=False, index=True)
    staff_user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    policy_id = Column(
        Integer, ForeignKey("circulation_policy.id", ondelete="CASCADE"), nullable=False
    )
    field = Column(String(40), nullable=False)
    old_value = Column(Integer, nullable=False)
    new_value = Column(Integer, nullable=False)
    reason = Column(Text, nullable=False)
    # awaiting_staff | applied | declined | failed
    status = Column(String(20), nullable=False, default="awaiting_staff")
    decided_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    decided_at = Column(DateTime(timezone=True), nullable=True)
    audit_log_id = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
