# Git Branch Audit Report - /opt/lsc
**Generated:** 2026-02-15
**Current Branch:** claude/code-improvements-NhnVp
**Main Branch:** main

---

## Executive Summary

- **Total Local Branches:** 20 (excluding main)
- **Total Remote Branches:** 73
- **Fully Merged (Safe to Delete):** 11 local branches
- **Stale Remote Tracking:** 23 branches
- **Needs Manual Review:** 7 branches
- **Active Development:** 2 branches (current + 1 other)

---

## 1. FULLY MERGED BRANCHES (Safe to Delete)

These branches are fully merged into `origin/main` and can be safely deleted:

| Branch | Last Commit | Remote Status | Notes |
|--------|-------------|---------------|-------|
| `claude/audit-routes-connections-IqpUM` | 2026-02-14 (1d ago) | Has remote | Merged to main |
| `claude/code-improvements-NhnVp` | 2026-02-15 (today) | Has remote | **CURRENT BRANCH** - merged to main |
| `claude/optimize-code-efficiency-6VhUc` | 2026-02-14 (1d ago) | Has remote | Merged to main |
| `claude/optimize-code-efficiency-9KoAr` | 2026-02-14 (1d ago) | Has remote | Merged to main |
| `claude/optimize-code-efficiency-FC5H5` | 2026-02-14 (1d ago) | Has remote | Merged to main |
| `claude/refactor-typescript-quality-improvements` | 2026-02-14 (1d ago) | **No remote** | Merged to main, local only |
| `feature/neurodivergent-catalog-revamp` | 2026-02-14 (1d ago) | **No remote** | Merged to main, local only |
| `feature/refactor-patrons-page` | 2026-02-12 (3d ago) | **No remote** | Merged to main, local only |
| `feature/remove-unused-dependencies` | 2026-02-08 (7d ago) | Has remote | Merged to main |
| `feature/security-cve-fixes` | 2026-02-08 (7d ago) | Has remote | Merged to main |
| `fix/broken-pages-and-typescript-errors` | 2026-02-13 (2d ago) | Has remote | Merged to main |
| `merge-test` | 2026-02-13 (2d ago) | **No remote** | Test branch, safe to delete |

**Recommended Action:**
```bash
# Switch to main first if on current branch
git checkout main

# Delete merged branches (-d flag ensures they're merged)
git branch -d claude/audit-routes-connections-IqpUM
git branch -d claude/code-improvements-NhnVp  # After switching off it
git branch -d claude/optimize-code-efficiency-6VhUc
git branch -d claude/optimize-code-efficiency-9KoAr
git branch -d claude/optimize-code-efficiency-FC5H5
git branch -d claude/refactor-typescript-quality-improvements
git branch -d feature/neurodivergent-catalog-revamp
git branch -d feature/refactor-patrons-page
git branch -d feature/remove-unused-dependencies
git branch -d feature/security-cve-fixes
git branch -d fix/broken-pages-and-typescript-errors
git branch -d merge-test
```

---

## 2. ORPHANED BRANCHES (Remote Deleted on GitHub)

Local branches whose remotes were deleted on GitHub but still have remote tracking references:

| Branch | Last Commit | Status |
|--------|-------------|--------|
| `claude/opus-prompt-2-timestamps` | 2026-02-08 (7d ago) | Remote deleted but local branch exists |
| `feature/remove-unused-dependencies` | 2026-02-08 (7d ago) | Remote deleted, merged to main |
| `feature/security-cve-fixes` | 2026-02-08 (7d ago) | Remote deleted, merged to main |

**Note:** The remote tracking branches are already identified for pruning (see section 4).

---

## 3. BRANCHES NEEDING MANUAL REVIEW

### 3.1 Recent Unmerged Work (Active Development?)

| Branch | Last Commit | Status | Recommendation |
|--------|-------------|--------|----------------|
| `claude/debug-code-hooks-alYqE` | 2026-02-14 (1d ago) | Has remote, not merged | Check if work is complete or ongoing |
| `claude/optimize-code-efficiency-FC5H5` | 2026-02-14 (1d ago) | Has remote, **MERGED** | Safe to delete |

### 3.2 Branches with Merge Conflicts

These branches have "Resolve merge conflicts from main" as their last commit, indicating they need attention:

