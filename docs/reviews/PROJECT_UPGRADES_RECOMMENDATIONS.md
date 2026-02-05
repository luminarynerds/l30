# Project Review: 5 High-Impact Upgrades

This review proposes five upgrades that would materially improve delivery confidence, runtime quality, and long-term maintainability.

## 1) Replace API placeholder logic with domain-complete implementations

**What to upgrade**
- Eliminate `# TODO: Implement based on domain logic` placeholder code in production API modules.

**Why this matters**
- The backend currently contains placeholder markers in active API routes (for example in `releases.py`, `homebound_applications.py`, `inventory.py`, and `staff_lost_damaged.py`). These endpoints should be promoted from scaffolded behavior to full domain implementation before broad feature expansion.

**Suggested first step**
- Create a tracked backlog for each TODO cluster by module and implement them incrementally with endpoint-level tests.

---

## 2) Raise backend quality gates from baseline coverage to risk-based thresholds

**What to upgrade**
- Increase minimum backend coverage gate above the current global `--cov-fail-under=70` and add stricter thresholds for high-risk domains (auth, privacy, payment/fine workflows).

**Why this matters**
- A single global 70% threshold is a reasonable starting point but does not reflect differing risk profiles across modules.

**Suggested first step**
- Move to a two-tier model: global threshold (e.g., 80–85%) plus mandatory thresholds for selected critical packages.

---

## 3) Make CI test failures blocking for frontend build validation

**What to upgrade**
- Remove `|| true` from frontend test execution in CI so failing tests correctly fail the workflow.

**Why this matters**
- The current workflow can report a successful build even when tests fail, which weakens merge confidence.

**Suggested first step**
- Update `frontend-build.yml` to fail on test failure and optionally split build-only and test-only jobs for clearer status reporting.

---

## 4) Standardize Node.js versions across docs and all workflows ✅ COMPLETED

**What was upgraded**
- Aligned Node version policy across all developer documentation and GitHub Actions workflows.

**What was done**
- ✅ Updated `.github/workflows/accessibility.yml` from Node 18 to Node 20
- ✅ Updated `docs/ACCESSIBILITY_CI_CD.md` to reference Node 20+
- ✅ Added "Supported Versions" section to `README.md`
- ✅ Added comprehensive "Supported Versions" section to `docs/development/setup.md`
- ✅ Added "Supported Versions" section to `docs/guides/getting-started.md`
- ✅ Added prerequisites section to `docs/development/CONTRIBUTING.md`
- ✅ All CI workflows now consistently use Node 20

**Status**
- All workflows verified to use Node 20
- All documentation now consistently specifies Node.js 20+ as required
- Node.js 18 and earlier explicitly marked as not supported

---

## 5) Consolidate top-level operational reports into a structured docs index

**What to upgrade**
- Move one-off root-level status/report markdown files into categorized documentation sections and enforce an owner + freshness policy.

**Why this matters**
- The repository root currently contains many operational reports and summaries. Consolidating these into an opinionated index will improve discoverability and reduce stale guidance.

**Suggested first step**
- Define document lifecycle metadata (`owner`, `last-reviewed`, `status`) and enforce it via a lightweight docs lint check.
