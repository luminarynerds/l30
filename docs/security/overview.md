# LSC Library - Security Overview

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

## Security Architecture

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

---

## Authentication & Authorization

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

## Data Protection

### At-Rest Encryption

**Database:**
- TLS connections enabled
- Encrypted backups
- Secure credential storage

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

## Dependency Security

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

---

## Contact Information

**Internal Escalation:**
- On-call Engineer: [Slack #incidents]
- Security Lead: security@littleschitt.com
- Executive: ops-lead@littleschitt.com

**External Notifications:**
- Law Enforcement: Local police (if theft/fraud involved)
- Regulators: Relevant state library commission (if required)
- Customers: Via email + website notification
- Press: Director to handle (if major breach)

---

**Last Updated:** January 28, 2026
**Maintained by:** LSC Security Team
**Next Review:** January 28, 2027

**See Also:**
- [Security Practices](./practices.md)
- [Incident Response](./incident-response.md)
- [Secrets Management](./secrets-management.md)
- [Compliance](./compliance.md)
