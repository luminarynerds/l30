<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->

# L30 Architecture Brief

*Privacy, cataloging, and standards. What is built, what is scaffolded, what is on the roadmap.*

---

**Most library systems handle privacy as a policy question and treat cataloging as a back-office afterthought. L30 handles privacy as an architectural one and treats cataloging as a first-class concern.**

On privacy: AGPL-licensed self-hosting means patron data lives on infrastructure the library controls. AI runs locally via Ollama, so patron queries never reach a third-party AI provider. The one optional exception is the staff help service, where staff tech-support chats go to Luminary Nerds' support service (which uses Anthropic's Claude) after full names of people in the library's records are blocked and contact details removed (limits in section 3). Analytics use the open-source Umami platform on the library's own server. Where policy is required, the defaults favor patron control over institutional convenience.

On cataloging: MARC21 is the canonical bibliographic store. BIBFRAME 2.0 is derived through a one-way sync layer and published as linked data in four RDF serializations with a SPARQL endpoint. AGPL licensing means catalogers can read the source for the cataloging interface, fix their own bugs, and contribute back.

**This brief is honest about what is built, what is scaffolded but partial, what is on the roadmap, and what requires institutional decisions before it can be built.** Both parts of this document reflect a code-level audit. Where gaps exist, this document names them.

**Bold green labels** mark capabilities implemented and enforced. **Bold red Gap** notes mark partial enforcement. *Amber italics* mark roadmap items planned but not yet built. Yellow callouts identify institutional decisions (contracts, licenses, or policy commitments) that must be made before implementation can begin. **[TBD]** markers identify questions still requiring documentation or decision.

---

## PART I -- PRIVACY AND DATA ARCHITECTURE

*How patron data is handled, where it lives, and what patrons control.*

### 1. WHAT IS COLLECTED, WHAT IS NOT

**L30 collects:**

- Patron registration data (name, address, contact, library card number) as required to operate as a library system
- Circulation records (items checked out, returned, holds placed) for the duration of the transaction
- Hold and interlibrary loan records
- Account preferences (notification settings, default branch, accessibility settings)
- Reading history, only if the patron opts in
- Authentication and access logs

**L30 does not collect by default:**

- Reading history (off by default for all users, including minors)
- Search query logs tied to patron identity
- Browsing patterns linked to patron records
- Third-party analytics or advertising data

**Data retention periods are configured and enforced:** refresh tokens 30 days, consent tokens 30 days, inactive accounts 3 years, checkout anonymization 7 years, access logs 365 days (configurable), minor data 12 months (COPPA), job logs 90 days, downloads 90 days, event registrations 365 days, attendance records 730 days. The retention service supports litigation holds, GDPR Article 17 erasure, and anonymize-vs-delete policy.

### 2. WHERE DATA LIVES

L30 is open source under AGPL-3.0-or-later and runs on infrastructure the library controls. Patron data stays on the library's instance. There is no central L30 cloud collecting patron data across libraries, and no required external service stores patron information. The one optional exception is the staff help service (see section 3), which receives staff help chats and support tickets, never patron records. The local-first architecture is not a marketing claim; it is the deployment model.

**Encryption at rest:** Fernet (AES-128-CBC + HMAC) field-level PII encryption via `encrypt_pii()`/`decrypt_pii()` with key rotation support (`PII_ENCRYPTION_KEY_PREVIOUS`). Enabled by default (`pii_encryption_enabled = True`). TOTP secrets also encrypted at rest. Separate `evidence_encryption_key` for compliance data. **Encryption in transit:** SIP2 TLS enabled by default. Database SSL and Redis SSL configurable but off by default. **Backup posture:** Daily automated `pg_dump` via `scripts/automated-backup.sh` (cron, 2:00 AM). 30-day local retention with 5GB disk space pre-check. Optional age encryption (`BACKUP_AGE_RECIPIENTS_FILE`) -- when set, backups are streamed through `age -R` so plaintext never touches disk; the private key is stored off-host. Optional S3 off-site replication (`BACKUP_S3_BUCKET`). Integrity verified post-write (gzip check or age header check). Weekly verification cron (`verify-backups.sh`, Sundays 3:00 AM) checks recency, size, and integrity. Monthly restore drill (`verify-backup-restore.sh`, 1st of month) spins up a throwaway Postgres container and validates critical tables. Quarterly off-host recovery drill script (`recovery-drill.sh`) for encrypted backups. A LUKS2 + Tang/Clevis (NBDE) disk encryption overlay (`docker-compose.encrypted.yml` + `setup-luks-nbde.sh`) is available to move Postgres, Redis, uploads, and audit logs to an encrypted block volume. Webhook and Slack notifications on success/failure.

