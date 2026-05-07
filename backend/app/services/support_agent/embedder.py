# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Embedding via local Ollama instance."""

from __future__ import annotations

import os

import httpx


OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://localhost:11434")
EMBED_MODEL = os.environ.get("L30_EMBED_MODEL", "nomic-embed-text")
EMBED_DIM = 768


def embed(text: str) -> list[float]:
    if not text or not text.strip():
        raise ValueError("Cannot embed empty text")
    response = httpx.post(
        f"{OLLAMA_URL}/api/embeddings",
        json={"model": EMBED_MODEL, "prompt": text},
        timeout=60.0,
    )
    response.raise_for_status()
    data = response.json()
    vector = data.get("embedding")
    if not vector:
        raise RuntimeError(f"Ollama returned no embedding: {data}")
    if len(vector) != EMBED_DIM:
        raise RuntimeError(
            f"Embedding dimension mismatch: got {len(vector)}, expected {EMBED_DIM}. "
            f"Update EMBED_DIM and schema.sql vector(N) if you changed models."
        )
    return vector


def embed_batch(texts: list[str]) -> list[list[float]]:
    return [embed(t) for t in texts]
