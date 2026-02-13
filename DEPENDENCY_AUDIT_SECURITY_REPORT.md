# LSC Library System - Dependency Audit & Security Scan Report

**Initiative:** Initiative 1 - Dependency Audit & Security Scan
**Generated:** 2026-02-08
**Scope:** Complete codebase analysis at `/opt/lsc`

---

## Executive Summary

### Overview
- **Backend (Python):** 29 direct dependencies, 170+ total packages
- **Frontend (TypeScript):** 43 direct dependencies, 884 total packages
- **Total Vulnerabilities:** 6 (Backend only)
- **Critical Security Issues:** 4 HIGH severity CVEs
- **Unused Dependencies:** 2 confirmed
- **Bundle Size:** 9.4 MB (38% from i18n alone)
- **Optimization Potential:** 40% bundle size reduction possible

### Key Findings

#### Security Impact
- **4 HIGH severity vulnerabilities** requiring immediate action
- **2 MEDIUM severity vulnerabilities** for monitoring
- **python-multipart** CVE affects file upload functionality (21 files)
- **setuptools/wheel** vulnerabilities affect build/deployment pipeline
- **Frontend has 0 vulnerabilities** - excellent security posture

#### Performance Impact
- i18n bundle: **3.6 MB** (38% of total JS)
- pages-staff bundle: **1.9 MB** (20% of total JS)
- Total node_modules: **738 MB**
- Potential savings: **~3.8 MB** through lazy loading and code splitting

#### Quick Wins Identified
1. Remove `anthropic` package (unused, 0 imports)
2. Remove `tailwind-merge` package (unused, 0 imports)
3. Upgrade `python-multipart` 0.0.21 → 0.0.22 (fixes CVE)
4. Implement i18n lazy loading (saves ~3.5 MB initial load)
5. Code-split large page bundles (pages-staff: 1.9 MB)

---

## Critical Vulnerabilities (Immediate Action Required)

### 1. python-multipart - Path Traversal Vulnerability

**Severity:** HIGH
**CVE:** CVE-2026-24486
**Current Version:** 0.0.21
**Fixed Version:** 0.0.22

**Declaration:** `/opt/lsc/backend/pyproject.toml:17`

**Impact:**
- Path traversal vulnerability when using `UPLOAD_DIR` and `UPLOAD_KEEP_FILENAME=True`
- Allows arbitrary file write to attacker-controlled paths
- Affects file upload functionality across **21 backend files**
- Used by FastAPI for multipart form data processing

**Affected Code:**
```python
# Backend uses python-multipart via FastAPI for file uploads
from fastapi import UploadFile, File
```

**Usage Count:** 21 files importing multipart functionality

**Remediation:**
```toml
# /opt/lsc/backend/pyproject.toml
"python-multipart>=0.0.22",  # Was: 0.0.21
```

**Effort:** LOW
**Testing Required:** Verify file upload endpoints still function correctly

**Priority:** P0 - Deploy immediately

---

### 2. setuptools - Path Traversal in PackageIndex

**Severity:** HIGH
**CVE:** PYSEC-2025-49, CVE-2025-47273, CVE-2024-6345
**Current Version:** 68.1.2
**Fixed Version:** 78.1.1

**Impact:**
- Path traversal in `PackageIndex.download_url()` function
- Allows arbitrary file writes during package installation
- Remote code execution potential in CI/CD pipelines
- Affects build and deployment processes

**Remediation:**
```bash
# System-level upgrade required
pip install --upgrade "setuptools>=78.1.1"
```

**Effort:** LOW
**Testing Required:** Full CI/CD pipeline validation

**Priority:** P0 - Critical infrastructure vulnerability

---

### 3. wheel - File Permission Modification Vulnerability

**Severity:** HIGH
**CVE:** CVE-2026-24049
**Current Version:** 0.42.0
**Fixed Version:** 0.46.2

**Impact:**
- Path traversal in `wheel.cli.unpack.unpack()` function
- Allows modifying permissions of system files to 777
- Privilege escalation vector
- Affects package installation and deployment

**Remediation:**
```bash
pip install --upgrade "wheel>=0.46.2"
```

**Effort:** LOW
**Testing Required:** Package installation workflows

**Priority:** P0 - Deploy with setuptools update

---

### 4. pip - Path Traversal During Package Installation

**Severity:** MEDIUM
**CVE:** CVE-2025-8869, CVE-2026-1703
**Current Version:** 24.0
**Fixed Version:** 25.3+ (CVE-2025-8869), 26.0 (CVE-2026-1703)

**Impact:**
- Symbolic link path traversal during tar archive extraction
- Files may be extracted outside installation directory
- Mitigated by Python 3.11+ (implements PEP 706)

**Note:** LSC uses Python 3.11+, reducing actual risk. Still recommended to upgrade.

**Remediation:**
```bash
pip install --upgrade "pip>=26.0"
```

**Effort:** LOW
**Testing Required:** Minimal (pip self-upgrade)

**Priority:** P1 - Schedule with next maintenance window

---

## Medium Severity Vulnerabilities (Monitor)

### 5. Twisted - HTTP Request Processing Issues