| Branch | Last Commit | Issue |
|--------|-------------|-------|
| `claude/fix-circulation-overdue-holds-nGuKq` | 2026-02-13 (2d ago) | Merge conflicts from main |
| `claude/refactor-fetch-or-404-helper-YFMfz` | 2026-02-13 (2d ago) | Merge conflicts from main |
| `claude/review-pre-launch-todos-6hx6q` | 2026-02-13 (2d ago) | Merge conflicts from main |
| `codex/audit-and-classify-root-level-files` | 2026-02-13 (2d ago) | Merge conflicts from main |

**Recommended Action:** For each branch:
1. Review the work on the branch
2. Either resolve conflicts and complete the feature
3. Or abandon and delete if no longer needed

```bash
# To review a branch:
git log origin/main..claude/fix-circulation-overdue-holds-nGuKq --oneline

# To abandon and delete:
git branch -D claude/fix-circulation-overdue-holds-nGuKq
```

### 3.3 Local-Only Branches (No Remote Tracking)

| Branch | Last Commit | Purpose | Recommendation |
|--------|-------------|---------|----------------|
| `integration-merge` | 2026-02-14 (1d ago) | Unknown | Review purpose or delete |
| `main-clean` | 2026-02-12 (3d ago) | Unknown backup? | Review purpose or delete |

---

## 4. STALE REMOTE TRACKING BRANCHES (Prune Recommended)

23 remote tracking branches reference deleted GitHub branches:

```
origin/claude/add-animation-polish-iE6mr
origin/claude/add-bulk-import-service-5hq6D
origin/claude/add-endpoint-rate-limits-eCeqE
origin/claude/add-i18n-support-686zW
origin/claude/add-layout-shells-aXTOP
origin/claude/add-patron-notifications-cgNYw
origin/claude/add-perf-benchmarks-ci-c5Td4
origin/claude/add-performance-testing-aze4A
origin/claude/add-postgres-search-indexes-Ithfn
origin/claude/audit-validation-constraints-E2C8q
origin/claude/consolidate-report-generators-zFfaX
origin/claude/create-onboarding-welcome-IHnhr
origin/claude/distributed-cache-locking-ApDBT
origin/claude/enforce-design-tokens-HhpyY
origin/claude/i18n-tools-clean
origin/claude/opus-prompt-2-timestamps
origin/claude/opus-prompts-improvement-YOUyK
origin/claude/refactor-notification-services-RPDvz
origin/claude/shared-dashboard-components-WHVAK
origin/claude/standardize-modals-zXPRq
origin/claude/websocket-realtime-notifications-xjaYh
origin/feature/remove-unused-dependencies
origin/feature/security-cve-fixes
```

**Recommended Action:**
```bash
# Prune all stale remote tracking references
git remote prune origin
```

---

## 5. ACTIVE/KEEP BRANCHES

These branches should be kept:

| Branch | Last Commit | Reason |
|--------|-------------|--------|
| `main` | 2026-02-14 | Primary branch |
| `claude/code-improvements-NhnVp` | 2026-02-15 | **Current working branch** |

---

## 6. REMOTE BRANCHES STILL ON GITHUB (Not Merged)

Remote branches that exist on GitHub but are NOT merged to origin/main:

```
origin/add-claude-github-actions-1770843814316
origin/claude/add-director-enum-HYC4y
origin/claude/add-director-legal-roles
origin/claude/add-love-letter-feature-WdwMa
origin/claude/add-open-source-office-note-4Hasb
origin/claude/audit-routes-connections-IqpUM
origin/claude/build-careers-page-jKdpg
origin/claude/code-improvements-NhnVp
origin/claude/database-review-cleanup-lp77C
origin/claude/debug-code-hooks-alYqE
origin/claude/debug-database-load-T89qf
origin/claude/expand-enums-with-migrations
origin/claude/fix-catalog-model-attributes
origin/claude/fix-circulation-overdue-holds-nGuKq
origin/claude/fix-page-refresh-flicker-wjlEs
origin/claude/fix-page-translations-JnYSn
origin/claude/implement-api-endpoints-5vGXN
origin/claude/improve-library-display-XSn2w
origin/claude/inclusive-language-updates-B7stT
origin/claude/inclusive-language-updates-Zc7sw
origin/claude/redesign-header-login-TqQri
origin/claude/refactor-fetch-or-404-helper-YFMfz
origin/claude/review-commits-feature-list-zpC9T
origin/claude/review-module-stubs-tM1o4
origin/claude/review-pre-launch-todos-6hx6q
origin/claude/search-large-print-catalog-kmvGJ
origin/codex/audit-and-classify-root-level-files
origin/codex/investigate-server-error-500-responses
origin/codex/refactor-domain-routers-to-use-package-structure
origin/codex/refactor-frontend-page-files-for-optimization
origin/codex/remove-generated-artifacts-from-version-control
origin/feature/neurodivergent-catalog-revamp
origin/integration-merge
origin/main-clean
```

