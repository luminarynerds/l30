# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Patron Query Builder

Extracts the common patron filtering, sorting, and search query logic from
staff/main.py into reusable helper functions.

Handles:
- Text search (name, email, library card)
- Active status filter
- Membership date range filter
- Fines balance range filter
- Checkout count threshold filter
- Overdue items filter
- Multi-field sorting with direction
"""
from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models.circulation import Checkout, CheckoutStatus, Hold, HoldStatus
from ..models.fine import Fine, FineStatus
from ..models.user import User, UserRole


class PatronQueryBuilder:
    """
    Builds SQLAlchemy queries for patron listing with advanced filters.

    Usage:
        builder = PatronQueryBuilder()
        builder.search("john")
        builder.filter_active(True)
        builder.sort_by("name", "asc")
        query, count_query = builder.build()
    """

    def __init__(self):
        self._base_filter = User.role == UserRole.PATRON
        self._filters: list = []
        self._joins: list = []
        self._count_joins: list = []
        self._order_clauses: list = []
        # Track subqueries to avoid duplicate joins
        self._fines_subquery = None
        self._checkout_subquery = None

    def search(self, search_term: str | None) -> "PatronQueryBuilder":
        """Apply text search filter on name, email, or library card."""
        if search_term:
            safe_term = search_term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
            self._filters.append(
                or_(
                    User.first_name.ilike(f"%{safe_term}%"),
                    User.last_name.ilike(f"%{safe_term}%"),
                    User.email.ilike(f"%{safe_term}%"),
                    User.library_card.ilike(f"%{safe_term}%"),
                )
            )
        return self

    def filter_active(self, is_active: bool | None) -> "PatronQueryBuilder":
        """Filter by active status."""
        if is_active is not None:
            self._filters.append(User.is_active == is_active)
        return self

    def filter_member_since(
        self,
        from_date: date | None = None,
        to_date: date | None = None,
    ) -> "PatronQueryBuilder":
        """Filter by membership date range."""
        if from_date:
            self._filters.append(
                User.created_at >= datetime.combine(from_date, datetime.min.time())
            )
        if to_date:
            self._filters.append(
                User.created_at <= datetime.combine(to_date, datetime.max.time())
            )
        return self

    def _ensure_fines_subquery(self):
        """Lazily create and return the fines balance subquery."""
        if self._fines_subquery is None:
            self._fines_subquery = (
                select(
                    Fine.user_id,
                    func.coalesce(
                        func.sum(Fine.amount - Fine.amount_paid),
                        Decimal("0.00"),
                    ).label("fines_balance"),
                )
                .where(Fine.status.in_([FineStatus.unpaid, FineStatus.partial]))
                .group_by(Fine.user_id)
                .subquery()
            )
        return self._fines_subquery

    def filter_fines_range(
        self,
        fines_min: float | None = None,
        fines_max: float | None = None,
    ) -> "PatronQueryBuilder":
        """Filter by fines balance range."""
        if fines_min is None and fines_max is None:
            return self

        sq = self._ensure_fines_subquery()
        self._joins.append((sq, User.id == sq.c.user_id))
        fines_col = func.coalesce(sq.c.fines_balance, Decimal("0.00"))

        if fines_min is not None:
            self._filters.append(fines_col >= Decimal(str(fines_min)))
        if fines_max is not None:
            self._filters.append(fines_col <= Decimal(str(fines_max)))
        return self

    def _ensure_checkout_subquery(self):
        """Lazily create and return the checkout count subquery."""
        if self._checkout_subquery is None:
            self._checkout_subquery = (
                select(
                    Checkout.user_id,
                    func.count(Checkout.id).label("total_checkouts"),
                )
                .group_by(Checkout.user_id)
                .subquery()
            )
        return self._checkout_subquery

    def filter_checkout_count(
        self,
        checkout_count_min: int | None = None,
    ) -> "PatronQueryBuilder":
        """Filter by minimum total checkout count."""
        if checkout_count_min is None:
            return self

        sq = self._ensure_checkout_subquery()
        self._joins.append((sq, User.id == sq.c.user_id))
        self._filters.append(
            func.coalesce(sq.c.total_checkouts, 0) >= checkout_count_min
        )
        return self

    def filter_overdue(self, overdue_filter: str | None) -> "PatronQueryBuilder":
        """Filter by overdue items status. Accepts 'all', 'has_overdue', 'no_overdue'."""
        if not overdue_filter or overdue_filter == "all":
            return self

        overdue_sq = (
            select(Checkout.user_id)
            .where(
                and_(
                    Checkout.status == CheckoutStatus.overdue,
                    Checkout.returned_at.is_(None),
                )
            )
            .distinct()
            .subquery()
        )

        if overdue_filter == "has_overdue":
            self._filters.append(
                User.id.in_(select(overdue_sq.c.user_id))
            )
        elif overdue_filter == "no_overdue":
            self._filters.append(
                User.id.notin_(select(overdue_sq.c.user_id))
            )
        return self

    def sort_by(
        self,
        sort_field: str = "name",
        direction: str = "asc",
    ) -> "PatronQueryBuilder":
        """
        Apply sorting. Supported fields: name, member_date, fines_balance, checkout_count.
        """
        if sort_field == "name":
            if direction == "asc":
                self._order_clauses = [User.last_name.asc(), User.first_name.asc()]
            else:
                self._order_clauses = [User.last_name.desc(), User.first_name.desc()]

        elif sort_field == "member_date":
            col = User.created_at
            self._order_clauses = [col.asc() if direction == "asc" else col.desc()]

        elif sort_field == "fines_balance":
            sq = self._ensure_fines_subquery()
            # Only add join if not already added by filter_fines_range
            if not any(j[0] is sq for j in self._joins):
                self._joins.append((sq, User.id == sq.c.user_id))
            fines_col = func.coalesce(sq.c.fines_balance, Decimal("0.00"))
            self._order_clauses = [
                fines_col.asc() if direction == "asc" else fines_col.desc()
            ]

        elif sort_field == "checkout_count":
            sq = self._ensure_checkout_subquery()
            if not any(j[0] is sq for j in self._joins):
                self._joins.append((sq, User.id == sq.c.user_id))
            checkout_col = func.coalesce(sq.c.total_checkouts, 0)
            self._order_clauses = [
                checkout_col.asc() if direction == "asc" else checkout_col.desc()
            ]

        return self

    def build(self):
        """
        Build and return (query, count_query) tuple.

        The query selects User objects with all joins/filters/sorting applied.
        The count_query returns the total matching count.
        """
        query = select(User).where(self._base_filter)
        count_query = select(func.count(User.id)).where(self._base_filter)

        # Apply outer joins
        for subquery, condition in self._joins:
            query = query.outerjoin(subquery, condition)
            count_query = count_query.outerjoin(subquery, condition)

        # Apply filters
        for f in self._filters:
            query = query.where(f)
            count_query = count_query.where(f)

        # Apply sorting
        for clause in self._order_clauses:
            query = query.order_by(clause)

        return query, count_query
