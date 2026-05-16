# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Cross-encoder reranker for catalog search relevance.

Wraps the ``bge-reranker-v2-m3`` cross-encoder model (the same one driving
the AKU Civic Knowledge Commons retrieval pipeline). Postgres FTS gives us
a fast top-N candidate set via ``ts_rank_cd``; this module reorders those
candidates with cross-encoder query-document semantics so a search for
"books for a nervous first-day-of-school reader" surfaces titles whose
title/subjects/description actually fit, not just the ones that happen to
share the most lexemes.

Operational notes:

* Model load is ~600MB resident + ~3-5s cold start. We lazy-load on first
  call so backend boot stays fast (relevant when only some workers ever
  rerank). The model is cached process-globally via ``lru_cache``.
* ``predict()`` is synchronous and CPU-bound. We run it through
  ``asyncio.to_thread`` so the event loop is not blocked while a search
  is being reranked.
* ``bge-reranker-v2-m3``'s ``predict()`` returns sigmoid 0-1 scores when
  called with ``activation_fn=None`` (the model's classifier head is a
  single sigmoid layer). Established thresholds from the AKU pipeline:
  0.3 = high relevance, 0.1 = partial. We do not threshold here -- callers
  get the full sorted list and decide.
* On CPU and unloaded model, expect ~30-50ms per (query, document) pair on
  a 2-vCPU container. With a top-50 candidate set, that's a ~1.5s tail.
  We log per-call latency so we can tune ``CATALOG_RERANK_TOP_N_CANDIDATES``
  if budgets are exceeded in production.
"""
from __future__ import annotations

import asyncio
import logging
import time
from functools import lru_cache
from typing import Any, Sequence

from ..core.config import get_settings

logger = logging.getLogger(__name__)


@lru_cache(maxsize=1)
def _model() -> Any:
    """Lazy-load the cross-encoder model.

    Import is local so the FastAPI process can boot without dragging in
    PyTorch on workers that never rerank. ``CrossEncoder`` cold-load on
    CPU is ~3-5s.
    """
    from sentence_transformers import CrossEncoder

    return CrossEncoder(
        get_settings().catalog_rerank_model_path,
        max_length=512,
        # CPU only on L30 (no GPU on stacks). Do not pass device=; let
        # the library auto-detect and use cpu.
    )


def _build_passage(item: Any) -> str:
    """Compose the document side of the (query, passage) pair.

    Order matters: title first, author second, subjects third, description
    last. The cross-encoder has a 512-token window and we'd rather truncate
    description than lose author -- a relevance signal that often
    determines the tie between "the book the patron meant" and a similarly
    titled distractor.
    """
    parts: list[str] = []
    if getattr(item, "title", None):
        parts.append(str(item.title))
    if getattr(item, "author", None):
        parts.append(f"by {item.author}")
    # subjects can come from the join table (list of Subject objects via
    # CatalogItem.subjects relationship) OR from the legacy denormalized
    # ``subjects`` text column on older rows. Handle both.
    subjects = getattr(item, "subjects", None)
    if subjects:
        if isinstance(subjects, str):
            parts.append(subjects[:300])
        else:
            try:
                labels = [
                    str(getattr(s, "label", s))
                    for s in subjects
                    if getattr(s, "label", s)
                ]
                if labels:
                    parts.append(", ".join(labels)[:300])
            except TypeError:
                # Not iterable -- give up on subjects rather than 500.
                pass
    description = getattr(item, "description", None)
    if description:
        parts.append(str(description)[:500])
    return " - ".join(p for p in parts if p)


def _rerank_sync(query: str, items: Sequence[Any]) -> list[tuple[int, float]]:
    """Run the cross-encoder on (query, passage) pairs.

    Returns ``[(item_id, score), ...]`` sorted by score descending. Scores
    are 0-1 sigmoid values (see module docstring).

    Empty input is handled explicitly because ``CrossEncoder.predict([])``
    would otherwise raise on some sentence-transformers versions.
    """
    if not items:
        return []
    pairs = [(query, _build_passage(it)) for it in items]
    scores = _model().predict(
        pairs,
        activation_fn=None,
        convert_to_numpy=True,
    )
    return sorted(
        [(int(it.id), float(s)) for it, s in zip(items, scores)],
        key=lambda pair: pair[1],
        reverse=True,
    )


async def rerank(query: str, items: Sequence[Any]) -> list[tuple[int, float]]:
    """Rerank ``items`` against ``query`` using the cross-encoder.

    Wraps the sync model call in ``asyncio.to_thread`` so the event loop
    keeps serving other requests while the cross-encoder runs. Emits a
    structured latency log so we can detect drift past the budget.
    """
    t0 = time.perf_counter()
    result = await asyncio.to_thread(_rerank_sync, query, list(items))
    ms = (time.perf_counter() - t0) * 1000.0
    logger.info(
        "catalog.rerank.latency",
        extra={
            "n_docs": len(items),
            "ms_total": round(ms, 1),
            "ms_per_doc": round(ms / max(len(items), 1), 1),
            "query_len": len(query),
        },
    )
    return result


def reset_model_cache() -> None:
    """Drop the cached model. Test helper -- not for production code paths."""
    _model.cache_clear()