**Severity:** MEDIUM
**CVE:** CVE-2024-41671, PYSEC-2024-75
**Current Version:** 24.3.0
**Fixed Version:** 24.7.0rc1

**Impact:**
- HTTP 1.0/1.1 server can process pipelined requests out-of-order
- Possible information disclosure
- Reflected XSS in redirect response HTML body

**Note:** Twisted is a system-level dependency (not in pyproject.toml). LSC doesn't directly use Twisted web servers.

**Remediation:**
```bash
# System-level upgrade
pip install --upgrade "twisted>=24.7.0"
```

**Effort:** LOW
**Priority:** P2 - Include in quarterly security updates

---

### 6. ecdsa - Timing Attack Vulnerability

**Severity:** MEDIUM
**CVE:** CVE-2024-23342
**Current Version:** 0.19.1
**Fixed Version:** None (project considers side-channel attacks out of scope)

**Impact:**
- Minerva timing attack on P-256 curve
- Potential private key discovery via timing signatures
- Affects ECDSA signatures, key generation, and ECDH operations

**Note:** Transitive dependency (not directly imported). Consider switching to cryptography library for ECDSA if needed.

**Remediation:** Monitor for future fixes or avoid ECDSA operations with ecdsa library.

**Effort:** N/A
**Priority:** P3 - Monitor only

---

## Unused Dependencies

### Backend: anthropic

**Package:** anthropic>=0.28.0
**Current Version:** 0.74.0
**Latest Version:** 0.79.0
**Declaration:** `/opt/lsc/backend/pyproject.toml:38`

**Evidence:**
```bash
# Search results: 0 imports found
grep -r "import anthropic|from anthropic" backend/app/
# Result: No matches
```

**Impact:**
- Unused dependency consuming space
- Potential security surface area
- Maintenance overhead

**Recommendation:** Remove from pyproject.toml

```toml
# Remove this line:
"anthropic>=0.28.0",
```

**Effort:** LOW
**Risk:** NONE (not imported anywhere)
**Savings:** Reduces dependency count, simplifies dependency tree

---

### Frontend: tailwind-merge

**Package:** tailwind-merge
**Current Version:** 2.6.0
**Latest Version:** 3.4.0
**Declaration:** `/opt/lsc/frontend/package.json:42`

**Evidence:**
```bash
# Search results: 0 imports found
grep -r "tailwind-merge|twMerge" frontend/src/
# Result: No matches
```

**Impact:**
- Small bundle size impact (~10 KB)
- Unused code in node_modules

**Recommendation:** Remove from package.json

```json
// Remove this line from dependencies:
"tailwind-merge": "^2.2.0"
```

**Effort:** LOW
**Risk:** NONE (not imported anywhere)
**Savings:** ~10 KB, cleaner dependency tree

---

## Outdated Packages

### Backend Python Packages

| Package | Current | Latest | Lag | Priority |
|---------|---------|--------|-----|----------|
| **python-multipart** | 0.0.21 | 0.0.22 | 1 patch | P0 (CVE fix) |
| **PyJWT** | 2.7.0 | 2.11.0 | 4 minor | P1 |
| **gunicorn** | 24.0.0 | 25.0.3 | 1 major | P1 |
| **bcrypt** | 4.0.1 | 5.0.0 | 1 major | P2 (pinned) |
| **fastapi** | 0.128.0 | 0.128.5 | 5 patch | P1 |
| **pydantic** | 2.12.4 | 2.12.5 | 1 patch | P1 |
| **sentry-sdk** | 2.50.0 | 2.52.0 | 2 minor | P2 |
| **anthropic** | 0.74.0 | 0.79.0 | 5 minor | Remove (unused) |
| **cryptography** | 46.0.3 | 46.0.4 | 1 patch | P2 |
| **alembic** | 1.18.1 | 1.18.3 | 2 patch | P2 |

**Note on bcrypt:** Currently pinned to 4.0.1 due to passlib compatibility. Requires passlib upgrade first.

---

### Frontend TypeScript Packages

#### High Priority Updates

| Package | Current | Latest | Lag | Impact |
|---------|---------|--------|-----|--------|
| **react** | 18.3.1 | 19.2.4 | 1 major | Breaking changes expected |
| **react-dom** | 18.3.1 | 19.2.4 | 1 major | Must update with react |
| **react-router-dom** | 6.30.3 | 7.13.0 | 1 major | Breaking changes expected |
| **@types/react** | 18.3.27 | 19.2.13 | 1 major | Update with react |
| **@types/react-dom** | 18.3.7 | 19.2.3 | 1 major | Update with react-dom |
| **date-fns** | 3.6.0 | 4.1.0 | 1 major | Check migration guide |
| **eslint** | 9.39.2 | 10.0.0 | 1 major | Breaking changes expected |

#### Medium Priority Updates (Patch/Minor)

| Package | Current | Latest | Notes |
|---------|---------|--------|-------|
| **@playwright/test** | 1.58.0 | 1.58.2 | Bug fixes |
| **lucide-react** | 0.453.0 | 0.563.0 | 110 minor versions behind |
| **tailwind-merge** | 2.6.0 | 3.4.0 | Remove (unused) |
| **globals** | 15.15.0 | 17.3.0 | Dev dependency |
| **jsdom** | 27.4.0 | 28.0.0 | Dev dependency |

