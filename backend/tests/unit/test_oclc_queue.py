# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Tests for OCLC submission queue service."""
import pytest
from app.services.oclc_queue_service import should_queue_for_oclc, build_queue_entry


def test_should_queue_when_enabled():
    assert should_queue_for_oclc(oclc_enabled=True, record_valid=True) is True


def test_should_not_queue_when_disabled():
    assert should_queue_for_oclc(oclc_enabled=False, record_valid=True) is False


def test_should_not_queue_invalid_record():
    assert should_queue_for_oclc(oclc_enabled=True, record_valid=False) is False


def test_build_queue_entry():
    entry = build_queue_entry(ebook_id=42, marc_binary=b"\x00\x01\x02")
    assert entry["ebook_id"] == 42
    assert entry["marc_record_binary"] == b"\x00\x01\x02"
    assert entry["status"] == "pending"
