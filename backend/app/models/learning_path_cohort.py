# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Learning Path cohort: opt-in pair-up + shared discussion thread.

V1 scope (Enhancement §3):
- One member table (opt-in/leave with soft-delete).
- One flat discussion-post wall PER PATH (not per cohort).
- No facilitator UI, no moderation beyond soft-delete, no matchmaking,
  no email notifications.
"""

from sqlalchemy import (
    Column,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from ..core.database import Base


class LearningPathCohortMember(Base):
    """A user who has opted in to a learning path's cohort.

    Soft-delete via ``deleted_at``. The unique constraint is partial
    (active rows only) so a user can leave and rejoin a path's cohort
    later — enforced at the alembic-migration level with a partial
    unique index (Postgres supports this; SQLAlchemy's
    ``UniqueConstraint`` is non-partial, so the model-level constraint
    is intentionally omitted in favor of the migration's partial index).
    """

    __tablename__ = "learning_path_cohort_members"

    id = Column(Integer, primary_key=True, index=True)
    learning_path_id = Column(
        Integer,
        ForeignKey("learning_paths.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    opted_in_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    deleted_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    user = relationship("User", foreign_keys=[user_id])
    learning_path = relationship("LearningPath", foreign_keys=[learning_path_id])

    __table_args__ = (
        Index(
            "ix_lp_cohort_members_path_user",
            "learning_path_id",
            "user_id",
        ),
    )


class LearningPathDiscussionPost(Base):
    """A single post on a learning path's shared discussion wall.

    One flat wall per path (V1: no threading, no replies, no FTS). Soft
    delete via ``deleted_at`` for moderation parity with the book-club
    pattern. ``author_display_name`` is cached at insert time so the
    feed still renders cleanly after a user is deleted (user_id ->
    NULL).
    """

    __tablename__ = "learning_path_discussion_posts"

    id = Column(Integer, primary_key=True, index=True)
    learning_path_id = Column(
        Integer,
        ForeignKey("learning_paths.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    author_display_name = Column(String(255), nullable=False, default="")
    body = Column(Text, nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    deleted_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    author = relationship("User", foreign_keys=[user_id])
    learning_path = relationship("LearningPath", foreign_keys=[learning_path_id])

    __table_args__ = (
        Index(
            "ix_lp_discussion_posts_path_created",
            "learning_path_id",
            "created_at",
        ),
    )
