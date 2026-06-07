#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
One-off: backfill REAL cover images for the items shown on /picks.

The seed data fabricated random 12-digit ISBNs, so the stored
covers.openlibrary.org/b/isbn/<isbn> URLs all resolve to Open Library's
43-byte "no cover" placeholder. The stored ISBNs are garbage, so we ignore
them and re-resolve covers by metadata:

  books/audiobooks/ebooks -> Open Library search.json by title+author,
      guarded by an author-surname + normalized-title match so a fuzzy hit
      on a generic title ("Rust and Ruin") can't attach a wrong book's cover.
  cd/vinyl  -> iTunes album search
  dvd/bluray -> iTunes movie search

Every candidate URL is validated to be a real (>1.5KB) image before writing.
Items with no confident match have cover_url set to NULL so the clean
fallback icon renders instead of a doomed fetch.

Scope = items surfaced on /picks (public staff-picks lists + new arrivals).
Dry-run by default. Pass --apply to write.

    docker exec l30-backend python scripts/backfill_picks_covers.py
    docker exec l30-backend python scripts/backfill_picks_covers.py --apply
"""
import sys, os, re, asyncio, logging

import httpx
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

logging.basicConfig(level=logging.INFO, format="%(message)s")
log = logging.getLogger(__name__)
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("httpcore").setLevel(logging.WARNING)

APPLY = "--apply" in sys.argv

DATABASE_URL = os.environ["DATABASE_URL"]
engine = create_async_engine(DATABASE_URL)
async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

OL_SEARCH = "https://openlibrary.org/search.json"
OL_COVER_ID = "https://covers.openlibrary.org/b/id"
ITUNES_API = "https://itunes.apple.com/search"

PICKS_QUERY = """
    WITH picks AS (
      SELECT spi.catalog_item_id AS id
        FROM staff_picks_items spi
        JOIN staff_picks_lists spl ON spl.id = spi.list_id
        WHERE spl.is_active = true
      UNION
      SELECT id FROM catalog_items
        WHERE cataloged_at >= now() - interval '30 days'
          AND cataloging_status = 'cataloged'
          AND status NOT IN ('withdrawn','lost','missing')
    )
    SELECT ci.id, ci.title, ci.author, ci.artist, ci.item_type, ci.cover_url
    FROM catalog_items ci
    JOIN picks p ON p.id = ci.id
    ORDER BY ci.id
"""


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


def title_matches(q_title: str, got_title: str) -> bool:
    a, b = norm(q_title), norm(got_title)
    if not a or not b:
        return False
    return a == b or a in b or b in a


def author_matches(q_author: str, got_authors: list[str]) -> bool:
    """Require the queried author's surname to appear among the result's authors."""
    if not q_author:
        return False
    # First listed author, last token = surname.
    first = q_author.split(",")[0].strip()
    tokens = norm(first).split()
    if not tokens:
        return False
    surname = tokens[-1]
    if len(surname) < 3:
        return False
    blob = norm(" ".join(got_authors or []))
    return surname in blob.split()


async def is_real_image(client: httpx.AsyncClient, url: str) -> bool:
    """Good only if it returns a decodable image > 1.5KB (OL's missing-cover
    sentinel is 43 bytes / no content-type)."""
    try:
        resp = await client.get(url, follow_redirects=True)
    except Exception:
        return False
    if resp.status_code != 200:
        return False
    if not resp.headers.get("content-type", "").startswith("image/"):
        return False
    return len(resp.content) > 1500


async def find_book_cover(client, title, author) -> str | None:
    if not title:
        return None
    try:
        resp = await client.get(
            OL_SEARCH,
            params={
                "title": title,
                "author": author or "",
                "fields": "title,author_name,cover_i",
                "limit": 3,
            },
        )
        if resp.status_code != 200:
            return None
        docs = resp.json().get("docs", [])
    except Exception:
        return None

    for doc in docs:
        cover_i = doc.get("cover_i")
        if not cover_i:
            continue
        if not title_matches(title, doc.get("title", "")):
            continue
        if author and not author_matches(author, doc.get("author_name", [])):
            continue
        url = f"{OL_COVER_ID}/{cover_i}-M.jpg"
        if await is_real_image(client, url):
            return url
    return None


async def find_itunes_cover(client, term, media, entity) -> str | None:
    try:
        resp = await client.get(
            ITUNES_API,
            params={"term": term, "media": media, "entity": entity, "limit": 1},
        )
        if resp.status_code != 200:
            return None
        results = resp.json().get("results", [])
        if not results:
            return None
        art = results[0].get("artworkUrl100", "")
        if not art:
            return None
        cand = art.replace("100x100bb", "600x600bb")
        if await is_real_image(client, cand):
            return cand
    except Exception:
        return None
    return None


async def main():
    log.info("=" * 64)
    log.info(f"  /picks cover backfill  ({'APPLY' if APPLY else 'DRY-RUN'})")
    log.info("=" * 64)

    async with async_session() as db:
        rows = (await db.execute(text(PICKS_QUERY))).fetchall()
        log.info(f"\n{len(rows)} items in /picks scope\n")

        found = nulled = skipped = 0
        async with httpx.AsyncClient(
            timeout=12.0, follow_redirects=True,
            headers={"User-Agent": "l30-cover-backfill/1.0 (library demo)"},
        ) as client:
            for item_id, title, author, artist, item_type, old in rows:
                cover = None
                looked_up = True

                if item_type in ("book", "audiobook", "ebook"):
                    cover = await find_book_cover(client, title, author)
                elif item_type in ("cd", "vinyl"):
                    cover = await find_itunes_cover(
                        client, f"{artist or author or ''} {title}".strip(),
                        "music", "album")
                elif item_type in ("dvd", "bluray"):
                    cover = await find_itunes_cover(client, title, "movie", "movie")
                else:
                    looked_up = False

                if cover:
                    found += 1
                    log.info(f"  [ ok ] {item_type:9s} {title[:44]}")
                    log.info(f"         -> {cover}")
                    if APPLY:
                        await db.execute(
                            text("UPDATE catalog_items SET cover_url=:u WHERE id=:i"),
                            {"u": cover, "i": item_id})
                else:
                    # No confident match (or unsupported type): null the broken
                    # openlibrary/b/isbn URL so the clean fallback renders.
                    is_broken = old and "openlibrary.org/b/isbn" in old
                    tag = "MISS" if looked_up else "skip"
                    if is_broken:
                        nulled += 1
                        log.info(f"  [{tag}] {item_type:9s} {title[:44]}  -> NULL")
                        if APPLY:
                            await db.execute(
                                text("UPDATE catalog_items SET cover_url=NULL WHERE id=:i"),
                                {"i": item_id})
                    else:
                        skipped += 1
                        log.info(f"  [{tag}] {item_type:9s} {title[:44]}  (left as-is)")

                if looked_up:
                    await asyncio.sleep(0.6)  # be polite to Open Library / iTunes

            if APPLY:
                await db.commit()

    log.info("\n" + "=" * 64)
    log.info(f"  resolved {found}, nulled {nulled}, left {skipped}"
             + ("  (written)" if APPLY else "  (dry-run, nothing written)"))
    log.info("=" * 64)
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
