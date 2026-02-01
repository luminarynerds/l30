# HTTP Security Headers Review

**Review Date:** 2026-02-01
**Reviewer:** Claude Security Audit
**Status:** Issues Found - Action Required

## Executive Summary

The codebase has a well-structured security headers implementation with defense-in-depth through both backend middleware and nginx configuration. However, there are **inconsistencies between the two layers** that could cause confusion or unintended behavior, and one **critical configuration issue** in the nginx production config.

---

## Checklist Review

### 1. Content-Security-Policy (CSP)

| Aspect | Backend | Nginx Prod | Status |
|--------|---------|------------|--------|
| Configured | Yes | Yes | :white_check_mark: |
| Enforcing mode | Yes | Yes | :white_check_mark: |
| default-src | 'self' | 'self' | :white_check_mark: |
| script-src | 'self' 'unsafe-inline' + CDNs | 'self' 'unsafe-inline' **'unsafe-eval'** + CDNs | :warning: **INCONSISTENT** |
| style-src | 'self' 'unsafe-inline' + CDNs | 'self' 'unsafe-inline' + CDNs | :white_check_mark: |
| connect-src | 'self' https: | 'self' | :warning: **INCONSISTENT** |
| frame-ancestors | 'self' | **MISSING** | :warning: **INCOMPLETE** |
| base-uri | 'self' | **MISSING** | :warning: **INCOMPLETE** |
| form-action | 'self' | **MISSING** | :warning: **INCOMPLETE** |

**Findings:**

1. **CRITICAL: `'unsafe-eval'` in nginx CSP** (`nginx/nginx.prod.conf:55`)
   - Nginx production config includes `'unsafe-eval'` in script-src
   - Backend middleware does NOT include this directive
   - `'unsafe-eval'` allows `eval()`, `Function()`, and `setTimeout(string)` - significantly weakens XSS protection
   - **Risk:** If nginx headers are served instead of/alongside backend headers, XSS attacks via eval injection become possible

2. **MODERATE: connect-src inconsistency**
   - Backend allows: `'self' https:` (any HTTPS endpoint)
   - Nginx allows: `'self'` only
   - This could break API calls to external services if nginx CSP takes precedence

3. **MODERATE: Missing directives in nginx**
   - `frame-ancestors`, `base-uri`, `form-action` are properly set in backend but missing from nginx
   - These provide additional clickjacking and form-injection protections

**CSP Testing Status:** No dedicated unit tests found for CSP headers.

---

### 2. X-Frame-Options (Clickjacking Prevention)

| Location | Value | Status |
|----------|-------|--------|
| Backend (`security_headers.py:36`) | SAMEORIGIN | :white_check_mark: |
| Nginx prod (`nginx.prod.conf:50`) | SAMEORIGIN | :white_check_mark: |

**Assessment:** Properly configured in both locations. Prevents page from being embedded in frames/iframes from other origins.

---

### 3. X-Content-Type-Options

| Location | Value | Status |
|----------|-------|--------|
| Backend (`security_headers.py:33`) | nosniff | :white_check_mark: |
| Nginx prod (`nginx.prod.conf:51`) | nosniff | :white_check_mark: |

**Assessment:** Properly configured. Prevents MIME-type sniffing attacks.

---

### 4. Referrer-Policy

| Location | Value | Status |
|----------|-------|--------|
| Backend (`security_headers.py:42`) | strict-origin-when-cross-origin | :white_check_mark: |
| Nginx prod (`nginx.prod.conf:53`) | strict-origin-when-cross-origin | :white_check_mark: |

**Assessment:** Properly configured with a balanced policy that:
- Sends full URL for same-origin requests
- Sends only origin for cross-origin requests
- Sends nothing when downgrading from HTTPS to HTTP

---

### 5. Permissions-Policy

| Location | Value | Status |
|----------|-------|--------|
| Backend (`security_headers.py:46-48`) | geolocation=(self), microphone=(), camera=(), payment=() | :white_check_mark: |
| Nginx prod | **NOT SET** | :warning: **MISSING** |

**Assessment:**
- Backend properly restricts sensitive APIs
- Geolocation enabled for self (documented for bookmobile tracking/branch finder)
- Microphone, camera, and payment APIs fully disabled
- **Missing from nginx layer** - should be added for defense-in-depth

