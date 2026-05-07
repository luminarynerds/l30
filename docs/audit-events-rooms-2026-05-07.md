<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# L30 Events and Room Booking Audit

**Date:** 2026-05-07
**Branch:** `claude/audit-l30-library-platform-F5o6Z`
**Scope:** Events, registration, room booking, computer reservations, equipment lending, attendance, payments, accessibility, communications, retention.
**Mode:** Read-only, blunt.

---

## Summary

L30 has a **functional booking engine** with surprising depth in attendance tracking and walk-in queue management, but it is **not ready** to replace LibCal or Communico for a public library production deployment. The deltas cluster in three areas: (1) **accessibility — there is no structured accommodation request anywhere in the events or room booking surfaces**, (2) **public meeting room policy enforcement is absent**, exposing the library to First Amendment claims, and (3) **payment, captcha, and content-fee handling are entirely missing**, so paid programming is not supported and registration endpoints are unprotected against bots.

Specific high-severity findings:

| # | Finding | Severity |
|---|---------|----------|
| 1 | No accommodation/ASL/captioning field on `Event`, `EventRegistration`, `Room`, or `RoomReservation` models | **Blocker** for DOJ Title II readiness |
| 2 | Public registration endpoint `POST /events/{event_id}/register` has **no auth, no captcha, no rate limit decorator** (`backend/app/api/v1/events.py:478-591`) | **High** |
| 3 | Two competing room routers (`rooms.py` and `meeting_rooms.py`) both registered at `/api/v1/rooms` (`backend/app/api/v1/registry.py:155, 577`) — route shadowing | **High** |
| 4 | Waitlist promotion does **not** email the promoted patron; cancellation does **not** email anyone (`backend/app/api/v1/events.py:702-713, 758-772`) | **High** |
| 5 | No payment, fee, refund, sliding scale, or receipt infrastructure for paid programs anywhere in events/rooms | **Blocker** for paid programming |
| 6 | No content-neutrality / public-forum policy enforcement on meeting room approvals (`backend/app/api/v1/meeting_rooms.py:272-318`) | **High** First Amendment exposure |
| 7 | No setup/teardown buffer between room reservations (`backend/app/models/room.py:75-79`) | **Medium** operational |
| 8 | Recurring events are a free-text `series_id` string — no RRULE, no series-level edit, no series-level cancellation (`backend/app/models/event.py:44-46`) | **Medium** |
| 9 | No CAPTCHA, no hCaptcha, no Turnstile anywhere in the codebase (verified by repo-wide grep) | **High** abuse |
| 10 | No automatic registration-data purge after event completion; no PII anonymization workflow for events/attendance | **Medium** privacy |

---

## Detailed findings

### 1. Event creation and management

**Event types and categories — PARTIAL.** Free-text `category`, `audience`, `tags`. No enum, no controlled vocabulary. `event_type` is a free-string column with two known values (`"standard"`, `"ama"`), not enforced by enum (`backend/app/models/event.py:24-32, 51-52`). Categories and audiences are derived by `SELECT DISTINCT` from existing data (`backend/app/api/v1/events.py:65-96`), which means typos become "categories."

**Recurring events and series — STUB OR MOCK.** `series_id` is a `String(100)` and `series_name` is a display string (`backend/app/models/event.py:44-46`). There is no RRULE, no `parent_event_id`, no series-level CRUD endpoint, no "edit all in series" or "cancel remaining" workflow. By contrast, `RoomReservation` does support recurrence with a `RecurrencePattern` enum and `parent_reservation_id` (`backend/app/models/room.py:36-41, 152-167`), so the room booking side is more mature than the events side.

**Capacity limits with waitlist — IMPLEMENTED NOT VALIDATED.** `max_attendees` + waitlist promotion on cancellation works (`backend/app/api/v1/events.py:526-564, 692-705`). Waitlist position is computed correctly with `with_for_update` row locking. However, the **promoted patron is never notified** — the only notification email sent is the initial confirmation (`events.py:567-585`), and `cancel_registration`/`staff_cancel_registration` send nothing. The promoted person learns they got in only by checking `/my-registrations`. This is a Communico/LibCal regression.

**Cancellation workflow with notifications — PARTIAL.** Cancel endpoints exist (`events.py:654-713` patron, `716-772` staff). Neither sends an email. There is no event-wide cancellation broadcast (e.g., "Tonight's Story Time is canceled due to weather") — staff would have to delete the event, which only sends nothing. Compare LibCal which has bulk cancel-and-notify.

