# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
from __future__ import annotations

from app.core.logging import get_logger

from .ollama_extractor import extract_titles
from .rss_feeds import FEEDS, fetch_feed

logger = get_logger(__name__)


async def collect_new_posts(seen_urls: set[str], feeds=FEEDS) -> list[dict]:
    """For each feed, fetch posts, skip already-seen URLs, and Ollama-extract titles from the rest.
    Returns [{'url','outlet','title','extracted': [{'title','author'}]}] for posts with >=1 extracted title."""
    out: list[dict] = []
    for outlet, url in feeds:
        try:
            posts = await fetch_feed(url)
        except Exception as e:  # noqa: BLE001 -- one feed down must not abort the rest
            logger.error(f"Feed {outlet} failed: {e}")
            continue
        for post in posts:
            if post["url"] in seen_urls:
                continue
            try:
                extracted = await extract_titles(post["body"])
            except Exception as e:  # noqa: BLE001 -- one post extraction failure must not abort
                logger.error(f"Extraction failed for {post['url']}: {e}")
                continue
            if not extracted:
                continue
            out.append({"url": post["url"], "outlet": outlet, "title": post["title"], "extracted": extracted})
    return out
