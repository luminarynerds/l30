# LSC Dependency Upgrade Implementation Guide

**Date**: February 20, 2026
**Purpose**: Step-by-step guide for implementing dependency upgrades
**Owner**: DevOps/Development Team

---

## PHASE 1: CRITICAL SECURITY UPDATES (Week 1)

### 1.1 Frontend: Fix ESLint Vulnerabilities

#### Problem
```
eslint 9.39.2 has vulnerable transitive dependencies:
  - ajv <8.18.0 (ReDoS vulnerability)
  - minimatch <10.2.1 (ReDoS vulnerability)
  - glob with multiple CVEs
```

#### Solution Steps

**Step 1: Update package.json**
```json
{
  "devDependencies": {
    "eslint": "^9.39.3",  // or ^10.0.0 after testing
    "typescript-eslint": "^8.56.0",  // includes patched ajv/minimatch
    // Rest unchanged
  }
}
```

**Step 2: Clean and reinstall**
```bash
cd /home/user/lsc/frontend
rm -rf node_modules package-lock.json
npm install --no-legacy-peer-deps 2>&1
```

**Step 3: Verify vulnerabilities fixed**
```bash
npm audit
# Expected: 0 vulnerabilities (or only in Storybook deps)
```

**Step 4: Run type check and lint**
```bash
npm run typecheck
npm run lint
# Fix any new eslint warnings
```

**Step 5: Run tests**
```bash
npm run test -- --run
npm run test:e2e
```

**Expected Outcome**:
- All eslint vulnerabilities resolved
- Tests passing
- Potential Storybook peer dep warning (handled separately)

---

### 1.2 Frontend: Update Storybook to 8.6.17

#### Problem
```
Storybook 8.6.14 has:
  1. Vulnerable transitive deps (glob, rimraf)
  2. Peer dependency warning with vite@6.4.1
  3. Outdated addon versions
```

#### Solution Steps

**Step 1: Update Storybook packages**
```json
{
  "devDependencies": {
    "@storybook/react": "^8.6.17",
    "@storybook/react-vite": "^8.6.17",
    "@storybook/addon-a11y": "^8.6.17",
    "@storybook/addon-essentials": "^8.6.17",
    "@storybook/addon-interactions": "^8.6.17",
    "@storybook/addon-links": "^8.6.17",
    "storybook": "^8.6.17"
  }
}
```

**Step 2: Install updates**
```bash
cd /home/user/lsc/frontend
npm install
```

**Step 3: Verify Storybook works**
```bash
npm run storybook
# Visit http://localhost:6006
# Check all stories render correctly
# Check accessibility addon works
```

**Step 4: Run full test suite**
```bash
npm run test -- --run
npm run test:e2e
npm run test:a11y
```

---

### 1.3 Backend: Update Build Tools

#### Problem
```
System pip, setuptools, wheel have critical vulnerabilities:
  - pip 24.0: CVE-2025-8869, CVE-2026-1703 (path traversal)
  - setuptools 68.1.2: PYSEC-2025-49, CVE-2024-6345 (RCE)
  - wheel 0.42.0: CVE-2026-24049 (file permission issues)
```

#### Solution Steps

**Step 1: Update build tool requirements in pyproject.toml**

```python
[build-system]
requires = [
    "hatchling",
    "pip>=26.0",        # Security: Fix CVE-2025-8869, CVE-2026-1703
    "setuptools>=78.1.1",  # Security: Fix PYSEC-2025-49, CVE-2024-6345
    "wheel>=0.46.2",    # Security: Fix CVE-2026-24049
]
build-backend = "hatchling.build"
```

**Step 2: Update system packages**
```bash
python -m pip install --upgrade pip setuptools wheel

# Verify versions
python -m pip show pip setuptools wheel | grep "Name\|Version"
# Expected:
# pip >= 26.0
# setuptools >= 78.1.1
# wheel >= 0.46.2
```

**Step 3: Test backend build**
```bash
cd /home/user/lsc
python -m pip install -e ./backend[dev]
```