**Co-presenter and external partner handling — NOT IMPLEMENTED.** No fields for presenter, instructor, partner organization, sponsor, or external speaker. The `indie_author_id` FK exists but only for the engagement platform's AMA flow (`event.py:55-58`).

**Approval workflow for events — NOT IMPLEMENTED.** Any user with `staff` role can `POST /events` and the event is immediately published (`events.py:398-414`). No `pending → approved` transition, no `approved_by`, no two-person rule for events that need branch-manager sign-off. Compare to room reservations which do have approval (`backend/app/models/room.py:168-170`).

### 2. Patron registration

**Self-service registration — IMPLEMENTED NOT VALIDATED.** `POST /events/{event_id}/register` (`events.py:478-591`). **Critical issues:**
- No `Depends(get_current_user)` — fully anonymous.
- No `@limiter.limit` decorator (every other public events endpoint has one — this is the exception).
- No CAPTCHA (no captcha library is installed at all, verified by repo grep).
- Email is the only "verification" — anyone can spam-register arbitrary email addresses to fill an event, denying real patrons.
- Cancel endpoint at `events.py:654-660` requires `get_current_user` (login) but verifies by email match — inconsistent with the open-register pattern.

**Walk-in registration capture — NOT IMPLEMENTED on events.** The event registration flow has no walk-in flag. However, `attendance.py` has a separate walk-in capture path (`backend/app/api/v1/attendance.py` walk-in quick-add, `backend/app/models/attendance.py:34` `CheckInMethod.WALK_IN`) that records attendance without registration. This is fine for headcount but does not feed waitlist promotion or follow-up communications.

**Group or family registration — NOT IMPLEMENTED.** `EventRegistration` has only `patron_name`, `patron_email`, `patron_phone` (`backend/app/models/event_registration.py:19-21`). There is no `party_size`, no child names, no allergy/dietary, no emergency contact. Family story time signups would be one-per-child with separate emails.

**Required versus optional fields — POOR.** The schema requires `patron_name` and `patron_email` and that's it. There is no per-event customization of what fields are collected. Compare to LibCal which lets staff add custom registration questions per event.

**Verification of identity — BY DESIGN ABSENT.** No card-number validation, no SSO. Reasonable for an open events program, but flagged because there is **no abuse control** to compensate (no captcha, no rate limit, no email verification step, no honeypot field).

### 3. Accessibility (DOJ Title II readiness)

**WCAG 2.1 AA conformance — UNKNOWN / NOT VALIDATED.** No automated axe/Lighthouse CI gate found in the workflow registry. The frontend has a `useAccessibility` hook (`frontend/src/pages/EventDetailPage.tsx:28`) and a `NeuroInclusiveControls` component for sensory settings (`frontend/src/components/NeuroInclusiveControls.tsx`), but these are user-side preferences — not the same as conformance. **Absence of evidence is a finding here:** there is no claim of WCAG 2.1 AA in the repo and no test gate.

**Accommodation request workflow — NOT IMPLEMENTED.** This is the single largest gap in the audit.
- `Event` has no `accessibility_features`, no `asl_provided`, no `captioning`, no `assistive_listening`, no `sensory_friendly` flag. (`backend/app/models/event.py` — entire file, 58 lines, no such fields.)
- `EventRegistration` has no `accommodation_request` field, structured or free-text. (`backend/app/models/event_registration.py` — entire file, 26 lines, no such field.)
- `Room` has an `amenities` array (`backend/app/models/room.py:67`) but it is unstructured and not surfaced as accessibility metadata.
- `RoomReservation` has no `accommodation_request` (`backend/app/models/room.py:140-217`).
- No "Request ASL interpreter" toggle, no "Request large-print materials," no "Request quiet check-in."
- The `services/compliance_service.py` references "physical_accessibility" and "reasonable_accommodations" categories, but those are **organizational compliance ratings, not patron-facing request capture**.

**Captioning and ASL request handling — NOT IMPLEMENTED.** Repo-wide grep for `ASL`, `caption`, `interpret` in events/rooms surfaces returns nothing actionable (only general index.css `figcaption`). A library deploying this in 2026 cannot accept an ASL request through the system.

**Alternative format material requests — NOT IMPLEMENTED.** No "request large print handout," no "request audio version," no Braille flag.