### 3. AI DATA HANDLING

L30's patron-facing AI features (reference chat, content tools, recommendations) run locally via **Ollama** on the library's own infrastructure. No patron query is sent to OpenAI, Anthropic, Google, or any other third-party AI provider. The model runs in the library's deployment environment. The exception is the staff help service: staff tech-support chats go to Luminary Nerds' support service, which uses Anthropic's Claude. Before any staff message leaves the library's server, full names of people in the library's records are blocked and contact details are removed (details below).

**Staff help service ("Get help").** Optional, and off unless `HELP_AGENT_HUB_URL` and `HELP_AGENT_HUB_CREDENTIAL` are both set; both default to empty, so a default install sends nothing. When configured it is on by default, but stays inactive until an admin acknowledges a one-time notice on the Get help page. An admin can turn it off in library settings (`help_agent_enabled`); when off, nothing is sent. Staff chats go to Luminary Nerds' support service (the hub), which uses Anthropic's Claude. Staff names, emails and roles go with them so replies can be routed. The library server checks every outbound message first: a message containing the full name of anyone in the library's user records is blocked and never sent (matched locally against the stored name hashes), and emails, phone numbers, library card numbers and street addresses are redacted. If the check errors, the message is not sent. The check does not catch names typed without accents or misspelled, or names of people who are not in the library's records. Patron-specific questions use opaque per-conversation patron references minted on the library server; only plain facts go out (whether a hold can be placed, reason codes, hold count and limit, days until card expiry), never identity. Diagnostics run on the library server and are read-only (email-notice health, loan rules, hold eligibility); eligibility checks never change patron records. The agent can propose changes to four loan-rule fields only (loan period, renewals, grace period, hold pickup days), within the same limits as the admin form. A change applies only after an admin clicks Yes, writes an audit-log entry, and can be undone from the audit reversal page. Nothing involving fines or money can be proposed. "Talk to a human" sends a ticket (summary and description, scrubbed the same way) to Luminary Nerds support. `HELP_AGENT_SUPPORT_EMAIL` is shown to staff when the service is unreachable.

Web analytics use the open-source **Umami** platform self-hosted on the library's instance. Page-level usage data is collected for the library's own use and does not leave the library's environment.

**Implemented:** AI features include three layers of minor-specific gating: per-tool `block_for_minors`, `requires_parental_consent`, and `block_for_patron_types` flags; a `check_minor_access()` function that enforces all three; and `apply_youth_guardrails()` which injects an age-appropriate system prompt for any minor or teen user. Guardrail rules have `audience_minor` and `audience_patron_types` columns for audience-specific scoping. All AI usage is logged with `was_minor` and `patron_type_at_request` fields.

### 4. PATRON CONTROL

**Reading history.** Off by default for all users. A patron may opt in. Once opted in, the patron may view, export, or delete their reading history at any time. The library's default policy retains reading history only as long as the patron's opt-in is active.

**Account export.** Patrons may request a full export of their account data at any time. Export format is open and documented.

**Holds history.** Patron-facing endpoints (`/holds`, `/holds/active`) show only pending and ready holds. Past holds (fulfilled, cancelled, expired) are accessible only via the GDPR data export endpoint. No browsing UI for hold history exists.

**Search activity.** Not tracked per-patron (by design). Catalog search is anonymous with no `user_id` association. No `SearchLog` or `SearchHistory` model exists. This is a deliberate privacy-by-design choice aligned with ALA privacy principles.

**Notification logs.** Patrons have a full in-app notification feed (`/notifications/live`) with read, dismiss, unread-count controls, and frequency preferences. **Gap:** SMS delivery logs and printed notice history are staff-only and not exposed to patrons or included in GDPR data export.

**AI interaction logs.** All AI usage is logged with `was_minor`, `patron_type_at_request`, tool name, and timestamp. The data retention service applies configured retention periods to AI interaction logs.

### 5. STAFF ACCESS AND AUDIT

L30 implements role-based access control with 11 roles (highest to lowest privilege): SUPER_ADMIN, ADMIN, DIRECTOR, LEGAL, LIBRARY_ADMIN, STAFF, TEACHER, BOOKMOBILE, HOMEBOND, PATRON, CHILD. Staff see only the patron data their role requires. DIRECTOR and LEGAL roles gate access to the law enforcement request system; additional operational roles govern circulation, cataloging, and administrative functions.

