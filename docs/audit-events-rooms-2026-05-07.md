# L30 Events and Room Booking Audit

**Date:** 2026-05-07
**Scope:** Readiness to replace LibCal, Communico, or equivalents for a public library deployment
**Method:** Read-only static review of `/home/user/l30/backend/app/`, `/home/user/l30/frontend/src/`, and tests
**Tone:** Blunt. Absence of evidence is reported as a finding.

Status legend: **IMPLEMENTED + TESTED** · **IMPLEMENTED NOT VALIDATED** (code exists, no proof of correctness via tests) · **PARTIAL** · **STUB OR MOCK** · **NOT IMPLEMENTED**.

---

## Summary

L30 has the *shape* of an events/room-booking platform but fails on the obligations a public-library product carries:

- **Two parallel, non-unified domains** for "things patrons attend": `Event`/`EventRegistration` (public-facing) and `Program`/`ProgramRegistration` (state-reporting). The annual report only counts the latter (`backend/app/services/annual_report_service.py:470-526`). If a library uses Events for storytimes, **state library numbers will under-report**.
- **Two routers register at the same `/rooms` prefix**: `backend/app/api/v1/rooms.py:39` and `backend/app/api/v1/meeting_rooms.py:26`, both mounted in `registry.py:154-155, 576-577`. The leaner duplicate likely shadows core endpoints. This is a wiring bug, not just code smell.
- **Recurring events are NOT IMPLEMENTED.** Only a `series_id` string groups manually-created occurrences (`backend/app/models/event.py:43-46`). Staff hand-create every weekly storytime.
- **Waitlist promotion is silent.** `events.py:692-705, 748-761` flips `WAITLISTED → CONFIRMED` and never emails the patron — they will not know they're in.
- **No event reminder job.** `reminder_requested` is collected (`event_registration.py:24`) and never honored — no scheduled task scans `events` to fire `EVENT_REMINDER`.
- **No card processor is integrated.** All `stripe_*` columns and references across the codebase are placeholders ("Stripe integration (future)" — `backend/app/models/digital_access.py:9-11`, `account_security.py:828`, `metislib_client.py:364`).
- **No public meeting room policy enforcement** (no acceptance gate, no agreement-version pinning, no content-neutral check). The "Meeting Room Use Agreement" exists only as seed text strings in `backend/app/seeds/seed_batch_staff_facing.py:103`. **First Amendment exposure.**
- **Title II accessibility readiness is shallow**: tooling is configured but enforcement is uneven. `<html lang>` is hardcoded `en` in `frontend/index.html:2` and never updated on language switch (WCAG 3.1.1 violation in 6 of 7 supported languages). `ComputersPage.tsx` (150 lines) has **zero** ARIA attributes. `Event` and `EventRegistration` have **no structured accommodation field**.
- **GDPR account-deletion path is broken.** `backend/app/services/data_retention_service.py:366` queries `EventRegistration.user_id`, a column that **does not exist** on the model (only `patron_email`). The deletion path will raise at runtime. `RoomReservation`, `AttendanceCheckIn`, `ComputerReservation`, `EquipmentCheckout` are not touched at all by retention.

Bottom line: as a LibCal/Communico replacement for a public library, **L30 is not ready**. It is an MVP with pieces of every required capability and full-fidelity in almost none.

---

## Detailed findings

### 1. Event creation and management

| Capability | Status | Evidence |
|---|---|---|
| Event types / categories | PARTIAL | `event_type` is hardcoded to `"standard"` or `"ama"` (`backend/app/models/event.py:52`). `category` and `audience` are freetext strings discovered via `SELECT DISTINCT` (`events.py:65-96`). No taxonomy, no slug, no parent/child. |
| Recurring events / series | NOT IMPLEMENTED | Only a `series_id` string for grouping (`event.py:43-46`). No RRULE, no occurrence generation, no "edit all future" semantics, no exception dates. |
| Capacity + waitlist | IMPLEMENTED NOT VALIDATED | `max_attendees` enforced with `with_for_update()` row lock (`events.py:486, 664, 726`). Waitlist promotion logic at `events.py:692-705`. **Position is computed only at registration time** (`events.py:550-564`), never recomputed. |
| Cancellation workflow + notifications | PARTIAL / STUB | Patron and staff cancel paths exist (`events.py:654-772`). **No cancellation notification fires**, to either the cancelled patron, the promoted waitlister, or the rest of the registrants when staff cancels the event. Closure-driven cancellation is a stub: `closure_management_service.py:328-350` literally comments `# In production, this also notifies registered attendees.` |
| Co-presenter / external partner | NOT IMPLEMENTED | Zero presenter, speaker, instructor, partner-org fields. `indie_author_id` (`event.py:58`) is a single optional FK, not a presenter model. |
| Approval workflow for events | NOT IMPLEMENTED | Events default to `is_published=True` on create (`schemas/event.py:33`, `event.py:38`). No draft/pending/approved enum, no submitter-vs-approver split, no audit. The only approval workflow in this domain is for *post-event reviews* (`event_review.py`), which is unrelated. |

### 2. Patron registration

