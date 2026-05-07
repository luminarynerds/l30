# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Unit tests for drift_checks.import_health helper functions."""

import sys
from pathlib import Path

# Ensure scripts dir is importable
sys.path.insert(0, str(Path(__file__).parent.parent.parent / "scripts"))

from drift_checks.import_health import parse_lazy_imports


class TestParseLazyImports:
    def test_single_import(self):
        code = "auth = _lazy_import('app.api.v1.auth')"
        result = parse_lazy_imports(code)
        assert result == ["app.api.v1.auth"]

    def test_multiple_imports(self):
        code = (
            "auth = _lazy_import('app.api.v1.auth')\n"
            "catalog = _lazy_import('app.api.v1.catalog')\n"
            "staff = _lazy_import('app.api.v1.staff')\n"
        )
        result = parse_lazy_imports(code)
        assert result == [
            "app.api.v1.auth",
            "app.api.v1.catalog",
            "app.api.v1.staff",
        ]

    def test_double_quotes(self):
        code = 'auth = _lazy_import("app.api.v1.auth")'
        result = parse_lazy_imports(code)
        assert result == ["app.api.v1.auth"]

    def test_no_imports(self):
        code = "# just a comment\nfoo = bar()\n"
        result = parse_lazy_imports(code)
        assert result == []

    def test_nested_module_path(self):
        code = "staff_rooms = _lazy_import('app.api.v1.staff.rooms')"
        result = parse_lazy_imports(code)
        assert result == ["app.api.v1.staff.rooms"]

    def test_ignores_non_lazy_imports(self):
        code = (
            "import app.api.v1.auth\n"
            "from app.api.v1 import catalog\n"
            "auth = _lazy_import('app.api.v1.auth')\n"
        )
        result = parse_lazy_imports(code)
        assert result == ["app.api.v1.auth"]

    def test_empty_string(self):
        assert parse_lazy_imports("") == []
