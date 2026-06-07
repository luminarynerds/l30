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