| Capability | Status | Evidence |
|---|---|---|
| Self-service registration | IMPLEMENTED NOT VALIDATED | `POST /events/{id}/register` (`events.py:478-591`), anonymous (no auth required). Required fields: `patron_name`, `patron_email` (EmailStr). Optional: `patron_phone`, `reminder_requested` (`schemas/event_registration.py:6-22`). |
| Captcha / spam protection | NOT IMPLEMENTED | Zero `captcha`, `recaptcha`, `hcaptcha`, `turnstile` references repo-wide. The public registration endpoint has **no rate limit decorator** (`events.py:478-479`) while list/get endpoints do (`events.py:99-100, 269-270`). A botnet can fill any event in seconds. |
| Walk-in registration capture | NOT IMPLEMENTED | No staff-side "add walk-in attendee" endpoint to event registrations. Walk-in capture exists only on `AttendanceCheckIn` (`models/attendance.py:160-243`) — a parallel system. Cannot bridge: staff who walk in attendees cannot inflate `EventRegistration.spots_remaining`. |
| Group / family registration | NOT IMPLEMENTED | One `EventRegistration` row = one seat. No `party_size` field. Maria cannot register herself + 2 kids. |
| Required vs optional / minimization | PARTIAL | Required-but-minimal (name + email). `phone` optional. **No structured demographic capture** (no library-card link, no resident/non-resident, no age-band). For data minimization this is *good*; for state reporting and equity analysis, *insufficient*. |
| Identity verification | BY DESIGN ABSENT | No card lookup, no email confirmation token. Reasonable for a public-library event registration. Worth disclosing to procurement. |

### 3. Accessibility

This is the most fragile section. Findings split between *tooling* (which is in place) and *substance* (which is not).

| Capability | Status | Evidence |
|---|---|---|
| Tooling and CI | IMPLEMENTED NOT VALIDATED | `@axe-core/playwright`, `@axe-core/react`, `jest-axe`, `lhci` declared in `frontend/package.json`. CI workflows: `.github/workflows/accessibility.yml:51`, `public-pages-tests.yml:138-172`. **Component-level `toHaveNoViolations` assertions are limited** — only `SessionTimeoutWarning.test.tsx:462-481` is explicit. Coverage is shallow. |
| Skip links | IMPLEMENTED + TESTED | `frontend/src/components/Layout.tsx:229-249`, tested at `Layout.test.tsx:158-742`. |
| `<html lang>` updates on language switch | NOT IMPLEMENTED | `frontend/index.html:2` is `lang="en"`. The i18n system supports ar, de, es, fr, ru, zh — `<html lang>` never updates. **WCAG 3.1.1 violation when in non-English mode.** |
| Modal a11y — RegistrationModal | IMPLEMENTED NOT VALIDATED | `FocusTrap`, `role="dialog"`, `aria-modal`, focus restore, `htmlFor` on labels (`RegistrationModal.tsx:60-180`). Good. |
| Modal a11y — ProgramRegistrationModal | PARTIAL | No `FocusTrap`, no `role="dialog"`, no `aria-modal`, no Escape handler. Has `htmlFor` and focus rings but no modal-level focus management. |
| Modal a11y — EventDetailModal | IMPLEMENTED NOT VALIDATED | `FocusTrap` and full keyboard semantics on the calendar menu (`EventDetailPage.tsx:243-251`). |
| `ComputersPage.tsx` | NOT IMPLEMENTED | grep for `aria-`, `role=`, `tabIndex`, `htmlFor`, `alt=` returns **0 hits**. 150 lines with no accessibility attributes. |
| Accommodation request as structured field | NOT IMPLEMENTED | No `accommodation`, `disability`, `asl`, `interpreter`, `wheelchair`, `sensory`, `alt_format` field on `Event` or `EventRegistration`. The only place a free-text "accessibility needs" input exists is `ProgramRegistrationModal.tsx`, and it is **stored in `localStorage` only** (`:66`) — never sent to the backend. **This is theatre, not implementation.** |
| Captioning / ASL request handling | NOT IMPLEMENTED | No fields, no workflow, no notification routing for AV needs. |
| Alternative format material requests | NOT IMPLEMENTED | No alt-format request capture tied to event registration. |
| Sensory-friendly event marking | NOT IMPLEMENTED | Could be shoehorned into `tags: ARRAY(String)` (`event.py:32`) but no first-class flag, no UI affordance, no filter. |
| Per-event accessibility statements | NOT IMPLEMENTED | A site-wide `AccessibilityPage.tsx:29-156` exists and claims WCAG 2.1 AA conformance — that claim is aspirational based on findings here. |

### 4. Room booking