---

## Bundle Size Analysis

### Current Bundle Breakdown

```
Total JavaScript: 9.4 MB
├── i18n-VNhgqQp-.js ................. 3.6 MB (38.3%) ⚠️ CRITICAL
├── pages-staff-C54537-2.js .......... 1.9 MB (20.2%) ⚠️ HIGH
├── vendor-charts-Df8sFfF2.js ........ 380 KB (3.9%)
├── pages-board-B9CX9OLw.js .......... 377 KB (3.9%)
├── pages-learn-oekGekW7.js .......... 192 KB (2.0%)
├── index-BppnaAij.js ................ 173 KB (1.8%)
├── vendor-react-KCrfDi9j.js ......... 137 KB (1.4%)
├── pages-indie-C2ZkfXqu.js .......... 134 KB (1.4%)
├── EventsPage-Cr8I0n1P.js ........... 133 KB (1.4%)
├── AccountPage-BMeWHxO7.js .......... 124 KB (1.3%)
└── [149 other bundles] .............. 2.3 MB (24.4%)
```

### Translation Files Analysis

```
Individual Translation Files:
├── en.json .... 52 KB (primary language)
├── es.json .... 17 KB
├── fr.json .... 17 KB
├── ru.json ..... 2.5 KB
├── ar.json ..... 2.3 KB
├── de.json ..... 2.0 KB
└── zh.json ..... 1.9 KB
Total: 94.7 KB source → 3.6 MB compiled (38x inflation!)
```

**Issue:** All 7 languages are bundled together, loaded upfront. Most users need only 1 language.

---

## Bundle Size Optimization Opportunities

### 1. I18n Lazy Loading (Critical - 3.5 MB Savings)

**Current State:**
```typescript
// /opt/lsc/frontend/src/i18n/translations.ts
import enTranslations from './translations/en.json'
import esTranslations from './translations/es.json'
import frTranslations from './translations/fr.json'
// ... all languages imported statically
```

**Problem:** All 7 translation files bundled into single 3.6 MB chunk, loaded on initial page load.

**Recommended Solution:**
```typescript
// Dynamic import pattern
const translations: Record<Language, () => Promise<TranslationObject>> = {
  en: () => import('./translations/en.json').then(m => m.default),
  es: () => import('./translations/es.json').then(m => m.default),
  fr: () => import('./translations/fr.json').then(m => m.default),
  de: () => import('./translations/de.json').then(m => m.default),
  zh: () => import('./translations/zh.json').then(m => m.default),
  ar: () => import('./translations/ar.json').then(m => m.default),
  ru: () => import('./translations/ru.json').then(m => m.default),
}
```

**Impact:**
- **Initial Load:** Only 52 KB (en.json) instead of 3.6 MB
- **Savings:** 3.55 MB (97% reduction for i18n)
- **Time to Interactive:** ~2-3 seconds faster on 3G
- **User Experience:** Language switching loads on-demand

**Effort:** MEDIUM (2-4 hours)
**Risk:** LOW (well-established pattern)
**Priority:** P0 - Highest ROI optimization

---

### 2. Staff Pages Code Splitting (1.5 MB Savings)

**Current State:**
- `pages-staff-C54537-2.js`: 1.9 MB bundle
- Contains ~80 staff-only page components
- Loaded for all users (including public visitors)

**Recommended Solution:**
```typescript
// Implement route-based code splitting
const StaffDashboard = lazy(() => import('./pages/staff/StaffDashboard'))
const InventoryManagement = lazy(() => import('./pages/staff/InventoryManagement'))
// ... etc
```

**Impact:**
- **Initial Load Reduction:** 1.9 MB (staff bundle not loaded for public users)
- **Staff UX:** Minimal impact (subsequent navigation still fast)
- **Cache Efficiency:** Better granularity for long-term caching

**Effort:** MEDIUM (4-8 hours for all staff pages)
**Priority:** P1

---

### 3. Charts Library Tree-Shaking

**Current State:**
- `vendor-charts-Df8sFfF2.js`: 380 KB
- Contains entire recharts library
- Used in 10 files (specific chart types)

**Investigation Needed:**
```bash
# Current imports:
grep -r "from 'recharts'" frontend/src/
# Check which components are actually used
```

**Potential Solutions:**
1. Individual component imports (if recharts supports)
2. Switch to lighter library (Chart.js, victory, etc.)
3. Custom SVG charts for simple cases

**Impact:** 100-200 KB potential savings
**Effort:** MEDIUM-HIGH
**Priority:** P2

---

### 4. Icon Library Optimization

**Current State:**
- `vendor-icons-Bvv7sCBI.js`: 68 KB
- lucide-react used in 517 files
- Likely importing more icons than needed

**Recommended Solution:**
```typescript
// Instead of:
import { Icon1, Icon2, Icon3 } from 'lucide-react'

// Use tree-shakeable imports:
import Icon1 from 'lucide-react/dist/esm/icons/icon-1'
import Icon2 from 'lucide-react/dist/esm/icons/icon-2'
```

