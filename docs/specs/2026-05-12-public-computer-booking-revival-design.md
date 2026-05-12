<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Public Computer Booking — Orphan Component Revival

**Date:** 2026-05-12
**Status:** Draft / Request for Comment (revised after senior dev review)
**Owner:** Sam
**Branch:** `feat/public-computer-booking-revival`

## Summary

Three frontend components in `frontend/src/components/` are zero-reference:
`ComputerReservationCard.tsx`, `ComputerSessionTimer.tsx`, `GuestPassForm.tsx`.
They are not an unwired greenfield feature — the public computer booking
domain is already fully wired end-to-end (backend, patron page, staff page,
admin page). The orphans are **richer alternates** to wired counterparts
plus one genuine gap (staff guest pass UI inline panel).

This spec wires all three into their natural homes in a single PR, refactors
existing smart containers to delegate UI to the orphans, and adds test
coverage.

## Current state (verified)

**Backend (already complete):** `backend/app/api/v1/computers.py` exposes
all needed endpoints. `/sessions/current`, `/sessions/extend`, `/sessions/end`
return `BookingSessionResponse` (alias for `SessionResponse` in
`schemas/computer_booking.py` lines 85–94), with fields: `id`, `computer_id`,
`reserved_start_time`, `reserved_end_time`, `status`, `actual_start_time`
(nullable until check-in), `extensions_used`, `extended_until`,
`minutes_remaining`. No fields named `session_start_time` /
`session_end_time`. No backend changes in this PR.

**Frontend (already wired):**

| Page | Route | Feature flag |
|------|-------|--------------|
| `ComputersPage.tsx` (patron) | `/computers` | `tech_services_enabled` |
| `StaffComputersPage.tsx` | `/staff/computers` | `tech_services_enabled` |
| `AdminComputersPage.tsx` | `/staff/admin/computers` | — |

`features/computers/` contains: `StationList`, `BookingCalendar`,
`ActiveSession`, `ReservationCard`, `WaitlistStatus`, `useAvailability`,
`useComputerSessions`.

**Component call-site map (verified by reading imports):**

- `StationList`: **one** caller — `pages/ComputersPage.tsx`.
- `ActiveSession`: **two** callers — `pages/ComputersPage.tsx`,
  `features/patron/PatronDashboard.tsx:7,30`.
- `useComputerSessions`: used by `ComputersPage`,
  `features/patron/NotificationPanel.tsx:9` (for alert generation), and
  `ActiveSession` itself.

**Orphan components:**

| Orphan | LOC | Relationship to wired code |
|--------|-----|----------------------------|
| `ComputerReservationCard` | 179 | Richer per-station card with duration picker; will become the per-station rendering inside `StationList` |
| `ComputerSessionTimer` | 165 | Richer UI than `ActiveSession`'s inline timer (countdown, 5-min warning, extend/logoff buttons with progress bar); will become the presentational layer inside `ActiveSession` |
| `GuestPassForm` | 208 | Replaces the inline staff-side guest-pass modal in `StaffComputersPage` |

**Existing staff guest-pass implementation (to be removed):**

`pages/StaffComputersPage.tsx` already has a working but thin inline
guest-pass modal: `showGuestModal` state (line 293), `guestForm` state
(line 294), `handleCreateGuestPass` (line 571), and modal JSX (lines
1297+). This PR replaces it with `GuestPassForm` inlined as a permanent
panel in the `guests` tab, with a `useGuestPasses` hook for the API
calls.

## Design

### File moves

Move orphans into the feature folder:

| From | To |
|------|-----|
| `frontend/src/components/ComputerReservationCard.tsx` | `frontend/src/features/computers/ComputerReservationCard.tsx` |
| `frontend/src/components/ComputerSessionTimer.tsx` | `frontend/src/features/computers/SessionTimer.tsx` |
| `frontend/src/components/GuestPassForm.tsx` | `frontend/src/features/computers/GuestPassForm.tsx` |

**No file deletions.** Both `ActiveSession.tsx` and `StationList.tsx` are
kept and have their internals rewritten to delegate UI to the orphans.
This preserves both call sites for `ActiveSession` (`ComputersPage` and
`PatronDashboard`) and the single call site for `StationList`
(`ComputersPage`) without touching their import lines.

### Per-component wiring

**1. `ComputerReservationCard` in `StationList`**

