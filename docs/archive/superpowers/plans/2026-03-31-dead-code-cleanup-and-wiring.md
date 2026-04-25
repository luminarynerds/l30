# L30 Dead Code Cleanup & Feature Wiring

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove ~270 dead files (~40k lines) and wire up complete-but-unconnected features (middleware, cached services, staff pages).

**Architecture:** Two-phase approach on a feature branch. Phase 1 deletes dead code (safe, no behavior change). Phase 2 wires up ready features behind existing feature flags. Each phase gets its own commit(s).

**Tech Stack:** FastAPI + Python backend, React + TypeScript frontend, Docker Compose on VPS via SSH.

**Branch:** `refactor/dead-code-cleanup-and-wiring`

**Access:** All commands run via `ssh stacks` targeting `/opt/l30`.

---

## Phase 1: Dead Code Removal

### Task 1: Create Branch

**Files:** None (git only)

- [ ] **Step 1: Create and switch to feature branch**

```bash
ssh stacks "cd /opt/l30 && git checkout -b refactor/dead-code-cleanup-and-wiring"
```

- [ ] **Step 2: Verify clean working tree**

```bash
ssh stacks "cd /opt/l30 && git status"
```

Expected: clean working tree on new branch.

---

### Task 2: Delete Superseded Backend Router Files

These 10 routers in `backend/app/api/v1/` were superseded by sub-package versions and are not registered in `registry.py`.

**Files to delete:**
- `backend/app/api/v1/circulation_unified_router.py`
- `backend/app/api/v1/indie_authors.py`
- `backend/app/api/v1/indie_discovery.py`
- `backend/app/api/v1/indie_discovery_collections.py`
- `backend/app/api/v1/indie_discovery_search.py`
- `backend/app/api/v1/indie_marc.py`
- `backend/app/api/v1/indie_reading_lists.py`
- `backend/app/api/v1/indie_review.py`
- `backend/app/api/v1/staff_panic_alerts.py`
- `backend/app/api/v1/teen_volunteer.py` (disabled, broken timestamp column)

- [ ] **Step 1: Delete the files**

```bash
ssh stacks "cd /opt/l30 && rm -f \
  backend/app/api/v1/circulation_unified_router.py \
  backend/app/api/v1/indie_authors.py \
  backend/app/api/v1/indie_discovery.py \
  backend/app/api/v1/indie_discovery_collections.py \
  backend/app/api/v1/indie_discovery_search.py \
  backend/app/api/v1/indie_marc.py \
  backend/app/api/v1/indie_reading_lists.py \
  backend/app/api/v1/indie_review.py \
  backend/app/api/v1/staff_panic_alerts.py \
  backend/app/api/v1/teen_volunteer.py"
```

- [ ] **Step 2: Verify no imports reference these files**

```bash
ssh stacks "cd /opt/l30 && grep -rn 'from.*circulation_unified_router\|from.*indie_authors\b\|from.*indie_discovery\b\|from.*indie_discovery_collections\|from.*indie_discovery_search\|from.*indie_marc\b\|from.*indie_reading_lists\|from.*indie_review\b\|from.*staff_panic_alerts\|from.*teen_volunteer\b' backend/app/ --include='*.py' | grep -v '__pycache__'"
```

Expected: No matches (these are not imported anywhere).

- [ ] **Step 3: Verify backend still starts**

```bash
ssh stacks "cd /opt/l30 && docker compose exec l30-backend python -c 'from app.main import app; print(f\"Routes: {len(app.routes)}\")'"
```

Expected: Prints route count, no import errors.

- [ ] **Step 4: Commit**

```bash
ssh stacks "cd /opt/l30 && git add -A && git commit -m 'refactor: remove 10 superseded/dead router files'"
```

---

### Task 3: Delete Dead Domain and Infrastructure Layers

The entire `domain/` DDD layer (~46 files) and `infrastructure/` layer (~11 files) are unused by any production code.

**Files to delete:**
- `backend/app/domain/` (entire directory)
- `backend/app/infrastructure/` (entire directory)

- [ ] **Step 1: Verify nothing outside these dirs imports from them**

```bash
ssh stacks "cd /opt/l30 && grep -rn 'from app\.domain\|from app\.infrastructure\|from \.\.\.domain\|from \.\.\.infrastructure' backend/app/ --include='*.py' | grep -v 'domain/' | grep -v 'infrastructure/' | grep -v '__pycache__'"
```

Expected: No matches outside the domain/infrastructure directories themselves.

- [ ] **Step 2: Delete the directories**

```bash
ssh stacks "cd /opt/l30 && rm -rf backend/app/domain backend/app/infrastructure"
```

- [ ] **Step 3: Verify backend still starts**

```bash
ssh stacks "cd /opt/l30 && docker compose exec l30-backend python -c 'from app.main import app; print(\"OK\")'"
```

- [ ] **Step 4: Commit**

```bash
ssh stacks "cd /opt/l30 && git add -A && git commit -m 'refactor: remove unused domain and infrastructure DDD layers'"
```

