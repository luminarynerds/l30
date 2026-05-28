# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from __future__ import annotations

from app.core.logging import get_logger
from datetime import datetime, timezone

logger = get_logger(__name__)

CURRENT_YEAR = datetime.now(timezone.utc).year


def generate_marca(
    pen_name: str,
    oaid: str,
    genres: list[str] | None = None,
    website_url: str | None = None,
    goodreads_url: str | None = None,
    amazon_author_url: str | None = None,
) -> dict:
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
    updated = dict(marca)

    existing_400 = updated.get("400", [])
    if isinstance(existing_400, dict):
        existing_400 = [existing_400]
    existing_400 = list(existing_400)
    existing_400.append({"a": old_name})
    updated["400"] = existing_400

    updated["100"] = {"a": new_name}

    return updated
