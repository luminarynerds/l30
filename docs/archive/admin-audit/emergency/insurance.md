# Insurance Documentation
Path: /emergency-operations/insurance   File: src/pages/EmergencyOperationsInsurancePage.tsx   LOC: 483

## Shape
- Primary pattern: guidelines panel + claim list + create-modal + per-row expand.
- Auth wrapper: inline useEffect role check.
- Layout wrapper: StaffLayout.
- Top-level hooks: useState (isLoading, claims, showCreateModal, expandedClaim, isSaving, form), useEffect, useAuth, useNavigate, useTranslation.

## API surface
- Endpoints: NONE. Page is entirely front-end stub.
- Fetch mechanism: none - handleCreateClaim contains literal comment "API call would go here" (line 94), simply toasts success.
- Error handling: try/catch exists but try body is empty (no-op).
- Loading pattern: setIsLoading(false) right after auth check; spinner only shows during auth.

## Duplication signals
- Boilerplate: auth effect, StaffLayout, modal overlay markup, Sentry/toast scaffold all duplicated from siblings.
- Similar siblings: assessment page is structurally the strongest parallel - both have guidelines panel + stub create modal.
- Extraction candidate: same FormModal + shared auth guard; DocumentationStatus checklist primitive used across insurance/assessment.

## Smells
- _setClaims is prefix-underscored - state setter literally unused; claims list can never populate.
- Doc checklist hardcoded per claim (lines 249-277) - booleans faked with alternating check/alert icons, not wired to claim.documentation_complete.
- Agent phone field labeled as phone but displays claim.agent_email (line 291 bug).
- form.agent_phone / form.incident_location captured but never sent.
- Status chip logic triplicated (inline JSX + expandedClaim ternary).
- Empty nested breadcrumb divs in header.
- Navigates back to /emergency-operations via ChevronLeft but has no other outbound links.

## Refactor difficulty: hard
## Notes
This page is effectively a non-functional mockup. Refactor blocked on defining the backend surface - currently no API client exists for insurance claims. Two visible bugs (agent_phone mislabeled, _setClaims dead) should be caught by the refactor.
