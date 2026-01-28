# LSC Library System - Documentation Index

**Last Updated:** January 28, 2026
**Documentation Consolidation:** Lean & Strong Initiative

This document provides a comprehensive index of all active documentation in the LSC Library System, organized by category. Historical documentation has been archived for reference.

---

## Core Documentation (Root Level)

### Getting Started
- **[README.md](README.md)** - Main project overview, quick start guide, and system introduction
- **[CONTRIBUTING.md](CONTRIBUTING.md)** - Contribution guidelines for developers
- **[LICENSE-THIRD-PARTY.md](LICENSE-THIRD-PARTY.md)** - Third-party license information

### Architecture & Design
- **[ARCHITECTURE.md](ARCHITECTURE.md)** - System architecture, design decisions, and technical overview
- **[AGENTS.md](AGENTS.md)** - Documentation for AI agents and automation systems

### Operations & Deployment
- **[DEPLOYMENT.md](DEPLOYMENT.md)** - Main deployment guide and procedures
- **[DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)** - Pre-deployment verification checklist
- **[PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md)** - Production readiness verification

### Monitoring & Operations
- **[MONITORING.md](MONITORING.md)** - Monitoring strategy, metrics, and alerting
- **[MONITORING_COMMANDS_REFERENCE.md](MONITORING_COMMANDS_REFERENCE.md)** - Command reference for monitoring tools
- **[MONITORING_DASHBOARD.md](MONITORING_DASHBOARD.md)** - Dashboard configuration and usage
- **[RUNBOOKS.md](RUNBOOKS.md)** - Operational runbooks and incident response procedures

### Security & Compliance
- **[SECURITY.md](SECURITY.md)** - Security policies, vulnerability reporting, and security architecture

### Backup & Recovery
- **[BACKUP_README.md](BACKUP_README.md)** - Backup procedures and recovery processes
- **[BACKUP_OFFSITE_SETUP.md](BACKUP_OFFSITE_SETUP.md)** - Offsite backup configuration

### Training & Support
- **[TRAINING_SETUP.md](TRAINING_SETUP.md)** - Training environment setup and materials

### Feature Documentation
- **[EVENT_ADMIN_SPEC.md](EVENT_ADMIN_SPEC.md)** - Event administration feature specification

### Release Information
- **[RELEASE_NOTES_v1.0.md](RELEASE_NOTES_v1.0.md)** - Version 1.0 release notes

---

## Archived Documentation

All historical documentation has been preserved in organized archives under `/opt/lsc/docs/archives/`:

### Audit Reports Archive
**Location:** `/opt/lsc/docs/archives/audits-2026-01/`
**Files:** 13 documents
**Contents:**
- Security audit reports (January 2026)
- Performance audits
- Configuration integration audits
- Dependency audits
- Antipatterns security audit
- Brute force security audit
- Frontend security audit
- Audit executive briefs and summaries

### Security Assessments Archive
**Location:** `/opt/lsc/docs/archives/security-assessments/`
**Files:** 13 documents
**Contents:**
- Security fixes implementation reports (January 2026)
- Security scan results
- Pre-deployment security checklists
- Security review documentation
- Security findings quick references
- Authorization and authentication reviews
- Security fix examples

### Deployment History Archive
**Location:** `/opt/lsc/docs/archives/deployment-history/`
**Files:** 8 documents
**Contents:**
- Historical deployment guides and plans
- Deployment infrastructure summaries
- Production deployment reports
- Quick start deployment guides
- Deployment manifests and status reports

### Status Reports Archive
**Location:** `/opt/lsc/docs/archives/status-reports/`
**Files:** 38 documents
**Contents:**
- Project completion reports
- Tiger Team mission reports and summaries
- Module completion reports
- Database migration completion records
- Security fixes completion reports
- Production readiness reports
- Go-live summaries
- System status reports (100% completion milestones)
- Dependency update reports
- Compliance fix completion records
- PII encryption fix summaries
- Monitoring and CI/CD summaries
- Performance reviews
- Error analysis and handling reviews
- WCAG accessibility improvements
- Code change summaries
- Testing reports
- One-page executive summaries

---

## Backend Documentation

Backend-specific documentation is located in `/opt/lsc/backend/`:
- API documentation
- Model schemas
- Database migration history
- Backend architecture details

## Frontend Documentation

Frontend-specific documentation is located in `/opt/lsc/frontend/`:
- Component documentation
- UI/UX guidelines
- Frontend build and deployment

---

## Documentation Standards

### Active Documentation Guidelines
1. Keep documentation current and accurate
2. Update documentation alongside code changes
3. Follow markdown formatting standards
4. Include last-updated dates in major documents
5. Link related documents appropriately

### When to Archive
- Historical reports (audits, assessments, status updates)
- Superseded versions of documentation
- Completed project milestones and deliverables
- One-time implementation guides
- Legacy procedures no longer in use

### Archive Organization
Archives are organized by:
- **Category:** Type of documentation (audits, security, deployment, status)
- **Date:** Time period or completion date
- **Purpose:** Original intent of the document

---

## Finding Documentation

### For New Team Members
1. Start with [README.md](README.md)
2. Review [ARCHITECTURE.md](ARCHITECTURE.md) for system understanding
3. Follow [CONTRIBUTING.md](CONTRIBUTING.md) for development setup
4. Check [DEPLOYMENT.md](DEPLOYMENT.md) for deployment procedures

### For Operations Teams
1. [RUNBOOKS.md](RUNBOOKS.md) - Incident response procedures
2. [MONITORING.md](MONITORING.md) - Monitoring and alerting
3. [BACKUP_README.md](BACKUP_README.md) - Backup and recovery

### For Security Reviews
1. [SECURITY.md](SECURITY.md) - Current security posture
2. `/opt/lsc/docs/archives/security-assessments/` - Historical security audits
3. `/opt/lsc/docs/archives/audits-2026-01/` - Recent audit findings

### For Deployment Planning
1. [DEPLOYMENT.md](DEPLOYMENT.md) - Current deployment procedures
2. [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md) - Pre-flight checks
3. [PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md) - Production readiness
4. `/opt/lsc/docs/archives/deployment-history/` - Historical deployment documentation

---

## Maintenance

**Documentation Owner:** Development Team
**Review Cycle:** Quarterly
**Next Review:** April 2026

To propose documentation changes:
1. Follow guidelines in [CONTRIBUTING.md](CONTRIBUTING.md)
2. Submit pull request with documentation updates
3. Ensure all links are valid and up-to-date
4. Update this index if adding new top-level documentation

---

## Statistics

**Consolidation Results:**
- **Before:** 90 root-level documentation files
- **After:** 18 active root-level files
- **Archived:** 72 files preserved in organized archives
- **Reduction:** 80% fewer root-level files
- **Total System:** Reduced from ~1,813 to more manageable structure

**Archive Breakdown:**
- Audits: 13 files
- Security Assessments: 13 files
- Deployment History: 8 files
- Status Reports: 38 files

---

*This index is maintained as part of the LSC Library System documentation consolidation initiative. All archived documents remain accessible for historical reference and compliance purposes.*
