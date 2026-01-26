# Quick Fix Guide: unhingedlibrarian.com Domain Issues

## Overview
The unhingedlibrarian.com domain is configured but the application has multiple hardcoded references to littleschitt.com. This guide provides quick fixes for each issue.

---

## CRITICAL FIX #1: Environment Variables

**File:** `/opt/lsc/.env`

Current problematic lines:
```bash
FRONTEND_URL=https://littleschitt.com              # Line 11
FROM_EMAIL=noreply@littleschitt.com                # Line 37
CORS_ORIGINS=https://littleschitt.com,https://www.littleschitt.com  # Line 53
```

**Option A: Single Domain Fix**
If unhingedlibrarian.com is the primary domain, change to:
```bash
FRONTEND_URL=https://unhingedlibrarian.com
FROM_EMAIL=noreply@unhingedlibrarian.com
CORS_ORIGINS=https://unhingedlibrarian.com,https://www.unhingedlibrarian.com
```

**Option B: Multi-Domain Support**
If both domains need to work, implement domain detection in the application.

---

## CRITICAL FIX #2: Nginx CSP Header

**File:** `/opt/lsc/nginx/nginx.prod.conf`

**Line 176 (littleschitt.com server):**

Current:
```nginx
add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' fonts.googleapis.com; font-src 'self' fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' api.littleschitt.com;" always;
```

Fixed:
```nginx
add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' fonts.googleapis.com; font-src 'self' fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self';" always;
```

**Line 483 (unhingedlibrarian.com server):**
- No change needed - already correct

---

## CRITICAL FIX #3: Backend Branding Configuration

**File:** `/opt/lsc/backend/app/core/branding.py`

Current lines 28-30:
```python
PRODUCT_URL: str = "https://littleschitt.com"
SUPPORT_EMAIL: str = "admin@littleschitt.com"
DOCS_URL: str = "https://littleschitt.com/docs"
```

**Option A: Environment Variables**
```python
from pydantic import Field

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

Then add to `.env`:
```bash
PRODUCT_URL=https://unhingedlibrarian.com
SUPPORT_EMAIL=admin@unhingedlibrarian.com
DOCS_URL=https://unhingedlibrarian.com/docs
```

**Option B: Domain Detection**
```python
from functools import lru_cache

class BrandingSettings(BaseSettings):
    # ... other settings ...

    PRODUCT_URL: str = "https://littleschitt.com"
    SUPPORT_EMAIL: str = "admin@littleschitt.com"
    DOCS_URL: str = "https://littleschitt.com/docs"

    @property
    def get_product_url(self) -> str:
        """Get product URL based on environment"""
        if "unhingedlibrarian" in (self.PRODUCT_URL or ""):
            return self.PRODUCT_URL
        # Add more domain detection logic here
        return self.PRODUCT_URL
```

---

## HIGH FIX #4: Backend CORS Defaults

**File:** `/opt/lsc/backend/app/core/config.py`, Line 49

Current:
```python
cors_origins: str = Field(
    default="http://localhost:5173,http://localhost:3000,https://littleschitt.com",
    alias="CORS_ORIGINS",
)
```

Fixed for multi-domain support:
```python
cors_origins: str = Field(
    default="http://localhost:5173,http://localhost:3000,https://littleschitt.com,https://unhingedlibrarian.com",
    alias="CORS_ORIGINS",
)
```

---

## HIGH FIX #5: Email Template

**File:** `/opt/lsc/backend/app/services/email_templates.py`, Line 88

Current:
```python
<strong>Little Schitt Creek Library</strong><br>
Email: library@littleschitt.com<br>
```

Fixed:
```python
from ..core.branding import get_branding

branding = get_branding()

