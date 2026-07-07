# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from __future__ import annotations

import json
import os

import httpx

from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger(__name__)

_TIMEOUT = 120.0
_SYSTEM = (
    "You extract forthcoming/anticipated BOOK titles from an article. "
    "Return ONLY JSON of the form {\"books\": [{\"title\": str, \"author\": str}]}. "
    "Include only actual book titles the article presents as upcoming/anticipated; "
    "omit the article's own headline, section names, and commentary."
)

# Test seam: pytest injects an httpx.MockTransport here; None in prod.
_transport_for_tests: httpx.AsyncBaseTransport | None = None

_ANNOUNCE_SYSTEM = (
    "You classify one social media post about books. Decide whether the POSTER is announcing "
    "their own newly released or upcoming book (not a review, reading update, or promo of "
    "someone else's book). Return ONLY JSON of the form "
    '{"is_announcement": bool, "title": str, "author": str}. '
    "title = the announced book title; author = the author name as stated in the post, else empty string."
)

_ITCH_SYSTEM = (
    "You classify one itch.io storefront listing. Decide whether it is a prose BOOK someone reads "
    "(novel, novella, story collection, narrative zine, nonfiction book) rather than a game, game "
    "asset, software, or tabletop rules product. Return ONLY JSON of the form "
    '{"is_book": bool, "title": str, "author": str}. '
    "title = the book title without any 'by <name>' suffix; author = creator name if present, else empty string."
)


async def extract_titles(post_text: str) -> list[dict]:
    """Run an editorial post body through Ollama and return [{'title','author'}]. Best-effort: [] on any failure."""
    settings = get_settings()
    base_url = settings.ollama_base_url.rstrip("/")
    model = os.environ.get("OLLAMA_MODEL", "llama3.2")
    body = {
        "model": model,
        "messages": [
            {"role": "system", "content": _SYSTEM},
            {"role": "user", "content": post_text[:12000]},
        ],
        "stream": False,
        "format": "json",
        "options": {"temperature": 0},
    }
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            resp = await client.post(f"{base_url}/api/chat", json=body)
            resp.raise_for_status()
            content = resp.json().get("message", {}).get("content", "")
    except httpx.HTTPError as e:
        logger.error(f"Ollama extraction request failed: {e}")
        return []
    try:
        data = json.loads(content)
    except (json.JSONDecodeError, TypeError):
        logger.error("Ollama extraction returned non-JSON")
        return []
    out: list[dict] = []
    for b in data.get("books", []):
        title = (b.get("title") or "").strip()
        if not title:
            continue
        out.append({"title": title, "author": (b.get("author") or "").strip()})
    return out


async def _chat_json(system: str, user_text: str) -> dict | None:
    """POST one chat to Ollama with format:json; parsed dict or None. Mirrors extract_titles."""
    settings = get_settings()
    base_url = settings.ollama_base_url.rstrip("/")
    model = os.environ.get("OLLAMA_MODEL", "llama3.2")
    body = {
        "model": model,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user_text[:12000]},
        ],
        "stream": False,
        "format": "json",
        "options": {"temperature": 0},
    }
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT, transport=_transport_for_tests) as client:
            resp = await client.post(f"{base_url}/api/chat", json=body)
            resp.raise_for_status()
            content = resp.json().get("message", {}).get("content", "")
    except httpx.HTTPError as e:
        logger.error(f"Ollama extraction request failed: {e}")
        return None
    try:
        return json.loads(content)
    except (json.JSONDecodeError, TypeError):
        logger.error("Ollama extraction returned non-JSON")
        return None


async def extract_announcement(post_text: str) -> dict | None:
    """Classify a social post; return {'title','author'} if it announces the poster's own new book."""
    data = await _chat_json(_ANNOUNCE_SYSTEM, post_text)
    if not data or not data.get("is_announcement"):
        return None
    title = (data.get("title") or "").strip()
    if not title:
        return None
    return {"title": title, "author": (data.get("author") or "").strip()}


async def extract_itch_book(item_text: str) -> dict | None:
    """Classify an itch.io listing; return {'title','author'} if it is a prose book."""
    data = await _chat_json(_ITCH_SYSTEM, item_text)
    if not data or not data.get("is_book"):
        return None
    title = (data.get("title") or "").strip()
    if not title:
        return None
    return {"title": title, "author": (data.get("author") or "").strip()}
