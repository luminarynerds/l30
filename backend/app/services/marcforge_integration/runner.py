"""Glue between marcforge and the copy-catalog endpoints: build a marcforge Config
that uses L30's Redis authority cache, serialize the reviewed record for the Redis
preview store, and shape the preview payload for the UI.
"""
from __future__ import annotations
import io
from pymarc import Record, parse_xml_to_array, marcxml
from marcforge.config import Config
from app.services.marcforge_integration.authority_cache import RedisAuthorityCache
from app.services.marcforge_integration.marc_mapping import marc_to_catalog_fields

PREVIEW_TTL_SECONDS = 15 * 60


def build_config(redis) -> Config:
    return Config(authority_cache=RedisAuthorityCache(redis), authority_timeout=5.0)


def record_to_marcxml(rec: Record) -> str:
    return marcxml.record_to_xml(rec, namespace=True).decode("utf-8")


def marcxml_to_record(xml: str) -> Record:
    arr = parse_xml_to_array(io.BytesIO(xml.encode("utf-8")))
    return arr[0]


def build_preview_payload(rec: Record, *, decision: str, confidence: float,
                          flags: list, subjects: list) -> dict:
    return {
        "bib": marc_to_catalog_fields(rec),
        "decision": decision,
        "confidence": confidence,
        "flags": flags,
        "subjects": subjects,
    }