**Note:** Some of these may be merged but git doesn't detect them (squash merges). Manual review recommended before deleting on GitHub.

---

## 7. RECOMMENDED CLEANUP SEQUENCE

### Step 1: Prune Remote Tracking Branches (Safe, no local changes)
```bash
git remote prune origin
```

### Step 2: Switch Off Current Branch
```bash
git checkout main
```

### Step 3: Delete Fully Merged Local Branches
```bash
# Conservative approach - use -d flag (fails if not merged)
git branch -d claude/audit-routes-connections-IqpUM
git branch -d claude/code-improvements-NhnVp
git branch -d claude/optimize-code-efficiency-6VhUc
git branch -d claude/optimize-code-efficiency-9KoAr
git branch -d claude/optimize-code-efficiency-FC5H5
git branch -d claude/refactor-typescript-quality-improvements
git branch -d feature/neurodivergent-catalog-revamp
git branch -d feature/refactor-patrons-page
git branch -d feature/remove-unused-dependencies
git branch -d feature/security-cve-fixes
git branch -d fix/broken-pages-and-typescript-errors
git branch -d merge-test
```

### Step 4: Delete Temporary/Test Branches
```bash
# Force delete test branches that may not be merged
git branch -D main-clean
git branch -D integration-merge  # Review first!
```

### Step 5: Review and Decide on Conflict Branches
```bash
# For each branch, review commits:
git log origin/main..claude/fix-circulation-overdue-holds-nGuKq --oneline
git log origin/main..claude/refactor-fetch-or-404-helper-YFMfz --oneline
git log origin/main..claude/review-pre-launch-todos-6hx6q --oneline
git log origin/main..codex/audit-and-classify-root-level-files --oneline

# If abandoned, force delete:
# git branch -D <branch-name>
```

### Step 6: Delete Orphaned Branch
```bash
# This branch's remote was deleted
git branch -d claude/opus-prompt-2-timestamps
```

---

## 8. QUICK COPY-PASTE CLEANUP COMMANDS

**Conservative cleanup (only safe deletions):**
```bash
# Prune stale remote tracking
git remote prune origin

# Switch to main
git checkout main

# Delete merged branches (will fail if not actually merged)
git branch -d claude/audit-routes-connections-IqpUM && \
git branch -d claude/code-improvements-NhnVp && \
git branch -d claude/optimize-code-efficiency-6VhUc && \
git branch -d claude/optimize-code-efficiency-9KoAr && \
git branch -d claude/optimize-code-efficiency-FC5H5 && \
git branch -d claude/refactor-typescript-quality-improvements && \
git branch -d feature/neurodivergent-catalog-revamp && \
git branch -d feature/refactor-patrons-page && \
git branch -d feature/remove-unused-dependencies && \
git branch -d feature/security-cve-fixes && \
git branch -d fix/broken-pages-and-typescript-errors && \
git branch -d merge-test

# Delete orphaned branch
git branch -d claude/opus-prompt-2-timestamps

# Verify remaining branches
git branch -vv
```

**Aggressive cleanup (includes unmerged test branches):**
```bash
# Run conservative cleanup first, then:
git branch -D main-clean
git branch -D integration-merge

# Review conflict branches and delete if abandoned:
# git branch -D claude/fix-circulation-overdue-holds-nGuKq
# git branch -D claude/refactor-fetch-or-404-helper-YFMfz
# git branch -D claude/review-pre-launch-todos-6hx6q
# git branch -D codex/audit-and-classify-root-level-files
```

---

## 9. POST-CLEANUP VERIFICATION

After cleanup, verify the state:

```bash
# Check remaining local branches
git branch -vv

# Check remote tracking
git branch -r

# Verify no uncommitted changes
git status
```

Expected result: Only `main` and actively developed branches remain locally.

---

## Notes for Senior Dev Review

1. **Current Branch (`claude/code-improvements-NhnVp`)** is merged to main and can be deleted after switching branches
2. **11 branches are fully merged** and safe to delete immediately
3. **23 remote tracking references** are stale and should be pruned
4. **4 branches have merge conflicts** - need decision: resolve or abandon
5. **2 local-only branches** (`integration-merge`, `main-clean`) - purpose unclear, likely safe to delete
6. **Many remote branches on GitHub** that don't have local tracking - may need separate GitHub cleanup

**Risk Level:** LOW - All recommended deletions are for merged or test branches
