# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Shared parser for the denormalized ``catalog_items.subjects`` text column.

Production data has accumulated three shapes across the table's history:

- comma-delimited:    ``"Fiction, Memoir"``
- semicolon-delimited: ``"Fiction; Memoir"``
- Python array literal: ``"['Fiction', 'Memoir']"`` (from a long-ago import)

Before this helper, four services parsed the column independently with
``.split(",")``, missing the semicolon and array-literal cases and producing
different downstream views of the same row. ``catalog_marc_service`` had a
correct ``re.split(r"[,;]", ...)`` implementation as far back as the MARC
export work; the other paths drifted.

The helper is intentionally permissive: malformed inputs (unterminated lists,
nested quotes) fall through to the comma/semicolon split. It never raises.
"""
from __future__ import annotations

import ast
import re

_DELIMITER = re.compile(r"[,;]")


def parse_subjects_field(raw: str | None) -> list[str]:
    """Return a list of clean subject strings parsed from ``raw``.

    Handles three production shapes:

    1. Python array literal ``"['Fiction', 'Memoir']"`` -- parsed via
       ``ast.literal_eval``.
    2. Comma- or semicolon-delimited text -- split on ``[,;]``.

    Each parsed value is stripped of whitespace; empty values are dropped.
    Returns ``[]`` for ``None`` or empty input.
    """
    if not raw:
        return []
    text = raw.strip()
    if not text:
        return []

    # Array-literal shape: try ``ast.literal_eval`` first. Fall through to
    # the delimiter split if the literal is malformed (mismatched quotes,
    # nested commas without quoting, etc.) -- callers always get *something*.
    if text.startswith("[") and text.endswith("]"):
        try:
            parsed = ast.literal_eval(text)
        except (ValueError, SyntaxError):
            parsed = None
        if isinstance(parsed, (list, tuple)):
            return [str(s).strip() for s in parsed if str(s).strip()]

    return [s.strip() for s in _DELIMITER.split(text) if s.strip()]
