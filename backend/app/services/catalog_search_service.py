"""
Service layer for advanced catalog search operations.

Provides flexible search functionality with support for:
- Multi-field search (title, author, subject, ISBN, publisher)
- Boolean operators (AND, OR)
- Exclusion filters (NOT)
- Type, status, year range, and location filters
- SQL injection protection
- Case-insensitive matching
"""

import logging
from typing import Optional

from sqlalchemy import and_, func, not_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.catalog import CatalogItem, ItemStatus, ItemType

logger = logging.getLogger(__name__)


class CatalogSearchService:
    """Service for advanced catalog search operations."""

    def _escape_like_value(self, value: str) -> str:
        """
        Escape SQL ILIKE special characters to prevent injection.

        Args:
            value: The raw search value

        Returns:
            Escaped value safe for ILIKE queries
        """
        if not value:
            return value
        # Escape backslashes first, then wildcards
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")

    def _normalize_isbn(self, isbn: str) -> str:
        """
        Normalize ISBN by removing hyphens and spaces.

        Args:
            isbn: The ISBN string (may contain hyphens/spaces)

        Returns:
            Normalized ISBN without hyphens or spaces
        """
        if not isbn:
            return isbn
        return isbn.replace("-", "").replace(" ", "")

    async def advanced_search(
        self,
        db: AsyncSession,
        title: Optional[str] = None,
        author: Optional[str] = None,
        subject: Optional[str] = None,
        isbn: Optional[str] = None,
        publisher: Optional[str] = None,
        operator: str = "AND",
        exclude_subject: Optional[str] = None,
        item_type: Optional[ItemType] = None,
        status: Optional[ItemStatus] = None,
        year_min: Optional[int] = None,
        year_max: Optional[int] = None,
        location: Optional[str] = None,
        page: int = 1,
        per_page: int = 20,
    ) -> list[CatalogItem]:
        """
        Perform an advanced search on the catalog with multiple criteria.

        Args:
            db: Database session
            title: Search term for title field
            author: Search term for author field
            subject: Search term for subjects field
            isbn: Search term for ISBN field
            publisher: Search term for publisher field
            operator: Boolean operator for combining search fields ("AND" or "OR")
            exclude_subject: Subject term to exclude from results
            item_type: Filter by item type
            status: Filter by availability status
            year_min: Minimum publication year
            year_max: Maximum publication year
            location: Filter by location
            page: Page number for pagination
            per_page: Number of results per page

        Returns:
            List of matching CatalogItem objects
        """
        query = select(CatalogItem)

        # Build search conditions
        search_conditions = []

        # Title search
        if title:
            escaped_title = self._escape_like_value(title)
            search_conditions.append(
                CatalogItem.title.ilike(f"%{escaped_title}%")
            )

        # Author search
        if author:
            escaped_author = self._escape_like_value(author)
            search_conditions.append(
                CatalogItem.author.ilike(f"%{escaped_author}%")
            )

        # Subject search
        if subject:
            escaped_subject = self._escape_like_value(subject)
            search_conditions.append(
                CatalogItem.subjects.ilike(f"%{escaped_subject}%")
            )

        # ISBN search (normalize both search term and database values)
        if isbn:
            normalized_isbn = self._normalize_isbn(isbn)
            escaped_isbn = self._escape_like_value(normalized_isbn)
            # Search for ISBN with or without hyphens
            search_conditions.append(
                or_(
                    CatalogItem.isbn.ilike(f"%{escaped_isbn}%"),
                    func.replace(func.replace(CatalogItem.isbn, "-", ""), " ", "").ilike(
                        f"%{escaped_isbn}%"
                    ),
                )
            )

        # Publisher search
        if publisher:
            escaped_publisher = self._escape_like_value(publisher)
            search_conditions.append(
                CatalogItem.publisher.ilike(f"%{escaped_publisher}%")
            )

        # Combine search conditions with operator
        if search_conditions:
            if operator.upper() == "OR":
                combined_search = or_(*search_conditions)
            else:  # Default to AND
                combined_search = and_(*search_conditions)
            query = query.where(combined_search)

        # Apply exclusion filter
        if exclude_subject:
            escaped_exclude = self._escape_like_value(exclude_subject)
            query = query.where(
                not_(CatalogItem.subjects.ilike(f"%{escaped_exclude}%"))
            )

        # Apply type filter
        if item_type:
            query = query.where(CatalogItem.item_type == item_type)

        # Apply status filter
        if status:
            query = query.where(CatalogItem.status == status)

        # Apply publication year range filters
        if year_min is not None:
            query = query.where(CatalogItem.publication_year >= year_min)
        if year_max is not None:
            query = query.where(CatalogItem.publication_year <= year_max)

        # Apply location filter
        if location:
            escaped_location = self._escape_like_value(location)
            query = query.where(
                CatalogItem.location.ilike(f"%{escaped_location}%")
            )

        # Apply pagination
        offset = (page - 1) * per_page
        query = query.offset(offset).limit(per_page).order_by(CatalogItem.title)

        # Execute query
        result = await db.execute(query)
        return list(result.scalars().all())

    async def advanced_search_with_count(
        self,
        db: AsyncSession,
        title: Optional[str] = None,
        author: Optional[str] = None,
        subject: Optional[str] = None,
        isbn: Optional[str] = None,
        publisher: Optional[str] = None,
        operator: str = "AND",
        exclude_subject: Optional[str] = None,
        item_type: Optional[ItemType] = None,
        status: Optional[ItemStatus] = None,
        year_min: Optional[int] = None,
        year_max: Optional[int] = None,
        location: Optional[str] = None,
        page: int = 1,
        per_page: int = 20,
    ) -> tuple[list[CatalogItem], int]:
        """
        Perform an advanced search with total count for pagination.

        Returns:
            Tuple of (list of items, total count)
        """
        # Build base query conditions
        conditions = []

        # Build search conditions
        search_conditions = []

        if title:
            escaped_title = self._escape_like_value(title)
            search_conditions.append(
                CatalogItem.title.ilike(f"%{escaped_title}%")
            )

        if author:
            escaped_author = self._escape_like_value(author)
            search_conditions.append(
                CatalogItem.author.ilike(f"%{escaped_author}%")
            )

        if subject:
            escaped_subject = self._escape_like_value(subject)
            search_conditions.append(
                CatalogItem.subjects.ilike(f"%{escaped_subject}%")
            )

        if isbn:
            normalized_isbn = self._normalize_isbn(isbn)
            escaped_isbn = self._escape_like_value(normalized_isbn)
            search_conditions.append(
                or_(
                    CatalogItem.isbn.ilike(f"%{escaped_isbn}%"),
                    func.replace(func.replace(CatalogItem.isbn, "-", ""), " ", "").ilike(
                        f"%{escaped_isbn}%"
                    ),
                )
            )

        if publisher:
            escaped_publisher = self._escape_like_value(publisher)
            search_conditions.append(
                CatalogItem.publisher.ilike(f"%{escaped_publisher}%")
            )

        # Combine search conditions
        if search_conditions:
            if operator.upper() == "OR":
                conditions.append(or_(*search_conditions))
            else:
                conditions.append(and_(*search_conditions))

        # Exclusion filter
        if exclude_subject:
            escaped_exclude = self._escape_like_value(exclude_subject)
            conditions.append(
                not_(CatalogItem.subjects.ilike(f"%{escaped_exclude}%"))
            )

        # Type filter
        if item_type:
            conditions.append(CatalogItem.item_type == item_type)

        # Status filter
        if status:
            conditions.append(CatalogItem.status == status)

        # Year range filters
        if year_min is not None:
            conditions.append(CatalogItem.publication_year >= year_min)
        if year_max is not None:
            conditions.append(CatalogItem.publication_year <= year_max)

        # Location filter
        if location:
            escaped_location = self._escape_like_value(location)
            conditions.append(
                CatalogItem.location.ilike(f"%{escaped_location}%")
            )

        # Build base query with conditions
        where_clause = and_(*conditions) if conditions else True

        # Count query
        count_query = select(func.count(CatalogItem.id)).where(where_clause)
        count_result = await db.execute(count_query)
        total = count_result.scalar() or 0

        # Items query with pagination
        items_query = (
            select(CatalogItem)
            .where(where_clause)
            .offset((page - 1) * per_page)
            .limit(per_page)
            .order_by(CatalogItem.title)
        )

        result = await db.execute(items_query)
        items = list(result.scalars().all())

        return items, total


# Singleton instance for convenience
catalog_search_service = CatalogSearchService()
