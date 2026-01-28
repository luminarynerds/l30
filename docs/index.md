# LSC Library System - Complete Documentation Index

**Last Updated:** January 28, 2026
**Total Documents:** 45+ files organized across 8 categories

This index provides a searchable reference to all documentation in the LSC Library System. Use Ctrl+F / Cmd+F to search.

---

## Quick Links

- [Documentation Hub](./README.md) - Start here for navigation
- [Project README](../README.md) - Main project overview
- [Getting Started](./guides/getting-started.md) - New developer onboarding
- [API Reference](./api/overview.md) - Complete API documentation
- [Deployment Guide](./operations/deployment.md) - Production deployment
- [Security Overview](./security/overview.md) - Security architecture

---

## Active Documentation

### Guides (User-Facing Tutorials)

| Document | Path | Description | Audience |
|----------|------|-------------|----------|
| **Getting Started Guide** | [guides/getting-started.md](./guides/getting-started.md) | New developer onboarding, environment setup | Developers |
| **Quick Reference** | [guides/quick-reference.md](./guides/quick-reference.md) | Common tasks and commands | All |
| **Troubleshooting Guide** | [guides/troubleshooting.md](./guides/troubleshooting.md) | Common issues and solutions | All |

### Architecture (System Design)

| Document | Path | Description | Last Updated |
|----------|------|-------------|--------------|
| **Architecture Overview** | [architecture/overview.md](./architecture/overview.md) | High-level system architecture, tech stack | 2026-01-15 |
| **Backend Architecture** | [architecture/backend.md](./architecture/backend.md) | FastAPI structure, patterns, request flow | 2026-01-15 |
| **Frontend Architecture** | [architecture/frontend.md](./architecture/frontend.md) | React components, state management, routing | 2026-01-15 |
| **Database Design** | [architecture/database.md](./architecture/database.md) | Schema, relationships, indexes, 39 tables | 2026-01-15 |
| **Authentication Flow** | [architecture/authentication.md](./architecture/authentication.md) | JWT auth, registration, token refresh | 2026-01-15 |
| **Design Decisions (ADRs)** | [architecture/design-decisions.md](./architecture/design-decisions.md) | Technology choices, trade-offs, rationale | 2026-01-15 |

### API Documentation (Reference)

| Document | Path | Endpoints | Description |
|----------|------|-----------|-------------|
| **API Overview** | [api/overview.md](./api/overview.md) | - | REST principles, versioning, error handling |
| **Authentication API** | [api/authentication.md](./api/authentication.md) | 8 | Login, register, refresh, logout, password reset |
| **Catalog API** | [api/catalog.md](./api/catalog.md) | 6 | Search, browse, item details |
| **Circulation API** | [api/circulation.md](./api/circulation.md) | 10 | Checkouts, holds, renewals, returns |
| **Staff API** | [api/staff.md](./api/staff.md) | 25 | Dashboard, inventory, patron management |
| **Request/Response Schemas** | [api/schemas.md](./api/schemas.md) | - | Pydantic models, validation rules |

### Development (Process & Standards)

| Document | Path | Description | Audience |
|----------|------|-------------|----------|
| **Contributing Guidelines** | [development/contributing.md](./development/contributing.md) | Workflow, PR process, code review | Developers |
| **Development Setup** | [development/setup.md](./development/setup.md) | Local environment, dependencies, Docker | Developers |
| **Testing Guide** | [development/testing.md](./development/testing.md) | Test strategies, coverage, fixtures | Developers |
| **Code Style Guide** | [development/code-style.md](./development/code-style.md) | Python/TypeScript standards, linting | Developers |
| **CI/CD Pipeline** | [development/ci-cd.md](./development/ci-cd.md) | GitHub Actions, automated checks | Developers |

### Operations (Production Support)

| Document | Path | Description | Status |
|----------|------|-------------|--------|
| **Deployment Guide** | [operations/deployment.md](./operations/deployment.md) | Step-by-step production deployment | Production |
| **Deployment Checklist** | [operations/deployment-checklist.md](./operations/deployment-checklist.md) | Pre-deployment verification | Production |
| **Production Checklist** | [operations/production-checklist.md](./operations/production-checklist.md) | Production readiness verification | Production |
| **Runbooks** | [operations/runbooks.md](./operations/runbooks.md) | Incident response, troubleshooting | Production |
| **Training Setup** | [operations/training-setup.md](./operations/training-setup.md) | Training environment configuration | Reference |

