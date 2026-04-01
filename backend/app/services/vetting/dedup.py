"""Content-based deduplication using SimHash.

Spec Section 4.1: Compute SimHash on extracted text, not raw file bytes.
SHA-256 file hash is trivially bypassed by changing one byte; SimHash
catches near-duplicate content regardless of formatting changes.

The SimHash algorithm:
1. Tokenize text into overlapping character 3-grams (shingles)
   Character n-grams are used rather than word n-grams because they
   capture similarity even when texts have a small vocabulary (e.g.,
   short repeated sentences) and are robust to minor word substitutions.
2. Hash each shingle to a 128-bit value
3. For each bit position, tally +1 (bit=1) or -1 (bit=0) across all shingles
4. Final hash: bit=1 if tally > 0, else 0
5. Compare two hashes via Hamming distance → similarity ratio
"""
from __future__ import annotations

import hashlib
import logging
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)

HASH_BITS = 128
SHINGLE_SIZE = 3  # 3-character shingles


def _shingle(text: str, n: int = SHINGLE_SIZE) -> list[str]:
    """Split text into overlapping character n-grams."""
    t = text.lower()
    if len(t) < n:
        return [t] if t else []
    return [t[i:i + n] for i in range(len(t) - n + 1)]


def _hash_to_bits(token: str) -> list[int]:
    """Hash a token to a list of HASH_BITS bits (0 or 1)."""
    digest = hashlib.md5(token.encode("utf-8")).hexdigest()
    # md5 gives 128 bits = 32 hex chars
    num = int(digest, 16)
    return [(num >> i) & 1 for i in range(HASH_BITS)]


def compute_simhash(text: str) -> str:
    """
    Compute a 128-bit SimHash of the text content.
    Returns a 32-character hex string (128 bits).
    Empty/very short text returns all zeros.
    """
    if not text or len(text) < SHINGLE_SIZE:
        return "0" * (HASH_BITS // 4)

    shingles = _shingle(text)
    if not shingles:
        return "0" * (HASH_BITS // 4)

    tally = [0] * HASH_BITS
    for s in shingles:
        bits = _hash_to_bits(s)
        for i in range(HASH_BITS):
            tally[i] += 1 if bits[i] else -1

    result = 0
    for i in range(HASH_BITS):
        if tally[i] > 0:
            result |= (1 << i)

    return f"{result:032x}"


def _hamming_distance(h1: str, h2: str) -> int:
    """Count differing bits between two hex hash strings."""
    n1 = int(h1, 16)
    n2 = int(h2, 16)
    xor = n1 ^ n2
    return bin(xor).count("1")


def simhash_similarity(h1: str, h2: str) -> float:
    """
    Compute similarity between two SimHash values.
    Returns a float in [0.0, 1.0] where 1.0 = identical.
    """
    dist = _hamming_distance(h1, h2)
    return 1.0 - (dist / HASH_BITS)


async def find_near_duplicate(
    content_hash: str,
    db: AsyncSession,
    threshold: float = 0.90,
    exclude_ebook_id: int | None = None,
) -> tuple[bool, int | None, float]:
    """
    Check if any existing ebook has a near-duplicate SimHash.
    Returns (is_duplicate, matching_ebook_id, similarity_score).
    """
    from ...models.indie_author import IndieEbook

    query = select(IndieEbook.id, IndieEbook.content_text_hash).where(
        IndieEbook.content_text_hash.isnot(None)
    )
    if exclude_ebook_id is not None:
        query = query.where(IndieEbook.id != exclude_ebook_id)

    result = await db.execute(query)
    existing = result.all()

    best_sim = 0.0
    best_id: Optional[int] = None

    for ebook_id, existing_hash in existing:
        sim = simhash_similarity(content_hash, existing_hash)
        if sim > best_sim:
            best_sim = sim
            best_id = ebook_id

    if best_sim >= threshold:
        logger.warning(
            "Near-duplicate detected: hash=%s matches ebook=%s (similarity=%.2f)",
            content_hash[:8], best_id, best_sim,
        )
        return True, best_id, best_sim

    return False, None, best_sim
