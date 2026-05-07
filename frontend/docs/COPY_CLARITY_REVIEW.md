<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Copy Clarity Review

## Scope
Reviewed user-facing UI text with emphasis on:
- Button labels
- Error messages
- Help text
- Empty states
- Confirmations

Primary sources:
- `frontend/src/i18n/translations/en.json`
- `frontend/src/pages/StreamingPage.tsx`

## Clarity issues identified

1. **Ambiguous action label**: `common.submit` was `Send`, which is unclear outside messaging contexts.
2. **Jargon-heavy auth term**: `Send magic link` and supporting description assumed users understand "magic link."
3. **Input modality bias**: `Click to view details` excludes touch and keyboard interaction language.
4. **Colloquial shorthand**: `~{time} read` was terse and unclear for some readers.
5. **Dense troubleshooting sentence**: temporary issue copy used a numeric range style and long sentence flow.
6. **Streaming tab wording**: `My Limits` lacked context about what limits are shown.
7. **Empty state context**: `No active checkouts` was abrupt and lacked user framing.
8. **History label ambiguity**: `Recent History` did not specify domain (checkout vs search vs activity).
9. **Fragment label**: `remaining` appeared without context in limit cards.
10. **Error specificity**: search failure message was generic and action-oriented wording was limited.

## Updates applied
- Replaced ambiguous and jargon-heavy strings with clearer user-centered language.
- Improved accessibility-neutral wording ("Select" instead of "Click").
- Added context to limit and history labels in streaming UI.
- Improved empty state and search error copy for clarity.