---

### Task 4: Delete Dead Core Utility Files

11 files in `backend/app/core/` with zero external imports.

**Files to delete:**
- `backend/app/core/query_debugger.py` (keep — wiring in Phase 2)
- `backend/app/core/query_analyzer.py` (keep — useful debug tool)
- `backend/app/core/query_profiler.py` (keep — wiring in Phase 2)
- `backend/app/core/read_replica.py` (keep — wire-ready)
- `backend/app/core/memory_utils.py` (keep — utility)
- `backend/app/core/optimized_queries.py` — DELETE
- `backend/app/core/batch_commit.py` — DELETE
- `backend/app/core/test_utils.py` — DELETE
- `backend/app/core/dashboard_integration.py` — DELETE
- `backend/app/core/dashboard_cache.py` — DELETE
- `backend/app/core/middleware_config.py` — DELETE

- [ ] **Step 1: Delete the truly dead files (not the wire-ready ones)**

```bash
ssh stacks "cd /opt/l30 && rm -f \
  backend/app/core/optimized_queries.py \
  backend/app/core/batch_commit.py \
  backend/app/core/test_utils.py \
  backend/app/core/dashboard_integration.py \
  backend/app/core/dashboard_cache.py \
  backend/app/core/middleware_config.py"
```

- [ ] **Step 2: Verify no imports break**

```bash
ssh stacks "cd /opt/l30 && docker compose exec l30-backend python -c 'from app.main import app; print(\"OK\")'"
```

- [ ] **Step 3: Commit**

```bash
ssh stacks "cd /opt/l30 && git add -A && git commit -m 'refactor: remove 6 dead core utility files'"
```

---

### Task 5: Delete Dead Services and Compat Shims

**Files to delete:**
- `backend/app/services/notification_service_compat.py`
- `backend/app/services/reversal_service_compat.py`
- `backend/app/services/email_service.py` (dead re-export)
- `backend/app/models/__init__minimal.py`
- `backend/app/tests/conftest_405.py`
- `backend/app/api/v1/staff/patrons_search_optimized.py`

Keep `autocomplete_service_optimized.py`, `autocomplete_service_cached.py`, `search_service_cached.py` — wiring in Phase 2.

- [ ] **Step 1: Delete the files**

```bash
ssh stacks "cd /opt/l30 && rm -f \
  backend/app/services/notification_service_compat.py \
  backend/app/services/reversal_service_compat.py \
  backend/app/services/email_service.py \
  backend/app/models/__init__minimal.py \
  backend/app/tests/conftest_405.py \
  backend/app/api/v1/staff/patrons_search_optimized.py"
```

- [ ] **Step 2: Verify backend still starts**

```bash
ssh stacks "cd /opt/l30 && docker compose exec l30-backend python -c 'from app.main import app; print(\"OK\")'"
```

- [ ] **Step 3: Commit**

```bash
ssh stacks "cd /opt/l30 && git add -A && git commit -m 'refactor: remove dead compat shims, stubs, and orphan files'"
```

---

### Task 6: Delete Dead Frontend Components

Remove unused components that are NOT wire-ready (no backend, abandoned, or superseded).

**Directories to delete entirely:**
- `frontend/src/components/walk-in/` (3 files)
- `frontend/src/components/pto/` (2 files — GradualInboxReturn, PreVacationTaskTriage)

**Individual component files to delete:**
- `frontend/src/components/StaffCatalogingForm.tsx`
- `frontend/src/components/admin/MonitoringDashboard.tsx`
- `frontend/src/components/admin/QuizQuestionEditor.tsx`
- `frontend/src/components/board/PublicCommentsSection.tsx`
- `frontend/src/components/EventAccessibilityControls.tsx`
- `frontend/src/components/CommunityPulse.tsx`
- `frontend/src/components/ThreatResponseCenter.tsx`
- `frontend/src/components/ReadingListShareButton.tsx`
- `frontend/src/components/AuditTrailViewer.tsx`
- `frontend/src/components/account/AccountTabsOverflow.tsx`
- `frontend/src/components/account/EquipmentCheckoutsSection.tsx`
- `frontend/src/components/RegisterPatronModal.tsx`
- `frontend/src/components/dialogs/RegretRecoveryConfirmDialog.tsx`
- `frontend/src/components/GuidanceComponentsExample.tsx`
- `frontend/src/components/ReviewResponsesSection.tsx`
- `frontend/src/components/TrustedLink.tsx`
- `frontend/src/components/EssentialsAccountPage.tsx`
- `frontend/src/components/BookCarousel.tsx`
- `frontend/src/components/VirtualizedList.tsx`
- `frontend/src/components/EnhancedFormField.tsx`
- `frontend/src/components/HoldOnCheckinModal.tsx`
- `frontend/src/components/account/RenewalSuccessModal.tsx`
- `frontend/src/components/SchoolReadingSummaryCard.tsx`
- `frontend/src/components/HomePageCard.tsx`
- `frontend/src/components/DestinationsGrid.tsx`
- `frontend/src/components/print/PrintPreviewModal.tsx`
- `frontend/src/components/UpcomingEventCard.tsx`
- `frontend/src/components/account/DigitalContentSection.tsx`
- `frontend/src/components/shells/StaffShell.tsx`
- `frontend/src/components/ProtectedRoute.tsx`
- `frontend/src/components/HomePageSection.tsx`
- `frontend/src/components/PageTransition.tsx`
- `frontend/src/components/RequireRole.tsx`
- `frontend/src/components/staff/DeliveryManagementDashboard.tsx`
- `frontend/src/components/staff/AtRiskPatronsPanel.tsx`
- `frontend/src/components/staff/StaffOperationsStatistics.tsx`
- `frontend/src/components/staff/StaffFeatureFlagsModal.tsx`
- `frontend/src/components/staff/CheckInMeetingForm.tsx`
- `frontend/src/components/staff/SystemAccessRequestForm.tsx`
- `frontend/src/components/staff/OrientationSchedulingForm.tsx`
- `frontend/src/components/staff/ProbationManagementForm.tsx`
- `frontend/src/components/staff/PreArrivalChecklistForm.tsx`
- `frontend/src/components/catalog/CatalogSearchWidget.integration.tsx`
- `frontend/src/components/catalog/CatalogSearchWidget.example.tsx`

