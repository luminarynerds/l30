# LSC Dependency Audit Report
**Date**: February 20, 2026
**Audit Type**: Comprehensive Dependency Health Assessment
**Status**: FINDINGS IDENTIFIED - ACTION REQUIRED

---

## Executive Summary

The LSC project is a monorepo with Node.js frontend and Python backend dependencies. This audit identified:
- **18 Frontend Vulnerabilities** (1 moderate, 17 high)
- **12 Backend Vulnerabilities** (build tools & crypto libraries)
- **23+ Frontend Packages** with outdated versions
- **2 Critical Peer Dependency Conflicts**
- **Deprecated build-time dependencies**

**Overall Risk Level**: 🔴 **MEDIUM-HIGH**

---

## 1. FRONTEND (Node.js) DEPENDENCY ANALYSIS

### 1.1 Security Vulnerabilities (18 found)

#### **CRITICAL PATH VULNERABILITIES**

| Package | Severity | CVE/Issue | Current | Fix Version | Impact |
|---------|----------|-----------|---------|-------------|--------|
| **minimatch** | HIGH | GHSA-3ppc-4f35-3m26 (ReDoS) | 3.0.8 | 10.2.1 | Affects: glob, eslint, linkinator, rimraf |
| **ajv** | MODERATE | GHSA-2g4f-4pwh-qvx6 (ReDoS) | <8.18.0 | 8.18.0+ | Affects: eslint, typescript-eslint |
| **glob** | HIGH | Multiple CVEs | 7.2.3, 10.5.0 | 9.0.0+ | Security vulns, memory leaks in rimraf |
| **rimraf** | HIGH | Indirectly vulnerable | 3.0.2 | 4.0.0+ | Old version not supported |

#### **Dependency Chain Issues**

```
eslint (9.39.2, wants 10.0.0)
  ├── @eslint/eslintrc@*
  │   ├── ajv <8.18.0 ❌
  │   └── minimatch <10.2.1 ❌
  ├── @eslint/config-array@<=0.22.0
  │   └── minimatch <10.2.1 ❌
  └── glob (vulnerable versions)

@storybook/react-vite (8.6.14)
  └── @joshwooding/vite-plugin-react-docgen-typescript
      └── glob (vulnerable) → rimraf (vulnerable)

@lhci/cli (0.15.1)
  └── chrome-launcher
      └── rimraf@3.0.2 ❌
```

### 1.2 Outdated Frontend Dependencies (23 packages)

#### **Major Version Updates Available (Breaking Changes)**

| Package | Current | Latest | Major | Recommendation | Timeline |
|---------|---------|--------|-------|---|---|
| **react** | 18.3.1 | 19.2.4 | ↑1 | Deferred (major testing) | Q2 2026 |
| **react-dom** | 18.3.1 | 19.2.4 | ↑1 | Deferred (major testing) | Q2 2026 |
| **react-router-dom** | 6.30.3 | 7.13.0 | ↑1 | Deferred (breaking changes) | Q2 2026 |
| **tailwindcss** | 3.4.19 | 4.2.0 | ↑1 | Consider for next sprint | Q1 2026 |
| **storybook** | 8.6.14 | 10.2.10 | ↑2 | Plan for Q2 (major refactor) | Q2 2026 |

#### **Minor/Patch Updates Available**

| Package | Current | Wanted | Latest | Priority |
|---------|---------|--------|--------|----------|
| eslint | 9.39.2 | 9.39.3 | 10.0.0 | **CRITICAL** - Breaking change, must resolve ajv first |
| @types/node | 20.19.33 | 20.19.33 | 25.3.0 | Medium - Deferred with React upgrade |
| @types/react | 18.3.28 | 18.3.28 | 19.2.14 | Deferred - depends on React 19 |
| date-fns | 3.6.0 | 3.6.0 | 4.1.0 | Medium - Consider for next sprint |
| focus-trap-react | 10.3.1 | 10.3.1 | 12.0.0 | Low |
| lucide-react | 0.453.0 | 0.453.0 | 0.575.0 | Low |
| globals | 15.15.0 | 15.15.0 | 17.3.0 | Low |

### 1.3 Peer Dependency Issues

#### **ISSUE #1: Storybook - Vite Version Conflict** 🔴 CRITICAL

```
ERROR: @storybook/react-vite@8.6.14
  peer vite@"^4.0.0 || ^5.0.0 || ^6.0.0"
  but installed: vite@6.4.1 ✗
```

