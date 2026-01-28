# EXPOSED SECRETS INVENTORY

**Generated:** 2026-01-28
**Classification:** CRITICAL - CONFIDENTIAL
**Retention:** Destroy after secrets are rotated

---

## EXPOSED SECRETS LIST

### 1. DATABASE CREDENTIALS

| Secret Type | Value | Exposure | Status |
|---|---|---|---|
| **DB Host** | `database` (Docker internal) | Multiple backup files, scripts | EXPOSED |
| **DB Port** | `5432` | Multiple backup files, scripts | EXPOSED |
| **DB User** | `lsc` | Multiple backup files, scripts | EXPOSED |
| **DB Password** | `wJqDEkgqPDYKOvr07Hwc-wodhwc` | In git history, 4+ backup files, 2 scripts | CRITICAL |
| **DB Name** | `lsc_library` | Multiple backup files, scripts | EXPOSED |
| **Full Connection String** | `postgresql+asyncpg://lsc:wJqDEkgqPDYKOvr07Hwc-wodhwc@database:5432/lsc_library` | In git history | CRITICAL |

**Files Containing This Secret:**
- `backups/.env.backup.20260127_112452` (committed in git)
- `backups/security-fixes-20260127-112526/.env.backup` (committed in git)
- `backups/security-fixes-20260127-112505/.env.backup` (committed in git)
- `backups/security-fixes-20260127-110600/.env.backup` (committed in git)
- `backend/scripts/run_migration.py` (hardcoded)
- `backend/scripts/seed_permissions_and_roles.py` (default value)

**Rotation Status:** REQUIRED
**Urgency:** IMMEDIATE (within 24 hours)

---

### 2. REDIS CREDENTIALS

| Secret Type | Value | Exposure | Status |
|---|---|---|---|
| **Redis Host** | `redis` (Docker internal) | Backup files | EXPOSED |
| **Redis Port** | `6379` | Backup files | EXPOSED |
| **Redis Password** | `U2o-32nNLVHd2Ja8yFe_zOtF8tIemcwIt9uyn4-YCr0` | In git history, 2+ backup files | CRITICAL |
| **Redis URL** | `redis://:U2o-32nNLVHd2Ja8yFe_zOtF8tIemcwIt9uyn4-YCr0@redis:6379/0` | In git history | CRITICAL |

**Files Containing This Secret:**
- `backups/.env.backup.20260127_112452` (committed in git)
- `backups/security-fixes-20260127-112526/.env.backup` (committed in git)

**Rotation Status:** REQUIRED
**Urgency:** IMMEDIATE (within 24 hours)

---

### 3. JWT AUTHENTICATION SECRET

| Secret Type | Value | Exposure | Status |
|---|---|---|---|
| **JWT Secret** | `p6y-UPipssJ1Oa8ZjW3rgBQNK6lJb_xaVDKqQB_HKGKWRgX8_4b-xZE2QYhlPqaK` | In git history, 2 backup files | CRITICAL |
| **Algorithm** | `HS256` | Backup files | PUBLIC |

**Files Containing This Secret:**
- `backups/.env.backup.20260127_112452` (committed in git)
- `backups/security-fixes-20260127-112526/.env.backup` (committed in git)

**Rotation Status:** REQUIRED
**Urgency:** IMMEDIATE (within 24 hours)
**Note:** Rotating JWT secret will invalidate all existing user tokens. Users must log in again.

---

### 4. APPLICATION SECRET KEYS (Multiple Versions)

| Secret Type | Value | Source | Exposure Status |
|---|---|---|---|
| **SECRET_KEY v1** | `IopZ61hvpAjVRP1PYVFvYIA0WPPJ7oBoVZm0w_lwgtZAzkPrdIWDzEyXdZcp4iMO` | Recent backups (newer version) | IN GIT HISTORY |
| **SECRET_KEY v0** | `yNL-hzgijBE7QCi_rrgdUEK0Ec5FDdihzYeE7IOzdYA` | Older backup, hardcoded in script | IN GIT HISTORY + HARDCODED |

**Files Containing These:**
- `backups/.env.backup.20260127_112452` (contains v1)
- `backups/security-fixes-20260127-112526/.env.backup` (contains v1)
- `backups/security-fixes-20260127-112505/.env.backup` (contains v1)
- `backups/security-fixes-20260127-110600/.env.backup` (contains v0)
- `backend/scripts/run_migration.py` (hardcoded v0)

**Rotation Status:** REQUIRED
**Urgency:** IMMEDIATE (within 24 hours)

---

### 5. OPTIONAL/EMPTY SECRETS

These were exposed but are empty or not configured:

| Secret | Value | Status |
|---|---|---|
| SENDGRID_API_KEY | (empty) | Not configured - safe |
| SENTRY_DSN | (empty) | Not configured - safe |

---

## EXPOSURE TIMELINE

### 2026-01-27 12:25:24 UTC - INCIDENT OCCURS

