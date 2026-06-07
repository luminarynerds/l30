#!/usr/bin/env python3
# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
One-off: repoint the 4 public staff-picks lists at REAL, cover-bearing catalog
items so /picks shelves actually show covers.

The lists were seeded entirely with fabricated Little Schitt Creek titles that
have no real covers. The catalog also holds plenty of REAL books (Large Print
bestsellers, public-domain classics, real YA). For each list we pull a themed
candidate pool, resolve a real cover by title+author via Open Library (guarded
by author-surname + normalized-title so fakes can't sneak a wrong cover in),
backfill that item's cover_url, and repoint the list's existing rows at the
resolved real items (1:1 by display_order). Staff notes are replaced with a
short, theme-generic line for Sam to overwrite in his own voice.

Dry-run by default. Pass --apply to write (backs up current rows first).

    docker exec l30-backend python scripts/repoint_picks_lists.py
    docker exec l30-backend python scripts/repoint_picks_lists.py --apply
"""
import sys, os, re, json, asyncio, logging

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

# Per list: candidate catalog query (real-leaning pool) + a safe generic note.
LISTS = {
    1: {  # Sam's Summer Picks  -> Large Print adult bestsellers (real)
        "note": "A staff summer favorite.",
        "candidates": "SELECT id,title,author FROM catalog_items "
                      "WHERE item_type='book' AND call_number ILIKE '%LP' ORDER BY id",
    },
    2: {  # Children's Favorites -> public-domain children's classics (real)
        "note": "A staff favorite for young readers.",
        "candidates": "SELECT id,title,author FROM catalog_items "
                      "WHERE id IN (233,246,253,263,267,293,479,876) ORDER BY id",
    },
    3: {  # Teen Must-Reads -> real YA
        "note": "A staff favorite for teen readers.",
        "candidates": "SELECT id,title,author FROM catalog_items "
                      "WHERE item_type='book' AND (subjects ILIKE '%young adult%' "
                      "OR subjects ILIKE '%teen%') AND author NOT ILIKE '%shakespeare%' "
                      "ORDER BY id LIMIT 30",
    },
    4: {  # Sam's Camping Reads -> curated adventure/wilderness classics (real)
        "note": "Great for reading by the campfire.",
        "candidates": "SELECT id,title,author FROM catalog_items "
                      "WHERE id IN (247,524,238,237,303,407,446,428) ORDER BY id",
    },
}


def norm(s):
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


def search_title(title):
    # Strip "(Large Print)" and similar parentheticals for the OL query.
    return re.sub(r"\s*\([^)]*\)\s*$", "", title).strip()


def title_matches(q, got):
    a, b = norm(search_title(q)), norm(got)
    return bool(a and b and (a == b or a in b or b in a))


def author_matches(q_author, got_authors):
    if not q_author:
        return False
    tokens = norm(q_author.split(",")[0]).split()
    if not tokens or len(tokens[-1]) < 3:
        return False
    return tokens[-1] in norm(" ".join(got_authors or [])).split()


async def is_real_image(client, url):
    try:
        r = await client.get(url, follow_redirects=True)
    except Exception:
        return False
    return (r.status_code == 200
            and r.headers.get("content-type", "").startswith("image/")
            and len(r.content) > 1500)


async def resolve_cover(client, title, author):
    try:
        r = await client.get(OL_SEARCH, params={
            "title": search_title(title), "author": author or "",
            "fields": "title,author_name,cover_i", "limit": 3})
        docs = r.json().get("docs", []) if r.status_code == 200 else []
    except Exception:
        return None
    for d in docs:
        cid = d.get("cover_i")
        if (cid and title_matches(title, d.get("title", ""))
                and (not author or author_matches(author, d.get("author_name", [])))):
            url = f"{OL_COVER_ID}/{cid}-M.jpg"
            if await is_real_image(client, url):
                return url
    return None


async def main():
    log.info("=" * 66)
    log.info(f"  repoint staff-picks lists  ({'APPLY' if APPLY else 'DRY-RUN'})")
    log.info("=" * 66)

    async with async_session() as db:
        # Backup current list rows.
        backup = (await db.execute(text(
            "SELECT id, list_id, catalog_item_id, staff_notes, display_order "
            "FROM staff_picks_items ORDER BY list_id, display_order"))).fetchall()
        backup_rows = [dict(r._mapping) for r in backup]
        if APPLY:
            with open("/tmp/repoint_picks_backup.json", "w") as f:
                json.dump(backup_rows, f, indent=2, default=str)
            log.info("  backed up current rows -> /tmp/repoint_picks_backup.json")

        async with httpx.AsyncClient(timeout=12.0, follow_redirects=True,
                headers={"User-Agent": "l30-cover-backfill/1.0 (library demo)"}) as client:
            for list_id, cfg in LISTS.items():
                title_row = (await db.execute(text(
                    "SELECT title FROM staff_picks_lists WHERE id=:i"),
                    {"i": list_id})).first()
                slots = (await db.execute(text(
                    "SELECT id, catalog_item_id, display_order FROM staff_picks_items "
                    "WHERE list_id=:i ORDER BY display_order, id"), {"i": list_id})).fetchall()
                need = len(slots)
                log.info(f"\n=== list {list_id}: {title_row[0]}  ({need} slots) ===")

                candidates = (await db.execute(text(cfg["candidates"]))).fetchall()
                picks = []  # (catalog_item_id, title, cover_url)
                used = set()
                for cid, ctitle, cauthor in candidates:
                    if len(picks) >= need:
                        break
                    if cid in used:
                        continue
                    cover = await resolve_cover(client, ctitle, cauthor)
                    await asyncio.sleep(0.5)
                    if cover:
                        picks.append((cid, ctitle, cover))
                        used.add(cid)
                        log.info(f"  + {ctitle[:46]}")

                if len(picks) < need:
                    log.info(f"  !! only {len(picks)}/{need} real covers resolved; "
                             f"will fill {len(picks)} slot(s) and leave the rest unchanged")

                for slot, (cid, ctitle, cover) in zip(slots, picks):
                    log.info(f"    slot{slot.display_order}: item {slot.catalog_item_id} "
                             f"-> {cid} ({ctitle[:34]})")
                    if APPLY:
                        await db.execute(text(
                            "UPDATE catalog_items SET cover_url=:u WHERE id=:i"),
                            {"u": cover, "i": cid})
                        await db.execute(text(
                            "UPDATE staff_picks_items SET catalog_item_id=:c, staff_notes=:n "
                            "WHERE id=:s"),
                            {"c": cid, "n": cfg["note"], "s": slot.id})

            if APPLY:
                await db.commit()

    log.info("\n" + ("  WRITTEN" if APPLY else "  dry-run, nothing written"))
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
