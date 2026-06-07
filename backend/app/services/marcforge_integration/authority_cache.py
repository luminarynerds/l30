"""Redis-backed implementation of marcforge's authority CacheBackend contract.

marcforge distinguishes three states (see marcforge README):
  - a str URI      -> the heading resolved
  - None           -> a *validated negative* (confirmed NOT in LCSH)
  - the MISS sentinel -> the label has NEVER been looked up

Returning None on a Redis miss would be WRONG: marcforge reads it as a validated
negative and suppresses the lookup, silently breaking authority validation. So a
Redis miss (redis.get -> None) must map to MISS; a stored negative is encoded with
a sentinel string.
"""
from __future__ import annotations
from marcforge.authority.cache import MISS

_KEY = "marcforge:lcsh:{label}"
_NEG = "\x00neg"          # encodes a validated-negative (distinct from a real URI)
_TTL = 60 * 60 * 24 * 30  # 30 days; LCSH labels are stable


class RedisAuthorityCache:
    """Implements marcforge's CacheBackend (async get/set) over L30's redis.

    Tolerates redis being None/down: get -> MISS (forces a live id.loc.gov lookup),
    set -> no-op. Validation still works, just uncached.
    """
    def __init__(self, redis):
        self._redis = redis

    async def get(self, key: str):
        if self._redis is None:
            return MISS
        try:
            raw = await self._redis.get(_KEY.format(label=key))
        except Exception:
            return MISS
        if raw is None:
            return MISS          # never seen
        return None if raw == _NEG else raw

    async def set(self, key: str, value: str | None) -> None:
        if self._redis is None:
            return
        try:
            await self._redis.setex(_KEY.format(label=key), _TTL,
                                    _NEG if value is None else value)
        except Exception:
            return
