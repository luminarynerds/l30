<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Z39.50/SRU Cross-Source Failover Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** When LOC's SRU is down/empty, fail over to K10plus + Libris (parallel) so a first-time ISBN/title/author lookup still returns a MARC record, within the 60s nginx edge.

**Architecture:** Keep `_sru_search` as the per-source workhorse (retry + stale-cache + status reporting). Failover orchestration lives in `_search_dispatch`: LOC first, then K10plus+Libris concurrently under a 55s total budget; prefer K10plus; fallback records tagged `is_fallback`.

**Tech Stack:** Python 3.12, FastAPI, httpx (async), pymarc, ElementTree, asyncio, redis.asyncio.

**Spec:** `docs/superpowers/specs/2026-05-29-l30-z3950-cross-source-failover-design.md`

## Execution conventions (L30 host)
- Code lives at `/opt/l30/backend/app/services/z3950_service.py`. Edit there.
- Run tests on the HOST venv (pytest is NOT in the image):
  `PII_ENCRYPTION_ENABLED=false /opt/l30/backend/.venv/bin/python -m pytest <args> -p no:cacheprovider`
- Commit with `git -C /opt/l30 ...` on branch `feat/library-skills-integration`.
- After all tasks: build + recreate `l30-backend` per the l30-deploy skill; do NOT `git pull`.

## File Structure
- Modify `backend/app/services/z3950_service.py` — adapters, generalized CQL builder, `_sru_search` params, `_failover_search`, `_search_dispatch` orchestration, constants, `import time`.
- Modify `backend/tests/test_z3950_service.py` — failover test matrix.
- Verify `backend/app/api/v1/z3950_cataloging.py` — passes `source`/`is_fallback` through (Task 6).

---

### Task 1: Source adapters, generalized CQL builder, constants

**Files:**
- Modify: `backend/app/services/z3950_service.py`
- Test: `backend/tests/test_z3950_service.py`

- [ ] **Step 1: Write failing tests for the generalized CQL builder**

Append to `tests/test_z3950_service.py`:
```python
class TestPerSourceCQL:
    def test_loc_indexes(self):
        from app.services.z3950_service import _build_cql_query, _LOC_CQL
        q = _build_cql_query(_LOC_CQL, isbn="9780262033848")
        assert q == 'bath.isbn = "9780262033848"'

    def test_k10plus_indexes(self):
        from app.services.z3950_service import _build_cql_query, _SRU_FALLBACK_SOURCES
        k10 = next(s for s in _SRU_FALLBACK_SOURCES if s["name"] == "K10plus")
        q = _build_cql_query(k10["cql"], title="algorithms")
        assert q == 'pica.tit = "algorithms"'

    def test_libris_author_index(self):
        from app.services.z3950_service import _build_cql_query, _SRU_FALLBACK_SOURCES
        lib = next(s for s in _SRU_FALLBACK_SOURCES if s["name"] == "Libris")
        q = _build_cql_query(lib["cql"], author="cormen")
        assert q == 'bath.personalName = "cormen"'
```

- [ ] **Step 2: Run, verify fail**

Run: `PII_ENCRYPTION_ENABLED=false /opt/l30/backend/.venv/bin/python -m pytest backend/tests/test_z3950_service.py::TestPerSourceCQL -p no:cacheprovider`
Expected: FAIL (ImportError: `_LOC_CQL` / `_SRU_FALLBACK_SOURCES` not defined).

- [ ] **Step 3: Add `import time`, constants, adapters; generalize `_build_cql_query`**

In `z3950_service.py`, add `import time` near the top imports (after `import re`).

Add constants near the other `_SRU_*` constants:
```python
# Cross-source failover (see specs/2026-05-29-l30-z3950-cross-source-failover-design.md)
_SRU_TOTAL_BUDGET_SECONDS = 55.0      # under nginx /api/ proxy_read_timeout (60s)
_SRU_MIN_FALLBACK_BUDGET = 10.0       # skip fallbacks if less than this remains
_SRU_FALLBACK_TIMEOUT = 18.0          # per fallback source
_SRU_FALLBACK_MAX_ATTEMPTS = 1

# CQL index maps (verified live 2026-05-29; all return recordSchema=marcxml)
_LOC_CQL = {"isbn": "bath.isbn", "title": "dc.title", "author": "dc.creator"}
_SRU_FALLBACK_SOURCES = [
    {
        "name": "K10plus",
        "sru_url": os.getenv("Z3950_K10PLUS_SRU_URL", "https://sru.k10plus.de/opac-de-627"),
        "cql": {"isbn": "pica.isb", "title": "pica.tit", "author": "pica.per"},
    },
    {
        "name": "Libris",
        "sru_url": os.getenv("Z3950_LIBRIS_SRU_URL", "https://libris.kb.se/sru/libris"),
        "cql": {"isbn": "bath.isbn", "title": "bath.title", "author": "bath.personalName"},
    },
]
```