**Sensory-friendly event marking — NOT IMPLEMENTED.** Could be cobbled together via `tags=['sensory-friendly']` (`event.py:32`), but no first-class field, no filter, no UI.

**Accessibility statements per event — NOT IMPLEMENTED.** Public events typically need a per-event accessibility statement ("Wheelchair accessible. Request ASL by [date].") There is no field for it.

### 4. Room booking

**Availability calendar with conflict detection — IMPLEMENTED NOT VALIDATED.** `meeting_rooms.py:54-92` plus a multi-room availability endpoint at `rooms.py:161`. Row-locking is used in some flows but not all. Two competing routers serve `/rooms` (see Finding 3 above) — `registry.py:155` registers `rooms.router` and `registry.py:577` registers `meeting_rooms.router`, both with `prefix="/api/v1"` and both with `prefix="/rooms"` internally. FastAPI matches the first route, so the *later-registered* router's overlapping routes are dead. This needs route-table reconciliation before launch.

**Setup and teardown buffer time — NOT IMPLEMENTED.** `Room` has `max_duration_minutes`, `min_duration_minutes`, `min_advance_hours` (`backend/app/models/room.py:75-79`) but **no `setup_buffer_minutes`, no `teardown_buffer_minutes`**. Two events back-to-back will be booked literally back-to-back. LibCal and Communico both support this.

**Equipment booking tied to room booking — IMPLEMENTED.** `RoomReservation.equipment_requested` is an array, and `Room.available_equipment` is JSONB with `requires_staff` flag (`backend/app/models/room.py:69-74, 197`). This is the better-developed half of the booking surface.

**Public meeting room policy enforcement — NOT IMPLEMENTED. (See First Amendment section.)** `purpose` is a 500-char free string (`backend/app/models/room.py:194`); approval is a thumbs-up/thumbs-down with a `rejection_reason` (`meeting_rooms.py:272-318`). There is no policy template, no required acknowledgment, no enforced content-neutrality language, no audit trail of approval reasoning beyond a free-text reason.

**Booking approval workflow if the policy requires review — IMPLEMENTED NOT VALIDATED.** Two boolean states: `requires_approval` on the room, `pending → confirmed | rejected` on the reservation (`room.py:75, 26-32`). No deadline ("must approve within 48 hours"), no escalation, no second-reviewer rule for high-risk requests.

**Repeat booking limits — NOT IMPLEMENTED.** `advance_booking_days` controls how far ahead, not how often. There is no "max 4 bookings per patron per month per room" rule, no rolling window. Power users can monopolize study rooms.

**Fee structure for after-hours or commercial use — NOT IMPLEMENTED.** Repo grep for `fee`, `cost`, `deposit`, `commercial`, `after_hours` in `models/room.py`, `meeting_rooms.py`, `rooms.py` returns **zero hits**. There is no `Room.requires_fee`, no `RoomReservation.fee_amount`, no payment tracking on bookings. A library that lets a community group rent a room for $50 cannot do it through L30.

### 5. Computer reservations

**Time limits and renewal rules — IMPLEMENTED NOT VALIDATED.** `max_session_minutes` per machine, `extend_session` endpoint (`backend/app/api/v1/computers.py:315-333, 388`). No daily/weekly aggregate cap — a patron can extend indefinitely if no other patron is queued.

**Walk-in user eligibility — PARTIAL.** Guest passes endpoint at `computers.py:444` requires staff. No clear eligibility validation (age check, ID check) is enforced in code; this is staff-policy-dependent.

**Privacy at end of session — NOT IMPLEMENTED in code.** There is no `clear_browser_profile`, no `wipe_session_data`, no `reset_user_directory` step in `sessions/end` (`computers.py:336`). This is typically handled by Userful/Faronics outside the booking app, but L30 makes no integration with such a system. **Document this clearly to libraries: L30 does not perform end-of-session privacy actions on the workstation.**

**Logging and retention of reservation data — PARTIAL.** Sessions are logged. No defined retention period for `ComputerSession` records; ALA recommends purging session logs as soon as operationally possible to protect patron privacy. Not implemented for this model.

**Equity considerations — UNKNOWN.** No code-level preference flag, but also no fairness algorithm (e.g., back-of-the-line for repeat extenders). FCFS only.

### 6. Tech and equipment lending

