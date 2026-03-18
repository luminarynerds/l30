# Library Interoperability Modernization Plan

**Date**: 2026-03-17
**Status**: Brainstorm / Draft

## The Problem

Libraries need to talk to each other — for discovery ("does anyone have this?"), cataloging ("give me the metadata"), and fulfillment ("lend it to my patron"). L30 has the pieces but they're not connected:

- **Z39.50 service** works but is staff-only copy cataloging
- **Federated search** framework exists (base client, dedup engine, config manager) but has no API endpoints and no protocol clients
- **ILL** is fully built but partner catalog search is simulated/hardcoded
- **BIBFRAME** models and MARC conversion exist but aren't populated from real workflows
- **Consortium** is complete with reciprocal borrowing rules but doesn't feed into search or ILL

## The Vision

A patron searches the catalog → gets results from L30 + partner libraries → sees real-time availability → requests an ILL with one click → staff gets a pre-filled request with MARC/BIBFRAME metadata already attached.

## Phases

### Phase 1: Wire the Plumbing (Federated Search API)

**Goal**: Connect the existing federated search framework to real backends.

1. **Build the SRU protocol client** (`federated_search/sru_client.py`)
   - Implement `BaseSearchClient` for SRU protocol
   - Wire it to the existing Z39.50 service's SRU fallback logic (don't duplicate)
   - Map CQL queries and parse MARCXML responses into `NormalizedSearchResult`

2. **Build a Z39.50 protocol client** (`federated_search/z3950_client.py`)
   - Thin wrapper around existing `z3950_service.py`
   - Adapts `parse_marc_record()` output → `NormalizedSearchResult`

3. **Build a local catalog client** (`federated_search/local_client.py`)
   - Wraps the existing `catalog_search_service.py`
   - Same `NormalizedSearchResult` output format

4. **Create federated search API endpoints** (`backend/app/api/v1/federated_search.py`)
   - `POST /federated-search/search` — fan-out to configured sources, deduplicate, return merged results
   - `GET /federated-search/sources` — list available sources + health status
   - `GET /federated-search/sources/{id}/health` — test connectivity
   - Use the existing `DeduplicationEngine` and `ServerConfigManager`
   - Respect consortium `get_searchable_systems()` for access control

5. **Make it patron-facing**
   - New search mode on the catalog page: "Search partner libraries"
   - Results clearly labeled by source library
   - Availability shown where possible (real-time for consortium partners, unknown for external)