Replace the existing module-level `_build_cql_query` with an index-map version:
```python
def _build_cql_query(
    indexes: Dict[str, str],
    isbn: Optional[str] = None,
    title: Optional[str] = None,
    author: Optional[str] = None,
) -> Optional[str]:
    clauses = []
    if isbn:
        clauses.append(f'{indexes["isbn"]} = "{_escape_cql(isbn)}"')
    if title:
        clauses.append(f'{indexes["title"]} = "{_escape_cql(title)}"')
    if author:
        clauses.append(f'{indexes["author"]} = "{_escape_cql(author)}"')
    if not clauses:
        return None
    return " AND ".join(clauses)
```

(The only current caller is `_search_dispatch`; it is rewritten in Task 4. Until then the
module still imports cleanly because the call site is updated in the same edit pass —
if executing strictly task-by-task, temporarily update the `_search_dispatch` SRU call to
`_build_cql_query(_LOC_CQL, isbn=isbn, title=title, author=author)` now to keep it green.)

- [ ] **Step 4: Run, verify pass**

Run: `PII_ENCRYPTION_ENABLED=false /opt/l30/backend/.venv/bin/python -m pytest backend/tests/test_z3950_service.py -p no:cacheprovider`
Expected: PASS (TestPerSourceCQL + all existing tests).

- [ ] **Step 5: Commit**
```bash
git -C /opt/l30 add backend/app/services/z3950_service.py backend/tests/test_z3950_service.py
git -C /opt/l30 commit -m "feat(z3950): per-source CQL index maps + fallback source registry"
```

---

### Task 2: Extend `_sru_search` with report_status, is_fallback, timeout, max_attempts

**Files:**
- Modify: `backend/app/services/z3950_service.py` (`_sru_search`)
- Test: `backend/tests/test_z3950_service.py`

- [ ] **Step 1: Write failing tests**

Append:
```python
class TestSruSearchParams:
    @pytest.mark.asyncio
    async def test_is_fallback_stamped_on_records(self):
        from app.services import z3950_service as z3
        from app.services.z3950_service import Z3950Service
        svc = Z3950Service()
        xml = _build_sru_xml_response([_create_sample_marc_record(title="T", isbn="9780262033848")])
        resp = MagicMock(); resp.text = xml; resp.raise_for_status = MagicMock()
        with patch("app.services.z3950_service.httpx.AsyncClient") as cc, \
             patch("app.services.z3950_service._sru_cache_set", new=AsyncMock()), \
             patch("app.services.z3950_service._report_sru_recovered", new=AsyncMock()):
            c = AsyncMock(); c.get.return_value = resp
            c.__aenter__ = AsyncMock(return_value=c); c.__aexit__ = AsyncMock(return_value=False)
            cc.return_value = c
            res = await svc._sru_search("https://x/sru", 'bath.isbn = "9780262033848"', 1, "K10plus", is_fallback=True)
        assert res and res[0]["is_fallback"] is True
        assert res[0]["source"] == "K10plus"

    @pytest.mark.asyncio
    async def test_report_status_false_suppresses_degraded(self):
        from app.services import z3950_service as z3
        from app.services.z3950_service import Z3950Service, Z3950Error
        svc = Z3950Service()
        with patch("app.services.z3950_service.httpx.AsyncClient") as cc, \
             patch("app.services.z3950_service._report_sru_degraded", new=AsyncMock()) as rep, \
             patch("app.services.z3950_service._sru_cache_get", new=AsyncMock(return_value=None)), \
             patch("app.services.z3950_service.asyncio.sleep", new=AsyncMock()):
            c = AsyncMock(); c.get.side_effect = z3.httpx.ConnectError("down")
            c.__aenter__ = AsyncMock(return_value=c); c.__aexit__ = AsyncMock(return_value=False)
            cc.return_value = c
            with pytest.raises(Z3950Error):
                await svc._sru_search("https://x/sru", 'q', 1, "K10plus",
                                      report_status=False, max_attempts=1)
            rep.assert_not_awaited()
```