# Then in template:
<strong>{branding.ORG_NAME}</strong><br>
Email: {branding.SUPPORT_EMAIL}<br>
```

---

## HIGH FIX #6: Frontend Email Addresses

### Create Configuration File

**File:** `/opt/lsc/frontend/src/constants/domain.ts`

```typescript
export const DOMAIN_CONFIG = {
  // Email addresses
  supportEmail: import.meta.env.VITE_SUPPORT_EMAIL || 'howdy@littleschitt.com',
  printEmail: import.meta.env.VITE_PRINT_EMAIL || 'print@littleschitt.com',
  privacyEmail: import.meta.env.VITE_PRIVACY_EMAIL || 'privacy@littleschitt.com',
  boardEmail: import.meta.env.VITE_BOARD_EMAIL || 'board@littleschitt.com',
  accessibilityEmail: import.meta.env.VITE_ACCESSIBILITY_EMAIL || 'accessibility@littleschitt.com',

  // URLs
  domainUrl: import.meta.env.VITE_DOMAIN_URL || 'https://littleschitt.com',
  docsUrl: import.meta.env.VITE_DOCS_URL || 'https://littleschitt.com/docs',
};
```

### Add to Vite Config

**File:** `/opt/lsc/frontend/vite.config.ts`

```typescript
export default defineConfig({
  // ... existing config ...
  define: {
    __DOMAIN_CONFIG__: JSON.stringify({
      supportEmail: process.env.VITE_SUPPORT_EMAIL || 'howdy@littleschitt.com',
      printEmail: process.env.VITE_PRINT_EMAIL || 'print@littleschitt.com',
      // ... etc
    }),
  },
});
```

### Update Files (8 total)

**Files to update:**
1. `/opt/lsc/frontend/src/components/Layout.tsx:200`
2. `/opt/lsc/frontend/src/components/InfoCard.tsx:88`
3. `/opt/lsc/frontend/src/data/faq-data.tsx:583`
4. `/opt/lsc/frontend/src/pages/PrivacyPage.tsx:189`
5. `/opt/lsc/frontend/src/pages/board/BoardMembersPage.tsx:163`
6. `/opt/lsc/frontend/src/pages/ContactPage.tsx:140`
7. `/opt/lsc/frontend/src/pages/AccessibilityPage.tsx:219`
8. `/opt/lsc/frontend/src/pages/AboutPage.tsx:89-146` (multiple staff emails)
9. `/opt/lsc/frontend/src/pages/ReadToReducePage.tsx:167`

**Example replacement:**

Before:
```tsx
<a href="mailto:howdy@littleschitt.com">howdy@littleschitt.com</a>
```

After:
```tsx
import { DOMAIN_CONFIG } from '@/constants/domain';

<a href={`mailto:${DOMAIN_CONFIG.supportEmail}`}>{DOMAIN_CONFIG.supportEmail}</a>
```

### Add Environment Variables

Create `/opt/lsc/frontend/.env.production`:
```bash
VITE_SUPPORT_EMAIL=howdy@unhingedlibrarian.com
VITE_PRINT_EMAIL=print@unhingedlibrarian.com
VITE_PRIVACY_EMAIL=privacy@unhingedlibrarian.com
VITE_BOARD_EMAIL=board@unhingedlibrarian.com
VITE_ACCESSIBILITY_EMAIL=accessibility@unhingedlibrarian.com
VITE_DOMAIN_URL=https://unhingedlibrarian.com
VITE_DOCS_URL=https://unhingedlibrarian.com/docs
```

---

## MEDIUM FIX #7: MARC Service

**File:** `/opt/lsc/backend/app/services/marc_service.py`

Current:
```python
Subfield(code="u", value=f"https://library.littleschittcreek.gov/indie/ebook/{ebook.id}")
```

Fixed:
```python
from ..core.config import get_settings
settings = get_settings()

# Extract domain
domain = settings.frontend_url.replace('https://', '').replace('http://', '')
url = f"https://{domain}/indie/ebook/{ebook.id}"