#### Monitoring Documentation

| Document | Path | Description |
|----------|------|-------------|
| **Monitoring Overview** | [operations/monitoring/overview.md](./operations/monitoring/overview.md) | Three-layer monitoring strategy |
| **Sentry Setup** | [operations/monitoring/sentry.md](./operations/monitoring/sentry.md) | Error tracking configuration |
| **Structured Logging** | [operations/monitoring/logging.md](./operations/monitoring/logging.md) | JSON logging, log levels |
| **Dashboards** | [operations/monitoring/dashboards.md](./operations/monitoring/dashboards.md) | Monitoring dashboard configuration |
| **Command Reference** | [operations/monitoring/commands.md](./operations/monitoring/commands.md) | Monitoring CLI commands |

#### Backup & Recovery

| Document | Path | Description |
|----------|------|-------------|
| **Backup Procedures** | [operations/backup/procedures.md](./operations/backup/procedures.md) | Backup strategy, recovery processes |
| **Offsite Backup Setup** | [operations/backup/offsite-setup.md](./operations/backup/offsite-setup.md) | Remote backup configuration |

### Security (Security Controls)

| Document | Path | Description | Last Updated |
|----------|------|-------------|--------------|
| **Security Overview** | [security/overview.md](./security/overview.md) | Security architecture and principles | 2026-01-15 |
| **Security Practices** | [security/practices.md](./security/practices.md) | Best practices, secure coding | 2026-01-15 |
| **Incident Response** | [security/incident-response.md](./security/incident-response.md) | Security incident procedures | 2026-01-28 |
| **Compliance** | [security/compliance.md](./security/compliance.md) | Security compliance requirements | 2026-01-15 |
| **Secrets Management** | [security/secrets-management.md](./security/secrets-management.md) | Environment variables, key rotation | 2026-01-28 |

#### Security Audit Reports

| Document | Path | Date | Status |
|----------|------|------|--------|
| **2026-01 Audit Reports** | [security/audit-reports/2026-01/](./security/audit-reports/2026-01/) | Jan 2026 | Archived |

### Features (Product Documentation)

| Document | Path | Description | Status |
|----------|------|-------------|--------|
| **Event Administration** | [features/events-admin.md](./features/events-admin.md) | Event management feature spec | Complete |
| **Learning System** | [features/learning-system.md](./features/learning-system.md) | Courses, lessons, reading programs | Planned |
| **Governance Tools** | [features/governance.md](./features/governance.md) | Board meetings, voting, minutes | Planned |
| **Acquisitions** | [features/acquisitions.md](./features/acquisitions.md) | Purchase orders, vendor management | Planned |

### Release Notes

| Document | Path | Version | Date |
|----------|------|---------|------|
| **Version 1.0** | [release-notes/v1.0.md](./release-notes/v1.0.md) | 1.0 | 2026-01-15 |
| **Template** | [release-notes/template.md](./release-notes/template.md) | - | - |

---

## Archived Documentation

Historical documentation preserved for compliance and reference. Not actively maintained.

### Archives Structure

```
archives/
├── README.md                      # Archive organization guide
├── audits-2026-01/                # January 2026 audit reports (13 files)
├── security-assessments/          # Security assessment reports (13 files)
├── deployment-history/            # Historical deployment docs (8 files)
├── status-reports/                # Project completion reports (38+ files)
└── refactoring/                   # Refactoring summaries (historical)
```

### Archive Categories

| Category | Files | Description | Date Range |
|----------|-------|-------------|------------|
| **Audit Reports** | 13 | Security audits, performance audits | Jan 2026 |
| **Security Assessments** | 13 | Security fixes, scan results | Jan 2026 |
| **Deployment History** | 8 | Historical deployment guides | 2025-2026 |
| **Status Reports** | 38+ | Completion reports, mission summaries | 2025-2026 |
| **Refactoring** | 1+ | Code refactoring summaries | 2026 |

**Total Archived:** 72+ files preserved from root-level consolidation

---

## Documentation by Audience

### New Team Members

**Start Here:**
1. [Project README](../README.md) - System overview
2. [Getting Started Guide](./guides/getting-started.md) - Environment setup
3. [Architecture Overview](./architecture/overview.md) - System understanding
4. [Contributing Guidelines](./development/contributing.md) - Development workflow