- [ ] **Step 2: Run, verify fail**

Run: `PII_ENCRYPTION_ENABLED=false /opt/l30/backend/.venv/bin/python -m pytest backend/tests/test_z3950_service.py::TestSruSearchParams -p no:cacheprovider`
Expected: FAIL (`_sru_search() got an unexpected keyword argument 'is_fallback'`).

- [ ] **Step 3: Update `_sru_search` signature + body**

Change the signature to:
```python
    async def _sru_search(
        self, sru_url: str, cql_query: str, max_results: int, source_name: str,
        *, report_status: bool = True, is_fallback: bool = False,
        timeout: float = _SRU_TIMEOUT_SECONDS, max_attempts: int = _SRU_MAX_ATTEMPTS,
    ) -> List[Dict]:
```
In the body:
- Replace `httpx.AsyncClient(timeout=_SRU_TIMEOUT_SECONDS)` with `httpx.AsyncClient(timeout=timeout)`.
- Replace every `range(_SRU_MAX_ATTEMPTS)` / `_SRU_MAX_ATTEMPTS - 1` / `{_SRU_MAX_ATTEMPTS}` in this method with the local `max_attempts`.
- Guard BOTH `await _report_sru_degraded(...)` calls: `if report_status: await _report_sru_degraded(...)`.
- Where records are built, add `record_dict["is_fallback"] = is_fallback` right after `record_dict["source"] = source_name`.
- Leave `_report_sru_recovered` / `_sru_cache_set` calls as-is (they no-op for fallbacks because fallbacks pass empty/own keys; recovered is cheap). NOTE: to avoid a fallback marking LOC recovered, keep `_report_sru_recovered(source_name)` keyed by `source_name` — it only clears that source's own (nonexistent) flag, harmless.

- [ ] **Step 4: Run, verify pass**

Run: `PII_ENCRYPTION_ENABLED=false /opt/l30/backend/.venv/bin/python -m pytest backend/tests/test_z3950_service.py -p no:cacheprovider`
Expected: PASS (new + existing; existing LOC tests still green because defaults preserve old behavior).

- [ ] **Step 5: Commit**
```bash
git -C /opt/l30 add backend/app/services/z3950_service.py backend/tests/test_z3950_service.py
git -C /opt/l30 commit -m "feat(z3950): _sru_search report_status/is_fallback/timeout/max_attempts params"
```

---

### Task 3: `_failover_search` helper (parallel K10plus + Libris, prefer order)

**Files:**
- Modify: `backend/app/services/z3950_service.py` (new method on `Z3950Service`)
- Test: `backend/tests/test_z3950_service.py`

- [ ] **Step 1: Write failing tests**

