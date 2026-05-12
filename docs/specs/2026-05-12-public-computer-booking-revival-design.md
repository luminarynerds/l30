<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Public Computer Booking — Orphan Component Revival

**Date:** 2026-05-12
**Status:** Draft / Request for Comment
**Owner:** Sam
**Branch:** `feat/public-computer-booking-revival`

## Summary

Three frontend components in `frontend/src/components/` are zero-reference:
`ComputerReservationCard.tsx`, `ComputerSessionTimer.tsx`, `GuestPassForm.tsx`.
They are not an unwired greenfield feature — the public computer booking
domain is already fully wired end-to-end (backend, patron page, staff page,
admin page). The orphans are **richer alternates** to simpler wired
counterparts (timer, station card) plus one genuine gap (staff guest pass
form).

This spec wires all three into their natural homes in a single PR, deletes
the superseded duplicates, and adds test coverage.

## Current state (verified)

**Backend (already complete):** `backend/app/api/v1/computers.py` exposes
all needed endpoints — `/computers/reservations/book`, `/sessions/extend`,
`/sessions/end`, `/guest-passes`, `/staff/guest-passes`, etc. No backend
changes.

**Frontend (already wired):**

| Page | Route | Feature flag |
|------|-------|--------------|
| `ComputersPage.tsx` (patron) | `/computers` | `tech_services_enabled` |
| `StaffComputersPage.tsx` | `/staff/computers` | `tech_services_enabled` |
| `AdminComputersPage.tsx` | `/staff/admin/computers` | — |

`features/computers/` contains: `StationList`, `BookingCalendar`,
`ActiveSession`, `ReservationCard`, `WaitlistStatus`, `useAvailability`,
`useComputerSessions`. `StationList` is consumed by `ComputersPage`,
`features/patron/PatronDashboard.tsx`, and
`features/patron/NotificationPanel.tsx` — three call sites to keep working
after rewrite.

**Orphan components:**

| Orphan | LOC | Relationship to wired code |
|--------|-----|----------------------------|
| `ComputerReservationCard` | 179 | Richer per-station card with duration picker; replaces thin row in `StationList` |
| `ComputerSessionTimer` | 165 | Richer than `ActiveSession` (countdown, 5-min warning, extend/logoff buttons); supersedes `ActiveSession` |
| `GuestPassForm` | 208 | No counterpart; fills the empty `guests` tab on `StaffComputersPage` |

## Design

### File moves and deletions

Move orphans into the feature folder, rename for namespacing where it
helps clarity:

| From | To |
|------|-----|
| `frontend/src/components/ComputerReservationCard.tsx` | `frontend/src/features/computers/ComputerReservationCard.tsx` |
| `frontend/src/components/ComputerSessionTimer.tsx` | `frontend/src/features/computers/SessionTimer.tsx` |
| `frontend/src/components/GuestPassForm.tsx` | `frontend/src/features/computers/GuestPassForm.tsx` |

Delete after replacement is wired and tests pass:

- `frontend/src/features/computers/ActiveSession.tsx` (superseded by `SessionTimer`)
- `frontend/src/features/computers/StationList.tsx` is **rewritten in place**, not deleted: its three callers (`ComputersPage`, `PatronDashboard`, `NotificationPanel`) keep importing `StationList`, but its internal rendering changes to map stations through `ComputerReservationCard`. This preserves call sites and avoids touching unrelated dashboards. The dashboard call sites only need a compact-mode prop if the new card is too tall for their layouts — verify visually during implementation; add a `compact` prop only if needed.

### Per-component wiring

**1. `ComputerReservationCard` in patron `ComputersPage`**

- `StationList` internals: replace per-row markup with a CSS grid (responsive: 1 col mobile, 2 col tablet, 3 col desktop) mapping `stations` → `<ComputerReservationCard computer={s} isAvailable={s.status === 'available'} onReserve={handleReserve} />`.
- New handler in `ComputersPage`:
  ```ts
  const handleReserve = async (computerId: number, startTime: Date, duration: number) => {
    try {
      await createReservation(computerId, startTime.toISOString(), duration)
      toast.success(t('toast.computers.reservationCreated'))
      await fetchReservations()
      setTab('session')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('toast.computers.failedToCreateReservation'))
    }
  }
  ```