**Then Review:**
- [API Overview](./api/overview.md)
- [Code Style Guide](./development/code-style.md)
- [Testing Guide](./development/testing.md)

### Backend Developers

**Essential Docs:**
- [Backend Architecture](./architecture/backend.md)
- [Database Design](./architecture/database.md)
- [API Documentation](./api/)
- [Testing Guide](./development/testing.md)

**Reference:**
- [Authentication Flow](./architecture/authentication.md)
- [Security Practices](./security/practices.md)

### Frontend Developers

**Essential Docs:**
- [Frontend Architecture](./architecture/frontend.md)
- [API Schemas](./api/schemas.md)
- [Development Setup](./development/setup.md)

**Reference:**
- [Code Style Guide](./development/code-style.md)
- [CI/CD Pipeline](./development/ci-cd.md)

### Site Reliability Engineers (SRE)

**Essential Docs:**
- [Deployment Guide](./operations/deployment.md)
- [Runbooks](./operations/runbooks.md)
- [Monitoring Overview](./operations/monitoring/overview.md)
- [Backup Procedures](./operations/backup/procedures.md)

**Reference:**
- [Architecture Overview](./architecture/overview.md)
- [Production Checklist](./operations/production-checklist.md)
- [Command Reference](./operations/monitoring/commands.md)

### Security Engineers

**Essential Docs:**
- [Security Overview](./security/overview.md)
- [Incident Response](./security/incident-response.md)
- [Security Practices](./security/practices.md)
- [Compliance](./security/compliance.md)

**Reference:**
- [Authentication Flow](./architecture/authentication.md)
- [Secrets Management](./security/secrets-management.md)
- [Audit Reports](./security/audit-reports/)

### Product Managers

**Essential Docs:**
- [Project README](../README.md)
- [Architecture Overview](./architecture/overview.md)
- [Feature Documentation](./features/)
- [Release Notes](./release-notes/)

**Reference:**
- [API Overview](./api/overview.md)

---

## Documentation by Task

### Setting Up Development Environment

1. [Getting Started Guide](./guides/getting-started.md)
2. [Development Setup](./development/setup.md)
3. [Quick Reference](./guides/quick-reference.md)

### Understanding the System

1. [Architecture Overview](./architecture/overview.md)
2. [Backend Architecture](./architecture/backend.md)
3. [Frontend Architecture](./architecture/frontend.md)
4. [Database Design](./architecture/database.md)

### Building Features

1. [Contributing Guidelines](./development/contributing.md)
2. [API Documentation](./api/)
3. [Code Style Guide](./development/code-style.md)
4. [Testing Guide](./development/testing.md)

### Deploying to Production

1. [Deployment Checklist](./operations/deployment-checklist.md)
2. [Deployment Guide](./operations/deployment.md)
3. [Production Checklist](./operations/production-checklist.md)
4. [Monitoring Setup](./operations/monitoring/overview.md)

### Responding to Incidents

1. [Runbooks](./operations/runbooks.md)
2. [Troubleshooting Guide](./guides/troubleshooting.md)
3. [Command Reference](./operations/monitoring/commands.md)
4. [Security Incident Response](./security/incident-response.md)

### Security Review

1. [Security Overview](./security/overview.md)
2. [Security Practices](./security/practices.md)
3. [Compliance](./security/compliance.md)
4. [Audit Reports](./security/audit-reports/)

---

## Search Keywords

Use these keywords to find relevant documentation:

**Setup & Installation:**
`setup`, `installation`, `environment`, `docker`, `dependencies`, `getting started`

**Architecture:**
`architecture`, `design`, `components`, `system`, `tech stack`, `database schema`

**API:**
`api`, `endpoints`, `rest`, `authentication`, `catalog`, `circulation`, `staff`

**Development:**
`contributing`, `workflow`, `testing`, `ci/cd`, `code style`, `pull request`

**Operations:**
`deployment`, `production`, `monitoring`, `logging`, `sentry`, `backup`, `runbooks`

**Security:**
`security`, `authentication`, `authorization`, `incident`, `compliance`, `audit`

**Features:**
`events`, `learning`, `governance`, `acquisitions`, `circulation`, `catalog`

**Troubleshooting:**
`troubleshooting`, `error`, `debug`, `issue`, `problem`, `fix`

---

## Documentation Statistics

### Coverage by Category

