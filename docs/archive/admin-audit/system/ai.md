# AI Controls
Path: /staff/admin/ai   File: src/pages/AdminAISettingsPage.tsx   LOC: 1392

## Shape
- Primary pattern: hybrid — 8-tab page (status | tools | guardrails | models | limits | config | test | audit) combining dashboards, CRUD list-tables, and a prompt-test form
- Auth wrapper: inline `useAuth` + effect role check → navigate('/')
- Layout wrapper: AdminShell (only page in sub-group using AdminShell rather than StaffLayout — inconsistent)
- Top-level hooks: useState(~22), useEffect(3), useCallback(1), useRef(1)
- Custom hooks used: useAuth, useNavigate, useTranslation
- Polling / interval: no (but uses `setTimeout` via `pullRefreshTimeoutRef` after model pulls)

## API surface
- Endpoints (~20 total, all via `api` client):
  - `/admin/ai/ollama/status`, `/admin/ai/configs`, `/admin/ai/stats`
  - `/admin/ai/configs/{key}` (PUT), `/admin/ai/test-generation` (POST), `/admin/ai/ollama/pull-model` (POST)
  - `/admin/ollama/guardrails` CRUD (GET/POST/PUT/DELETE)
  - `/admin/ollama/models/allowlist` CRUD
  - `/admin/ollama/usage-limits` CRUD
  - `/admin/ollama/tools` + `/tools/{id}/toggle`
  - `/ai-tools/admin/tools/{tool_id}` (PUT)
  - `/admin/ollama/usage-logs`, `/admin/ollama/usage-logs/summary`
- Fetch mechanism: `api` client (good)
- Error handling: toast.error, some Sentry.captureException, most catch blocks swallow `_err`
- Loading pattern: single `loading` boolean + `saving` + `testing` + `pulling`; lazy-load on tab switch

## Duplication signals
- Repeated boilerplate: 5 CRUD tabs (guardrails, models, limits, tools) have near-identical shape — fetch / list / edit modal / save / delete — each reimplemented
- Repeated boilerplate: 4 "edit modal" state slots (editingGuardrail / editingModel / editingLimit / editingTool) all doing the same dance
- Repeated boilerplate: `fetchGuardrails`/`fetchAllowedModels`/`fetchUsageLimits`/`fetchAiTools` are structural copies
- Similar siblings: LinkHealth has the same multi-tab fetch pattern
- Extraction candidate: `useCrudResource<T>(basePath)` hook exposing `{items, loading, create, update, remove, toggle}`; generic `<CrudTable columns rows onEdit onDelete>`; shared `<EditModal>` primitive

## Smells
- 1392 LOC, 22+ useStates — classic god-component; would split into 8 tab components
- Uses `AdminShell` while every other System page uses `StaffLayout` — stylistic drift
- Some config endpoints use `/admin/ai/ollama/...` while CRUD uses `/admin/ollama/...` — backend path inconsistency leaks into frontend
- Unused state destructure `const [, setConfigs]` — setter-only pattern indicates dead reads
- `eslint-disable react-hooks/exhaustive-deps` on fetchCoreData and lazy-load effect
- Has its own local `SectionCard`, `Label`, `InputField`, `TextArea`, `PrimaryButton` components — exactly the primitives that should be project-wide
- No optimistic updates; every mutation followed by full refetch
- The `test` tab is a miniature playground embedded in a settings page — questionable composition

## Refactor difficulty: hard
Biggest cognitive load in sub-group. Split into: `AIOllamaStatusTab`, `AIToolsTab`, `AIGuardrailsTab`, `AIModelsTab`, `AILimitsTab`, `AIConfigTab`, `AITestTab`, `AIAuditTab` + `useCrudResource` + shared primitives. Also align with StaffLayout and the CRUD table pattern used elsewhere in the app.

## Notes
- Local `SectionCard`/`InputField`/`Label`/`TextArea`/`PrimaryButton` are the closest thing to a component library in this sub-group — hoist them to `components/ui/` during refactor.
- The 5 CRUD tabs are the single biggest generic-CRUD opportunity in the System sub-group (maybe the whole admin surface).
