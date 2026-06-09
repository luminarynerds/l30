# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
import pytest
from tests.breakit.surface import iter_endpoints, Endpoint

pytestmark = pytest.mark.breakit


def test_returns_endpoints_with_method_and_path():
    eps = iter_endpoints()
    assert len(eps) > 50  # L30 has a large surface
    assert all(isinstance(e, Endpoint) for e in eps)
    health = [e for e in eps if e.path == "/api/v1/health"]
    assert health and "GET" in health[0].methods


def test_skips_non_api_and_docs_routes():
    eps = iter_endpoints()
    paths = {e.path for e in eps}
    assert "/openapi.json" not in paths
    assert "/docs" not in paths