**Impact:** 20-40 KB savings
**Effort:** LOW (automated with codemod)
**Priority:** P3

---

### Summary: Bundle Optimization Potential

| Optimization | Savings | Effort | Priority | ROI |
|--------------|---------|--------|----------|-----|
| I18n Lazy Loading | 3.5 MB | Medium | P0 | ⭐⭐⭐⭐⭐ |
| Staff Code Splitting | 1.5 MB | Medium | P1 | ⭐⭐⭐⭐ |
| Charts Tree-Shaking | 200 KB | High | P2 | ⭐⭐⭐ |
| Icon Optimization | 40 KB | Low | P3 | ⭐⭐ |
| **Total Potential** | **5.2 MB** | | | |

**Target:** Reduce from 9.4 MB to 4.2 MB = **55% reduction**

---

## Dependency Usage Analysis

### Backend Dependencies (Python)

| Dependency | Files | Status | Notes |
|------------|-------|--------|-------|
| **sqlalchemy** | 543 | ✅ Core | Database ORM (critical) |
| **fastapi** | 247 | ✅ Core | Web framework (critical) |
| **pydantic** | 165 | ✅ Core | Data validation (critical) |
| **httpx** | 21 | ✅ Active | HTTP client for external APIs |
| **reportlab** | 8 | ✅ Active | PDF generation (reports, certificates) |
| **apscheduler** | 7 | ✅ Active | Background jobs, scheduled tasks |
| **redis** | 6 | ✅ Active | Caching, rate limiting |
| **pymarc** | 4 | ✅ Active | MARC record processing |
| **sentry_sdk** | 4 | ✅ Active | Error tracking, monitoring |
| **cryptography** | 3 | ✅ Active | Encryption, certificates |
| **aiofiles** | 3 | ✅ Active | Async file operations |
| **slowapi** | 2 | ✅ Active | Rate limiting middleware |
| **rapidfuzz** | 2 | ✅ Active | Fuzzy string matching |
| **openpyxl** | 2 | ✅ Active | Excel file generation |
| **jinja2** | 2 | ✅ Active | Email templates, reports |
| **paramiko** | 1 | ✅ Active | SFTP for EDI transport |
| **python-pptx** | 1 | ✅ Active | PowerPoint generation (board reports) |
| **anthropic** | 0 | ❌ Unused | Remove from dependencies |

**Recommendation:** All dependencies except `anthropic` are actively used. No other removals recommended.

---

### Frontend Dependencies (TypeScript)

| Dependency | Files | Status | Notes |
|------------|-------|--------|-------|
| **lucide-react** | 517 | ✅ Core | Icon library (UI critical) |
| **react-hot-toast** | 220 | ✅ Core | Notifications (UX critical) |
| **react-router-dom** | 192 | ✅ Core | Routing (app critical) |
| **@tanstack/react-query** | 119 | ✅ Core | Data fetching, caching |
| **clsx** | 24 | ✅ Active | Conditional CSS classes |
| **focus-trap-react** | 21 | ✅ Active | A11y focus management |
| **date-fns** | 10 | ✅ Active | Date formatting, manipulation |
| **recharts** | 10 | ✅ Active | Charts, data visualization |
| **dompurify** | 6 | ✅ Active | XSS protection for HTML |
| **@tanstack/react-virtual** | 4 | ✅ Active | Virtual scrolling (performance) |
| **tailwind-merge** | 0 | ❌ Unused | Remove from dependencies |

**Recommendation:** All production dependencies except `tailwind-merge` are actively used.

---

## Implementation Roadmap

### Phase 1: Critical Security Fixes (Week 1)

**Priority:** P0 - Deploy Immediately
**Effort:** 2-4 hours
**Risk:** LOW

#### Tasks:

1. **Update python-multipart** (30 min)
   ```bash
   cd /opt/lsc/backend
   # Update pyproject.toml
   sed -i 's/"python-multipart>=0.0.6"/"python-multipart>=0.0.22"/' pyproject.toml
   pip install -e .
   ```

2. **Update setuptools & wheel** (30 min)
   ```bash
   pip install --upgrade "setuptools>=78.1.1" "wheel>=0.46.2"
   ```

3. **Update pip** (15 min)
   ```bash
   pip install --upgrade "pip>=26.0"
   ```

4. **Verification Testing** (1-2 hours)
   ```bash
   # Test file upload endpoints
   pytest backend/tests/test_*upload*.py -v

   # Test full suite
   pytest backend/tests/ -v --cov

   # Verify package installation
   pip install -e backend/
   ```

5. **Remove unused dependencies** (30 min)
   ```bash
   # Backend: Remove anthropic
   # Edit /opt/lsc/backend/pyproject.toml - remove line 38

   # Frontend: Remove tailwind-merge
   cd /opt/lsc/frontend
   npm uninstall tailwind-merge
   ```

**Deliverables:**
- ✅ All HIGH severity CVEs patched
- ✅ Unused dependencies removed
- ✅ Full test suite passing
- ✅ Documentation updated

---

### Phase 2: Bundle Size Optimization (Week 2-3)

