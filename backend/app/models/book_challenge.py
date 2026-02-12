"""Book challenge tracking models for intellectual freedom documentation."""

from enum import Enum

from sqlalchemy import (
    Boolean, Column, DateTime, ForeignKey, Integer, String, Text
)
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class ChallengeStatus(str, Enum):
    """Status of a book challenge."""
    RECEIVED = "RECEIVED"
    UNDER_REVIEW = "UNDER_REVIEW"
    COMMITTEE_REVIEW = "COMMITTEE_REVIEW"
    BOARD_REVIEW = "BOARD_REVIEW"
    RESOLVED_RETAINED = "RESOLVED_RETAINED"
    RESOLVED_RESTRICTED = "RESOLVED_RESTRICTED"
    RESOLVED_REMOVED = "RESOLVED_REMOVED"
    WITHDRAWN = "WITHDRAWN"


class ChallengeOutcome(str, Enum):
    """Final outcome of a resolved book challenge."""
    RETAINED = "RETAINED"  # Book stays in collection unchanged
    RETAINED_WITH_CHANGES = "RETAINED_WITH_CHANGES"  # Kept but moved/relabeled
    RESTRICTED = "RESTRICTED"  # Limited access (e.g., parent permission required)
    REMOVED = "REMOVED"  # Removed from collection
    WITHDRAWN = "WITHDRAWN"  # Challenger withdrew the complaint
    PENDING = "PENDING"  # Not yet resolved


class ChallengeReason(str, Enum):
    """Common reasons books are challenged."""
    SEXUAL_CONTENT = "SEXUAL_CONTENT"
    LGBTQ_CONTENT = "LGBTQ_CONTENT"
    VIOLENCE = "VIOLENCE"
    LANGUAGE = "LANGUAGE"
    RELIGIOUS_VIEWPOINT = "RELIGIOUS_VIEWPOINT"
    POLITICAL_VIEWPOINT = "POLITICAL_VIEWPOINT"
    AGE_INAPPROPRIATE = "AGE_INAPPROPRIATE"
    RACISM = "RACISM"
    DRUGS_ALCOHOL = "DRUGS_ALCOHOL"
    ANTI_FAMILY = "ANTI_FAMILY"
    OCCULT_SUPERNATURAL = "OCCULT_SUPERNATURAL"
    OTHER = "OTHER"


class BookChallenge(Base):
    """
    Track formal challenges to library materials.

    This model documents when patrons formally request that materials
    be restricted or removed from the library collection, following
    the library's reconsideration policy.
    """
    __tablename__ = "book_challenges"

    id = Column(Integer, primary_key=True, index=True)

    # Book information (may or may not link to catalog)
    catalog_item_id = Column(
        Integer,
        ForeignKey("catalog_items.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    title = Column(String(500), nullable=False)
    author = Column(String(255), nullable=True)
    isbn = Column(String(20), nullable=True)

    # Challenge details
    status = Column(
        SQLEnum(ChallengeStatus),
        default=ChallengeStatus.RECEIVED,
        nullable=False,
        index=True
    )
    primary_reason = Column(
        SQLEnum(ChallengeReason),
        nullable=False
    )
    additional_reasons = Column(Text, nullable=True)  # JSON array of additional reasons
    challenger_complaint = Column(Text, nullable=True)  # Original complaint text

    # Challenger information (optional, for internal tracking only)
    challenger_name = Column(String(255), nullable=True)
    challenger_is_patron = Column(Boolean, default=True)
    challenger_contact = Column(String(255), nullable=True)

    # Review process
    date_received = Column(DateTime(timezone=True), server_default=func.now())
    date_resolved = Column(DateTime(timezone=True), nullable=True)
    outcome = Column(
        SQLEnum(ChallengeOutcome),
        default=ChallengeOutcome.PENDING,
        nullable=False
    )

    # Resolution details
    resolution_summary = Column(Text, nullable=True)
    committee_notes = Column(Text, nullable=True)  # Internal staff notes

    # Public story (for intellectual freedom page)
    is_public = Column(Boolean, default=False, index=True)
    public_title = Column(String(255), nullable=True)  # Title for public display
    public_summary = Column(Text, nullable=True)  # Sanitized public summary
    lessons_learned = Column(Text, nullable=True)  # What we learned from this

    # Staff who handled the challenge
    assigned_staff_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )
    resolved_by_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )

    # Metadata
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # Relationships
    catalog_item = relationship("CatalogItem", foreign_keys=[catalog_item_id])
    assigned_staff = relationship("User", foreign_keys=[assigned_staff_id])
    resolved_by = relationship("User", foreign_keys=[resolved_by_id])


class BookChallengeNote(Base):
    """Internal notes and timeline entries for a book challenge."""
    __tablename__ = "book_challenge_notes"

    id = Column(Integer, primary_key=True, index=True)
    challenge_id = Column(
        Integer,
        ForeignKey("book_challenges.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    note = Column(Text, nullable=False)
    is_internal = Column(Boolean, default=True)  # True = staff only, False = can be public

    created_by_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True
    )
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    challenge = relationship("BookChallenge", backref="notes")
    created_by = relationship("User")


class IntellectualFreedomResource(Base):
    """
    Educational resources about intellectual freedom and banned books.

    Used for the public-facing banned books information page.
    """
    __tablename__ = "intellectual_freedom_resources"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    content = Column(Text, nullable=True)  # Markdown content
    url = Column(String(500), nullable=True)  # External link

    resource_type = Column(String(50), nullable=False)  # 'article', 'video', 'external_link', 'policy'
    display_order = Column(Integer, default=0)
    is_active = Column(Boolean, default=True, index=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
