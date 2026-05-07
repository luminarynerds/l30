# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for multi-position text sampling."""
import pytest
from app.services.vetting.text_sampler import extract_positional_sample


LONG_TEXT = "A" * 2000 + "B" * 2000 + "C" * 2000 + "D" * 2000 + "E" * 2000


def test_positional_sample_has_start():
    sample = extract_positional_sample(LONG_TEXT)
    assert "[START]" in sample
    assert "A" * 100 in sample


def test_positional_sample_has_middle():
    sample = extract_positional_sample(LONG_TEXT)
    assert "[MIDDLE]" in sample


def test_positional_sample_has_end():
    sample = extract_positional_sample(LONG_TEXT)
    assert "[END]" in sample
    assert "E" * 100 in sample


def test_positional_sample_short_text():
    """Short text returns the whole thing with [FULL] marker."""
    sample = extract_positional_sample("Short text here.")
    assert "[FULL]" in sample
    assert "Short text here." in sample


def test_positional_sample_respects_chunk_size():
    sample = extract_positional_sample(LONG_TEXT, chunk_size=500)
    # Each section should be ~500 chars + markers
    sections = sample.split("\n\n")
    for section in sections:
        # Section = marker line + content, content <= chunk_size
        content = section.split("\n", 1)[-1] if "\n" in section else section
        assert len(content) <= 600  # Allow some margin for marker text


def test_positional_sample_empty():
    sample = extract_positional_sample("")
    assert sample == ""