Append:
```python
class TestFailoverHelper:
    def _resp(self, xml):
        r = MagicMock(); r.text = xml; r.raise_for_status = MagicMock(); return r

    def _client_by_url(self, mapping):
        # mapping: substring -> ("xml", text) or ("err",)
        import app.services.z3950_service as z3
        def getter(url, *a, **k):
            for sub, beh in mapping.items():
                if sub in url:
                    if beh[0] == "err":
                        raise z3.httpx.ConnectError("down")
                    return self._resp(beh[1])
            raise z3.httpx.ConnectError("unmapped")
        c = AsyncMock(); c.get.side_effect = getter
        c.__aenter__ = AsyncMock(return_value=c); c.__aexit__ = AsyncMock(return_value=False)
        return c

    @pytest.mark.asyncio
    async def test_prefers_k10plus_when_both_return(self):
        from app.services.z3950_service import Z3950Service
        svc = Z3950Service()
        k = _build_sru_xml_response([_create_sample_marc_record(title="K", isbn="9780262033848")])
        l = _build_sru_xml_response([_create_sample_marc_record(title="L", isbn="9780262033848")])
        client = self._client_by_url({"k10plus": ("xml", k), "libris": ("xml", l)})
        with patch("app.services.z3950_service.httpx.AsyncClient", return_value=client), \
             patch("app.services.z3950_service._sru_cache_set", new=AsyncMock()), \
             patch("app.services.z3950_service._sru_cache_get", new=AsyncMock(return_value=None)), \
             patch("app.services.z3950_service._report_sru_recovered", new=AsyncMock()):
            res = await svc._failover_search(isbn="9780262033848", title=None, author=None,
                                             max_results=1, budget=18.0)
        assert res and res[0]["source"] == "K10plus" and res[0]["is_fallback"] is True

    @pytest.mark.asyncio
    async def test_falls_through_to_libris_when_k10plus_empty(self):
        from app.services.z3950_service import Z3950Service
        svc = Z3950Service()
        empty = _build_sru_xml_response([])
        l = _build_sru_xml_response([_create_sample_marc_record(title="L", isbn="9780262033848")])
        client = self._client_by_url({"k10plus": ("xml", empty), "libris": ("xml", l)})
        with patch("app.services.z3950_service.httpx.AsyncClient", return_value=client), \
             patch("app.services.z3950_service._sru_cache_set", new=AsyncMock()), \
             patch("app.services.z3950_service._sru_cache_get", new=AsyncMock(return_value=None)), \
             patch("app.services.z3950_service._report_sru_recovered", new=AsyncMock()):
            res = await svc._failover_search(isbn="9780262033848", title=None, author=None,
                                             max_results=1, budget=18.0)
        assert res and res[0]["source"] == "Libris"

    @pytest.mark.asyncio
    async def test_returns_empty_when_all_fail(self):
        from app.services.z3950_service import Z3950Service
        svc = Z3950Service()
        client = self._client_by_url({"k10plus": ("err",), "libris": ("err",)})
        with patch("app.services.z3950_service.httpx.AsyncClient", return_value=client), \
             patch("app.services.z3950_service._report_sru_degraded", new=AsyncMock()), \
             patch("app.services.z3950_service._sru_cache_get", new=AsyncMock(return_value=None)), \
             patch("app.services.z3950_service.asyncio.sleep", new=AsyncMock()):
            res = await svc._failover_search(isbn="9780262033848", title=None, author=None,
                                             max_results=1, budget=18.0)
        assert res == []
```

- [ ] **Step 2: Run, verify fail**

Run: `PII_ENCRYPTION_ENABLED=false /opt/l30/backend/.venv/bin/python -m pytest backend/tests/test_z3950_service.py::TestFailoverHelper -p no:cacheprovider`
Expected: FAIL (`'Z3950Service' object has no attribute '_failover_search'`).

- [ ] **Step 3: Implement `_failover_search`**

Add as a method on `Z3950Service` (right after `_search_dispatch`):
```python
    async def _failover_search(
        self, isbn, title, author, max_results: int, budget: float
    ) -> List[Dict]:
        timeout = min(budget, _SRU_FALLBACK_TIMEOUT)

        async def _one(src):
            query = _build_cql_query(src["cql"], isbn=isbn, title=title, author=author)
            if not query:
                return []
            return await self._sru_search(
                src["sru_url"], query, max_results, src["name"],
                report_status=False, is_fallback=True,
                timeout=timeout, max_attempts=_SRU_FALLBACK_MAX_ATTEMPTS,
            )

        outcomes = await asyncio.gather(
            *[_one(s) for s in _SRU_FALLBACK_SOURCES], return_exceptions=True
        )
        for src, res in zip(_SRU_FALLBACK_SOURCES, outcomes):
            if isinstance(res, list) and res:
                logger.info(f"SRU failover served result from {src['name']}")
                return res
            if isinstance(res, Exception):
                logger.warning(f"SRU failover source {src['name']} failed: {res}")
        return []
```

- [ ] **Step 4: Run, verify pass**

Run: `PII_ENCRYPTION_ENABLED=false /opt/l30/backend/.venv/bin/python -m pytest backend/tests/test_z3950_service.py::TestFailoverHelper -p no:cacheprovider`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**
```bash
git -C /opt/l30 add backend/app/services/z3950_service.py backend/tests/test_z3950_service.py
git -C /opt/l30 commit -m "feat(z3950): parallel _failover_search over K10plus + Libris"
```

---

### Task 4: Wire failover into `_search_dispatch` (LOC first, budget gate)

**Files:**
- Modify: `backend/app/services/z3950_service.py` (`_search_dispatch`)
- Test: `backend/tests/test_z3950_service.py`

- [ ] **Step 1: Write failing tests**

