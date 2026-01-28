# LSC Library System - Documentation Hub

**Welcome to the LSC Library System documentation!** This directory contains all technical documentation organized by topic for easy navigation and maintenance.

**Version:** 1.0
**Last Updated:** January 28, 2026
**Documentation Status:** Production Ready

---

## Quick Navigation

### For New Team Members
1. Start with [/opt/lsc/README.md](../README.md) - System overview and quick start
2. Review [Getting Started Guide](./guides/getting-started.md) - Development environment setup
3. Check [Architecture Overview](./architecture/overview.md) - System design and components
4. Read [Contributing Guidelines](./development/contributing.md) - Development workflow

### For Developers
- [Development Guides](./development/) - Local setup, testing, debugging
- [API Documentation](./api/) - Endpoint reference and schemas
- [Architecture Docs](./architecture/) - System design and technical decisions

### For Operations Teams
- [Deployment Guide](./operations/deployment.md) - Production deployment procedures
- [Runbooks](./operations/runbooks.md) - Incident response and troubleshooting
- [Monitoring](./operations/monitoring/) - Observability and alerting

### For Security Reviews
- [Security Documentation](./security/) - Security architecture and practices
- [Incident Response](./security/incident-response.md) - Security incident procedures

---

## Documentation Structure

```
docs/
├── README.md (this file)          # Documentation hub and navigation
├── index.md                       # Searchable documentation index
│
├── guides/                        # User-focused guides
│   ├── getting-started.md         # New developer onboarding
│   ├── quick-reference.md         # Common tasks and commands
│   └── troubleshooting.md         # Common issues and solutions
│
├── architecture/                  # System design documentation
│   ├── overview.md                # High-level architecture
│   ├── backend.md                 # Backend architecture details
│   ├── frontend.md                # Frontend architecture details
│   ├── database.md                # Database schema and design
│   ├── authentication.md          # Auth flow and security
│   └── design-decisions.md        # ADRs and technical choices
│
├── api/                           # API documentation
│   ├── overview.md                # API design principles
│   ├── authentication.md          # Auth endpoints
│   ├── catalog.md                 # Catalog endpoints
│   ├── circulation.md             # Circulation endpoints
│   ├── staff.md                   # Staff endpoints
│   └── schemas.md                 # Request/response schemas
│
├── development/                   # Development documentation
│   ├── contributing.md            # Contribution guidelines
│   ├── setup.md                   # Development environment setup
│   ├── testing.md                 # Testing strategies and tools
│   ├── code-style.md              # Code standards and linting
│   └── ci-cd.md                   # Pipeline configuration
│
├── operations/                    # Operations documentation
│   ├── deployment.md              # Deployment procedures
│   ├── deployment-checklist.md    # Pre-deployment checks
│   ├── production-checklist.md    # Production readiness
│   ├── runbooks.md                # Incident response procedures
│   ├── monitoring/                # Monitoring documentation
│   │   ├── overview.md            # Monitoring strategy
│   │   ├── sentry.md              # Error tracking setup
│   │   ├── logging.md             # Structured logging
│   │   ├── dashboards.md          # Dashboard configuration
│   │   └── commands.md            # Monitoring command reference
│   ├── backup/                    # Backup and recovery
│   │   ├── procedures.md          # Backup procedures
│   │   └── offsite-setup.md       # Offsite backup configuration
│   └── training-setup.md          # Training environment setup
│
├── security/                      # Security documentation
│   ├── overview.md                # Security architecture
│   ├── practices.md               # Security best practices
│   ├── incident-response.md       # Security incident procedures
│   ├── compliance.md              # Security compliance
│   ├── secrets-management.md      # Secrets handling
│   └── audit-reports/             # Security audit reports (archived)
│       └── 2026-01/               # January 2026 audits
│
├── features/                      # Feature documentation
│   ├── events-admin.md            # Event administration
│   ├── learning-system.md         # Learning paths and courses
│   ├── governance.md              # Board governance tools
│   └── acquisitions.md            # Purchase order system
│
├── archives/                      # Historical documentation
│   ├── README.md                  # Archive organization guide
│   ├── audits-2026-01/            # January 2026 audits
│   ├── security-assessments/      # Security assessment reports
│   ├── deployment-history/        # Historical deployment docs
│   ├── status-reports/            # Project completion reports
│   └── refactoring/               # Refactoring summaries
│
└── release-notes/                 # Release documentation
    ├── v1.0.md                    # Version 1.0 release notes
    └── template.md                # Release notes template
```

---

## Document Categories

### Guides (User-Facing)
Step-by-step instructions and tutorials for common tasks. Written for specific audiences (developers, operators, etc.) with clear prerequisites and expected outcomes.

**Purpose:** Help users accomplish specific goals quickly.

### Architecture (Technical Design)
System design, component interactions, and technical decision rationale. Includes diagrams, schemas, and design patterns.

**Purpose:** Explain how and why the system is built.

### API (Reference)
Complete API endpoint documentation with request/response examples, authentication requirements, and error codes.

**Purpose:** Enable developers to integrate with the API.

### Development (Internal Process)
Development workflow, testing strategies, code standards, and contribution guidelines.

**Purpose:** Standardize development practices across the team.

### Operations (Production Support)
Deployment procedures, monitoring setup, incident response, and backup/recovery processes.

**Purpose:** Ensure reliable production operations.

### Security (Security Controls)
Security architecture, incident response procedures, compliance requirements, and audit reports.

**Purpose:** Document and maintain security posture.

### Features (Product Documentation)
Detailed specifications for major features and subsystems.

