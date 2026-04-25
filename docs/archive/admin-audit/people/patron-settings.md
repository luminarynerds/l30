## Patron Settings
Path: /staff/admin/patron-settings
File: src/pages/AdminPatronSettingsPage.tsx
LOC: 561

### Shape
- Primary pattern: settings-form (5 sections: types, registration, card policies, privacy, communication)
- Auth wrapper: none (trusts route guard)
- Layout wrapper: StaffLayout (broken nesting — StaffLayout opens with trailing text on same line as a max-w-5xl div, line 164)
- Top-level hooks: useState(7), no useEffect, no useCallback, no useMemo
- Custom hooks used: none (imports t directly from @/i18n singleton)

### API surface
- Endpoints called: NONE — entire page is client-side state seeded from hardcoded defaults
- Save button calls toast('Preview only — changes not saved (backend pending)')
- Error handling: n/a
- Loading pattern: none

### Duplication signals
- renderToggle() local helper is functionally identical to toggleButton() in AdminStaffSettingsPage — classic copy-paste
- safeInt() helper is duplicated verbatim in AdminStaffSettingsPage:6
- Section shell (icon + h2 + white card + grid of fields) repeated 5 times here and again in sibling settings pages
- Long lists of toggle rows with spread-update pattern (set({ ...state, [field]: !state[field] })) is repeated per section
- Candidate for extraction: yes — SettingsSection, ToggleRow, NumberFieldRow, SelectFieldRow, safeInt, useSettingsGroup<T>()

### Smells
- No backend integration: the page is a mockup with hardcoded defaultPatronTypes array (line 53–63). Persistent fiction in the admin UI.
- No auth guard
- Mixed i18n: imports { t } as a singleton (not via hook) — works but inconsistent with other pages using useTranslation()
- 4 separate state objects + 4 near-identical toggle helpers (toggleRegistration, toggleCardPolicy, togglePrivacy, toggleCommunication) — textbook consolidation candidate
- JSX indentation bug: StaffLayout opening tag has sibling div on same line
- renderToggle is a render-prop via function call but has no aria-checked/role="switch" — a11y issue
- Hardcoded COPPA/patron-type business logic in UI defaults (line 53–63) — should be seeded from backend

### Refactor difficulty: hard (blocked on backend wiring, not just UI)

### Notes
- This page is NOT production-functional — it's a static mock. Refactoring the
  UI without wiring a real API is cosmetic. Design doc should treat this as
  "needs backend first" before any extraction work pays off.
- Strong shared-primitive case: ToggleRow + SettingsSection would collapse this
  to ~40% of its current LOC and also cover AdminStaffSettingsPage and most
  other config pages.
