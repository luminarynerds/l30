# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""MARCA (MARC Author Record) generation and updates.

Spec Section 2.2: Generate structured author identity records stored as JSON.
MARCA fields follow MARC 21 Authority format:
- 100: Authorized name heading
- 024: OAID (Open Author ID)
- 370: Associated place
- 372: Field of activity (genres)
- 400: See-also cross references (name changes)
- 670: Source citation
- 856: External profile links
"""
from __future__ import annotations

import logging
from datetime import datetime, timezone

logger = logging.getLogger(__name__)

CURRENT_YEAR = datetime.now(timezone.utc).year


def generate_marca(
    pen_name: str,
    oaid: str,
    genres: list[str] | None = None,
    website_url: str | None = None,
    goodreads_url: str | None = None,
    amazon_author_url: str | None = None,
) -> dict:
    """
    Generate a new MARCA record for an approved indie author.
    Returns a dict of MARC authority fields ready for JSON storage.
    """
    marca: dict = {
        "100": {"a": pen_name},
        "024": {"a": oaid},
        "670": {"a": f"MetisLib author profile, {CURRENT_YEAR}"},
        "856": [],
    }

    if genres:
        marca["372"] = {"a": "; ".join(genres)}

    links = []
    if website_url:
        links.append({"u": website_url, "z": "Author website"})
    if goodreads_url:
        links.append({"u": goodreads_url, "z": "Goodreads"})
    if amazon_author_url:
        links.append({"u": amazon_author_url, "z": "Amazon Author"})
    marca["856"] = links

    return marca


def update_marca_name(marca: dict, old_name: str, new_name: str) -> dict:
    """
    Update MARCA for a pen name change.
    Spec Section 2.3: old name → 400 cross-reference, new name → 100.
    """
    updated = dict(marca)

    existing_400 = updated.get("400", [])
    if isinstance(existing_400, dict):
        existing_400 = [existing_400]
    existing_400 = list(existing_400)
    existing_400.append({"a": old_name})
    updated["400"] = existing_400

    updated["100"] = {"a": new_name}

    return updated
