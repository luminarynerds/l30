# LSC Library System - Documentation

All technical documentation organized by topic.

**Last Updated:** February 7, 2026

---

## Quick Navigation

### For New Team Members
1. Start with [README.md](../README.md) - System overview and quick start
2. Review [Getting Started Guide](./guides/getting-started.md) - Development environment setup
3. Check [Architecture Overview](./architecture/overview.md) - System design and components
4. Read [Contributing Guidelines](./development/CONTRIBUTING.md) - Development workflow

### For Developers
- [Development Guides](./development/) - Local setup, testing, debugging
- [API Documentation](./api/) - Endpoint reference and schemas
- [Architecture Docs](./architecture/) - System design and technical decisions

### For Operations Teams
- [Deployment Guide](./operations/DEPLOYMENT.md) - Production deployment procedures
- [Runbooks](./operations/RUNBOOKS.md) - Incident response and troubleshooting
- [Monitoring](./operations/monitoring/) - Observability and alerting

### For Security Reviews
- [Security Documentation](./security/) - Security architecture and practices
- [Incident Response](./security/incident-response.md) - Security incident procedures

---

## Structure

```
docs/
├── guides/              # User-focused guides
│   ├── getting-started.md
│   ├── quick-reference.md
│   └── troubleshooting.md
│
├── architecture/        # System design
│   ├── overview.md
│   ├── backend.md
│   ├── frontend.md
│   ├── database.md
│   ├── authentication.md
│   └── design-decisions.md
│
├── api/                 # API reference
│   ├── overview.md
│   ├── authentication.md
│   ├── catalog.md
│   ├── circulation.md
│   ├── staff.md
│   └── schemas.md
│
├── development/         # Dev process
│   ├── CONTRIBUTING.md
│   ├── setup.md
│   └── testing.md
│
├── operations/          # Production ops
│   ├── DEPLOYMENT.md
│   ├── DEPLOYMENT_CHECKLIST.md
│   ├── PRODUCTION_CHECKLIST.md
│   ├── RUNBOOKS.md
│   ├── monitoring/
│   └── backup/
│
├── security/            # Security
│   ├── overview.md
│   ├── practices.md
│   ├── incident-response.md
│   ├── compliance.md
│   └── secrets-management.md
│
├── features/            # Feature specs
│   ├── circulation-system.md
│   ├── acquisitions-system.md
│   ├── learning-system.md
│   ├── governance-system.md
│   ├── indie-author-program.md
│   └── volunteer-management-system.md
│
├── policies/            # Organizational policies
├── audits/              # Compliance audits
├── training-plans/      # Training materials
└── release-notes/       # Release history
```

---

## By Role

**New Developer:**
1. [Getting Started Guide](./guides/getting-started.md)
2. [Development Setup](./development/setup.md)
3. [Contributing Guidelines](./development/CONTRIBUTING.md)
4. [Architecture Overview](./architecture/overview.md)

**Site Reliability Engineer:**
1. [Deployment Guide](./operations/DEPLOYMENT.md)
2. [Runbooks](./operations/RUNBOOKS.md)
3. [Monitoring](./operations/monitoring/MONITORING.md)
4. [Backup Procedures](./operations/backup/BACKUP_README.md)

**Security Reviewer:**
1. [Security Overview](./security/overview.md)
2. [Incident Response](./security/incident-response.md)
3. [Security Practices](./security/practices.md)
4. [Compliance](./security/compliance.md)

---

**Maintained by:** Development Team
**Review Cycle:** Quarterly
**Next Review:** May 2026