| Category | Total Files | Complete | In Progress | Planned |
|----------|-------------|----------|-------------|---------|
| Guides | 3 | 2 | 1 | 0 |
| Architecture | 6 | 6 | 0 | 0 |
| API | 6 | 4 | 2 | 0 |
| Development | 5 | 5 | 0 | 0 |
| Operations | 12 | 11 | 1 | 0 |
| Security | 6 | 5 | 1 | 0 |
| Features | 4 | 1 | 0 | 3 |
| Release Notes | 2 | 1 | 0 | 1 |
| **Total** | **44** | **35** | **5** | **4** |

**Overall Completion:** 80%

### Documentation Health Metrics

- **Active Documents:** 44 files
- **Archived Documents:** 72+ files
- **Total Reduction:** 80% fewer root-level files
- **Average Document Size:** 7KB
- **Last Major Update:** 2026-01-28
- **Next Review:** 2026-04-28 (Quarterly)

---

## Migration Reference

### Root-Level Docs → New Structure

Old documentation locations mapped to new structure:

| Old Path (Root) | New Path (docs/) | Status |
|-----------------|------------------|--------|
| `ARCHITECTURE.md` | `architecture/overview.md` | Migrated |
| `DEPLOYMENT.md` | `operations/deployment.md` | Migrated |
| `DEPLOYMENT_CHECKLIST.md` | `operations/deployment-checklist.md` | Migrated |
| `PRODUCTION_CHECKLIST.md` | `operations/production-checklist.md` | Migrated |
| `SECURITY.md` | `security/overview.md` | Split into multiple |
| `MONITORING.md` | `operations/monitoring/overview.md` | Migrated |
| `MONITORING_COMMANDS_REFERENCE.md` | `operations/monitoring/commands.md` | Migrated |
| `MONITORING_DASHBOARD.md` | `operations/monitoring/dashboards.md` | Migrated |
| `RUNBOOKS.md` | `operations/runbooks.md` | Migrated |
| `CONTRIBUTING.md` | `development/contributing.md` | Migrated |
| `BACKUP_README.md` | `operations/backup/procedures.md` | Migrated |
| `BACKUP_OFFSITE_SETUP.md` | `operations/backup/offsite-setup.md` | Migrated |
| `TRAINING_SETUP.md` | `operations/training-setup.md` | Migrated |
| `EVENT_ADMIN_SPEC.md` | `features/events-admin.md` | Migrated |
| `RELEASE_NOTES_v1.0.md` | `release-notes/v1.0.md` | Migrated |
| `AGENTS.md` | `development/agents.md` | To be migrated |
| `DOCUMENTATION_INDEX.md` | `docs/index.md` (this file) | Replaced |
| `EXPOSED_SECRETS_INVENTORY.md` | `security/secrets-management.md` | To be integrated |
| `SECURITY_INCIDENT_REPORT.md` | `archives/security-assessments/` | Archived |
| `README_SECURITY_INCIDENT.md` | `security/incident-response.md` | Migrated |
| `REMEDIATION_GUIDE.md` | `security/practices.md` | To be integrated |
| `REFACTORING_SUMMARY_*.md` | `archives/refactoring/` | Archived |
| `SECURITY_AUDIT_INDEX.md` | `security/audit-reports/README.md` | Migrated |
| `SECURITY_SUMMARY.md` | `security/overview.md` | Integrated |
| `LICENSE-THIRD-PARTY.md` | Stays at root | No change |

**Root README.md** remains at project root as main entry point.

---

## Maintenance

**Documentation Owners:** Development Team
**Review Cycle:** Quarterly (every 3 months)
**Next Review:** April 28, 2026
**Issue Tracker:** GitHub Issues (label: `documentation`)

### Quarterly Review Checklist

- [ ] Update "Last Updated" dates
- [ ] Verify all links work
- [ ] Update code examples with current syntax
- [ ] Archive obsolete documentation
- [ ] Update statistics and metrics
- [ ] Review and update index
- [ ] Cross-reference related docs

### Reporting Issues

Found a documentation issue? Help us improve:

1. **GitHub Issues:** https://github.com/luminarynerds/lsc/issues
2. **Label:** `documentation`
3. **Include:** Document path, issue description, suggested fix

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2026-01-28 | Initial documentation reorganization |
| 0.9 | 2026-01-28 | Root-level consolidation, archives created |

---

*This index is automatically maintained as part of the LSC Library System documentation. Last generated: 2026-01-28*