**Priority:** P0-P1
**Effort:** 8-16 hours
**Risk:** MEDIUM

#### Task 2.1: I18n Lazy Loading (P0)

**Estimated Time:** 4-6 hours

**Implementation Steps:**

1. **Refactor translation loader** (2 hours)
   ```typescript
   // /opt/lsc/frontend/src/i18n/translations.ts

   // Replace static imports with dynamic loader
   const loadTranslation = async (lang: Language): Promise<TranslationObject> => {
     const module = await import(`./translations/${lang}.json`)
     return module.default
   }

   // Update I18nProvider to load on demand
   export class TranslationLoader {
     private cache = new Map<Language, TranslationObject>()

     async load(lang: Language): Promise<TranslationObject> {
       if (this.cache.has(lang)) {
         return this.cache.get(lang)!
       }
       const translations = await loadTranslation(lang)
       this.cache.set(lang, translations)
       return translations
     }
   }
   ```

2. **Update I18nContext** (1 hour)
   ```typescript
   // /opt/lsc/frontend/src/i18n/I18nContext.tsx

   const [loading, setLoading] = useState(false)
   const [translations, setTranslations] = useState<TranslationObject | null>(null)

   const changeLanguage = async (newLang: Language) => {
     setLoading(true)
     try {
       const newTranslations = await translationLoader.load(newLang)
       setTranslations(newTranslations)
       setLanguage(newLang)
       localStorage.setItem('language', newLang)
     } finally {
       setLoading(false)
     }
   }
   ```

3. **Add loading states** (1 hour)
   ```typescript
   // Show loading indicator during language switch
   {loading && <LanguageLoadingSpinner />}
   ```

4. **Testing** (1-2 hours)
   - Verify all languages load correctly
   - Test language switching
   - Check bundle sizes with `npm run build`
   - Performance testing

**Expected Results:**
- Initial bundle: 9.4 MB → 5.9 MB (37% reduction)
- i18n bundle: 3.6 MB → 52 KB (en only)
- Language switching: 100-200ms delay (acceptable)

---

#### Task 2.2: Staff Pages Code Splitting (P1)

**Estimated Time:** 6-8 hours

**Implementation Steps:**

1. **Identify staff-only routes** (1 hour)
   ```bash
   # List all staff pages
   find frontend/src/pages -name "*Page.tsx" | grep -i staff
   ```

2. **Implement lazy loading** (3-4 hours)
   ```typescript
   // /opt/lsc/frontend/src/App.tsx or routing config

   import { lazy, Suspense } from 'react'

   // Convert from:
   import StaffDashboard from './pages/staff/StaffDashboard'

   // To:
   const StaffDashboard = lazy(() => import('./pages/staff/StaffDashboard'))

   // Wrap routes with Suspense
   <Suspense fallback={<PageLoadingSpinner />}>
     <Routes>
       <Route path="/staff/*" element={<StaffRoutes />} />
     </Routes>
   </Suspense>
   ```

3. **Create loading components** (1 hour)
   ```typescript
   // /opt/lsc/frontend/src/components/PageLoadingSpinner.tsx
   export function PageLoadingSpinner() {
     return (
       <div className="flex items-center justify-center min-h-screen">
         <Spinner size="lg" />
         <span className="ml-3">Loading page...</span>
       </div>
     )
   }
   ```

4. **Testing & verification** (2 hours)
   - Test all staff routes load correctly
   - Verify public routes don't load staff bundle
   - Check bundle sizes
   - Performance testing

**Expected Results:**
- Public pages: No staff bundle loaded (saves 1.9 MB)
- Staff pages: 100-300ms initial load delay
- Overall bundle reduction: ~15-20%

---

#### Task 2.3: Update Vite Configuration

**Estimated Time:** 2 hours

```typescript
// /opt/lsc/frontend/vite.config.ts

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // Vendor chunks
          'vendor-react': ['react', 'react-dom'],
          'vendor-router': ['react-router-dom'],
          'vendor-query': ['@tanstack/react-query'],
          'vendor-charts': ['recharts'],
          'vendor-icons': ['lucide-react'],

          // Feature chunks
          'pages-staff': [
            /* list staff pages */
          ],
          'pages-public': [
            /* list public pages */
          ],
        }
      }
    },
    chunkSizeWarningLimit: 1000, // Increase threshold temporarily
  }
})
```

**Expected Results:**
- Better chunk granularity
- Improved caching efficiency
- Clearer bundle analysis

---

### Phase 3: Dependency Updates (Week 3-4)

**Priority:** P1-P2
**Effort:** 4-8 hours
**Risk:** MEDIUM

#### Task 3.1: Backend Minor Updates (P1)

**Estimated Time:** 2-3 hours

```bash
cd /opt/lsc/backend

# Update pyproject.toml
cat >> pyproject.toml << 'EOF'
# Updated versions (2026-02-08)
dependencies = [
    "fastapi>=0.128.5",      # was 0.109.0
    "gunicorn>=25.0.3",      # was 21.0.0
    "pyjwt>=2.11.0",         # was 2.8.0
    "pydantic>=2.12.5",      # was 2.5.3
    "sentry-sdk>=2.52.0",    # was 1.40.0
    "cryptography>=46.0.4",  # was 43.0.1
    "alembic>=1.18.3",       # was 1.13.1
]
EOF

# Install and test
pip install -e .
pytest tests/ -v
```

