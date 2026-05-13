# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Canonical branch-label resolver.

Maps the free-text branch labels still present in legacy `branch_location`
VARCHAR columns to the integer `branches.id` introduced by Phase 1 of the
DB brittleness reduction. The source of truth for the canonical map lives
in backend/migrations/backfill_branch_id_phase2.sql; mirror new entries
there.

Used by Phase 3 adapters and service rewrites that need to accept either
a branch_id (canonical) or a branch_location (legacy) and normalize to
branch_id for filters / writes.

See: docs/specs/2026-05-13-db-brittleness-reduction-spec.md (Item 1).
"""

from typing import Optional


# Canonical map. Keep in sync with backfill_branch_id_phase2.sql.
_BRANCH_LABEL_MAP: dict[str, int] = {
    "Main": 7,
    "Main Branch": 7,
    "Main Library": 7,
    "Main Circulation Desk": 7,
    "Elmdale": 8,
    "Elmdale Branch": 8,
    "Community Annex": 9,
    "Annex": 9,
    "Bookmobile": 10,
}


def label_to_branch_id(label: Optional[str]) -> Optional[int]:
    """Resolve a free-text branch label to a branches.id, or None if unmapped."""
    if not label:
        return None
    label = label.strip()
    if not label:
        return None
    if label in _BRANCH_LABEL_MAP:
        return _BRANCH_LABEL_MAP[label]
    # Compound shelving labels like 'Main - Tech', 'Main - Children'.
    if label.startswith("Main - "):
        return 7
    if label.startswith("Elmdale"):
        return 8
    if label.startswith("Community Annex") or label.startswith("Annex "):
        return 9
    return None


# Canonical labels per id (reverse lookup). Prefers the longer form
# ('Main Branch' over 'Main') so generated rows carry the full name
# returned by the branches.name column.
_BRANCH_CANONICAL_LABEL: dict[int, str] = {
    7: "Main Branch",
    8: "Elmdale Branch",
    9: "Community Annex",
    10: "Bookmobile",
}


def branch_id_to_label(branch_id: Optional[int]) -> Optional[str]:
    """Resolve a branches.id to its canonical full name, or None if unknown.

    Used by writers that accept a branch_id and want to persist both
    columns (branch_id + branch_location) for back-compat with the
    legacy VARCHAR readers that Phase 4 will eventually drop.
    """
    if branch_id is None:
        return None
    return _BRANCH_CANONICAL_LABEL.get(branch_id)