Append:
```python
class TestDispatchFailover:
    def _client_by_url(self, mapping):
        import app.services.z3950_service as z3
        def getter(url, *a, **k):
            for sub, beh in mapping.items():
                if sub in url:
                    if beh[0] == "err":
                        raise z3.httpx.ConnectError("down")
                    r = MagicMock(); r.text = beh[1]; r.raise_for_status = MagicMock(); return r
            raise z3.httpx.ConnectError("unmapped")
        c = AsyncMock(); c.get.side_effect = getter
        c.__aenter__ = AsyncMock(return_value=c); c.__aexit__ = AsyncMock(return_value=False)
        return c

    @pytest.mark.asyncio
    async def test_loc_success_no_failover(self):
        from app.services.z3950_service import Z3950Service
        svc = Z3950Service()
        loc = _build_sru_xml_response([_create_sample_marc_record(title="LOC", isbn="9780262033848")])
        client = self._client_by_url({"loc.gov": ("xml", loc), "k10plus": ("err",), "libris": ("err",)})
        with patch("app.services.z3950_service.httpx.AsyncClient", return_value=client), \
             patch("app.services.z3950_service._sru_cache_set", new=AsyncMock()), \
             patch("app.services.z3950_service._sru_cache_get", new=AsyncMock(return_value=None)), \
             patch("app.services.z3950_service._report_sru_recovered", new=AsyncMock()):
            res = await svc.search_by_isbn("9780262033848", source="loc")
        assert res and res[0]["source"] != "K10plus" and res[0].get("is_fallback") is False

    @pytest.mark.asyncio
    async def test_loc_down_fails_over(self):
        from app.services.z3950_service import Z3950Service
        svc = Z3950Service()
        k = _build_sru_xml_response([_create_sample_marc_record(title="K", isbn="9780262033848")])
        client = self._client_by_url({"loc.gov": ("err",), "k10plus": ("xml", k), "libris": ("err",)})
        with patch("app.services.z3950_service.httpx.AsyncClient", return_value=client), \
             patch("app.services.z3950_service._report_sru_degraded", new=AsyncMock()), \
             patch("app.services.z3950_service._sru_cache_set", new=AsyncMock()), \
             patch("app.services.z3950_service._sru_cache_get", new=AsyncMock(return_value=None)), \
             patch("app.services.z3950_service._report_sru_recovered", new=AsyncMock()), \
             patch("app.services.z3950_service.asyncio.sleep", new=AsyncMock()):
            res = await svc.search_by_isbn("9780262033848", source="loc")
        assert res and res[0]["source"] == "K10plus" and res[0]["is_fallback"] is True

    @pytest.mark.asyncio
    async def test_budget_exhausted_skips_failover(self):
        from app.services.z3950_service import Z3950Service
        import app.services.z3950_service as z3
        svc = Z3950Service()
        client = self._client_by_url({"loc.gov": ("err",), "k10plus": ("xml", "SHOULD-NOT-RUN"), "libris": ("err",)})
        called = {"failover": False}
        async def spy(*a, **k):
            called["failover"] = True; return []
        with patch("app.services.z3950_service.httpx.AsyncClient", return_value=client), \
             patch("app.services.z3950_service._report_sru_degraded", new=AsyncMock()), \
             patch("app.services.z3950_service._sru_cache_get", new=AsyncMock(return_value=None)), \
             patch("app.services.z3950_service.asyncio.sleep", new=AsyncMock()), \
             patch.object(z3, "_SRU_TOTAL_BUDGET_SECONDS", 0.0), \
             patch.object(Z3950Service, "_failover_search", new=spy):
            with pytest.raises(z3.Z3950Error):
                await svc.search_by_isbn("9780262033848", source="loc")
        assert called["failover"] is False
```

- [ ] **Step 2: Run, verify fail**

Run: `PII_ENCRYPTION_ENABLED=false /opt/l30/backend/.venv/bin/python -m pytest backend/tests/test_z3950_service.py::TestDispatchFailover -p no:cacheprovider`
Expected: FAIL (LOC-down test returns/raises instead of failing over; budget test sees failover called).

- [ ] **Step 3: Rewrite the SRU branch of `_search_dispatch`**