**Status**: Working with `--legacy-peer-deps` flag
**Solution**:
- Option A: Upgrade @storybook/react-vite to 8.6.17 or later
- Option B: Lock vite to 5.x or 6.x explicitly
- **Recommended**: Update Storybook to 8.6.17+, test thoroughly

#### **ISSUE #2: Multiple Transitive Dependencies**

Several dev tools depend on outdated versions:
- `linkinator` → old glob/rimraf
- `@lhci/cli` → old chrome-launcher → old rimraf
- `@joshwooding/vite-plugin-react-docgen-typescript` (deprecated?) → old glob

### 1.4 Deprecated/Unmaintained Packages

| Package | Issue | Alternative | Status |
|---------|-------|-------------|--------|
| **rimraf@3.0.2** | EOL, use v4+ | rimraf@5.0.10 | Replace in update chain |
| **glob@7.2.3** | Unsupported | Use glob@10+ or Node.js native globSync | Update via dependencies |
| **inflight@1.0.6** | Memory leak, unmaintained | lru-cache | Replace in rimraf deps |
| **@storybook/react-vite** | May need evaluation | Consider upgrade to 8.6.17+ | Monitor |

### 1.5 Frontend Recommendations

#### **PHASE 1: IMMEDIATE (This week)**
- [ ] Resolve eslint vulnerability:
  - Update ajv to >=8.18.0
  - Update minimatch to >=10.2.1
  - Test eslint 9.39.3
  - Consider eslint 10.0.0 after proper testing

- [ ] Update Storybook addons:
  - @storybook/addon-a11y: 8.6.14 → 8.6.17
  - @storybook/addon-links: 8.6.14 → 8.6.17
  - @storybook/react: 8.6.14 → 8.6.17
  - storybook: 8.6.15 → 8.6.17

- [ ] Update dev tools:
  - happy-dom: 20.6.1 → 20.6.3
  - rollup-plugin-visualizer: 6.0.5 → 6.0.8

#### **PHASE 2: NEXT SPRINT (1-2 weeks)**
- [ ] Upgrade TypeScript ecosystem:
  - @types/node: 20.x → 25.x
  - typescript-eslint: 8.54.0 → 8.56.0

- [ ] Consider minor version updates:
  - tailwindcss: 3.4.19 → 4.2.0 (major, requires testing)
  - date-fns: 3.6.0 → 4.1.0 (major)
  - lucide-react: 0.453.0 → 0.575.0

#### **PHASE 3: FUTURE PLANNING (Q2 2026)**
- [ ] Plan React 19 migration:
  - Impact assessment needed
  - Test with React 19 in separate branch
  - Update all React-related packages
  - Timeline: 4-6 weeks

- [ ] Evaluate Storybook 10.x:
  - Check breaking changes
  - Plan for Q2 2026

---

## 2. BACKEND (Python) DEPENDENCY ANALYSIS

### 2.1 Security Vulnerabilities (12 identified)

#### **CRITICAL - Build Tools**

| Package | Version | CVE/PYSEC | Current | Required | Status |
|---------|---------|-----------|---------|----------|--------|
| **pip** | 24.0 | CVE-2025-8869 | 24.0 | 25.3+ | ❌ UNPATCHED |
| **pip** | 24.0 | CVE-2026-1703 | 24.0 | 26.0+ | ❌ UNPATCHED |
| **setuptools** | 68.1.2 | PYSEC-2025-49 | 68.1.2 | 78.1.1+ | ❌ UNPATCHED |
| **setuptools** | 68.1.2 | CVE-2024-6345 | 68.1.2 | 70.0.0+ | ❌ UNPATCHED |
| **wheel** | 0.42.0 | CVE-2026-24049 | 0.42.0 | 0.46.2+ | ❌ UNPATCHED |

**Impact**: Path traversal, RCE during package building
**Severity**: 🔴 CRITICAL - Affects build pipeline security

#### **HIGH - Cryptography Libraries**

| Package | Version | CVE/PYSEC | Current | Required | Status |
|---------|---------|-----------|---------|----------|--------|
| **cryptography** | 41.0.7 | CVE-2026-26007 | 41.0.7 | 46.0.5+ | ❌ UNPATCHED |
| **cryptography** | 41.0.7 | GHSA-h4gh-qq45-vh27 | 41.0.7 | 43.0.1+ | ❌ UNPATCHED |
| **cryptography** | 41.0.7 | CVE-2024-0727 | 41.0.7 | 42.0.2+ | ❌ UNPATCHED |
| **cryptography** | 41.0.7 | CVE-2023-50782 | 41.0.7 | 42.0.0+ | ❌ UNPATCHED |
| **cryptography** | 41.0.7 | PYSEC-2024-225 | 41.0.7 | 42.0.4+ | ❌ UNPATCHED |