**Commit:** `00022544339321539531b8237f809cec513d46b0`
**Author:** root
**Message:** "feat: Comprehensive security fixes, performance improvements, and monitoring"

**What Happened:**
1. 4 backup .env files were added to git repository
2. Files contained production credentials for all services
3. Files were committed with full history

**Git Objects Created:**
- `b8e172937ab118d18f0c9a9294c6a19a4b0ad60d` - backups/.env.backup.20260127_112452
- `6c5eb23c011036af5515f3d3cbbfe2d454f89622` - backups/.env.example.backup.20260127_112452

### 2026-01-28 - INCIDENT DISCOVERED

**Discovery Method:** Automated security audit
**Detection:** Grep search for known secret patterns

### 2026-01-28 - REMEDIATION INITIATED

This is when remediation should begin.

---

## IMPACT ASSESSMENT

### Database Impact - CRITICAL

If credentials are used by attacker:
- Full read access to all patron records
- Ability to modify circulation records
- Modification of user accounts and permissions
- Deletion of library data
- Database outage potential

**Affected Data:**
- Patron personal information (name, address, phone, email)
- Patron account history
- Circulation records (who borrowed what)
- Fine/payment information
- Staff and admin accounts
- All system configuration

### Redis Impact - CRITICAL

If credentials are used by attacker:
- Session hijacking (steal user sessions)
- Cache poisoning (inject false data)
- Denial of service (flush cache)

**Affected Data:**
- User session tokens
- Cached application data
- Temporary authentication tokens

### JWT Impact - CRITICAL

If secret is used by attacker:
- Can forge arbitrary JWT tokens
- Can impersonate any user (admin, staff, patron)
- Can bypass all authentication checks
- Can escalate privileges

**Affected Access:**
- All API endpoints protected by JWT
- All user-specific operations
- Administrative functions

### Overall Risk Level: CRITICAL

---

## ROTATION REQUIREMENTS

### Database Password Rotation

```
Current: wJqDEkgqPDYKOvr07Hwc-wodhwc
Action: ALTER USER lsc WITH PASSWORD 'NEW_PASSWORD';
Impact: All database connections will break until APP_DATABASE_URL is updated
Coordination: Very high - must update app config simultaneously
```

### Redis Password Rotation

```
Current: U2o-32nNLVHd2Ja8yFe_zOtF8tIemcwIt9uyn4-YCr0
Action: CONFIG SET requirepass 'NEW_PASSWORD';
Impact: Session cache may be lost, users logged out
Coordination: High - must update app config first
```

### JWT Secret Rotation

```
Current: p6y-UPipssJ1Oa8ZjW3rgBQNK6lJb_xaVDKqQB_HKGKWRgX8_4b-xZE2QYhlPqaK
Action: Generate new secret, update config
Impact: All existing JWT tokens become invalid - USERS MUST LOG IN AGAIN
Coordination: High - requires user communication
Rollback: Can keep old secret temporarily during transition
```

### Application Secret Key Rotation

```
Current (v1): IopZ61hvpAjVRP1PYVFvYIA0WPPJ7oBoVZm0w_lwgtZAzkPrdIWDzEyXdZcp4iMO
Action: Generate new secret, update config
Impact: Session encryption keys change
Coordination: High - existing sessions may break
```

---

## PREVENTION RECOMMENDATIONS

### 1. Secrets Management Architecture

**Recommended Approach:**

```yaml
Environment: Development
  - Use docker-compose with .env file (in .gitignore)
  - Use .env.example with placeholder values

Environment: Staging
  - Use Kubernetes secrets or Docker secrets
  - Use AWS Secrets Manager
  - Never commit credentials

Environment: Production
  - Use AWS Secrets Manager / HashiCorp Vault
  - Implement secret rotation (quarterly)
  - Use IAM roles instead of keys where possible
  - Enable secret access audit logging
```

### 2. .gitignore Best Practices

**Add these patterns to .gitignore:**

```
# Environment files
.env
.env.local
.env.*.local
.env.production
.env.production.local
.env.staging

# Backup files
*.backup
*.bak
backups/
.backups/
*.backup.*

# Secrets
secrets/
.secrets/
*.key
*.pem
*.p12
private_key
secret_key

# Configuration files with credentials
config/secrets.yml
config/credentials.yml

# Database dumps with data
*.sql
*.sql.gz
*.dump

# IDE secrets
.vscode/settings.local.json
.idea/credentials.json
```

### 3. Pre-commit Hook Strategy

**Implement multi-layer detection:**

```bash
Layer 1: File pattern matching
  - Reject: *.env, *.backup, secrets/

Layer 2: Content pattern matching
  - Reject lines containing: password=, secret=, api_key=
  - Allow if commented out (#)

Layer 3: Entropy detection
  - Detect high-entropy strings that look like secrets
  - Allow common false positives (version numbers, UUIDs)

Layer 4: Whitelist
  - Allow specific safe files (test data, examples)
```

### 4. Hardcoded Secrets Detection