**Step 4: Run backend tests**
```bash
cd /home/user/lsc/backend
pytest tests/ -v --cov=app
# All tests should pass with coverage >=85%
```

**Step 5: Verify security audit**
```bash
pip-audit
# Expected: 0 vulnerabilities in runtime deps
```

---

### 1.4 Setup Proper Python Virtual Environment

#### Problem
```
Currently using system Python with conflicting package versions:
  - System cryptography@41.0.7 vs requirement cryptography@46.0.5+
  - Cannot uninstall system packages
  - Leads to reproducibility issues
```

#### Solution Steps

**Step 1: Create fresh virtual environment**
```bash
cd /home/user/lsc
python3.11 -m venv venv_lsc
source venv_lsc/bin/activate

# Verify Python version
python --version  # Should be 3.11.x
```

**Step 2: Upgrade pip in venv**
```bash
python -m pip install --upgrade pip setuptools wheel
```

**Step 3: Install backend dependencies**
```bash
pip install -e ./backend[dev]

# Verify cryptography version
pip show cryptography | grep Version
# Should be >= 46.0.5
```

**Step 4: Verify all packages**
```bash
pip-audit
# Should show 0 vulnerabilities
```

**Step 5: Update CI/CD**

Add to `.github/workflows/` files:
```yaml
- name: Setup Python environment
  uses: actions/setup-python@v4
  with:
    python-version: '3.11'
    cache: 'pip'

- name: Upgrade build tools
  run: |
    python -m pip install --upgrade pip setuptools wheel
    pip install -e ./backend[dev]
```

---

## PHASE 2: SECONDARY UPDATES (Week 2-3)

### 2.1 Add Python Requirements Lock File

#### Why
```
Current issue: No reproducible Python builds
- transitive dependencies can drift
- Different environments get different versions
- Security patches not tracked automatically
```

#### Solution

**Step 1: Install pip-tools**
```bash
pip install pip-tools
```

**Step 2: Generate lock file**
```bash
cd /home/user/lsc/backend
pip-compile pyproject.toml -o requirements-lock.txt
pip-compile --extra dev pyproject.toml -o requirements-dev-lock.txt
```

**Step 3: Commit lock files**
```bash
git add requirements-lock.txt requirements-dev-lock.txt
git commit -m "Add Python requirements lock files for reproducible builds"
```

**Step 4: Update CI/CD to use lock file**
```yaml
- name: Install dependencies
  run: |
    pip install -r backend/requirements-dev-lock.txt
```

**Step 5: Document update process**

Create `DEPENDENCY_MAINTENANCE.md`:
```markdown
# Updating Python Dependencies

## Regular updates
```bash
cd backend
pip-compile --upgrade pyproject.toml -o requirements-lock.txt
pip-compile --upgrade --extra dev pyproject.toml -o requirements-dev-lock.txt
```

## After changing pyproject.toml
```bash
pip-compile pyproject.toml -o requirements-lock.txt
```
```

---

### 2.2 Add Node.js Version Constraint

#### Why
```
Currently no Node.js version specified
- Different developers may use different versions
- CI/CD may use unexpected versions
- Storybook and other tools may have version requirements
```

#### Solution

**Step 1: Create .nvmrc**
```bash
echo "18.17.0" > /home/user/lsc/.nvmrc
```

**Step 2: Add to package.json**
```json
{
  "name": "lsc",
  "engines": {
    "node": ">=18.17.0",
    "npm": ">=9.6.0"
  }
}
```

**Step 3: Update CI/CD**
```yaml
- name: Setup Node.js
  uses: actions/setup-node@v4
  with:
    node-version-file: '.nvmrc'
    cache: 'npm'
```

**Step 4: Update developer docs**
```markdown
## Development Setup

### Prerequisites
- Node.js 18.17.0+ (use `nvm use` to switch)
- Python 3.11+
- Docker (for database)

### Quick Start
```bash
nvm install
npm ci
cd frontend && npm ci && cd ..
python -m venv venv_lsc
source venv_lsc/bin/activate
pip install -e ./backend[dev]
```
```

---

### 2.3 Update TypeScript Ecosystem

#### Changes

