# Staff Coordination Feature Check (LSC)

This audit checks whether LSC currently supports the requested staff coordination features.

## Summary

| Requested feature | Status | Evidence |
|---|---|---|
| Current desk coverage display | **Partial** | Fair Scheduling dashboard shows open call-outs and a coverage tab, but no explicit front-desk/desk-station live roster view. |
| Shift handoff notes | **Partial** | PTO supports delegation and coverage notes, but this is PTO-oriented rather than a dedicated per-shift handoff log. |
| “Ask me about…” staff expertise tags | **Yes (Partial UX match)** | Staff expertise registries exist (domain-based expertise + tech assistance topics), which can power “ask me about” discovery. |
| Quick message to other branches | **Not found** | No staff-facing branch-to-branch quick messaging flow was found in staff pages/APIs searched. |
| Staff availability calendar | **Partial** | A staff-tech availability calendar component exists, but currently uses mock slot data and appears scoped to tech-assistance workflows. |
| Sub request system for shifts | **Yes** | Shift Swap Board + API support posting, claiming, matching, notifications, and preferences for finding replacement coverage. |
| Daily briefing notes board | **Not found** | No dedicated daily-briefing notes board surfaced in staff UI/API/model search. |

## Notes by feature

### 1) Current desk coverage display — Partial
- The Fair Scheduling dashboard explicitly tracks **Open Call-Outs** and labels them “Needing coverage”.
- There is also a **Call-Out Coverage** tab listing shift date/time, urgency, status, and contact counts.
- This supports coverage coordination, but not a dedicated “who is on desk right now” operational display.

### 2) Shift handoff notes — Partial
- PTO request schemas include `coverage_notes` and `delegation_notes`.
- There is a PTO delegation handoff response structure.
- This is useful for leave transitions, but not a dedicated shift-by-shift handoff notebook/worklog.

### 3) “Ask me about…” expertise tags — Yes (Partial UX match)
- Professional Judgment API supports registering and searching staff expertise by domain.
- Staff Tech Booking page/API includes topic-based expertise profiles.
- Together, these provide the data needed for “Ask me about …” tags, though wording/placement may not yet be standardized as that exact UX.

### 4) Quick message to other branches — Not found
- Multi-branch models and branch APIs exist, but no clear staff-facing “quick message another branch” feature was found in the checked staff UI/API modules.

### 5) Staff availability calendar — Partial
- `AvailabilityCalendar` exists and is labeled real-time, but currently uses mock availability generation in-component.
- This appears tied to tech assistance booking rather than a general staffing calendar.

### 6) Sub request system for shifts — Yes
- Shift Swap Board page and API endpoints support creating listings, claiming shifts, tracking notifications, and managing preferences.
- This is a working substitute-coverage workflow for shifts.

### 7) Daily briefing notes board — Not found
- No explicit daily briefing board was identified in the searched staff modules.

## Suggested next implementation slice (to improve staff communication/coordination)

1. **Unify “coverage + handoff + briefings” in one staff ops workspace**
   - Live roster (“on desk now / next 2 hours”) per branch/service point.
   - Shift handoff notes tied to shift records.
   - Daily briefing board (pin + acknowledge + expire).

2. **Bridge existing expertise data into discoverable staff cards**
   - Reuse expertise registry + tech expertise topics.
   - Render “Ask me about …” tags in staff directory and shift view.

3. **Add inter-branch quick message thread**
   - Lightweight channel by branch + urgency + read receipts.
   - Attach to existing branch and staff auth models.

4. **Promote shift swap + callout coverage into one “sub request” flow**
   - Single entry point for callout, auto-suggest candidates, and acceptance tracking.
