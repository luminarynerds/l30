# Documentation Reorganization Map

**Date:** January 28, 2026
**Purpose:** Track where documentation moved during reorganization

This document helps you find documentation that was reorganized from the root directory into the structured `/docs/` directory.

---

## Quick Reference: Old → New Locations

### Root Documentation (Moved)

| Old Location | New Location | Type |
|--------------|--------------|------|
| `/opt/lsc/ARCHITECTURE.md` | `/opt/lsc/docs/architecture/` (split into 6 files) | Split |
| `/opt/lsc/SECURITY.md` | `/opt/lsc/docs/security/` (split into 5 files) | Split |
| `/opt/lsc/DEPLOYMENT.md` | `/opt/lsc/docs/operations/DEPLOYMENT.md` | Moved |
| `/opt/lsc/DEPLOYMENT_CHECKLIST.md` | `/opt/lsc/docs/operations/DEPLOYMENT_CHECKLIST.md` | Moved |
| `/opt/lsc/PRODUCTION_CHECKLIST.md` | `/opt/lsc/docs/operations/PRODUCTION_CHECKLIST.md` | Moved |
| `/opt/lsc/RUNBOOKS.md` | `/opt/lsc/docs/operations/RUNBOOKS.md` | Moved |
| `/opt/lsc/MONITORING.md` | `/opt/lsc/docs/operations/monitoring/MONITORING.md` | Moved |
| `/opt/lsc/MONITORING_COMMANDS_REFERENCE.md` | `/opt/lsc/docs/operations/monitoring/MONITORING_COMMANDS_REFERENCE.md` | Moved |
| `/opt/lsc/MONITORING_DASHBOARD.md` | `/opt/lsc/docs/operations/monitoring/MONITORING_DASHBOARD.md` | Moved |
| `/opt/lsc/BACKUP_README.md` | `/opt/lsc/docs/operations/backup/BACKUP_README.md` | Moved |
| `/opt/lsc/BACKUP_OFFSITE_SETUP.md` | `/opt/lsc/docs/operations/backup/BACKUP_OFFSITE_SETUP.md` | Moved |
| `/opt/lsc/RELEASE_NOTES_v1.0.md` | `/opt/lsc/docs/release-notes/RELEASE_NOTES_v1.0.md` | Moved |
| `/opt/lsc/EVENT_ADMIN_SPEC.md` | `/opt/lsc/docs/features/EVENT_ADMIN_SPEC.md` | Moved |
| `/opt/lsc/TRAINING_SETUP.md` | `/opt/lsc/docs/development/TRAINING_SETUP.md` | Moved |
| `/opt/lsc/CONTRIBUTING.md` | `/opt/lsc/docs/development/CONTRIBUTING.md` | Moved |
| `/opt/lsc/AGENTS.md` | `/opt/lsc/docs/development/AGENTS.md` | Moved |

### Root Documentation (Kept at Root)

| Location | Reason |
|----------|--------|
| `/opt/lsc/README.md` | Main entry point - stays at root |
| `/opt/lsc/LICENSE` | License - stays at root |
| `/opt/lsc/LICENSE-THIRD-PARTY.md` | License info - stays at root |

### Security Incident Reports (Archived)

| Old Location | New Location |
|--------------|--------------|
| `/opt/lsc/README_SECURITY_INCIDENT.md` | `/opt/lsc/docs/security/audit-reports/README_SECURITY_INCIDENT.md` |
| `/opt/lsc/SECURITY_INCIDENT_REPORT.md` | `/opt/lsc/docs/security/audit-reports/SECURITY_INCIDENT_REPORT.md` |
| `/opt/lsc/SECURITY_SUMMARY.md` | `/opt/lsc/docs/security/audit-reports/SECURITY_SUMMARY.md` |
| `/opt/lsc/EXPOSED_SECRETS_INVENTORY.md` | `/opt/lsc/docs/security/audit-reports/EXPOSED_SECRETS_INVENTORY.md` |
| `/opt/lsc/REMEDIATION_GUIDE.md` | `/opt/lsc/docs/security/audit-reports/REMEDIATION_GUIDE.md` |
| `/opt/lsc/SECURITY_AUDIT_INDEX.md` | `/opt/lsc/docs/security/audit-reports/SECURITY_AUDIT_INDEX.md` |

### Historical Documentation (Archived)

