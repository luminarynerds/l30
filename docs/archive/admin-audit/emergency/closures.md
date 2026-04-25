# Building Closure Management
Path: /emergency-operations/closures   File: src/pages/EmergencyOperationsClosurePage.tsx   LOC: 514

## Shape
- Primary pattern: list + create-modal CRUD page (active vs. past sections).
- Auth wrapper: inline useEffect role check (admin|director|manager).
- Layout wrapper: StaffLayout.
- Top-level hooks: useState (isLoading, closures, showCreateModal, selectedClosure, isSaving, form), useEffect, useCallback(loadClosures), useNavigate, useTranslation, useAuth.
- Custom hooks: none. Inline constants for closureReasons + areas.

## API surface
- Endpoints: emergencyOperationsAPI.buildingClosure.getActiveClosures, .createClosure (with clean() helper), .notifyAboutClosure(id, message).
- Fetch mechanism: namespaced API client.
- Error handling: try/catch with Sentry + toast on load/create/notify.
- Loading pattern: full-screen spinner (min-h-screen) until load complete; isSaving gates modal buttons.

## Duplication signals
- Boilerplate: identical auth effect, Sentry+toast pattern, StaffLayout wrapping, modal overlay markup repeated from siblings.
- Similar siblings: closures/recovery/insurance/hubs all use the same "list + Create modal + overlay" skeleton.
- Extraction candidate: EmergencyCrudPage shell, FormModal primitive, DateTimeField/CheckboxGroup form atoms.

## Smells
- handleNotifyPatrons uses selectedClosure state but is triggered via click handler that calls setSelectedClosure + function inline - race: message will reflect previous selection on first click.
- Empty placeholder div inside header breadcrumb area (line 185).
- Double wrapping: nested divs inside StaffLayout with no purpose.
- Inline modal markup (~126 LOC) - should be its own component.
- clean() utility used ad-hoc to strip undefined; inconsistent across siblings.
- severity_level + services_affected captured in form state but never sent to API.

## Refactor difficulty: medium
## Notes
Most functional page: real CRUD hooked to a real API. The selectedClosure race bug should be fixed as part of extraction. Good template for a reusable EmergencyListCrud shell.
