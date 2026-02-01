# Transport Security Audit Report

**Date:** 2026-02-01
**Scope:** SSL/TLS configuration, HSTS, certificate management, internal communications
**Status:** ⚠️ Partially Compliant - Requires Remediation

---

## Executive Summary

The LSC application has a solid transport security foundation with properly configured TLS 1.2+, HSTS headers, and database SSL enforcement. However, several gaps were identified in certificate expiration monitoring, internal service encryption (Redis, SIP2), and legacy protocol handling (Z39.50).

| Category | Status | Findings |
|----------|--------|----------|
| SSL Certificates | ✅ Valid | Let's Encrypt with certbot auto-renewal |
| TLS Version Enforcement | ✅ Compliant | TLSv1.2/1.3 only, legacy protocols disabled |
| HSTS Headers | ✅ Configured | 1-year max-age with preload |
| Certificate Chain | ✅ Complete | fullchain.pem includes intermediates |
| Internal Encryption | ⚠️ Partial | Database SSL enforced; Redis, SIP2 unencrypted |
| Certificate Monitoring | ❌ Missing | No automated expiration alerts |

---

## 1. SSL Certificate Configuration

### 1.1 Certificate Source & Validity ✅

**File:** `nginx/nginx.conf:70-71`

```nginx
ssl_certificate /etc/letsencrypt/live/littleschitt.com/fullchain.pem;
ssl_certificate_key /etc/letsencrypt/live/littleschitt.com/privkey.pem;
```