| Capability | Status | Evidence |
|---|---|---|
| Availability calendar with conflict detection | IMPLEMENTED NOT VALIDATED (race-prone) | `room_service.get_room_availability_slots` (`room_service.py:710-784`), `check_room_availability` (`:38-75`). Uses standard overlap predicate. **No DB-level guarantee** — no Postgres `EXCLUDE USING gist`, no `tstzrange`. Mitigated by `with_for_update()` on the `Room` row in `rooms.py:986`, but the duplicate `meeting_rooms.py:111-179` **does not lock the room** before insert. |
| Setup / teardown buffer time | NOT IMPLEMENTED | No `setup_minutes`/`teardown_minutes` columns. `RoomPrepNote` (`room.py:316-348`) captures setup *instructions* but does not extend the reserved window. |
| Equipment booking tied to room | PARTIAL | `RoomEquipment.total_quantity` exists (`room.py:239-256`) but is **never queried during booking**. Two simultaneous bookings can both reserve the only projector. `equipment_requested` is just a string array on the reservation (`room.py:145`). |
| **Public meeting room policy enforcement** | **NOT IMPLEMENTED** | Zero matches for "first amendment", "content-neutral", "viewpoint" repo-wide (outside unrelated text in `seed_ban_tracker.sql`). Detailed staff procedure (no admission fees, no sales, 4hr/session, 2/month limit, $75/hr after-hours fee) lives only in a knowledge-base seed: `backend/app/seeds/seed_batch_staff_facing.py:103`. **None of it is enforced in code.** `Room` has no `policy_text`, `requires_policy_acceptance`, `agreement_version` columns; `RoomReservation` has no `policy_accepted_at` or `agreement_version_id`. The booking form (`RoomBookingPage.tsx:798-804`) shows only a 1-line check-in reminder — no agreement checkbox, no terms link, no acceptance state. |
| Booking approval workflow | IMPLEMENTED NOT VALIDATED | Auto-approve study/computer-lab; pending for meeting-room/event-space (`room_service.py:234-241`). Staff approve/deny with email (`room_service.py:1100-1166`). Recurring children cascade via raw SQL UPDATE (`room_service.py:352-364`). The duplicate router in `meeting_rooms.py:240-318` does not send email and does not handle recurring children. |
| Repeat booking limits | PARTIAL | Only enforcement: **1 reservation per patron per day** (`room_service.py:188-207`), hardcoded. No weekly/monthly cap, no per-room cap, no enforcement of "2 sessions per month per group" from the KB. `User.room_reservation_no_show_count` is incremented but **never checked at booking time** (`room_service.py:638-641`). |
| Fee structure for after-hours / commercial | NOT IMPLEMENTED | Zero schema fields for fees, after-hours rates, commercial-use surcharges. The "$75/hour facility fee" exists only as KB text. The cash drawer can record a manual "Meeting Room Fee" (`seed_batch_patron_services.py:394`) but the booking system is unaware. **No automatic fee calculation, no payment-before-booking flow.** |
| Recurring reservations | PARTIAL | Children are persisted (`room_service.create_recurring_reservations:271-334`). Bugs: (a) `monthly` uses `timedelta(days=30)` — dates drift; (b) conflicting children are **silently skipped** with no patron notice (`:309-313`); (c) no DST awareness; (d) no cap on child count. The **frontend exposes no UI** to create recurring bookings — API-only feature. |

### 5. Computer reservations

| Capability | Status | Evidence |
|---|---|---|
| Time limits / extension rules | IMPLEMENTED NOT VALIDATED | Per-computer `max_session_minutes`, `max_extensions_per_day` (`computer.py:111-114`). Two parallel session models drift: `ComputerSession` in `cipa_compliance.py:205` defaults to 120 min; booking-side defaults to 60. |
| Walk-in user eligibility | IMPLEMENTED NOT VALIDATED | Authenticated walk-in only; non-cardholders need a staff-issued `GuestPass` (`computers.py:444-466`). 7-day expiry. **Computer-type access controls (kids/teen/adult/accessible) are not enforced** — `allowed_computer_types` on `GuestPass` (`computer.py:336`) is read by no code. |
| Privacy at end of session | NOT IMPLEMENTED | `end_session` (`computer_service.py:213-248`) only updates DB rows. **No Deep Freeze / SmartShield / userprofile-reset trigger.** No data-destruction script call. The `LAPTOP_LENDING_AGREEMENT` (`equipment.py:738-742`) promises a system reset on return; for in-library workstations there is not even a placeholder. |
| Logging and retention of reservation data | NOT IMPLEMENTED | `ComputerSystemLog` and `ComputerSession` rows have no TTL and no scheduled-purge job. `ip_address` stored as plain `String(45)` (`cipa_compliance.py:273`), not hashed, despite a comment claiming otherwise. |
| Equity considerations | PARTIAL | FIFO waitlist (`computer.py:283`, `computer_service.py:418-450`). **No per-patron daily-quota cap**: a single patron can stack consecutive reservations; no "one active session per patron" check (`computer_service.py:97-154`). |
| CIPA Internet-Use acceptance during booking | NOT IMPLEMENTED | `ComputerSession.policy_acceptance_id` is defined (`cipa_compliance.py:241-244`) but **no booking code path populates it**. CIPA acceptance is claimed elsewhere; not wired here. |

### 6. Tech and equipment lending

