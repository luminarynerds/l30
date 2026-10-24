# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Outbound privacy filter for the staff help agent.

Patrons are created through the normal ORM path, so first_name_hash /
last_name_hash are set by User's before_insert listener exactly as in
production (that listener runs whether or not PII encryption is enabled).
"""

import uuid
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