**Code review requirements:**

```
DO NOT allow:
  - DEFAULT values in os.getenv() that are secrets
  - Hardcoded credentials in scripts
  - Credentials in comments
  - Credentials in test data

REQUIRE:
  - All credentials come from environment variables
  - Explicit error messages when credentials are missing
  - Documentation on how to set credentials
  - Encryption of any local credential files
```

### 5. Git Configuration

**Configure git to prevent common mistakes:**

```bash
# Sign all commits (optional but recommended)
git config --global user.signingkey <GPP_KEY_ID>
git config --global commit.gpgsign true

# Require PR reviews for sensitive branches
# (Configure in GitHub/GitLab settings)

# Use branch protection rules:
#   - Require 2 reviews for main branch
#   - Dismiss stale reviews
#   - Require passing status checks
```

### 6. Scanning Tools

**Integrate into CI/CD pipeline:**

```bash
# gitleaks - Detect secrets in git commits
pip install gitleaks
gitleaks detect --verbose

# detect-secrets - Similar to gitleaks
pip install detect-secrets
detect-secrets scan

# truffleHog - Hunt for credentials in git
pip install truffle-hog
truffleHog --regex

# npm audit - Check for credential leaks in package.json
npm audit

# Safety - Check Python dependencies for secrets
pip install safety
safety check
```

### 7. Credential Rotation Schedule

**Implement automatic rotation:**

```
Database Passwords:
  Frequency: Quarterly (every 90 days)
  Method: Automated script with zero-downtime rotation

API Keys:
  Frequency: Quarterly
  Method: Support two keys in parallel during rotation

JWT Secrets:
  Frequency: Annually
  Method: Keep old secret for 30 days, accept both

Application Secrets:
  Frequency: Annually
  Method: Store in versioned secrets manager
```

### 8. Access Control

**Limit who can see credentials:**

```
Secrets visibility:
  - NO visibility in repository (even in encrypted form)
  - Visible only to DevOps/Infrastructure team
  - Visible only in secure secrets manager
  - Logged and audited when accessed

Team training:
  - Monthly: "Why we don't commit credentials"
  - Quarterly: "Secrets management best practices"
  - After each incident: "What went wrong and how to prevent it"
```

### 9. Monitoring & Alerting

**Set up alerts for suspicious activity:**

```
Monitor for:
  - Commits containing credential patterns
  - Unusual git history changes
  - Failed database/Redis connections
  - Multiple failed authentication attempts
  - Access to secrets manager

Actions:
  - Immediate notification to security team
  - Automatic revocation of exposed credentials
  - Incident response activation
```

### 10. Documentation

**Maintain security documentation:**

```
Required Documentation:
  1. How to set up credentials for development
  2. How to rotate credentials in production
  3. What to do if you accidentally commit credentials
  4. Incident response procedure
  5. Secrets management policies

Location:
  - /docs/SECURITY.md (in repo, no secrets)
  - /docs/CREDENTIALS_SETUP.md (in repo, no secrets)
  - Separate document: Credentials guide (NOT in repo)
```

---

## INCIDENT RESPONSE PROCEDURE

### If You Discover Exposed Credentials:

1. **STOP** - Do not commit further changes
2. **ALERT** - Notify security team immediately
3. **ASSESS** - Determine what's exposed
4. **ROTATE** - Change all exposed credentials
5. **REMEDIATE** - Remove from git history
6. **MONITOR** - Watch for suspicious activity
7. **DOCUMENT** - Record what happened and why

### If You Accidentally Commit Credentials:

```bash
# Immediately (before pushing):
git reset HEAD~1                  # Undo the commit
git checkout -- <file>           # Restore file
rm <file> && git checkout <file> # Clear from cache

# Then add to .gitignore:
echo "<file_pattern>" >> .gitignore
git add .gitignore
git commit -m "safety: Add credential file to gitignore"

# DON'T push the original commit
```

### If Credentials Were Already Pushed:

```bash
# 1. Notify team immediately
# 2. Rotate the credentials
# 3. Use git filter-repo/filter-branch to remove from history
# 4. Force push (notify all team members)
# 5. File incident report
```

---

## COMPLIANCE CHECKLIST

- [ ] All exposed secrets identified and listed
- [ ] Exposure timeline documented
- [ ] Impact assessment completed
- [ ] Rotation plan created
- [ ] Rotation executed and verified
- [ ] Git history cleaned
- [ ] .gitignore updated
- [ ] Pre-commit hooks installed
- [ ] Team trained on prevention
- [ ] Monitoring configured
- [ ] Documentation updated
- [ ] Incident response procedure tested
- [ ] Stakeholders notified
- [ ] Incident archived and lessons learned documented

---

**CONFIDENTIALITY NOTE:** This document contains details of security incidents and credential information. Restrict access to authorized security and infrastructure personnel only. Destroy after credentials have been rotated and remediation is complete.

**Document prepared:** 2026-01-28
**Last updated:** 2026-01-28