**Recommended additions:**
- `accelerometer=()` - no legitimate use case
- `gyroscope=()` - no legitimate use case
- `magnetometer=()` - no legitimate use case
- `usb=()` - prevents USB device access
- `autoplay=()` - if no video autoplay needed

---

### 6. Additional Security Headers

| Header | Backend | Nginx | Assessment |
|--------|---------|-------|------------|
| Strict-Transport-Security | max-age=31536000; includeSubDomains; preload | max-age=31536000; includeSubDomains | :white_check_mark: (Backend has preload) |
| X-XSS-Protection | 1; mode=block | 1; mode=block | :white_check_mark: Legacy support |

---

## Functionality Impact Assessment

### Current Configuration - No Known Breaks

1. **CDN Resources:** Properly whitelisted in CSP
   - jsdelivr.net (scripts, styles, fonts)
   - cloudflareinsights.com (analytics)
   - Google Fonts (styles, fonts)

2. **Data URIs:** Allowed for images and fonts (needed for inline SVGs/base64)

3. **Inline Scripts/Styles:** Allowed via `'unsafe-inline'` (documented accepted risk)

4. **External API Calls:** Backend allows `connect-src 'self' https:` for external integrations

### Potential Issues

1. **Header Duplication:** When both backend and nginx set the same headers, browsers typically use the last value. This could cause unexpected behavior if nginx headers override more secure backend settings.

2. **connect-src Restriction:** Nginx's stricter `connect-src 'self'` could block external API calls if it takes precedence.

---

## Recommendations

### Critical (Fix Immediately)

1. **Remove `'unsafe-eval'` from nginx CSP** (`nginx/nginx.prod.conf:55`)
   ```nginx
   # Change from:
   script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net ...

   # Change to:
   script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net ...
   ```

### High Priority

2. **Synchronize CSP between backend and nginx**
   - Either remove CSP from nginx (let backend handle it)
   - Or ensure nginx CSP exactly matches backend CSP
   - Recommendation: Remove duplicate headers from nginx to avoid conflicts

3. **Add missing directives to nginx CSP** (if keeping nginx CSP):
   - Add `frame-ancestors 'self'`
   - Add `base-uri 'self'`
   - Add `form-action 'self'`

### Medium Priority

4. **Add Permissions-Policy to nginx** for defense-in-depth

5. **Add security header tests** to ensure headers are present and correct:
   ```python
   def test_security_headers_present(client):
       response = client.get("/api/v1/health")
       assert "Content-Security-Policy" in response.headers
       assert "'unsafe-eval'" not in response.headers["Content-Security-Policy"]
       assert response.headers["X-Frame-Options"] == "SAMEORIGIN"
       # etc.
   ```

6. **Expand Permissions-Policy** to restrict additional APIs:
   ```
   geolocation=(self), microphone=(), camera=(), payment=(),
   accelerometer=(), gyroscope=(), magnetometer=(), usb=()
   ```

### Low Priority (Future)

7. **Migrate away from 'unsafe-inline'** for scripts using nonces (as documented in code comments)

8. **Consider CSP reporting** with `report-uri` or `report-to` directive to monitor violations

---

## Files Reviewed

| File | Path | Lines |
|------|------|-------|
| Security Headers Middleware | `backend/app/middleware/security_headers.py` | 1-85 |
| Main App Registration | `backend/app/main.py` | 31, 162-163 |
| Nginx Production Config | `nginx/nginx.prod.conf` | 49-55 |

---

## Summary

| Category | Status |
|----------|--------|
| CSP Configured | :white_check_mark: Yes (with inconsistencies) |
| X-Frame-Options | :white_check_mark: Properly configured |
| X-Content-Type-Options | :white_check_mark: Properly configured |
| Referrer-Policy | :white_check_mark: Properly configured |
| Permissions-Policy | :warning: Backend only, missing from nginx |
| Functionality Impact | :white_check_mark: No breaks identified |
| **Overall** | :warning: **Issues Found - See Recommendations** |

The primary concern is the `'unsafe-eval'` directive in the nginx CSP which significantly weakens XSS protection. This should be removed immediately. Additionally, the inconsistencies between backend and nginx security headers should be resolved to avoid confusion and potential security gaps.
