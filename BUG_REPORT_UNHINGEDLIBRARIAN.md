# Bug Report: unhingedlibrarian.com Domain Issues

**Report Date:** 2026-01-26
**Application:** Little Schitt Creek (LSC) Library System
**Alternative Domain:** https://unhingedlibrarian.com
**Primary Domain:** https://littleschitt.com

---

## Executive Summary

The unhingedlibrarian.com domain has been configured to route to the same LSC Library backend, but the application contains multiple hardcoded references to the original "littleschitt.com" domain. This causes broken functionality for users accessing via the new domain, including:

- Email links pointing to wrong domain
- Content Security Policy blocking API calls
- Frontend user-facing text referencing wrong domain
- Potential cookie/CSRF token issues

**Total Issues Found:** 11
**Critical Issues:** 3
**High Issues:** 5
**Medium Issues:** 3

---

## Critical Issues

### ISSUE #1: Content Security Policy (CSP) Blocks API Calls on unhingedlibrarian.com
**Severity:** CRITICAL
**File:** `/opt/lsc/nginx/nginx.prod.conf`
**Lines:** 483

**Description:**
The unhingedlibrarian.com server block has a restrictive CSP header that only allows connections to 'self', while the littleschitt.com block explicitly allows `api.littleschitt.com`. This breaks all API calls from the frontend when accessed via unhingedlibrarian.com.

**Current Configuration (Line 483):**
```nginx
add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' fonts.googleapis.com; font-src 'self' fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self';" always;
```

**Problem:** Since API endpoints are served on the same domain, `connect-src 'self'` should be sufficient, but the littleschitt.com configuration explicitly allows `api.littleschitt.com` which is unnecessary and inconsistent.

**Recommended Fix:**
```nginx
# For unhingedlibrarian.com - keep as is (correct)
add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' fonts.googleapis.com; font-src 'self' fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self';" always;

# For littleschitt.com - UPDATE to remove hardcoded domain
add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' fonts.googleapis.com; font-src 'self' fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self';" always;
```

**Impact:** API calls will fail with CORS/CSP errors on unhingedlibrarian.com domain.

---

### ISSUE #2: Environment Variable FRONTEND_URL Hardcoded to littleschitt.com
**Severity:** CRITICAL
**Files:**
- `/opt/lsc/.env` (Line 11)
- `/opt/lsc/backend/app/core/config.py` (Line 11)

**Description:**
The `FRONTEND_URL` environment variable is hardcoded to `https://littleschitt.com` with no fallback mechanism. This URL is used in all password reset, email verification, and hold notification emails.

**Current Configuration:**

`.env` (Line 11):
```bash
FRONTEND_URL=https://littleschitt.com
```

`config.py` (Line 11):
```python
frontend_url: str = Field(default="https://littleschitt.com", alias="FRONTEND_URL")
```

**Problem:** Users accessing via unhingedlibrarian.com who receive password reset or verification emails will get links pointing to littleschitt.com instead of their access domain.

**Steps to Reproduce:**
1. Access https://unhingedlibrarian.com
2. Click "Forgot Password"
3. Receive email with password reset link
4. Link points to https://littleschitt.com/reset-password?token=... instead of https://unhingedlibrarian.com/...

**Recommended Fix:**

Update `.env`:
```bash
FRONTEND_URL=https://unhingedlibrarian.com
```

Or add environment variable detection:
```python
# In config.py - detect domain from request context or add new env var
frontend_url: str = Field(
    default="https://littleschitt.com",
    alias="FRONTEND_URL"
)
# Could add: frontend_url_unhinged: str for alternative domain support
```

**Impact:** Authentication flows break for unhingedlibrarian.com users. Email verification and password reset links point to wrong domain.

---

### ISSUE #3: Branding Configuration Hardcoded to littleschitt.com
**Severity:** CRITICAL
**File:** `/opt/lsc/backend/app/core/branding.py`
**Lines:** 28-30

**Description:**
Multiple branding URLs are hardcoded to littleschitt.com domain:

```python
PRODUCT_URL: str = "https://littleschitt.com"
SUPPORT_EMAIL: str = "admin@littleschitt.com"
DOCS_URL: str = "https://littleschitt.com/docs"
```

**Problem:** These values are used in API responses, emails, and frontend metadata. Users on unhingedlibrarian.com will see littleschitt.com references throughout the application.

**Files Using Branding Settings:**
- Email templates
- API documentation
- Help/support pages
- Error messages

**Recommended Fix:**