- [ ] **Step 1: Delete walk-in and pto directories**

```bash
ssh stacks "cd /opt/l30 && rm -rf frontend/src/components/walk-in frontend/src/components/pto"
```

- [ ] **Step 2: Delete individual dead component files**

```bash
ssh stacks "cd /opt/l30 && rm -f \
  frontend/src/components/StaffCatalogingForm.tsx \
  frontend/src/components/admin/MonitoringDashboard.tsx \
  frontend/src/components/admin/QuizQuestionEditor.tsx \
  frontend/src/components/board/PublicCommentsSection.tsx \
  frontend/src/components/EventAccessibilityControls.tsx \
  frontend/src/components/CommunityPulse.tsx \
  frontend/src/components/ThreatResponseCenter.tsx \
  frontend/src/components/ReadingListShareButton.tsx \
  frontend/src/components/AuditTrailViewer.tsx \
  frontend/src/components/account/AccountTabsOverflow.tsx \
  frontend/src/components/account/EquipmentCheckoutsSection.tsx \
  frontend/src/components/RegisterPatronModal.tsx \
  frontend/src/components/dialogs/RegretRecoveryConfirmDialog.tsx \
  frontend/src/components/GuidanceComponentsExample.tsx \
  frontend/src/components/ReviewResponsesSection.tsx \
  frontend/src/components/TrustedLink.tsx \
  frontend/src/components/EssentialsAccountPage.tsx \
  frontend/src/components/BookCarousel.tsx \
  frontend/src/components/VirtualizedList.tsx \
  frontend/src/components/EnhancedFormField.tsx \
  frontend/src/components/HoldOnCheckinModal.tsx \
  frontend/src/components/account/RenewalSuccessModal.tsx \
  frontend/src/components/SchoolReadingSummaryCard.tsx \
  frontend/src/components/HomePageCard.tsx \
  frontend/src/components/DestinationsGrid.tsx \
  frontend/src/components/print/PrintPreviewModal.tsx \
  frontend/src/components/UpcomingEventCard.tsx \
  frontend/src/components/account/DigitalContentSection.tsx \
  frontend/src/components/shells/StaffShell.tsx \
  frontend/src/components/ProtectedRoute.tsx \
  frontend/src/components/HomePageSection.tsx \
  frontend/src/components/PageTransition.tsx \
  frontend/src/components/RequireRole.tsx \
  frontend/src/components/staff/DeliveryManagementDashboard.tsx \
  frontend/src/components/staff/AtRiskPatronsPanel.tsx \
  frontend/src/components/staff/StaffOperationsStatistics.tsx \
  frontend/src/components/staff/StaffFeatureFlagsModal.tsx \
  frontend/src/components/staff/CheckInMeetingForm.tsx \
  frontend/src/components/staff/SystemAccessRequestForm.tsx \
  frontend/src/components/staff/OrientationSchedulingForm.tsx \
  frontend/src/components/staff/ProbationManagementForm.tsx \
  frontend/src/components/staff/PreArrivalChecklistForm.tsx \
  frontend/src/components/catalog/CatalogSearchWidget.integration.tsx \
  frontend/src/components/catalog/CatalogSearchWidget.example.tsx"
```

- [ ] **Step 3: Verify frontend builds**

```bash
ssh stacks "cd /opt/l30 && docker compose exec l30-frontend npx tsc --noEmit 2>&1 | tail -5"
```

Expected: No new errors from deletions (these files are not imported).

- [ ] **Step 4: Commit**

```bash
ssh stacks "cd /opt/l30 && git add -A && git commit -m 'refactor: remove ~45 dead frontend component files'"
```