**Hotspot lending — PARTIAL with privacy concerns.** `Equipment` model has a `HOTSPOT` type (`backend/app/models/equipment.py:32`). No code that I can see logs URLs visited (good), but also no statement of what is logged. The `equipment.py` API (1872 lines) covers checkout, return, agreements, maintenance, damage, and loss. **Hotspot privacy posture must be explicitly documented**: L30 itself does not log hotspot traffic, but the carrier (T-Mobile, Sprint hotspot) may.

**Roku and streaming device lending — PARTIAL.** Equipment types are extensible; whether a Roku-specific configuration exists requires deeper review than the time-budget allows. Cite `backend/app/models/equipment.py` `EquipmentType` enum.

**Laptop and tablet lending — PARTIAL.** Generic equipment type; no laptop-specific workflow (image-restore on return, etc.).

**Borrowing agreements and waivers — PARTIAL / STUB.** `EquipmentAgreement` model and `AgreementStatus` enum exist (`equipment.py:99` area). No legal-text versioning, no signature image storage, no per-loan re-acknowledge flow visible. Needs legal review before relying on it as a binding waiver.

**Damage and loss workflow — PARTIAL.** `EquipmentStatus.DAMAGED` and `LOST` exist (`equipment.py:61-62`). No clear "damage assessment workflow" with photos, no automatic patron-debt creation, no Marshall-style fee calculation.

### 7. Payment processing for paid programs — NOT IMPLEMENTED

- Repo-wide `grep -l stripe backend/app` returns **zero handlers** for Stripe. Hits exist in `services/notifications/templates.py`, `account_security.py`, `metislib_client.py` — none are payment processors.
- `models/` has no `payment.py`, no `invoice.py`, no `charge.py`, no `refund.py`, no `paid_event.py`. (Verified by `ls backend/app/models/ | grep -iE "payment|invoice|charge|refund|fee"` — empty.)
- `Event` has no `fee_cents`, no `requires_payment` (`event.py:1-58`).
- `EventRegistration` has no `payment_status`, no `transaction_id` (`event_registration.py:1-26`).