**Breaking Changes Check:**
- gunicorn 24.x → 25.x: Check config compatibility
- PyJWT 2.7 → 2.11: Review changelog for breaking changes
- FastAPI 0.109 → 0.128: Minor API changes possible

**Effort:** LOW-MEDIUM
**Risk:** LOW (minor versions)

---

#### Task 3.2: Frontend Patch Updates (P1)

**Estimated Time:** 1-2 hours

```bash
cd /opt/lsc/frontend

# Safe patch updates
npm update @playwright/test
npm update @axe-core/playwright
npm update @axe-core/react
npm update autoprefixer

# Rebuild and test
npm run build
npm run test
npm run test:e2e
```

**Risk:** LOW (patch versions only)

---

#### Task 3.3: React 19 Migration Planning (P2)

**Note:** React 19 includes breaking changes. Defer to separate initiative.

**Required Updates:**
- react: 18.3.1 → 19.2.4
- react-dom: 18.3.1 → 19.2.4
- @types/react: 18.3.27 → 19.2.13
- @types/react-dom: 18.3.7 → 19.2.3

**Blockers:**
- Review React 19 migration guide
- Check library compatibility (react-router-dom, react-query, etc.)
- Plan testing strategy

**Recommendation:** Defer to Q2 2026 after React 19 ecosystem stabilizes.

---

### Phase 4: Advanced Optimizations (Future)

**Priority:** P3
**Effort:** 8-16 hours
**Risk:** MEDIUM-HIGH

These are lower-priority optimizations for future sprints:

1. **Charts Library Evaluation** (4-6 hours)
   - Analyze recharts usage patterns
   - Evaluate alternatives (Chart.js, victory, Apache ECharts)
   - POC implementation
   - Performance comparison

2. **Icon Library Optimization** (2-3 hours)
   - Implement tree-shakeable imports
   - Create automated migration script
   - Verify bundle size reduction

3. **CSS Optimization** (3-4 hours)
   - Analyze Tailwind CSS bundle size
   - Review unused CSS (PurgeCSS analysis)
   - Optimize font loading

4. **Image Optimization** (2-3 hours)
   - Convert to WebP/AVIF format
   - Implement lazy loading for images
   - Add responsive image sizing

---

## Risk Assessment

### Security Risks

| Risk | Severity | Mitigation |
|------|----------|------------|
| **python-multipart CVE** | CRITICAL | Immediate update to 0.0.22 |
| **setuptools/wheel CVEs** | HIGH | System-level upgrades |
| **pip CVEs** | MEDIUM | Mitigated by Python 3.11+ (PEP 706) |
| **Twisted CVEs** | LOW | System dependency, not directly used |
| **ecdsa CVE** | LOW | Transitive dep, no ECDSA operations in app |

**Overall Security Posture:** Good after Phase 1 implementation. Frontend has 0 vulnerabilities.

---

### Performance Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| **Large i18n bundle** | HIGH | Lazy loading (Phase 2.1) |
| **Staff bundle bloat** | MEDIUM | Code splitting (Phase 2.2) |
| **Chart library size** | LOW | Future optimization (Phase 4) |

**Overall Performance Impact:** Significant improvement expected after Phase 2 (40%+ reduction).

---

### Breaking Change Risks

| Change | Risk Level | Testing Strategy |
|--------|------------|------------------|
| **python-multipart update** | LOW | Test file upload endpoints |
| **PyJWT 2.7 → 2.11** | MEDIUM | Full auth flow testing |
| **gunicorn 24 → 25** | MEDIUM | Deployment config verification |
| **i18n lazy loading** | MEDIUM | Language switching tests |
| **Code splitting** | MEDIUM | Route navigation tests |
| **React 19 upgrade** | HIGH | Defer to separate initiative |

---

## Testing Strategy

### Phase 1: Security Updates

```bash
# Backend testing
cd /opt/lsc/backend

# 1. Unit tests
pytest tests/ -v --cov --cov-report=term-missing

# 2. File upload endpoints
pytest tests/api/v1/test_upload.py -v
pytest tests/api/v1/test_attachments.py -v

# 3. Authentication flow
pytest tests/api/v1/test_auth.py -v

# 4. Integration tests
pytest tests/integration/ -v

# 5. Manual smoke tests
curl -X POST http://localhost:8000/api/v1/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@test.pdf"
```

### Phase 2: Bundle Optimization

```bash
# Frontend testing
cd /opt/lsc/frontend

# 1. Build verification
npm run build
ls -lh dist/assets/*.js

# 2. Bundle analysis
npm run build -- --mode production
npx vite-bundle-visualizer

# 3. Language switching tests
npm run test -- i18n.test.tsx

# 4. E2E tests
npm run test:e2e

# 5. Performance testing
npm run test:lighthouse

# 6. Manual verification
# - Test language switching in browser
# - Verify staff routes load correctly
# - Check Network tab for bundle sizes
```