---

### Task 7: Delete Dead Frontend Hooks and Utils

**Hook files to delete (22 files):**
- `frontend/src/hooks/useReceiving.ts`
- `frontend/src/hooks/usePatronAutoSave.ts`
- `frontend/src/hooks/useRecentPatrons.ts`
- `frontend/src/hooks/useWebVitals.ts`
- `frontend/src/hooks/usePrefetch.ts`
- `frontend/src/hooks/useRealtimeQuery.ts`
- `frontend/src/hooks/useDyslexicDesign.ts`
- `frontend/src/hooks/usePrinterPreferences.ts`
- `frontend/src/hooks/useSystemAutoSave.ts`
- `frontend/src/hooks/useFetchData.ts`
- `frontend/src/hooks/use-branding.ts`
- `frontend/src/hooks/useLearningPath.ts`
- `frontend/src/hooks/useNotificationPreferences.ts`
- `frontend/src/hooks/useLazyLoad.ts`
- `frontend/src/hooks/useKeyboardShortcuts.ts`
- `frontend/src/hooks/useContactInfo.ts`
- `frontend/src/hooks/useEffectiveUser.ts`

Keep: `useKeyboardNavigation.ts`, `useUndoManager.ts`, `useFocusTimer.ts`, `useOfflineMode.ts`, `useOfflineCheckout.ts` — wiring in Phase 2.

**Util/type files to delete:**
- `frontend/src/utils/focusStyles.ts`
- `frontend/src/utils/performanceMonitor.ts`
- `frontend/src/utils/inputLimits.ts`
- `frontend/src/pages/staff/patrons/utils/patronFormatters.ts`
- `frontend/src/pages/staff/patrons/utils/bulkOperationHandlers.ts`
- `frontend/src/types/professional-judgment.ts`

**Dead page files:**
- `frontend/src/pages/FAQPage.tsx`
- `frontend/src/pages/literacy/TutorDashboardPage.tsx`
- `frontend/src/pages/literacy/LearnerDashboardPage.tsx`

**Dead page subcomponents:**
- `frontend/src/pages/catalog/components/VariantCoverGallery.tsx`
- `frontend/src/pages/ai-tools/components/AskErnieDemo.tsx`
- `frontend/src/pages/staff/patrons/components/MergeHistoryPanel.tsx`
- `frontend/src/pages/staff/patrons/components/PrivacyConsentBadge.tsx`
- `frontend/src/pages/staff/patrons/components/PasswordHistoryPanel.tsx`
- `frontend/src/pages/account-tabs/SelfCheckoutTab.tsx`

**Dead feature files:**
- `frontend/src/features/computers/ComputerKiosk.tsx`
- `frontend/src/features/account/TransactionHistory.tsx`
- `frontend/src/features/account/AddFundsModal.tsx`
- `frontend/src/features/rooms/RoomApprovalQueue.tsx`
- `frontend/src/features/rooms/BookingForm.tsx`
- `frontend/src/features/rooms/RoomCalendar.tsx`
- `frontend/src/features/equipment/EquipmentCard.tsx`
- `frontend/src/features/equipment/EquipmentCatalog.tsx`
- `frontend/src/features/accessibility/components/AccessibilityPanel.tsx`
- `frontend/src/features/accessibility/components/PreferencesMergeDialog.tsx`
- `frontend/src/features/accessibility/examples/NeurodivergentComponentsExample.tsx`
- `frontend/src/features/federated-search/components/SourceSelector.tsx`
- `frontend/src/features/federated-search/hooks/useFederatedSearchCache.ts`

- [ ] **Step 1: Delete dead hooks**

```bash
ssh stacks "cd /opt/l30 && rm -f \
  frontend/src/hooks/useReceiving.ts \
  frontend/src/hooks/usePatronAutoSave.ts \
  frontend/src/hooks/useRecentPatrons.ts \
  frontend/src/hooks/useWebVitals.ts \
  frontend/src/hooks/usePrefetch.ts \
  frontend/src/hooks/useRealtimeQuery.ts \
  frontend/src/hooks/useDyslexicDesign.ts \
  frontend/src/hooks/usePrinterPreferences.ts \
  frontend/src/hooks/useSystemAutoSave.ts \
  frontend/src/hooks/useFetchData.ts \
  frontend/src/hooks/use-branding.ts \
  frontend/src/hooks/useLearningPath.ts \
  frontend/src/hooks/useNotificationPreferences.ts \
  frontend/src/hooks/useLazyLoad.ts \
  frontend/src/hooks/useKeyboardShortcuts.ts \
  frontend/src/hooks/useContactInfo.ts \
  frontend/src/hooks/useEffectiveUser.ts"
```

- [ ] **Step 2: Delete dead utils, types, pages, and features**