**Findings:**
- **Provider:** Let's Encrypt (trusted CA, free automated certificates)
- **Type:** Domain Validated (DV) certificate
- **Validity Period:** 90 days (standard Let's Encrypt)
- **Chain Completeness:** `fullchain.pem` includes intermediate certificates ✅

### 1.2 Auto-Renewal Configuration ✅

**Evidence:** `docker-compose.prod.yml:174-175`
```yaml
volumes:
  - /etc/letsencrypt:/etc/letsencrypt:ro
  - /var/www/certbot:/var/www/certbot:ro
```

**Documentation:** `docs/archives/deployment-history/DEPLOYMENT_GUIDE.md:278-294`
- Certbot systemd timer configured for auto-renewal
- Post-renewal nginx reload hook documented
- Dry-run testing documented: `sudo certbot renew --dry-run`

---

## 2. TLS Version Enforcement ✅

### 2.1 Protocol Configuration

**File:** `nginx/nginx.conf:74`
```nginx
ssl_protocols TLSv1.2 TLSv1.3;
```

**Compliance Status:**
| Protocol | Status | Notes |
|----------|--------|-------|
| TLSv1.3 | ✅ Enabled | Modern, recommended |
| TLSv1.2 | ✅ Enabled | Required for older clients |
| TLSv1.1 | ❌ Disabled | Legacy, vulnerable |
| TLSv1.0 | ❌ Disabled | Legacy, vulnerable |
| SSLv3 | ❌ Disabled | POODLE vulnerability |

### 2.2 Cipher Suite Configuration

**File:** `nginx/nginx.conf:75-76`
```nginx
ssl_ciphers HIGH:!aNULL:!MD5;
ssl_prefer_server_ciphers on;
```

**Analysis:**
- `HIGH` - Uses only high-strength ciphers (128+ bit)
- `!aNULL` - Excludes anonymous Diffie-Hellman (no authentication)
- `!MD5` - Excludes weak MD5 hashing
- Server cipher preference enabled (prevents downgrade attacks)

### 2.3 SSL Session Configuration

**File:** `nginx/nginx.conf:77-78`
```nginx
ssl_session_cache shared:SSL:10m;
ssl_session_timeout 10m;
```

- Session caching enabled for performance (10MB shared cache)
- 10-minute session timeout (balances security with UX)

---

## 3. HSTS Configuration ✅

### 3.1 Backend Middleware

**File:** `backend/app/middleware/security_headers.py:30`
```python
response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload"
```

**Configuration Analysis:**
| Directive | Value | Purpose |
|-----------|-------|---------|
| `max-age` | 31536000 (1 year) | Browser remembers HTTPS requirement |
| `includeSubDomains` | ✅ Enabled | Protects all subdomains |
| `preload` | ✅ Enabled | Eligible for browser preload lists |

### 3.2 Nginx Production Configuration

**File:** `nginx/nginx.prod.conf:54`
```nginx
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
```

**Note:** Nginx config missing `preload` directive (present in middleware). Both should be consistent.

### 3.3 HTTP to HTTPS Redirect

**File:** `nginx/nginx.conf:58-61`
```nginx
location / {
    return 301 https://littleschitt.com$request_uri;
}
```

- All HTTP traffic redirected to HTTPS via 301 (permanent)
- Health check endpoint exempt for load balancer probes

---

## 4. Certificate Chain Completeness ✅

### 4.1 Chain Configuration

Using `fullchain.pem` ensures:
- Root CA certificate (implicitly trusted by browsers)
- Intermediate certificate(s) included
- End-entity (domain) certificate

**Verification Method:**
```bash
openssl s_client -connect littleschitt.com:443 -showcerts
```

---

## 5. Internal Service Communication

### 5.1 Database Connection ✅

**File:** `backend/app/core/database.py:26-28`
```python
# Enforce SSL in production for data-in-transit encryption
if settings.environment == "production" and settings.database_require_ssl:
    connect_args["ssl"] = "require"
```

**File:** `backend/app/core/config.py:17`
```python
database_require_ssl: bool = Field(default=True, alias="DATABASE_REQUIRE_SSL")
```

**Status:** ✅ SSL enforced by default in production

### 5.2 Redis Connection ⚠️ NOT ENCRYPTED

**File:** `backend/app/core/config.py:67`
```python
redis_url: str = Field(default="redis://redis:6379/0", alias="REDIS_URL")
```

**Issues:**
- No TLS/SSL configured for Redis connections
- Password authentication available but not encryption
- Data in transit exposed within Docker network

**Recommendation:** Configure Redis with TLS or use stunnel for encryption

### 5.3 SIP2 Protocol ⚠️ TLS DISABLED BY DEFAULT

**File:** `backend/app/core/config.py:202-204`
```python
sip2_use_tls: bool = Field(default=False, alias="SIP2_USE_TLS")
sip2_tls_cert: str = Field(default="", alias="SIP2_TLS_CERT")
sip2_tls_key: str = Field(default="", alias="SIP2_TLS_KEY")
```

**Issues:**
- TLS disabled by default (`sip2_use_tls: False`)
- Patron card numbers and PINs transmitted in plaintext
- Self-checkout kiosks communicate without encryption

**Recommendation:** Enable SIP2 TLS in production and provision certificates

### 5.4 Z39.50 Protocol ⚠️ INHERENTLY UNENCRYPTED

**Location:** `backend/app/services/z3950_service.py`

**Issues:**
- Z39.50 protocol has no TLS support
- Connects to external cataloging servers (LOC, OCLC) over plaintext
- Standard port 210 used

**Note:** This is a protocol limitation. Consider SRU (HTTPS) as alternative where supported.

### 5.5 EDI Transport ✅ ENCRYPTED OPTIONS AVAILABLE

**File:** `backend/app/services/edi/edi_transport.py`

| Protocol | Encryption | Status |
|----------|------------|--------|
| SFTP | SSH-based | ✅ Encrypted |
| FTPS | TLS | ✅ Encrypted |
| FTP | None | ⚠️ Available but not recommended |

### 5.6 External API Clients ✅

All external API clients use HTTPS:
- OverDrive API: OAuth2 + HTTPS
- Gutenberg API: HTTPS
- Hoopla/Kanopy: Bearer token + HTTPS
- Mailchimp: HTTPS + Basic Auth
- Twilio/SendGrid: HTTPS + API keys

---

## 6. Certificate Expiration Monitoring ❌ MISSING

### 6.1 Current State

**Existing Capabilities:**
- Link health service checks SSL expiration for monitored URLs (`link_health_service.py:227-260`)
- Deployment validation script checks certificate expiry (`validate-deployment.sh:259-261`)

**Missing:**
- No scheduled job for Let's Encrypt certificate monitoring
- No Prometheus alerts for certificate expiration
- No certificate expiration metrics exported

### 6.2 Evidence of Gap

**File:** `monitoring/alerts.yaml`
- Contains alerts for system, database, Redis, API, Nginx, and backup
- **No SSL/TLS certificate expiration alerts defined**

### 6.3 Recommendations

Add to `monitoring/alerts.yaml`:
```yaml
- name: ssl_alerts
  interval: 1h
  rules:
    - alert: SSLCertificateExpiringSoon
      expr: ssl_certificate_expiry_seconds < 604800  # 7 days
      for: 1h
      labels:
        severity: warning
      annotations:
        summary: "SSL certificate expiring soon"
        description: "Certificate expires in {{ $value | humanizeDuration }}"

    - alert: SSLCertificateExpired
      expr: ssl_certificate_expiry_seconds <= 0
      for: 5m
      labels:
        severity: critical
      annotations:
        summary: "SSL certificate has expired"
```

Add scheduled certificate check to `scheduler_service.py`:
```python
async def check_certificate_expiry():
    """Check Let's Encrypt certificate expiration."""
    cert_path = "/etc/letsencrypt/live/littleschitt.com/fullchain.pem"
    # Parse certificate and check expiration
    # Alert if < 14 days remaining
```

---

## 7. Additional Security Headers ✅

**File:** `backend/app/middleware/security_headers.py:33-82`

| Header | Value | Purpose |
|--------|-------|---------|
| X-Content-Type-Options | nosniff | Prevent MIME sniffing |
| X-Frame-Options | SAMEORIGIN | Clickjacking protection |
| X-XSS-Protection | 1; mode=block | Legacy XSS protection |
| Referrer-Policy | strict-origin-when-cross-origin | Limit referrer leakage |
| Permissions-Policy | geolocation=(self)... | Restrict browser APIs |
| Content-Security-Policy | Enforcing mode | Resource loading controls |

---

## 8. Remediation Priorities

### Critical (Immediate Action Required)

| Issue | Location | Recommendation |
|-------|----------|----------------|
| No cert expiration monitoring | `monitoring/alerts.yaml` | Add SSL expiration alerts |
| SIP2 TLS disabled | `config.py:202` | Enable TLS, provision certs |

### High (Within 30 Days)

| Issue | Location | Recommendation |
|-------|----------|----------------|
| Redis unencrypted | `config.py:67` | Add TLS or stunnel tunnel |
| HSTS preload mismatch | `nginx.prod.conf:54` | Add `preload` directive |

### Medium (Within 90 Days)

| Issue | Location | Recommendation |
|-------|----------|----------------|
| Z39.50 plaintext | `z3950_service.py` | Evaluate SRU migration |
| CSP unsafe-inline | `security_headers.py:74` | Implement nonce-based CSP |

---

## 9. Compliance Summary

| Standard | Requirement | Status |
|----------|-------------|--------|
| PCI DSS 4.1 | TLS 1.2+ required | ✅ Compliant |
| OWASP | HSTS implementation | ✅ Compliant |
| NIST 800-52 | Modern TLS only | ✅ Compliant |
| GDPR Art. 32 | Encryption in transit | ⚠️ Partial (internal gaps) |

---

## 10. Verification Commands

```bash
# Test TLS version support
openssl s_client -connect littleschitt.com:443 -tls1_2
openssl s_client -connect littleschitt.com:443 -tls1_3

# Verify TLS 1.0/1.1 rejected
openssl s_client -connect littleschitt.com:443 -tls1_1  # Should fail

# Check certificate chain
openssl s_client -connect littleschitt.com:443 -showcerts 2>/dev/null | \
  openssl x509 -noout -dates

# Verify HSTS header
curl -I https://littleschitt.com 2>/dev/null | grep -i strict-transport

# Check SSL Labs grade
# https://www.ssllabs.com/ssltest/analyze.html?d=littleschitt.com
```

---

**Auditor:** Claude Code Audit Agent
**Next Review:** 2026-05-01 (Quarterly)
