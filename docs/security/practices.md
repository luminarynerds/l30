# LSC Library - Security Practices

## Password Security

### Password Requirements
- Minimum 8 characters (configurable)
- Must contain at least one number
- Cannot be in common password blocklist
- Hashed with bcrypt (not reversible)

### Account Security
- Account lockout after 5 failed login attempts
- 15-minute lockout duration (configurable)
- Failed attempt logging for audit trail
- Email verification required for registration

### Why Bcrypt?

**Chosen over:** Argon2, scrypt, PBKDF2

**Reasons:**
- Battle-tested (industry standard since 1999)
- Resistant to rainbow tables, GPU attacks
- Adaptive work factor (can increase over time)
- Available in all languages
- Used by major companies

---

## Token Management

### Token Types & Expiry
- Access tokens: 15 minutes (short-lived)
- Refresh tokens: 7 days (longer-lived)
- Tokens signed with HS256 algorithm
- Token expiry enforced on every request
- Logout immediately invalidates tokens

### Token Structure

**Access Token:**
```json
{
  "sub": "user@example.com",
  "exp": 1705334400,  # Now + 15 minutes
  "type": "access",
  "iat": 1705333500
}
```

**Refresh Token:**
```json
{
  "sub": "user@example.com",
  "exp": 1705939200,  # Now + 7 days
  "type": "refresh",
  "iat": 1705333500
}
```

### Frontend Token Storage
- Access token: Memory (React state)
- Refresh token: Secure localStorage
- Cleared on logout
- Auto-refresh before expiry

---

## Access Control

### Database
```bash
# Only lsc user can access database
# No password-less connections
# No remote root login

# Verify
psql -l  # List databases (requires password)
```

### Application Secrets
```bash
# Only application process reads .env
# Only docker-compose reads .env.production
# Secrets never logged or printed

# Verify no accidental logging
grep -r "SECRET_KEY\|password\|token" app/ | grep -v ".pyc"
```

---

## Personal Data Handling

### Patron Information
- Names, emails: Necessary for patron management
- Phone numbers: Optional, only if collected
- Address: Only if physical materials delivery needed
- Passwords: Never logged, hashed with bcrypt

### Data Retention

```
Active accounts: Keep indefinitely (patron chooses)
Inactive accounts: Archive after 3 years
Completed checkouts: 7 years (audit trail)
Fines/Payments: Indefinite (financial records)
```

### Data Deletion (Right to Be Forgotten)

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

## Rate Limiting

### Implemented Limits

```python
# Authentication endpoints
POST /api/v1/auth/login - 5 requests per minute
POST /api/v1/auth/register - 3 requests per minute
POST /api/v1/auth/forgot-password - 2 requests per minute

# General API endpoints
All other endpoints - 100 requests per minute per user
```

### Configuration

Rate limiting is enabled by default using slowapi. Limits can be configured in `/opt/lsc/backend/app/core/rate_limit.py`.

---

## CORS Configuration

### Production Settings

```python
# Only allow specific origins
CORS_ORIGINS = [
    "https://yourdomain.com",
    "https://www.yourdomain.com"
]

# Development (localhost only)
CORS_ORIGINS = [
    "http://localhost:3000",
    "http://localhost:5173"
]
```

### Security Headers

All responses include:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains`

---

## Logging & Monitoring

### What We Log

**Security Events:**
- Failed login attempts
- Account lockouts
- Password resets
- Admin actions
- Permission changes

**Application Events:**
- API requests (method, path, status)
- Database errors
- External service failures
- Performance metrics

### What We DON'T Log

- Passwords (never)
- JWT tokens
- Credit card numbers
- Full Social Security Numbers
- Sensitive personal data

### Log Access

- Logs stored in `/var/log/lsc/`
- Only accessible by admin users
- Rotated daily, kept for 30 days
- Archived for 1 year (compressed)

---

## Secure Development Practices

### Code Review Requirements

- All code changes require review
- Security-critical changes require 2 reviews
- Automated security scanning on all PRs
- No direct commits to main branch

### Pre-commit Checks

```bash
# Install pre-commit hook
pip install pre-commit
pre-commit install

# Runs automatically on every commit:
- TruffleHog (secrets detection)
- Bandit (Python security)
- Linting (flake8)
- Type checking (mypy)
```

### Dependency Management

```bash
# Check for known vulnerabilities
pip audit
npm audit

# Update dependencies quarterly
pip install --upgrade -r requirements.txt
npm update
```

---

## API Security

### Input Validation

- All inputs validated with Pydantic schemas
- SQL injection prevented (ORM parameterization)
- XSS prevented (automatic escaping)
- CSRF protection enabled

### Error Messages

**Production:**
```json
{
  "detail": "Authentication failed",
  "code": "AUTH_ERROR"
}
```

**Development (more details):**
```json
{
  "detail": "Invalid credentials for user@example.com",
  "code": "AUTH_ERROR",
  "debug": "Password hash mismatch"
}
```

### API Versioning

- Version in URL: `/api/v1/`
- Breaking changes go to new version
- Old version deprecated with 6-month notice
- Security fixes applied to all versions

---

## Third-Party Integrations

### SendGrid (Email)
- API key stored in environment variable
- Rotate quarterly
- Monitor for abuse (SendGrid dashboard)
- Rate limits: 100 emails/hour (free tier)

### Sentry (Error Tracking)
- DSN stored in environment variable
- No PII sent to Sentry
- Error breadcrumbs sanitized
- Team-only access to Sentry project

### Google Books API
- No authentication required (public API)
- Rate limit: 1000 requests/day
- Cached results (24 hours)
- Fallback to manual entry if unavailable

---

## Security Training

### New Developers

**Required Training:**
- OWASP Top 10 (1 hour)
- Secure coding practices (2 hours)
- Repository security (1 hour)
- Incident response procedures (30 min)

### Ongoing Training

**Quarterly:**
- Security newsletter
- New vulnerability briefings
- Best practices updates

**Annually:**
- Phishing simulation
- Security awareness training
- Compliance training (if applicable)

---

## Security Testing

### Automated Testing

```bash
# Run security tests
pytest tests/security/ -v

# Run static analysis
bandit -r app/

# Check dependencies
pip audit
```

### Manual Testing

**Monthly:**
- Attempt SQL injection
- Test XSS vulnerabilities
- Verify CORS configuration
- Check rate limiting

**Quarterly:**
- Full penetration test (internal)

**Annually:**
- Professional penetration test (external)
- OWASP Top 10 audit

---

**Last Updated:** January 28, 2026
**Maintained by:** LSC Security Team
**Next Review:** April 28, 2026

**See Also:**
- [Security Overview](./overview.md)
- [Secrets Management](./secrets-management.md)
- [Incident Response](./incident-response.md)