`StationList.tsx` internals: replace per-row markup with a responsive CSS
grid (1 col mobile, 2 col tablet, 3 col desktop) that maps `stations` →
`<ComputerReservationCard computer={s} isAvailable={s.status === 'available'} onReserve={handleReserve} />`.

`ComputersPage.tsx` changes:

- Wire a `handleReserve` prop down to `StationList`, or have `StationList`
  consume `useComputerSessions` directly and own the booking call. Prefer
  keeping data flow in `ComputersPage` (one place, easier to reason about);
  pass `handleReserve` down.
- Remove the "Tip: Select a computer first" warning on the Book tab.
- Delete the `selectedComputer` state entirely. It is currently dead
  (setter is `_setSelectedComputer`, never called), so the Book-tab
  slot-select handler always falls through to its error path. After this
  change, `BookingCalendar` is rendered with `computerId={undefined}` and
  per-card booking is the primary flow.

`ComputerReservationCard.tsx` internal fixes (applied at move time):

- **Initialize `selectedTime` to `new Date()`** on mount so the button is
  always submittable. Current code initializes to `null` and the button
  is gated by `disabled={!selectedTime}` (line 170) which blocks the
  natural "book this now" flow. After the fix, replace that guard with
  `disabled={!isAvailable}`.
- Add `min` attribute on any datetime input so past times are rejected
  by the browser.
- Replace hardcoded English strings with `t()` calls (see i18n section).

**2. `SessionTimer` inside `ActiveSession` (smart container refactor)**

`ActiveSession.tsx` keeps its smart-container role: it continues to call
`useComputerSessions` for `currentSession`, `extendSession`, `endSession`
(and `fetchCurrentSession` on mount). Its body is rewritten to:

1. Compute the mapped session object from `currentSession`:
   ```ts
   const mappedSession = currentSession ? {
     ...currentSession,
     session_start_time: currentSession.actual_start_time ?? currentSession.reserved_start_time,
     session_end_time: currentSession.extended_until ?? currentSession.reserved_end_time,
   } : null
   ```
   The `actual_start_time` fallback to `reserved_start_time` is
   load-bearing: `actual_start_time` is null until check-in, and
   `SessionTimer.getProgressPercentage()` would divide by NaN otherwise.
2. Render `<SessionTimer session={mappedSession} onExtensionRequest={handleExtend} onLogoff={handleLogoff} />` when `mappedSession` is non-null.
3. Handlers:
   ```ts
   const handleExtend = async () => {
     try { await extendSession(30); toast.success(t('toast.computers.sessionExtended')) }
     catch (err) { toast.error(err instanceof Error ? err.message : t('toast.computers.failedToExtend')) }
   }
   const handleLogoff = async () => {
     try { await endSession(); toast.success(t('toast.computers.sessionEnded')) }
     catch (err) { toast.error(err instanceof Error ? err.message : t('toast.computers.failedToEnd')) }
   }
   ```
4. Preserve the loading skeleton (existing line 35) and the null-render
   (existing line 36).

Both `<ActiveSession />` call sites (`ComputersPage`, `PatronDashboard`)
stay untouched. The visual treatment for the dashboard slot becomes the
richer timer with progress bar — visually verify it fits the dashboard's
two-column grid; if too tall, add an optional `compact` prop on
`SessionTimer` that suppresses the progress bar and condenses spacing.

`SessionTimer.tsx` internal fixes (applied at move time):

- Replace the hardcoded "5 minutes remaining!" warning text with an
  interpolated value driven by the actual threshold constant (currently
  hardcoded `5 * 60 * 1000` at line 32). Extract `WARNING_THRESHOLD_MS`
  to a named constant and have the message say
  `t('computers.timer.minutesRemaining', { minutes: Math.ceil(timeRemaining / 60000) })`.
- Replace remaining hardcoded English strings with `t()` calls.

**3. `GuestPassForm` in `StaffComputersPage` `guests` tab**

New thin hook `features/computers/useGuestPasses.ts`:
```ts
export function useGuestPasses() {
  const [passes, setPasses] = useState<GuestPass[]>([])
  const [loading, setLoading] = useState(false)
  const list = useCallback(async () => {
    setLoading(true)
    try {
      const data = await api.get(`${API_BASE}/computers/staff/guest-passes`)
      setPasses(data.items || [])
    } finally { setLoading(false) }
  }, [])
  const create = useCallback(async (data: GuestPassCreate) => {
    const result = await api.post(`${API_BASE}/computers/guest-passes`, data)
    await list()
    return result
  }, [list])
  return { passes, loading, list, create }
}
```