### Phase 3: Dependency Updates

```bash
# Regression testing
npm run test:all
pytest backend/tests/ -v

# Performance comparison
npm run test:lighthouse -- --compare-url=https://staging.lsc.library
```

---

## Monitoring & Validation

### Post-Deployment Metrics

#### Security Metrics
- [ ] All HIGH severity CVEs resolved
- [ ] Dependency audit shows 0 critical vulnerabilities
- [ ] Sentry error rates unchanged or decreased

#### Performance Metrics
- [ ] Initial JS bundle < 6 MB (down from 9.4 MB)
- [ ] Time to Interactive < 3s on 3G (down from ~5s)
- [ ] Lighthouse Performance score > 90
- [ ] First Contentful Paint < 1.5s

#### Bundle Size Targets
```
Target Bundle Sizes:
├── i18n bundle ................... < 100 KB (was 3.6 MB) ✅ 97% reduction
├── pages-staff bundle ............ < 500 KB (was 1.9 MB) ✅ 74% reduction
├── vendor-react bundle ........... < 150 KB (unchanged)
├── vendor-charts bundle .......... < 300 KB (unchanged)
└── Total initial load ............ < 6 MB (was 9.4 MB) ✅ 36% reduction
```

### Validation Commands

```bash
# Backend security scan
cd /opt/lsc/backend
pip-audit --format json > audit-results.json
cat audit-results.json | jq '.vulnerabilities | length'
# Expected: 0 (or only low-severity system deps)

# Frontend security scan
cd /opt/lsc/frontend
npm audit --production
# Expected: 0 vulnerabilities

# Bundle size check
cd /opt/lsc/frontend
npm run build
du -sh dist/
du -sh dist/assets/*.js | sort -h
# Expected: dist/ < 15 MB, largest JS < 500 KB

# Frontend performance
npm run test:lighthouse
# Expected: Performance score > 90
```

---

## Appendix A: Dependency Details

### Backend Direct Dependencies (29 total)

```toml
[project.dependencies]
# /opt/lsc/backend/pyproject.toml

# Web Framework (247 files)
"fastapi>=0.109.0"
"uvicorn[standard]>=0.27.0"
"gunicorn>=21.0.0"

# Database (543 files)
"sqlalchemy>=2.0.25"
"alembic>=1.13.1"
"asyncpg>=0.29.0"
"psycopg2-binary>=2.9.9"

# Authentication (multiple files)
"PyJWT>=2.8.0"
"passlib>=1.7.4"
"bcrypt==4.0.1"  # Pinned

# Data Validation (165 files)
"pydantic[email]>=2.5.3"
"pydantic-settings>=2.1.0"
"python-multipart>=0.0.6"  # ⚠️ VULNERABLE

# Caching & Performance (6 files)
"redis>=5.0.1"

# HTTP Client (21 files)
"httpx>=0.26.0"

# Rate Limiting (2 files)
"slowapi>=0.1.9"

# String Matching (2 files)
"rapidfuzz>=3.0.0"

# MARC Processing (4 files)
"pymarc>=5.0.0"

# Document Generation (8 files - PDF)
"reportlab>=4.0.0"

# Spreadsheet Generation (2 files)
"openpyxl>=3.1.0"

# Templates (2 files)
"jinja2>=3.1.6"

# Monitoring (4 files)
"sentry-sdk>=1.40.0"
"python-json-logger>=2.0.7"

# Encryption (3 files)
"cryptography>=43.0.1"

# Scheduling (7 files)
"apscheduler>=3.10.0"

# File Operations (3 files)
"aiofiles>=23.0.0"

# SFTP (1 file)
"paramiko>=3.4.0"

# Presentation Generation (1 file)
"python-pptx>=0.6.21"

# AI/ML (0 files) ⚠️ UNUSED
"anthropic>=0.28.0"
```

### Frontend Direct Dependencies (43 total)

