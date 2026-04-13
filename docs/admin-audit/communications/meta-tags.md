# Meta Tags
Path: /staff/admin/meta-tags   File: src/pages/AdminMetaTagsPage.tsx   LOC: 546

## Shape
- Primary pattern: list-table + modal CRUD (only non-settings-form in the group)
- Auth wrapper: none (inline role-check useEffect)
- Layout wrapper: StaffLayout
- Top-level hooks: useState(9), useEffect(2), useCallback(1), useMemo(0)
- Custom hooks used: useAuth, useNavigate, useTranslation

## API surface
- GET `/meta-tags` → `{tags: MetaTag[]}`
- POST `/meta-tags` (create)
- PUT `/meta-tags/{id}` (update)
- DELETE `/meta-tags/{id}` (via ConfirmDialog)
- Fetch mechanism: raw `fetch` + manual Bearer (same as SMS/Social)
- Error handling: try/catch + toast.error
- Loading pattern: `isLoading` + per-section spinners; `isDeleting` / `isSaving` button spinners

## Duplication signals
- `formData` is a duplicate-shape of `MetaTag` — two interfaces with overlapping fields (MetaTagFormData vs MetaTag); candidate for `Omit<MetaTag,'id'|'is_active'|'created_at'|'updated_at'>` derivation
- Open-create and open-edit functions seed formData via copy-paste (11 fields each, duplicated defaults)
- 11 text/textarea/select inputs with identical markup — textbook `<FormField>` case
- Modal pattern (fixed inset-0 bg-black/50 etc.) duplicated across many admin pages (not just this group)
- List row layout similar to "Templates" tab in SMS page
- Extraction candidates: `AdminListPage<T>`, `AdminModalForm<T>`, `AdminFormField`, `useAdminCrud<T>(endpoint)`

## Smells
- `formData` useState with 11 string fields instead of a single `setField(k,v)` helper — every input does full object spread
- Create vs Edit seeded defaults diverge subtly (both hard-code `summary_large_image` / `"index, follow"`)
- No validation beyond `page_path && page_name` required-check
- No pagination — filters client-side on `metaTags.filter(...)` (unbounded GET)
- Delete flow uses `ConfirmDialog` (good) but edit/cancel has no dirty-check confirmation
- Modal is `max-h-[90vh] overflow-auto` but form sections are long → no sticky footer
- `is_active` displayed in list but not editable in form (no toggle)
- Inconsistent icon import: `Image` from lucide shadows the DOM `Image` global

## Refactor difficulty: medium

## Notes
Only CRUD-style page in the Communications group. Its form-state pattern (formData spread on every keystroke) is the worst offender. Strong candidate for `useAdminCrud<MetaTag>()` + react-hook-form migration. Modal dialog can be shared via `<AdminFormModal>`.
