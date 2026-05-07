# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Retrieval for the L30 support agent.

Vector similarity search via pgvector, filtered by L30 version compatibility
and optionally by doc_type. Returns chunks ranked by cosine similarity.

Adapted for SQLAlchemy async sessions (L30 backend pattern).
"""

from __future__ import annotations

import logging
from dataclasses import dataclass

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from .embedder import embed

logger = logging.getLogger(__name__)

# Below this score, we consider retrieval too weak to trust.
LOW_CONFIDENCE_THRESHOLD = 0.35


@dataclass
class RetrievedChunk:
    content: str
    title: str | None
    doc_type: str | None
    heading_path: list[str]
    source_path: str
    score: float  # cosine similarity, 0..1, higher = more relevant


async def retrieve(
    db: AsyncSession,
    query: str,
    library_version: str | None = None,
    doc_types: list[str] | None = None,
    top_k: int = 8,
) -> list[RetrievedChunk]:
    """
    Retrieve top_k chunks relevant to the query.

    library_version: filter to chunks compatible with this version (recommended).
    doc_types: if set, only return chunks of these types.
    """
    if not query or not query.strip():
        return []

    query_vec = embed(query)

    where_clauses: list[str] = []
    params: dict = {"qvec": str(query_vec), "limit": top_k}

    if library_version:
        where_clauses.append(
            "(l30_version_min IS NULL OR l30_version_min <= :version)"
        )
        where_clauses.append(
            "(l30_version_max IS NULL OR l30_version_max >= :version)"
        )
        params["version"] = library_version

    if doc_types:
        where_clauses.append("doc_type = ANY(:doc_types)")
        params["doc_types"] = list(doc_types)

    where_sql = ("WHERE " + " AND ".join(where_clauses)) if where_clauses else ""

    sql = text(f"""
        SELECT content, title, doc_type, heading_path, source_path,
               1 - (embedding <=> :qvec::vector) AS score
        FROM doc_chunks
        {where_sql}
        ORDER BY embedding <=> :qvec::vector
        LIMIT :limit
    """)

    result = await db.execute(sql, params)
    rows = result.fetchall()

    return [
        RetrievedChunk(
            content=row[0],
            title=row[1],
            doc_type=row[2],
            heading_path=row[3] or [],
            source_path=row[4],
            score=float(row[5]),
        )
        for row in rows
    ]


def is_low_confidence(chunks: list[RetrievedChunk]) -> bool:
    """Signal to the agent that retrieval was weak. The agent should escalate."""
    if not chunks:
        return True
    return chunks[0].score < LOW_CONFIDENCE_THRESHOLD


def format_for_prompt(chunks: list[RetrievedChunk]) -> str:
    """Format retrieved chunks for inclusion in the agent's prompt."""
    if not chunks:
        return "No relevant documentation was retrieved for this question."

    parts: list[str] = []
    for c in chunks:
        title = c.title or c.source_path
        breadcrumb = " > ".join(c.heading_path) if c.heading_path else ""
        header = f"[Source: {title}"
        if breadcrumb:
            header += f" > {breadcrumb}"
        header += f", type: {c.doc_type or 'doc'}, relevance: {c.score:.2f}]"
        parts.append(f"{header}\n{c.content}")

    return "\n\n---\n\n".join(parts)