**Key decisions**:
- Fan-out should be async with per-source timeouts (don't let a slow LoC block local results)
- Local catalog results always come first, partner results stream in
- Dedup runs client-side or server-side? Server-side (dedup engine already exists in Python)

### Phase 2: Connect ILL to Federated Search

**Goal**: Replace the simulated partner catalog search with real federated search.

1. **Wire `auto_search_and_submit`** in ILL service to call federated search
   - Currently hardcoded "available: true" — replace with actual partner query
   - Use consortium member configs to know which partners to search
   - Return real availability + holding library info

2. **One-click ILL from search results**
   - Patron finds a book at a partner library via federated search
   - "Request via Interlibrary Loan" button pre-fills ILL request with:
     - Title, author, ISBN from `NormalizedSearchResult`
     - Partner library from source metadata
     - MARC control number for staff reference

3. **Staff dashboard enrichment**
   - When staff views an ILL request, show the federated search result that triggered it
   - Link to full MARC/BIBFRAME record if available

### Phase 3: BIBFRAME Pipeline

**Goal**: Automatically populate BIBFRAME records from cataloging workflows.

1. **Z39.50 import → BIBFRAME conversion**
   - When staff imports a MARC record via copy cataloging, auto-run `MarcToBibframeService`
   - Store resulting `BibframeWork`, `BibframeInstance`, `BibframeItem`
   - Link BIBFRAME records back to the catalog item

2. **Expose linked data endpoints**
   - JSON-LD on catalog item pages (`<script type="application/ld+json">`)
   - Content negotiation on `/bibframe-catalog/{work_id}` (JSON-LD, Turtle, RDF/XML — service already supports this)
   - Schema.org mappings for SEO (Google Books, WorldCat discovery)

3. **Authority linking**
   - When MARC records contain authority IDs (VIAF, LCCN), resolve and store via `AuthorityLink` model
   - Display on catalog pages: "About this author" with linked data

### Phase 4: Consortium-Aware Discovery

**Goal**: Consortium members get a unified search experience.

1. **Shared catalog toggle**
   - Consortium settings already have `enable_shared_catalog` and `catalog_search_all_members`
   - Wire these flags into the federated search fan-out
   - When enabled: patron search automatically includes all active consortium members

2. **Real-time availability from partners**
   - For consortium members (not external Z39.50 sources), query availability via API
   - Requires a lightweight availability endpoint that consortium partners expose
   - Could use NCIP (standard) or a simple REST contract between L30 instances

3. **Cross-system holds**
   - If consortium member has the item available → allow direct hold (not ILL)
   - Uses existing `ConsortiumPatronLink` for authentication
   - Respects `ReciprocalBorrowingSettings` limits

## Architecture Diagram

```
┌─────────────────────────────────────────────────┐
│                  Patron / Staff                  │
│              (Catalog Search UI)                 │
└──────────────────────┬──────────────────────────┘
                       │
          POST /federated-search/search
                       │
┌──────────────────────▼──────────────────────────┐
│            Federated Search Service              │
│  ┌─────────────────────────────────────────┐    │
│  │         ServerConfigManager             │    │
│  │  (which sources to query, timeouts)     │    │
│  └─────────────────────────────────────────┘    │
│                                                  │
│  Fan-out (async, per-source timeout):            │
│  ┌──────────┐ ┌──────────┐ ┌───────────────┐   │
│  │  Local    │ │  Z39.50  │ │  SRU Client   │   │
│  │  Client   │ │  Client  │ │  (LoC, OCLC)  │   │
│  └────┬─────┘ └────┬─────┘ └──────┬────────┘   │
│       │             │              │             │
│  ┌────▼─────────────▼──────────────▼────────┐   │
│  │         DeduplicationEngine              │   │
│  │   (ISBN match, fuzzy title/author,       │   │
│  │    fingerprint, metadata merge)          │   │
│  └──────────────────────────────────────────┘   │
└──────────────────────┬──────────────────────────┘
                       │
          ┌────────────┼────────────┐
          │            │            │
    ┌─────▼────┐ ┌─────▼────┐ ┌────▼─────┐
    │ Catalog  │ │   ILL    │ │ BIBFRAME │
    │ Display  │ │ Request  │ │ Pipeline │
    └──────────┘ └──────────┘ └──────────┘
```

## What NOT to Build

- **Custom Z39.50 server** — L30 is a consumer, not a provider (for now)
- **Full NCIP implementation** — too heavy; use REST for consortium partners
- **Real-time WebSocket search** — SSE or simple polling is fine for v1
- **OCLC API integration** — requires paid subscription; LoC SRU is free and sufficient for launch

## Estimated Scope

| Phase | Effort | Dependencies |
|-------|--------|-------------|
| Phase 1 | Medium | Existing federated search framework, Z39.50 service |
| Phase 2 | Small | Phase 1 |
| Phase 3 | Medium | Existing MARC-to-BIBFRAME service |
| Phase 4 | Large | Phase 1 + consortium service + partner coordination |

## Open Questions

1. **Should federated search results be cached?** Probably yes — partner catalogs don't change minute-to-minute. Redis with 15-30min TTL?
2. **How do consortium partners expose availability?** REST API contract between L30 instances? Or a standard like NCIP Lite?
3. **Do we need OpenSearch/SRU server capability** for other libraries to search *us*? Not for v1, but worth keeping in mind.
4. **Rate limiting on external sources** — LoC and OCLC have usage policies. Need to respect them (queue + throttle).
