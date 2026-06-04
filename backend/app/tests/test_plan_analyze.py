import pytest
from app.services.plan_analyze_service import analyze_sample


def test_analyze_koha_patrons_maps_and_reports_coverage():
    csv = b"cardnumber,surname,firstname,email\nP1,Smith,Jo,jo@x.test\n"
    report = analyze_sample(csv, "koha", "patrons.csv")
    assert "cardnumber" in report["detected_columns"]
    assert report["suggested_mapping"]["cardnumber"] == "barcode"
    assert report["suggested_mapping"]["surname"] == "last_name"
    patron = report["coverage"]["patrons"]
    assert "email" in patron["mapped"]
    assert "name" in patron["missing_required"] or "name" in patron["unmapped"]
    assert report["total_rows"] == 1
    assert len(report["sample_rows"]) <= 5


def test_analyze_sirsi_full_name_counts_as_patron_name():
    # Sirsi's PATRON_NAME maps to the detector's "full_name", which normalizes
    # to the canonical patron field "name" -- it must NOT show as missing.
    csv = b"PATRON_NAME,PATRON_EMAIL\nJo Smith,jo@x.test\n"
    report = analyze_sample(csv, "sirsi", "p.csv")
    patron = report["coverage"]["patrons"]
    assert "name" in patron["mapped"]
    assert "name" not in patron["missing_required"]


def test_analyze_rejects_oversize():
    big = b"a,b\n" + b"x,y\n" * 5_000_000
    with pytest.raises(ValueError):
        analyze_sample(big, "csv", "big.csv")