| Capability | Status | Evidence |
|---|---|---|
| Hotspot lending — usage non-tracking (ALA stance) | COMPLIANT | `EquipmentType.HOTSPOT` is a tagged checkout (`equipment.py:32`). No fields, log, or service method records sites visited or data consumed. Good. |
| Roku / streaming devices | NOT IMPLEMENTED | No `ROKU`, `CHROMECAST`, `FIRE_TV`, `APPLE_TV` enum value (`equipment.py:29-52`). |
| Laptop / tablet lending | PARTIAL | `LAPTOP`, `TABLET`, `E_READER` types exist. `LAPTOP_LENDING_AGREEMENT` template (`equipment.py:712-762`) promises system reset on return; **no code performs the reset.** Tablet uses default agreement (no tablet-specific agreement). |
| Borrowing agreements / waivers | IMPLEMENTED NOT VALIDATED | Lifecycle PENDING→SIGNED→EXPIRED/REVOKED (`equipment.py:99-104`). Signature is `String(255)` typed name + `ip_address` + `signed_at` — **no cryptographic signing, no PDF artifact, no hash chain**. Validity hardcoded at 365 days. |
| Damage / loss workflow | PARTIAL | Status enums exist (`equipment.py:61-62`). **No API endpoint to mark equipment lost or damaged** outside the return-condition path (no `/equipment/{id}/report-lost`). Staff would patch via free-form `PATCH /{equipment_id}` (`equipment.py:179`) — no enforced fee assessment, no patron-account hold, no `ops_audit` entry. Deposit deduction at return is supported (`equipment_service.py:558-575`) but **does not call `audit_log_event`**, violating the CLAUDE.md mandatory rule for financial operations. |

### 7. Payment processing for paid programs

| Capability | Status | Evidence |
|---|---|---|
| Card processor integration | NOT IMPLEMENTED / STUB | All `stripe_payment_intent_id` columns are placeholders (`models/digital_access.py:9-11`, `ebook_access_card.py:75-76`, `overflow_purchase.py:36`, `pod_order.py:62`). `metislib_client.py:364` hardcodes `"pending_stripe_integration"`. `account_security.py:828`: `has_stripe_connected=False  # Placeholder`. **No PayPal / Square / Braintree / Authorize.net code anywhere.** |
| Tokenization | NOT IMPLEMENTED | No hosted-fields integration, no client SDK calls. |
| Refund workflow | PARTIAL (cash only) | Fines/makerspace/print services record refunds in DB rows; no card-side reversal because no card-side capture. |
| Sliding scale / fee waiver | NOT IMPLEMENTED | No fee waiver flag, no eligibility table. |
| Receipt generation | PARTIAL | `staff_fines/fines.py:368-590` generates a receipt number; no PDF email. |
| Event registration ↔ payment | NOT IMPLEMENTED | `event.py` has no `fee`/`cost`/`price` field. `EventRegistration` has no payment fields. **All events are de-facto free.** `attendance.py:119` `event_cost` is library-side cost-per-event for ROI, not a patron charge. |
| PCI scope | NOT YET IN SCOPE | Since no card data is ever taken, current PCI scope is nil. The moment Stripe is wired up, the placeholder columns and direct Stripe Connect copy in `notifications/templates.py:561-684` (which references royalty payouts and `dashboard.stripe.com`) imply patron-facing card capture is *anticipated* but not built. Recommend Stripe Elements or Checkout (hosted) so the library never holds PAN. |

### 8. Communications

| Capability | Status | Evidence |
|---|---|---|
| Email infrastructure | IMPLEMENTED + TESTED | Resend with SendGrid fallback (`backend/app/core/email.py:177-179`). RFC 8058 `List-Unsubscribe` and `List-Unsubscribe-Post: One-Click` (`:197-202`). Bounce webhook (`:1031-1095`). |
| Unsubscribe / CAN-SPAM | IMPLEMENTED NOT VALIDATED | Per-email-type tokens, list-unsubscribe header, reason capture (`unsubscribe_service.py:33-161`). |
| TCPA / SMS opt-in | IMPLEMENTED NOT VALIDATED | `sms_phone_verified` enforced (`sms_sender.py:42`), per-event-type opt-out (`notification_preferences_service.py`). **Two parallel SMS code paths** — `notifications/sms_sender.py:55-61` is a stub returning False; `services/sms_service.py:366-475` has working Twilio. Confusing. |
| Frequency caps to avoid notification fatigue | NOT IMPLEMENTED | No `frequency_cap`, `throttle_per_day`, quiet-hours, or per-user max. |
| Confirmation email on registration | IMPLEMENTED NOT VALIDATED | `events.py:567-585`, fire-and-forget `try/except`. |
| Confirmation on waitlist join | NOT IMPLEMENTED | The conditional at `events.py:567` excludes `WAITLISTED`. |
| Pre-event reminders | STUB | Templates and enum exist (`notifications/templates.py:945`, `types.py:108`). No scheduled job scans `events`/`event_registrations`. `reminder_requested` is collected and **never honored**. |
| Cancellation notifications | NOT IMPLEMENTED | Templates exist but never invoked from event flow. Closure handler is a stub. |
| Waitlist promotion notifications | NOT IMPLEMENTED | Promoted patrons are silently flipped to `CONFIRMED` and **never told**. The cancelling staff sees `promoted_email` in the API response, but the patron does not get an email. |

### 9. Attendance tracking