**Audit logging.** Access logs retained for 365 days (configurable via `ACCESS_LOG_RETENTION_DAYS`). PII access is logged. The retention service enforces configured periods with litigation hold exceptions. Staff access to patron records is logged via the audit trail.

### 6. YOUTH SERVICES (HONEST IMPLEMENTATION)

The scaffolding for youth privacy is built. The enforcement layer is partial. This section names what is enforced, what is scaffolded, and what is missing.

**COPPA age gate (under 13).**

**Implemented:** Age threshold is 13 (configurable). Login is blocked for under-13 users without recorded parental consent. The parent/guardian relationship is modeled (parent_guardian_id foreign key on the user record). Consent fields exist on the model: consent given, date, method, token.

**Implemented:** The consent verification flow is complete. An endpoint generates a secure consent token, sends it to the parent/guardian, and validates it with a 7-day expiry window. Token hashing prevents replay attacks.

**Parental access.**

**Implemented:** Parents see all household activity through a single endpoint, including checkouts, holds, and fines for every member.

**Implemented:** Per-child filtering is in place via `GET /children` (filtered by `parent_guardian_id`). The household overview endpoint applies teen privacy redaction: `_redact_teen_holds()` and `_redact_teen_checkouts()` strip specific titles for users aged 13-17. Parents can see that teens have checkouts/holds and associated fines/due dates, but not what titles they are. Children under 13 remain fully visible per COPPA parental rights.

**Ages 13 to 17.**

**Implemented:** A three-tier age model differentiates under-13, teen (13-17), and adult. The `User` model has computed properties: `is_minor` (age < 13, COPPA threshold), `is_teen` (13 <= age < 18), and `is_youth` (either). Teen privacy protections include: title-level redaction in household views (parents see that teens have checkouts/holds but not which titles), AI guardrail audience scoping by patron type, and `patron_type` differentiation ("child", "teen", "adult") used across the access control layer. The design comment in `user.py` states: "Full parental visibility ends at 13; title-level detail is redacted from household views."

Note: the CIPA module also differentiates for internet filtering, auto-upgrading minors to a MINOR_INTERNET policy.

**Transition at age of majority.**

**Implemented:** A scheduled job transitions CHILD records to PATRON and clears parental fields at the configured age threshold (default 18). A child-to-adult transition email is sent.

### 7. TEACHER PORTAL DATA ISOLATION

**Implemented:** Teachers are identified by a school identifier in custom fields. The teacher dashboard exposes aggregate counts only: total minutes read, books read, registration counts. No raw patron identifiers, individual reading history, or checkout history are surfaced through this view.

**Gap:** Data isolation is functional but accidental rather than designed. The teacher view works because the serialization happens to omit patron details, not because of an explicit isolation filter. Libraries with strict student-data isolation requirements should review the implementation before deployment in K-12-integrated contexts.

### 8. VENDOR DATA SHARING

**MetisLibrary.** A full HTTP client (`services/metislib_client.py`) with circuit breaker and Redis caching connects to MetisLibrary for indie ebook lending. The client is disabled by default (`metislib_enabled=False`, `metislib_mock=True`). Authentication uses a library-level Bearer API key plus `X-Library-Id` header; no patron credentials cross the boundary.

**Patron identity model:** Borrow and return requests send only the MetisLib ebook/borrow ID plus an opaque `X-Patron-Ref` HMAC-SHA256 hash (truncated to 16 hex chars, keyed with the app secret). MetisLib can correlate same-patron activity but cannot reverse the hash to a user ID. No JSON body with patron data is sent.

**Fixed (commit 5fcdd5f):** The AMA proxy previously defaulted `display_name` to `current_user.first_name` when a patron omitted it, leaking a real name to MetisLib. Now defaults to "A Patron".

**Intentional PII crossings:** Staff names are sent via `X-Staff-Name` header for AMA moderation (by design). Author email is sent during indie publish registration (authors opt in).

**Third-party integrations.** Current vendor integrations: SIP2 (full TCP server with TLS for self-checkout and third-party circ interop), NCIP 2.02 (server and client for ILL/consortium), OCLC WorldCat (Z39.50 copy cataloging, OCLC number preservation), and content metadata APIs (OpenLibrary, Google Books, iTunes Search, MusicBrainz, OMDB, Project Gutenberg). Purchase order system with vendor relationships, database subscription vendor tracking, and equipment maintenance vendor tracking are implemented internally. **Not implemented:** OverDrive, CloudLibrary, Hoopla, Bibliotheca, Baker & Taylor, Midwest Tape, or SUSHI/COUNTER harvesting. Where a library connects L30 to external services, data sharing is governed by the library's agreement with that vendor.

