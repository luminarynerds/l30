# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Analyze-only ILS sample inspection for the Setup Planner.

Reuses MigrationWizardService parsers + mapping detectors. Does NOT create a
MigrationJob, write to the DB, or persist the uploaded file. Pure, in-memory.
"""
from app.services.import_service.constants import (
    CATALOG_ALL_FIELDS,
    CATALOG_REQUIRED_FIELDS,
    PATRON_ALL_FIELDS,
    PATRON_REQUIRED_FIELDS,
)
from app.services.migration_wizard_service import MigrationWizardService

MAX_BYTES = 5 * 1024 * 1024  # 5 MB


def _coverage(mapping_values: set[str], target: set[str], required: set[str]) -> dict:
    return {
        "mapped": sorted(target & mapping_values),
        "unmapped": sorted(target - mapping_values),
        "missing_required": sorted(required - mapping_values),
    }


def analyze_sample(content: bytes, source_system: str, filename: str) -> dict:
    if len(content) > MAX_BYTES:
        raise ValueError("File exceeds 5MB limit")

    if source_system == "sirsi":
        rows, columns = MigrationWizardService._parse_sirsi_csv(content)
        suggested = MigrationWizardService._sirsi_field_mapping(columns)
    elif source_system == "koha":
        rows, columns = MigrationWizardService._parse_koha_csv(content)
        suggested = MigrationWizardService._koha_field_mapping(columns)
    else:
        rows, columns = MigrationWizardService._parse_generic_csv(content)
        suggested = {}

    mapping_values = set(suggested.values())
    warnings: list[str] = []
    if not columns:
        warnings.append("No columns detected (is this a CSV with a header row?)")

    return {
        "detected_columns": list(columns),
        "total_rows": len(rows),
        "sample_rows": rows[:5],
        "suggested_mapping": suggested,
        "source_system_detected": source_system if source_system in ("sirsi", "koha") else "csv",
        "warnings": warnings,
        "coverage": {
            "patrons": _coverage(mapping_values, PATRON_ALL_FIELDS, PATRON_REQUIRED_FIELDS),
            "catalog": _coverage(mapping_values, CATALOG_ALL_FIELDS, CATALOG_REQUIRED_FIELDS),
        },
    }
