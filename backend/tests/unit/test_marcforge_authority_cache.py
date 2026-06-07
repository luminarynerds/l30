import pytest
from marcforge.authority.cache import MISS
from app.services.marcforge_integration.authority_cache import RedisAuthorityCache


class FakeRedis:
    def __init__(self): self.store = {}
    async def get(self, k): return self.store.get(k)
    async def setex(self, k, ttl, v): self.store[k] = v


@pytest.mark.asyncio
async def test_miss_for_never_seen():
    c = RedisAuthorityCache(FakeRedis())
    assert await c.get("Cooking") is MISS


@pytest.mark.asyncio
async def test_hit_roundtrip():
    c = RedisAuthorityCache(FakeRedis())
    await c.set("Cooking", "http://id/Cooking")
    assert await c.get("Cooking") == "http://id/Cooking"


@pytest.mark.asyncio
async def test_negative_is_none_not_miss():
    c = RedisAuthorityCache(FakeRedis())
    await c.set("Nope", None)             # validated negative
    assert await c.get("Nope") is None    # NOT MISS
    assert await c.get("Other") is MISS   # never seen


@pytest.mark.asyncio
async def test_none_redis_is_safe_miss():
    c = RedisAuthorityCache(None)         # redis down
    assert await c.get("X") is MISS       # forces a live lookup, never crashes
    await c.set("X", "http://id/X")       # no-op, no crash
