# Post-Disaster Assessment
Path: /emergency-operations/assessment   File: src/pages/EmergencyOperationsAssessmentPage.tsx   LOC: 437

## Shape
- Primary pattern: 3-card guidance grid + empty-state + large create-modal (no list rendering).
- Auth wrapper: inline useEffect role check (admin|director|manager).
- Layout wrapper: StaffLayout.
- Top-level hooks: useState (isLoading, showCreateModal, isSaving, form with 14 fields), useEffect, useAuth, useNavigate, useTranslation.

## API surface
- Endpoints: NONE. Stub only.
- Fetch mechanism: none - handleCreateAssessment contains comment "API call would go here" (line 74), then fakes a success toast.
- Error handling: try/catch with empty try; Sentry + toast on catch (unreachable).
- Loading pattern: spinner during auth only.

## Duplication signals
- Boilerplate: identical auth effect, modal overlay, StaffLayout wrap, disaster/area checkbox group copy-pasted from recovery.
- Similar siblings: insurance is the closest structural sibling (guidance panel + stub create modal); recovery shares disaster_type options.
- Extraction candidate: shared GuidanceCard component (reused in insurance); shared disasterTypes; shared CheckboxGroup and AreaSelector.

## Smells
- No assessments list - page only creates; nothing to read afterwards. Dead-end UX.
- assessment_team (number[]) captured but has no UI to populate.
- utilities_status object in form state never rendered or submitted.
- roof_damage captured but no field in modal.
- Empty breadcrumb placeholder div (line 103).
- Form has 14 fields but only 2 are required-validated.
- No error surface - errors vanish silently because try body is empty.

## Refactor difficulty: hard
## Notes
Largest orphan of functionality among sidebar-visible pages. Refactor blocked on a real assessment API. Extract the guidance cards and shared form atoms; then this page becomes ~150 LOC when wired to a real service.