```bash
ssh stacks "cd /opt/l30 && rm -f \
  frontend/src/utils/focusStyles.ts \
  frontend/src/utils/performanceMonitor.ts \
  frontend/src/utils/inputLimits.ts \
  frontend/src/pages/staff/patrons/utils/patronFormatters.ts \
  frontend/src/pages/staff/patrons/utils/bulkOperationHandlers.ts \
  frontend/src/types/professional-judgment.ts \
  frontend/src/pages/FAQPage.tsx \
  frontend/src/pages/literacy/TutorDashboardPage.tsx \
  frontend/src/pages/literacy/LearnerDashboardPage.tsx \
  frontend/src/pages/catalog/components/VariantCoverGallery.tsx \
  frontend/src/pages/ai-tools/components/AskErnieDemo.tsx \
  frontend/src/pages/staff/patrons/components/MergeHistoryPanel.tsx \
  frontend/src/pages/staff/patrons/components/PrivacyConsentBadge.tsx \
  frontend/src/pages/staff/patrons/components/PasswordHistoryPanel.tsx \
  frontend/src/pages/account-tabs/SelfCheckoutTab.tsx \
  frontend/src/features/computers/ComputerKiosk.tsx \
  frontend/src/features/account/TransactionHistory.tsx \
  frontend/src/features/account/AddFundsModal.tsx \
  frontend/src/features/rooms/RoomApprovalQueue.tsx \
  frontend/src/features/rooms/BookingForm.tsx \
  frontend/src/features/rooms/RoomCalendar.tsx \
  frontend/src/features/equipment/EquipmentCard.tsx \
  frontend/src/features/equipment/EquipmentCatalog.tsx \
  frontend/src/features/accessibility/components/AccessibilityPanel.tsx \
  frontend/src/features/accessibility/components/PreferencesMergeDialog.tsx \
  frontend/src/features/accessibility/examples/NeurodivergentComponentsExample.tsx \
  frontend/src/features/federated-search/components/SourceSelector.tsx \
  frontend/src/features/federated-search/hooks/useFederatedSearchCache.ts"
```

- [ ] **Step 3: Verify frontend builds**

```bash
ssh stacks "cd /opt/l30 && docker compose exec l30-frontend npx tsc --noEmit 2>&1 | tail -5"
```

- [ ] **Step 4: Commit**

```bash
ssh stacks "cd /opt/l30 && git add -A && git commit -m 'refactor: remove dead hooks, utils, pages, and feature files'"
```

---

### Task 8: Delete Dead Infrastructure Files

**One-time scripts to delete:**
- `scripts/comprehensive_syntax_fix.py`
- `scripts/final_syntax_fix.py`
- `scripts/fix_syntax_errors.py`
- `scripts/ultimate_syntax_fix.py`
- `scripts/fix_timestamp_mixin.py`
- `scripts/debug-admin-board.py`
- `scripts/fix-eslint-errors.js`
- `scripts/patch-drizzle-checks.cjs`
- `scripts/clean_secrets_from_history.sh`

**Dead PR merge scripts:**
- `scripts/merge-all-prs.sh`
- `scripts/pr-conflict-analyzer.sh`
- `scripts/pr-merge-workflow.sh`
- `scripts/pr-merge-monitor.sh`
- `scripts/resolve-ts-conflicts.sh`
- `scripts/README_PR_MERGE.md`

**Dead verification scripts:**
- `scripts/verification/` (entire directory)

**Unreferenced operational scripts:**
- `scripts/bootstrap-seeds.sh`
- `scripts/generate-secrets.sh`
- `scripts/validate-deployment.sh`
- `scripts/validate_docs.sh`
- `scripts/verify-monitoring.sh`
- `scripts/phase3_remove_dead_endpoints.py`
- `scripts/generate_markdown_report.py`
- `scripts/AUTO_REBUILD_README.md`

**Dead root-level files:**
- `deploy.sh` (references wrong container names)
- `deploy-production.sh` (references wrong container names)
- `backup.sh` (superseded by scripts/automated-backup.sh)
- `start-safe.sh` (wrong volume names, v1 compose syntax)
- `database_init.sql` (superseded by scripts/init-db.sql)
- `scripts/seed_test_data.sql`
- `scripts/seed-bootstrap.sql`

**Dead nginx configs:**
- `nginx/nginx.conf.original`
- `nginx/waf-logging.conf`
- `nginx/nginx.dev.conf`
- `nginx/Dockerfile` (dev Dockerfile, unused)

**Dead docker/env files:**
- `docker-compose.dev.yml`
- `backend/Dockerfile` (dev, unused)
- `frontend/Dockerfile` (dev, unused)
- `.env.staging` (contains secrets for nonexistent staging)

- [ ] **Step 1: Delete one-time and PR merge scripts**

```bash
ssh stacks "cd /opt/l30 && rm -f \
  scripts/comprehensive_syntax_fix.py \
  scripts/final_syntax_fix.py \
  scripts/fix_syntax_errors.py \
  scripts/ultimate_syntax_fix.py \
  scripts/fix_timestamp_mixin.py \
  scripts/debug-admin-board.py \
  scripts/fix-eslint-errors.js \
  scripts/patch-drizzle-checks.cjs \
  scripts/clean_secrets_from_history.sh \
  scripts/merge-all-prs.sh \
  scripts/pr-conflict-analyzer.sh \
  scripts/pr-merge-workflow.sh \
  scripts/pr-merge-monitor.sh \
  scripts/resolve-ts-conflicts.sh \
  scripts/README_PR_MERGE.md"
```

