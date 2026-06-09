# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Scan response payloads for patron PII leaking onto unauthenticated surfaces."""
import re
from dataclasses import dataclass

_EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
_PHONE = re.compile(r"\b\d{3}[-.\s]\d{3}[-.\s]\d{4}\b")

# Field names that should never appear on an anon/public surface.
_SENSITIVE_FIELDS = {
    "date_of_birth", "dob", "ssn", "borrowing_history", "checkout_history",
    "reading_history", "home_address", "street_address", "address", "phone",
    "phone_number", "barcode", "library_card_number", "card_number", "pin",
    "password_hash", "notes", "fines", "fine_amount",
}
_BARCODE_FIELDS = {"barcode", "library_card_number", "card_number"}


@dataclass
class PiiHit:
    kind: str   # email | phone | barcode_field | sensitive_field
    detail: str


def _walk(obj, path=""):
    if isinstance(obj, dict):
        for k, v in obj.items():
            yield ("key", str(k), v)
            yield from _walk(v, f"{path}.{k}")
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            yield from _walk(v, f"{path}[{i}]")


def scan_pii(payload) -> list[PiiHit]:
    hits: list[PiiHit] = []
    for kind, key, value in _walk(payload):
        if kind != "key":
            continue
        lk = key.lower()
        if lk in _BARCODE_FIELDS and value not in (None, ""):
            hits.append(PiiHit("barcode_field", key))
        elif lk in _SENSITIVE_FIELDS and value not in (None, "", [], {}):
            hits.append(PiiHit("sensitive_field", key))
        if isinstance(value, str):
            if _EMAIL.search(value):
                hits.append(PiiHit("email", value[:60]))
            if _PHONE.search(value):
                hits.append(PiiHit("phone", value[:30]))
    return hits