- Remove the "Tip: Select a computer first" warning on the Book tab — booking is now per-card.
- Drop the `selectedComputer` state entirely. It is currently dead (setter is underscore-prefixed `_setSelectedComputer`, never called), which means the existing Book-tab slot-select handler always falls through to its error path — clicking a calendar slot today cannot produce a reservation. After this PR, `BookingCalendar` is rendered with `computerId={undefined}` and per-card booking is the primary flow.
- `BookingCalendar` tab stays (different use case: book a future slot, not now).
- The orphan card uses an internal `useState` for `selectedTime: Date | null`. If `selectedTime` is null at submit, default to `new Date()` (start-now booking). Add `min` to any time inputs so past times are rejected by the browser.

**2. `SessionTimer` in patron `ComputersPage` "My Session" tab**

- Replace `<ActiveSession />` with conditional render of `<SessionTimer session={currentSession} onExtensionRequest={handleExtend} onLogoff={handleLogoff} />` when `currentSession` is non-null.
- Handlers:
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
- **Shape adapter:** `useComputerSessions.currentSession` is typed as `Reservation` and the timer expects `ComputerSession` (`session_start_time` + `session_end_time`). During implementation, inspect what `/sessions/current` actually returns. Two cases:
  - If the response includes `session_start_time`/`session_end_time`: build a local mapper at the call site that maps reservation fields to the timer's expected shape (e.g., `actual_start_time` → `session_start_time`, `extended_until ?? reserved_end_time` → `session_end_time`). Keep the mapper inline in `ComputersPage`, not in the hook — the hook stays patron-domain-typed.
  - If shapes are compatible already: pass through directly.
- Delete `features/computers/ActiveSession.tsx`.

**3. `GuestPassForm` in `StaffComputersPage` "guests" tab**

- New thin hook `features/computers/useGuestPasses.ts`:
  ```ts
  export function useGuestPasses() {
    const [passes, setPasses] = useState<GuestPass[]>([])
    const list = useCallback(async () => {
      const data = await api.get(`${API_BASE}/computers/staff/guest-passes`)
      setPasses(data.items || [])
    }, [])
    const create = useCallback(async (data: GuestPassCreate) => {
      const result = await api.post(`${API_BASE}/computers/guest-passes`, data)
      await list()
      return result
    }, [list])
    return { passes, list, create }
  }
  ```
- `StaffComputersPage` `guests` tab body: two-column layout —
  - Left: `<GuestPassForm onSubmit={handleCreate} isLoading={...} />`
  - Right: list of recently-issued passes (pass code, guest name, sessions remaining, issued_at). Empty state if none.
- On success, toast with the generated `pass_code` and a "Copy" button (use `navigator.clipboard.writeText`; fall back to manual select if unavailable).
- **A11y fix in form:** replace the `alert("Please enter guest name")` call with inline `<p role="alert">` error state next to the name field. Existing alert is an a11y regression.
- The form currently calls `clean()` from `@/lib/utils` to strip empty strings — verify that helper exists; it does (used widely).

### i18n

- `GuestPassForm` already uses `t('placeholder.guestPassForm.*')` keys. Verify the following exist in `frontend/src/i18n/locales/en.json` (and add if missing):
  - `placeholder.guestPassForm.fullName`
  - `placeholder.guestPassForm.emailexamplecom`
  - `placeholder.guestPassForm.5551234567`
- Verify or add `toast.computers.*` keys: `reservationCreated`, `failedToCreateReservation`, `sessionExtended`, `failedToExtend`, `sessionEnded`, `failedToEnd`.
- `ComputerReservationCard` and `SessionTimer` currently have hardcoded English strings (e.g., "Time remaining", "5 minutes remaining!", "Extend Session", "Log Off"). Add `t()` calls and corresponding keys under `computers.card.*` and `computers.timer.*`. This is an i18n parity improvement, not just wiring.