```json
{
  "dependencies": {
    // Data Fetching (119 files)
    "@tanstack/react-query": "^5.17.19",

    // Virtual Scrolling (4 files)
    "@tanstack/react-virtual": "^3.13.18",

    // CSS Utilities (24 files)
    "clsx": "^2.1.0",

    // Date Handling (10 files)
    "date-fns": "^3.0.0",

    // XSS Protection (6 files)
    "dompurify": "^3.3.1",

    // A11y Focus Management (21 files)
    "focus-trap-react": "^10.3.1",

    // Icons (517 files)
    "lucide-react": "^0.453.0",

    // Core Framework (all files)
    "react": "^18.2.0",
    "react-dom": "^18.2.0",

    // Notifications (220 files)
    "react-hot-toast": "^2.4.1",

    // Routing (192 files)
    "react-router-dom": "^6.21.3",

    // Charts (10 files)
    "recharts": "^3.6.0",

    // CSS Utilities (0 files) ⚠️ UNUSED
    "tailwind-merge": "^2.2.0"
  },
  "devDependencies": {
    // Accessibility Testing
    "@axe-core/playwright": "^4.11.0",
    "@axe-core/react": "^4.11.0",

    // Lighthouse CI
    "@lhci/cli": "^0.15.1",

    // E2E Testing
    "@playwright/test": "^1.58.0",

    // Unit Testing
    "@testing-library/jest-dom": "^6.9.1",
    "@testing-library/react": "^16.3.1",
    "@testing-library/user-event": "^14.6.1",
    "vitest": "^4.0.18",
    "@vitest/coverage-v8": "^4.0.18",

    // Type Definitions
    "@types/dompurify": "^3.0.5",
    "@types/jest-axe": "^3.5.9",
    "@types/node": "^20.11.5",
    "@types/react": "^18.2.48",
    "@types/react-dom": "^18.2.18",

    // Build Tools
    "@vitejs/plugin-react": "^4.2.1",
    "vite": "^7.3.1",

    // CSS Processing
    "autoprefixer": "^10.4.17",
    "postcss": "^8.4.33",
    "tailwindcss": "^3.4.1",

    // Linting
    "eslint": "^9.0.0",
    "eslint-plugin-jsx-a11y": "^6.10.2",
    "eslint-plugin-react-hooks": "^7.0.1",
    "eslint-plugin-react-refresh": "^0.4.16",

    // Other
    "globals": "^15.0.0",
    "jest-axe": "^9.0.0",
    "jsdom": "^27.4.0",
    "linkinator": "^7.5.3",
    "sharp": "^0.34.5",
    "terser": "^5.46.0",
    "typescript": "^5.3.3",
    "typescript-eslint": "^8.0.0"
  }
}
```

---

## Appendix B: File Paths Reference

### Critical Configuration Files

```
Backend:
├── /opt/lsc/backend/pyproject.toml ............ Python dependencies
├── /opt/lsc/backend/app/ ...................... Application code
└── /opt/lsc/backend/tests/ .................... Test suite

Frontend:
├── /opt/lsc/frontend/package.json ............. Node dependencies
├── /opt/lsc/frontend/package-lock.json ........ Locked versions
├── /opt/lsc/frontend/vite.config.ts ........... Build configuration
├── /opt/lsc/frontend/src/ ..................... Source code
└── /opt/lsc/frontend/dist/ .................... Build output

I18n Files:
├── /opt/lsc/frontend/src/i18n/translations.ts . Translation loader
├── /opt/lsc/frontend/src/i18n/I18nContext.tsx . Context provider
└── /opt/lsc/frontend/src/i18n/translations/ ... JSON language files
    ├── en.json (52 KB)
    ├── es.json (17 KB)
    ├── fr.json (17 KB)
    ├── de.json (2 KB)
    ├── zh.json (1.9 KB)
    ├── ar.json (2.3 KB)
    └── ru.json (2.5 KB)
```

---

## Appendix C: Quick Reference Commands

### Security Scanning

```bash
# Python vulnerability scan
cd /opt/lsc/backend
pip-audit --desc

# Node vulnerability scan
cd /opt/lsc/frontend
npm audit

# Check outdated packages
pip list --outdated
npm outdated
```

### Dependency Analysis

```bash
# Backend: Find unused imports
cd /opt/lsc/backend
for pkg in anthropic rapidfuzz pymarc; do
  echo "=== $pkg ==="
  grep -r "import $pkg\|from $pkg" app/ --include="*.py" | wc -l
done

# Frontend: Find unused imports
cd /opt/lsc/frontend
for pkg in tailwind-merge clsx recharts; do
  echo "=== $pkg ==="
  grep -r "from ['\"]$pkg['\"]" src/ --include="*.ts*" | wc -l
done
```

### Bundle Analysis

```bash
# Build and analyze
cd /opt/lsc/frontend
npm run build

# List bundles by size
ls -lh dist/assets/*.js | sort -k5 -h

# Total size
du -sh dist/

# Largest files
find dist/assets -name "*.js" -exec du -h {} + | sort -h | tail -20
```

---

## Conclusion

This comprehensive audit identified **6 security vulnerabilities** (4 HIGH severity), **2 unused dependencies**, and significant **bundle size optimization opportunities** (40%+ reduction potential).

### Immediate Actions Required (Week 1):
1. ✅ Update python-multipart to 0.0.22 (CVE fix)
2. ✅ Upgrade setuptools to 78.1.1+ (CVE fix)
3. ✅ Upgrade wheel to 0.46.2+ (CVE fix)
4. ✅ Remove anthropic package (unused)
5. ✅ Remove tailwind-merge package (unused)

### High-ROI Optimizations (Week 2-3):
1. 🎯 Implement i18n lazy loading (3.5 MB savings)
2. 🎯 Split staff pages code (1.5 MB savings)
3. 🎯 Update minor versions (security + features)

### Expected Outcomes:
- **Security:** 0 HIGH severity vulnerabilities
- **Performance:** 40%+ faster initial page load
- **Bundle Size:** 9.4 MB → 5.0 MB (47% reduction)
- **User Experience:** Significantly improved, especially on mobile/slow connections
- **Maintenance:** Cleaner dependency tree, easier updates

---

**Report Generated:** 2026-02-08
**Next Review:** 2026-05-08 (Quarterly)
**Owner:** DevOps/Infrastructure Team
**Stakeholders:** Engineering, Security, Product
