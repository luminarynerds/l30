# Little Schitt's Creek Library System - Documentation Index

**Version:** 1.0.0
**Last Updated:** 2026-02-05
**Maintained By:** Documentation Team

---

## Table of Contents

1. [Overview](#overview)
2. [Document Lifecycle Policy](#document-lifecycle-policy)
3. [Category Definitions](#category-definitions)
4. [Roadmap & Strategic Planning](#roadmap--strategic-planning)
5. [Production & Deployment](#production--deployment)
6. [Implementation & Features](#implementation--features)
7. [Accessibility](#accessibility)
8. [Testing & Quality Assurance](#testing--quality-assurance)
9. [Operations & Monitoring](#operations--monitoring)
10. [Security & Privacy](#security--privacy)
11. [Audits & Reviews](#audits--reviews)
12. [Debug & Troubleshooting](#debug--troubleshooting)
13. [API Documentation](#api-documentation)
14. [Training & Staff Resources](#training--staff-resources)
15. [Phase-Specific Documentation](#phase-specific-documentation)
16. [Specialized Features](#specialized-features)
17. [Quick Reference Guides](#quick-reference-guides)
18. [Deprecated Documents](#deprecated-documents)

---

## Overview

The Little Schitt's Creek Library System maintains comprehensive documentation across multiple areas of the platform. This index serves as the master catalog for all operational, technical, and strategic documentation in the repository root directory.

### Purpose of This Index

- Provide a single source of truth for all documentation
- Organize documents by category and purpose
- Track document ownership and maintenance status
- Enable quick discovery of relevant documentation
- Support onboarding and knowledge transfer

### Documentation Structure

```
/opt/lsc/
├── docs/                    # Organized documentation (structured)
│   ├── DOCUMENTATION_INDEX.md (this file)
│   ├── accessibility/
│   ├── api/
│   ├── architecture/
│   ├── audits/
│   ├── features/
│   ├── guides/
│   ├── operations/
│   ├── reviews/
│   ├── security/
│   ├── testing/
│   └── training-plans/
└── *.md                    # Root-level operational docs (cataloged here)
```

---

## Document Lifecycle Policy

### Metadata Fields

All operational documents should include the following metadata (added as comments at the top):

```markdown
<!--
Title: [Document Title]
Purpose: [Brief description]
Owner: [Team/Person responsible]
Last-Reviewed: [YYYY-MM-DD]
Status: [current|deprecated|draft]
Category: [category name]
-->
```

### Document Status Definitions

| Status | Definition | Action Required |
|--------|------------|-----------------|
| **current** | Actively maintained, reflects current state | Review quarterly |
| **deprecated** | Superseded by newer documentation | Consider archiving |
| **draft** | Work in progress, not yet finalized | Complete or remove |

### Maintenance Schedule

- **Roadmap Documents:** Review monthly during strategic planning
- **Production Documents:** Review before each deployment
- **Implementation Guides:** Review after feature completion
- **Quick References:** Review quarterly or when procedures change
- **Audit Reports:** Archive after 90 days, retain for compliance

### Document Ownership

- **Engineering:** Technical specifications, implementation guides, debug documents
- **Operations:** Monitoring, deployment, incident response
- **QA:** Testing documentation, test plans, validation reports
- **Product:** Roadmaps, strategic planning, feature specifications
- **Compliance:** Security audits, privacy policies, regulatory documentation

---

## Category Definitions

### Primary Categories

1. **Roadmap & Strategic Planning** - Long-term vision, strategic initiatives, executive summaries
2. **Production & Deployment** - Production readiness, deployment procedures, go-live checklists
3. **Implementation & Features** - Feature completion summaries, implementation guides, changelogs
4. **Accessibility** - WCAG compliance, accessibility testing, implementation guides
5. **Testing & Quality Assurance** - Test plans, test results, verification reports
6. **Operations & Monitoring** - System monitoring, health checks, operational procedures
7. **Security & Privacy** - Security audits, privacy compliance, vulnerability reports
8. **Audits & Reviews** - System audits, code reviews, compliance assessments
9. **Debug & Troubleshooting** - Debug guides, issue analysis, problem resolution
10. **API Documentation** - API specifications, endpoint documentation, connectivity guides
11. **Training & Staff Resources** - Staff training, quick references, operational guides
12. **Phase-Specific Documentation** - Phase 1-6 implementation reports and summaries
13. **Specialized Features** - Feature-specific documentation (events, reviews, reading lists, etc.)
14. **Quick Reference Guides** - Condensed guides for daily operations
15. **Deprecated Documents** - Historical documents retained for reference

---

## Roadmap & Strategic Planning

Documents related to long-term vision, strategic planning, and roadmap execution.

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [ROADMAP_EXECUTIVE_SUMMARY.md](/opt/lsc/ROADMAP_EXECUTIVE_SUMMARY.md) | 26-week transformation roadmap from internal ops to full ILS | Product | 2026-02-05 | current |
| [ROADMAP_README.md](/opt/lsc/ROADMAP_README.md) | Roadmap documentation overview and navigation | Product | 2026-02-05 | current |
| [ROADMAP_TO_FULL_ILS.md](/opt/lsc/ROADMAP_TO_FULL_ILS.md) | Complete path to Integrated Library System | Product | 2026-02-05 | current |
| [REVISED_PHASE_1_STRATEGY.md](/opt/lsc/REVISED_PHASE_1_STRATEGY.md) | Updated Phase 1 strategic approach | Product | 2026-02-05 | current |
| [REFACTORING_PLAN.md](/opt/lsc/REFACTORING_PLAN.md) | Code refactoring and technical debt plan | Engineering | 2026-02-05 | current |
| [PROJECT_ARCHITECTURE_COMPARISON.md](/opt/lsc/PROJECT_ARCHITECTURE_COMPARISON.md) | Architecture comparison and evolution | Engineering | 2026-02-05 | current |

---

## Production & Deployment

Documents essential for production deployments and go-live procedures.

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [PRODUCTION_READINESS_SUMMARY.md](/opt/lsc/PRODUCTION_READINESS_SUMMARY.md) | Executive summary of production readiness status | Operations | 2026-02-05 | current |
| [PRODUCTION_READINESS.md](/opt/lsc/PRODUCTION_READINESS.md) | Detailed production readiness checklist and verification | Operations | 2026-02-05 | current |
| [PRODUCTION_READINESS_REPORT.md](/opt/lsc/PRODUCTION_READINESS_REPORT.md) | Comprehensive production readiness assessment | Operations | 2026-02-05 | current |
| [DEPLOYMENT_CHECKLIST.md](/opt/lsc/DEPLOYMENT_CHECKLIST.md) | Step-by-step deployment procedures | Operations | 2026-02-05 | current |
| [DEPLOYMENT_STATUS.md](/opt/lsc/DEPLOYMENT_STATUS.md) | Current deployment status and metrics | Operations | 2026-02-05 | current |
| [DEPLOYMENT_SUMMARY.md](/opt/lsc/DEPLOYMENT_SUMMARY.md) | Deployment summary and outcomes | Operations | 2026-02-05 | current |
| [DEPLOYMENT_READY.md](/opt/lsc/DEPLOYMENT_READY.md) | Deployment readiness confirmation | Operations | 2026-02-05 | current |
| [GOLIVE_CHECKLIST.md](/opt/lsc/GOLIVE_CHECKLIST.md) | Go-live checklist and sign-off | Operations | 2026-02-05 | current |
| [PRE_LAUNCH_CHECKLIST.md](/opt/lsc/PRE_LAUNCH_CHECKLIST.md) | Pre-launch verification and validation | Operations | 2026-02-05 | current |
| [MIGRATION_READINESS_ASSESSMENT.md](/opt/lsc/MIGRATION_READINESS_ASSESSMENT.md) | Data migration readiness assessment | Operations | 2026-02-05 | current |
| [ROLLBACK_AND_GIT_PROCEDURES.md](/opt/lsc/ROLLBACK_AND_GIT_PROCEDURES.md) | Emergency rollback and git procedures | Operations | 2026-02-05 | current |

---

## Implementation & Features

Feature completion summaries, implementation guides, and changelogs.

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [IMPLEMENTATION_SUMMARY.md](/opt/lsc/IMPLEMENTATION_SUMMARY.md) | Overall implementation status and summary | Engineering | 2026-02-05 | current |
| [IMPLEMENTATION_READY.md](/opt/lsc/IMPLEMENTATION_READY.md) | Implementation readiness checklist | Engineering | 2026-02-05 | current |
| [IMPLEMENTATION_COMPLETE.md](/opt/lsc/IMPLEMENTATION_COMPLETE.md) | Implementation completion report | Engineering | 2026-02-05 | current |
| [IMPLEMENTATION_CHECKLIST.md](/opt/lsc/IMPLEMENTATION_CHECKLIST.md) | Implementation verification checklist | Engineering | 2026-02-05 | current |
| [WORK_COMPLETION_SUMMARY.md](/opt/lsc/WORK_COMPLETION_SUMMARY.md) | Work completion status across all features | Engineering | 2026-02-05 | current |
| [PROJECT_COMPLETION_SUMMARY.md](/opt/lsc/PROJECT_COMPLETION_SUMMARY.md) | Overall project completion metrics | Product | 2026-02-05 | current |
| [CLEANUP_SUMMARY.md](/opt/lsc/CLEANUP_SUMMARY.md) | Code cleanup and refactoring summary | Engineering | 2026-02-05 | current |
| [FIXES_APPLIED.md](/opt/lsc/FIXES_APPLIED.md) | Applied fixes and patches | Engineering | 2026-02-05 | current |

---

## Accessibility

WCAG 2.1 compliance, accessibility testing, and implementation documentation.

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [ACCESSIBILITY_AUDIT_INDEX.md](/opt/lsc/ACCESSIBILITY_AUDIT_INDEX.md) | Navigation guide for accessibility documentation | QA | 2026-02-05 | current |
| [ACCESSIBILITY_QUICK_START.md](/opt/lsc/ACCESSIBILITY_QUICK_START.md) | Quick start guide for accessibility implementation | QA | 2026-02-05 | current |
| [ACCESSIBILITY_NEURODIVERGENCE_FIRST.md](/opt/lsc/ACCESSIBILITY_NEURODIVERGENCE_FIRST.md) | Neurodivergent-first design principles | Product | 2026-02-05 | current |
| [ACCESSIBILITY_COMPLETION_ROADMAP.md](/opt/lsc/ACCESSIBILITY_COMPLETION_ROADMAP.md) | Roadmap to full accessibility compliance | QA | 2026-02-05 | current |
| [ACCESSIBILITY_CI_CD_SETUP_SUMMARY.md](/opt/lsc/ACCESSIBILITY_CI_CD_SETUP_SUMMARY.md) | CI/CD accessibility testing setup | Engineering | 2026-02-05 | current |
| [WCAG_ACCESSIBILITY_AUDIT_REPORT.md](/opt/lsc/WCAG_ACCESSIBILITY_AUDIT_REPORT.md) | Comprehensive WCAG audit findings | QA | 2026-02-05 | current |
| [WCAG_ACCESSIBILITY_IMPLEMENTATION_GUIDE.md](/opt/lsc/WCAG_ACCESSIBILITY_IMPLEMENTATION_GUIDE.md) | Implementation guide with code examples | Engineering | 2026-02-05 | current |
| [CURRENT_STATUS.md](/opt/lsc/CURRENT_STATUS.md) | Current accessibility project status (85-90% complete) | QA | 2026-02-05 | current |

---

## Testing & Quality Assurance

Test plans, test execution results, and quality verification reports.

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [TESTING_INDEX.md](/opt/lsc/TESTING_INDEX.md) | Testing documentation index and navigation | QA | 2026-02-05 | current |
| [TEST_RESULTS.md](/opt/lsc/TEST_RESULTS.md) | Comprehensive E2E test results (97.2% pass rate) | QA | 2026-02-05 | current |
| [E2E_TEST_EXECUTION_SUMMARY.md](/opt/lsc/E2E_TEST_EXECUTION_SUMMARY.md) | E2E test execution details and evidence | QA | 2026-02-05 | current |
| [TEST_COMPLETION_SUMMARY.md](/opt/lsc/TEST_COMPLETION_SUMMARY.md) | Test completion status across all suites | QA | 2026-02-05 | current |
| [TEST_ACCOUNTS_QUICK_REFERENCE.md](/opt/lsc/TEST_ACCOUNTS_QUICK_REFERENCE.md) | Test account credentials and usage | QA | 2026-02-05 | current |
| [CONTENT_MODERATION_TEST_PLAN.md](/opt/lsc/CONTENT_MODERATION_TEST_PLAN.md) | Content moderation testing procedures | QA | 2026-02-05 | current |
| [PERFORMANCE_TESTING_SUMMARY.md](/opt/lsc/PERFORMANCE_TESTING_SUMMARY.md) | Performance test results and benchmarks | QA | 2026-02-05 | current |
| [CIRCULATION_TESTING_COMPLETE.md](/opt/lsc/CIRCULATION_TESTING_COMPLETE.md) | Circulation module test completion | QA | 2026-02-05 | current |
| [VALIDATION_INDEX.md](/opt/lsc/VALIDATION_INDEX.md) | Validation documentation index | QA | 2026-02-05 | current |
| [TESTING_REPORT.md](/opt/lsc/TESTING_REPORT.md) | Consolidated testing report | QA | 2026-02-05 | current |

---

## Operations & Monitoring

System monitoring, health checks, and operational procedures.

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [OPERATIONS_MONITORING.md](/opt/lsc/OPERATIONS_MONITORING.md) | Operational monitoring procedures | Operations | 2026-02-05 | current |
| [MONITORING_SYSTEM_DOCUMENTATION.md](/opt/lsc/MONITORING_SYSTEM_DOCUMENTATION.md) | Complete monitoring system technical reference | Operations | 2026-02-05 | current |
| [MONITORING_QUICK_START.md](/opt/lsc/MONITORING_QUICK_START.md) | Quick start guide for monitoring dashboard | Operations | 2026-02-05 | current |
| [MONITORING_DOCUMENTATION_INDEX.md](/opt/lsc/MONITORING_DOCUMENTATION_INDEX.md) | Monitoring documentation navigation | Operations | 2026-02-05 | current |
| [MONITORING_AND_ALERTING_COMPLETE.md](/opt/lsc/MONITORING_AND_ALERTING_COMPLETE.md) | Monitoring and alerting implementation complete | Operations | 2026-02-05 | current |
| [SYSTEM_STATUS_REPORT.md](/opt/lsc/SYSTEM_STATUS_REPORT.md) | Current system status and health | Operations | 2026-02-05 | current |
| [SITE_HEALTH_CHECK.md](/opt/lsc/SITE_HEALTH_CHECK.md) | Site health check procedures | Operations | 2026-02-05 | current |
| [CODEBASE_HEALTH_REPORT.md](/opt/lsc/CODEBASE_HEALTH_REPORT.md) | Codebase quality and technical debt report | Engineering | 2026-02-05 | current |

---

## Security & Privacy

Security audits, privacy compliance, and vulnerability assessments.

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [SECURITY_AUDIT.md](/opt/lsc/SECURITY_AUDIT.md) | Security vulnerability audit report (cleared for go-live) | Security | 2026-02-05 | current |
| [STAFF_TRAINING_PRIVACY_AUDIT.md](/opt/lsc/STAFF_TRAINING_PRIVACY_AUDIT.md) | Staff training on privacy audit procedures | Compliance | 2026-02-05 | current |
| [ACCESS_CONTROL_VERIFICATION.md](/opt/lsc/ACCESS_CONTROL_VERIFICATION.md) | Access control verification and testing | Security | 2026-02-05 | current |

---

## Audits & Reviews

System audits, code reviews, and compliance assessments.

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [AUDIT_EXECUTIVE_SUMMARY.md](/opt/lsc/AUDIT_EXECUTIVE_SUMMARY.md) | Executive summary of audit findings | Compliance | 2026-02-05 | current |
| [AUDIT_PATRON_MANAGEMENT.md](/opt/lsc/AUDIT_PATRON_MANAGEMENT.md) | Patron management module audit | Compliance | 2026-02-05 | current |
| [AUDIT_REPORT_PATRON_STAFF_MANAGEMENT.md](/opt/lsc/AUDIT_REPORT_PATRON_STAFF_MANAGEMENT.md) | Patron and staff management audit report | Compliance | 2026-02-05 | current |
| [PATRON_STAFF_AUDIT_REPORT.md](/opt/lsc/PATRON_STAFF_AUDIT_REPORT.md) | Comprehensive patron/staff audit | Compliance | 2026-02-05 | current |
| [CRITICAL_PAGES_AUDIT.md](/opt/lsc/CRITICAL_PAGES_AUDIT.md) | Critical pages security audit | Security | 2026-02-05 | current |
| [LSC_FEATURE_AUDIT.md](/opt/lsc/LSC_FEATURE_AUDIT.md) | Feature completeness audit | Product | 2026-02-05 | current |
| [SEED_DATA_AUDIT.md](/opt/lsc/SEED_DATA_AUDIT.md) | Seed data verification audit | QA | 2026-02-05 | current |
| [ITEM_CONDITION_TRACKING_AUDIT.md](/opt/lsc/ITEM_CONDITION_TRACKING_AUDIT.md) | Item condition tracking audit | Operations | 2026-02-05 | current |
| [ORPHANED_ENDPOINTS_AUDIT_REPORT.md](/opt/lsc/ORPHANED_ENDPOINTS_AUDIT_REPORT.md) | Orphaned API endpoints audit | Engineering | 2026-02-05 | current |

---

## Debug & Troubleshooting

Debug guides, issue analysis, and problem resolution documentation.

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [DEBUG_README.md](/opt/lsc/DEBUG_README.md) | Debug documentation navigation (LSC records visibility) | Engineering | 2026-02-05 | current |
| [DEBUG_SUMMARY.md](/opt/lsc/DEBUG_SUMMARY.md) | Debug summary and quick reference | Engineering | 2026-02-05 | current |
| [DEBUG_LSC_RECORDS_VISIBILITY.md](/opt/lsc/DEBUG_LSC_RECORDS_VISIBILITY.md) | LSC records visibility debug guide (12-part analysis) | Engineering | 2026-02-05 | current |
| [DEBUG_DATA_RELATIONSHIPS.md](/opt/lsc/DEBUG_DATA_RELATIONSHIPS.md) | Data relationship debugging | Engineering | 2026-02-05 | current |
| [DEBUG_DATE_FILTERS.md](/opt/lsc/DEBUG_DATE_FILTERS.md) | Date filter debugging guide | Engineering | 2026-02-05 | current |
| [DEBUG_QUERY_CLAUSES_ANALYSIS.md](/opt/lsc/DEBUG_QUERY_CLAUSES_ANALYSIS.md) | Query clause analysis for debugging | Engineering | 2026-02-05 | current |
| [DEBUG_QUERY_TOOLS_GUIDE.md](/opt/lsc/DEBUG_QUERY_TOOLS_GUIDE.md) | Query debugging tools guide | Engineering | 2026-02-05 | current |
| [LSC_DEBUG_API_TESTS.md](/opt/lsc/LSC_DEBUG_API_TESTS.md) | API test cases for debugging | Engineering | 2026-02-05 | current |
| [LSC_PERMISSIONS_DEBUG_REPORT.md](/opt/lsc/LSC_PERMISSIONS_DEBUG_REPORT.md) | Permissions debugging report | Engineering | 2026-02-05 | current |
| [DATA_RELATIONSHIPS_DEBUG_INDEX.md](/opt/lsc/DATA_RELATIONSHIPS_DEBUG_INDEX.md) | Data relationships debug index | Engineering | 2026-02-05 | current |
| [DATE_FILTER_ISSUES_QUICK_FIX.md](/opt/lsc/DATE_FILTER_ISSUES_QUICK_FIX.md) | Quick fix for date filter issues | Engineering | 2026-02-05 | current |
| [FILTERING_DEBUG_REPORT.md](/opt/lsc/FILTERING_DEBUG_REPORT.md) | Filtering functionality debug report | Engineering | 2026-02-05 | current |
| [QUERY_DEBUGGING_SUMMARY.md](/opt/lsc/QUERY_DEBUGGING_SUMMARY.md) | Query debugging summary | Engineering | 2026-02-05 | current |
| [SEEDED_DATA_DEBUG_GUIDE.md](/opt/lsc/SEEDED_DATA_DEBUG_GUIDE.md) | Seeded data debugging guide | Engineering | 2026-02-05 | current |
| [CRITICAL_FIXES_REQUIRED.md](/opt/lsc/CRITICAL_FIXES_REQUIRED.md) | Critical fixes required before production | Engineering | 2026-02-05 | current |
| [PRODUCTION_ISSUES_AND_FIXES.md](/opt/lsc/PRODUCTION_ISSUES_AND_FIXES.md) | Production issues and applied fixes | Operations | 2026-02-05 | current |

---

## API Documentation

API specifications, endpoint documentation, and connectivity guides.

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [API_ANALYSIS_INDEX.md](/opt/lsc/API_ANALYSIS_INDEX.md) | API analysis documentation index | Engineering | 2026-02-05 | current |
| [API_REVIEW_SUMMARY.md](/opt/lsc/API_REVIEW_SUMMARY.md) | API review and recommendations | Engineering | 2026-02-05 | current |
| [API_GAP_ANALYSIS_REPORT.md](/opt/lsc/API_GAP_ANALYSIS_REPORT.md) | API gap analysis and missing features | Engineering | 2026-02-05 | current |
| [API_CONNECTIVITY_ANALYSIS.md](/opt/lsc/API_CONNECTIVITY_ANALYSIS.md) | API connectivity analysis and testing | Engineering | 2026-02-05 | current |
| [API_CONNECTIVITY_FIX_SUMMARY.md](/opt/lsc/API_CONNECTIVITY_FIX_SUMMARY.md) | API connectivity fixes applied | Engineering | 2026-02-05 | current |
| [ORPHANED_ENDPOINTS_ANALYSIS.md](/opt/lsc/ORPHANED_ENDPOINTS_ANALYSIS.md) | Analysis of orphaned API endpoints | Engineering | 2026-02-05 | current |

---

## Training & Staff Resources

Staff training materials, quick references, and operational guides.

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [STAFF_QUICK_REFERENCE.md](/opt/lsc/STAFF_QUICK_REFERENCE.md) | Quick reference guide for staff operations | Operations | 2026-02-05 | current |
| [STAFF_TRAINING_EVENT_MODERATION.md](/opt/lsc/STAFF_TRAINING_EVENT_MODERATION.md) | Event moderation training for staff | Training | 2026-02-05 | current |
| [STAFF_TRAINING_REVIEW_MANAGEMENT.md](/opt/lsc/STAFF_TRAINING_REVIEW_MANAGEMENT.md) | Review management training | Training | 2026-02-05 | current |
| [LSC_PERMISSIONS_TESTING_GUIDE.md](/opt/lsc/LSC_PERMISSIONS_TESTING_GUIDE.md) | Permissions testing guide for staff | Training | 2026-02-05 | current |
| [DEMO_INSTRUCTIONS.md](/opt/lsc/DEMO_INSTRUCTIONS.md) | System demonstration instructions | Training | 2026-02-05 | current |

---

## Phase-Specific Documentation

Documentation organized by implementation phases.

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [PHASE_1_TECHNICAL_SPEC.md](/opt/lsc/PHASE_1_TECHNICAL_SPEC.md) | Phase 1 technical specifications | Engineering | 2026-02-05 | current |
| [PHASE_1_IMPLEMENTATION_REPORT.md](/opt/lsc/PHASE_1_IMPLEMENTATION_REPORT.md) | Phase 1 implementation completion report | Engineering | 2026-02-05 | current |
| [PHASE2_IMPLEMENTATION_SUMMARY.md](/opt/lsc/PHASE2_IMPLEMENTATION_SUMMARY.md) | Phase 2 implementation summary | Engineering | 2026-02-05 | current |
| [PHASE2_TECHNICAL_REFERENCE.md](/opt/lsc/PHASE2_TECHNICAL_REFERENCE.md) | Phase 2 technical reference | Engineering | 2026-02-05 | current |
| [PHASE_4_COMPLETION_REPORT.md](/opt/lsc/PHASE_4_COMPLETION_REPORT.md) | Phase 4 completion report | Engineering | 2026-02-05 | current |
| [PHASE_5_COMPLETION_REPORT.md](/opt/lsc/PHASE_5_COMPLETION_REPORT.md) | Phase 5 completion report | Engineering | 2026-02-05 | current |
| [PHASE_5_IMPLEMENTATION_ROADMAP.md](/opt/lsc/PHASE_5_IMPLEMENTATION_ROADMAP.md) | Phase 5 implementation roadmap | Product | 2026-02-05 | current |
| [PHASE_5_INDEX.md](/opt/lsc/PHASE_5_INDEX.md) | Phase 5 documentation index | Product | 2026-02-05 | current |
| [PHASE_6_FINAL_SESSION_REPORT.md](/opt/lsc/PHASE_6_FINAL_SESSION_REPORT.md) | Phase 6 final session report | Engineering | 2026-02-05 | current |
| [PHASE_6_PROGRESS_REPORT.md](/opt/lsc/PHASE_6_PROGRESS_REPORT.md) | Phase 6 progress report | Engineering | 2026-02-05 | current |
| [PHASE_6_PROGRESS_UPDATE.md](/opt/lsc/PHASE_6_PROGRESS_UPDATE.md) | Phase 6 progress update | Engineering | 2026-02-05 | current |
| [PHASE_6_TEST_PLAN.md](/opt/lsc/PHASE_6_TEST_PLAN.md) | Phase 6 test plan | QA | 2026-02-05 | current |
| [PHASE_COMPLETION_REPORT.md](/opt/lsc/PHASE_COMPLETION_REPORT.md) | Overall phase completion summary | Product | 2026-02-05 | current |

---

## Specialized Features

Feature-specific documentation for specialized modules.

### Event Management

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [EVENT_MANAGEMENT_QUICK_START.md](/opt/lsc/EVENT_MANAGEMENT_QUICK_START.md) | Event management quick start | Training | 2026-02-05 | current |
| [EVENT_MANAGEMENT_PRODUCTION_VERIFICATION.md](/opt/lsc/EVENT_MANAGEMENT_PRODUCTION_VERIFICATION.md) | Event management production verification | QA | 2026-02-05 | current |
| [EVENT_REVIEW_MODERATION_IMPLEMENTATION.md](/opt/lsc/EVENT_REVIEW_MODERATION_IMPLEMENTATION.md) | Event review moderation implementation | Engineering | 2026-02-05 | current |
| [EVENT_SYSTEM_TECHNICAL_REFERENCE.md](/opt/lsc/EVENT_SYSTEM_TECHNICAL_REFERENCE.md) | Event system technical reference | Engineering | 2026-02-05 | current |
| [HARDCODED_EVENTS_ANALYSIS.md](/opt/lsc/HARDCODED_EVENTS_ANALYSIS.md) | Hardcoded events analysis | Engineering | 2026-02-05 | current |

### Reading Lists & Social Features

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [READING_LIST_SHARING_INDEX.md](/opt/lsc/READING_LIST_SHARING_INDEX.md) | Reading list sharing documentation index | Engineering | 2026-02-05 | current |
| [READING_LIST_SHARING_QUICK_REFERENCE.md](/opt/lsc/READING_LIST_SHARING_QUICK_REFERENCE.md) | Reading list sharing quick reference | Training | 2026-02-05 | current |
| [READING_LIST_SHARING_IMPLEMENTATION.md](/opt/lsc/READING_LIST_SHARING_IMPLEMENTATION.md) | Reading list sharing implementation guide | Engineering | 2026-02-05 | current |
| [READING_LIST_SHARING_COMPLETE.md](/opt/lsc/READING_LIST_SHARING_COMPLETE.md) | Reading list sharing completion summary | Engineering | 2026-02-05 | current |
| [READING_LIST_SHARING_CHANGELOG.md](/opt/lsc/READING_LIST_SHARING_CHANGELOG.md) | Reading list sharing changelog | Engineering | 2026-02-05 | current |
| [PUBLIC_READING_LISTS_IMPLEMENTATION.md](/opt/lsc/PUBLIC_READING_LISTS_IMPLEMENTATION.md) | Public reading lists implementation | Engineering | 2026-02-05 | current |
| [PUBLIC_READING_LISTS_COMPLETION_SUMMARY.md](/opt/lsc/PUBLIC_READING_LISTS_COMPLETION_SUMMARY.md) | Public reading lists completion | Engineering | 2026-02-05 | current |
| [SOCIAL_SHARING_IMPLEMENTATION.md](/opt/lsc/SOCIAL_SHARING_IMPLEMENTATION.md) | Social sharing implementation | Engineering | 2026-02-05 | current |

### Review Management

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [REVIEW_MANAGEMENT_IMPLEMENTATION.md](/opt/lsc/REVIEW_MANAGEMENT_IMPLEMENTATION.md) | Review management implementation | Engineering | 2026-02-05 | current |
| [REVIEW_MANAGEMENT_QUICK_REFERENCE.md](/opt/lsc/REVIEW_MANAGEMENT_QUICK_REFERENCE.md) | Review management quick reference | Training | 2026-02-05 | current |
| [REVIEW_RESPONSE_SYSTEM_SUMMARY.md](/opt/lsc/REVIEW_RESPONSE_SYSTEM_SUMMARY.md) | Review response system summary | Engineering | 2026-02-05 | current |
| [REVIEW_RESPONSE_QUICK_START.md](/opt/lsc/REVIEW_RESPONSE_QUICK_START.md) | Review response quick start | Training | 2026-02-05 | current |
| [REVIEW_RESPONSE_IMPLEMENTATION_GUIDE.md](/opt/lsc/REVIEW_RESPONSE_IMPLEMENTATION_GUIDE.md) | Review response implementation guide | Engineering | 2026-02-05 | current |

### Content Moderation & Flagging

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [CONTENT_FLAGGING_SYSTEM_SUMMARY.md](/opt/lsc/CONTENT_FLAGGING_SYSTEM_SUMMARY.md) | Content flagging system summary | Engineering | 2026-02-05 | current |
| [MODERATION_QUICK_REFERENCE.md](/opt/lsc/MODERATION_QUICK_REFERENCE.md) | Content moderation quick reference | Training | 2026-02-05 | current |

### Meta Tags & SEO

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [META_TAGS_IMPLEMENTATION.md](/opt/lsc/META_TAGS_IMPLEMENTATION.md) | Meta tags implementation guide | Engineering | 2026-02-05 | current |
| [META_TAGS_QUICK_START.md](/opt/lsc/META_TAGS_QUICK_START.md) | Meta tags quick start | Engineering | 2026-02-05 | current |

### HTTP 405 Error Handling

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [HTTP_405_COMPLETE_PROJECT_SUMMARY.md](/opt/lsc/HTTP_405_COMPLETE_PROJECT_SUMMARY.md) | HTTP 405 project completion summary | Engineering | 2026-02-05 | current |
| [HTTP_405_FINAL_SUMMARY.md](/opt/lsc/HTTP_405_FINAL_SUMMARY.md) | HTTP 405 final summary | Engineering | 2026-02-05 | current |
| [HTTP_405_IMPLEMENTATION_SUMMARY.md](/opt/lsc/HTTP_405_IMPLEMENTATION_SUMMARY.md) | HTTP 405 implementation summary | Engineering | 2026-02-05 | current |
| [HTTP_405_MONITORING_FILES.md](/opt/lsc/HTTP_405_MONITORING_FILES.md) | HTTP 405 monitoring files | Operations | 2026-02-05 | current |
| [HTTP_405_MONITORING_IMPLEMENTATION_SUMMARY.md](/opt/lsc/HTTP_405_MONITORING_IMPLEMENTATION_SUMMARY.md) | HTTP 405 monitoring implementation | Operations | 2026-02-05 | current |
| [HTTP_405_MONITORING_INDEX.md](/opt/lsc/HTTP_405_MONITORING_INDEX.md) | HTTP 405 monitoring index | Operations | 2026-02-05 | current |
| [HTTP_405_QUICK_START.md](/opt/lsc/HTTP_405_QUICK_START.md) | HTTP 405 quick start | Engineering | 2026-02-05 | current |
| [HTTP_405_TEST_SUITE.md](/opt/lsc/HTTP_405_TEST_SUITE.md) | HTTP 405 test suite | QA | 2026-02-05 | current |
| [HTTP_405_TEST_SUITE_INDEX.md](/opt/lsc/HTTP_405_TEST_SUITE_INDEX.md) | HTTP 405 test suite index | QA | 2026-02-05 | current |
| [FIX_405_GUIDE.md](/opt/lsc/FIX_405_GUIDE.md) | Guide to fixing 405 errors | Engineering | 2026-02-05 | current |
| [FINAL_HTTP_405_REMEDIATION_SUMMARY.md](/opt/lsc/FINAL_HTTP_405_REMEDIATION_SUMMARY.md) | Final HTTP 405 remediation summary | Engineering | 2026-02-05 | current |

### Indie Author & Royalties

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [INDIE_ROYALTIES_PR_REVIEW.md](/opt/lsc/INDIE_ROYALTIES_PR_REVIEW.md) | Indie royalties PR review | Engineering | 2026-02-05 | current |
| [INDIE_ROYALTY_COMPLIANCE_ANALYSIS.md](/opt/lsc/INDIE_ROYALTY_COMPLIANCE_ANALYSIS.md) | Indie royalty compliance analysis | Compliance | 2026-02-05 | current |
| [INDIE_ROYALTY_FIXES_COMPLETE.md](/opt/lsc/INDIE_ROYALTY_FIXES_COMPLETE.md) | Indie royalty fixes completion | Engineering | 2026-02-05 | current |
| [INDIE_ROYALTY_QUICK_REFERENCE.md](/opt/lsc/INDIE_ROYALTY_QUICK_REFERENCE.md) | Indie royalty quick reference | Training | 2026-02-05 | current |
| [LSC_INDIE_AUTHOR_TEST_SUMMARY.md](/opt/lsc/LSC_INDIE_AUTHOR_TEST_SUMMARY.md) | Indie author test summary | QA | 2026-02-05 | current |

### Learning Features

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [LEARNING_AREA_ENHANCEMENT_REVIEW.md](/opt/lsc/LEARNING_AREA_ENHANCEMENT_REVIEW.md) | Learning area enhancement review | Product | 2026-02-05 | current |
| [LEARNING_FEATURES_TEST_REPORT.md](/opt/lsc/LEARNING_FEATURES_TEST_REPORT.md) | Learning features test report | QA | 2026-02-05 | current |
| [LEARNING_FEATURES_TEST_VERIFICATION.md](/opt/lsc/LEARNING_FEATURES_TEST_VERIFICATION.md) | Learning features test verification | QA | 2026-02-05 | current |
| [LEARNING_TESTS_INDEX.md](/opt/lsc/LEARNING_TESTS_INDEX.md) | Learning tests documentation index | QA | 2026-02-05 | current |
| [LEARNING_TESTS_QUICK_REFERENCE.md](/opt/lsc/LEARNING_TESTS_QUICK_REFERENCE.md) | Learning tests quick reference | QA | 2026-02-05 | current |
| [READING_GAMIFICATION_TEST_REPORT.md](/opt/lsc/READING_GAMIFICATION_TEST_REPORT.md) | Reading gamification test report | QA | 2026-02-05 | current |

### Cataloging & MARC

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [CATALOGING_INTERFACE_REVIEW.md](/opt/lsc/CATALOGING_INTERFACE_REVIEW.md) | Cataloging interface review | Product | 2026-02-05 | current |
| [MARC_EDITING_VERIFICATION_REPORT.md](/opt/lsc/MARC_EDITING_VERIFICATION_REPORT.md) | MARC editing verification | QA | 2026-02-05 | current |
| [MARC_FIELD_PROTECTION_GUIDE.md](/opt/lsc/MARC_FIELD_PROTECTION_GUIDE.md) | MARC field protection guide | Training | 2026-02-05 | current |
| [BIBFRAME_UI_INTEGRATION.md](/opt/lsc/BIBFRAME_UI_INTEGRATION.md) | BIBFRAME UI integration | Engineering | 2026-02-05 | current |
| [MULTILINGUAL_CATALOGING_VERIFICATION.md](/opt/lsc/MULTILINGUAL_CATALOGING_VERIFICATION.md) | Multilingual cataloging verification | QA | 2026-02-05 | current |

### Circulation & Fines

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [CIRCULATION_POLICY_REVIEW.md](/opt/lsc/CIRCULATION_POLICY_REVIEW.md) | Circulation policy review | Operations | 2026-02-05 | current |
| [FINE_SYSTEM_TEST_VERIFICATION.md](/opt/lsc/FINE_SYSTEM_TEST_VERIFICATION.md) | Fine system test verification | QA | 2026-02-05 | current |
| [FINE_SYSTEM_VERIFICATION_REPORT.md](/opt/lsc/FINE_SYSTEM_VERIFICATION_REPORT.md) | Fine system verification report | QA | 2026-02-05 | current |

### Acquisitions & Transit

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [ACQUISITION_WORKFLOW_VERIFICATION.md](/opt/lsc/ACQUISITION_WORKFLOW_VERIFICATION.md) | Acquisition workflow verification | QA | 2026-02-05 | current |
| [ILL_AND_TRANSIT_VERIFICATION.md](/opt/lsc/ILL_AND_TRANSIT_VERIFICATION.md) | ILL and transit verification | QA | 2026-02-05 | current |

### Analytics & Reporting

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [ANALYTICS_VERIFICATION_REPORT.md](/opt/lsc/ANALYTICS_VERIFICATION_REPORT.md) | Analytics verification report | QA | 2026-02-05 | current |

### Board & Governance

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [BOARD_GOVERNANCE_VERIFICATION_REPORT.md](/opt/lsc/BOARD_GOVERNANCE_VERIFICATION_REPORT.md) | Board governance verification | Compliance | 2026-02-05 | current |
| [BOARD_TREASURER_DASHBOARD.md](/opt/lsc/BOARD_TREASURER_DASHBOARD.md) | Board treasurer dashboard | Product | 2026-02-05 | current |
| [TREASURER_ENDPOINTS_CHECKLIST.md](/opt/lsc/TREASURER_ENDPOINTS_CHECKLIST.md) | Treasurer endpoints checklist | Engineering | 2026-02-05 | current |

### Makerspace

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [MAKERSPACE_TEST_REPORT.md](/opt/lsc/MAKERSPACE_TEST_REPORT.md) | Makerspace test report | QA | 2026-02-05 | current |

### User Management

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [USER_MANAGEMENT_TEST_VALIDATION.md](/opt/lsc/USER_MANAGEMENT_TEST_VALIDATION.md) | User management test validation | QA | 2026-02-05 | current |
| [NOTIFICATION_PREFERENCES_VERIFICATION.md](/opt/lsc/NOTIFICATION_PREFERENCES_VERIFICATION.md) | Notification preferences verification | QA | 2026-02-05 | current |

### Item Tracking

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [ITEM_CONDITION_TRACKING_SUMMARY.md](/opt/lsc/ITEM_CONDITION_TRACKING_SUMMARY.md) | Item condition tracking summary | Engineering | 2026-02-05 | current |

---

## Quick Reference Guides

Condensed guides for daily operations and common tasks.

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [LSC_QUICK_REFERENCE.md](/opt/lsc/LSC_QUICK_REFERENCE.md) | LSC system quick reference | Training | 2026-02-05 | current |
| [LSC_WHERE_CLAUSE_REFERENCE.md](/opt/lsc/LSC_WHERE_CLAUSE_REFERENCE.md) | SQL WHERE clause reference | Engineering | 2026-02-05 | current |
| [STARTUP_QUICK_REFERENCE.md](/opt/lsc/STARTUP_QUICK_REFERENCE.md) | System startup quick reference | Operations | 2026-02-05 | current |
| [STARTUP_SEEDING_INDEX.md](/opt/lsc/STARTUP_SEEDING_INDEX.md) | Startup seeding documentation index | Operations | 2026-02-05 | current |
| [STARTUP_FILES_MANIFEST.md](/opt/lsc/STARTUP_FILES_MANIFEST.md) | Startup files manifest | Operations | 2026-02-05 | current |

---

## Deprecated Documents

Historical documents retained for reference but no longer actively maintained.

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [COMPLETE_DOCUMENTATION_INDEX.md](/opt/lsc/COMPLETE_DOCUMENTATION_INDEX.md) | Previous documentation index (superseded by this file) | Documentation | 2026-02-05 | deprecated |
| [INDEX_AND_NAVIGATION.md](/opt/lsc/INDEX_AND_NAVIGATION.md) | Old navigation index | Documentation | 2026-02-05 | deprecated |
| [DEAD_CODE_REMOVAL_ANALYSIS.md](/opt/lsc/DEAD_CODE_REMOVAL_ANALYSIS.md) | Dead code removal analysis (completed) | Engineering | 2026-02-05 | deprecated |
| [DOCKER_BUILD_FIX_ANALYSIS.md](/opt/lsc/DOCKER_BUILD_FIX_ANALYSIS.md) | Docker build fix analysis (completed) | Engineering | 2026-02-05 | deprecated |
| [DOCKER_REVIEW_REPORT.md](/opt/lsc/DOCKER_REVIEW_REPORT.md) | Docker review report (completed) | Engineering | 2026-02-05 | deprecated |
| [APP_STARTUP_ANALYSIS.md](/opt/lsc/APP_STARTUP_ANALYSIS.md) | App startup analysis (completed) | Engineering | 2026-02-05 | deprecated |
| [CONFIGURATION_ANALYSIS_SUMMARY.md](/opt/lsc/CONFIGURATION_ANALYSIS_SUMMARY.md) | Configuration analysis (completed) | Engineering | 2026-02-05 | deprecated |
| [FILTER_FIXES_AND_CODE_EXAMPLES.md](/opt/lsc/FILTER_FIXES_AND_CODE_EXAMPLES.md) | Filter fixes (completed) | Engineering | 2026-02-05 | deprecated |
| [FILTER_STATE_ANALYSIS.md](/opt/lsc/FILTER_STATE_ANALYSIS.md) | Filter state analysis (completed) | Engineering | 2026-02-05 | deprecated |
| [RELATIONSHIP_FIXES.md](/opt/lsc/RELATIONSHIP_FIXES.md) | Relationship fixes (completed) | Engineering | 2026-02-05 | deprecated |
| [SEED_FIXES_SUMMARY.md](/opt/lsc/SEED_FIXES_SUMMARY.md) | Seed fixes summary (completed) | Engineering | 2026-02-05 | deprecated |
| [MERGE_COMPLETION_REPORT.md](/opt/lsc/MERGE_COMPLETION_REPORT.md) | Merge completion report (completed) | Engineering | 2026-02-05 | deprecated |
| [MERGE_SUMMARY.md](/opt/lsc/MERGE_SUMMARY.md) | Merge summary (completed) | Engineering | 2026-02-05 | deprecated |
| [PR_MERGE_PLAN.md](/opt/lsc/PR_MERGE_PLAN.md) | PR merge plan (completed) | Engineering | 2026-02-05 | deprecated |
| [MIGRATION_ANALYSIS.md](/opt/lsc/MIGRATION_ANALYSIS.md) | Migration analysis (completed) | Engineering | 2026-02-05 | deprecated |
| [DETAILED_MODEL_MAPPING.md](/opt/lsc/DETAILED_MODEL_MAPPING.md) | Detailed model mapping (completed) | Engineering | 2026-02-05 | deprecated |
| [LSC_ANALYSIS_INDEX.md](/opt/lsc/LSC_ANALYSIS_INDEX.md) | LSC analysis index (completed) | Engineering | 2026-02-05 | deprecated |
| [LSC_CODEBASE_ANALYSIS.md](/opt/lsc/LSC_CODEBASE_ANALYSIS.md) | LSC codebase analysis (completed) | Engineering | 2026-02-05 | deprecated |
| [PROJECT_ANALYSIS_COMPREHENSIVE.md](/opt/lsc/PROJECT_ANALYSIS_COMPREHENSIVE.md) | Comprehensive project analysis (completed) | Product | 2026-02-05 | deprecated |
| [STAFF_DASHBOARD_PRODUCTION_READINESS.md](/opt/lsc/STAFF_DASHBOARD_PRODUCTION_READINESS.md) | Staff dashboard readiness (completed) | Operations | 2026-02-05 | deprecated |
| [STAFF_STEALTH_UPDATES_RECOMMENDATIONS.md](/opt/lsc/STAFF_STEALTH_UPDATES_RECOMMENDATIONS.md) | Staff stealth updates (completed) | Operations | 2026-02-05 | deprecated |
| [QA_CATALOG_TEST_PLAN.md](/opt/lsc/QA_CATALOG_TEST_PLAN.md) | QA catalog test plan (executed) | QA | 2026-02-05 | deprecated |

---

## Special Documents

Documents that don't fit standard categories but serve important purposes.

| Document | Purpose | Owner | Last-Reviewed | Status |
|----------|---------|-------|---------------|--------|
| [README.md](/opt/lsc/README.md) | Project overview and getting started | Product | 2026-02-05 | current |
| [LICENSE-THIRD-PARTY.md](/opt/lsc/LICENSE-THIRD-PARTY.md) | Third-party license attributions | Legal | 2026-02-05 | current |
| [CLAUDE_CODE_GOLIVE_PROMPTS.md](/opt/lsc/CLAUDE_CODE_GOLIVE_PROMPTS.md) | AI assistant go-live prompts | Engineering | 2026-02-05 | current |

---

## Using This Index

### Finding Documents

1. **Browse by Category**: Use the table of contents to jump to relevant sections
2. **Search by Keyword**: Use Ctrl+F / Cmd+F to search for specific terms
3. **Check Status**: Filter by current/deprecated/draft status
4. **Review by Owner**: Find documents by responsible team

### Document Status Indicators

- **current**: Actively maintained, reflects current state
- **deprecated**: Superseded but retained for historical reference
- **draft**: Work in progress, not yet finalized

### Contributing Updates

When creating or updating documents:

1. Add metadata comments to the document header
2. Update this index with the new document entry
3. Assign appropriate category and owner
4. Set status and last-reviewed date
5. Create PR for documentation team review

---

## Document Statistics

- **Total Root-Level Docs**: 195 markdown files
- **Cataloged Current**: 170+ documents
- **Categories**: 15 primary categories
- **Owners**: 7 teams (Engineering, Operations, QA, Product, Security, Compliance, Training)
- **Last Full Review**: 2026-02-05

---

## Maintenance Notes

### Next Review Date: 2026-03-05

### Upcoming Actions

- Archive deprecated documents older than 90 days
- Review draft documents for completion
- Update ownership assignments
- Verify all links are valid
- Add new documents created since last review

---

## Contact

For questions about this index or to suggest improvements:

- **Documentation Team**: docs@littleschitt.library
- **Product Team**: product@littleschitt.library
- **Engineering**: engineering@littleschitt.library

---

**Document Version**: 1.0.0
**Created**: 2026-02-05
**Last Updated**: 2026-02-05
**Next Review**: 2026-03-05
