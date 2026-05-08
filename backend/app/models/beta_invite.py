# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Beta Invite System - Invite codes with tracking for beta launch."""

from enum import Enum
from sqlalchemy import (
    Boolean, Column, DateTime, Integer, String, Text,
    ForeignKey, UniqueConstraint
)
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class InviteStatus(str, Enum):
    ACTIVE = "active"
    USED = "used"
    EXPIRED = "expired"
    REVOKED = "revoked"


class BetaInvite(Base):
    """Beta invite codes for controlled user onboarding."""

    __tablename__ = "beta_invites"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(32), unique=True, nullable=False, index=True)
    status = Column(SQLEnum(InviteStatus, values_callable=lambda x: [e.value for e in x]), default=InviteStatus.ACTIVE, nullable=False)

    # Who created it
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_by = relationship("User", foreign_keys=[created_by_id])

    # Who used it
    used_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    used_by = relationship("User", foreign_keys=[used_by_id])
    used_at = Column(DateTime(timezone=True), nullable=True)

    # Metadata
    label = Column(String(100), nullable=True)  # "For Sarah", "Twitter batch"
    max_uses = Column(Integer, default=1, nullable=False)
    use_count = Column(Integer, default=0, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("code", name="uq_beta_invite_code"),
    )


class BetaInviteRedemption(Base):
    """Tracks each individual redemption of a beta invite code."""

    __tablename__ = "beta_invite_redemptions"

    id = Column(Integer, primary_key=True, index=True)
    invite_id = Column(Integer, ForeignKey("beta_invites.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    redeemed_at = Column(DateTime(timezone=True), server_default=func.now())

    invite = relationship("BetaInvite", backref="redemptions")
    user = relationship("User")

    __table_args__ = (
        UniqueConstraint("invite_id", "user_id", name="uq_beta_invite_redemption_user"),
    )