`StaffComputersPage.tsx` changes (explicit removals — current code is at
the listed line numbers):

- Remove: `showGuestModal` state at line 293, `setShowGuestModal` usages,
  `guestForm` state at line 294, `setGuestForm` usages, the
  `handleCreateGuestPass` handler at line 571, the
  "Issue Guest Pass" trigger button at line 966, and the inline modal JSX
  starting at line 1297 through its closing tag.
- Add: `import { GuestPassForm } from '../features/computers/GuestPassForm'`
  and `import { useGuestPasses } from '../features/computers/useGuestPasses'`.
- In the `guests` tab body, two-column layout:
  - Left: `<GuestPassForm onSubmit={handleCreate} isLoading={createLoading} />`
  - Right: list of recently-issued passes from `passes` (pass_code, guest_name, sessions_remaining, issued_at). Empty state if none.
- `handleCreate` (replaces `handleCreateGuestPass`): calls
  `create(data)`, toasts with the generated `pass_code` plus a "Copy"
  button using `navigator.clipboard.writeText(pass_code)`.

`GuestPassForm.tsx` internal fixes (applied at move time):

- **Replace `alert("Please enter guest name")` with an inline `<p role="alert">`** next to the name field (a11y regression in current code).
- Replace remaining hardcoded English strings with `t()` calls. The
  existing `t('placeholder.guestPassForm.*')` keys are confirmed to exist
  in `frontend/src/i18n/translations/en.json` (lines 10818-10822).

### i18n

i18n bundle path is **`frontend/src/i18n/translations/en.json`** (not
`locales/`).

**Verified absent — add these toast keys under `toast.computers`:**

- `sessionExtended`: "Session extended by 30 minutes"
- `sessionEnded`: "Session ended"
- `failedToExtend`: "Failed to extend session"
- `failedToEnd`: "Failed to end session"

**Verified present — reuse, do not duplicate:**

- `toast.computers.reservationCreated`
- `toast.computers.reservationCancelled`
- `toast.computers.failedToCreateReservation`
- `toast.computers.failedToCancelReservation`
- `placeholder.guestPassForm.fullName`
- `placeholder.guestPassForm.emailexamplecom`
- `placeholder.guestPassForm.5551234567`

**New key namespaces — add:**

- `computers.card.*`: labels for computer type chips, accessibility icons, duration picker options, "Reserve" button, "Unavailable" state, etc. Pull all hardcoded English from `ComputerReservationCard.tsx` into keys here.
- `computers.timer.*`: "Session Time", "Time remaining", "Started", "Ends", "Extend Session", "Log Off", "Log Off Now", and `minutesRemaining` (interpolated: "{minutes} minutes remaining! Consider extending your session."), "Your session has expired. Please log off."
- `computers.guestPass.*`: form labels for the panel ("Issue Guest Pass", "Guest Name", "Email (optional)", "Phone (optional)", "Max Sessions", "Max Duration per Session", "Computer Types"), submit button, and copy-pass-code toast text.
- `computers.recentPasses.*`: column headers for the right-column list (Pass Code, Guest Name, Sessions, Issued).

Add the corresponding keys to the other locale bundles
(`ar.json`, `fr.json`, `de.json`, `zh.json`, `ru.json`, `es.json`) with
English fallback values — repo convention is to require all locales to
have the same key set even if untranslated.

### Tests (Vitest + React Testing Library)

Co-locate test files as `*.test.tsx` next to the components in
`frontend/src/features/computers/`. Check the repo's existing test
patterns before writing — look for any `*.test.{ts,tsx}` files in
`frontend/src/` for the conventional fake-timer setup. If no convention
is established, use:

```ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
```

- `ComputerReservationCard.test.tsx`
  - Renders computer name, type label, accessibility icons when present.
  - Default `selectedTime` is set on mount (button is enabled when `isAvailable={true}`).
  - Duration picker change updates submitted duration.
  - Submit calls `onReserve` with `(computer.id, Date, duration)`.
  - When `isAvailable={false}`, reserve button is disabled.