| Capability | Status | Evidence |
|---|---|---|
| Check-in workflow (QR, card, walk-in, head count) | IMPLEMENTED NOT VALIDATED | Full surface: `backend/app/api/v1/attendance.py:113-491`, `models/attendance.py:67-289`. |
| No-show tracking | PARTIAL | `User.room_reservation_no_show_count` increments (`room_service.py:638-641`) but is never read; no event-side no-show count. |
| Walk-in capture | IMPLEMENTED NOT VALIDATED | `AttendanceCheckIn.guest_name`/`guest_email` for anonymous walk-ins. |
| Attendance counts feeding state library reporting | NOT INTEGRATED | `annual_report_service.py:483-490` queries `ProgramRegistration` (a separate table). Imports of `Event`/`EventRegistration` at `:37-38` are **unused for stat aggregation**. `AttendanceSession` is a third surface — also disjoint from annual aggregation. |
| Retention of attendance records by patron | NOT IMPLEMENTED | No purge policy on `AttendanceCheckIn`. |

### 10. Public-facing event listings

| Capability | Status | Evidence |
|---|---|---|
| Per-event `.ics` download | IMPLEMENTED NOT VALIDATED | Frontend-only (`frontend/src/utils/calendarExport.ts`) with Google Calendar and Outlook URL generators. |
| Server-side public iCal feed | NOT IMPLEMENTED | No `/events.ics`, no subscribable VCALENDAR endpoint. Patrons cannot subscribe to "all library events" in a calendar app. |
| RSS / Atom for events | NOT IMPLEMENTED | Atom is implemented for `blog` (`api/v1/blog.py:196-214`); no event feed. |
| Filtering and search | IMPLEMENTED NOT VALIDATED | Filters by category/audience/tag/series/featured + ILIKE on title+description (`events.py:99-150`). |
| Multilingual support | PARTIAL | UI translations for 7 locales (`frontend/src/i18n/translations/`). **Backend `Event` has no language column or translations table** — `title`/`description`/`category`/`audience` are single strings. Cannot publish a bilingual event. |
| Cross-promotion with reading programs / other modules | PARTIAL | Reading programs, makerspace, board are full modules, but there is no cross-module aggregation API ("show me everything happening at the library Saturday"). |

### 11. Internal staff tools

| Capability | Status | Evidence |
|---|---|---|
| Event creation permission model | PARTIAL | All event-write routes gated by `require_staff` (`events.py:402, 422, 464, 600`). No fine-grained "events_editor", "events_approver". |
| Edit / approval permissions | NOT IMPLEMENTED | No event-level approval — see §1. |
| Multi-branch event coordination | NOT IMPLEMENTED | `Event.location` is a free string, not an FK to `Branch`. The closure handler matches on `Event.location == branch.name` (`closure_management_service.py:340`), which silently misses any typo. |
| Staff schedule display | OUT OF SCOPE / SEPARATE MODULE | A staff scheduling module exists elsewhere; not coupled to event/room booking. |

### 12. Reporting

| Capability | Status | Evidence |
|---|---|---|
| State library reporting on programs and attendance | IMPLEMENTED NOT VALIDATED | `annual_report_service.py:470-544` — queries `Program`/`ProgramRegistration`, breaks down by audience, exports XLSX/PDF/XML (`api/v1/annual_reports.py:398-731`). **Does not include `Event`/`EventRegistration`.** |
| Per-program ROI analysis | IMPLEMENTED NOT VALIDATED | `attendance.py:119` `event_cost`, `attendance_service.py` cost-per-attendee. |
| Demographic reporting with privacy guardrails | PARTIAL | `attendance_by_age_group` (JSON aggregate) on `Program` (`models/program.py:152`) and `AttendanceSession.head_count_by_age` (`attendance.py:108`). No K-anonymity threshold, no suppression of small cells. |

### 13. Cross-module integration

| Capability | Status | Evidence |
|---|---|---|
| Reading programs | IMPLEMENTED NOT VALIDATED | `api/v1/reading_programs.py`. |
| Makerspace workshops | IMPLEMENTED NOT VALIDATED | Separate full module with payments, reservations, certifications. |
| Computer class series | NOT INTEGRATED | Could live in either `Event` or `Program`; not unified. |
| Board meeting calendar feed | PARTIAL | Board module is full but has no public iCal feed. Per-event ICS download only. |

### 14. Data retention

| Capability | Status | Evidence |
|---|---|---|
| Registration data retention duration | NOT DEFINED | No env var, no config field, no scheduled purge for `EventRegistration`, `RoomReservation`, `AttendanceCheckIn`, `ComputerReservation`, or `EquipmentCheckout`. |
| PII purge schedule | PARTIAL | `data_retention_service.py` purges password history, refresh tokens, holds, reading lists, etc. — and a single **broken** line for event registrations. |
| **GDPR account-deletion bug** | BROKEN | `data_retention_service.py:366` runs `delete(EventRegistration).where(EventRegistration.user_id == user_id)`. **`EventRegistration` has no `user_id` column** (`models/event_registration.py:14-26` only has `patron_email`). The deletion path will raise at runtime. |
| `RoomReservation`, `AttendanceCheckIn`, `ComputerReservation`, `EquipmentCheckout` purge on account deletion | NOT IMPLEMENTED | None of these are touched by `data_retention_service.py`. |
| Anonymization after event completion | NOT IMPLEMENTED | No job to scrub `patron_email`/`patron_phone` from past `EventRegistration` rows after a configurable horizon. |

---

## Accessibility compliance posture (DOJ Title II readiness — April 2027 deadline)

DOJ's Title II rule (28 CFR Part 35, published April 2024) requires public-entity web content to conform to **WCAG 2.1 AA** by **April 24, 2026** for entities serving ≥50,000 (or April 26, 2027 for smaller entities). A public library deployed on L30 today is materially exposed.

