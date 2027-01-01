# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Pick one matching record per title before applying search limits."""

from sqlalchemy import func, select
from sqlalchemy.sql import Select


def group_matching_titles(query: Select, *, model, author, available) -> Select:
    # Match the unified search key. Missing ISBNs use normalized title and author.
    key = func.coalesce(
        func.nullif(func.lower(func.trim(model.isbn)), ""),
        func.lower(func.trim(model.title) + ":" + func.trim(func.coalesce(author, ""))),
    )
    # Rank *within* the filtered results, so a better copy outside the
    # requested branch, format or audience cannot hide a matching title.
    ranked = query.with_only_columns(
        model.id.label("record_id"),
        func.row_number()
        .over(
            partition_by=key,
            order_by=(available.desc(), model.id),
        )
        .label("position"),
    ).subquery()
    selected = select(ranked.c.record_id).where(ranked.c.position == 1)
    return query.where(model.id.in_(selected))
