## Beta Invites
Path: /staff/admin/beta-invites
File: src/pages/AdminBetaInvitesPage.tsx
LOC: 303

### Shape
- Primary pattern: hybrid (form + list-table)
- Auth wrapper: none (route-level guard; no in-component role check)
- Layout wrapper: StaffLayout
- Top-level hooks: useState(9), useEffect(1), useCallback(1), useMemo(0)
- Custom hooks used: none

### API surface
- Endpoints:
  - GET beta-invites/?status=...
  - POST beta-invites/generate
  - POST beta-invites/generate-batch
  - DELETE beta-invites/{id}
- Fetch: centralized api client (api.get/post/delete)
- Error handling: local flash() helper with inline banner + auto-clear timer
- Loading pattern: single loading boolean; table shows inline Loading / empty row

### Duplication signals
- Toast-replacement banner (flash + setTimeout) — local, not shared
- Status badge color map — same shape in many tables
- Tailwind input/button class strings duplicated across every form field
- Candidate for extraction: yes — StatusBadge, form primitives, useFlash (or just use react-hot-toast already used elsewhere)

### Smells
- Reinvents toasts instead of react-hot-toast (used by sibling People pages)
- Class-string sprawl on inputs/buttons (no shared input component)
- No in-component auth guard
- i18n: zero — all strings hardcoded English (newest file, least translated)

### Refactor difficulty: easy

### Notes
- Newest and tightest file in this group. Single component, one typed Invite
  interface, one load() via useCallback, clean CRUD handlers, no dead state,
  no tabs. Good template shape.
- Not a drop-in template: lacks i18n, lacks toast standardization, lacks auth
  guard, and the flash banner pattern diverges from the rest of the app.
- Great bones, but needs standardization on shared primitives first.