**Substantive gaps blocking AA conformance:**

1. **WCAG 3.1.1 (Language of Page).** `<html lang="en">` is hardcoded in `frontend/index.html:2` and never updated when the user switches locales. Six of seven supported translations cause an automatic AA failure. Fix: synchronize `document.documentElement.lang` from the i18n context.
2. **WCAG 3.1.2 (Language of Parts).** Backend `Event` has no language column; bilingual content shipped in a single `description` is not marked up at all.
3. **WCAG 4.1.2 / 1.3.1 (Name, Role, Value / Info and Relationships).** `ComputersPage.tsx` (150 lines, public-facing) has zero ARIA, zero `htmlFor`, no semantic roles for the reservation cards. `ProgramRegistrationModal.tsx` lacks `role="dialog"`, `aria-modal`, focus trap, and ESC handling — uses a `<div>` modal pattern that screen readers cannot announce.
4. **WCAG 2.4.3 (Focus Order) / 2.1.2 (No Keyboard Trap).** `ProgramRegistrationModal` has no `FocusTrap` and no focus restore. Keyboard users will tab into the page beneath the open modal.
5. **Accommodation request as structured field.** Title II compliance is more than WCAG: §35.106 also covers programs and services. Public-library events that allow patrons to request ASL, captioning, large print, or sensory accommodations need a **structured, auditable workflow**, not free text. The `Event` and `EventRegistration` models have **no such field**. The lone "accessibility needs" textarea in `ProgramRegistrationModal` is stored only in the user's `localStorage` (`:66`) and never reaches the backend. This is a substantive denial-of-service to disabled patrons.
6. **Per-event accessibility statement.** No field on `Event` to declare "this room is wheelchair accessible / this program will be ASL-interpreted / sensory-friendly". The site-wide AccessibilityPage (`AccessibilityPage.tsx:29-156`) makes a blanket claim of WCAG 2.1 AA conformance that cannot be supported by the code.

**What is in place:**

- Skip links with tests (`Layout.tsx:229-249`, `Layout.test.tsx:158-742`).
- Modal a11y for `RegistrationModal` (event reg) and `EventDetailModal`.
- `EventForm` and `RoomBookingPage` show competent ARIA and focus-on-error patterns.
- `@axe-core/playwright`, `jest-axe`, `lhci` are wired into CI; `accessibility.yml` runs jest-axe on PR. Coverage of components by `toHaveNoViolations` assertions is shallow.
- WCAG-tagged contrast and timing fixes in `frontend/src/index.css:80, 558, 631, 1050` and `SessionTimeoutWarning.tsx:19`.

**Bottom line for procurement:** L30's accessibility claim is **unsupported by the codebase**. Conformance work is not a sprint; it is a multi-quarter program. A library bound by the April 2027 deadline and adopting L30 today must budget that work as a precondition to launch.

---

## First Amendment exposure assessment

Public libraries that open meeting rooms to non-library groups create a *limited public forum*. ALA's Library Bill of Rights and ~50 years of First Amendment case law (e.g., *Concerned Women for America v. Lafayette County*) require that access policies be **content-neutral and viewpoint-neutral**, applied with consistent, written criteria, and that any required user agreements be **policy-version-pinned and acceptance-logged** to defend the library against discriminatory-application claims.

**L30 today does none of this for meeting rooms:**

- `Room` has no `policy_text`, `policy_version`, `requires_policy_acceptance`. `RoomReservation` has no `policy_accepted_at`, `policy_version_id`, or content-neutral assertion.
- The frontend booking form (`RoomBookingPage.tsx:521-831`) has no agreement checkbox, no terms link, no acceptance state.
- The actual policy text — including its commercial-use restriction, after-hours fee, and the "no implied endorsement" clause — exists only as a knowledge-base seed string at `backend/app/seeds/seed_batch_staff_facing.py:103`. It is not displayed at booking time and is not version-controlled.
- Approve/deny endpoints (`meeting_rooms.py:272-318`, `staff/rooms.py:460-548`) record `rejection_reason` as free text. There is **no taxonomy of denial reasons**, no audit log entry tied to a content-neutral checklist, and no way to surface "we denied 12 bookings this year — for what reasons?" to defend a future denial in court.
- By contrast, the **CIPA (Internet Use Policy) acceptance workflow is properly built** (`api/v1/cipa_compliance.py:67-141`, `cipa_compliance.py:241-244`) — version-pinned, recorded per-session. The meeting-room domain has nothing analogous.

**Exposure scenario:** a community group is denied a meeting room. They allege viewpoint discrimination and request all denials from the past 24 months with reasons. L30 cannot produce a defensible record. The library has to settle.

**Recommended remediation** (high-level, not implementation):

1. Add `policy_versions` table and pin reservations to a version row.
2. Require explicit acceptance at booking time, mirror it on the receipt email.
3. Replace freetext `rejection_reason` with a structured taxonomy of content-neutral denial reasons + free-text supporting note.
4. Add an `ops_audit` event for every approve/deny.
5. Add a public "meeting room policy" page that ties versions to effective dates.

---

## Payment processing PCI scope assessment