### 9. COMPLIANCE POSTURE

**Subpoena and law enforcement response.**

**Implemented:** L30 includes a comprehensive law enforcement request system supporting subpoena, warrant, National Security Letter, and court order. The workflow enforces a 12-step compliance checklist with role-restricted access (DIRECTOR and LEGAL roles only). Every request and action is recorded in an immutable audit log. The system supports patron notification tracking, gag order handling, transparency reporting, and data export with date-range filtering and a minimization step.

**Implemented:** Litigation hold is enforced. The data retention service checks for active litigation holds before anonymizing or purging patron records. Patrons under litigation hold are automatically excluded from retention jobs.

**COPPA.**

**Implemented:** Age gate at login. Consent fields on the user model. Consent token generation, delivery, and verification with expiry. An organization-level COPPACompliance tracking model. Minor data retention periods are enforced by the retention service using the configurable `minor_data_retention_months` field.

**Gap:** Data minimization for under-13 beyond retention periods is not enforced. COPPA scaffolding is strong; full enforcement may require additional manual processes by the deploying library depending on their specific COPPA obligations.

**FERPA.**

**Partial.** FERPA exists as a compliance reporting and audit category: an enum value in `PublicRecordsRequestType`, an audit type in the unified compliance model, and a `ferpa_audit` report type. A "FERPA & COPPA Overview" training module exists in seed data. **Gap:** No FERPA-specific enforcement logic (no educational records model, no student directory information classification, no annual notification mechanism, no parent inspect-and-challenge rights workflow). Given that L30 is a public library system, not a school, FERPA primarily applies to K-12-integrated contexts. Libraries deploying L30 in such contexts should not rely on L30 for FERPA compliance.

**State library record confidentiality.**

L30's data architecture (local-first, role-based access, audit logging, subpoena workflow) supports compliance with state library record confidentiality laws. Specifics vary by jurisdiction; the library remains the responsible party for compliance with its own state's law.

**ALA Library Bill of Rights and Privacy Principles.**

L30's architecture aligns with the ALA principles of patron privacy: local control of patron data, minimal collection, and patron-controlled retention. Implementation gaps in youth privacy (above) should be considered against ALA principles by libraries serving minors.

### 10. INCIDENT RESPONSE

**Partial.** Data models exist for incident tracking: `EmergencyIncident` (physical building emergencies with type/severity enums), `StaffIncidentReport` (staff safety), `ComplianceIncident` (with severity/status/category), and `incident_response_plan`/`breach_notification_procedures` fields in compliance tracking. Security controls include brute-force lockout (5 attempts, 15-minute window) and security alert emails for new logins. **Gap:** No automated incident response orchestration, no breach notification pipeline, no SIEM-like event correlation. The `incident_response_plan` and `breach_notification_procedures` fields store documentation references, not executable logic. Backup failure notifications (webhook + Slack) provide the closest thing to automated alerting. **Institutional decisions remaining:** breach notification timeline, escalation path, primary contact, and severity tiers.

---

## PART II -- CATALOGING AND METADATA

*Bibliographic data model, authority control, standards, and workflows.*

### 11. BIBLIOGRAPHIC DATA MODEL

L30 supports MARC21 and BIBFRAME 2.0 as parallel formats. **MARC21 is the canonical store.** Staff create and edit records through a form-based cataloging interface that writes to the MARC-oriented CatalogItem model. BIBFRAME entities are derived automatically via a dual-write sync layer: every CatalogItem create, update, or delete propagates to a corresponding BIBFRAME Work/Instance/Item hierarchy. Corrections are always made on the MARC side; BIBFRAME is read-only output.

**MARC variant.** MARC21 only. No UNIMARC support.