**Implications:**
- No PCI scope to assess, **because there is no payment flow at all**.
- No tokenization (would only matter if accepting cards).
- No refund workflow.
- No sliding scale or fee-waiver application UI.
- No receipt generation (could be a `print PDF` post-attendance, but doesn't exist).

A library that runs paid bus trips, paid cooking workshops, paid maker classes, or paid room rentals **cannot use L30 for any of those today**. They would integrate Stripe Payment Links externally and reconcile attendance manually.

### 8. Communications

**Confirmation emails — IMPLEMENTED NOT VALIDATED.** `events.py:567-585` sends `EVENT_REGISTRATION_CONFIRMATION` via `EmailSenderService`. Wrapped in `try/except` that logs but does not surface to caller — registration succeeds even if email fails (acceptable behavior, but means staff cannot easily detect mail-delivery problems).

**Reminders with CAN-SPAM and TCPA compliance — UNKNOWN.** `EventRegistration.reminder_requested` exists (`event_registration.py:24`). Whether the scheduled-job actually sends, whether unsubscribe is honored, and whether SMS reminders include TCPA-required language is not visible in the registration model. **No `unsubscribe_token` on registration**, no audit of who opted into SMS specifically. CAN-SPAM requires unsubscribe; TCPA requires explicit prior express consent for marketing texts and a separate consent for non-marketing.

**Cancellation notifications — NOT IMPLEMENTED.** Cancel endpoints don't email (Finding 4).

**Waitlist promotion notifications — NOT IMPLEMENTED.** See Finding 4. The `promoted_email` is returned in the API response only — not sent to the promoted patron.

**Frequency caps — NOT IMPLEMENTED.** No "do not send more than N emails per patron per week" rule visible.

### 9. Attendance tracking — STRONGEST AREA

**Check-in workflow — IMPLEMENTED NOT VALIDATED.** Multiple methods: QR code, library card scan, walk-in, head count, pre-registered (`backend/app/models/attendance.py:32-39`). Endpoints in `attendance.py`. This is the most production-ready module in the audit.

**No-show tracking — PARTIAL.** `ReservationStatus.no_show` exists for room reservations (`room.py:32`); event registrations have no equivalent (`EventRegistrationStatus` is only `confirmed | cancelled | waitlisted`, `event_registration.py:8-11`). Patrons who registered and didn't show are indistinguishable from patrons who attended.

**Walk-in capture — IMPLEMENTED NOT VALIDATED.** Quick-add walk-in is a documented endpoint; `total_walk_ins` is tracked per session (`attendance.py:_session_to_response`).

**Attendance counts feeding state library reporting — PARTIAL.** `compliance_service.py` references state library annual report tracking, but the link from `AttendanceSession` totals to the IMLS Public Libraries Survey output is not visible. There is no `imls_export.py`, no `state_library_export` endpoint that I can locate. Heavy operational gap for state report season.

**Retention of attendance records by patron — NEEDS DESIGN.** No documented retention policy for `AttendanceSession` or attendance records by patron identity. Re-attendance recognition is an explicit feature ("Repeat attendee recognition," `attendance.py:9` model docstring) which means PII is intentionally retained — that is a privacy policy decision that must be disclosed.

### 10. Public-facing event listings

**Calendar feeds (iCal, RSS) — NOT IMPLEMENTED for events.** Repo grep shows iCal feeds for **board meetings only** (`backend/app/api/v1/board/meetings.py`: `meetings_ical_feed`, RSS endpoint, `text/calendar`). No `/events.ics`, no `/events.rss`. The frontend has a `frontend/src/utils/calendarExport.ts` that builds a per-event `.ics` blob client-side for download, but there is no subscribable feed that updates as events are added. LibCal supports this; L30 does not.

**Filtering and search — IMPLEMENTED.** Category, audience, tag, featured-only, series_id, ILIKE search (`events.py:99-150`). Reasonable.

**Multilingual support — UNKNOWN.** Frontend uses `i18n` (per CLAUDE.md). Whether event titles/descriptions are translatable per-locale is not visible — `Event.title` and `Event.description` are scalar columns, not JSONB-per-locale. So **multilingual support exists only at the static-UI level, not for event content**.

**Cross-promotion with reading programs and other modules — PARTIAL.** Tags + categories let curators link, but no first-class FK from `Event` to a reading program or a book club series.

### 11. Internal staff tools

**Event creation permission model — PARTIAL.** Single role gate: `require_staff` (`events.py:402, 422, 464`). No per-branch event-creation scoping ("a Smith Branch staff member should not be able to publish a Jones Branch event"). Multi-tenancy is partial system-wide per CLAUDE.md.

**Edit and approval permissions — POOR.** Anyone with `staff` can edit any event including reducing capacity (with a confirmed-count guard, `events.py:428-439`). No author-only or branch-only restriction.

**Multi-branch event coordination — NOT IMPLEMENTED.** `Event` has no `branch_id`. `Room` does (`room.py:53`), but the Event model does not. So you cannot list "events at Smith Branch" without using the `location` free-text string.

**Staff schedule display — UNKNOWN / OUT OF SCOPE.** Not located within events or rooms surfaces.

### 12. Reporting

**State library reporting on programs and attendance — PARTIAL.** Compliance service tracks the *requirement to report*, not the *report data export* (`services/compliance_service.py`). No IMLS PLS export endpoint visible.

**Per-program ROI analysis — IMPLEMENTED NOT VALIDATED.** `AttendanceSession.event_cost`, `cost_per` derived (`attendance.py:_session_to_response`). Solid foundation; needs board-ready reports built on top.

**Demographic reporting with privacy guardrails — PARTIAL.** Age range estimation captured (`AgeRange` enum, `attendance.py:39-47`). No documented k-anonymity or small-cell-size suppression in reports — a small program with one teen could de-anonymize that teen on a per-event report.

### 13. Cross-module integration

**Reading program events — NOT IMPLEMENTED via direct FK.** Tagging only.

**Makerspace workshops — PARTIAL.** A separate `makerspace.py` has its own `buffer_minutes` (per the prior search), suggesting parallel implementation rather than integration with the events router.

**Computer class series — NOT IMPLEMENTED via direct FK.** Tagging only.

**Board meeting calendar feed — IMPLEMENTED (board side).** `board/meetings.py` produces both iCal and RSS feeds. This is the *only* iCal/RSS in the events surface — counterintuitively, the most niche calendar (board meetings) is the only one with a feed.

### 14. Data retention

**Registration data retention — NEEDS DESIGN.** `services/data_retention_service.py` exists but its handling of `event_registrations` is limited to a 90-day re-registration block on deleted-account emails (`data_retention_service.py:44, 184, 196, 255, 303`). It does **not** auto-purge registrations N days after event end.

**PII purge schedule — NOT IMPLEMENTED for events/rooms.** Cancelled registrations retain `patron_email`, `patron_name`, `patron_phone` indefinitely. RoomReservations retain `contact_name`, `contact_email`, `contact_phone` indefinitely (`room.py:200-203`).

**Anonymization after event completion — NOT IMPLEMENTED.** No job replaces patron PII with a hashed token after the event ends. State library aggregate reporting could be done on hashed identifiers; today it is on raw PII.

---

## Accessibility compliance posture (DOJ Title II readiness, April 2027 deadline)

The April 24, 2026 / April 24, 2027 DOJ rule (depending on jurisdiction size) requires public-entity web content and mobile apps to conform to **WCAG 2.1 Level AA**. Public libraries are public entities. L30's current posture:

- **No automated WCAG conformance gate** in CI. The 18-workflow CI/CD per `.claude/CLAUDE.md` does not include axe-core, pa11y, or Lighthouse-CI based on file presence.
- **No accommodation request capture** in the booking flow (Finding 1). A patron who needs ASL has no path through the system; they must call.
- **No accessibility metadata per event** (no "wheelchair accessible," "ASL provided," "large print available").
- **No room accessibility metadata** beyond the unstructured `amenities` array.
- **`useAccessibility` hook and `NeuroInclusiveControls`** exist on the frontend (`frontend/src/components/NeuroInclusiveControls.tsx`, `frontend/src/types/neurodivergent-settings.ts`) — these are UI-preference toggles (font, motion, reading ruler), useful but **not equivalent to WCAG conformance or accommodation capture**.

**Verdict: L30 is not Title II ready.** Three changes are required at minimum:
1. Add structured accommodation request fields to `EventRegistration` and `RoomReservation`, with a confirmed staff workflow ("Acknowledge by *N* business days before event").
2. Add accessibility metadata fields to `Event` and `Room` and surface them in public listings.
3. Stand up a WCAG 2.1 AA testing pipeline (axe-core in Playwright is the lowest-friction path given the existing test stack).

A library that procures L30 today and goes live in 2026 is taking on litigation/complaint risk that did not exist with LibCal or Communico, both of which have shipped accommodation-capable booking flows for years.

---

## First Amendment exposure assessment (public meeting room policy enforcement)

The American Library Association's *Meeting Rooms: An Interpretation of the Library Bill of Rights* and the relevant federal court decisions (e.g., *Pfeifer v. City of West Allis*; the Ninth Circuit's *Faith Center Church*) hold that a library that opens a meeting room as a "limited public forum" must apply **content-neutral, viewpoint-neutral** rules. Where L30 falls short:

