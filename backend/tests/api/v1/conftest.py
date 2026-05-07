# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Conftest that ensures API routers are registered before endpoint tests."""

import pytest


@pytest.fixture(autouse=True)
def _ensure_routers_registered():
    """Register all API routers so endpoint tests don't get 404s.

    The main app registers routers lazily in the startup event, which
    isn't triggered by httpx's ASGITransport. This fixture forces
    registration before every test in this directory.
    """
    from app.main import app, _routers_registered
    import app.main as main_module

    if not main_module._routers_registered:
        from app.api.v1.registry import register_all_routers
        register_all_routers(app)
        main_module._routers_registered = True