**BIBFRAME version.** BIBFRAME 2.0, using the Library of Congress ontology namespace (http://id.loc.gov/ontologies/bibframe/). The data model implements the full Work-Instance-Item hierarchy with contributor and subject entities.

**Sync model.** One-way: MARC-to-BIBFRAME. When a CatalogItem is created or updated, the sync service converts it to BIBFRAME entities using field-level mapping (title, contributors from 1XX/7XX, subjects from 6XX, identifiers from 020/035, publication data from 264). The conversion runs inline on write. There is no reverse path from BIBFRAME edits back to MARC.

**Linked data exposure.** BIBFRAME data is published as RDF in four serialization formats: JSON-LD, Turtle, N-Triples, and RDF/XML, via a linked data API with HTTP content negotiation. A SPARQL endpoint supports SELECT queries with FILTER, OPTIONAL, LIMIT, and ORDER BY, returning results in JSON, XML, or CSV. The SPARQL endpoint is rate-limited to 30 requests per minute and capped at 1,000 results per query. Both endpoints currently require API authentication. Public, dereferenceable URIs for catalog resources are an institutional decision (see Section 18).

### 12. AUTHORITY CONTROL

L30 does not hold NACO contributor status. This is an institutional commitment requiring a memorandum with the Library of Congress and is addressed in Section 18.

**Authority files supported:**

- **LCNAF** -- Yes. Authority links are created during MARC-to-BIBFRAME conversion (from 1XX/7XX fields) and during LC BIBFRAME import. Contributors carry direct LCNAF, VIAF, ISNI, ORCID, and Wikidata identifiers.
- **LCSH** -- Partial. A curated subset of approximately 170 common headings is available for staff autocomplete. Full LCSH linking is supported through authority links to id.loc.gov, created at import time from 6XX fields.
- **LCGFT** -- Not currently linked. Genre/form data is stored as free text, not as authority-controlled headings.
- **FAST** -- Yes. Supported as an authority source with URI linking to id.worldcat.org/fast/.
- **MeSH** -- Not supported.
- **Sears** -- Not supported.
- **External authority links** -- No local authority database. All authority control operates through links to external sources (VIAF, LCNAF, LCSH, FAST, Wikidata, ISNI, ORCID, GND) stored as authority link records with confidence scores and human-verification flags.

**Authority workflow.** Authority linking happens at import time. When MARC records are imported (via Z39.50 copy cataloging or batch upload), the conversion service extracts authority data from 1XX, 6XX, and 7XX fields and creates links to LC, VIAF, and FAST. The LC BIBFRAME import service queries id.loc.gov directly and creates LCNAF/LCSH links during ingest.

**Implemented:** A batch authority reconciliation service runs contributor and subject reconciliation against external authority sources for existing records. Staff can trigger reconciliation jobs and view stats on linked vs. unlinked records.

**Linked data reconciliation.** Reconciliation against id.loc.gov and VIAF occurs at cataloging time during LC BIBFRAME import.

### 13. CATALOGING WORKFLOWS

**Original cataloging.**

Staff catalog through a form-based interface with fields for title, author, ISBN, subjects, call number, item type, and other standard metadata. The system generates MARC records from form data. **Gap:** There is no raw MARC field editor, no fixed-field editing assistance, no cataloging macros, and no work-form templates in the staff client. RDA cataloging rules are not surfaced in the interface; however, generated MARC records use RDA conventions (MARC 040 $e is set to 'rda'; 336/337/338 content, media, and carrier type fields are populated automatically).

**Copy cataloging.**

**Implemented:** Z39.50 copy cataloging searches two configured sources: Library of Congress (lx2.loc.gov:210/LCDB) and OCLC WorldCat (z3950.oclc.org:210/OLUCWorldCat; requires OCLC authorization). An SRU 2.0 client with CQL query support provides an HTTP fallback. Staff search by ISBN, title, author, or combined query, preview returned MARC records, and import directly into the catalog. OCLC numbers are preserved on import in a dedicated, indexed field and are normalized (OCoLC prefix stripping). Deduplication runs against existing records by ISBN match during batch import. Additional Z39.50/SRU sources can be configured by staff through an admin interface.

**Gap:** SkyRiver and Connexion are not supported.

**Enhancement and editing.**

**Implemented:** A metadata enrichment service queries the Google Books API to fill in missing descriptions, page counts, publisher names, publication years, subjects, and cover images. **Implemented:** A batch field-update tool allows staff to apply changes to filtered subsets of catalog records.

**Batch import and export.**

**Implemented:** Batch import accepts MARC21 binary (.mrc) and MARCXML files. The import workflow provides a preview of incoming records, runs ISBN-based deduplication against the existing catalog, and presents staff with per-record decisions: import, merge, or skip. Batch export supports MARC21 binary, MARCXML, and Dublin Core XML, with filtering by item type, status, location, and cataloging status. Export streams results for large catalogs. BIBFRAME RDF is exportable through the linked data API. **Gap:** ONIX import is not supported.

**RDA cataloging support.**

**Structural use:** RDA content, carrier, and media type enums are based on the RDA vocabulary, and MARC 336/337/338 fields are generated automatically using RDA codes. The cataloging convention is recorded as RDA in MARC 040 $e. **Gap:** There is no RDA Toolkit API integration, no RDA-aware field validation, and no explicit AACR2 backward-compatibility handling for legacy records. RDA Toolkit integration requires a license; see Section 18.

### 14. STANDARDS AND VERSIONS

Confirmed versions, scope notes, and roadmap items for the protocols and formats L30 implements.

| Standard | Version | Notes |
|----------|---------|-------|
| MARC | 21 | Full. Generation, import, export, batch processing via pymarc. |
| MARCXML | Yes | Import and export. |
| BIBFRAME | 2.0 | JSON-LD, Turtle, N-Triples, RDF/XML serialization. |
| Z39.50 | v3 | Client only (LOC, OCLC WorldCat, configurable sources). No Z39.50 server. |
| SRU/SRW | 2.0 | Client with CQL and Type-1/PQF query support. HTTP fallback for Z39.50 sources. |
| OAI-PMH | *Roadmap* | *Not yet implemented. Planned for metadata harvesting interoperability.* |
| SIP2 | Yes | Full asyncio TCP server with TLS. All standard self-check message types. Port 6001. |
| NCIP | 2.02 | Server and client. Seven message types covering lookup, circulation, and ILL. |
| OPDS | 1.x (Atom) | Acquisition feed. Designed for Palace Project integration. |
| ONIX | *Roadmap* | *Not yet implemented.* |
| LCP | *Roadmap* | *Not yet implemented. Readium LCP for ebook DRM.* |
| EDI | EDIFACT | ORDERS, ORDRSP, DESADV, INVOIC for acquisitions. SFTP transport. X12 is a configuration option but has no parser implementation. |
| RDA | Structural | RDA vocabulary used in type enums and MARC field generation. No RDA Toolkit API. |
| SAML | *Roadmap* | *Data model placeholder exists. No authentication logic implemented.* |
| OAuth / OIDC | 2.0 / OIDC | Patron and staff authentication. |

### 15. HOLDINGS AND ITEM-LEVEL DATA

**MARC 852.** **Implemented.** Generated with $b (location) and $h (call number) from catalog item data.

**Item-level granularity.** **Implemented.** Each physical copy is tracked as a separate item record with barcode (unique), copy number, condition, location, replacement cost, acquisition date, acquisition source, handling instructions, and processing step. Item records are the unit of circulation: checkouts, holds, shelf reading, weeding, and inventory all operate at the copy level.

**Multi-volume and multi-part.** **Implemented.** Volume number is tracked on catalog items (as a flexible string field supporting designations like "Vol. 3" or "1-3" for omnibus editions), inventory copies, manga volumes, and comic trade paperbacks. A multi-volume set can be cataloged with per-volume item records linked to a parent bibliographic record.

**Serials check-in and prediction.** **Implemented.** Full serials management. Prediction patterns support monthly, weekly, and irregular frequencies with combined-issue handling (e.g., July/August double issues), publication gaps, volume numbering schemes (annual reset, continuous, or none), and customizable designation templates (e.g., 'Vol. 3, No. 7'). The prediction engine generates expected issues from active patterns, and staff perform batch check-in against predicted issues. A claim management system tracks unreceived, damaged, wrong, and duplicate issues with resolution workflows.

**Collection-level cataloging.** **Implemented.** Full DACS-aligned archival description system. The `Collection` model in `models/collection.py` maps all DACS areas (2.1-2.7 Identity & Context, 3 Content & Structure, 4 Access Conditions, 5 Allied Materials, 6 Notes, 7 Description Control). Supports hierarchical arrangement via self-referential `parent_id` with `ArchivalLevel` enum (collection, fonds, record_group, subgroup, series, subseries, file, item). `CollectionItem` junction links catalog items to collection components. The API at `api/v1/archival_collections.py` provides CRUD, tree traversal, item assignment, finding-aid rendering, EAD3 XML export, MARCXML export, and EAD3 import. Staff UI at `StaffArchivalCollectionsPage.tsx`.

### 16. DISCOVERY AND INDEXING

**Search engine.** PostgreSQL full-text search with GIN indexes. An Elasticsearch integration exists in configuration but is not active; PostgreSQL is the production search engine.

**Indexed fields.** A weighted tsvector index covers four fields: title (weight A, highest), author (weight B), subjects (weight C), and description (weight D, lowest). Trigram indexes on title and author support fuzzy matching for typos. An optional pgvector semantic search mode uses reciprocal rank fusion to combine keyword and vector results.

**Faceting.** Four facet dimensions: item type, availability status, publication year, and location. Each returns value/count pairs for filtering.

**Browse.** Title, author, and subject browse with prefix matching. Filters for item type, status, publication year range, location, cataloging status, sensitivity level, new items, and large print.

**Authority-controlled browse.** **Implemented.** An authority vocabulary model stores controlled headings (subjects, authors, series, genres, geographic terms) with see-also, broader, narrower, and use-for cross-references. The `/catalog/authority/browse` endpoint exposes cross-reference navigation with prefix filtering by term type.

**Relevance ranking.** PostgreSQL ts_rank with configurable field weights. Ranking is functional but not deeply tunable compared to a dedicated search engine. The optional semantic search mode provides a second ranking signal.

### 17. INTEROPERABILITY AND EXPORT

**MARC export.** **Implemented.** Three scopes: individual records, filtered subsets, and full catalog. Streaming export handles large catalogs without memory limits. Output formats: MARC21 binary (.mrc), MARCXML, and Dublin Core XML (OAI DC schema).

**BIBFRAME and linked data export.** **Implemented.** BIBFRAME entities are available as JSON-LD, Turtle, N-Triples, and RDF/XML through a REST API with HTTP content negotiation. A SPARQL endpoint accepts SELECT queries against BIBFRAME data, returning JSON, XML, or CSV. The SPARQL service translates a supported subset of SPARQL to SQL queries against the relational BIBFRAME tables. Rate-limited to 30 requests/minute, 1,000 results per query.

**OCLC posture.** L30 searches OCLC WorldCat via Z39.50 for copy cataloging and preserves OCLC numbers on imported records. A submission queue exists in the data model (gated by a per-deployment configuration flag, currently off) but the outbound batch submission to OCLC is not yet implemented. **Gap:** Holdings reporting, batch reclamation, and OCLC's modern WorldCat Metadata API are not supported. These capabilities require an OCLC contract and are addressed in Section 18.

**Federated search.** **Implemented.** A multi-source search endpoint queries the local catalog alongside configured Z39.50 and SRU sources simultaneously, deduplicates results, and returns a unified result set.

**API access.** **Implemented.** Full REST API (FastAPI/OpenAPI) for all bibliographic data. JWT authentication. Rate-limited. Auto-generated OpenAPI documentation at the standard endpoint.

### 18. INSTITUTIONAL DECISIONS

The following capabilities are not code gaps. They are institutional commitments that require contracts, licenses, or policy decisions before implementation can begin. This section exists so the brief does not imply capabilities that have not been decided on.

> **NACO contributor status.**
> Requires a memorandum of understanding with the Library of Congress and ongoing quality work as part of the Program for Cooperative Cataloging. This is a yes/no institutional decision with staffing and training implications.

> **OCLC reclamation and holdings sync.**
> Requires an OCLC contract and symbol assignment. The submission queue infrastructure exists in L30 but the outbound connection is not built. Scope: holdings reporting, batch reclamation, and whether to use OCLC's legacy or modern APIs.

> **RDA Toolkit integration.**
> The RDA Toolkit is a licensed product from ALA. Integrating RDA-aware field validation or linking to Toolkit documentation requires a subscription. L30 uses RDA vocabulary structurally but does not connect to the Toolkit.

> **Public SPARQL endpoint.**
> The SPARQL endpoint exists and works. Making it publicly accessible without authentication is an architectural decision about linked data publication strategy, crawlability, and resource commitment. The infrastructure is ready; the policy is not.

> **SAML SSO.**
> The data model has a placeholder for SAML provider configuration. Building the authentication flow requires deciding on an identity provider and SAML library integration. No implementation exists today.

> **OAI-PMH.**
> Not implemented. Building an OAI-PMH provider would enable metadata harvesting by union catalogs and discovery services. This is a build decision, not a licensing one.

---

### 19. OPERATIONAL BASELINE

This section documents the deployment topology and the operational gotchas a sysadmin needs to know on day one. It is intentionally short. The runbooks in `docs/runbooks/` carry the per-incident detail.

**Deployment topology.** Single VPS, Docker Compose, five containers:

- `l30-backend` — FastAPI / asyncpg / Alembic. Listens on `:8000` internally.
- `l30-frontend` — Vite / React, served as static assets by an nginx process inside the container on `:80`.
- `l30-nginx` — Public ingress on `:80` and `:443`. Terminates TLS, proxies `/api/*` to backend and `/` to frontend.
- `l30-database` — PostgreSQL 16. Listens on `:5432` inside the Docker network and `:5434` on the VPS host (for local diagnostic access via `psql` from the host venv).
- `l30-redis` — Redis 7, used for sessions, rate limiting, and cache warming. Listens on `:6379` inside the Docker network.

This is a **single point of failure topology**. If the VPS goes down, L30 goes down. There is no warm standby, no read replica in production, and no multi-region failover. This is an explicit trade-off for the deployment size; libraries that need higher availability should plan for an active/standby pair or external managed PostgreSQL.

Compose project: `l30`. Compose file: `/opt/l30/docker-compose.prod.yml`. Run from `/opt/l30` (see the build-context note below).

**Logs.** Per-container, via Docker's logging driver:

```
docker logs l30-backend --tail 200
docker logs l30-frontend --tail 200
docker logs l30-nginx --tail 200
docker logs l30-database --tail 200
docker logs l30-redis --tail 200
```

Job logs and cron output land in `/opt/l30/logs/` (drift-check, backup, etc.). The audit log (`AUDIT_LOG_PATH`, default `/var/log/l30/audit.log`) is signed and append-only when enabled.

**Healthcheck endpoints.** Backend exposes `GET /api/v1/healthz`, which returns a small JSON document and HTTP 200 when the backend can reach the database. nginx forwards this without rewriting. There is no separate frontend healthcheck — a 200 on the public root URL is good enough.

**The `l30-db` DNS alias quirk.** This is the most-referenced gotcha across runbooks, so it lives here as the canonical reference.

L30 has historically run two Docker networks both labeled `l30_network` (`l30_network` and the legacy `l30_l30_network` from a pre-2026-05-03 compose layout). The canonical network is `l30_l30_network` (confirmed 2026-05-13). When `docker compose up -d` recreates a container, it can land on the wrong network — leaving nginx unable to resolve its upstream, every API request returning 502, and the backend unable to reach the database via the `l30-db` alias.

Mitigation: after any `compose up -d`, `compose recreate`, `compose build`, or `compose up -d --force-recreate`, run:

```
/opt/l30/scripts/reconnect-network.sh
```

The script is idempotent. It connects each L30 container to `l30_l30_network` with the correct aliases if it isn't already there. Safe to run repeatedly.

Verification:

```
docker inspect l30-database --format '{{range $k, $v := .NetworkSettings.Networks}}{{$k}}: {{$v.Aliases}}{{println}}{{end}}'
```

The database container's aliases must include both `database` and `l30-db`. If they don't, the backend's `DATABASE_URL` (which uses `l30-db` as the host) will fail to resolve.

**Build context: always rebuild from `/opt/l30`, not from a worktree.** L30 prod's `docker-compose.prod.yml` uses a relative bind mount for `scripts/` (`./scripts:/app/scripts`, read-only inside the container, used by cron-style jobs and migrations).

If you run `docker compose -f /opt/l30/docker-compose.prod.yml build` while your shell is `cd`'d into a worktree (`/opt/l30-wt-*`), the bind mount resolves relative to **your current working directory**, not the compose file's directory. The container then mounts the worktree's `scripts/` instead of the prod `scripts/`. This is silent — the container starts fine — but jobs run unexpected code.

Rule: always `cd /opt/l30` before any `docker compose` command that touches a build or recreate. The host-level prompt change is the single most reliable mitigation.

**Incident response.** The full per-incident procedures live in `docs/runbooks/`:

- `runbooks/backup-restore.md` — data recovery.
- `runbooks/drift-response.md` — drift-check cron alert response.
- `runbooks/patron-lockout.md` — patron unable to log in or transact.
- `runbooks/code-rollback.md` — rolling back a bad deploy.
- `runbooks/incident-triage.md` — decision tree for "the pager fired and I don't know what's wrong yet."

Start at `runbooks/incident-triage.md` for any unfamiliar incident.

---

### ABOUT THIS BRIEF

This brief is intentionally honest about gaps because L30 is built in public under AGPL. Libraries evaluating L30 deserve an accurate picture of what is production-ready, what requires additional process or configuration, and what requires institutional commitment before it can be built.

Both Part I (Privacy and Data Architecture) and Part II (Cataloging and Metadata) reflect a code-level audit of the current L30 codebase. Roadmap items in the standards table are planned but not yet built. Section 18 identifies items that require institutional decisions before they can proceed. Catalogers and privacy-conscious librarians evaluating L30 should send specific questions to the contact below.

---

l30.org -- Architecture questions: [contact]

L30 is licensed under the GNU Affero General Public License version 3.0 or later. SPDX-License-Identifier: AGPL-3.0-or-later