**pyproject.toml Status**: ✓ Already specifies cryptography>=46.0.5 (GOOD)
**System Status**: ❌ System package at 41.0.7 (cannot be uninstalled by pip)

#### **MEDIUM - Image Processing**

| Package | Version | CVE | Current | Required |
|---------|---------|-----|---------|----------|
| **pillow** | 12.1.1 | CVE-2026-25990 | 12.1.1 | ✓ PATCHED |

**Status**: ✓ Already at patched version (good)

### 2.2 Backend Dependency Analysis

#### **Current State (from pyproject.toml)**

✓ **GOOD NEWS**: The pyproject.toml file already includes many security fixes:
- cryptography>=46.0.5 (fixed ECDH/ECDSA vulnerabilities)
- pillow>=12.1.1 (fixed PSD processing out-of-bounds)
- twisted>=24.7.0 (fixed XSS and info disclosure)
- python-multipart>=0.0.22 (fixed path traversal)

#### **Outstanding Issues**

1. **Build Tool Vulnerabilities**: pip, setuptools, wheel not specified in pyproject.toml
   - These are system packages and should be updated in CI/CD
   - Add explicit version requirements to [build-system] section

2. **Cryptography Version Conflict**:
   - pyproject.toml requires >=46.0.5 ✓
   - But system has 41.0.7 (can't be uninstalled)
   - **Impact**: Runtime vulnerability exposure
   - **Solution**: Use virtual environment, update system packages

3. **Transitive Dependencies**:
   - email-validator: listed as removed (transitive of pydantic[email]) ✓
   - urllib3: listed as removed (transitive of httpx) ✓
   - requests: listed as removed (explicitly using httpx) ✓
   - **Status**: GOOD - unnecessary deps already cleaned

### 2.3 Backend Deprecation Review

| Package | Status | Alternative | Action |
|---------|--------|-------------|--------|
| **bcrypt** | Pinned 4.0.1 | Keep pinned (passlib 1.7.x incompatible with 4.1+) | REQUIRED - Document reason |
| **anthropic** | Removed | httpx (now used) | ✓ Already removed |
| **passlib** | v1.7.4 | OK for compatibility | Monitor for updates |

### 2.4 Backend Recommendations

#### **IMMEDIATE - Update Build System**
Priority: 🔴 CRITICAL

```bash
# Update in CI/CD pipeline and dev setup
pip install --upgrade "pip>=26.0" "setuptools>=78.1.1" "wheel>=0.46.2"
```

Add to `pyproject.toml` [build-system]:
```python
[build-system]
requires = [
    "hatchling",
    "pip>=26.0",        # Fix CVE-2025-8869, CVE-2026-1703
    "setuptools>=78.1.1",  # Fix PYSEC-2025-49, CVE-2024-6345
    "wheel>=0.46.2",    # Fix CVE-2026-24049
]
build-backend = "hatchling.build"
```

#### **NEXT - Setup Proper Virtual Environment**
Priority: 🟡 HIGH

```bash
# Current issue: system cryptography can't be uninstalled
python -m venv venv_lsc
source venv_lsc/bin/activate
pip install --upgrade pip setuptools wheel
pip install -e ./backend
```

#### **MONITOR - Existing Good Practices**
✓ No changes needed - these are already correct:
- cryptography>=46.0.5
- pillow>=12.1.1
- twisted>=24.7.0
- python-multipart>=0.0.22
- pydantic>=2.5.3

---

## 3. MONOREPO CONSISTENCY ANALYSIS

### 3.1 Lockfile Status

**Root Level**:
- ✓ package-lock.json (exists)
- ✓ Hatchling build system (no requirements.txt lock)

**Frontend**:
- ✓ package-lock.json (exists)
- ✓ Current lock includes 971 packages

**Backend**:
- ⚠️ NO lock file detected
- **ISSUE**: No pip requirements.lock or poetry.lock
- **Impact**: Reproducibility issues, transitive dependency drift

**RECOMMENDATION**:
- Generate pip requirements.lock for backend:
  ```bash
  pip install pip-tools
  pip-compile backend/pyproject.toml -o backend/requirements-lock.txt
  ```

### 3.2 Version Consistency Issues

| Item | Status | Details |
|------|--------|---------|
| Monorepo root package.json | ⚠️ MINIMAL | Only husky listed (missing, needs npm install) |
| Frontend package.json | ✓ GOOD | Properly maintained |
| Backend pyproject.toml | ✓ GOOD | Well-documented, security-focused |
| Python version requirement | ✓ GOOD | >=3.11 specified |
| Node version | ⚠️ NO CONSTRAINT | Add .nvmrc or engines field |

**ACTIONS**:
- [ ] Add Node.js version constraint to package.json
- [ ] Generate Python requirements.lock
- [ ] Fix missing husky installation in root

---

## 4. PEER DEPENDENCY WARNINGS

### 4.1 Current Warnings

1. **Storybook/Vite**: Resolved with `--legacy-peer-deps`
2. **@storybook/addon-essentials**: Depends on vulnerable glob (via dependencies)
3. **Testing libraries**: All compatible, no warnings

### 4.2 Deprecated Patterns Found

- Using `--legacy-peer-deps` in npm install (non-ideal)
- Old glob/rimraf versions in dev dependency chains
- @storybook/addon-essentials@8.6.14 has transitive deps issues

---

## 5. ACTIONABLE UPGRADE PATH

### **CRITICAL (Must do before next release)**

| # | Task | Estimated Impact | Timeline |
|---|------|------------------|----------|
| 1 | Update build tools (pip, setuptools, wheel) | Security fix | TODAY |
| 2 | Fix eslint vulnerabilities (ajv, minimatch) | Security fix | THIS WEEK |
| 3 | Update Storybook to 8.6.17+ | Resolve peer deps | THIS WEEK |
| 4 | Generate Python requirements.lock | Reproducibility | THIS WEEK |
| 5 | Setup proper Python venv (not system packages) | Stability | NEXT WEEK |

### **HIGH (Next sprint)**

| # | Task | Impact | Timeline |
|---|------|--------|----------|
| 6 | Update TypeScript ecosystem (types/node, typescript-eslint) | Quality | 1-2 weeks |
| 7 | Evaluate date-fns 4.x and tailwindcss 4.x | Features | 2-3 weeks |
| 8 | Add .nvmrc and engines to package.json | Consistency | 1 week |
| 9 | Document bcrypt pinning reason | Maintainability | 1 week |

### **FUTURE (Q2 2026 planning)**

| # | Task | Impact | Timeline |
|---|------|--------|----------|
| 10 | React 19 migration assessment | Major update | Q2 2026 |
| 11 | Storybook 10.x evaluation | Major update | Q2 2026 |
| 12 | react-router-dom 7.x migration | Major update | Q2 2026 |

---

## 6. SECURITY POSTURE

### Current State:
- **Frontend**: 18 vulnerabilities (mostly in dev/test tools)
- **Backend**: 12 vulnerabilities (mostly in build system)
- **Production Impact**: LOW (most vulns in build tools)
- **Development Impact**: MEDIUM (security tools affected)

### Risk Summary:
- 🟢 **Application Code**: No direct vulnerable dependency usage
- 🟡 **Build/Test Tools**: MODERATE vulnerabilities (eslint, rimraf, glob)
- 🔴 **Build System**: CRITICAL vulnerabilities (pip, setuptools, wheel)
- 🟡 **System Integration**: MEDIUM risk (cryptography version mismatch)

---

## 7. AUDIT CHECKLIST

- [x] Identified packages with major version updates available
- [x] Identified packages with security vulnerabilities
- [x] Identified deprecated packages needing replacement
- [x] Checked packages with no recent maintenance (rimraf, glob, inflight)
- [x] Identified packages with better modern alternatives
- [x] Analyzed version conflicts (Vite/Storybook peer deps)
- [x] Documented peer dependency warnings
- [x] Checked for missing lockfile entries (Python)
- [x] Identified inconsistent package versions (build tools)
- [x] Created upgrade path for each issue

---

## 8. NEXT STEPS

1. **Immediately** (Today):
   - Review and approve critical security updates
   - Schedule testing for eslint/minimatch updates
   - Plan cryptography update strategy

2. **This Week**:
   - Implement CRITICAL phase updates
   - Run full test suite with updated dependencies
   - Update documentation

3. **Next Week**:
   - Implement HIGH phase updates
   - Setup proper Python venv in CI/CD
   - Generate requirements lock file

4. **Q1 Ongoing**:
   - Monitor for new CVEs
   - Evaluate React/Storybook upgrade path
   - Update package documentation

---

**Report Generated**: 2026-02-20 14:15 UTC
**Audit Scope**: LSC Monorepo (frontend + backend)
**Auditor**: Claude Code v1
**Status**: READY FOR REVIEW
