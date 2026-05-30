<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Z39.50/SRU Cross-Source Failover — Design

- **Date:** 2026-05-29
- **Status:** Approved (design); pending implementation plan
- **Component:** `backend/app/services/z3950_service.py` (+ `app/api/v1/z3950_cataloging.py` response shape)

## Problem

Copy cataloging depends on the Library of Congress SRU endpoint (`lx2.loc.gov/sru/lcdb`).
LOC's public service is unreliable: a live sample on 2026-05-29 showed ~50% 502/timeout
and 16-27s latency even on success. The existing stale-on-error cache (committed
`65b8b9c03`) covers *repeat* lookups, but a **first-time lookup of a new acquisition**
during an LOC outage still fails — there's nothing cached. Failover to other catalogs is
the only thing that helps that case.

## Goal / Non-goals

**Goal:** When LOC's SRU fails, transparently fall over to other free SRU catalogs so a
first-time ISBN/title/author lookup still returns a usable MARC record, within the 60s
nginx `/api/` edge timeout.

**In scope:** failover for ISBN, title, and author/combined searches; sources K10plus +
Libris; `is_fallback` provenance flag in the API response.

**Out of scope (explicit):** OCLC / any paid source; raw Z39.50 (`:210`) sources
(L30 is SRU/HTTP-only — PyZ3950 is not installed); a frontend badge for `is_fallback`
(recommended follow-up, not this change); control-number/LCCN retrieval failover
(LOC-specific identifiers won't resolve elsewhere).

## Verified source adapters (live-probed 2026-05-29, all return marcxml)

| Source   | SRU base URL                          | ISBN        | Title       | Author             |
|----------|---------------------------------------|-------------|-------------|--------------------|
| loc      | https://lx2.loc.gov/sru/lcdb          | bath.isbn   | dc.title    | dc.creator         |
| k10plus  | https://sru.k10plus.de/opac-de-627    | pica.isb    | pica.tit    | pica.per           |
| libris   | https://libris.kb.se/sru/libris       | bath.isbn   | bath.title  | bath.personalName  |

All use `version=1.1`, `operation=searchRetrieve`, `recordSchema=marcxml`. CQL values
are quoted and escaped exactly as today (`_escape_cql`).

## Architecture

Keep `_sru_search(...)` as the single-source workhorse — it already does per-attempt
retry, the stale-on-error cache, MARCXML parsing, and status reporting. Failover
orchestration moves into `_search_dispatch(...)`, which today picks LOC and calls
`_sru_search` once.

Two structural changes:

1. **Per-source config.** Replace LOC's hardcoded CQL with a source adapter dict:
   `{name, sru_url, cql: {isbn, title, author}, record_schema, timeout, max_attempts}`.
   `loc` keeps today's behavior (timeout=30, max_attempts=2). `k10plus` and `libris`
   added as fallback adapters (timeout=18, max_attempts=1).
2. **Generalize `_build_cql_query`** to take a source's `cql` index map instead of
   hardcoding `bath.isbn`/`dc.title`/`dc.creator`.

`_sru_search` gains two optional params: `cql_indexes` (the source's index map, used to
build the query) and `report_status: bool` (True for LOC, False for fallbacks — so a
K10plus/Libris blip never clutters the `/status` page; only LOC, the primary, drives
DEGRADED).

## Control flow (the 60s edge is the governing constraint)

`_SRU_TOTAL_BUDGET_SECONDS = 55.0` (under the nginx `/api/` `proxy_read_timeout` of 60s),
tracked with `time.monotonic()`.

1. **LOC first**, via `_sru_search(loc)` — unchanged behavior (2×30s retry, reports
   status, caches). If it returns results → return them, no failover, no fallback load.
2. If LOC fails or returns empty **and** `remaining_budget > _SRU_MIN_FALLBACK_BUDGET
   (10s)** → run **K10plus + Libris concurrently** (`asyncio.gather`), each via
   `_sru_search(..., report_status=False)` with timeout `min(remaining, 18s)`,
   max_attempts=1. Prefer K10plus's results if non-empty; else Libris's.
3. If no budget remains (LOC ate it — i.e. LOC hung to full timeout, in which case nginx
   has already 504'd the client) → return LOC's empty/error, as today. Failover cannot
   help a full LOC hang; it helps the common *fast-fail* case (502 in ~12-16s leaves
   ~40s for fallbacks).

Worst realistic case: LOC fast-fail (~15s) + parallel fallbacks (~18s) ≈ 33s. LOC
slow-fail (~30s) + fallbacks (~18s) ≈ 48s. Both under 55s.

## Data flow / provenance

Result dicts are unchanged except fallback records get `is_fallback: True` (LOC and
cache-hit-from-LOC results get `is_fallback: False`). The existing `source` field already
carries the human name ("K10plus" / "Libris"). The cataloging API
(`z3950_cataloging.py`) passes both through so the UI can later badge "not from LOC —
review subject headings," which matters because title/author matches against a
German/Swedish union catalog can surface a translation or wrong edition.

## Caching

Unchanged. The stale-on-error cache is keyed per source+query (md5 of the full SRU URL),
so each source caches independently and a cached LOC hit still short-circuits the whole
chain before any network call.

## Error handling

- Each fallback runs under its own try/except inside the gather; one source erroring
  does not abort the other (`asyncio.gather(..., return_exceptions=True)`, filter to
  successful non-empty result lists).
- All sources fail/empty → return LOC's original empty list or re-raise its `Z3950Error`,
  matching today's contract.
- Status/cache helpers remain best-effort (swallow their own errors); failover never
  breaks the search caller.

## Testing (unit, mocking httpx per source)

1. LOC success → fallbacks never called; `is_fallback` False.
2. LOC down (transport error) → K10plus returns → result has `source=K10plus`,
   `is_fallback=True`.
3. LOC down, K10plus empty, Libris returns → Libris result returned.
4. LOC down, both fallbacks return → K10plus preferred.
5. Both fallbacks fail → returns LOC's empty/error.
6. Budget exhausted (LOC slow) → fallbacks skipped, LOC result returned.
7. `report_status=False` honored → no `_report_sru_degraded` call for fallback sources.
8. CQL builder emits the right per-source index (`pica.isb` vs `bath.isbn`) for a given
   source.

Existing `tests/test_z3950_service.py` must stay green.

## Deploy

Backend-only; no schema, no migration. New SRU base URLs as env vars with the probed
defaults (`Z3950_K10PLUS_SRU_URL`, `Z3950_LIBRIS_SRU_URL`). Build + recreate `l30-backend`
(working-tree deploy per the l30-deploy skill), then run the deploy-checklist and verify
l30.org 200 + error scan. The change is on the `feat/library-skills-integration` branch
where prod currently sits.

## Open risks

- **Foreign-record quality.** K10plus/Libris records may carry RDA/European-practice
  quirks and non-English subject headings. `is_fallback` flags them; final mitigation is
  the (follow-up) UI badge prompting cataloger review.
- **Full LOC hang.** When LOC hangs the entire timeout, failover is skipped (no budget)
  and the request 504s — same as today. Accepted: failover targets the fast-fail case;
  the cache + a shorter LOC timeout (future tuning) are the levers if this proves common.
