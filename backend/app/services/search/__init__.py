"""PostgreSQL-native search service package.

Provides full-text search using tsvector/tsquery with GIN indexes,
trigram similarity for fuzzy matching, and hybrid integration with
pgvector semantic search.
"""

from .search_service import PostgresSearchService, get_search_service

__all__ = ["PostgresSearchService", "get_search_service"]
