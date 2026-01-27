# Dependency Audit Report

**Date:** 2026-01-27
**Project:** LSC Library System

---

## Executive Summary

This audit identified several security vulnerabilities, outdated packages, deprecated dependencies, and areas requiring attention for production safety.

| Category | Status | Count |
|----------|--------|-------|
| npm Vulnerabilities | Low | 4 |
| Python Vulnerabilities | Critical | 8 |
| Deprecated npm Packages | Warning | 7 |
| Outdated npm Packages | Info | 12 |
| Duplicate npm Packages | Warning | 3 |
| License Issues | Warning | 6 (MPL-2.0) |

---

## 1. Security Vulnerabilities

### 1.1 npm Vulnerabilities (4 Low)

| Package | Severity | Issue | Fix |
|---------|----------|-------|-----|
| `tmp` (<=0.2.3) | Low | Symbolic link arbitrary file write (GHSA-52f5-9888-hmc6) | Via `@lhci/cli` update |
| `external-editor` | Low | Depends on vulnerable `tmp` | Via `@lhci/cli` update |
| `inquirer` | Low | Depends on vulnerable `external-editor` | Via `@lhci/cli` update |
| `@lhci/cli` | Low | Depends on vulnerable packages | Major version update required |

**Recommendation:** These are dev-only dependencies. Run `npm audit fix --force` or accept the low risk for development tooling.

### 1.2 Python Vulnerabilities (8 across 4 packages)

| Package | Current | Vulnerability | Fix Version |
|---------|---------|---------------|-------------|
| `cryptography` | 41.0.7 | PYSEC-2024-225, CVE-2023-50782, CVE-2024-0727, GHSA-h4gh-qq45-vh27 | **>=43.0.1** |
| `pip` | 24.0 | CVE-2025-8869 | >=25.3 |
| `setuptools` | 68.1.2 | PYSEC-2025-49, CVE-2024-6345 | >=78.1.1 |
| `wheel` | 0.42.0 | CVE-2026-24049 | >=0.46.2 |

**CRITICAL:** Update `cryptography` in `pyproject.toml` from `>=42.0.4` to `>=43.0.1` immediately.

---

## 2. Outdated Packages

### 2.1 npm - Major Version Updates Available

| Package | Current | Latest | Notes |
|---------|---------|--------|-------|
| `react` | ^18.2.0 | 19.2.4 | Major version - significant migration effort |
| `react-dom` | ^18.2.0 | 19.2.4 | Should be updated with React |
| `react-router-dom` | ^6.21.3 | 7.13.0 | Major version - review changelog |
| `date-fns` | ^3.0.0 | 4.1.0 | Major version - API changes |
| `focus-trap-react` | ^10.3.1 | 11.0.6 | Major version update |
| `tailwind-merge` | ^2.2.0 | 3.4.0 | Major version update |

### 2.2 npm - Minor/Patch Updates Available

| Package | Current | Wanted | Notes |
|---------|---------|--------|-------|
| `@tanstack/react-query` | ^5.17.19 | 5.90.20 | Safe to update |
| `clsx` | ^2.1.0 | 2.1.1 | Safe to update |
| `lucide-react` | ^0.453.0 | 0.563.0 | Pre-1.0, review changelog |
| `react-hot-toast` | ^2.4.1 | 2.6.0 | Safe to update |
| `recharts` | ^3.6.0 | 3.7.0 | Safe to update |

### 2.3 Python - Updates Available (System Packages)

| Package | Current | Latest | Notes |
|---------|---------|--------|-------|
| `cryptography` | 41.0.7 | 46.0.3 | **SECURITY - Update immediately** |
| `packaging` | 24.0 | 26.0 | Build tool |
| `PyJWT` | 2.7.0 | 2.10.1 | Consider updating |

---

## 3. Deprecated Dependencies

### 3.1 npm Deprecated Packages

| Package | Deprecation Notice | Replacement |
|---------|-------------------|-------------|
| `rimraf@3.0.2` | Versions prior to v4 unsupported | Upgrade to rimraf@4+ |
| `rimraf@2.7.1` | Versions prior to v4 unsupported | Upgrade to rimraf@4+ |
| `inflight@1.0.6` | Memory leak, unsupported | Use `lru-cache` |
| `glob@7.2.3` | Versions prior to v9 unsupported | Upgrade to glob@9+ |
| `@humanwhocodes/object-schema@2.0.3` | Use @eslint/object-schema | Update ESLint |
| `@humanwhocodes/config-array@0.13.0` | Use @eslint/config-array | Update ESLint |
| `eslint@8.57.1` | Version no longer supported | Upgrade to ESLint 9 |

