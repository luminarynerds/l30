# Collection Recovery Projects
Path: /emergency-operations/recovery   File: src/pages/EmergencyOperationsRecoveryPage.tsx   LOC: 492

## Shape
- Primary pattern: list + stats panel + create-modal, with per-row expand/collapse.
- Auth wrapper: inline useEffect role check.
- Layout wrapper: StaffLayout.
- Top-level hooks: useState (isLoading, projects, _statistics, showCreateModal, expandedProject, isSaving, form), useEffect, useCallback(loadProjects), useAuth, useNavigate, useTranslation.

## API surface
- Endpoints: emergencyOperationsAPI.collectionRecovery.createProject only.
- Fetch mechanism: loadProjects() is stubbed - setProjects([]) with comment "In real implementation, would fetch from API" (line 91-92).
- Error handling: Sentry + toast (but load can't actually error).
- Loading pattern: full-screen spinner.

## Duplication signals
- Boilerplate: same auth effect, modal shell, checkbox list for "affected areas" copy-pasted from closures.
- Similar siblings: assessment uses identical disaster_type options/structure; closures shares areas list.
- Extraction candidate: shared disasterTypes + areaOptions constants module; reusable CheckboxGroup; base CRUD shell.

## Smells
- Dead state: _statistics / _setStatistics with underscore prefix - never read or set (ghost feature).
- Stub loader: no GET endpoint wired - page always shows empty state in prod.
- Row click handler has entire anonymous function re-bundled into an IIFE on keydown (line 222) - odd codegen for tabindex/keyboard support.
- Empty breadcrumb placeholder div.
- Per-item progress bar math repeated twice (width + label) instead of computed once.
- project_description is set but never POSTed.
- Navigates to /emergency-operations/recovery/:id/items which is not a registered route.

## Refactor difficulty: medium
## Notes
Needs backend list endpoint before refactor can land. Good candidate to delete _statistics state and consolidate area checkboxes into shared component.
