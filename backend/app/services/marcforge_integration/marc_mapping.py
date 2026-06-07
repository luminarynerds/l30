"""Map a marcforge-produced pymarc.Record to L30 CatalogItemCreate field values.

marcforge already cleaned the record (OCLC-scrubbed, LCSH-only 6xx, RDA). This only
reshapes MARC into L30's flat catalog columns. Returns a dict of CatalogItemCreate
fields (omit keys with no value so schema defaults apply).
"""
from __future__ import annotations
import re
from pymarc import Record

_TRAILING = re.compile(r"[\s/:;,]+$")


def _clean(s: str | None) -> str | None:
    if not s:
        return None
    return _TRAILING.sub("", s).strip() or None


def _first_sub(rec: Record, tag: str, code: str) -> str | None:
    for f in rec.get_fields(tag):
        vals = f.get_subfields(code)
        if vals:
            return vals[0]
    return None


def _year(rec: Record) -> int | None:
    raw = _first_sub(rec, "264", "c") or _first_sub(rec, "260", "c")
    if not raw:
        return None
    m = re.search(r"(\d{4})", raw)
    return int(m.group(1)) if m else None


def marc_to_catalog_fields(rec: Record) -> dict:
    author = (_first_sub(rec, "100", "a") or _first_sub(rec, "110", "a")
              or _first_sub(rec, "700", "a"))
    lc = _first_sub(rec, "050", "a") or _first_sub(rec, "090", "a")
    dewey = _first_sub(rec, "082", "a")
    subjects = []
    for tag in ("600", "610", "611", "630", "648", "650", "651"):
        for f in rec.get_fields(tag):
            a = f.get_subfields("a")
            if a:
                subjects.append(_clean(a[0]))
    # cover_url and subjects are String(500) columns on CatalogItem; cap them so a
    # long cover URL / many-subject record can't exceed the DB length limit.
    cover = _first_sub(rec, "856", "u")
    subject_str = "; ".join(s for s in subjects if s)
    out = {
        "title": _clean(_first_sub(rec, "245", "a")),
        "author": _clean(author),
        "isbn": _first_sub(rec, "020", "a"),
        "edition": _clean(_first_sub(rec, "250", "a")),
        "publisher": _clean(_first_sub(rec, "264", "b") or _first_sub(rec, "260", "b")),
        "publication_year": _year(rec),
        "description": _clean(_first_sub(rec, "520", "a")),
        "cover_url": cover[:500] if cover else None,
        "lc_classification": _clean(lc),
        "dewey_decimal": _clean(dewey),
        "call_number": _clean(lc) or _clean(dewey),
        "subjects": subject_str[:500] if subject_str else None,
    }
    return {k: v for k, v in out.items() if v is not None}