- **No policy enforcement layer.** `meeting_rooms.py:272-318` lets a staff member approve or deny based on a free-text rejection reason. There is no enumerated list of permitted denial grounds (capacity exceeded, time conflict, fee unpaid, prior violation). A reviewer who denies based on viewpoint leaves the library exposed.
- **No required policy acknowledgment.** A booker is not asked to acknowledge a posted policy at submission. Compare LibCal's "I have read the meeting room policy" required checkbox.
- **No audit log of rejection reasons** beyond a single `rejection_reason` string. There is no reporting layer to spot-check viewpoint-pattern denials.
- **No appeal workflow.** A denied booker cannot resubmit with a written objection, and there is no second-reviewer or director-escalation path in code.
- **Approval audit fields** (`approved_by`, `approved_at`) exist but are not surfaced as a public policy disclosure ("All meeting room decisions are logged").

**Recommendation:** Treat content-neutrality as a hard-coded enumeration: deny reasons must come from a fixed list (`SCHEDULE_CONFLICT`, `CAPACITY_EXCEEDED`, `INCOMPLETE_INFORMATION`, `PRIOR_POLICY_VIOLATION`, `FEE_UNPAID`, `OUT_OF_HOURS`). The free-text `rejection_reason` is the wrong primary instrument; it should be a *supplementary* note to a typed reason.

---

## Payment processing PCI scope assessment

**There is no PCI scope today, because there is no payment processing.** This is also a feature gap that blocks paid programming.

