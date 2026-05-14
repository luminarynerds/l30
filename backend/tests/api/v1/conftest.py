# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Conftest that ensures API routers are registered before endpoint tests."""

import pytest


@pytest.fixture(autouse=True)
def _ensure_routers_registered():
    """Ensure API routers are mounted before endpoint tests.

    Importing app.main triggers register_all_routers(app, ...) at module
    import time (see app/main.py), so this fixture just needs to perform
    the import once. The previous implementation referenced a
    nonexistent _routers_registered guard that broke fixture setup.
    """
    from app.main import app  # noqa: F401
