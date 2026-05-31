# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Messy-data import stress harness.

Drives realistic legacy-ILS dirty data through the real ImportService pipeline
and records where it breaks. See
docs/superpowers/plans/2026-05-31-l30-messy-data-import-stress-harness.md
"""

import os

import pytest

from tests.test_data.messy.manifest import load_manifest, RowSpec
from app.services.import_service import ImportJobType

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


def _read(name: str) -> bytes:
    with open(os.path.join(MESSY_DIR, name), "rb") as f:
        return f.read()


def _assert_known_good_survived(results):
    """Every manifest row whose expected outcome is 'valid' must be observed
    as 'valid' (created/updated). This is the harness's hard guarantee: it can
    tell good rows from bad. Mismatches on non-'valid' rows are findings, not
    harness failures, and are captured in the report."""
    for r in results:
        if r.expected == "valid":
            assert r.observed == "valid", (
                f"known-good row {r.row} of {r.file} did not survive: "
                f"observed={r.observed} status={r.record_status} detail={r.detail}"
            )


@pytest.mark.asyncio
async def test_messy_patrons(test_db):
    from tests.test_data.messy.harness import drive_pipeline
    from tests.test_data.messy.manifest import load_manifest

    manifest = load_manifest(os.path.join(MESSY_DIR, "messy_patrons.manifest.json"))
    results = await drive_pipeline(
        test_db,
        file_content=_read("messy_patrons.csv"),
        filename="messy_patrons.csv",
        job_type=ImportJobType.PATRONS,
        manifest=manifest,
    )
    _assert_known_good_survived(results)


@pytest.mark.asyncio
async def test_messy_catalog(test_db):
    from tests.test_data.messy.harness import drive_pipeline
    from tests.test_data.messy.manifest import load_manifest

    manifest = load_manifest(os.path.join(MESSY_DIR, "messy_catalog.manifest.json"))
    results = await drive_pipeline(
        test_db,
        file_content=_read("messy_catalog.csv"),
        filename="messy_catalog.csv",
        job_type=ImportJobType.CATALOG_ITEMS,
        manifest=manifest,
    )
    _assert_known_good_survived(results)


async def _seed_patron(db, barcode: str):
    from app.core.security import hash_password
    from app.models.user import User, UserRole

    user = User(
        email=f"{barcode.lower()}@seed.example.com",
        password_hash=hash_password("SeedPassword123!"),
        first_name="Seed", last_name="Patron",
        role=UserRole.PATRON, is_active=True, email_verified=True,
        library_card=barcode,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def _seed_catalog_item(db, *, title="Seed Book", isbn=None):
    from app.models.catalog import CatalogItem, ItemStatus, CatalogingStatus

    item = CatalogItem(
        title=title, author="Seed Author", isbn=isbn,
        status=ItemStatus.available,
        cataloging_status=CatalogingStatus.CATALOGED,
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


async def _seed_item_copy(db, *, catalog_item_id, barcode):
    from app.models.inventory import ItemCopy

    copy = ItemCopy(
        catalog_item_id=catalog_item_id, barcode=barcode,
        condition="good", status="available",
    )
    db.add(copy)
    await db.commit()
    await db.refresh(copy)
    return copy


@pytest.mark.asyncio
async def test_messy_holdings(test_db):
    from tests.test_data.messy.harness import drive_pipeline
    from tests.test_data.messy.manifest import load_manifest

    parent = await _seed_catalog_item(test_db, title="Holdings Parent")
    raw = _read("messy_holdings.csv").decode("utf-8")
    content = raw.replace("__CATALOG_ID__", str(parent.id)).encode("utf-8")

    manifest = load_manifest(os.path.join(MESSY_DIR, "messy_holdings.manifest.json"))
    results = await drive_pipeline(
        test_db,
        file_content=content,
        filename="messy_holdings.csv",
        job_type=ImportJobType.HOLDINGS,
        manifest=manifest,
    )
    _assert_known_good_survived(results)


@pytest.mark.asyncio
async def test_messy_holdings_orphan_crash(test_db):
    """Holdings with a numeric-but-nonexistent catalog_id: characterize whether
    the job crashes (uncaught IntegrityError) or fails the row gracefully."""
    from tests.test_data.messy.harness import drive_pipeline
    from tests.test_data.messy.manifest import load_manifest

    manifest = load_manifest(
        os.path.join(MESSY_DIR, "messy_holdings_orphan.manifest.json"))
    results = await drive_pipeline(
        test_db,
        file_content=_read("messy_holdings_orphan.csv"),
        filename="messy_holdings_orphan.csv",
        job_type=ImportJobType.HOLDINGS,
        manifest=manifest,
        expect_crash=True,
    )
    # Document whichever happened; both are valuable signal.
    assert results[0].observed in {"orphan_fk", "valid", "error"}


@pytest.mark.asyncio
async def test_messy_circulation(test_db):
    from tests.test_data.messy.harness import drive_pipeline
    from tests.test_data.messy.manifest import load_manifest

    await _seed_patron(test_db, "L30-CIRC-0001")
    parent = await _seed_catalog_item(test_db, title="Circ Parent")
    await _seed_item_copy(test_db, catalog_item_id=parent.id, barcode="COPY-CIRC-001")

    manifest = load_manifest(
        os.path.join(MESSY_DIR, "messy_circulation.manifest.json"))
    results = await drive_pipeline(
        test_db,
        file_content=_read("messy_circulation.csv"),
        filename="messy_circulation.csv",
        job_type=ImportJobType.CIRCULATION_HISTORY,
        manifest=manifest,
    )
    _assert_known_good_survived(results)


@pytest.mark.asyncio
async def test_messy_circulation_orphan(test_db):
    """Circ orphans raise ValueError -> caught -> FAILED (graceful, no crash)."""
    from tests.test_data.messy.harness import drive_pipeline
    from tests.test_data.messy.manifest import load_manifest

    await _seed_patron(test_db, "L30-CIRC-0001")
    parent = await _seed_catalog_item(test_db, title="Circ Parent")
    await _seed_item_copy(test_db, catalog_item_id=parent.id, barcode="COPY-CIRC-001")

    manifest = load_manifest(
        os.path.join(MESSY_DIR, "messy_circulation_orphan.manifest.json"))
    results = await drive_pipeline(
        test_db,
        file_content=_read("messy_circulation_orphan.csv"),
        filename="messy_circulation_orphan.csv",
        job_type=ImportJobType.CIRCULATION_HISTORY,
        manifest=manifest,
    )
    # Orphan rows should be FAILED (observed "error"), not crash the job.
    for r in results:
        assert r.observed in {"error", "orphan_fk"}, (
            f"circ orphan row {r.row} unexpectedly observed {r.observed}")


@pytest.mark.asyncio
async def test_messy_fines(test_db):
    from tests.test_data.messy.harness import drive_pipeline
    from tests.test_data.messy.manifest import load_manifest

    await _seed_patron(test_db, "L30-FINE-0001")

    manifest = load_manifest(os.path.join(MESSY_DIR, "messy_fines.manifest.json"))
    results = await drive_pipeline(
        test_db,
        file_content=_read("messy_fines.csv"),
        filename="messy_fines.csv",
        job_type=ImportJobType.FINES,
        manifest=manifest,
    )
    _assert_known_good_survived(results)


@pytest.mark.asyncio
async def test_messy_holds(test_db):
    from tests.test_data.messy.harness import drive_pipeline
    from tests.test_data.messy.manifest import load_manifest

    await _seed_patron(test_db, "L30-HOLD-0001")
    await _seed_catalog_item(test_db, title="The Great Gatsby", isbn="9780743273565")

    manifest = load_manifest(os.path.join(MESSY_DIR, "messy_holds.manifest.json"))
    results = await drive_pipeline(
        test_db,
        file_content=_read("messy_holds.csv"),
        filename="messy_holds.csv",
        job_type=ImportJobType.HOLDS,
        manifest=manifest,
    )
    _assert_known_good_survived(results)