Subfield(code="u", value=url)
```

---

## MEDIUM FIX #8: JWT Token Default Email

**File:** `/opt/lsc/backend/app/core/security.py`, Line 274

Current:
```python
if email_value is None:
    email_value = f"user-{sub_value}@library.local"
```

Fixed:
```python
if email_value is None:
    settings = get_settings()
    domain = settings.frontend_url.replace('https://', '').replace('http://', '')
    email_value = f"user-{sub_value}@{domain}"
```

---

## Testing After Fixes

### Quick Test Checklist
```bash
# 1. Test API connectivity
curl -k -H "Host: unhingedlibrarian.com" https://77.37.63.167/api/v1/health

# 2. Check CSP headers
curl -k -H "Host: unhingedlibrarian.com" -I https://77.37.63.167 | grep -i "content-security"

# 3. Test frontend loads
curl -k -H "Host: unhingedlibrarian.com" https://77.37.63.167 | grep -i "unhinged\|littleschitt"

# 4. Rebuild and restart
docker-compose -f docker-compose.prod.yml down
docker-compose -f docker-compose.prod.yml up -d

# 5. Test password reset flow
# - Trigger forgot password on unhingedlibrarian.com
# - Check email for correct domain in reset link
```

### Manual Verification
- [ ] Homepage loads correctly
- [ ] Console shows no CORS errors
- [ ] API calls complete successfully
- [ ] Footer shows correct support email
- [ ] Contact page shows correct email addresses
- [ ] Password reset email has correct domain link
- [ ] All QR codes link to correct domain
- [ ] Staff directory shows correct email domain

---

## Multi-Domain Implementation (Advanced)

If you need both domains to work simultaneously with different configurations:

### 1. Detect Domain from Request

```python
# In backend
from starlette.requests import Request

def get_current_domain(request: Request) -> str:
    """Extract domain from request Host header"""
    host = request.headers.get("host", "littleschitt.com")
    return host.split(":")[0]  # Remove port if present
```

### 2. Use Domain-Specific Settings

```python
def get_frontend_url(domain: str) -> str:
    """Get frontend URL based on domain"""
    domain_config = {
        "unhingedlibrarian.com": "https://unhingedlibrarian.com",
        "littleschitt.com": "https://littleschitt.com",
    }
    return domain_config.get(domain, "https://littleschitt.com")
```

### 3. Pass Domain to Frontend

```python
@router.get("/config")
async def get_config(request: Request):
    domain = get_current_domain(request)
    return {
        "domain": domain,
        "supportEmail": get_support_email(domain),
        "frontendUrl": get_frontend_url(domain),
    }
```

### 4. Use in Frontend

```typescript
// Fetch config on app load
const config = await fetch('/api/config').then(r => r.json());
export const DOMAIN_CONFIG = config;
```

---

## Rollback Plan

If issues occur after fixes:

1. Revert `.env` changes
2. Revert nginx CSP header changes
3. Restart containers: `docker-compose -f docker-compose.prod.yml restart`
4. Verify both domains work again

---

## Summary of Changes

| File | Change | Impact | Risk |
|------|--------|--------|------|
| .env | Update 3 variables | Multi-domain support | Low |
| nginx.prod.conf | Fix CSP header (1 line) | CSP consistency | Low |
| branding.py | Add env var support | Proper branding | Medium |
| config.py | Update CORS default | API accessibility | Low |
| email_templates.py | Use dynamic branding | Email consistency | Low |
| frontend/**/*.tsx | Replace 9 hardcoded emails | UI consistency | Medium |
| marc_service.py | Use dynamic URL | External integration | Medium |
| security.py | Use dynamic domain | Edge case fix | Low |

---

## Support

For questions or issues with these fixes:
1. Check the full bug report: `/opt/lsc/BUG_REPORT_UNHINGEDLIBRARIAN.md`
2. Review the test checklist
3. Check logs: `docker-compose logs -f backend frontend nginx`
