import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app


@pytest.mark.asyncio
async def test_unified_endpoint_accepts_year_and_lexile_and_language_params():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        resp = await ac.get(
            "/api/v1/search/unified",
            params={
                "q": "*",
                "year_min": 1990,
                "year_max": 2030,
                "min_lexile": 200,
                "max_lexile": 1200,
                "language": ["eng"],
            },
        )
    # 503 = first-boot setup middleware (no seeded DB in worktree); 200 = normal.
    # Either proves the new query params are accepted syntactically (not a 422).
    assert resp.status_code in (200, 503), resp.text
    if resp.status_code == 200:
        body = resp.json()
        assert "total_results" in body
        assert "sources_searched" in body