Replace the existing `else:` (SRU) branch of `_search_dispatch` with:
```python
        else:
            sru_url = config.get("sru_url")
            if not sru_url:
                logger.warning(
                    f"No SRU URL configured for {config['name']} and PyZ3950 unavailable"
                )
                return []
            deadline = time.monotonic() + _SRU_TOTAL_BUDGET_SECONDS
            primary_query = _build_cql_query(
                _LOC_CQL, isbn=isbn, title=title, author=author
            )
            if not primary_query:
                return []
            primary: List[Dict] = []
            primary_error: Optional[Z3950Error] = None
            try:
                primary = await self._sru_search(
                    sru_url, primary_query, max_results, config["name"]
                )
                if primary:
                    return primary
            except Z3950Error as exc:
                primary_error = exc
            # Failover only for the default LOC source, and only with budget left.
            if source == "loc":
                remaining = deadline - time.monotonic()
                if remaining >= _SRU_MIN_FALLBACK_BUDGET:
                    fallback = await self._failover_search(
                        isbn, title, author, max_results, remaining
                    )
                    if fallback:
                        return fallback
            # Nothing from LOC or failover: preserve today's contract
            # (empty list on no-results, re-raise on LOC error).
            if primary_error is not None:
                raise primary_error
            return primary
```

- [ ] **Step 4: Run full suite, verify pass**

Run: `PII_ENCRYPTION_ENABLED=false /opt/l30/backend/.venv/bin/python -m pytest backend/tests/test_z3950_service.py -p no:cacheprovider`
Expected: PASS (all classes). Existing `test_handles_connection_errors` STAYS GREEN: LOC's `Z3950Error` is caught, failover (mocked to also fail) returns nothing, so the original `Z3950Error` is re-raised — same contract as before. Existing `TestZ3950Search` tests mock LOC returning results, so failover never triggers.

- [ ] **Step 5: Commit**
```bash
git -C /opt/l30 add backend/app/services/z3950_service.py backend/tests/test_z3950_service.py
git -C /opt/l30 commit -m "feat(z3950): LOC-first then parallel failover in _search_dispatch under budget"
```

---

### Task 5: Verify API passes is_fallback/source through

**Files:**
- Inspect/modify: `backend/app/api/v1/z3950_cataloging.py`

- [ ] **Step 1: Inspect the search endpoint response shape**

Run: `grep -nE "results|return|response_model|is_fallback|source" backend/app/api/v1/z3950_cataloging.py | head -40`
Determine whether the endpoint returns the raw record dicts (then `source`/`is_fallback` already pass through) or maps them through a Pydantic `response_model`.

- [ ] **Step 2 (only if a response_model filters fields): add the field**

If a Pydantic schema models the record, add `is_fallback: bool = False` (and `source: Optional[str] = None` if missing) to that schema in `backend/app/schemas/*.py`, then regenerate FE types:
`cd /opt/l30/frontend && npm run codegen` and commit `src/api/generated/schema.d.ts` in the same commit.
If the endpoint returns raw dicts (no response_model field filtering), no change is needed — note that in the commit message and skip to Task 6.

- [ ] **Step 3: Commit (if changed)**
```bash
git -C /opt/l30 add backend/app/api/v1/z3950_cataloging.py backend/app/schemas frontend/src/api/generated/schema.d.ts
git -C /opt/l30 commit -m "feat(z3950): expose is_fallback/source on cataloging search response"
```

---

### Task 6: Live smoke + deploy

**Files:** none (deploy)

- [ ] **Step 1: Full suite green on host**

Run: `PII_ENCRYPTION_ENABLED=false /opt/l30/backend/.venv/bin/python -m pytest backend/tests/test_z3950_service.py -p no:cacheprovider`
Expected: PASS (all). Pre-existing integration-test failures in `test_z3950_marc_integration.py` are unrelated (missing `marc_service` module + host sqlite I/O) — do not block on them.

- [ ] **Step 2: Optional live failover smoke (real upstreams)**

Run from host venv a one-off async snippet calling `z3950_service.search_by_isbn("9780262033848", source="loc")` with `Z3950_LOC_SRU_URL` pointed at an unroutable host to force failover, confirming a K10plus/Libris record with `is_fallback=True` comes back. (Skip if time-constrained; unit tests cover the logic.)

- [ ] **Step 3: Deploy via l30-deploy skill**

```bash
ssh stacks 'cd /opt/l30 && docker compose build l30-backend && docker compose up -d --no-deps l30-backend'
```
Then per l30-deploy: poll health ~3 min, verify networks intact, confirm `https://l30.org/ -> 200`, error-scan `docker logs l30-backend --since 10m`.

- [ ] **Step 4: Run the project deploy-checklist** for pre/post validation.

- [ ] **Step 5: Confirm code baked**

Run: `docker exec l30-backend grep -c "_failover_search" app/services/z3950_service.py` -> expect >= 2.