**Step 1: Update package.json**
```json
{
  "devDependencies": {
    "@types/node": "^25.3.0",
    "typescript-eslint": "^8.56.0",
    "@types/react": "^18.3.28",  // Wait for React 19 to update this
    "@types/react-dom": "^18.2.18"
  }
}
```

**Step 2: Install and test**
```bash
npm install
npm run typecheck
npm run lint
npm run test -- --run
```

**Step 3: Fix any new type errors**
```bash
# Review npm run typecheck output
# Fix type errors in codebase
```

---

## PHASE 3: FUTURE PLANNING (Q2 2026)

### 3.1 React 19 Migration Assessment

#### Pre-work
- [ ] Create feature branch: `feature/react-19-assessment`
- [ ] Document current React usage patterns
- [ ] Identify components that may be affected
- [ ] Review React 19 breaking changes

#### Testing Strategy
```bash
# Install React 19 prerelease
npm install react@19.0.0-rc-00
npm install react-dom@19.0.0-rc-00

# Run test suite
npm run test -- --run
npm run test:e2e

# Check for errors in browser console
npm run dev
```

#### Timeline: 4-6 weeks after Storybook 10.x compatibility

---

### 3.2 Storybook 10.x Migration Planning

#### Assessment
```
Storybook 10.x changes:
- Updated addon API
- New component story format (CSF3)
- Breaking changes in plugin system
```

#### Preparation Steps
1. Review Storybook 10.x migration guide
2. Assess custom addons/plugins
3. Create test environment
4. Schedule work for Q2 2026
5. Plan 2-3 week migration

---

## PHASE 4: ONGOING MAINTENANCE

### 4.1 Dependency Update Schedule

**Weekly**:
- [ ] Run `npm outdated` for frontend
- [ ] Run `pip list --outdated` for backend
- [ ] Check security advisories (npm audit, pip-audit)

**Monthly**:
- [ ] Review and update patch/minor versions
- [ ] Regenerate Python lock files
- [ ] Document any deprecation notices

**Quarterly**:
- [ ] Evaluate major version updates
- [ ] Plan breaking change migrations
- [ ] Review deprecation timeline

### 4.2 Commands Reference

**Frontend**:
```bash
# Check for updates
npm outdated

# Security audit
npm audit

# Fix automatically
npm audit fix
npm audit fix --force  # for breaking changes

# Update specific package
npm update @package/name

# Install latest version
npm install @package/name@latest
```

**Backend**:
```bash
# Check for updates
pip list --outdated

# Security audit
pip-audit

# Update specific package
pip install --upgrade package-name

# Update from pyproject.toml
pip-compile --upgrade pyproject.toml -o requirements-lock.txt
pip install -r requirements-lock.txt
```

---

## ROLLBACK PROCEDURES

### If Updates Break Tests

**Frontend**:
```bash
cd frontend
git checkout package-lock.json
npm ci
npm run test -- --run
```

**Backend**:
```bash
git checkout backend/pyproject.toml
pip install -e ./backend[dev]
pytest tests/ -v
```

### Emergency Rollback
```bash
git revert <commit-hash>
git push
```

---

## SIGN-OFF CHECKLIST

After completing each phase:

- [ ] All tests passing (unit, integration, e2e)
- [ ] No new vulnerabilities introduced
- [ ] Type checking passes (`npm run typecheck`)
- [ ] Linting passes (`npm run lint`)
- [ ] Build succeeds (`npm run build`)
- [ ] Code coverage maintained (>=85%)
- [ ] Documentation updated
- [ ] Dependency changes committed
- [ ] PR reviewed and approved

---

## CONTACT & ESCALATION

**For Issues**:
1. Check existing GitHub issues/PRs
2. Post in #development Slack channel
3. Create new GitHub issue if needed
4. Escalate to @maintainers if critical

**For Questions**:
- See DEPENDENCY_AUDIT_REPORT_2026-02-20.md
- Check this file for step-by-step instructions
- Review CI/CD logs for error details

---

**Document Version**: 1.0
**Last Updated**: 2026-02-20
**Next Review**: 2026-03-20
