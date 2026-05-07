# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Local conftest for legal API tests.

Ensures legal routers are registered before tests run,
since the FastAPI startup event may not fire in test mode.
"""

import pytest
from httpx import AsyncClient, ASGITransport


@pytest.fixture
async def client(test_db):
    """Create test client with legal routers explicitly registered.

    Overrides the global client fixture to ensure register_all_routers
    is called, since FastAPI's on_event("startup") may not fire
    during ASGI transport-based testing.
    """
    from app.core.database import get_db
    from app.main import app
    from app.api.v1.registry import register_all_routers

    # Ensure all routers (including legal) are registered
    register_all_routers(app)

    async def override_get_db():
        yield test_db

    app.dependency_overrides[get_db] = override_get_db

    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as test_client:
            yield test_client
    finally:
        try:
            app.dependency_overrides.clear()
        except Exception:
            pass