- `SessionTimer.test.tsx`
  - With `vi.useFakeTimers()`, advance by 1s and confirm countdown decrements.
  - When time remaining < 5min, renders the warning role=alert with the actual minute value.
  - When remaining = 0, renders expired state and the "Log Off Now" button.
  - Extend button click calls `onExtensionRequest`.
  - Logoff button click calls `onLogoff`.
  - Progress bar reads the start/end shape correctly (no NaN when `session_start_time` is supplied).

- `GuestPassForm.test.tsx`
  - Submit with empty name renders inline error (no alert dialog).
  - Submit with valid data calls `onSubmit` with cleaned payload (no empty strings, no empty `allowed_computer_types` array).
  - Toggling computer-type checkboxes mutates `allowed_computer_types`.
  - `isLoading={true}` disables submit.

- `useGuestPasses.test.ts`
  - `list()` fetches and stores passes from `/staff/guest-passes`.
  - `create()` POSTs to `/guest-passes` and re-fetches.

- `ActiveSession.test.tsx` (update the existing test if one exists; add otherwise)
  - Maps reservation shape to timer shape with `actual_start_time` fallback to `reserved_start_time`.
  - When `currentSession` is null, renders nothing.
  - Extend/end handler wiring fires the toast on success.

### Manual verification

After deploy to a dev container (or local frontend pointed at remote API):

1. **Patron flow** (logged in as a patron with `tech_services_enabled`):
   - Visit `/computers`. Confirm grid of `ComputerReservationCard`s renders.
   - Click reserve on one card — toast appears, tab auto-switches to "My Session".
   - Confirm the new `SessionTimer` (via `ActiveSession`) renders with countdown and progress bar.
   - Click "Extend Session" — toast confirms; end time updates.
   - Click "Log Off" — session clears, returns to empty state.
2. **Staff flow** (logged in as staff):
   - Visit `/staff/computers`, click `guests` tab.
   - Submit name-only form — pass code generated, toast with copy button.
   - Confirm pass appears in the right-column list.
   - Submit form with empty name — inline error, no browser alert.
3. **Dashboard regression check:**
   - Visit patron dashboard. Confirm `<ActiveSession />` slot still renders correctly in the dashboard's two-column grid. Verify visually that the richer timer fits; add a `compact` prop on `SessionTimer` only if needed.

## Risks and mitigations

- **Parallel agents on shared remote.** All work happens in
  `/opt/l30-public-computer-revival` worktree on branch
  `feat/public-computer-booking-revival`. Confine edits to:
  `frontend/src/features/computers/**`, `frontend/src/pages/ComputersPage.tsx`,
  `frontend/src/pages/StaffComputersPage.tsx`,
  `frontend/src/i18n/translations/*.json`. Do not touch global shared files.
- **`prop-types` regression.** Recent fix restored `prop-types` to
  `package.json`. Use pure TypeScript types only — no `PropTypes`.
- **Pre-commit hook OOMs the VPS.** Per project memory, do not run the
  a11y pre-commit hook on the shared host. Commit with `--no-verify` after
  running targeted `tsc --noEmit` and `eslint` on changed files inline.
- **Dashboard visual fit.** The new `SessionTimer` is taller than the
  current inline timer. Visually verify the dashboard slot. If too tall,
  add `compact` prop on `SessionTimer` — gates the progress bar and tightens
  spacing.
- **Locale fanout.** Adding keys requires updating all locale bundles.
  Forgetting a locale produces fallback-string display. Use the same English
  values across all bundles in this PR; translation can come later.
- **i18n bundle is large.** `en.json` is the single source of truth and is
  edited by many agents simultaneously. Touch only the four leaves listed
  above (`toast.computers.*` additions) and the new `computers.*` subtree.
  Do not reorder unrelated keys.

## Scope guard (explicit YAGNI)

Out of scope:

- Walk-in card variant, kiosk mode.
- Payment / fee handling for extensions.
- Time-zone branch selection in the reservation card.
- Floor-view socket integration on the patron card.
- Any changes to `BookingCalendar`, `AdminComputersPage`, the WebSocket
  floor-view code, or backend endpoints.
- A separate "Browse & Book" tab on `ComputersPage`.
- Real translation work for the locale bundles (English fallback strings
  acceptable for this PR).

## PR size estimate

~600-1000 net lines: file moves (no LOC change), ~250 lines wiring +
adapter logic, ~300 lines tests, ~100 lines i18n (across 7 locale
bundles). One PR.