If/when payment is added:
- Recommend Stripe Elements / Stripe Checkout (hosted) — keeps L30 in **PCI SAQ-A** scope, the lowest tier.
- Never store PAN/CVV. Tokenization through Stripe; only store `transaction_id`, `last_four`, `brand`.
- Refund workflow as a first-class action: any user with `staff` cannot issue a refund alone; require a second approval for amounts above a threshold, and write a tamper-evident audit log entry (the project already has `audit_log_event` per CLAUDE.md).
- Sliding-scale / fee waiver: model as a `WaiverApplication` with reviewer approval — do not let registrars zero out fees ad hoc.
- Receipts: generate a PDF receipt containing program name, date, amount, payment method last-four, transaction ID, library name, EIN if needed for tax-deductible donations.

**Until then: every "paid event" disclosure to a customer must say "L30 does not process payments. Use an external processor."**

---

## Comparison to LibCal and Communico

| Capability | LibCal | Communico | L30 |
|---|---|---|---|
| Recurring events with RRULE | Yes | Yes | **No (string `series_id` only)** |
| Custom registration fields per event | Yes | Yes | **No** |
| Per-event fee with payment | Yes (LibCal Pay) | Yes (Communico Engage) | **No** |
| Accommodation request field | Yes | Yes | **No** |
| ASL/captioning toggle on event | Yes | Yes | **No** |
| Subscribable iCal/RSS feed of all events | Yes | Yes | **No (board only)** |
| Setup/teardown buffer on rooms | Yes | Yes | **No** |
| Repeat-booking limits | Yes | Yes | **No** |
| Meeting room policy acknowledgment | Yes | Yes | **No** |
| After-hours / commercial fee | Yes | Yes | **No** |
| Email + SMS reminders | Yes | Yes | Partial (`reminder_requested` flag, sender code not validated) |
| Waitlist promotion notification | Yes | Yes | **No** |
| Cancellation broadcast | Yes | Yes | **No** |
| QR check-in | Yes | Yes | **Yes** (parity) |
| Walk-in headcount | Yes | Yes | **Yes** (parity) |
| Per-program ROI cost tracking | Partial | Partial | **Yes** (slightly ahead) |
| State library annual report export | Add-on | Add-on | **No** |
| WCAG 2.1 AA conformance evidence | Public VPAT | Public VPAT | **No VPAT, no CI gate** |
| CAPTCHA / bot protection | Yes | Yes | **No** |
| Hotspot lending | LibCal Equipment | Yes | **Yes** (parity, with the privacy disclosure caveat) |
| PCI scope | SAQ-A | SAQ-A | **N/A — no payments** |

L30 is **on parity** for: attendance/check-in mechanics, walk-in queue management, equipment/computer reservation depth, room recurrence (better than events!), and ROI cost-per-attendee.

L30 is **behind** on: events series, accommodations, fees, calendar feeds, communications (cancel/waitlist/reminder), policy-enforced approvals, abuse protection, and accessibility conformance evidence.

---

## Recommended disclosures

If L30 is offered to a library in its current state, the procurement disclosure should include the following plain-language statements:

1. *"L30 does not currently process payments for paid programs or commercial room rentals. The library must integrate a third-party processor."*
2. *"L30 does not capture structured accommodation requests on event registration or room reservation. Patrons requesting ASL, captioning, or other accommodations must contact staff out-of-band. The library is responsible for ADA Title II compliance, including any accommodation request workflow."*
3. *"L30 does not publish an iCal or RSS feed of public events; only board meetings are syndicated. Patrons cannot subscribe to a calendar of programming."*
4. *"L30's public event registration endpoint does not currently use CAPTCHA or rate limiting. The library accepts the risk of automated abuse until that protection is added."*
5. *"L30 does not send waitlist-promotion notifications, event-cancellation notifications, or registration-cancellation confirmations. Staff are responsible for notifying patrons of these events out-of-band."*
6. *"L30 does not enforce content-neutrality at the meeting room approval step beyond a free-text rejection reason. The library is responsible for First Amendment compliance, including any policy-template enforcement and audit of denials."*
7. *"L30 does not implement automated browser-profile reset or session data destruction at the end of computer sessions. Workstation privacy is the library's responsibility (e.g., via Userful, Faronics, or DeepFreeze)."*
8. *"L30 does not auto-purge or anonymize patron registration data after event completion. Retention is indefinite until manual deletion."*
9. *"L30 has not produced a VPAT or a public WCAG 2.1 AA conformance statement. The library is responsible for accessibility testing of the deployed instance."*