```python
class BrandingSettings(BaseSettings):
    PRODUCT_URL: str = Field(
        default="https://littleschitt.com",
        alias="PRODUCT_URL"
    )
    SUPPORT_EMAIL: str = Field(
        default="admin@littleschitt.com",
        alias="SUPPORT_EMAIL"
    )
    DOCS_URL: str = Field(
        default="https://littleschitt.com/docs",
        alias="DOCS_URL"
    )
```

Then create separate environment variables for unhingedlibrarian deployment or add domain detection.

**Impact:** Branding mismatch and confusion for users on alternative domain.

---

## High Issues

### ISSUE #4: CORS Origins Configuration Missing unhingedlibrarian.com
**Severity:** HIGH
**File:** `/opt/lsc/.env`
**Line:** 53

**Description:**
The `CORS_ORIGINS` environment variable only includes littleschitt.com:

```bash
CORS_ORIGINS=https://littleschitt.com,https://www.littleschitt.com
```

**Problem:** Requests from unhingedlibrarian.com frontend to backend API will fail CORS checks if the backend's CORS configuration is enforced.

**Recommended Fix:**

```bash
CORS_ORIGINS=https://littleschitt.com,https://www.littleschitt.com,https://unhingedlibrarian.com,https://www.unhingedlibrarian.com
```

**Steps to Reproduce:**
1. Access https://unhingedlibrarian.com
2. Open browser DevTools (F12)
3. Make any API call
4. Check Network tab for CORS errors

**Impact:** Potential CORS rejection of API requests depending on backend CORS enforcement level.

---

### ISSUE #5: Email From Address Hardcoded to littleschitt.com
**Severity:** HIGH
**File:** `/opt/lsc/.env`
**Line:** 37

**Description:**
Email `FROM_EMAIL` is hardcoded:

```bash
FROM_EMAIL=noreply@littleschitt.com
```

**Problem:** All emails sent to unhingedlibrarian.com users will appear to come from noreply@littleschitt.com, creating brand confusion and potential authentication/deliverability issues.

**Recommended Fix:**

```bash
FROM_EMAIL=noreply@unhingedlibrarian.com
```

Or add conditional logic to detect domain.

**Impact:** Email deliverability issues, SPF/DKIM failures, brand confusion.

---

### ISSUE #6: Email Template Content Hardcoded to littleschitt.com
**Severity:** HIGH
**File:** `/opt/lsc/backend/app/services/email_templates.py`
**Line:** 88

**Description:**
Vendor purchase order emails contain hardcoded Little Schitt Creek Library references:

```python
<p style="margin-left: 20px;">
    <strong>Little Schitt Creek Library</strong><br>
    Email: library@littleschitt.com<br>
    Phone: (555) 123-4567
</p>
```

**Problem:** Vendors receiving PO emails will see Little Schitt Creek branding instead of Unhinged Librarian branding.

**Recommended Fix:**

Use dynamic branding settings from the branding.py module:

```python
from ..core.branding import get_branding
branding = get_branding()

# Then in template:
<strong>{branding.ORG_NAME}</strong><br>
Email: {branding.SUPPORT_EMAIL}<br>
```

**Impact:** Inconsistent branding, professional appearance issues.

---

### ISSUE #7: Backend Config Default CORS_ORIGINS References littleschitt.com
**Severity:** HIGH
**File:** `/opt/lsc/backend/app/core/config.py`
**Line:** 49

**Description:**
Default CORS origins include hardcoded littleschitt.com:

```python
cors_origins: str = Field(
    default="http://localhost:5173,http://localhost:3000,https://littleschitt.com",
    alias="CORS_ORIGINS",
)
```

**Problem:** This is a fallback default that may be used if .env file is not loaded properly. unhingedlibrarian.com would not be included.

**Recommended Fix:**

```python
cors_origins: str = Field(
    default="http://localhost:5173,http://localhost:3000,https://littleschitt.com,https://unhingedlibrarian.com",
    alias="CORS_ORIGINS",
)
```

**Impact:** CORS failures if .env is not properly loaded.

---

### ISSUE #8: Frontend Email Addresses Hardcoded Throughout UI
**Severity:** HIGH
**Files and Locations:**

1. `/opt/lsc/frontend/src/data/faq-data.tsx:583`
   ```tsx
   Email your document to <a href="mailto:print@littleschitt.com">print@littleschitt.com</a>
   ```

2. `/opt/lsc/frontend/src/components/Layout.tsx:200`
   ```tsx
   <a href="mailto:howdy@littleschitt.com">howdy@littleschitt.com</a>
   ```

3. `/opt/lsc/frontend/src/pages/PrivacyPage.tsx:189`
   ```tsx
   <span>privacy@littleschitt.com</span>
   ```

