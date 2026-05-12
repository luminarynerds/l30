---
title: Library and L30 glossary
audience: all-staff
diataxis: reference
estimated_time: 10 min
last_reviewed: 2026-05-12
app_routes: []
---

# Library and L30 glossary

## What this is for

A reference for the library-specific and L30-specific terms used throughout the staff documentation.

## When you'd use it

- Looking up an unfamiliar term while reading another doc.
- Checking the canonical name for a concept before writing a patron-facing message.

## General library terms

Standard library and ILS (integrated library system) terms. Most carry over from print-era cataloging and circulation.

| Term | Meaning | Example |
|------|---------|---------|
| bib (bibliographic record) | Metadata record describing a work: title, author, subjects, identifiers. One bib can have many copies. | A bib for *Pride and Prejudice* covers every edition cataloged together. |
| item | A physical or digital thing the library lends, attached to a bib. | A hardback of *Pride and Prejudice*. |
| copy | A physical instance of an item. L30 tracks copies via `item_copies`. | The library owns three copies of one DVD. |
| holding | A library's statement of what it owns for a bib, with location and call number. | Two copies at main, one at bookmobile. |
| barcode | Unique identifier on an item or card that scanners read. | Scan the barcode during `Check Out`. |
| call number | The shelf address for an item, usually Dewey or LC. | `813.54 LEE`. |
| MARC | MARC21, the canonical bibliographic format L30 uses. Bibs are stored MARC-first. | Staff edit bibs through a form that writes MARC21. |
| BIBFRAME | Linked-data format intended as a long-term successor to MARC, not yet a replacement in practice. L30 stores MARC-first and derives BIBFRAME 2.0 via one-way sync. | BIBFRAME output is read-only; corrections go to MARC. |
| ISBN | International Standard Book Number. Identifies a specific edition. | Two paperback editions can have different ISBNs. |
| OCLC | OCLC number from WorldCat. Used for Z39.50 copy cataloging. | Importing by OCLC number pre-fills MARC fields. |
| hold | A patron's request to be next in line for an item. Statuses: `pending`, `ready`, `fulfilled`, `cancelled`, `expired`. | A patron places a hold on a checked-out copy. |
| hold shelf | Physical shelf where ready holds wait for pickup. L30 supports slot assignment like `A-03`. | Pull the hold from slot `A-03`. |
| hold queue | Ordered line of patrons waiting for the same bib. | Position 1 is next to get the item. |
| fine | Charge that accrues from a circulation event over time, such as overdue days. | `$0.10` per day for an overdue DVD. |
| fee | One-time charge, such as a replacement or processing cost. | `$25.00` replacement fee for a lost book. |
| lost-item charge | Combined replacement plus processing fee applied when an item is declared lost. Status moves to `lost` or `lost_by_patron`. | Posts when staff mark the checkout `lost`. |
| due date | Date and time a checked-out item is owed back. | Books due 21 days after checkout. |
| renewal | Extending the due date on an active checkout. L30 tracks `renewal_count`. | A patron renews for another two weeks. |
| overdue | A checkout past its due date. May trigger fines or suspension. | An item one day past due is overdue. |
| recall | Staff or system action that shortens a due date, usually to fulfill a hold. <!-- check against codebase --> | Staff recall a long checkout when a faculty hold comes in. |
| suspension | Automatic, time-bounded patron status. Lifts when `suspended_until` passes or conditions clear. | Suspended 14 days after a third overdue notice. |
| restriction | Staff-applied limit on an account, such as blocking holds or capping checkouts. <!-- check against codebase --> | Blocks new holds during a dispute investigation. |

## Patron-facing roles and accounts

How accounts are owned and how they behave. L30 uses a three-tier age model (under-13, teen 13-17, adult) and a household model for parental access.

| Term | Meaning | Example |
|------|---------|---------|
| patron | A community member with a library account. The `PATRON` role is default. | A new sign-up is a patron in good standing. |
| household | Group of accounts linked by a parent/guardian relationship. | A parent and two children share one household. |
| parental consent (COPPA) | Verifiable parental consent required before collecting personal information from a patron under 13. L30 enforces a 7-day consent-token flow before the account activates. | Login blocked for a 10-year-old until consent is recorded. |
| guardian | The adult on record for a minor patron, stored on `parent_guardian_id`. Called the "parent" in patron-facing language; same record. Sees household activity, with teen titles redacted. | Guardian sees a teen has three checkouts but not which titles. |
| primary cardholder | Patron whose card is on record for a household or temporary card upgrade. | Primary cardholder vouches for a temporary card upgrade. |
| account block | Administrative `blocked` status. Set by staff; requires staff to lift. Tracks `block_reason`, `blocked_at`, `blocked_by_id`. | Staff block an account for repeated lost items. |
| account hold | Any condition preventing normal circulation (overdue items, unpaid fees, expired card). Unrelated to a patron *hold* on an item. | An account hold appears at `Check Out` if fines exceed the limit. |
| expiry | Date a card or trial expires. Temporary cards expire at `card_trial_expires_at`. | Temporary card expires 30 days after issue. |
| restricted | Flag indicating limited privileges. Distinct from suspension (automatic) and block (administrative). <!-- check against codebase --> | A restricted patron borrows only from a specific collection. |
| courtesy account | Short-term account for visitors, reduced privileges, near-term expiry. <!-- check against codebase --> | A visiting professor gets a courtesy account. |
| kiosk session | Short-lived session at a public kiosk, scoped to the device. <!-- check against codebase --> | Staff close the kiosk session at end of shift. |