| Old Location | New Location |
|--------------|--------------|
| `/opt/lsc/REFACTORING_SUMMARY_2026-01-28.md` | `/opt/lsc/docs/archives/status-reports/` |
| `/opt/lsc/ARCHITECTURE.md` (original) | `/opt/lsc/docs/archives/status-reports/ARCHITECTURE_ORIGINAL.md` |
| `/opt/lsc/SECURITY.md` (original) | `/opt/lsc/docs/archives/status-reports/SECURITY_ORIGINAL.md` |

---

## Architecture Documentation Split

The monolithic `ARCHITECTURE.md` was split into 6 focused files:

| Original Section | New File | Path |
|------------------|----------|------|
| System Overview, Tech Stack, Architecture Diagram, Deployment, Scalability | `overview.md` | `/opt/lsc/docs/architecture/overview.md` |
| Backend Architecture, Project Structure, Request Flow, API Design | `backend.md` | `/opt/lsc/docs/architecture/backend.md` |
| Frontend Architecture, Component Structure, State Management | `frontend.md` | `/opt/lsc/docs/architecture/frontend.md` |
| Database Schema, Tables, Relationships, Indexes | `database.md` | `/opt/lsc/docs/architecture/database.md` |
| Authentication Flow, Token Structure, User Roles, Authorization | `authentication.md` | `/opt/lsc/docs/architecture/authentication.md` |
| Design Decisions, Technology Choices, Trade-offs | `design-decisions.md` | `/opt/lsc/docs/architecture/design-decisions.md` |

---

## Security Documentation Split

The monolithic `SECURITY.md` was split into 5 focused files:

| Original Section | New File | Path |
|------------------|----------|------|
| Security Principles, Architecture, Roles, Checklist | `overview.md` | `/opt/lsc/docs/security/overview.md` |
| Password Security, Token Management, Access Control, Rate Limiting | `practices.md` | `/opt/lsc/docs/security/practices.md` |
| Secrets Management, Environment Variables, Rotation Procedures | `secrets-management.md` | `/opt/lsc/docs/security/secrets-management.md` |
| Incident Types, Response Process, Common Scenarios | `incident-response.md` | `/opt/lsc/docs/security/incident-response.md` |
| GDPR, FERPA, COPPA, PCI-DSS, ADA, OWASP | `compliance.md` | `/opt/lsc/docs/security/compliance.md` |

---

## New Documentation Created

### Getting Started Guides

| File | Purpose | Path |
|------|---------|------|
| `getting-started.md` | Quick start guide (5 min) | `/opt/lsc/docs/guides/getting-started.md` |
| `quick-reference.md` | Command cheatsheet | `/opt/lsc/docs/guides/quick-reference.md` |
| `troubleshooting.md` | Common issues & solutions | `/opt/lsc/docs/guides/troubleshooting.md` |

### Development Documentation

| File | Purpose | Path |
|------|---------|------|
| `setup.md` | Local development setup | `/opt/lsc/docs/development/setup.md` |
| `testing.md` | Testing guide and best practices | `/opt/lsc/docs/development/testing.md` |

---

## Directory Structure

### New `/docs/` Organization