**Note:** Most deprecated packages are transitive dependencies of `@lhci/cli` and `eslint@8`.

### 3.2 Packages to Consider Replacing

| Package | Concern | Alternative |
|---------|---------|-------------|
| `python-jose` | Limited maintenance | Consider `joserfc` or `PyJWT` |
| `passlib` | Slow release cycle | Still functional but monitor |

---

## 4. Duplicate Dependencies

### 4.1 axe-core Duplicates

Three versions of `axe-core` are installed:

| Version | Used By |
|---------|---------|
| `4.11.1` | @axe-core/playwright, @axe-core/react, lighthouse, eslint-plugin-jsx-a11y |
| `4.9.1` | jest-axe |
| `3.5.6` | @types/jest-axe |

**Impact:** ~1.2MB bundle bloat in dev dependencies
**Recommendation:** Wait for `jest-axe` to update to axe-core 4.11.x

---

## 5. License Compatibility

### 5.1 License Distribution (npm)

| License | Count | Status |
|---------|-------|--------|
| MIT | 634 | OK |
| ISC | 60 | OK |
| Apache-2.0 | 42 | OK |
| BSD-2-Clause | 21 | OK |
| BSD-3-Clause | 13 | OK |
| **MPL-2.0** | **5** | **Review** |
| BlueOak-1.0.0 | 4 | OK |
| Other | 10 | OK |

### 5.2 MPL-2.0 Licensed Packages (Weak Copyleft)

| Package | Notes |
|---------|-------|
| `@axe-core/playwright` | Testing only |
| `@axe-core/react` | Testing only |
| `axe-core` | Testing only |
| `dompurify` | **Production** - dual licensed (MPL-2.0 OR Apache-2.0), use Apache-2.0 |

**Impact:** MPL-2.0 requires source disclosure only for modified files of the library itself.
**Recommendation:** Document license choice for `dompurify` (use Apache-2.0 option).

### 5.3 Python Licenses

All major Python dependencies use permissive licenses:
- FastAPI: MIT
- SQLAlchemy: MIT
- Pydantic: MIT
- cryptography: Apache-2.0 OR BSD-3-Clause

---

## 6. Version Pinning Recommendations

### 6.1 Dependencies Requiring Exact Pinning

**Already pinned (good):**
- `bcrypt==4.0.1` in pyproject.toml

**Should be pinned:**

| Package | Current | Recommendation | Reason |
|---------|---------|----------------|--------|
| `cryptography` | >=42.0.4 | `>=43.0.1,<44.0.0` | Security + stability |
| `react` | ^18.2.0 | `^18.2.0` | Keep until ready for React 19 |
| `react-dom` | ^18.2.0 | `^18.2.0` | Keep synced with react |

### 6.2 Range Specifiers Analysis

**Frontend (package.json):**
- Uses `^` (caret) for all dependencies - appropriate for npm
- Consider using exact versions for security-critical packages

**Backend (pyproject.toml):**
- Uses `>=` minimum version - appropriate for libraries
- Production deployments should use a lockfile (pip-compile, poetry.lock)

---

## 7. Recommended Actions

### Immediate (Security)

1. **Update cryptography** in `backend/pyproject.toml`:
   ```toml
   "cryptography>=43.0.1",
   ```

2. **Regenerate Python lockfile** (if using pip-tools or poetry):
   ```bash
   pip-compile --upgrade requirements.in
   ```

3. **Update build tools** in CI/CD environment:
   ```bash
   pip install --upgrade pip setuptools wheel
   ```

### Short-term (1-2 weeks)

4. **Update minor npm packages**:
   ```bash
   npm update @tanstack/react-query clsx react-hot-toast recharts tailwind-merge
   ```

5. **Review ESLint upgrade** to v9:
   - Update `@typescript-eslint/*` to v7+
   - Migrate ESLint config to flat config format

### Medium-term (1-2 months)

6. **Evaluate React 19 migration**:
   - Review breaking changes
   - Test with `npm install react@19 react-dom@19 --legacy-peer-deps`

7. **Evaluate date-fns 4.0** migration:
   - Review API changes
   - Update imports if needed

### Ongoing

8. **Set up automated dependency scanning**:
   - Add `npm audit` to CI pipeline
   - Add `pip-audit` to CI pipeline
   - Consider Dependabot or Renovate for automated PRs

---

## Appendix: Audit Commands Used

```bash
# npm security audit
npm audit --json

# npm outdated packages
npm outdated --json

# Python security audit
pip-audit

# Python outdated packages
pip list --outdated --format=json

# npm license check
npx license-checker --summary

# npm duplicate detection
npm ls --all | grep deduped
```

---

*Report generated by automated dependency audit*
