# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Outbound privacy filter for the staff help agent.

Nothing leaves the library's server without passing through scrub_outbound:
a message naming a patron is blocked outright, and emails, phones and card
numbers are redacted. Every failure path blocks rather than sends.

Name matching hashes what the user typed against the stored blind indexes, so
it is exact: a name typed without its accent ("Jose" for "José") or misspelled
cannot be caught by hashing. Text is NFC-normalized first because that is how
browsers submit names; the stored hash side is not normalized by User.
"""

import logging
import re
import unicodedata
from dataclasses import dataclass
from typing import Any

from sqlalchemy import String, any_, cast, select
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.branding import branding
from app.models.user import User, name_blind_hash
from app.services.anonymization_service import AnonymizationService

logger = logging.getLogger(__name__)

_WORD_RE = re.compile(r"[^\W\d_]+")
# Joiners tried between the words of one name part: "Smith Jones", "Smith-Jones",
# "O'Brien" / "O\u2019Brien" (split into two words), "St. John" / "St.John".
_JOINERS = (" ", "-", "'", "\u2019", ".", ". ")
# Longest name part we try to match as one unit ("de la Cruz" is 3 words).
_MAX_NAME_WORDS = 3
# Max words allowed between first and last name ("Jane Q Smith" is 1).
_MAX_GAP_WORDS = 1
_WITHHELD = "[withheld: may contain a patron name]"

Span = tuple[int, int]  # (first word index, last word index), inclusive


_STREET_SUFFIXES = (
    "street|st|avenue|ave|road|rd|boulevard|blvd|lane|ln|drive|dr|court|ct|way|"
    "place|pl|terrace|ter|circle|cir|highway|hwy|parkway|pkwy|trail|trl"
)
_ADDRESS_RE = re.compile(
    rf"\b\d{{1,6}}\s+(?:[A-Za-z0-9.'\u2019-]+\s+){{0,4}}?(?:{_STREET_SUFFIXES})\b\.?",
    re.IGNORECASE,
)
_LSC_CARD_RE = re.compile(r"\bLSC\d{6}\b", re.IGNORECASE)


def _card_re() -> re.Pattern:
    """Card formats the generators emit: {CARD_PREFIX}-XXXX-XXXX,
    {CARD_PREFIX}-XXXXXX, {TEMP_CARD_PREFIX}-XXXX-XXXX (prefixes read from
    branding, not hardcoded), plus legacy LSC-XXXXXX."""
    prefixes = "|".join(
        re.escape(p) for p in {branding.CARD_PREFIX, branding.TEMP_CARD_PREFIX, "LSC"} if p
    )
    return re.compile(rf"\b(?:{prefixes})-[A-Z0-9]{{4,}}(?:-[A-Z0-9]{{4,}})?\b", re.IGNORECASE)


def _redact_cards_and_addresses(text: str) -> str:
    text = _card_re().sub("[CARD_NUMBER]", text)
    text = _LSC_CARD_RE.sub("[CARD_NUMBER]", text)
    return _ADDRESS_RE.sub("[ADDRESS]", text)


@dataclass
class ScrubResult:
    text: str
    blocked: bool
    reason: str | None


def _candidate_spans(words: list[str]) -> dict[str, list[Span]]:
    """Map name_blind_hash(candidate) -> word spans, for every run of up to
    _MAX_NAME_WORDS words, tried with each joiner (stored names keep the
    separator as typed)."""
    spans: dict[str, list[Span]] = {}
    for start in range(len(words)):
        for size in range(1, _MAX_NAME_WORDS + 1):
            end = start + size - 1
            if end >= len(words):
                break
            run = words[start : end + 1]
            for joined in {j.join(run) for j in _JOINERS}:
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
    words = _WORD_RE.findall(unicodedata.normalize("NFC", text).lower())
    if len(words) < 2:
        return False
    spans = _candidate_spans(words)
    # One array parameter, not one bind per hash: long input would otherwise
    # pass asyncpg's 32,767-parameter limit.
    hashes = cast(list(spans), ARRAY(String))
    rows: Any = await db.execute(
        select(User.first_name_hash, User.last_name_hash).where(
            User.first_name_hash == any_(hashes), User.last_name_hash == any_(hashes)
        )
    )
    for first_hash, last_hash in rows.all():
        if any(_near(f, l) for f in spans[first_hash] for l in spans[last_hash]):
            return True
    return False


async def scrub_outbound(text: str, db: AsyncSession, *, use_ner: bool = True) -> ScrubResult:
    """Block full patron names, redact cards/addresses/emails/phones. use_ner
    False skips the Ollama pass (tool output: short, structured, and one NER
    round trip per string would blow the turn time budget); the name check and
    regex redaction still run and every failure still blocks."""
    try:
        if await contains_patron_name(text, db):
            return ScrubResult(text="", blocked=True, reason="patron_name")
        cleaned = _redact_cards_and_addresses(text)
        service = AnonymizationService()
        if use_ner:
            cleaned = (await service.anonymize(cleaned)).cleaned_text
        else:
            cleaned, _types = service._apply_regex(cleaned)
    except Exception:  # noqa: BLE001 -- fail closed: no message leaves unchecked
        logger.exception("help agent outbound privacy check failed; blocking")
        return ScrubResult(text="", blocked=True, reason="check_failed")
    return ScrubResult(text=cleaned, blocked=False, reason=None)


async def scrub_value(value: Any, db: AsyncSession, *, use_ner: bool = True) -> Any:
    """Scrub every string (values and dict keys) inside nested dicts/lists
    (tool results). A blocked string is replaced with a placeholder, never
    passed through. Unknown types are stringified and scrubbed, so nothing
    unchecked can ride along."""
    if value is None or isinstance(value, (bool, int, float)):
        return value
    if isinstance(value, dict):
        return {
            (
                k
                if isinstance(k, (int, float, bool))
                else await scrub_value(k, db, use_ner=use_ner)
            ): await scrub_value(v, db, use_ner=use_ner)
            for k, v in value.items()
        }
    if isinstance(value, (list, tuple)):
        return [await scrub_value(v, db, use_ner=use_ner) for v in value]
    result = await scrub_outbound(
        value if isinstance(value, str) else str(value), db, use_ner=use_ner
    )
    return _WITHHELD if result.blocked else result.text