4. `/opt/lsc/frontend/src/pages/board/BoardMembersPage.tsx:163`
   ```tsx
   href="mailto:board@littleschitt.com"
   ```

5. `/opt/lsc/frontend/src/pages/ContactPage.tsx:140`
   ```tsx
   href="mailto:howdy@littleschitt.com"
   ```

6. `/opt/lsc/frontend/src/pages/AccessibilityPage.tsx:219`
   ```tsx
   <span>accessibility@littleschitt.com</span>
   ```

7. `/opt/lsc/frontend/src/pages/AboutPage.tsx` - Multiple staff member emails (lines 89, 97, 106, 114, 122, 130, 138, 146)
   ```tsx
   email: 'marlene@littleschitt.com',
   email: 'derek@littleschitt.com',
   email: 'patricia@littleschitt.com',
   // ... etc
   ```

8. `/opt/lsc/frontend/src/pages/ReadToReducePage.tsx:167`
   ```tsx
   littleschitt.com/reading/verify/{exportData.verification_code}
   ```

**Problem:** Users on unhingedlibrarian.com will see littleschitt.com email addresses and URLs throughout the UI.

**Recommended Fix:**

Create a configuration/constants file for domain-specific values:

```typescript
// src/constants/domain.ts
export const DOMAIN_CONFIG = {
  supportEmail: import.meta.env.VITE_SUPPORT_EMAIL || 'support@example.com',
  printEmail: import.meta.env.VITE_PRINT_EMAIL || 'print@example.com',
  privacyEmail: import.meta.env.VITE_PRIVACY_EMAIL || 'privacy@example.com',
  boardEmail: import.meta.env.VITE_BOARD_EMAIL || 'board@example.com',
  accessibilityEmail: import.meta.env.VITE_ACCESSIBILITY_EMAIL || 'accessibility@example.com',
  domainUrl: import.meta.env.VITE_DOMAIN_URL || 'https://example.com',
};
```

Then replace hardcoded values:

```tsx
// Before:
<a href="mailto:howdy@littleschitt.com">howdy@littleschitt.com</a>

// After:
<a href={`mailto:${DOMAIN_CONFIG.supportEmail}`}>{DOMAIN_CONFIG.supportEmail}</a>
```

**Impact:** Brand confusion, incorrect contact information displayed to users.

---

## Medium Issues

### ISSUE #9: Backend Marc Service Hardcoded Domain in URLs
**Severity:** MEDIUM
**File:** `/opt/lsc/backend/app/services/marc_service.py`
**Line:** (Contains littleschittcreek.gov reference)

**Description:**
MARC record generation includes hardcoded domain:

```python
Subfield(code="u", value=f"https://library.littleschittcreek.gov/indie/ebook/{ebook.id}")
```

**Problem:** MARC records generated for library integration will contain incorrect domain URL.

**Recommended Fix:**

```python
from ..core.config import get_settings
settings = get_settings()

# Extract domain from FRONTEND_URL
domain = settings.frontend_url.replace('https://', '').replace('http://', '')
url = f"https://{domain}/indie/ebook/{ebook.id}"

# Or add to config:
# MARC_DOMAIN_URL env var
```

**Impact:** Broken MARC record URLs for external library systems.

---

### ISSUE #10: Hardcoded Default Email in Security Token Generation
**Severity:** MEDIUM
**File:** `/opt/lsc/backend/app/core/security.py`
**Line:** 274

**Description:**
JWT token creation has a hardcoded fallback email domain:

```python
if email_value is None:
    email_value = f"user-{sub_value}@library.local"
```

**Problem:** Synthetic email addresses for tokens use hardcoded `library.local` domain. While not critical since it's only a fallback, it's inconsistent.

**Recommended Fix:**

```python
settings = get_settings()
domain = settings.frontend_url.replace('https://', '').replace('http://', '')
if email_value is None:
    email_value = f"user-{sub_value}@{domain}"
```

**Impact:** Low - only affects edge cases where email is not provided.

---

### ISSUE #11: Cookie Path Restriction May Affect Alternative Domains
**Severity:** MEDIUM
**File:** `/opt/lsc/backend/app/api/v1/auth.py`
**Lines:** 52-60

**Description:**
Refresh token cookie is restricted to specific path:

```python
response.set_cookie(
    key=REFRESH_TOKEN_COOKIE_NAME,
    value=refresh_token,
    httponly=True,
    secure=is_production,
    samesite="lax",
    max_age=REFRESH_TOKEN_COOKIE_MAX_AGE,
    path="/api/v1/auth",  # Only send cookie to auth endpoints
)
```

