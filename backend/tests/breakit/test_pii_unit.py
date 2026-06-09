# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
import pytest
from tests.breakit.pii import scan_pii

pytestmark = pytest.mark.breakit


def test_detects_email():
    hits = scan_pii({"contact": "jane.doe@example.com"})
    assert any(h.kind == "email" for h in hits)


def test_detects_phone_and_barcode_fields():
    hits = scan_pii({"phone": "613-555-1234", "barcode": "21000000123456"})
    kinds = {h.kind for h in hits}
    assert "phone" in kinds
    assert "barcode_field" in kinds


def test_detects_sensitive_field_names():
    hits = scan_pii({"date_of_birth": "1990-01-01", "borrowing_history": []})
    kinds = {h.kind for h in hits}
    assert "sensitive_field" in kinds


def test_clean_payload_has_no_hits():
    assert scan_pii({"count": 3, "items": [], "status": "ok"}) == []
