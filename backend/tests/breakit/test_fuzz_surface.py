# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Fire adversarial payloads at every endpoint as anon + authed; 500 = finding."""
import pytest

from tests.breakit.surface import iter_endpoints
from tests.breakit.corpus import mutations
from tests.breakit.findings import Finding

pytestmark = [pytest.mark.breakit, pytest.mark.asyncio]

_WRITE = {"POST", "PUT", "PATCH", "DELETE"}
_ENDPOINTS = [e for e in iter_endpoints() if not e.needs_path_param]

# OPTIMIZATION (blind write fuzz): mutations(None) yields ~9 generic shapes,
# one of which (oversized_string -> a 100KB body) is by far the slowest request
# and the least likely to expose a *crash* (it almost always 413/422s at
# validation). With ~824 write methods x 2 actors, every extra blind mutation
# is ~1650 full ASGI round-trips. Keep only the high-signal crash shapes:
# empty body, wrong container type, and one nasty unicode string. This drops
# the blind write matrix ~2x while still hitting the type-confusion and
# bad-input paths that actually 500.
_BLIND_WRITE_LABELS = {"empty_object", "garbage_object", "array_for_object", "nasty_string_2"}


def _blind_write_mutations():
    return [m for m in mutations(None) if m.label in _BLIND_WRITE_LABELS]


async def test_tester_selfcheck(client):
    """A known-good request 2xx and a known-bad 422 (not 500): the tester works."""
    good = await client.get("/api/v1/catalog/search", params={"q": "the"})
    assert good.status_code == 200
    bad = await client.post("/api/v1/auth/login", json={"nonsense": True})
    assert bad.status_code in (400, 422), f"expected validation, got {bad.status_code}"


# Per-request wall clock. Some endpoints make unbounded outbound calls (a
# live Gutenberg search took ~43s with no timeout). Cap each probe so one
# slow route cannot stall the whole sweep; a timeout is itself a finding (an
# uncapped external call is a DoS surface).
_REQ_TIMEOUT = 5.0


async def _probe(req, method, path, headers, json_body):
    """Issue one request, returning (resp, exc). Never raises."""
    try:
        if method == "GET":
            resp = await req(path, headers=headers, params={"q": "x"},
                             timeout=_REQ_TIMEOUT)
        else:
            resp = await req(path, headers=headers, json=json_body,
                             timeout=_REQ_TIMEOUT)
        return resp, None
    except Exception as exc:  # noqa: BLE001 - unhandled = the finding
        return None, exc


async def _fuzz_one(ep, client, patron_headers, record):
    for method in sorted(ep.methods & (_WRITE | {"GET"})):
        for actor, headers in (("anon", {}), ("patron_a", patron_headers)):
            req = getattr(client, method.lower())
            # OPTIMIZATION: a GET carries no request body, so every mutation
            # would fire an identical request (~9x redundant work). Fire GET
            # EXACTLY ONCE per actor; only loop mutations for write methods
            # that actually have a body to mutate.
            if method == "GET":
                resp, exc = await _probe(req, method, ep.path, headers, None)
                if exc is not None:
                    record(Finding("HIGH", "crash", f"{method} {ep.path}",
                                   f"exception {type(exc).__name__}: {exc} (get)", actor))
                elif resp.status_code >= 500:
                    record(Finding("HIGH", "crash", f"{method} {ep.path}",
                                   f"{resp.status_code} on get: {resp.text[:160]}", actor))
                elif resp.status_code == 404:
                    record(Finding("LOW", "drift", f"{method} {ep.path}",
                                   "known route 404s (deploy drift?)", actor))
                continue
            for mut in _blind_write_mutations():
                resp, exc = await _probe(req, method, ep.path, headers, mut.payload)
                if exc is not None:
                    record(Finding("HIGH", "crash", f"{method} {ep.path}",
                                   f"exception {type(exc).__name__}: {exc} ({mut.label})", actor))
                    continue
                if resp.status_code >= 500:
                    record(Finding("HIGH", "crash", f"{method} {ep.path}",
                                   f"{resp.status_code} on {mut.label}: {resp.text[:160]}", actor))


async def test_fuzz_surface(client, patron_a, record):
    """Sweep the whole no-path-param surface in ONE test.

    PERF: the surface is ~2k endpoints. Parametrizing one pytest item per
    endpoint re-ran the function-scoped ``client``/``patron_a`` fixtures (a DB
    user create+commit) AND the ``test_db`` teardown (DELETE every table)
    ~2k times -- minutes of fixture churn plus StaleDataError thrash. Looping
    all endpoints inside a single test pays that setup ONCE while firing the
    identical request matrix. The test never fails; it records. Findings drive
    the verdict.
    """
    patron_headers = patron_a["headers"]
    for ep in _ENDPOINTS:
        await _fuzz_one(ep, client, patron_headers, record)
    assert True
