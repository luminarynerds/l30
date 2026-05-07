# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for SimHash-based content deduplication."""
import pytest
from app.services.vetting.dedup import compute_simhash, simhash_similarity


def test_identical_texts_same_hash():
    text = "The quick brown fox jumps over the lazy dog. " * 50
    h1 = compute_simhash(text)
    h2 = compute_simhash(text)
    assert h1 == h2


def test_similar_texts_high_similarity():
    base = "The quick brown fox jumps over the lazy dog. " * 50
    modified = base.replace("fox", "cat").replace("dog", "mouse")
    h1 = compute_simhash(base)
    h2 = compute_simhash(modified)
    sim = simhash_similarity(h1, h2)
    assert sim > 0.8  # Very similar texts


def test_different_texts_low_similarity():
    text1 = "The quick brown fox jumps over the lazy dog. " * 50
    text2 = "In a galaxy far far away there was a rebellion against the empire. " * 50
    h1 = compute_simhash(text1)
    h2 = compute_simhash(text2)
    sim = simhash_similarity(h1, h2)
    assert sim < 0.8  # Different texts


def test_empty_text_returns_zero_hash():
    h = compute_simhash("")
    assert h == "0" * 32


def test_short_text_still_hashes():
    h = compute_simhash("hello world")
    assert len(h) == 32  # 128 bits as hex


def test_simhash_is_hex_string():
    h = compute_simhash("Some content for hashing. " * 20)
    assert len(h) == 32
    int(h, 16)  # Should not raise — valid hex


def test_similarity_identical():
    h = compute_simhash("Test content. " * 30)
    assert simhash_similarity(h, h) == 1.0


def test_similarity_range():
    h1 = compute_simhash("Alpha text content. " * 30)
    h2 = compute_simhash("Beta different material. " * 30)
    sim = simhash_similarity(h1, h2)
    assert 0.0 <= sim <= 1.0
