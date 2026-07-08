<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Known Issues

This is an honest self-assessment of what we know needs work. We are sharing this so your audit hours go toward finding things we missed, not rediscovering things we already know about.

This codebase was co-authored with Claude (Anthropic). AI built the foundation. You are here to tell us what to refine, what to rebuild, and what to prioritize.

## God Files

Files over 1,000 lines that need decomposition. These are the largest offenders.

### Backend (Python)

| File | Lines | Domain |
|------|-------|--------|
| api/v1/privacy.py | 2,368 | Privacy/compliance endpoints |
| api/v1/circulation.py | 2,040 | Checkout/return/holds |
| api/v1/catalog.py | 2,006 | Catalog management |
| api/v1/outreach.py | 1,980 | Community outreach |
| api/v1/cannabis_strains.py | 1,978 | Cannabis education |
| services/job_executor.py | 1,959 | Background job processing |
| api/v1/equipment.py | 1,876 | Equipment management |
| api/v1/reading_programs.py | 1,842 | Reading programs |
| api/v1/staff_fines.py | 1,820 | Staff fine management |
| services/sip2/service.py | 1,799 | SIP2 protocol integration |
| services/strategic_service.py | 1,713 | Strategic planning logic |
| api/v1/makerspace.py | 1,697 | Makerspace operations |
| api/v1/auth.py | 1,674 | Authentication |
| api/v1/staff/main.py | 1,641 | Staff operations hub |
| services/reversal/audit_strategy.py | 1,584 | Audit reversal logic |
| api/v1/school_reading_partnerships.py | 1,577 | School partnerships |
| models/cannabis_strain.py | 1,514 | Cannabis strain model |
| services/rfid_service.py | 1,513 | RFID integration |
| api/v1/staff/patrons_account.py | 1,476 | Patron account management |
| api/v1/linked_data.py | 1,454 | Linked data/SPARQL |
| models/__init__.py | 1,442 | Model registry |
| schemas/legal.py | 1,441 | Legal schemas |
| services/equipment_service.py | 1,414 | Equipment business logic |
| services/unified_compliance_service.py | 1,413 | Compliance logic |

### Frontend (TypeScript/React)

| File | Lines | Domain |
|------|-------|--------|
| api/domains/content/indie-api.ts | 1,996 | Indie author API client |
| pages/genealogy-research/GenealogyResearchPageContent.tsx | 1,715 | Genealogy research |
| pages/AdminCannabisPage.tsx | 1,588 | Cannabis admin |
| api/domains/reference/legal-api.ts | 1,587 | Legal API client |
| api/domains/makerspace/makerspace-api.ts | 1,581 | Makerspace API client |
| pages/PatronHomeDeliveryPage.tsx | 1,559 | Home delivery |
| pages/AdminBanTrackerPage.tsx | 1,536 | Ban tracking |
| pages/CannabisPage.tsx | 1,525 | Cannabis education |
| pages/StaffOutreachPage.tsx | 1,494 | Staff outreach |
| pages/BoardDemoPage.tsx | 1,491 | Board demo |
| pages/StaffAnalyticsPage.tsx | 1,428 | Staff analytics |
| pages/StaffComicCatalogingPage.tsx | 1,421 | Comic cataloging |
| pages/AdminLinkHealthPage.tsx | 1,408 | Link health monitoring |
| pages/AdminSeedLibraryPage.tsx | 1,404 | Seed library |
| pages/SemanticSearchPage.tsx | 1,391 | Semantic search |
| pages/AdminAISettingsPage.tsx | 1,390 | AI settings |
| pages/AdminCourseFormPage.tsx | 1,377 | Course forms |
| pages/StrategicAdminPage.tsx | 1,346 | Strategic admin |
| pages/PublicBanTrackerPage.tsx | 1,345 | Public ban tracker |
| pages/HomeDeliveryManagementPage.tsx | 1,335 | Home delivery mgmt |
| pages/AdminLawEnforcementPage.tsx | 1,331 | Law enforcement |
| pages/MarketingCampaignsPage.tsx | 1,327 | Marketing campaigns |
| pages/StaffEquipmentPage.tsx | 1,326 | Staff equipment |

Note: api/generated/schema.d.ts (150K lines) is auto-generated from OpenAPI and excluded from this list.

## Exception Handling

1,023 broad except Exception clauses exist throughout the backend. Zero bare except: clauses. The broad catches silently swallow specific errors and mask real problems.

This is assigned to another team but not yet started.

## Inline Styles

266 inline style={{}} occurrences in the frontend. Tailwind classes are preferred. These work but are inconsistent with the rest of the styling approach.

## Rate Limiting

Rate limiting (slowapi) is integrated but intentionally disabled for the current testing phase. Must be re-enabled before real patron traffic.

## Security History

Production `.env` files containing secrets were committed to git history in January 2026. On 2026-07-07 every affected credential (database passwords, API keys, JWT/PII encryption keys) was hash-verified against every live deployment and confirmed already rotated -- the leaked values match nothing in production; vendor keys were empty placeholders. On 2026-07-08 the offending blobs were removed from all git history with `git-filter-repo` and verified by a full-history gitleaks scan (0 findings across every commit and branch). Note: GitHub retains old objects in pull-request refs (`refs/pull/*`) that a force-push cannot rewrite, so a fully public release should be published from a fresh repository rather than by flipping this one public.

## Delegated Work

The following items are assigned to another team. Not yet started.

- API client consolidation: Frontend has multiple patterns for making API calls. Needs consolidation around openapi-fetch.
- API directory reorganization: 173 route files in api/v1/. Some could be better grouped into subdirectories by domain.
- Broad exception handling: 1,023 except Exception clauses throughout the backend. Catch-all exception handlers that swallow errors silently. Needs targeted replacement with specific exception types.

## AI Patterns

This codebase was co-authored with Claude. You will see patterns typical of AI-generated code:

- Comprehensive but sometimes repetitive endpoint structures
- Thorough but sometimes over-engineered error handling
- Consistent naming but occasionally redundant abstractions
- Extensive model coverage (147 models) that may include features beyond current needs

We are not shy about this. The goal was to build a complete ILS foundation quickly, then bring in experienced developers to refine it. That is this engagement.

## Test Coverage

- 608 backend test files (pytest)
- 490 frontend test files (vitest)

Test files exist, but we have not assessed coverage depth or quality. We would love the team to evaluate whether these tests are actually testing meaningful behavior or just hitting lines.

## What We Do Not Know

The above is everything we have identified ourselves. The real value of this audit is finding what we missed. Architecture problems, security holes, performance bottlenecks, patterns that will not scale. Tell us what you see.
