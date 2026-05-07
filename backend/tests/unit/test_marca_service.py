# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for MARCA (MARC Author Record) generation."""
import pytest
from app.services.marca_service import generate_marca, update_marca_name


def test_generate_marca_basic():
    marca = generate_marca(
        pen_name="Smith, Jane",
        oaid="oaid:abc-123",
        genres=["Fiction", "Romance"],
        website_url="https://janesmith.com",
        goodreads_url="https://goodreads.com/author/jane",
        amazon_author_url=None,
    )
    assert marca["100"]["a"] == "Smith, Jane"
    assert marca["024"]["a"] == "oaid:abc-123"
    assert "Fiction" in marca["372"]["a"]
    assert any("janesmith.com" in link["u"] for link in marca["856"])
    assert any("goodreads.com" in link["u"] for link in marca["856"])


def test_generate_marca_no_optional_fields():
    marca = generate_marca(
        pen_name="Doe, John",
        oaid="oaid:xyz-789",
        genres=[],
        website_url=None,
        goodreads_url=None,
        amazon_author_url=None,
    )
    assert marca["100"]["a"] == "Doe, John"
    assert marca["024"]["a"] == "oaid:xyz-789"
    assert "372" not in marca
    assert len(marca["856"]) == 0


def test_generate_marca_all_links():
    marca = generate_marca(
        pen_name="Author, Test",
        oaid="oaid:test-1",
        genres=["Poetry"],
        website_url="https://example.com",
        goodreads_url="https://goodreads.com/author/test",
        amazon_author_url="https://amazon.com/author/test",
    )
    assert len(marca["856"]) == 3


def test_update_marca_name_adds_400():
    original = generate_marca(
        pen_name="OldName, Author",
        oaid="oaid:test-1",
        genres=[],
        website_url=None,
        goodreads_url=None,
        amazon_author_url=None,
    )
    updated = update_marca_name(original, old_name="OldName, Author", new_name="NewName, Author")
    assert updated["100"]["a"] == "NewName, Author"
    assert "400" in updated
    assert updated["400"][0]["a"] == "OldName, Author"


def test_update_marca_name_preserves_existing_400s():
    original = {
        "100": {"a": "Current, Name"},
        "024": {"a": "oaid:test"},
        "400": [{"a": "First, Name"}],
        "670": {"a": "MetisLib author profile, 2026"},
        "856": [],
    }
    updated = update_marca_name(original, old_name="Current, Name", new_name="Latest, Name")
    assert updated["100"]["a"] == "Latest, Name"
    assert len(updated["400"]) == 2
    assert updated["400"][0]["a"] == "First, Name"
    assert updated["400"][1]["a"] == "Current, Name"