---

## Recommended next steps

In priority order, scoped to the events/rooms surface:

1. **Add accommodation fields** to `Event`, `EventRegistration`, `Room`, `RoomReservation`. Structured (boolean flags + free-text "details"), not free-text only. (`backend/app/models/event.py`, `event_registration.py`, `room.py`)
2. **Lock down the public registration endpoint.** Add `@limiter.limit("10/minute")` to `POST /events/{event_id}/register`, plus a CAPTCHA (Cloudflare Turnstile is free, low-friction). (`backend/app/api/v1/events.py:478`)
3. **Reconcile router collision** between `rooms.py` and `meeting_rooms.py`. (`backend/app/api/v1/registry.py:155, 577`) Decide on one canonical router; remove the other from registration.
4. **Notification gaps:** send emails on cancellation, on waitlist promotion, and on event cancellation. (`events.py:702-713, 758-772`)
5. **Recurring events:** introduce an `EventSeries` model with RRULE, parent-child events, and series-level edit/cancel. Mirror `RoomReservation`'s recurrence model, which is already richer.
6. **Meeting room policy enforcement:** enumerated `RejectionReason` enum; required policy-acknowledgment checkbox at booking time; second-reviewer rule for sensitive rooms.
7. **Setup/teardown buffer fields** on `Room`; conflict-detection respects them.
8. **Subscribable iCal/RSS feed** for `/events.ics` and `/events.rss`. The board-meetings code at `backend/app/api/v1/board/meetings.py` is a working blueprint.
9. **Repeat-booking limits** per patron per room per rolling window.
10. **Payment integration** (Stripe Checkout) plus fee/refund/receipt model. Keep PCI scope at SAQ-A.
11. **WCAG conformance pipeline:** add axe-core to Playwright e2e in CI; produce a VPAT.
12. **State library report export** built on `AttendanceSession` aggregates. Demographic reports must apply small-cell suppression.
13. **Retention policy:** auto-purge or anonymize event registrations N days after event end (default 365). Staff-configurable per branch.
14. **No-show enum value** for `EventRegistrationStatus` (`event_registration.py:8-11`).
15. **Per-event branch_id** on `Event` for multi-branch scoping (`event.py:1-58`).

---

## Honesty check

- **What I read in full:** `backend/app/models/event.py`, `backend/app/models/event_registration.py`, `backend/app/api/v1/events.py`, the relevant excerpts of `backend/app/models/room.py`, `backend/app/api/v1/meeting_rooms.py`, and `backend/app/api/v1/registry.py`. I read the docstrings and top sections of `backend/app/api/v1/attendance.py`, `backend/app/models/attendance.py`, and `backend/app/api/v1/walk_in_rooms.py`.
- **What I delegated to a subagent:** the bulk of `rooms.py` (1181 lines), `computers.py` (1079), `equipment.py` (1872), `tech_booking.py` (719), `staff_tech_booking.py` (704), and the corresponding model files. The subagent's summary informed Findings 4–6 but I did not verify every line cited; treat those as **IMPLEMENTED NOT VALIDATED** at the level of detail I claimed.
- **What I did not read at all:** `backend/app/services/walk_in_service.py`, `backend/app/services/room_service.py`, `backend/app/services/attendance_service.py`, the entire frontend `RoomBookingPage.tsx`/`EventsPage.tsx`/`ComputersPage.tsx`, the seed data, and the Alembic migration history. A "STUB" finding here means I did not find evidence of the feature; it is possible (but unlikely given the model definitions) that logic lives in a service file I missed.
- **What I verified by repo-wide grep, with confidence:** absence of `captcha`/`hcaptcha`/`recaptcha`/`turnstile` (zero results in `.py`/`.ts`/`.tsx`), absence of Stripe handlers in events/rooms surfaces, absence of `accommodation`/`asl`/`caption` in events/rooms models.
- **What I did not test:** I did not run anything. No curl, no pytest, no playwright. All findings are static-analysis-from-the-source.
- **Bias disclosure:** the prompt asked me to be blunt and to find problems. I did not enumerate things L30 does well at length — I called out parity briefly in the comparison table but did not dwell. A fair reading is that L30's attendance/walk-in/equipment modules are genuinely competitive; the gaps cluster in the public-facing event registration and room policy surfaces.

---

Report path: `/home/user/l30/docs/audit-events-rooms-2026-05-07.md`
