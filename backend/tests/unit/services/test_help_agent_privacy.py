# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Outbound privacy filter for the staff help agent.

Patrons are created through the normal ORM path, so first_name_hash /
last_name_hash are set by User's before_insert listener exactly as in
production (that listener runs whether or not PII encryption is enabled).
"""

import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest

from app.models.user import User, UserRole
from app.services.help_agent import privacy
from app.services.help_agent.privacy import scrub_outbound, scrub_value


async def _make_patron(db, first: str, last: str) -> User:
    user = User(
        email=f"patron-{uuid.uuid4().hex}@example.org",
        first_name=first,
        last_name=last,
        role=UserRole.PATRON,
        is_active=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@pytest.fixture
async def patron_named(db):
    user = await _make_patron(db, "Jane", "Smith")
    assert user.first_name_hash and user.last_name_hash  # set by the production listener
    return user


async def test_full_name_is_blocked(db, patron_named):
    r = await scrub_outbound("Jane Smith can't place a hold", db)
    assert r.blocked and r.reason == "patron_name"


@pytest.mark.parametrize(
    "text",
    ["smith, jane is stuck", "JANE SMITH", "Jane Q Smith keeps getting blocked"],
)
async def test_name_variants_are_blocked(db, patron_named, text):
    assert (await scrub_outbound(text, db)).blocked


async def test_single_common_word_matching_a_surname_is_not_blocked(db, patron_named):
    assert not (await scrub_outbound("the smith collection has no loan rule", db)).blocked


async def test_names_far_apart_are_not_blocked(db, patron_named):
    text = "Jane asked about the Smith collection"
    assert not (await scrub_outbound(text, db)).blocked


async def test_multiword_surname_is_blocked(db):
    await _make_patron(db, "Ana", "de la Cruz")
    assert (await scrub_outbound("ana de la cruz cannot renew", db)).blocked


async def test_blocked_message_never_reaches_the_model(db, patron_named, monkeypatch):
    anonymize = AsyncMock()
    monkeypatch.setattr(privacy.AnonymizationService, "anonymize", anonymize)
    r = await scrub_outbound("Jane Smith can't place a hold", db)
    assert r.blocked
    anonymize.assert_not_called()


async def test_email_and_phone_are_redacted_not_blocked(db):
    r = await scrub_outbound("notice to jane@example.org and 555-123-4567 bounced", db)
    assert not r.blocked
    assert "jane@example.org" not in r.text and "555-123-4567" not in r.text


async def test_check_error_fails_closed(db, monkeypatch):
    monkeypatch.setattr(privacy, "contains_patron_name", AsyncMock(side_effect=RuntimeError))
    r = await scrub_outbound("hello", db)
    assert r.blocked and r.reason == "check_failed"


async def test_anonymize_error_fails_closed(db, monkeypatch):
    monkeypatch.setattr(
        privacy.AnonymizationService, "anonymize", AsyncMock(side_effect=RuntimeError)
    )
    r = await scrub_outbound("notice to jane@example.org bounced", db)
    assert r.blocked and r.reason == "check_failed"
    assert "jane@example.org" not in r.text


async def test_scrub_value_walks_nested(db):
    out = await scrub_value({"errors": [{"msg": "to jane@example.org"}], "n": 3}, db)
    assert "jane@example.org" not in out["errors"][0]["msg"]
    assert out["n"] == 3


async def test_scrub_value_withholds_strings_with_a_patron_name(db, patron_named):
    out = await scrub_value(["ok", "Jane Smith failed"], db)
    assert out[0] == "ok"
    assert "Jane" not in out[1] and "Smith" not in out[1]


@pytest.mark.parametrize(
    "card", ["L30-AB12-CD34", "L30-AB12CD", "LSC123456", "TMP-AB12-CD34", "lsc-ab12cd"]
)
async def test_card_numbers_are_redacted(db, card):
    r = await scrub_outbound(f"patron card {card} will not scan", db)
    assert not r.blocked
    assert card.lower() not in r.text.lower()


async def test_card_prefix_comes_from_branding(db, monkeypatch):
    monkeypatch.setattr(privacy.branding, "CARD_PREFIX", "ZQX")
    r = await scrub_outbound("card ZQX-AB12-CD34 failed", db)
    assert "AB12" not in r.text


async def test_street_address_is_redacted(db):
    r = await scrub_outbound("she lives at 123 Main St, Springfield and gets no mail", db)
    assert not r.blocked
    assert "123 Main St" not in r.text


async def test_plain_numbers_are_not_redacted_as_addresses(db):
    r = await scrub_outbound("loan period is 21 days with 2 renewals", db)
    assert r.text == "loan period is 21 days with 2 renewals"


@pytest.mark.parametrize("typed", ["Sean O'Brien", "sean o’brien", "O'BRIEN, SEAN"])
async def test_apostrophe_surname_is_blocked(db, typed):
    await _make_patron(db, "Sean", "O'Brien")
    assert (await scrub_outbound(f"{typed} cannot renew", db)).blocked


async def test_period_in_name_is_blocked(db):
    await _make_patron(db, "Mary", "St. John")
    assert (await scrub_outbound("Mary St. John cannot renew", db)).blocked


async def test_nfd_accented_name_is_blocked(db):
    import unicodedata

    await _make_patron(db, "José", "García")  # stored NFC, as browsers submit
    typed = unicodedata.normalize("NFD", "José García cannot renew")
    assert typed != "José García cannot renew"
    assert (await scrub_outbound(typed, db)).blocked


async def test_scrub_value_scrubs_dict_keys(db):
    out = await scrub_value({"jane@example.org": 1}, db)
    assert "jane@example.org" not in out


async def test_scrub_value_stringifies_unknown_types(db):
    out = await scrub_value({"v": {"jane@example.org"}, "b": b"card LSC123456"}, db)
    assert "jane@example.org" not in out["v"]
    assert "LSC123456" not in out["b"]


async def test_scrub_value_passes_scalars(db):
    assert await scrub_value({"a": 1, "b": 2.5, "c": True, "d": None}, db) == {
        "a": 1,
        "b": 2.5,
        "c": True,
        "d": None,
    }


async def test_long_input_with_and_without_a_name(db):
    await _make_patron(db, "Longtext", "Patronsmith")
    filler = " ".join(f"word{i}" for i in range(5000))
    assert (await scrub_outbound(f"{filler} Longtext Patronsmith end", db)).blocked
    r = await scrub_outbound(f"{filler} Longtext only", db)
    assert not r.blocked


async def test_no_ner_scrub_blocks_name_and_redacts_without_calling_ollama(
    db, patron_named, monkeypatch
):
    anonymize = AsyncMock()
    monkeypatch.setattr(privacy.AnonymizationService, "anonymize", anonymize)
    monkeypatch.setattr(
        privacy.AnonymizationService, "_get_ollama", AsyncMock(side_effect=AssertionError)
    )
    out = await scrub_value(
        {"note": "mail jane@example.org", "who": "Jane Smith", "n": 2}, db, use_ner=False
    )
    assert "jane@example.org" not in out["note"]
    assert out["who"] == privacy._WITHHELD
    assert out["n"] == 2
    anonymize.assert_not_called()


async def test_no_ner_scrub_still_fails_closed(db, monkeypatch):
    monkeypatch.setattr(privacy, "contains_patron_name", AsyncMock(side_effect=RuntimeError))
    r = await scrub_outbound("hello", db, use_ner=False)
    assert r.blocked and r.reason == "check_failed"


async def test_staff_message_scrub_still_uses_ner(db, monkeypatch):
    anonymize = AsyncMock(return_value=SimpleNamespace(cleaned_text="cleaned"))
    monkeypatch.setattr(privacy.AnonymizationService, "anonymize", anonymize)
    r = await scrub_outbound("hello there", db)
    anonymize.assert_awaited_once()
    assert r.text == "cleaned"