**Problem:** No domain attribute is set on the cookie. This means:
- Cookie will only be sent to the exact domain requested
- If frontend redirects between littleschitt.com and unhingedlibrarian.com, cookies won't be preserved
- Session won't transfer between domains

**Note:** This may be intentional by design for security, but should be documented.

**Recommended Fix (if sessions need to persist across domains):**

```python
# Extract domain for cookie
domain = None
if is_production and settings.frontend_url:
    # Don't set explicit domain - let browser handle it
    # This keeps cookies domain-specific for security
    pass

response.set_cookie(
    key=REFRESH_TOKEN_COOKIE_NAME,
    value=refresh_token,
    httponly=True,
    secure=is_production,
    samesite="lax",
    max_age=REFRESH_TOKEN_COOKIE_MAX_AGE,
    path="/api/v1/auth",
    domain=domain if domain else None,
)
```

**Impact:** Sessions don't carry over if user switches domains.

---

## Summary Table

| Issue # | Type | Severity | Component | File | Line |
|---------|------|----------|-----------|------|------|
| 1 | CSP Header | CRITICAL | Nginx | nginx.prod.conf | 483 |
| 2 | Environment | CRITICAL | Backend Config | .env, config.py | 11 |
| 3 | Branding | CRITICAL | Backend Config | branding.py | 28-30 |
| 4 | CORS | HIGH | Environment | .env | 53 |
| 5 | Email | HIGH | Environment | .env | 37 |
| 6 | Email Template | HIGH | Backend Service | email_templates.py | 88 |
| 7 | CORS Default | HIGH | Backend Config | config.py | 49 |
| 8 | Frontend UI | HIGH | Frontend | Multiple (8 files) | Various |
| 9 | MARC Service | MEDIUM | Backend Service | marc_service.py | (varies) |
| 10 | JWT Default | MEDIUM | Backend Security | security.py | 274 |
| 11 | Cookie Domain | MEDIUM | Backend Auth | auth.py | 52-60 |

---

## Recommended Implementation Order

### Phase 1: Critical Fixes (Must do immediately)
1. Fix CSP header for littleschitt.com domain
2. Update environment variables (.env) with unhingedlibrarian.com values
3. Update backend branding configuration for dynamic values
4. Update CORS origins

### Phase 2: High Priority Fixes (Within 24 hours)
5. Fix frontend hardcoded email addresses
6. Update email template content
7. Fix backend CORS default values

### Phase 3: Medium Priority Fixes (Within 48 hours)
8. Fix MARC service URLs
9. Review and fix JWT token email generation
10. Document cookie domain behavior

---

## Testing Checklist

After fixes are implemented, test the following on both domains:

### unhingedlibrarian.com Testing:
- [ ] Homepage loads without console errors
- [ ] API calls complete successfully (check Network tab)
- [ ] Password reset email contains correct domain link
- [ ] Email verification email contains correct domain link
- [ ] Hold ready notification email contains correct domain link
- [ ] All footer/contact emails show unhingedlibrarian.com addresses
- [ ] Email FROM address shows unhingedlibrarian domain
- [ ] CSP headers validate (check Response headers)
- [ ] QR codes on reading pages link to unhingedlibrarian.com
- [ ] Staff member emails show correct domain
- [ ] Accessibility page shows correct email
- [ ] Contact form defaults to unhingedlibrarian support email

### littleschitt.com Testing (Regression):
- [ ] All same tests pass
- [ ] No broken functionality
- [ ] Email links point to littleschitt.com

---

## Configuration Files to Update

1. `/opt/lsc/.env` - Update FRONTEND_URL, FROM_EMAIL, CORS_ORIGINS
2. `/opt/lsc/backend/app/core/branding.py` - Add environment variable support
3. `/opt/lsc/backend/app/core/config.py` - Update CORS defaults
4. `/opt/lsc/backend/app/services/email_templates.py` - Use dynamic branding
5. `/opt/lsc/nginx/nginx.prod.conf` - Fix CSP header for littleschitt.com
6. `/opt/lsc/frontend/src/constants/` - Create domain configuration
7. Multiple frontend component files - Replace hardcoded emails

---

## Notes

- The nginx configuration in `/etc/nginx/sites-available/unhingedlibrarian` appears to be a separate, older config file that routes to port 8080. The production config in `/opt/lsc/nginx/nginx.prod.conf` is what's being used and correctly routes both domains to the same backend.
- Backend application serves both domains correctly at the proxy level.
- The issues are all related to hardcoded littleschitt.com references that need to be dynamically configured or detected.
- For multi-domain support, consider implementing a domain detection system that reads the request Host header and loads appropriate configuration.