## L30-specific terms

Terms specific to L30's data model and configuration. In patron messages prefer plain language; in staff docs the precise meaning matters.

| Term | Meaning | Example |
|------|---------|---------|
| dashboard function | Tag on a staff user (`dashboard_functions` JSON array) controlling which widgets and tools appear. Values include `front_desk`, `board_ops`. See the Your Account doc. | `["front_desk"]` shows the circulation dashboard. |
| dashboard tone | Per-user setting (`dashboard_tone`): `calm`, `standard`, or `full`. Affects density, not permissions. | A staff member who prefers less noise picks `calm`. |
| function tag | The literal string value in a `dashboard_functions` array. Maps to widgets and routes. | `youth_services` enables the reading-program widget. |
| role | Permission level on `User.role`: `super_admin`, `admin`, `director`, `legal`, `staff`, `patron`, `child`, `bookmobile`, `homebond`. | `director` gates law-enforcement requests. |
| branch | A physical library location. Holds and checkouts scope via `pickup_location_id`. | Main branch and bookmobile are separate branches. |
| circulation policy | Rules for loan period, renewal limits, hold limits, and fines per patron-type and item-type. <!-- check against codebase --> | Adult-fiction policy allows two renewals. |
| fine schedule | Configured rates and caps for overdue fines by item type. | DVD: `$0.25` per day, capped at `$5.00`. |
| reading program | Configured challenge such as summer reading. `ReadingProgram` with `program_type` (`summer`, `winter`, `year_round`, `special`). | 2026 summer reading runs June through August. |
| registration | In L30, signing a patron up for a reading program. Not the same as creating a library account. | A child registers for summer reading at the desk. |
| family group | Group of accounts sharing reading-program progress or household reporting. Often overlaps with household. <!-- check against codebase --> | Three siblings tracked as a family group. |
| reading log entry | Patron-submitted reading minutes (`ReadingLog`). Status: `pending`, `approved`, or `rejected`. | A 30-minute entry awaits staff approval. |
| COUNTER R5 | Standard for vendor-reported e-resource usage. Referenced for reporting, not currently harvested by L30. <!-- check against codebase --> | COUNTER R5 figures come from vendor portals. |
| EZproxy stanza | Configuration block authorizing a database for remote patron access. <!-- check against codebase --> | The JSTOR stanza lives in `config.txt`. |
| SIP2 | Standard Interchange Protocol v2. L30 runs a SIP2 TCP server with TLS for self-check and third-party circ. | The self-check kiosk talks to L30 over SIP2. |
| IMLS report | Annual stats report for the Institute of Museum and Library Services. L30 surfaces counts; the library submits. | The IMLS report needs total circulation and visit counts. |

## Cross-reference notes

A few pairs come up often enough to be worth clarifying.

**Hold vs hold shelf.** A *hold* is the request -- the row that says a patron wants an item. The *hold shelf* is the physical place where a *ready* hold waits for pickup. Patrons "place a hold" but "pick up from the hold shelf".

**Fine vs fee.** A *fine* accrues from a circulation event over time, usually overdue days. A *fee* is a one-time charge, such as a replacement cost or lost-item charge. If a clock is ticking, it is a fine.

**Suspension vs restriction.** A *suspension* is automatic: the system applies it when a condition is met and lifts it when `suspended_until` passes. A *restriction* is staff-applied and needs staff to remove. Use the right word in patron messages so the patron knows whether to wait or contact staff at `{{library_contact_email}}`.

**Registration vs enrollment.** In L30, *registration* means signing up for a reading program, not creating a library account. Use *sign-up* or *new card* for account creation.

**Bib vs item vs copy.** A *bib* is the cataloging record. An *item* is a physical or digital thing attached to that bib. A *copy* is the per-copy unit tracked in `item_copies`. In conversation, staff often say "item" when they mean "copy"; in cataloging and inventory work, keep the three distinct.

## Related

- [Staff orientation](orientation.md)
- [Circulation role orientation](../roles/circulation/orientation.md)
- [Circulation daily workflows](../roles/circulation/daily.md)
