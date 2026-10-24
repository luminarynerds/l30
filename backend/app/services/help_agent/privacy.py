# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Outbound privacy filter for the staff help agent.

Nothing leaves the library's server without passing through scrub_outbound:
a message naming a patron is blocked outright, and emails, phones and card
numbers are redacted. Every failure path blocks rather than sends.
"""

import logging
import re
from dataclasses import dataclass
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User, name_blind_hash
from app.services.anonymization_service import AnonymizationService

logger = logging.getLogger(__name__)

_WORD_RE = re.compile(r"[^\W\d_]+")
# Longest name part we try to match as one unit ("de la Cruz" is 3 words).
_MAX_NAME_WORDS = 3
# Max words allowed between first and last name ("Jane Q Smith" is 1).
_MAX_GAP_WORDS = 1
_WITHHELD = "[withheld: may contain a patron name]"

Span = tuple[int, int]  # (first word index, last word index), inclusive


@dataclass
class ScrubResult:
    text: str
    blocked: bool
    reason: str | None


def _candidate_spans(words: list[str]) -> dict[str, list[Span]]:
    """Map name_blind_hash(candidate) -> word spans, for every run of up to
    _MAX_NAME_WORDS words, joined by space and by hyphen (stored names keep
    the original separator)."""
    spans: dict[str, list[Span]] = {}
    for start in range(len(words)):
        for size in range(1, _MAX_NAME_WORDS + 1):
            end = start + size - 1
            if end >= len(words):
                break
            run = words[start : end + 1]
            for joined in {" ".join(run), "-".join(run)}:
                spans.setdefault(name_blind_hash(joined), []).append((start, end))
    return spans


def _near(a: Span, b: Span) -> bool:
    if a[1] < b[0]:
        gap = b[0] - a[1] - 1
    elif b[1] < a[0]:
        gap = a[0] - b[1] - 1
    else:
        return False  # overlapping words are one match, not two
    return gap <= _MAX_GAP_WORDS


async def contains_patron_name(text: str, db: AsyncSession) -> bool:
    """True if text holds a stored user's first AND last name close together.
    A surname or first name alone is not a hit."""
    words = _WORD_RE.findall(text.lower())
    if len(words) < 2:
        return False
    spans = _candidate_spans(words)
    hashes = list(spans)
    rows = await db.execute(
        select(User.first_name_hash, User.last_name_hash).where(
            User.first_name_hash.in_(hashes), User.last_name_hash.in_(hashes)
        )
    )
    for first_hash, last_hash in rows.all():
        if any(_near(f, l) for f in spans[first_hash] for l in spans[last_hash]):
            return True
    return False


async def scrub_outbound(text: str, db: AsyncSession) -> ScrubResult:
    try:
        if await contains_patron_name(text, db):
            return ScrubResult(text="", blocked=True, reason="patron_name")
        cleaned = (await AnonymizationService().anonymize(text)).cleaned_text
    except Exception:  # noqa: BLE001 -- fail closed: no message leaves unchecked
        logger.exception("help agent outbound privacy check failed; blocking")
        return ScrubResult(text="", blocked=True, reason="check_failed")
    return ScrubResult(text=cleaned, blocked=False, reason=None)


async def scrub_value(value: Any, db: AsyncSession) -> Any:
    """Scrub every string inside nested dicts/lists (tool results). A string
    that is blocked is replaced with a placeholder, never passed through."""
    if isinstance(value, str):
        result = await scrub_outbound(value, db)
        return _WITHHELD if result.blocked else result.text
    if isinstance(value, dict):
        return {k: await scrub_value(v, db) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [await scrub_value(v, db) for v in value]
    return value
