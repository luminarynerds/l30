# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
L30 docs ingestion pipeline.

Walks the docs directory, chunks each markdown file, embeds new/changed
chunks, and upserts them into Postgres.

Idempotent: re-running only re-embeds chunks whose content hash has changed.
Chunks belonging to deleted files are removed.

Adapted for SQLAlchemy async sessions (L30 backend pattern).
"""

from __future__ import annotations

import logging
import os
from pathlib import Path

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from .chunker import Chunk, chunk_markdown
from .embedder import embed

logger = logging.getLogger(__name__)

DOCS_DIR = Path(os.environ.get("L30_DOCS_DIR", "docs"))


async def get_existing_hashes(db: AsyncSession) -> dict[tuple[str, int], str]:
    """Map (source_path, chunk_index) -> content_hash for everything in the table."""
    result = await db.execute(
        text("SELECT source_path, chunk_index, content_hash FROM doc_chunks")
    )
    return {(sp, ci): h for sp, ci, h in result.fetchall()}


async def upsert_chunk(db: AsyncSession, chunk: Chunk, embedding: list[float]) -> None:
    md = chunk.metadata
    await db.execute(
        text("""
            INSERT INTO doc_chunks (
                source_path, chunk_index, content, content_hash,
                title, doc_type, l30_version_min, l30_version_max,
                tags, heading_path, embedding
            )
            VALUES (
                :source_path, :chunk_index, :content, :content_hash,
                :title, :doc_type, :version_min, :version_max,
                :tags, :heading_path, :embedding
            )
            ON CONFLICT (source_path, chunk_index) DO UPDATE SET
                content = EXCLUDED.content,
                content_hash = EXCLUDED.content_hash,
                title = EXCLUDED.title,
                doc_type = EXCLUDED.doc_type,
                l30_version_min = EXCLUDED.l30_version_min,
                l30_version_max = EXCLUDED.l30_version_max,
                tags = EXCLUDED.tags,
                heading_path = EXCLUDED.heading_path,
                embedding = EXCLUDED.embedding,
                updated_at = NOW()
        """),
        {
            "source_path": md.get("source_path"),
            "chunk_index": chunk.chunk_index,
            "content": chunk.content,
            "content_hash": chunk.content_hash,
            "title": md.get("title"),
            "doc_type": md.get("doc_type"),
            "version_min": _str_or_none(md.get("l30_version_min")),
            "version_max": _str_or_none(md.get("l30_version_max")),
            "tags": list(md.get("tags") or []),
            "heading_path": chunk.heading_path,
            "embedding": str(embedding),
        },
    )


def _str_or_none(v) -> str | None:
    if v is None:
        return None
    return str(v)


async def delete_stale_chunks(
    db: AsyncSession, source_path: str, current_indices: set[int]
) -> int:
    """Remove chunks for this source that no longer exist after re-chunking."""
    if not current_indices:
        result = await db.execute(
            text("DELETE FROM doc_chunks WHERE source_path = :sp"),
            {"sp": source_path},
        )
    else:
        result = await db.execute(
            text(
                "DELETE FROM doc_chunks WHERE source_path = :sp "
                "AND chunk_index <> ALL(:indices)"
            ),
            {"sp": source_path, "indices": list(current_indices)},
        )
    return result.rowcount


async def delete_removed_files(db: AsyncSession, seen_paths: set[str]) -> int:
    """Remove chunks for source files that have been deleted from the docs tree."""
    result = await db.execute(
        text("SELECT DISTINCT source_path FROM doc_chunks")
    )
    existing_paths = {row[0] for row in result.fetchall()}
    removed = existing_paths - seen_paths
    if not removed:
        return 0
    result = await db.execute(
        text("DELETE FROM doc_chunks WHERE source_path = ANY(:paths)"),
        {"paths": list(removed)},
    )
    return result.rowcount


async def ingest(db: AsyncSession, docs_dir: Path | None = None) -> dict[str, int]:
    """
    Run the full ingestion pipeline.

    Returns a dict with counts: new, changed, unchanged, pruned.
    """
    docs_dir = docs_dir or DOCS_DIR
    if not docs_dir.exists():
        raise FileNotFoundError(f"Docs directory not found: {docs_dir}")

    new_count = changed_count = unchanged_count = pruned_count = 0

    existing = await get_existing_hashes(db)
    seen_paths: set[str] = set()

    for md_path in sorted(docs_dir.rglob("*.md")):
        chunks = chunk_markdown(md_path, base_path=docs_dir)
        relative = str(md_path.relative_to(docs_dir))
        seen_paths.add(relative)

        current_indices: set[int] = set()
        for chunk in chunks:
            current_indices.add(chunk.chunk_index)
            key = (relative, chunk.chunk_index)

            if existing.get(key) == chunk.content_hash:
                unchanged_count += 1
                continue

            # New or changed: embed and upsert.
            embedding = embed(chunk.content)
            await upsert_chunk(db, chunk, embedding)

            if key in existing:
                changed_count += 1
            else:
                new_count += 1

        # Drop any chunks for this file that no longer exist after re-chunking.
        pruned_count += await delete_stale_chunks(db, relative, current_indices)

    # Drop chunks for files that were deleted from the docs tree.
    pruned_count += await delete_removed_files(db, seen_paths)

    stats = {
        "new": new_count,
        "changed": changed_count,
        "unchanged": unchanged_count,
        "pruned": pruned_count,
    }
    logger.info("Ingestion complete: %s", stats)
    return stats
