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

from sqlalchemy import and_, desc, func, not_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.catalog import CatalogingStatus, CatalogItem, ItemStatus, ItemType
from ..schemas.catalog import FacetValue, SearchFacets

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
            # Normalize ISBN by removing hyphens and spaces
            normalized_isbn = isbn.replace("-", "").replace(" ", "") if isbn else isbn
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
            # Normalize ISBN by removing hyphens and spaces
            normalized_isbn = isbn.replace("-", "").replace(" ", "") if isbn else isbn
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

    async def _compute_facets(self, db: AsyncSession, base_query) -> SearchFacets:
        """
        Compute facet counts for the given base query.

        Runs GROUP BY counts for each facet dimension (item_type, status,
        publication_year, location) against the filtered result set.

        Args:
            db: Database session
            base_query: The base query with all filters applied (before pagination)

        Returns:
            SearchFacets with counts for each dimension
        """
        # Extract the where clause from the base query to apply to facet queries
        base_subquery = base_query.with_only_columns(CatalogItem.id).subquery()

        # Item type facet
        item_type_query = (
            select(CatalogItem.item_type, func.count(CatalogItem.id))
            .where(CatalogItem.id.in_(select(base_subquery.c.id)))
            .group_by(CatalogItem.item_type)
            .order_by(func.count(CatalogItem.id).desc())
        )
        item_type_result = await db.execute(item_type_query)
        item_type_facets = [
            FacetValue(value=row[0].value if hasattr(row[0], 'value') else str(row[0]), count=row[1])
            for row in item_type_result.all()
        ]

        # Status facet
        status_query = (
            select(CatalogItem.status, func.count(CatalogItem.id))
            .where(CatalogItem.id.in_(select(base_subquery.c.id)))
            .group_by(CatalogItem.status)
            .order_by(func.count(CatalogItem.id).desc())
        )
        status_result = await db.execute(status_query)
        status_facets = [
            FacetValue(value=row[0].value if hasattr(row[0], 'value') else str(row[0]), count=row[1])
            for row in status_result.all()
        ]

        # Publication year facet (only non-null, order by year desc, top 20)
        year_query = (
            select(CatalogItem.publication_year, func.count(CatalogItem.id))
            .where(
                CatalogItem.id.in_(select(base_subquery.c.id)),
                CatalogItem.publication_year.isnot(None),
            )
            .group_by(CatalogItem.publication_year)
            .order_by(desc(CatalogItem.publication_year))
            .limit(20)
        )
        year_result = await db.execute(year_query)
        year_facets = [
            FacetValue(value=str(row[0]), count=row[1])
            for row in year_result.all()
        ]

        # Location facet (only non-null)
        location_query = (
            select(CatalogItem.location, func.count(CatalogItem.id))
            .where(
                CatalogItem.id.in_(select(base_subquery.c.id)),
                CatalogItem.location.isnot(None),
            )
            .group_by(CatalogItem.location)
            .order_by(func.count(CatalogItem.id).desc())
        )
        location_result = await db.execute(location_query)
        location_facets = [
            FacetValue(value=row[0], count=row[1])
            for row in location_result.all()
        ]

        return SearchFacets(
            item_type=item_type_facets,
            status=status_facets,
            publication_year=year_facets,
            location=location_facets,
        )

    async def get_suggestions(
        self,
        db: AsyncSession,
        query: str,
        limit: int = 10,
    ) -> list:
        """
        Get autocomplete suggestions for titles and authors.

        Queries cataloged items for titles and distinct authors matching
        the given prefix. Returns titles first, then authors, capped at limit.

        Args:
            db: Database session
            query: The search prefix to match against
            limit: Maximum number of suggestions to return

        Returns:
            List of dicts with keys: text, type, item_id
        """
        escaped_query = self._escape_like_value(query)
        pattern = f"{escaped_query}%"

        suggestions = []

        # Query titles matching the prefix (only cataloged items visible to patrons)
        title_query = (
            select(CatalogItem.id, CatalogItem.title)
            .where(
                CatalogItem.cataloging_status == CatalogingStatus.CATALOGED,
                CatalogItem.title.ilike(pattern),
            )
            .order_by(CatalogItem.title)
            .limit(limit)
        )
        title_result = await db.execute(title_query)
        title_rows = title_result.all()

        for row in title_rows:
            suggestions.append({
                "text": row.title,
                "type": "title",
                "item_id": row.id,
            })

        # Query distinct authors matching the prefix (only from cataloged items)
        remaining = limit - len(suggestions)
        if remaining > 0:
            author_query = (
                select(func.distinct(CatalogItem.author))
                .where(
                    CatalogItem.cataloging_status == CatalogingStatus.CATALOGED,
                    CatalogItem.author.ilike(pattern),
                    CatalogItem.author.isnot(None),
                )
                .order_by(CatalogItem.author)
                .limit(remaining)
            )
            author_result = await db.execute(author_query)
            author_rows = author_result.scalars().all()

            for author_name in author_rows:
                suggestions.append({
                    "text": author_name,
                    "type": "author",
                    "item_id": None,
                })

        return suggestions


# Singleton instance for convenience
catalog_search_service = CatalogSearchService()
