# LSC Library - Security Documentation

## Table of Contents
- [Security Principles](#security-principles)
- [Authentication & Authorization](#authentication--authorization)
- [Secrets Management](#secrets-management)
- [Data Protection](#data-protection)
- [Infrastructure Security](#infrastructure-security)
- [Security Checklist](#security-checklist)
- [Incident Response](#incident-response)
- [Compliance](#compliance)

---

## Security Principles

### Defense in Depth
- Multiple layers of security controls
- No single point of failure
- Defense at application, database, and infrastructure levels

### Least Privilege
- Users get minimum necessary permissions
- Staff roles for staff operations only
- Admin roles for critical operations
- Regular privilege audits

### Security by Default
- All secrets in environment variables (never in code)
- HTTPS only in production
- Database encryption enabled
- Regular security updates

---

## Authentication & Authorization

### User Authentication

**Password Requirements:**
- Minimum 8 characters (configurable)
- Must contain at least one number
- Cannot be in common password blocklist
- Hashed with bcrypt (not reversible)

**Account Security:**
- Account lockout after 5 failed login attempts
- 15-minute lockout duration (configurable)
- Failed attempt logging for audit trail
- Email verification required for registration

**Token Management:**
- Access tokens: 15 minutes (short-lived)
- Refresh tokens: 7 days (longer-lived)
- Tokens signed with HS256 algorithm
- Token expiry enforced on every request
- Logout immediately invalidates tokens

### User Roles

```
PATRON (default)
├─ View own profile
├─ Search catalog
├─ Create checkouts/holds
├─ View own fines
└─ Manage own account

STAFF
├─ All PATRON permissions
├─ Process checkouts/returns
├─ Manage patrons
├─ View circulation reports
├─ Generate fines
└─ Manage inventory

ADMIN
├─ All STAFF permissions
├─ Manage staff users
├─ System configuration
├─ Access logs
└─ Financial reports

SUPER_ADMIN
└─ All permissions (use sparingly)
```

### Authorization Enforcement

Every protected endpoint verifies:
1. User is authenticated (token valid)
2. Token is not expired
3. User has required role
4. User owns/has access to requested resource

---

## Secrets Management

### What Are Secrets?

**Never hardcode or commit:**
- `SECRET_KEY` (JWT signing key)
- `DATABASE_URL` with credentials
- `SENDGRID_API_KEY`
- `SENTRY_DSN`
- AWS credentials
- Any API keys or passwords

### Secrets in .env File

**Local Development:**
```bash
# .env (NOT committed to git)
DATABASE_URL=postgresql+asyncpg://lsc:lsc_dev_pwd@localhost:5432/lsc_library
SECRET_KEY=dev-secret-for-testing-only
```

**Production:**
```bash
# .env.production (NEVER committed)
DATABASE_URL=postgresql+asyncpg://lsc:STRONG_PASSWORD@prod-host:5432/lsc_library
SECRET_KEY=LONG_RANDOM_STRING_FROM_secrets.token_urlsafe(32)
```

### Secret Generation

```bash
# Generate strong SECRET_KEY
python -c "import secrets; print(secrets.token_urlsafe(32))"

# Example output:
# GX5JV3c4K9mL_q8B2pR5xYzA6w7tE-fN

# Generate strong database password
python -c "import secrets; print(secrets.token_hex(20))"

# Example output:
# a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6
```

### Environment Variables

**File Permissions:**
```bash
# .env files must be readable only by application user
chmod 600 .env
chmod 600 .env.production

# Verify with:
ls -la .env*
# Should show: -rw------- (not world-readable)
```

**Git Protection:**
```bash
# Verify in .gitignore
grep "^\.env" .gitignore

# Verify not accidentally committed
git log --all --full-history -- '.env' | head
# Should be empty (no commits)

# Check git history for secrets (on clone)
git log -p | grep -i "SECRET_KEY\|DATABASE_URL"
# Should be empty
```

### Rotating Secrets

**Database Password Rotation:**
```bash
# 1. Generate new password
NEW_PWD=$(python -c "import secrets; print(secrets.token_hex(20))")

# 2. Update PostgreSQL user password
psql -U postgres -c "ALTER USER lsc WITH PASSWORD '$NEW_PWD';"

# 3. Update .env.production
# Edit DATABASE_URL with new password

# 4. Restart services (minimal downtime)
docker-compose restart backend

# 5. Verify connection works
docker-compose exec backend python -c "from app.core.database import engine; print('Connected!')"
```

**JWT Secret Rotation (Higher Risk):**
```bash
# This invalidates all existing tokens!
# Only rotate if compromised

# 1. Generate new SECRET_KEY
NEW_SECRET=$(python -c "import secrets; print(secrets.token_urlsafe(32))")

# 2. Update .env.production with new SECRET_KEY
# Note: All users will need to re-login

# 3. Restart backend
docker-compose restart backend

# 4. Log all users out (invalidate sessions)
# All refresh tokens become invalid
```

---

## Data Protection

### At-Rest Encryption

**Database:**
```bash
# Enable encrypted connections (TLS)
# In postgresql.yml or postgresql.conf:
ssl = on
ssl_cert_file = '/path/to/server.crt'
ssl_key_file = '/path/to/server.key'
```

**Backups:**
```bash
# Encrypt database backups
pg_dump lsc_library | gzip | openssl enc -aes-256-cbc -out backup.sql.gz.enc

# Decrypt when needed
openssl enc -d -aes-256-cbc -in backup.sql.gz.enc | zcat | psql
```

### In-Transit Encryption

**HTTPS/TLS:**
- All production endpoints use HTTPS
- TLS 1.2 minimum (1.3 preferred)
- Strong cipher suites configured

**Certificate Management:**
```bash
# Using Let's Encrypt with certbot
certbot certonly --standalone -d yourdomain.com

# Renew automatically
certbot renew --cron
```

### Personal Data Handling

**Patron Information:**
- Names, emails: Necessary for patron management
- Phone numbers: Optional, only if collected
- Address: Only if physical materials delivery needed
- Passwords: Never logged, hashed with bcrypt

**Data Retention:**
```
Active accounts: Keep indefinitely (patron chooses)
Inactive accounts: Archive after 3 years
Completed checkouts: 7 years (audit trail)
Fines/Payments: Indefinite (financial records)
```

**Data Deletion (Right to Be Forgotten):**
```python
# Patron can request deletion
PATCH /api/v1/users/{id}/delete-account

# System removes:
- Personal info (name, contact)
- Transaction history (anonymized)
- Passwords
- Session tokens

# System keeps:
- Anonymized circulation history (returns required by law)
- Financial records (if debts exist)
- Timestamps (for audit)
```

---

## Infrastructure Security

### Network Security

**Firewall Rules:**
```bash
# PostgreSQL (port 5432): Only from backend container
# Redis (port 6379): Only from backend container
# Backend (port 8000): Only from nginx
# Nginx (ports 80, 443): Public
```

**Docker Network:**
```bash
# Services communicate on isolated network
docker-compose ps
# All show: network "lsc_network"

# Postgres NOT accessible from public internet
# Redis NOT accessible from public internet
```

### Dependency Security

**Keep Dependencies Updated:**
```bash
# Backend
pip install --upgrade -r requirements.txt
pip audit  # Check for vulnerabilities

# Frontend
npm update
npm audit  # Check for vulnerabilities
```

**Automated Scanning (CI/CD):**
- GitHub Actions runs security scans on every commit
- Bandit: Python security analysis
- pip-audit: Dependency vulnerabilities
- TruffleHog: Secrets detection

### Access Control

**Database:**
```bash
# Only lsc user can access database
# No password-less connections
# No remote root login

# Verify
psql -l  # List databases (requires password)
```

**Application Secrets:**
```bash
# Only application process reads .env
# Only docker-compose reads .env.production
# Secrets never logged or printed

# Verify no accidental logging
grep -r "SECRET_KEY\|password\|token" app/ | grep -v ".pyc"
```

---

## Security Checklist

### Pre-Production

- [ ] Change all default passwords
- [ ] Generate new SECRET_KEY (not dev key)
- [ ] Set DEBUG=false
- [ ] Enable HTTPS/TLS certificates
- [ ] Configure CORS to specific domains only
- [ ] Set database password (20+ chars, random)
- [ ] Verify .env file not in git history
- [ ] Enable database backups with encryption
- [ ] Configure Sentry error tracking
- [ ] Set up log aggregation
- [ ] Enable rate limiting (enabled by default)
- [ ] Configure email (SendGrid) for notifications

### Post-Deployment

- [ ] Run security audit (OWASP Top 10)
- [ ] Perform penetration testing (professional)
- [ ] Review logs for suspicious activity
- [ ] Test account lockout mechanism
- [ ] Test password reset flow
- [ ] Verify email notifications working
- [ ] Check database backups are encrypted
- [ ] Test backup restoration
- [ ] Review admin access logs
- [ ] Verify no secrets in application logs

### Ongoing

- [ ] Weekly: Review error logs in Sentry
- [ ] Weekly: Check dependency vulnerabilities
- [ ] Monthly: Audit user access/roles
- [ ] Monthly: Review database access logs
- [ ] Quarterly: Update dependencies
- [ ] Quarterly: Security training for staff
- [ ] Annually: Professional penetration test
- [ ] Annually: Compliance audit (if applicable)

---

## Incident Response

### Types of Incidents

**Severity Level 1 (Critical):**
- Data breach confirmed
- Ransomware attack
- Complete system compromise
- Unauthorized administrative access

**Severity Level 2 (High):**
- Vulnerability exploitation ongoing
- Elevated error rate (>5%)
- Service degradation
- Unauthorized user access

**Severity Level 3 (Medium):**
- Minor vulnerability discovered
- Performance issues (<1000s affected)
- Database errors
- Suspicious but unconfirmed activity

**Severity Level 4 (Low):**
- Non-critical errors
- Configuration issues
- Non-security warnings

### Incident Response Process

**Phase 1: Detection & Assessment (0-15 min)**
```
1. Alert received from monitoring
2. Assess severity level
3. Notify incident response team (Slack #incidents)
4. Page on-call engineer if Level 1-2
```

**Phase 2: Containment (15-60 min)**
```
1. Isolate affected systems if needed
2. Collect evidence (logs, timestamps)
3. Document timeline of events
4. Notify affected users if data exposed
5. DO NOT delete logs or evidence
```

**Phase 3: Investigation (1 hour - days)**
```
1. Root cause analysis
2. Determine scope of breach
3. Identify systems affected
4. Review for similar vulnerabilities
```

**Phase 4: Remediation (variable)**
```
1. Fix vulnerability or issue
2. Deploy patch
3. Restore from backup if needed
4. Verify fix is effective
5. Monitor for recurrence
```

**Phase 5: Recovery (variable)**
```
1. Restore normal operations
2. Notify users that issue is resolved
3. Document lessons learned
4. Update security procedures
```

**Phase 6: Post-Mortem (within 48 hours)**
```
1. Review incident timeline
2. Document findings
3. Identify prevention measures
4. Update runbooks
5. Schedule improvements
```

### Compromised Secret Response

**If SECRET_KEY is Compromised:**
```bash
# 1. Generate new key
NEW_KEY=$(python -c "import secrets; print(secrets.token_urlsafe(32))")

# 2. Invalidate all sessions
# Update .env.production with new key

# 3. Restart services
docker-compose restart backend

# 4. All users must re-authenticate
# Log confirms "token validation failed"

# 5. Monitor for unauthorized access
# Review logs for suspicious tokens
```

**If Database Password is Compromised:**
```bash
# 1. Change database password immediately
ALTER USER lsc WITH PASSWORD 'new_strong_password';

# 2. Update APPLICATION DATABASE_URL
# Edit .env.production

# 3. Restart backend
docker-compose restart backend

# 4. Verify new connections work
docker-compose logs backend | grep "database"

# 5. Audit database access logs
```

**If Sendgrid/Sentry API Key is Compromised:**
```bash
# 1. Rotate API key in respective service
# https://app.sendgrid.com -> Settings -> API Keys
# https://sentry.io -> Settings -> API Keys

# 2. Update .env.production

# 3. Restart services
docker-compose restart

# 4. Monitor for abuse
# Check Sentry for suspicious submissions
# Check SendGrid for unauthorized email sends
```

### Contact Information

**Internal Escalation:**
- On-call Engineer: [Slack #incidents]
- Security Lead: [security@littleschitt.com]
- Executive: [ops-lead@littleschitt.com]

**External Notifications:**
- Law Enforcement: Local police (if theft/fraud involved)
- Regulators: Relevant state library commission (if required)
- Customers: Via email + website notification
- Press: Director to handle (if major breach)

---

## Compliance

### GDPR (If serving EU patrons)

**Data Subject Rights:**
- Right to access: GET /api/v1/users/me (all their data)
- Right to portability: Export account data as JSON
- Right to erasure: PATCH /api/v1/users/{id}/delete-account
- Right to rectification: PATCH /api/v1/users/me (update info)

**Data Processing:**
- Data Processing Agreement required with hosting provider
- Data retention policy documented (see above)
- Data breach notification within 72 hours
- Privacy Policy available (LINK: see footer)

### FERPA (If serving students/educational institutions)

**Educational Records:**
- Reading history: Confidential per FERPA
- Checkout history: Only accessible to student and staff
- No disclosure without consent
- Student deletion: Complies with records retention

### COPPA (If serving children under 13)

**Note:** Current system serves public library patrons (mixed ages)

**If Children Are Users:**
- Parental consent required for registration
- No collection of personal information beyond necessary
- No marketing/tracking of children
- Parents can request data deletion

### PCI-DSS (If processing payments)

**Note:** Current system assumes payment via third-party (not implemented)

**If Adding Payment Processing:**
- No storage of credit card data
- PCI-DSS Level 1 certification required
- Secure payment gateway (Stripe, Square, etc.)
- Regular security audits required

---

## Security Resources

- **OWASP Top 10:** https://owasp.org/www-project-top-ten/
- **NIST Cybersecurity Framework:** https://www.nist.gov/cyberframework
- **CWE/SANS Top 25:** https://cwe.mitre.org/top25/
- **Secure Coding Practices:** https://cheatsheetseries.owasp.org/

---

**Last Updated:** January 15, 2026
**Maintained by:** LSC Security Team
**Next Review:** January 15, 2027
