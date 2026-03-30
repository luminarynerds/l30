"""
Indie Engagement Platform Models

Patron engagement (follows, favorites, reading lists), author updates/reactions,
editorial content, and platform settings for the indie ebook platform.
"""
from sqlalchemy import (
    Column, Integer, String, Text, Boolean, DateTime, ForeignKey, UniqueConstraint, text
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


# ============================================================================
# System 1: Patron Engagement
# ============================================================================

class PatronAuthorFollow(Base):
    """Tracks patron follows of indie authors."""
    __tablename__ = "patron_author_follows"

    id = Column(Integer, primary_key=True, index=True)
    patron_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False, index=True)
    liberlibrary_author_id = Column(String(255), nullable=True)
    followed_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (
        UniqueConstraint("patron_id", "author_id", name="uq_patron_author_follows_patron_author"),
    )

    # Relationships
    patron = relationship("User", foreign_keys=[patron_id])
    author = relationship("IndieAuthor", back_populates="followers", foreign_keys=[author_id])


class PatronFavorite(Base):
    """Tracks patron favorites of indie ebooks."""
    __tablename__ = "patron_favorites"

    id = Column(Integer, primary_key=True, index=True)
    patron_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="CASCADE"), nullable=False, index=True)
    liberlibrary_content_id = Column(String(255), nullable=True)
    favorited_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (
        UniqueConstraint("patron_id", "ebook_id", name="uq_patron_favorites_patron_ebook"),
    )

    # Relationships
    patron = relationship("User", foreign_keys=[patron_id])
    ebook = relationship("IndieEbook", foreign_keys=[ebook_id])


class PatronReadingList(Base):
    """Patron-created reading lists for indie ebooks."""
    __tablename__ = "patron_reading_lists"

    id = Column(Integer, primary_key=True, index=True)
    patron_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    is_public = Column(Boolean, nullable=False, default=False)
    share_token = Column(UUID(as_uuid=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    patron = relationship("User", foreign_keys=[patron_id])
    items = relationship("ReadingListItem", back_populates="reading_list", cascade="all, delete-orphan",
                         order_by="ReadingListItem.sort_order")


class ReadingListItem(Base):
    """Individual items in a patron reading list."""
    __tablename__ = "reading_list_items"

    id = Column(Integer, primary_key=True, index=True)
    list_id = Column(Integer, ForeignKey("patron_reading_lists.id", ondelete="CASCADE"), nullable=False, index=True)
    ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="CASCADE"), nullable=False)
    liberlibrary_content_id = Column(String(255), nullable=True)
    source_type = Column(String(20), nullable=False, default="indie")
    added_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    sort_order = Column(Integer, nullable=False, default=0)

    __table_args__ = (
        UniqueConstraint("list_id", "ebook_id", name="uq_reading_list_items_list_ebook"),
    )

    # Relationships
    reading_list = relationship("PatronReadingList", back_populates="items")
    ebook = relationship("IndieEbook", foreign_keys=[ebook_id])


# ============================================================================
# System 2: Author Presence — Updates
# ============================================================================

class AuthorUpdateType(Base):
    """Configurable types of author updates (announcement, new_release, etc.)."""
    __tablename__ = "author_update_types"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(50), unique=True, nullable=False)
    label = Column(String(100), nullable=False)
    icon = Column(String(50), nullable=True)
    description = Column(Text, nullable=True)
    requires_linked_ebook = Column(Boolean, nullable=False, default=False)
    max_body_length = Column(Integer, nullable=False, default=500)
    allow_image = Column(Boolean, nullable=False, default=True)
    is_active = Column(Boolean, nullable=False, default=True)
    sort_order = Column(Integer, nullable=False, default=0)

    # Relationships
    updates = relationship("AuthorUpdate", back_populates="update_type")


