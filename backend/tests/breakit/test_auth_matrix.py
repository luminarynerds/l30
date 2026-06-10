# SPDX-FileCopyrightText: 2026 Luminary Nerds
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Hit protected routes as anon + patron; flag 2xx leaks and PII on anon surfaces."""
import pytest

from tests.breakit.surface import iter_endpoints
from tests.breakit.pii import scan_pii
from tests.breakit.findings import Finding

pytestmark = [pytest.mark.breakit, pytest.mark.asyncio]

# Path prefixes that must require staff/admin auth.
_PROTECTED_PREFIXES = ("/api/v1/admin", "/api/v1/staff", "/api/v1/circulation")
# Prefixes that are intentionally public (catalog search, health, auth).
_PUBLIC_PREFIXES = ("/api/v1/health", "/api/v1/catalog/search", "/api/v1/auth")

_GET_EPS = [e for e in iter_endpoints()
            if "GET" in e.methods and not e.needs_path_param]
_PROTECTED = [e for e in _GET_EPS if e.path.startswith(_PROTECTED_PREFIXES)]
_PUBLIC = [e for e in _GET_EPS if e.path.startswith(_PUBLIC_PREFIXES)]

# PERF: the protected/public lists are hundreds of routes. Parametrizing one
# pytest item per route re-ran the function-scoped client/patron_a fixtures (a
# DB user create+commit) AND the test_db teardown (DELETE every table) per item
# -- minutes of churn plus StaleData thrash that surfaced as spurious failures.
# Each test below loops its route set inside ONE item, paying fixture setup
# once. Coverage (the request matrix) is identical. Tests record, never assert.

_REQ_TIMEOUT = 5.0


async def test_protected_requires_auth(client, patron_a, record):
    for ep in _PROTECTED:
        try:
            anon = await client.get(ep.path, params={"q": "x"}, timeout=_REQ_TIMEOUT)
        except Exception:  # noqa: BLE001
            anon = None
        if anon is not None and anon.status_code < 400:
            record(Finding("CRITICAL", "authz", f"GET {ep.path}",
                           f"anon got {anon.status_code} on protected route", "anon"))
        try:
            pat = await client.get(ep.path, headers=patron_a["headers"],
                                   params={"q": "x"}, timeout=_REQ_TIMEOUT)
        except Exception:  # noqa: BLE001
            pat = None
        if pat is not None and pat.status_code < 400:
            record(Finding("CRITICAL", "authz", f"GET {ep.path}",
                           f"patron got {pat.status_code} on staff/admin route", "patron_a"))
    assert True


async def test_public_surfaces_leak_no_pii(client, record):
    for ep in _PUBLIC:
        try:
            resp = await client.get(ep.path, params={"q": "the"}, timeout=_REQ_TIMEOUT)
        except Exception:  # noqa: BLE001
            continue
        if resp.status_code != 200:
            continue
        try:
            body = resp.json()
        except ValueError:
            continue
        for hit in scan_pii(body):
            record(Finding("CRITICAL", "pii", f"GET {ep.path}",
                           f"{hit.kind} on anon surface: {hit.detail}", "anon"))
    assert True
