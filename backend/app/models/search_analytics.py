# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Site-wide search analytics: query log + click-through log.

Powers trending queries, did-you-mean suggestions, zero-result detection,
and CTR-based ranking feedback. Distinct from RecentSearch (per-user history).
"""

from sqlalchemy import Column, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import relationship

from app.models.mixins import TimestampMixin

from ..core.database import Base


class SearchQueryLog(Base, TimestampMixin):
    """One row per search executed against the site search.

    `normalized_query` is the lowercased/trimmed query, used as the join key
    for trending and CTR aggregation. `query` keeps the original casing for
    display.
    """

    __tablename__ = "search_query_log"

    id = Column(Integer, primary_key=True, index=True)
    query = Column(String(500), nullable=False)
    normalized_query = Column(String(500), nullable=False, index=True)
    result_count = Column(Integer, nullable=False, default=0)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )

    user = relationship("User", foreign_keys=[user_id])

    __table_args__ = (
        Index("ix_search_query_log_normalized_created", "normalized_query", "created_at"),
        Index("ix_search_query_log_zero_results", "normalized_query", postgresql_where=Column("result_count") == 0),
    )


class SearchClickLog(Base, TimestampMixin):
    """One row per result-click on the site search results page.

    Used to compute per-(query, result) CTR for re-ranking.
    """

    __tablename__ = "search_click_log"

    id = Column(Integer, primary_key=True, index=True)
    normalized_query = Column(String(500), nullable=False, index=True)
    result_id = Column(String(120), nullable=False)
    entity_type = Column(String(40), nullable=False, index=True)
    position = Column(Integer, nullable=False, default=0)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )

    user = relationship("User", foreign_keys=[user_id])

    __table_args__ = (
        Index("ix_search_click_log_query_result", "normalized_query", "result_id"),
    )