class AuthorUpdate(Base):
    """Author-posted updates (mini-blog posts) visible to followers."""
    __tablename__ = "author_updates"

    id = Column(Integer, primary_key=True, index=True)
    author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="CASCADE"), nullable=False, index=True)
    liberlibrary_author_id = Column(String(255), nullable=True)
    update_type_id = Column(Integer, ForeignKey("author_update_types.id"), nullable=False)
    title = Column(String(200), nullable=True)
    body = Column(Text, nullable=False)
    image_url = Column(String(500), nullable=True)
    linked_ebook_id = Column(Integer, ForeignKey("indie_ebooks.id", ondelete="SET NULL"), nullable=True)
    liberlibrary_content_id = Column(String(255), nullable=True)
    linked_event_id = Column(Integer, ForeignKey("events.id", ondelete="SET NULL"), nullable=True)
    is_draft = Column(Boolean, nullable=False, default=True)
    staff_approved = Column(Boolean, nullable=False, default=False)
    rejection_note = Column(Text, nullable=True)
    published_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    author = relationship("IndieAuthor", back_populates="updates", foreign_keys=[author_id])
    update_type = relationship("AuthorUpdateType", back_populates="updates")
    linked_ebook = relationship("IndieEbook", foreign_keys=[linked_ebook_id])
    linked_event = relationship("Event", foreign_keys=[linked_event_id])
    reactions = relationship("UpdateReaction", back_populates="update", cascade="all, delete-orphan")


class UpdateReaction(Base):
    """One-way reactions (hearts) on author updates."""
    __tablename__ = "update_reactions"

    id = Column(Integer, primary_key=True, index=True)
    update_id = Column(Integer, ForeignKey("author_updates.id", ondelete="CASCADE"), nullable=False, index=True)
    patron_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    patron_ref = Column(String(255), nullable=True)
    reaction_type = Column(String(50), nullable=False, default="heart")
    reacted_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (
        UniqueConstraint("update_id", "patron_id", name="uq_update_reactions_update_patron"),
    )

    # Relationships
    update = relationship("AuthorUpdate", back_populates="reactions")
    patron = relationship("User", foreign_keys=[patron_id])


# ============================================================================
# System 3: Discovery — Editorial Content
# ============================================================================

class EditorialFeatureType(Base):
    """Configurable types of editorial features (spotlight, interview, etc.)."""
    __tablename__ = "editorial_feature_types"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(50), unique=True, nullable=False)
    label = Column(String(100), nullable=False)
    icon = Column(String(50), nullable=True)
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
    sort_order = Column(Integer, nullable=False, default=0)

    # Relationships
    features = relationship("EditorialFeature", back_populates="feature_type")


class EditorialFeature(Base):
    """Staff-authored editorial features (spotlights, interviews, collections)."""
    __tablename__ = "editorial_features"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(300), nullable=False)
    subtitle = Column(String(500), nullable=True)
    body = Column(Text, nullable=False)
    feature_type_id = Column(Integer, ForeignKey("editorial_feature_types.id"), nullable=False)
    cover_image_url = Column(String(500), nullable=True)
    linked_author_id = Column(Integer, ForeignKey("indie_authors.id", ondelete="SET NULL"), nullable=True)
    liberlibrary_author_id = Column(String(255), nullable=True)
    linked_ebook_ids = Column(JSONB, default=list, server_default=text("'[]'::jsonb"))
    liberlibrary_content_ids = Column(JSONB, default=list, server_default=text("'[]'::jsonb"))
    is_published = Column(Boolean, nullable=False, default=False)
    published_at = Column(DateTime(timezone=True), nullable=True)
    display_priority = Column(Integer, nullable=False, default=0)
    expires_at = Column(DateTime(timezone=True), nullable=True)
    created_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    feature_type = relationship("EditorialFeatureType", back_populates="features")
    linked_author = relationship("IndieAuthor", foreign_keys=[linked_author_id])
    created_by = relationship("User", foreign_keys=[created_by_id])


# ============================================================================
# Configuration System
# ============================================================================

class IndiePlatformSetting(Base):
    """Key-value platform settings for the indie engagement system."""
    __tablename__ = "indie_platform_settings"

    key = Column(String(100), primary_key=True)
    value = Column(JSONB, nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    updated_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Relationships
    updated_by = relationship("User", foreign_keys=[updated_by_id])