**Today's scope: nil-but-fragile.** No card processor is integrated. No PAN ever crosses L30's boundary. Merchant scope is therefore zero, but the placeholder columns and copy invite future error.

**As soon as Stripe (or any processor) is wired up, the architecture matters:**

- The `stripe_payment_intent_id` columns scattered across `digital_access`, `ebook_access_card`, `overflow_purchase`, `pod_order` suggest the team intends to use **Payment Intents** — that is the right primitive.
- The notifications template at `notifications/templates.py:561-684` references `dashboard.stripe.com` and **royalty payouts** to *authors*. This implies **Stripe Connect** for outbound transfers to indie authors. Connect does not raise PCI scope on the library if the library uses Stripe-hosted payouts and Express/Standard accounts; if the library plans to act as a marketplace with on-platform card capture, the scope conversation gets more involved.
- For event fees / room fees / fines, the lowest-PCI-scope path is **Stripe Checkout** (hosted page) or **Stripe Elements with iframed card field** — server never sees the PAN. The current code does not stub which is intended.

**Findings:**

1. The **fines, makerspace, and print** services already support a `payment_method` *string* and a manual `paid` flag (`staff_fines/fines.py:368-590`, `makerspace/payment_service.py:34-111`, `print_service.py:244-263`). Online card capture is the missing piece.
2. **No fee fields exist on `Event` or `Room`/`RoomReservation`.** Adding a paid-event flow requires schema additions before the processor question matters.
3. CLAUDE.md mandates that **financial operations write to both `ops_audit` and `audit_log_event` (HMAC-signed)**. Spot check: equipment deposit deduction (`equipment_service.py:558-575`) **does not call `audit_log_event`** — already in violation, before any processor is added.

**Recommended posture before any merchant onboarding:**

- Use Stripe Checkout / Elements to keep L30 in **SAQ A** scope.
- Never log card data fields; ensure PII filter middleware (`backend/app/middleware/pii_filter.py`) covers any Stripe webhook payloads.
- Add `event_fee_cents`, `event_currency`, `is_taxable` to `Event`; add `RoomReservation.fee_cents`.
- Wire `audit_log_event` at every charge/refund site, per CLAUDE.md.
- Run the existing `compliance_tracking.uses_payment_processor` and `card_data_tokenized` flags as **enforced** assertions, not metadata.

---

## Comparison to LibCal and Communico

| Capability | LibCal | Communico | L30 today |
|---|---|---|---|
| Recurring events with RRULE / "edit all future" | Yes | Yes | NO — `series_id` string only |
| Public iCal feed (subscribable) | Yes | Yes | NO — per-event .ics download only |
| Per-event accommodation request workflow | Yes (varies) | Yes | NO — free text in `localStorage` only |
| Sensory-friendly / ASL / captioning event flags | Yes | Yes | NO |
| Meeting-room policy version pinning + acceptance | Yes (LibCal Spaces) | Yes | NO |
| Fee structure for after-hours / commercial use | Yes | Yes | NO |
| Equipment booking with quantity reconciliation | Yes | Yes | PARTIAL — quantity tracked, not enforced |
| Co-presenter / partner modeling | Yes | Yes | NO |
| Online card payment for paid programs | Yes (via processor) | Yes | NO — placeholders only |
| Group / family registration (multi-seat) | Yes | Yes | NO — one row per seat |
| Capacity + waitlist with promotion notifications | Yes | Yes | PARTIAL — promotion is silent |
| Pre-event reminder emails | Yes | Yes | NO scheduled job |
| Multi-branch coordination | Yes | Yes | PARTIAL — `Event.location` is freetext |
| State annual report integration (programs) | Yes (via export) | Yes | PARTIAL — only via `Program` (separate table); `Event` not counted |
| WCAG 2.1 AA conformance claim | Documented (varies) | Documented | Aspirational claim, not supported by code |
| Multilingual event content (data layer) | Yes | Yes | NO — single-language fields |
| Accessibility request audit trail | Yes (varies) | Yes | NO |

**Where L30 is *ahead* of incumbents:**

- Hotspot lending properly **does not** track usage — aligned with ALA's privacy stance. (LibCal does not even ship hotspot lending; that is usually a circulation-system feature.)
- Walk-in room queue, occupancy sensor hooks, and queue-position display (`models/room.py:380-434`) are unusual surface area.
- Event-review moderation pipeline with content flagging (`events.py:780-1110`) is not standard in LibCal.

These are nice differentiators but **do not offset the gaps** in policy enforcement, accessibility, and notifications.

---

## Recommended disclosures

If L30 is sold to a public library *as-is*, procurement disclosures should include, at minimum:

1. **Recurring events are not supported.** Each occurrence must be hand-created.
2. **Pre-event reminders are not sent**, despite the registration form offering an opt-in.
3. **Waitlist-promoted patrons are not notified.** Staff workflow is required to email them.
4. **Event cancellation does not notify registrants.** Bulk cancellation is unsupported.
5. **No card payment processing is integrated.** All fee collection is staff-recorded cash/check.
6. **All library events are functionally free.** There is no event-fee schema or paywall.
7. **Public meeting room policy is not enforced or version-pinned.** Booking creates no acceptance record.
8. **Accessibility accommodation requests are not captured at the data layer.** Existing UI is theatre.
9. **Document `<html lang>` does not update on language switch.** WCAG 3.1.1 violation in 6 of 7 languages.
10. **`Event` records are not included in annual report aggregation.** Use `Program` for state-reportable programs.
11. **Two routers register at `/rooms`.** Behavior depends on registration order.
12. **GDPR account-deletion is broken** for `EventRegistration` and does not touch `RoomReservation`, `AttendanceCheckIn`, `ComputerReservation`, `EquipmentCheckout`.
13. **Equipment financial deposits do not write to the tamper-evident audit log**, contradicting CLAUDE.md and PCI good practice.