- [ ] **Step 2: Delete verification dir and unreferenced scripts**

```bash
ssh stacks "cd /opt/l30 && rm -rf scripts/verification && rm -f \
  scripts/bootstrap-seeds.sh \
  scripts/generate-secrets.sh \
  scripts/validate-deployment.sh \
  scripts/validate_docs.sh \
  scripts/verify-monitoring.sh \
  scripts/phase3_remove_dead_endpoints.py \
  scripts/generate_markdown_report.py \
  scripts/AUTO_REBUILD_README.md"
```

- [ ] **Step 3: Delete dead root files, nginx configs, and docker files**

```bash
ssh stacks "cd /opt/l30 && rm -f \
  deploy.sh deploy-production.sh backup.sh start-safe.sh \
  database_init.sql scripts/seed_test_data.sql scripts/seed-bootstrap.sql \
  nginx/nginx.conf.original nginx/waf-logging.conf nginx/nginx.dev.conf nginx/Dockerfile \
  docker-compose.dev.yml backend/Dockerfile frontend/Dockerfile .env.staging"
```

- [ ] **Step 4: Verify docker compose still valid**

```bash
ssh stacks "cd /opt/l30 && docker compose config --quiet && echo 'Compose config OK'"
```

- [ ] **Step 5: Commit**

```bash
ssh stacks "cd /opt/l30 && git add -A && git commit -m 'refactor: remove dead scripts, configs, and infrastructure files'"
```

---

### Task 9: Delete Dead Middleware Files

Delete the 3 dead middleware files. Note: we are keeping these for wiring in Phase 2.

**SKIP THIS TASK** — middleware files are wire-ready and will be activated in Phase 2.

---

## Phase 2: Feature Wiring

### Task 10: Wire Performance and Query Counter Middleware

**Files to modify:**
- `backend/app/main.py`

- [ ] **Step 1: Add middleware imports to main.py**

Add after the existing `RequestLoggingMiddleware` import (line 14):

```python
from .middleware.performance_middleware import PerformanceMiddleware
from .middleware.query_counter import QueryCounterMiddleware, install_query_counter_hook
```

- [ ] **Step 2: Register middleware in main.py**

Add after the `app.add_middleware(RequestLoggingMiddleware)` line (line 54):

```python
# Performance monitoring middleware
app.add_middleware(PerformanceMiddleware)

# SQL query counter — warns on N+1 patterns, exposes X-Query-Count in debug
app.add_middleware(QueryCounterMiddleware, threshold=15, debug=settings.debug)
```

- [ ] **Step 3: Install query counter hook on engine in startup**

Add to the `startup_event()` function in main.py, after the existing logging:

```python
    # Install SQL query counter for N+1 detection
    from .core.database import engine
    install_query_counter_hook(engine)
```

- [ ] **Step 4: Verify backend starts with new middleware**

```bash
ssh stacks "cd /opt/l30 && docker compose restart l30-backend && sleep 3 && docker compose logs l30-backend --tail 10"
```

Expected: Backend starts without errors.

- [ ] **Step 5: Test middleware is active**

```bash
ssh stacks "curl -s -D - http://localhost:8804/api/v1/health 2>&1 | head -20"
```

Expected: 200 response. In debug mode, look for `X-Query-Count` header.

- [ ] **Step 6: Commit**

```bash
ssh stacks "cd /opt/l30 && git add -A && git commit -m 'feat: enable performance and query counter middleware'"
```

---

### Task 11: Wire Cached Autocomplete and Search Services

**Files to modify:**
- The router file(s) that handle autocomplete and search endpoints.

- [ ] **Step 1: Find current autocomplete endpoint**

```bash
ssh stacks "grep -rn 'autocomplete\|AutocompleteService\|autocomplete_service' /opt/l30/backend/app/api/ --include='*.py' | grep -v '__pycache__' | head -10"
```

- [ ] **Step 2: Find current search service dependency injection**

```bash
ssh stacks "grep -rn 'SearchService\|search_service\|get_search' /opt/l30/backend/app/api/ --include='*.py' | grep -v '__pycache__' | head -10"
```

- [ ] **Step 3: Wire cached autocomplete**

Replace the autocomplete service dependency with the cached/optimized version in the relevant router. The exact file and injection point depend on Step 1 results. The swap should be:

```python
# Old:
from app.services.autocomplete_service import AutocompleteService
# New:
from app.services.autocomplete_service_cached import CachedAutocompleteService as AutocompleteService
```

- [ ] **Step 4: Wire cached search**

Similar swap for search service:

```python
# Old:
from app.services.search.search_service import PostgresSearchService
# New:
from app.services.search.search_service_cached import get_cached_search_service
```

- [ ] **Step 5: Verify autocomplete works**

```bash
ssh stacks "curl -s 'http://localhost:8804/api/v1/catalog/autocomplete?q=harry' | head -c 200"
```

Expected: JSON autocomplete results.

- [ ] **Step 6: Commit**

```bash
ssh stacks "cd /opt/l30 && git add -A && git commit -m 'feat: enable cached autocomplete and search services'"
```

---

### Task 12: Wire FocusTime Feature into Staff Routes

**Files to modify:**
- `frontend/src/routes/StaffRoutes.tsx`

**Files to create:**
- `frontend/src/pages/StaffFocusTimePage.tsx` (thin wrapper page)

- [ ] **Step 1: Create the FocusTime page wrapper**

```bash
ssh stacks "cat > /opt/l30/frontend/src/pages/StaffFocusTimePage.tsx << 'EOF'
import { FocusTimeScheduler } from '../components/staff/FocusTimeScheduler'
import { FocusTimeApprovalDashboard } from '../components/staff/FocusTimeApprovalDashboard'
import { FocusTimeAnalyticsDashboard } from '../components/staff/FocusTimeAnalyticsDashboard'
import { useAuth } from '../contexts/AuthContext'
import { useTranslation } from '../i18n/I18nContext'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/Tabs'

export default function StaffFocusTimePage(): React.ReactElement {
  const { user } = useAuth()
  const { t } = useTranslation()
  const isManager = user?.role === 'ADMIN' || user?.role === 'DIRECTOR'

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-earth-900 dark:text-earth-100">
        {t('staff.focusTime.title', 'Focus Time')}
      </h1>
      <Tabs defaultValue="schedule">
        <TabsList>
          <TabsTrigger value="schedule">{t('staff.focusTime.schedule', 'Schedule')}</TabsTrigger>
          {isManager && <TabsTrigger value="approvals">{t('staff.focusTime.approvals', 'Approvals')}</TabsTrigger>}
          {isManager && <TabsTrigger value="analytics">{t('staff.focusTime.analytics', 'Analytics')}</TabsTrigger>}
        </TabsList>
        <TabsContent value="schedule"><FocusTimeScheduler /></TabsContent>
        {isManager && <TabsContent value="approvals"><FocusTimeApprovalDashboard /></TabsContent>}
        {isManager && <TabsContent value="analytics"><FocusTimeAnalyticsDashboard /></TabsContent>}
      </Tabs>
    </div>
  )
}
EOF"
```

- [ ] **Step 2: Add route to StaffRoutes.tsx**

Add lazy import near top of file:

```typescript
const StaffFocusTimePage = lazy(() => import('../pages/StaffFocusTimePage'))
```

Add route inside the `<Routes>` block:

```tsx
<Route path="focus-time" element={<Auth><StaffFocusTimePage /></Auth>} />
```

- [ ] **Step 3: Verify frontend builds**

```bash
ssh stacks "cd /opt/l30 && docker compose exec l30-frontend npx tsc --noEmit 2>&1 | tail -5"
```

- [ ] **Step 4: Commit**

```bash
ssh stacks "cd /opt/l30 && git add -A && git commit -m 'feat: wire FocusTime feature into staff routes'"
```

---

### Task 13: Wire ComputersPage into Staff Routes

**Files to modify:**
- `frontend/src/routes/StaffRoutes.tsx`

The page component already exists at `frontend/src/pages/ComputersPage.tsx`.

- [ ] **Step 1: Add lazy import to StaffRoutes.tsx**

```typescript
const ComputersPage = lazy(() => import('../pages/ComputersPage'))
```

- [ ] **Step 2: Add route**

```tsx
<Route path="computers" element={<Auth><ComputersPage /></Auth>} />
```

- [ ] **Step 3: Verify frontend builds**

```bash
ssh stacks "cd /opt/l30 && docker compose exec l30-frontend npx tsc --noEmit 2>&1 | tail -5"
```

- [ ] **Step 4: Commit**

```bash
ssh stacks "cd /opt/l30 && git add -A && git commit -m 'feat: wire ComputersPage into staff routes'"
```

---

### Task 14: Wire VolunteerManagement into Staff Routes

**Files to modify:**
- `frontend/src/routes/StaffRoutes.tsx`

The component exists at `frontend/src/components/VolunteerManagement.tsx`. It needs a thin page wrapper since it is a component, not a page.

- [ ] **Step 1: Create page wrapper**

```bash
ssh stacks "cat > /opt/l30/frontend/src/pages/StaffVolunteerManagementPage.tsx << 'EOF'
import VolunteerManagement from '../components/VolunteerManagement'

export default function StaffVolunteerManagementPage(): React.ReactElement {
  return <VolunteerManagement />
}
EOF"
```

- [ ] **Step 2: Add lazy import and route to StaffRoutes.tsx**

