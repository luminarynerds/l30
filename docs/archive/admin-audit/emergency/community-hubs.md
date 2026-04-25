# Community Resource Hubs
Path: /emergency-operations/community-hubs   File: src/pages/EmergencyOperationsCommunityHubPage.tsx   LOC: 599

## Shape
- Primary pattern: active/inactive list + create-modal + activate-modal (two-modal flow).
- Auth wrapper: inline useEffect role check - tighter than siblings (admin|director only, no manager).
- Layout wrapper: StaffLayout.
- Top-level hooks: useState (isLoading, hubs, showCreateModal, showActivateModal, selectedHub, isSaving, form, activateForm), useEffect, useCallback(loadHubs), useAuth, useNavigate, useTranslation.

## API surface
- Endpoints: emergencyOperationsAPI.communityResourceHub.getActiveHubs, .createHub, .activateHub, .deactivateHub.
- Fetch mechanism: namespaced API client.
- Error handling: Sentry + toast on all 4 operations.
- Loading pattern: full-screen spinner.

## Duplication signals
- Boilerplate: auth effect, modal overlay markup duplicated x2 (create + activate), checkbox lists for purposes/types.
- Similar siblings: closures is structurally closest (active/past sections, secondary action button) but with different secondary flow (notify vs. activate).
- Extraction candidate: ActionModal primitive, shared readiness-checklist component (hub.supplies_stocked, etc.), CapacityBar, CheckboxGroup.

## Smells
- Largest file in the group (599 LOC) - two modals inline balloon the JSX.
- branch_id: 1 hardcoded placeholder with TODO comment "would need branch selector" (line 142).
- Role list differs from siblings (no "manager") with no documented reason - likely drift.
- Readiness checklist renders both Lucide icon AND literal check/cross characters (lines 330, 341, 352) - redundant a11y noise.
- Empty breadcrumb placeholder div.
- Hub purposes displayed as raw id strings ("emergency_shelter") instead of labels (line 310).
- activateForm is a parallel mini state blob that should be colocated with the modal component.

## Refactor difficulty: medium
## Notes
Most feature-complete page. Biggest LOC reduction opportunity once modals are extracted. Fix hardcoded branch_id as part of any refactor - currently creates hubs against branch 1 regardless of user's actual branch.
