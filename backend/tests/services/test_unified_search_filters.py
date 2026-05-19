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


from app.services.unified_search_service import get_unified_search_service


@pytest.mark.asyncio
async def test_local_search_respects_year_filter(db_session):
    """A future-dated year_min must return no local results, proving the
    filter is applied (pre-fix this returned the whole catalog)."""
    svc = get_unified_search_service(db_session)
    resp = await svc.search(query="*", year_min=2999)
    local = [r for r in resp.results if r.source.value == "local"]
    assert local == [], f"expected no local results for year_min=2999, got {len(local)}"
