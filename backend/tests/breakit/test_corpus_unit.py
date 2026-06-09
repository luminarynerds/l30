# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
import pytest
from tests.breakit.corpus import mutations

pytestmark = pytest.mark.breakit


def test_yields_labeled_payloads():
    muts = list(mutations({"title": "ok", "count": 1}))
    assert len(muts) >= 6
    labels = {m.label for m in muts}
    assert "empty_object" in labels
    assert "oversized_string" in labels
    assert any("type_swap" in l for l in labels)


def test_handles_no_schema_endpoint():
    # endpoints with no body still get the generic garbage payloads
    muts = list(mutations(None))
    assert any(m.label == "garbage_object" for m in muts)