### Tests (Vitest + React Testing Library)

Add the following test files in the same feature folder, matching repo
convention (`*.test.tsx` co-located with the component):

- `features/computers/ComputerReservationCard.test.tsx`
  - Renders computer name, type label, accessibility icons when present.
  - Duration picker change updates submitted duration.
  - Submit calls `onReserve` with `(computer.id, Date, duration)`.
  - When `isAvailable={false}`, reserve button is disabled and announces "unavailable" to screen readers.

- `features/computers/SessionTimer.test.tsx`
  - With `vi.useFakeTimers()`, advance by 1s and confirm countdown decrements.
  - When time remaining < 5min, renders the warning role=alert.
  - When remaining = 0, renders expired state and the "Log Off Now" button.
  - Extend button click calls `onExtensionRequest`.
  - Logoff button click calls `onLogoff`.

- `features/computers/GuestPassForm.test.tsx`
  - Submit with empty name renders inline error (no alert dialog).
  - Submit with valid data calls `onSubmit` with cleaned payload (no empty strings, no empty `allowed_computer_types` array).
  - Toggling computer-type checkboxes mutates `allowed_computer_types`.
  - `isLoading={true}` disables submit.

- `features/computers/useGuestPasses.test.ts`
  - `list()` fetches and stores passes from `/staff/guest-passes`.
  - `create()` POSTs to `/guest-passes` and re-fetches.

### Manual verification

After deploy to a dev container (or local frontend pointed at remote API):

1. **Patron flow** (logged in as a patron with `tech_services_enabled`):
   - Visit `/computers`. Confirm grid of `ComputerReservationCard`s renders.
   - Click reserve on one card — toast appears, tab auto-switches to "My Session".
   - Confirm `SessionTimer` renders with countdown.
   - Click "Extend Session" — toast confirms; end time updates.
   - Click "Log Off" — session clears, returns to empty state.
2. **Staff flow** (logged in as staff):
   - Visit `/staff/computers`, click `guests` tab.
   - Submit name-only form — pass code generated, toast with copy button.
   - Confirm pass appears in the right-column list.
   - Submit form with empty name — inline error, no browser alert.
3. **Dashboard regression check:**
   - Visit patron dashboard — confirm `StationList` still renders correctly in its compact context.

## Risks and mitigations

- **Parallel agents on shared remote.** All work happens in
  `/opt/l30-public-computer-revival` worktree on branch
  `feat/public-computer-booking-revival`. Confine edits to:
  `frontend/src/features/computers/**`, `frontend/src/pages/ComputersPage.tsx`,
  `frontend/src/pages/StaffComputersPage.tsx`,
  `frontend/src/i18n/locales/en.json`. Do not touch global shared files.
- **`currentSession` shape mismatch.** Verify before swapping `ActiveSession`.
  Inline mapper at call site if needed. Cheap to inspect.
- **`StationList` callers.** `PatronDashboard` and `NotificationPanel` may
  render `StationList` in narrow containers. If the richer card is too tall,
  add an optional `compact` prop (mini variant for dashboard contexts).
  Defer this until verified visually.
- **`prop-types` regression.** Recent fix restored `prop-types` to
  `package.json`. Do not use `PropTypes`; pure TypeScript types only.
- **Pre-commit hook OOMs the VPS.** Per project memory, do not run the
  a11y pre-commit hook on the shared host. Commit with `--no-verify` after
  running targeted `tsc --noEmit` and `eslint` on changed files inline.

## Scope guard (explicit YAGNI)

Out of scope:

- Walk-in card variant, kiosk mode.
- Payment / fee handling for extensions.
- Time-zone branch selection in the reservation card.
- Floor-view socket integration on the patron card (orphan doesn't subscribe).
- Any changes to `BookingCalendar`, `AdminComputersPage`, the WebSocket
  floor-view code, or backend endpoints.
- A separate "Browse & Book" tab on `ComputersPage`.

## PR size estimate

~600-900 net lines: file moves (no LOC change), ~150 lines wiring +
adapter logic, ~250 lines tests, ~50 lines i18n. One PR.