```typescript
const StaffVolunteerManagementPage = lazy(() => import('../pages/StaffVolunteerManagementPage'))
```

```tsx
<Route path="volunteers" element={<Auth><StaffVolunteerManagementPage /></Auth>} />
```

- [ ] **Step 3: Verify frontend builds**

```bash
ssh stacks "cd /opt/l30 && docker compose exec l30-frontend npx tsc --noEmit 2>&1 | tail -5"
```

- [ ] **Step 4: Commit**

```bash
ssh stacks "cd /opt/l30 && git add -A && git commit -m 'feat: wire VolunteerManagement into staff routes'"
```

---

### Task 15: Wire Staff Onboarding into Staff Routes

**Files to modify:**
- `frontend/src/routes/StaffRoutes.tsx`

**Files to create:**
- `frontend/src/pages/StaffOnboardingPage.tsx`

- [ ] **Step 1: Create the onboarding page**

```bash
ssh stacks "cat > /opt/l30/frontend/src/pages/StaffOnboardingPage.tsx << 'EOF'
import { CreateOnboardingForm } from '../components/staff/CreateOnboardingForm'
import { StaffListWithOnboardingStatus } from '../components/staff/StaffListWithOnboardingStatus'
import { useAuth } from '../contexts/AuthContext'
import { useTranslation } from '../i18n/I18nContext'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/Tabs'

export default function StaffOnboardingPage(): React.ReactElement {
  const { user } = useAuth()
  const { t } = useTranslation()
  const isManager = user?.role === 'ADMIN' || user?.role === 'DIRECTOR'

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-earth-900 dark:text-earth-100">
        {t('staff.onboarding.title', 'Staff Onboarding')}
      </h1>
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">{t('staff.onboarding.overview', 'Overview')}</TabsTrigger>
          {isManager && <TabsTrigger value="new">{t('staff.onboarding.new', 'New Onboarding')}</TabsTrigger>}
        </TabsList>
        <TabsContent value="overview"><StaffListWithOnboardingStatus /></TabsContent>
        {isManager && <TabsContent value="new"><CreateOnboardingForm /></TabsContent>}
      </Tabs>
    </div>
  )
}
EOF"
```

- [ ] **Step 2: Add lazy import and route to StaffRoutes.tsx**

```typescript
const StaffOnboardingPage = lazy(() => import('../pages/StaffOnboardingPage'))
```

```tsx
<Route path="onboarding" element={<Auth><StaffOnboardingPage /></Auth>} />
```

- [ ] **Step 3: Verify frontend builds**

```bash
ssh stacks "cd /opt/l30 && docker compose exec l30-frontend npx tsc --noEmit 2>&1 | tail -5"
```

- [ ] **Step 4: Commit**

```bash
ssh stacks "cd /opt/l30 && git add -A && git commit -m 'feat: wire Staff Onboarding into staff routes'"
```

---

### Task 16: Rebuild and Deploy

- [ ] **Step 1: Rebuild containers**

```bash
ssh stacks "cd /opt/l30 && docker compose up -d --build"
```

- [ ] **Step 2: Verify backend health**

```bash
ssh stacks "curl -s http://localhost:8804/api/v1/health | python3 -m json.tool"
```

- [ ] **Step 3: Verify frontend loads**

```bash
ssh stacks "curl -s -o /dev/null -w '%{http_code}' http://localhost:8081/"
```

Expected: 200

- [ ] **Step 4: Spot-check new routes**

```bash
ssh stacks "curl -s -o /dev/null -w '%{http_code}' http://localhost:8081/staff/focus-time"
ssh stacks "curl -s -o /dev/null -w '%{http_code}' http://localhost:8081/staff/computers"
ssh stacks "curl -s -o /dev/null -w '%{http_code}' http://localhost:8081/staff/volunteers"
ssh stacks "curl -s -o /dev/null -w '%{http_code}' http://localhost:8081/staff/onboarding"
```

Expected: 200 for all (SPA serves index.html for all routes).

- [ ] **Step 5: No commit needed — deployment is build only**

---

### Task 17: Delete the Dead `__init__.py` Re-exports

**Files to modify:**
- `backend/app/api/v1/__init__.py`

This file contains ~60 aliases re-exporting sub-package modules. The registry uses `_lazy_import()` directly and never imports from `__init__.py`.

- [ ] **Step 1: Read current contents**

```bash
ssh stacks "cat /opt/l30/backend/app/api/v1/__init__.py"
```

- [ ] **Step 2: Replace with empty init**

```bash
ssh stacks "echo '# Router modules are registered via registry.py' > /opt/l30/backend/app/api/v1/__init__.py"
```

- [ ] **Step 3: Verify backend starts**

```bash
ssh stacks "cd /opt/l30 && docker compose exec l30-backend python -c 'from app.main import app; print(\"OK\")'"
```

- [ ] **Step 4: Commit**

```bash
ssh stacks "cd /opt/l30 && git add -A && git commit -m 'refactor: clean dead re-exports from api/v1/__init__.py'"
```
