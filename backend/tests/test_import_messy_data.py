# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Messy-data import stress harness.

Drives realistic legacy-ILS dirty data through the real ImportService pipeline
and records where it breaks. See
docs/superpowers/plans/2026-05-31-l30-messy-data-import-stress-harness.md
"""

import os

from tests.test_data.messy.manifest import load_manifest, RowSpec

MESSY_DIR = os.path.dirname(__file__) + "/test_data/messy"


def test_manifest_loader_roundtrip(tmp_path):
    import json

    p = tmp_path / "m.manifest.json"
    p.write_text(json.dumps({
        "job_type": "patrons",
        "rows": [
            {"row": 1, "defect_class": "valid", "expected_outcome": "valid"},
            {"row": 2, "defect_class": "empty_required_email",
             "expected_outcome": "error"},
        ],
    }))
    m = load_manifest(str(p))
    assert m.job_type == "patrons"
    assert len(m.rows) == 2
    assert isinstance(m.rows[0], RowSpec)
    assert m.rows[0].expected_outcome == "valid"
    assert m.rows[1].defect_class == "empty_required_email"
    assert m.expected_for(2) == "error"


def test_manifest_loader_rejects_invalid_outcome(tmp_path):
    import json

    p = tmp_path / "bad.manifest.json"
    p.write_text(json.dumps({
        "job_type": "patrons",
        "rows": [{"row": 1, "defect_class": "x", "expected_outcome": "NOPE"}],
    }))
    try:
        load_manifest(str(p))
    except AssertionError as e:
        assert "NOPE" in str(e)
    else:
        raise AssertionError("expected load_manifest to reject invalid outcome")


def test_generator_is_deterministic():
    """Re-running the generator must produce byte-identical committed files."""
    import glob
    import filecmp
    import tempfile

    from tests.test_data.messy import generate as gen

    committed = {
        os.path.basename(p): p
        for p in glob.glob(os.path.join(MESSY_DIR, "messy_*"))
        if p.endswith((".csv", ".manifest.json"))
    }
    assert committed, "no committed fixtures found; run the generator first"

    with tempfile.TemporaryDirectory() as tmp:
        orig_here = gen.HERE
        try:
            gen.HERE = tmp
            gen.generate_all()
        finally:
            gen.HERE = orig_here

        for name, committed_path in committed.items():
            fresh_path = os.path.join(tmp, name)
            assert os.path.exists(fresh_path), f"generator did not emit {name}"
            assert filecmp.cmp(committed_path, fresh_path, shallow=False), (
                f"{name} differs from committed copy — regenerate and commit"
            )