```
/opt/lsc/docs/
├── guides/                          # User-facing guides
│   ├── getting-started.md          # NEW: Quick start guide
│   ├── quick-reference.md          # NEW: Command cheatsheet
│   └── troubleshooting.md          # NEW: Problem solving
│
├── architecture/                    # System design
│   ├── overview.md                 # NEW: From ARCHITECTURE.md
│   ├── backend.md                  # NEW: From ARCHITECTURE.md
│   ├── frontend.md                 # NEW: From ARCHITECTURE.md
│   ├── database.md                 # NEW: From ARCHITECTURE.md
│   ├── authentication.md           # NEW: From ARCHITECTURE.md
│   └── design-decisions.md         # NEW: From ARCHITECTURE.md
│
├── api/                            # API documentation
│   └── (future API reference docs)
│
├── development/                     # Developer docs
│   ├── setup.md                    # NEW: Dev environment setup
│   ├── testing.md                  # NEW: Testing guide
│   ├── CONTRIBUTING.md             # MOVED: From root
│   ├── AGENTS.md                   # MOVED: From root
│   └── TRAINING_SETUP.md           # MOVED: From root
│
├── operations/                      # Operations & deployment
│   ├── DEPLOYMENT.md               # MOVED: From root
│   ├── DEPLOYMENT_CHECKLIST.md     # MOVED: From root
│   ├── PRODUCTION_CHECKLIST.md     # MOVED: From root
│   ├── RUNBOOKS.md                 # MOVED: From root
│   ├── monitoring/                 # Monitoring docs
│   │   ├── MONITORING.md           # MOVED: From root
│   │   ├── MONITORING_COMMANDS_REFERENCE.md  # MOVED: From root
│   │   └── MONITORING_DASHBOARD.md # MOVED: From root
│   └── backup/                     # Backup docs
│       ├── BACKUP_README.md        # MOVED: From root
│       └── BACKUP_OFFSITE_SETUP.md # MOVED: From root
│
├── security/                        # Security documentation
│   ├── overview.md                 # NEW: From SECURITY.md
│   ├── practices.md                # NEW: From SECURITY.md
│   ├── secrets-management.md       # NEW: From SECURITY.md
│   ├── incident-response.md        # NEW: From SECURITY.md
│   ├── compliance.md               # NEW: From SECURITY.md
│   └── audit-reports/              # Historical security audits
│       └── (security incident reports)
│
├── features/                        # Feature specifications
│   └── EVENT_ADMIN_SPEC.md         # MOVED: From root
│
├── release-notes/                   # Release documentation
│   └── RELEASE_NOTES_v1.0.md       # MOVED: From root
│
├── archives/                        # Historical documentation
│   ├── audits-2026-01/             # Security audits (existing)
│   ├── security-assessments/       # Security reviews (existing)
│   ├── deployment-history/         # Deployment docs (existing)
│   └── status-reports/             # Project reports (existing)
│       ├── ARCHITECTURE_ORIGINAL.md  # Original ARCHITECTURE.md
│       ├── SECURITY_ORIGINAL.md      # Original SECURITY.md
│       └── REFACTORING_SUMMARY_2026-01-28.md
│
├── index.md                         # Master documentation index
└── DOCUMENTATION_MAP.md            # This file - reorganization map
```

---

## Statistics

### Before Reorganization
- Root-level documentation files: 26
- Organized documentation: Minimal
- Architecture: 1 monolithic file (676 lines)
- Security: 1 monolithic file (596 lines)

### After Reorganization
- Root-level documentation files: 3 (README, LICENSE files only)
- Structured documentation: All in `/docs/`
- Architecture: 6 focused files (~150-200 lines each)
- Security: 5 focused files (~150-300 lines each)
- New guides created: 5 essential guides
- Total reduction: ~88% fewer root-level files

---

## Benefits of Reorganization

### Improved Discoverability
- Clear directory structure by topic
- Easier to find specific information
- Logical grouping of related docs

### Better Maintainability
- Focused files easier to update
- Clear ownership boundaries
- Reduced risk of merge conflicts

### Enhanced Usability
- Getting started guides for newcomers
- Quick reference for daily operations
- Troubleshooting guide for common issues

### Scalability
- Room to add new documentation
- Clear place for each doc type
- Archive system for historical docs

---

## Migration Commands

If you have bookmarks or scripts pointing to old locations, update them:

### Update Git References

```bash
# Update local references (if any)
grep -r "ARCHITECTURE.md" . --include="*.md" | cut -d: -f1 | sort -u
grep -r "SECURITY.md" . --include="*.md" | cut -d: -f1 | sort -u

# Replace with appropriate new paths
```

### Update Documentation Links

```bash
# Find files that might need updates
find . -name "*.md" -exec grep -l "(/ARCHITECTURE.md" {} \;
find . -name "*.md" -exec grep -l "(/SECURITY.md" {} \;
```

---

## Questions?

If you can't find documentation you're looking for:

1. Check this map for old → new location
2. Search `/docs/` directory: `grep -r "search term" /opt/lsc/docs/`
3. Check `/docs/index.md` for complete index
4. Check `/docs/archives/` for historical docs

---

**Last Updated:** January 28, 2026
**Next Review:** February 28, 2026
**Maintained by:** Documentation Team

**See Also:**
- [Documentation Index](/docs/index.md)
- [Getting Started](/docs/guides/getting-started.md)
- [Contributing](/docs/development/CONTRIBUTING.md)