---

## Recommended next steps

In rough priority order, focusing on user-impact and legal exposure:

1. **Stop the bleeding on the silent waitlist promotion.** Send `EVENT_REGISTRATION_CONFIRMATION` (or a dedicated `EVENT_WAITLIST_PROMOTED` template) when status flips at `events.py:704-705, 759-761`. This is a one-day fix.
2. **Wire the pre-event reminder job.** Iterate `events` joined to `event_registrations` where `reminder_requested=True` and `start_time` is in the next 24 h; emit `EVENT_REMINDER`. Mirror existing `notification_jobs.py` patterns.
3. **Wire `EVENT_CANCELLED`.** When staff cancels an event, fan out to all confirmed and waitlisted registrants. Hook into the `closure_management_service` stub at `:328-350`.
4. **Fix the duplicate `/rooms` router collision.** Pick `rooms.py` or `meeting_rooms.py`; delete the loser; consolidate tests.
5. **Fix the GDPR deletion bug.** `EventRegistration` is keyed on `patron_email`, not `user_id`. Add `RoomReservation`, `AttendanceCheckIn`, `ComputerReservation`, `EquipmentCheckout` to `data_retention_service.delete_user_data`.
6. **Add structured accommodation fields** to `EventRegistration`: `accommodation_requests: ARRAY(String)` (asl, captioning, large_print, sensory, mobility, alt_format, other) + `accommodation_notes: Text`. Send to staff via existing notification path. Stop relying on `localStorage`.
7. **Synchronize `<html lang>` with i18n locale.** One line of effort, removes a categorical WCAG 3.1.1 failure.
8. **Add meeting-room policy versioning + acceptance.** New `policy_versions` table; link `RoomReservation.policy_version_id`; require explicit acceptance at booking time; replace freetext denial reason with a structured taxonomy.
9. **Decide and document the `Event` vs `Program` boundary.** Either roll `Event` into annual-report aggregation, or document that `Program` is the source of state-reported counts and route storytimes/clubs accordingly.
10. **Implement recurring events** (`RRULE` field on Event, occurrence generation, "edit all future" semantics). This is multi-week work.
11. **Add a server-side iCal feed** at `/api/v1/events/calendar.ics` (and per-branch variants).
12. **Implement laptop/computer system-reset on return / session end.** The agreement promises it; nothing performs it.
13. **Decide payment processor strategy.** If Stripe is the answer, use Checkout/Elements to stay in SAQ A. Add `event_fee_cents` and `RoomReservation.fee_cents`. Wire `audit_log_event` at every charge/refund.
14. **Captcha or proof-of-work** on the public registration endpoint (`POST /events/{id}/register`). This is unauthenticated, unrated-limited, and trivially scriptable today.
15. **Increase axe coverage** to all public pages and modals; add `ComputersPage` and `ProgramRegistrationModal` to the regression suite.

---

## Honesty check

This audit was assembled in a single session by reading code statically. Specific limitations the reader should keep in mind:

- I did **not** run the test suite. Where I marked something "IMPLEMENTED NOT VALIDATED" because tests exist, I did not confirm they pass on the current branch.
- I did **not** run any frontend page in a browser, did not run axe on a live page, and did not measure actual color contrast. Findings on accessibility are derived from grep/Read of source. A real assistive-technology test pass would surface more.
- I have **not verified** the production database schema matches the SQLAlchemy models in source. CLAUDE.md notes that "Raw SQL schema init diverges from Alembic" — this audit assumes the code-level model is the truth.
- The "two routers at `/rooms`" finding is based on `registry.py:154-155, 576-577`. I did not boot the FastAPI app to confirm which router wins; the conclusion that it is a wiring bug is from inspection, not runtime.
- The "GDPR deletion is broken" finding is high-confidence — `EventRegistration.user_id` is a missing column — but I did not actually trigger the deletion path.
- The "no card processor integrated" finding is also high-confidence: `import stripe` is absent from `backend/app/`, and the only `stripe.*` references are model columns, doc strings, and notification HTML. If a Stripe service module exists in a directory I did not search (e.g., `app/payments/`), this finding could need correction; I did not find one.
- I did **not** review every one of the 268 files in `backend/app/api/v1/`. I followed the entry points named in the brief (events, rooms, meeting_rooms, walk_in_rooms, computers, equipment, tech_booking, attendance, annual_reports) and a tight perimeter around them. There may be undocumented adjacent endpoints I missed.
- "Comparison to LibCal/Communico" reflects publicly-documented capabilities of those products as of authoring; specific tier and add-on availability may differ.

If anything in this report would block a procurement decision, **re-verify it against a running instance** before relying on it.
