# LSC Modern Cataloging Standards Readiness Review

## Scope
This review verifies current support in LSC for:

- BIBFRAME Work/Instance/Item model
- Authority linking to LC/VIAF
- Linked data export capability
- SPARQL query support
- RDF serialization options
- Wikidata integration for enrichment
- Schema.org markup for SEO
- BIBFRAME to MARC crosswalk

## Assessment Summary

| Capability | Status | Evidence summary |
|---|---|---|
| BIBFRAME Work/Instance/Item model | **Implemented** | SQLAlchemy models exist for `BibframeWork`, `BibframeInstance`, and `BibframeItem`, with explicit hierarchy and relationships. |
| Authority linking to LC/VIAF | **Implemented (data model + APIs)** | `AuthoritySource` includes LCNAF/LCSH/LCCN and VIAF; `AuthorityLink` stores links and generates canonical authority URIs; linked-data API exposes authority-link operations. |
| Linked data export capability | **Implemented (partial formats)** | `/linked-data/export/rdf` endpoint exports RDF via `bibframe_rdf_service.export_graph`. |
| SPARQL query support | **Implemented in code, but not API-enabled by default** | Full SPARQL API module and execution service exist; however router import list marks `sparql` as disabled/optional. |
| RDF serialization options | **Partially implemented** | Accept/content negotiation code references `jsonld`, `turtle`, `ntriples`, `rdfxml`, but core exporter currently supports only `jsonld` and `turtle` and raises error otherwise. |
| Wikidata integration for enrichment | **Partially implemented** | Wikidata IDs are modeled on contributors/subjects and included as `owl:sameAs` in RDF/schema.org output, but no dedicated Wikidata lookup/enrichment workflow is present. |
| Schema.org markup for SEO | **Implemented** | Dedicated `/linked-data/schema-org/*` endpoints return JSON-LD for Work/Instance/CatalogItem/Library for SEO embedding. |
| BIBFRAME to MARC crosswalk | **Not implemented (reverse direction gap)** | MARC→BIBFRAME conversion endpoint/service exists; BIBFRAME→MARC request schema exists but no corresponding conversion endpoint/service implementation was found. |

## Detailed Findings

### 1) BIBFRAME Work/Instance/Item model
- `backend/app/models/bibframe.py` defines all three entities and documents the Work→Instance→Item abstraction.
- Relationships are wired (`Work.instances`, `Instance.items`) and include linked-data fields.
- **Result:** Core BIBFRAME entity model is present and structurally aligned with modern cataloging expectations.

### 2) Authority linking to LC/VIAF
- `AuthoritySource` supports `VIAF`, `LCNAF`, `LCCN`, `LCSH`, plus others.
- `AuthorityLink.full_uri` builds canonical URIs for VIAF and id.loc.gov authority URIs.
- `linked_data` API includes authority-link CRUD/list routes.
- **Result:** LC/VIAF authority linking is supported at model and API layer.

### 3) Linked data export capability
- Linked-data API provides `POST /linked-data/export/rdf`.
- Export pipeline uses `bibframe_rdf_service.export_graph(...)` with work/instance/item selection and optional authority links.
- **Result:** Export exists and is usable for linked-data workflows.

### 4) SPARQL query support
- SPARQL API endpoints exist (`GET/POST /sparql/query`) with result formats (JSON/XML/CSV) and service description.
- SPARQL service provides parser/executor for a practical subset (SELECT + filters/optional/ordering/limit).
- **Readiness caveat:** In `backend/app/api/v1/__init__.py`, `sparql` router is marked disabled in the router bundle.
- **Result:** Feature is developed but may not be active in the default deployed API profile.

### 5) RDF serialization options
- API format detection recognizes JSON-LD, Turtle, N-Triples, and RDF/XML tokens.
- Export schema text advertises `jsonld, turtle, ntriples, rdfxml`.
- `export_graph` implementation currently only handles `jsonld`/`turtle`; unsupported formats raise `ValueError`.
- **Result:** Serialization is functional for JSON-LD/Turtle only; N-Triples and RDF/XML are not yet implemented end-to-end.

### 6) Wikidata integration for enrichment
- Contributor/subject schemas and models include `wikidata_id`.
- RDF and schema.org serializers emit Wikidata links (via `owl:sameAs` / `sameAs`).
- No dedicated service/endpoints were found to query Wikidata and auto-enrich local entities.
- **Result:** Wikidata linking exists, but automated enrichment integration appears incomplete.

### 7) Schema.org markup for SEO
- API endpoints provide schema.org JSON-LD representations for work/instance/catalog item/library organization.
- Endpoint docs explicitly state SEO embedding intent.
- **Result:** Strong support for schema.org SEO markup.

### 8) BIBFRAME ↔ MARC crosswalk
- `marc_to_bibframe_service` and `/linked-data/convert/marc-to-bibframe` are present.
- A `BibframeToMarcRequest` schema is defined, but no matching API route/service implementation was found for reverse mapping.
- **Result:** Crosswalk is one-way (MARC→BIBFRAME). BIBFRAME→MARC is a current standards-readiness gap.

## Is LSC ready for future cataloging standards?

### Overall verdict: **Partially ready**
LSC has a substantial modern-cataloging foundation (BIBFRAME model, linked-data APIs, authority linking, schema.org, and a SPARQL subsystem). However, it is **not fully future-ready** yet due to production-readiness and interoperability gaps:

1. `sparql` and `linked_data` routers are currently marked disabled in the central API router list.
2. RDF serialization claims exceed implementation (`ntriples`/`rdfxml` not implemented in exporter).
3. No implemented BIBFRAME→MARC crosswalk despite request schema placeholder.
4. Wikidata appears link-capable but lacks automated enrichment workflows.

## Recommended next steps (priority order)
1. **Enable linked_data + sparql routers in API registration** (or document feature flag requirements clearly).
2. **Implement and test N-Triples and RDF/XML export** in `bibframe_rdf_service.export_graph`.
3. **Implement BIBFRAME→MARC conversion service + endpoint** to complete round-trip interoperability.
4. **Add Wikidata enrichment service** (search/reconcile/fetch claims, with curation + confidence workflows).
5. **Add conformance tests** for SPARQL protocol behavior and linked-data serialization outputs.
