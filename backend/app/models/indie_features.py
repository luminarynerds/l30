"""
Indie Catalog Enhancement Models

Models for indie author following, borrow history, and recommendations.
"""
from sqlalchemy import (
    Column, Integer, String, Text, Boolean, DateTime, Float,
    ForeignKey, Table, UniqueConstraint, Index
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.models.mixins import TimestampMixin
from ..core.database import Base
from .mixins import TimestampMixin


# ============================================================================
# Association Models
# ============================================================================

class IndieAuthorFollow(Base, TimestampMixin):
    """
    Represents a patron following an indie author
    """
    __tablename__ = 'indie_author_follows'

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    author_id = Column(Integer, ForeignKey('indie_authors.id', ondelete='CASCADE'), nullable=False, index=True)

    # Relationships - using lazy="select" to prevent circular reference GC issues
    user = relationship('User', backref='indie_author_follows', lazy='select')
    author = relationship('IndieAuthor', back_populates='indie_followers', lazy='select')

    __table_args__ = (
        UniqueConstraint('user_id', 'author_id', name='uq_indie_user_author_follow'),
    )

    def __repr__(self):
        return f'<IndieAuthorFollow user_id={self.user_id} author_id={self.author_id}>'


class IndieBorrowHistory(Base):
    """
    Tracks patron borrowing history for indie ebooks
    Used for recommendations, analytics, and engagement tracking

    NOTE: author_id is intentionally denormalized (could be obtained via ebook.author_id)
    for query performance. However, this creates an additional circular reference.
    Use lazy loading to prevent garbage collection issues.
    """
    __tablename__ = 'indie_borrow_history'

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    ebook_id = Column(Integer, ForeignKey('indie_ebooks.id', ondelete='CASCADE'), nullable=False, index=True)
    # NOTE: author_id is denormalized for query performance (avoids joining through ebook)
    # Consider using ebook.author_id for new code to reduce circular reference complexity
    author_id = Column(Integer, ForeignKey('indie_authors.id', ondelete='CASCADE'), nullable=False, index=True)

    # Borrow details
    borrowed_at = Column(DateTime, server_default=func.now(), nullable=False)
    returned_at = Column(DateTime, nullable=True)
    completed = Column(Boolean, default=False, nullable=False)

    # Engagement metrics
    rating = Column(Integer, nullable=True)  # 1-5 star rating
    review_text = Column(Text, nullable=True)

    # Relationships - using lazy="select" to prevent circular reference GC issues
    user = relationship('User', backref='indie_borrow_history', lazy='select')
    ebook = relationship('IndieEbook', backref='borrow_history', lazy='select')
    author = relationship('IndieAuthor', backref='borrow_history', lazy='select')

    def __repr__(self):
        return f'<IndieBorrowHistory user_id={self.user_id} ebook_id={self.ebook_id}>'


# ============================================================================
# Enhanced Models (additions to existing models)
# ============================================================================

class IndieAuthorEnhancements:
    """
    Mixin to add fields to IndieAuthor model
    - total_followers: Count of patrons following the author
    - average_rating: Average rating across all their books (1-5)
    - rating_count: Total number of ratings
    - monthly_borrows: Recent borrow activity
    """
    # Fields added via migration:
    # total_followers = Column(Integer, default=0, nullable=False)
    # average_rating = Column(Float, nullable=True)
    # rating_count = Column(Integer, default=0, nullable=False)
    # monthly_borrows = Column(Integer, default=0, nullable=False)
    pass


class IndieEbookEnhancements:
    """
    Mixin to add fields to IndieEbook model for ratings/reviews
    - average_rating: Average rating from patrons (1-5)
    - rating_count: Total number of ratings
    """
    # Fields added via migration:
    # average_rating = Column(Float, nullable=True)
    # rating_count = Column(Integer, default=0, nullable=False)
    pass