**Purpose:** Document feature requirements and implementation details.

### Archives (Historical Record)
Completed audits, assessments, status reports, and superseded documentation preserved for compliance and reference.

**Purpose:** Maintain historical record without cluttering active docs.

---

## Documentation Standards

### Writing Guidelines

**Clarity First:**
- Use clear, concise language
- Define technical terms on first use
- Include examples and diagrams where helpful
- Write for your audience (developer vs. operator vs. executive)

**Structure:**
- Start with table of contents for docs > 100 lines
- Use consistent heading hierarchy (# → ## → ###)
- Include "Last Updated" date in major documents
- Link to related documents

**Maintenance:**
- Update docs alongside code changes
- Review quarterly for accuracy
- Archive obsolete documentation (don't delete)
- Keep examples up-to-date with current codebase

### File Naming

- Use lowercase with hyphens: `getting-started.md`
- Be descriptive: `backup-procedures.md` not `backup.md`
- Prefix guides: `guide-*.md` (optional, for clarity)
- Suffix references: `*-reference.md` or `*-checklist.md`

### Markdown Standards

```markdown
# Document Title

Brief description of the document's purpose.

**Last Updated:** YYYY-MM-DD
**Owner:** Team/Role
**Status:** Draft | Review | Production

---

## Section Heading

Content here.

### Subsection

More content.

## Code Examples

```language
code here
```

## Links

- [Relative link to other doc](../other-doc.md)
- [External link](https://example.com)
```

---

## Finding Documentation

### By Topic

| Topic | Location |
|-------|----------|
| Getting started | [guides/getting-started.md](./guides/getting-started.md) |
| System architecture | [architecture/overview.md](./architecture/overview.md) |
| API reference | [api/overview.md](./api/overview.md) |
| Deployment | [operations/deployment.md](./operations/deployment.md) |
| Security | [security/overview.md](./security/overview.md) |
| Contributing | [development/contributing.md](./development/contributing.md) |
| Monitoring | [operations/monitoring/overview.md](./operations/monitoring/overview.md) |
| Troubleshooting | [guides/troubleshooting.md](./guides/troubleshooting.md) |

### By Role

**New Developer:**
1. [Getting Started Guide](./guides/getting-started.md)
2. [Development Setup](./development/setup.md)
3. [Contributing Guidelines](./development/contributing.md)
4. [Architecture Overview](./architecture/overview.md)

**Site Reliability Engineer:**
1. [Deployment Guide](./operations/deployment.md)
2. [Runbooks](./operations/runbooks.md)
3. [Monitoring Overview](./operations/monitoring/overview.md)
4. [Backup Procedures](./operations/backup/procedures.md)

**Security Reviewer:**
1. [Security Overview](./security/overview.md)
2. [Incident Response](./security/incident-response.md)
3. [Audit Reports](./security/audit-reports/)
4. [Compliance Documentation](./security/compliance.md)

**Product Manager:**
1. [System Overview](../README.md)
2. [Feature Documentation](./features/)
3. [Release Notes](./release-notes/)
4. [Architecture Overview](./architecture/overview.md)

---

## Contributing to Documentation

Documentation is code! All changes should follow the same workflow:

1. **Create branch:** `git checkout -b docs/your-change`
2. **Make changes:** Edit relevant markdown files
3. **Test links:** Ensure all links work
4. **Commit:** `git commit -m "docs: description of change"`
5. **Pull request:** Submit for review
6. **Update index:** Update [index.md](./index.md) if adding new docs

### Review Checklist

- [ ] Writing is clear and concise
- [ ] All links work (internal and external)
- [ ] Code examples are tested and accurate
- [ ] "Last Updated" date is current
- [ ] Related docs are cross-linked
- [ ] Archive old versions if replacing existing doc

---

## Documentation Health

### Current Status

| Category | Files | Coverage | Status |
|----------|-------|----------|--------|
| Guides | 3 | 80% | Good |
| Architecture | 6 | 90% | Excellent |
| API | 6 | 70% | Needs improvement |
| Development | 5 | 85% | Good |
| Operations | 12 | 95% | Excellent |
| Security | 6 | 90% | Excellent |
| Features | 4 | 60% | In progress |

**Overall Health:** 82% - Good

### Recent Updates

- **2026-01-28:** Documentation reorganization completed
- **2026-01-28:** Security audit reports archived
- **2026-01-15:** Architecture documentation updated
- **2026-01-15:** Deployment guides revised

### Upcoming Reviews

- **Q2 2026:** API documentation expansion
- **Q2 2026:** Feature documentation completion
- **Q3 2026:** Quarterly documentation audit

---

## Getting Help

### Documentation Issues

If you find errors or gaps in documentation:
1. Search existing issues: https://github.com/luminarynerds/lsc/issues
2. Create new issue with label `documentation`
3. Include: document path, issue description, suggested fix

### Questions

- **General questions:** Create GitHub discussion
- **Security questions:** security@littleschitt.com
- **Documentation improvement ideas:** Create GitHub issue

---

## Migration from Root-Level Docs

This documentation structure replaces the previous root-level markdown sprawl. See [Migration Guide](#migration-plan-old---new-paths) below for file mappings.

All archived documentation remains accessible in the `archives/` directory for compliance and historical reference.

---

## Searchable Index

For a complete searchable list of all documentation, see [index.md](./index.md).

---

**Maintained by:** Development Team
**Review Cycle:** Quarterly
**Next Review:** April 2026

*This documentation hub is part of the LSC Library System lean documentation initiative. All feedback welcome!*
