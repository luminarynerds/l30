<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# L30 Patron Analytics Audit

**Date:** 2026-05-06
**Auditor:** Claude (read-only audit)
**Scope:** Readiness to position L30 as a Patron Point / Savannah / OrangeBoy alternative under library privacy ethics, state library confidentiality law, state consumer privacy law, and COPPA.
**Method:** Static read of `/home/user/l30` on branch `claude/audit-l30-library-oLsAN`. No code modified.

---

## Summary

**Top three strengths.**
1. The default privacy posture on the patron object is opt-in, not opt-out. `User.track_reading_history`, `User.allow_staff_access_to_history`, and the parental-consent flag all default to `False`; `discreet_receipts` defaults to `True` (`backend/app/models/user.py:165, 199, 201, 203`). The privacy-settings page documents and surfaces these (`backend/app/api/v1/privacy/account_deletion.py:317-395`). This is the cleanest privacy primitive in the codebase, and it materially differentiates L30 from any commercial patron-analytics product.
2. A real GDPR-style data-rights surface exists. There are working endpoints for export (`backend/app/api/v1/privacy/data_export.py:27`), deletion with 30-day grace and identity verification (`backend/app/api/v1/privacy/account_deletion.py:170-258`), correction with staff approval workflow (`backend/app/api/v1/privacy/data_correction.py`), withdrawal of consent (`backend/app/api/v1/privacy/consent.py:75-132`), and a patron-facing "what gets deleted, what gets anonymized, what stays in backups" transparency endpoint (`backend/app/api/v1/privacy/account_deletion.py:403-451`). These are not stubs.
3. Law-enforcement response is taken seriously as a workflow, not just a process document. `RequestType` distinguishes WARRANT, SUBPOENA, NATIONAL_SECURITY_LETTER, COURT_ORDER, INFORMAL_REQUEST (`backend/app/models/law_enforcement_request.py:35-39`); informal requests are coded as "always declined." Disclosures write a `DataSharingLog` row automatically (`backend/app/services/law_enforcement_service.py:768-781`). Patron notification is gated on `patron_notification_permitted` and raises if a gag order forbids notice. This is materially better than what most ILS vendors ship.

**Top three gaps (severity).**
1. **CRITICAL — the consent ledger is structurally present but not wired in.** `ConsentStatus.GRANTED` is **never written by any production code path**. A grep for `ConsentStatus.GRANTED` and `status=ConsentStatus` across `backend/app/` (excluding tests, seeds, and `privacy_ledger.py`) returns zero hits; the only writer is `WITHDRAWN` in `backend/app/api/v1/privacy/consent.py:101`. Newsletter subscription stores its own `consent_given` boolean on `NewsletterSubscription` (`backend/app/api/v1/marketing.py:196`) and does not create a `ConsentRecord`. SMS opt-in, account creation, parental consent, ToS acceptance, "DATA_ANALYTICS" consent — none of these produce ledger rows. The patron-facing endpoint `GET /consent-records` (`backend/app/api/v1/privacy/consent.py:39`) will return an empty list (or seed data) for nearly every real patron. The legal artifact a state library or CCPA enforcement action would ask for is not actually being produced.
2. **CRITICAL — DataSharingLog only fires for law enforcement.** Patron data is sent over the wire to Resend / SendGrid (`backend/app/core/email.py:178-263`), Twilio (`backend/app/core/sms.py:384-417`), and Mailchimp (`backend/app/services/mailchimp_service.py:120-165` syncs first/last name and email per subscriber) on routine operation. None of those code paths write a `DataSharingLog` row. The patron-facing "Who have you shared my data with?" endpoint (`backend/app/api/v1/privacy/consent.py:140`) will display only law-enforcement disclosures, even though substantially more patron PII flows to subprocessors every day. This is privacy-theatre territory: the surface looks right but the data behind it is incomplete in a way that will be obvious to any sophisticated reviewer.
3. **HIGH — patron analytics modules ingest user_id without any consent check, and they're enabled by default.** `journey_analytics.py:530-559` writes a `JourneyEvent` with `user_id` attached for every authenticated user, with no check against `track_reading_history`, `DATA_ANALYTICS` consent, or any other gate. The `patron_engagement_enabled` and `marketing_enabled` feature flags default to `True` (`backend/app/models/organization_features.py:58, 65`). A patron who has never opted into "data analytics" is nonetheless joining a per-user journey event stream the moment they log in. The `patron_segmentation.py` group-export endpoint (`patron_segmentation.py:1079-1115`) emits name, email, phone, and library card for every member with no consent check and no `DataSharingLog` entry.

**Overall readiness.** **Not ready as positioned**, but the bones are good enough that it could be made ready with a constrained workplan. The architecture demonstrates thinking about library privacy ethics in a way that Patron Point, OrangeBoy, and Savannah do not. But significant gaps between the documented posture and the executed posture mean a director who does diligence — or a state library or ALA-aligned privacy advocate who reads the code — will catch the discrepancy, and the anti-extraction marketing line will not survive that scrutiny. **Do not pitch the privacy ledger as evidence yet.** Pitch the privacy-settings primitives, the deletion/export workflow, and the law-enforcement workflow. Disclose the gaps proactively (see Recommended Disclosures).

---

## Detailed findings

### 1. Patron consent management

| Sub-item | Status | Evidence |
|---|---|---|
| Granular consent capture (email, SMS, behavioral, profile sharing, third-party) | PARTIAL | Schema supports it: `ConsentType` includes `EMAIL_NOTIFICATIONS`, `SMS_NOTIFICATIONS`, `MARKETING_COMMUNICATIONS`, `DATA_ANALYTICS`, `THIRD_PARTY_SHARING`, `PARENTAL_CONSENT`, `READING_HISTORY_TRACKING`, `STAFF_ACCESS_TO_HISTORY`, `EVENT_PHOTOGRAPHY`, `PHOTO_RELEASE` (`backend/app/models/privacy_ledger.py:27-39`). But no code writes `GRANTED` records — see below. |
| Default state opt-in vs opt-out | IMPLEMENTED + TESTED | Opt-in: `track_reading_history=False`, `allow_staff_access_to_history=False` (`backend/app/models/user.py:199, 203`). |
| Consent revocation flow | IMPLEMENTED, NOT VALIDATED | `withdraw_consent` POST endpoint at `backend/app/api/v1/privacy/consent.py:75-132` writes a `WITHDRAWN` ledger row and updates the corresponding User flag for `READING_HISTORY_TRACKING`, `EMAIL_NOTIFICATIONS`, `STAFF_ACCESS_TO_HISTORY`. Works only for those three consent types — the others (`SMS_NOTIFICATIONS`, `MARKETING_COMMUNICATIONS`, `DATA_ANALYTICS`, `THIRD_PARTY_SHARING`) write a ledger row but **don't propagate any state change** to user-facing behavior. |
| Audit trail of consent changes | PARTIAL | `consent_records` table is wired with method, IP, UA, policy_version, details (`backend/app/models/privacy_ledger.py:101-160`). But because `GRANTED` is never written, the trail starts only with the first WITHDRAWAL and is incomplete. |
| Display current consent state to patron | PARTIAL | `GET /consent-records` (`consent.py:39`) returns ledger contents — empty for most patrons. Patrons can see privacy settings via `GET /settings` (`account_deletion.py:317`). |
| Re-consent on material policy changes | NOT IMPLEMENTED | `policy_version` field exists on `ConsentRecord` (`privacy_ledger.py:133`) but is never written, never compared. No code path triggers re-consent when the policy changes. |

**Verdict:** The consent ledger looks credible from outside but is largely cosmetic in code. **This is the single most consequential gap for state library reviewers and CCPA/CPRA verifiable-consumer-request review.**

### 2. Data minimization

| Sub-item | Status | Evidence |
|---|---|---|
| Inventory of patron data collected for analytics | IMPLEMENTED | Models exist for tags, groups, journey events, search query logs, click logs, recent searches, reading history (two parallel tables — see §3). |
| Collection tied to stated purpose | NOT IMPLEMENTED | No purpose-binding mechanism. Models do not declare a purpose for which data was collected. Could not find a privacy-impact register or data-flow map in the codebase. |
| Data collected without current feature use | YES (problem) | `SearchQueryLog` has `user_id` (`backend/app/models/search_analytics.py:29-31`) and a corresponding `SearchClickLog` (line 54). I could find no writer of `SearchQueryLog` in services or routers (grep returned only the model definition and `unsubscribe_service.py:_unsubscribe_alert`). The schema is built; in practice the only retained per-user search trail appears to be `RecentSearch` for staff users. **Either it's dormant infrastructure with PII shape, or a writer exists that I missed.** Either way it's a finding. |
| Retention period per data type | PARTIAL | `data_retention_service.py:39-44`: refresh tokens 30d, password history keep 5, consent tokens 30d after expiry, **checkout anonymization 7 years**, email-block 90d. No retention for journey events, search logs, marketing newsletter records, tags, group memberships, ConsentRecord rows themselves, DataSharingLog rows, recent searches, or any of the engagement tables. |
| Automatic deletion when retention elapses | PARTIAL | `run_all_retention_jobs` (`data_retention_service.py:498`) runs only the seven jobs defined; the rest of the analytics surface area has no retention sweeper. |

### 3. Behavioral data handling

| Sub-item | Status | Evidence |
|---|---|---|
| What behaviors are tracked | IMPLEMENTED | Journey events (5 journey types: search→hold, register, renewal, account self-service, staff checkin) with device/browser/OS/accessibility-mode (`backend/app/api/v1/journey_analytics.py:540-556`); `RecentSearch` for staff (`recent_search.py:13`); `SearchQueryLog`/`SearchClickLog` schemas (`search_analytics.py`); two parallel reading-history tables (see below); checkouts, holds, fines. |
| Search history retention and how long | PARTIAL/UNCLEAR | `RecentSearch` has no retention policy in `data_retention_service.py`; staff queries persist indefinitely. `SearchQueryLog`/`SearchClickLog` similarly have no retention sweeper. |
| Checkout history retention | IMPLEMENTED | `anonymize_old_checkouts` strips `user_id` after 7 years (`data_retention_service.py:413-441`). Reasonable. |
| Aggregation thresholds (k-anonymity) | NOT IMPLEMENTED | No threshold check found anywhere. `patron_segmentation.py:979-1042` (`get_group_stats`) returns checkout/fine totals for any group, including a group with `member_count == 1`, which is direct re-identification. `journey_analytics.py:266-348` (`get_journey_segments`) breaks down by device + user_type without any minimum-N suppression. Grep for "k_anonym", "min_patrons", "aggregation_threshold" returns zero hits. |
| Anonymization / pseudonymization technique | PARTIAL | `data_retention_service.py:331-410` (`_delete_user_data`) sets `user_id=NULL` on Checkout, Fine, AuditLog, ConsentRecord, DataSharingLog, DataCorrectionLog. **This is "user_id removal" anonymization, not k-anonymous or differentially private**. Re-identification from a returned-on-date + item_id combination is plausible for low-circulation items. The dedicated `anonymization_service.py` is for AI/RAG content scrubbing, not patron-record protection — it operates on free text and uses regex + Ollama NER. |
| Consistent with ALA "don't surveil reading" | FAILS in two specific places | (a) `series_management.py:166-183` (`POST /reading-history`) writes `PatronReadingHistory` with no check of `current_user.track_reading_history`. The patron has a separate, unrelated reading-history table that ignores their privacy preference. The `ReadingLog` table (different model, `models/reading.py`) is correctly gated (`backend/app/api/v1/circulation/checkouts.py:360`, `backend/app/services/unified_circulation_service.py:919`). Two parallel tables, only one honors consent. (b) `journey_analytics.py` ingests `user_id` on every event regardless of consent. |

### 4. State library confidentiality compliance

| Sub-item | Status | Evidence |
|---|---|---|
| Library records as protected category | PARTIAL | `state_compliance.py` and `state_compliance_service.py` define `StateComplianceConfig` with `subpoena_sufficient`, `patron_notification_required`, `patron_notification_allowed` fields. Generic framework. |
| Subpoena response workflow | IMPLEMENTED | `law_enforcement_service.py` distinguishes request types (`law_enforcement_request.py:35-39`); checklist requires LEGAL_REVIEW, DIRECTOR_APPROVAL, MINIMIZE_DATA before any data export (`law_enforcement_request.py:416-444`); status must be APPROVED before export endpoint will run (`law_enforcement_service.py:318`). |
| Law-enforcement-warrant default posture | IMPLEMENTED | INFORMAL_REQUEST coded as "always declined" (`law_enforcement_request.py:39`). |
| **Utah confidentiality / GRAMA carveouts** | NOT IMPLEMENTED | Grep across the codebase: zero hits for "GRAMA", "Utah" only appears in unrelated docs. `state_compliance_service.py:254-317` pre-codes only CA, TX, NY, FL, IL. **Utah, the explicit pilot state per the audit prompt, has no pre-coded confidentiality logic.** Default fallback is "court order required, notify patron" which is a reasonable conservative default — but a director shopping in Utah will ask, and the answer is "not yet." |
| 48-state coverage | NOT IMPLEMENTED | Same as above — only 5 states. Framework is extensible by DB row but no library of state statutes is bundled. |

### 5. State consumer privacy law compliance (CCPA/CPRA, UCPA, CPA, CTDPA, VCDPA)

| Sub-item | Status | Evidence |
|---|---|---|
| Right to access | IMPLEMENTED, NOT VALIDATED | `GET /privacy/export` (`data_export.py:27`). No e2e test located beyond `backend/tests/integration/test_gdpr_deletion.py` which is deletion-focused. |
| Right to delete | IMPLEMENTED + TESTED | `DELETE /privacy/account` and `POST /privacy/account/request-deletion` (`account_deletion.py:75, 170`). Tests at `backend/tests/integration/test_gdpr_deletion.py` and `backend/app/tests/test_data_export_deletion.py`. Identity is verified (password). |
| Right to correct | IMPLEMENTED, NOT VALIDATED | `data_correction.py` provides patron-initiated correction request and staff approval. No tests located. |
| Right to data portability | IMPLEMENTED | `data_export.py:27` returns JSON. Includes profile, checkouts, holds, fines, reading log (gated on `track_reading_history`), favorites, lists, event registrations. |
| Opt out of "sale"/"sharing" | NOT IMPLEMENTED | No code path recognizes the CCPA terms-of-art "sale" or "sharing", no Global Privacy Control header recognition (grep: zero hits for "Sec-GPC"), no opt-out signal handling. |
| Verifiable consumer request workflow | PARTIAL | Identity verification is password-on-the-spot for self-service; for proxy/agent requests there is no documented workflow. |

### 6. COPPA and youth services

| Sub-item | Status | Evidence |
|---|---|---|
| Age detection / age gating | IMPLEMENTED | `coppa.py:35` `is_under_coppa_age`. Used in card application (`card_applications.py:117`) and child registration (`children.py:44`). |
| Parental consent workflow | PARTIAL — has a bug | `register_child_account` creates a child with consent token (`children.py:73-91`). However, **`grant_parental_consent` at `children.py:123` calls `get_or_404(db, User, request.token, ...)`, which treats `request.token` as a User primary key, not as a consent-token field**. This will not match real records and will 404 unless `request.token` is coincidentally a numeric user id. The child-account tree is also not linked: the child is created without setting `parent_guardian_id` (`children.py:75-88`). Three GET stubs return HTTP 501 (`children.py:217-241`). |
| Distinct data handling for minors | PARTIAL | `UserRole.CHILD` exists; child account is inactive until consent. No special tracking/analytics suppression for child accounts in journey or segmentation modules. |
| Limits on behavioral tracking of minors | NOT IMPLEMENTED | Journey analytics, search logs, and patron segmentation do not check `is_minor` or `UserRole.CHILD` before recording events. |
| Parental access to minor's data | PARTIAL | `GET /privacy/children` (`children.py:193-214`) lists children **by `User.parent_guardian_id`** — but `register_child_account` never sets this field, so the list will be empty for self-registered minors. |

### 7. Marketing communications law

| Sub-item | Status | Evidence |
|---|---|---|
| CAN-SPAM physical address | PARTIAL — wrong default | `backend/app/core/email.py:25-33`: `PHYSICAL_ADDRESS` is hardcoded to Ontario, Canada with `branding.address_line1/line2` placeholders. Library deploying in the US who doesn't reconfigure branding will ship a non-compliant footer. |
| Sender ID, accurate subject | IMPLEMENTED | Sender from `settings.from_email` and `settings.app_name`. |
| Unsubscribe link | IMPLEMENTED + TESTED | One-click via `List-Unsubscribe-Post: List-Unsubscribe=One-Click` (`unsubscribe_service.py:99-112`); GET endpoint at `marketing.py:718-744`. |
| Subject line accuracy | NOT IMPLEMENTED | No subject-line review pipeline. |
| TCPA: express written consent for marketing SMS | PARTIAL | `ConsentType.SMS_NOTIFICATIONS` exists; SMS subscription flow not located in detail. The model `notification_preferences.py` has SMS preference fields but actual SMS-marketing opt-in (vs transactional) is not clearly distinguished. |
| Suppression list management | PARTIAL | Newsletter has `SubscriptionStatus.UNSUBSCRIBED` (`marketing.py:377`) preserved across re-subscriptions (line 159-167). Email-level "do not email this address ever" suppression list is not present (no global suppression model found). |
| Frequency caps | IMPLEMENTED | `email_safeguards.py` (referenced from `email.py:147`): daily cap + per-patron deduplication. Fail-open if Redis is down, which is an availability/compliance trade-off worth surfacing. |
| Bounce handling | NOT IMPLEMENTED | No webhook receiver located for Resend/SendGrid/Twilio bounce events; no `address_returned_mail_count` increment driven by API; only manual updates. |
| Honoring unsubscribe across channels | NOT IMPLEMENTED | `unsubscribe_service._unsubscribe_all` (`unsubscribe_service.py:261-283`) **only unsubscribes newsletter and arrival alerts**. It does not touch SMS preferences, transactional notifications, or the 15 different `email_*` columns on `NotificationPreferences`. A patron clicking "unsubscribe from all" will continue to receive SMS marketing and most email types. |

### 8. Anonymous and pseudonymous use

| Sub-item | Status | Evidence |
|---|---|---|
| Catalog browsable without login | IMPLEMENTED | Catalog endpoints largely use `get_optional_user`. |
| What's tracked when not logged in | PARTIAL — IP captured | Logging middleware records IP and User-Agent on requests (`logging_middleware.py:353, 393`). Journey analytics ingest accepts unauthenticated users with `user_type="guest"` (`journey_analytics.py:533-535`); session_id is captured. No fingerprinting library used. |
| Logged-in patron browsing without analysis | NOT IMPLEMENTED | No "incognito" mode. There is no opt-out specifically for journey analytics — the only related consent type (`DATA_ANALYTICS`) does not gate the journey event ingest. |
| Separate opt-out of behavioral analytics | NOT IMPLEMENTED | `track_reading_history` governs reading-log writes; it does not govern `JourneyEvent`, `SearchQueryLog`, `SearchClickLog`, `PatronReadingHistory`, or segmentation. |

### 9. Patron self-service rights

| Sub-item | Status | Evidence |
|---|---|---|
| Dashboard of "what data exists about me" | PARTIAL | `GET /privacy/export` returns the data; `GET /privacy/data-sharing` (`consent.py:140`) is the disclosure ledger. The privacy frontend page exists (`frontend/src/pages/PrivacyPage.tsx`) — not read in detail. **No dashboard surfaces journey events, search logs, recent searches, tags, group memberships, or `PatronReadingHistory` records.** |
| Self-service deletion of analytics | NOT IMPLEMENTED | No endpoint for "delete my journey events" or "wipe my segmentation tags." Account deletion deletes everything, but selective analytics-only deletion is not exposed. |
| Self-service export | IMPLEMENTED | `data_export.py:27`. Exports above categories. **Does not export tags, group memberships, journey events, search logs, recent searches, or the second reading-history table (`PatronReadingHistory`).** |
| Self-service correction | IMPLEMENTED | `data_correction.py`. Goes through a staff-approval queue. |
| All without staff intervention | PARTIAL | Deletion, export, withdraw-consent, privacy settings: yes. Correction: requires staff approval (defensible but not zero-touch). |

### 10. Internal access controls

| Sub-item | Status | Evidence |
|---|---|---|
| Staff role gating | IMPLEMENTED | `require_staff`, `require_admin`, `require_director`, `law_enforcement_access` permission across patron_segmentation.py, journey_analytics.py, marketing.py, law_enforcement.py. |
| Logging of staff access to patron records | PARTIAL | `pii_audit.py:65-130` provides a `record_pii_access` helper. `pii_filter.py:104-127` middleware logs IP. Whether every staff read of a patron record produces an audit entry — not exhaustively verified, but a structural mechanism exists. |
| Least privilege defaults | PARTIAL | `allow_staff_access_to_history=False` by default is the right primitive. Whether services consult it before showing reading history to staff — `series_management_service.get_patron_reading_history` (`backend/app/services/series_management_service.py:140`) does not check the flag. |
| Justification capture for individual record access | NOT IMPLEMENTED | No "reason for access" prompt found in patron-search or patron-detail endpoints. Law-enforcement endpoints capture justification; routine staff access does not. |

### 11. Cross-module data flows

See *Cross-module data flow map* below.

### 12. Third-party and subprocessor data flows

| Sub-item | Status | Evidence |
|---|---|---|
| Patron data → third-party services | YES, multiple | Resend/SendGrid (`backend/app/core/email.py:178-263`), Twilio (`backend/app/core/sms.py:384-417`), Mailchimp (`backend/app/services/mailchimp_service.py:120-165` syncs FNAME/LNAME/email/interests), Stripe (test files reference `test_stripe_connect_service.py`), AWS-style S3 storage (`storage_service.py`). |
| Subprocessor list maintained in code | NOT IMPLEMENTED | No `subprocessors.json`, no `data_processors` model, no documented vendor inventory in `docs/`. |
| Data Processing Agreements referenced | NOT IMPLEMENTED | No DPA references in codebase. |
| **Each third-party flow logged in DataSharingLog** | NOT IMPLEMENTED | Only law enforcement writes `DataSharingLog` (`law_enforcement_service.py:768`). Email, SMS, and Mailchimp do not. |

### 13. Segmentation and targeting

| Sub-item | Status | Evidence |
|---|---|---|
| Tag-based segmentation | IMPLEMENTED | `patron_segmentation.py:213-422`. `Tag`, `PatronTag`, `SYSTEM_TAGS` (`backend/app/models/patron_segmentation.py`). |
| Patron groups | IMPLEMENTED | `patron_segmentation.py:601-1042`. |
| Journey analytics | IMPLEMENTED, NOT VALIDATED | `journey_analytics.py`. Resolve-alert is a stub (`journey_analytics.py:436-445`: "This is a placeholder - actual implementation would update the database"). |
| Segments exportable to external systems | YES | `GET /staff/patron-groups/{group_id}/export` (`patron_segmentation.py:1079-1115`) returns name, email, phone, library_card. **No consent check, no DataSharingLog entry, no rate-limit annotation visible on this endpoint.** |
| Look-alike / predictive modeling | NOT IMPLEMENTED | None found. (This is a positive — see anti-extraction.) |
| Sensitive segments (income proxies, neighborhood, language-as-ethnicity) | RISK | `User.language_preference`, `User.address` (with city/state/ZIP), `User.patron_type` (adult/teen/child) are queryable. No explicit "do not segment by language preference" guard. Tag system allows arbitrary tag names; staff could create "Spanish speakers" or "Section 8 housing" as tags — nothing in code prevents it. |

### 14. Communications infrastructure

| Sub-item | Status | Evidence |
|---|---|---|
| Email pipeline | IMPLEMENTED | Resend primary, SendGrid fallback (`email.py:177-263`). |
| Bounce/complaint handling | NOT IMPLEMENTED | No webhook handler for Resend/SendGrid bounce events. |
| Sender reputation | PARTIAL | Daily cap + dedup safeguards (`email_safeguards.py`); no reputation monitoring. |
| Template content review | NOT IMPLEMENTED | No template-approval workflow. Templates live in `notifications/templates.py` and ship as code. |
| Personalization tokens | IMPLEMENTED | Templates pull from User and notification context. No documented allow-list of fields. |
| Send-time controls / frequency limits | IMPLEMENTED | Daily cap, per-patron dedup (`email.py:147-176`). Fails open if Redis is down. |
| `send_group_message` actually sends | STUB | `patron_segmentation.py:1055-1076` — comment line 1067 says: "In a real implementation, this would queue notifications. For now, return a summary of what would be sent." Returns `status="queued"` but does not enqueue anything. **A staff member exercising this endpoint will believe a message was sent.** |

### 15. Anti-extraction posture

| Sub-item | Status | Evidence |
|---|---|---|
| Off switch for analytics | PARTIAL | `patron_engagement_enabled` and `marketing_enabled` feature flags exist (`organization_features.py:58, 65`), enforced at router level via `feature_guards.py:131`, **default `True`**. Library can flip them off. **But the privacy-protective default is the off state, not the on state** — and the codebase ships with them on. Anonymization/retention jobs continue regardless. |
| Default config privacy-protective | MIXED | User-level defaults are good (§1). Org-level feature flags default to on. Result: a fresh deploy is collecting journey events and allowing tags/segments before the library has made any policy decision. |
| Hooks/extension points that could turn into extraction surface | YES — and not protected | `tag` system is unbounded — staff can tag patrons with any string; nothing prevents demographic profiling. `DataSharingPurpose.ANALYTICS` exists as an enum value (`privacy_ledger.py:67`) implying an intended use case for sharing patron data with analytics vendors. `patron_segmentation.py:1079-1115` exports patron PII for external use without rate limits or audit logging. The infrastructure could be turned into Patron Point with no architecture change. |
| Code that explicitly declines to do something for ethical reasons | RARE but present | `track_reading_history` defaulting to `False` is a deliberate ethical choice. The "discreet receipts" default (`User.discreet_receipts=True`, `user.py:201`) is a deliberate ethical choice (hides item titles on printed notices). The `_unsubscribe_alert` skipping log records when no `user_id` is in the token is privacy-preserving. INFORMAL_REQUEST → "always declined" for law enforcement is a real declination. **The code does not have any equivalent declination on the marketing/segmentation side** — there is no "refuse to segment by ethnicity proxy" check, no "refuse to compute lookalike audiences" guardrail. |

Summary: discipline is **convention**, not **structural**. A new product manager could turn extraction back on with normal feature work — no architectural reckoning required.

### 16. Subpoena and law enforcement response

| Sub-item | Status | Evidence |
|---|---|---|
| Subpoena workflow | IMPLEMENTED | `law_enforcement.py` POST endpoints under `/law-enforcement/requests`. |
| Warrant workflow | IMPLEMENTED | Same router; `RequestType.WARRANT`. |
| Notification to patron where permitted | IMPLEMENTED | `/law-enforcement/requests/{id}/patron-notification` (`law_enforcement.py:565`); checks `patron_notification_permitted`; raises if a gag order applies. |
| Logging of all interactions | IMPLEMENTED | Audit log + DataSharingLog written automatically on disclosure (`law_enforcement_service.py:753-781`). |
| Default posture (require warrant, narrow response) | IMPLEMENTED | INFORMAL_REQUEST → declined; data export requires APPROVED status; `data_categories_included` is explicit not implicit (`law_enforcement_service.py:726-739`). |
| Free-form responses possible | YES (concerning) | Templates are optional; response_summary is a free-text field (`law_enforcement.py:515`). No validation that the response stays within the approved data scope. |

---

## Privacy law exposure inventory

### Scenario A — Utah State Library audit of pilot deployment
**Exposure: HIGH.** Auditor will ask: "Show me the consent log for patron X." `GET /privacy/consent-records` returns either empty or seed-only data because `ConsentStatus.GRANTED` is never written by production code (consent.py:101 only writes WITHDRAWN). Auditor will ask: "Show me your state-statute mapping for Utah." `state_compliance_service.py:254-317` includes only CA, TX, NY, FL, IL — **no Utah row, no GRAMA awareness anywhere in the codebase.** The default fallback (court order required, notify patron) is reasonable but is not "you have implemented Utah law." A polite Utah State Library reviewer will accept the explanation; a hostile one will not.

### Scenario B — CCPA/CPRA Attorney General enforcement action
**Exposure: HIGH.** L30 has a verifiable-consumer-request endpoint (`/privacy/account/request-deletion`) and an export endpoint, but no recognition of "sale" or "sharing" as terms of art, no Global Privacy Control header parsing, no opt-out endpoint that maps to those statutory categories. The Mailchimp integration moves identifiable patron data (name, email, interests) to a third party with no consent ledger entry per patron — this is the kind of disclosure that CCPA/CPRA disputes turn on.

### Scenario C — Subpoena for patron records
**Exposure: LOW-MEDIUM.** The law-enforcement workflow is the most defensible component of the codebase. Director approval, legal review, narrow data-categories enumeration, automatic DataSharingLog entry, patron-notification step. **Caveat:** `law_enforcement_service.py:725` will include reading_history in the export only if `patron.track_reading_history` was true — but it pulls from `ReadingLog`, not `PatronReadingHistory`, so a court-ordered disclosure could miss data the patron actually has on the second table. That's a different bug — under-disclosure rather than over-disclosure — but worth knowing.

### Scenario D — Data breach
**Exposure: MEDIUM-HIGH.** Patron PII is stored in plaintext: name, email, phone, address, library card, language_preference, accessibility_needs, date_of_birth (`user.py:65-194`). TOTP secret is encrypted (line 208) but PII is not. There is a `reencrypt_pii.py` script (`backend/scripts/`), so encryption at rest of select fields may exist or may be an aspiration — I did not verify which. If a Postgres dump leaks, the breach notification scope is the entire patron table. The 7-year anonymization window for checkouts limits reading-history exposure for old data, which is good.

### Scenario E — Journalist's records request (state public records / FOIA-equivalent)
**Exposure: MEDIUM.** `public_records.py` has a workflow (937 lines, not deeply audited). Library records are statutorily exempt in 48 states; the system needs to surface that as the default response stance. Whether the response template enforces that is not clear from the code.

### Scenario F — ALA ethics complaint
**Exposure: HIGH if the marketing positioning leans on cooperative anti-extraction language.** The two parallel reading-history tables (one honoring opt-in, one not), the journey-event ingest that ignores DATA_ANALYTICS consent, the empty consent ledger, the unbounded tag system, and the broken "unsubscribe from all" all read poorly under ALA Code of Ethics §III scrutiny. The deletion and export endpoints will read well. Net: defensible if you disclose the gaps; dishonest if you don't.

---

## Anti-extraction posture assessment

The architecture **claims** more than it **expresses**.

**Where the architecture is genuinely cooperative:**
- Patron-level privacy defaults (track_reading_history, allow_staff_access_to_history, discreet_receipts) — these are deliberate, hard to roll back without a migration, and surfaced in the patron UI.
- Law-enforcement workflow — the request-type taxonomy, status gating, and DataSharingLog wiring are real protection.
- Deletion/export/correction surface — the existence of `DeletionVerificationResponse` (`account_deletion.py:403-451`), explaining what is hard-deleted vs anonymized vs retained in backups, is a level of transparency that no commercial vendor publishes. This is a real cooperative-philosophy artifact.

**Where the architecture is convention, not structure:**
- The consent ledger. The schema is right, the UI is right, the writes don't happen. A future PM under deal-pressure to make analytics "more granular" would simply start writing GRANTED records on account creation without thinking about what this commits the project to. The schema doesn't push back.
- The patron tag system. There is no domain check on what a tag can name. A library could create a "Section 8" or "ESL/Spanish" tag and immediately have the demographic-profiling smell. The code does not refuse.
- The segmentation export endpoint (`patron_segmentation.py:1079-1115`). Returns identifiable patron PII to anyone with `require_staff` role. No rate limit. No DataSharingLog. No "what's this export for?" prompt. This is the surface that becomes the integration with a third-party CRM.
- The journey-analytics ingest. It silently attaches `user_id` for every authenticated user. There is no `if user.consented_to(DATA_ANALYTICS):` check anywhere in the path. Switching it on/off requires editing the registry, not toggling a setting.
- The feature flags `patron_engagement_enabled` and `marketing_enabled` defaulting to `True`. A library that deploys L30 and never visits the org-features page is doing extraction by default.

**Where a future product manager could trivially restore extraction:**
- Add a writer to `SearchQueryLog`/`SearchClickLog` (already-built tables, currently unused). One PR.
- Hook journey events into a per-user dashboard ("here's what this patron clicked on"). The data is already collected.
- Add Mailchimp resync of "high-value" segments by tag. The data, the segmentation, and the third-party connector are all already wired.
- Add "predicted lifetime value" or "churn risk" columns on the patron list view. There is nothing in the code that says no.

**Verdict:** The privacy posture is a **policy layer** sitting on top of an **otherwise normal SaaS analytics stack**. The discipline lives in code review and CLAUDE.md guidance, not in the type system or in architectural barriers. That is enough to get an honest team to ship honest defaults; it is not enough to survive a future PM who has been told to grow revenue.

---

## Cross-module data flow map

```
                                    [User row]
                                        │
        ┌───────────────────────────────┼────────────────────────────────┐
        │                               │                                │
        ▼                               ▼                                ▼
[Circulation]                    [Engagement modules]              [Comms / 3rd party]
 ├ Checkout (user_id) ◀── opt-in: track_reading_history (only ReadingLog table)
 │   anonymize after 7y          │
 ├ Hold (user_id)                ├ JourneyEvent (user_id) ◀── NO consent gate
 ├ Fine (user_id)                │   ingest at /api/v1/analytics/journeys/events
 │   anonymize on deletion       ├ PatronTag (user_id, free-text label)
 │                               ├ PatronGroupMember (user_id)
 ├ ReadingLog ◀── HONORS opt-in  ├ PatronReadingHistory ◀── DOES NOT honor opt-in
 │                               │    written by /reading-history endpoint
 │                               ├ NewsletterSubscription
 │                               │   ─── consent_given on row, NO ConsentRecord
 │                               ├ NewArrivalAlert
 │                               ├ RecentSearch (staff only)
 │                               └ SearchQueryLog (orphaned writer; user_id present)
 │
 ▼
[Backups]                        [Exports / Disclosures]
 - 30 day rolling                 ├ /privacy/export ◀── self-service, audit-logged
                                  ├ /staff/patron-groups/{id}/export ◀── NO audit log
                                  └ Law enforcement export ◀── DataSharingLog written
                                       │
                                       ▼
                              [Third-party services]
                              ├ Resend / SendGrid (email): patron name, email
                              │   ─── NO DataSharingLog
                              ├ Twilio (SMS): patron phone, message body
                              │   ─── NO DataSharingLog
                              ├ Mailchimp: name, email, interest groups
                              │   ─── NO DataSharingLog
                              └ Stripe (payments): amount, identifiers
                                  ─── unaudited in this pass
```

**Default-on flows that would surprise a privacy-conscious director:**
- Journey events with user_id are collected from minute one (`patron_engagement_enabled=True`).
- The second reading-history table (`PatronReadingHistory`) writes regardless of patron opt-in.
- Mailchimp sync, if configured, sends patron PII without a per-patron disclosure log entry.
- Newsletter signups create their own consent flag but do not appear in the unified consent ledger.
- The catalog "Recent Searches" infrastructure for staff persists indefinitely.

---

## Recommended disclosures

Volunteer these in the director conversation, before they come up under pressure:

1. **"Our consent ledger is built; the write paths aren't."** Be honest. Say the word "ledger." Tell them the export endpoint will currently show only withdrawals, not the full grant/withdrawal history. Frame the work as "next 90 days" with named acceptance criteria.
2. **"Three of the analytics tables we ship are not yet gated by patron opt-in."** Name them: PatronReadingHistory, JourneyEvent, the segmentation export. Say you will gate them; give a date.
3. **"Utah library confidentiality and GRAMA carveouts are not pre-coded."** State law mapping is currently 5 states, not Utah. The fallback is conservative (court order required) but it is not a substitute for actual encoding. Commit to encoding Utah before the pilot's first audit, not as a post-launch task.
4. **"We send patron data to email, SMS, and (optionally) Mailchimp. Those flows do not currently write to the privacy ledger."** Show them the law-enforcement DataSharingLog and explain why those don't yet match the same bar. This is the ethical version of "we use Resend and Twilio."
5. **"The CAN-SPAM physical address default is wrong out of the box."** It needs to be configured per-deployment; do not assume it has been.
6. **"The 'unsubscribe from all' button does not unsubscribe from all."** It currently misses SMS marketing and granular notification preferences.
7. **"Staff segment export is unrestricted today."** Any staff role can export name/email/phone/library-card for a group. We will rate-limit, audit-log, and consent-gate it.

If the director is privacy-literate they will respect this disclosure list more than any feature comparison sheet. If they are not, the disclosures are short enough to absorb without overwhelming.

---

## Recommended next steps

Prioritized. *One-week* fixes are routine engineering. *Multi-month* require architecture or product decisions. **Policy** items are not bugs — they are choices the project leadership has to make.

| # | Item | Effort | Type | Why now |
|---|---|---|---|---|
| 1 | Wire `ConsentRecord(status=GRANTED)` writes for: account creation, ToS/policy acceptance, newsletter subscribe, SMS opt-in, parental consent grant, and the privacy-settings toggles. Stamp `policy_version` from a single source of truth. | 1 week | Code | Closes the largest credibility gap with a small, well-bounded change. |
| 2 | Add a `DATA_ANALYTICS` consent check at the journey-event ingest path (`journey_analytics.py:530-559`) and a `track_reading_history` check at the `PatronReadingHistory` write path (`series_management.py:166-183`). Drop user_id when not consented; keep aggregate metrics. | 1 week | Code | Largest behavioral fix with the most direct impact on what shows up in a patron's data export. |
| 3 | Fix the COPPA bug at `children.py:123` — look up by `parental_consent_token` field, not by primary key. Set `parent_guardian_id` when child registers under a logged-in adult. Cover with a test. | 1-2 days | Code | Currently broken; this is a real defect, not a posture choice. |
| 4 | Write a `DataSharingLog` row from the email-send path, the SMS-send path, and the Mailchimp sync path. Categorize by `DataSharingPurpose.EMAIL_DELIVERY` / `SMS_DELIVERY` / `ANALYTICS`. | 1-2 weeks | Code | Closes the second-largest credibility gap and makes the patron-facing disclosure real. |
| 5 | Add aggregation thresholds (k≥5 or similar) to `get_group_stats`, `get_journey_segments`, and any other endpoint that returns per-segment numbers. Below threshold, suppress or roll up. | 1 week | Code + policy | Prevents accidental re-identification in small libraries. |
| 6 | Audit-log + rate-limit + consent-check the `patron-groups/{id}/export` endpoint. Today it is the most extraction-friendly surface in the codebase. | 1 week | Code | Lowest-hanging extraction risk. |
| 7 | Encode Utah library confidentiality and GRAMA carveouts in `state_compliance_service.py`. Build a checklist of the other 47 states; ship them iteratively. | 1-3 weeks per state, parallelizable | Code + research | Required for the named pilot. |
| 8 | Replace the `send_group_message` stub at `patron_segmentation.py:1055-1076` with a real queue write — or remove the endpoint until it works. Returning `"queued"` from a no-op is a footgun. | 3 days | Code | A staff member will rely on this and it will silently fail. |
| 9 | Replace the `resolve_alert` stub at `journey_analytics.py:436-445`. | 2 days | Code | Same. |
| 10 | Implement bounce/complaint webhook handlers for Resend/SendGrid and Twilio. Wire into `address_returned_mail_count` and the equivalent SMS field. | 1-2 weeks | Code | Otherwise sender reputation degrades silently. |
| 11 | Make the `patron_engagement_enabled` and `marketing_enabled` feature flags default to `False` for new orgs. Add an onboarding checklist that prompts the library to consciously enable them. | 1 day code + org-policy decision | **Policy** | The single biggest "structural vs convention" win available. Sam/leadership decision: do we ship privacy-protective by default and require active opt-in to engagement, or do we ship engagement on by default? Director conversation will turn on this. |
| 12 | Build a subprocessor inventory file (`docs/SUBPROCESSORS.md` or a model) listing every third-party that receives patron data, what data, what legal basis, what DPA. | 3 days | Code + legal | Required for any state-library or AG audit. |
| 13 | Make `_unsubscribe_all` actually unsubscribe from all channels, including SMS marketing and granular notification preferences. | 2 days | Code | CAN-SPAM/TCPA compliance. |
| 14 | Configure `PHYSICAL_ADDRESS` from settings on a per-deployment basis; refuse to send marketing email if not configured. | 1 day | Code | CAN-SPAM. |
| 15 | Decide and encode: are there segment categories L30 will refuse to support (race, religion, immigration status, language-as-ethnicity, income proxy)? Codify as enum or guard, not as policy doc. | Multi-week + leadership decision | **Policy** | This is the structural-vs-convention question. The right answer is "yes, encode refusals." |
| 16 | Decide and encode: should `track_reading_history` propagate to disable journey-analytics user-id capture, or is journey analytics a separate consent? Today it's effectively neither. | Multi-week + leadership decision | **Policy** | The patron's mental model is "I turned off reading-history tracking"; the code does not match that model. |

**Items 11, 15, 16 are not bugs.** They are philosophy choices the project leadership needs to commit to. Recommend doing them before the director conversation, not after.

---

## Honesty check

- **The deletion-verification endpoint at `account_deletion.py:403-451` is the single best artifact in this codebase.** It is the kind of self-effacing transparency document that no commercial vendor would write. Whoever wrote it understood the assignment. That artifact alone is worth pitching.
- **The repeated phrase "Answers: '...' " in the docstrings** (e.g., "Answers: 'I never consented to this'", "Answers: 'Who have you shared my data with?'", "Answers: 'Can you truly delete?'") is structurally aspirational. Some of those answers are genuine. The "consented" answer is currently wrong. The "shared with" answer is currently incomplete.
- **The two-table reading-history pattern is the strongest "claims more than it delivers" smell in the codebase.** A privacy-conscious patron sees `track_reading_history=False` in their settings, believes the system is not tracking, and does not realize a different table is being written by a different endpoint. This is exactly the pattern privacy regulators look for under the heading "dark pattern."
- **Conversely, `PHYSICAL_ADDRESS` hardcoded to Ontario, Canada (`backend/app/core/email.py:25-33`) suggests the original author was Canadian or built this for a Canadian deployment.** That is consistent with the cooperative posture (Canada has stronger consumer-privacy norms than the US baseline) but inconsistent with a Utah pilot. The deployment story has shifted faster than the code has caught up.
- **The presence of `DataSharingPurpose.ANALYTICS` as an enum value (`privacy_ledger.py:67`) is a minor red flag.** Why is "share patron data with analytics vendors" a coded purpose? Either it is aspirational scaffolding for a feature that should not exist, or it reflects an intent the marketing posture has not yet reckoned with. Worth a conversation.
- **There are 8,871 lines of code across the privacy/marketing/analytics surface read in this audit.** The privacy module (`backend/app/api/v1/privacy/`) is genuinely thoughtful. The analytics modules are ordinary FastAPI CRUD with privacy bolted on top. The discipline gap between the two parts of the codebase is the most honest answer to "is the cooperative philosophy structural or convention?": **the cooperative philosophy is fully expressed in the privacy module; it is mostly absent from the engagement modules.**
- **Surprised in the positive direction:** the law-enforcement workflow is materially better than what the matrix would lead you to expect. Don't undersell it.
- **Surprised in the negative direction:** the consent ledger writes never happen. I expected to find at least one production write of `ConsentStatus.GRANTED`. There are zero. This was the finding I most expected to be wrong, and it was not.
- **Not audited in depth this pass:** `cipa_compliance.py` (1075 lines), `public_records.py` (937 lines), the frontend privacy pages, the financial/Stripe data flow, the actual content of the test suites for completeness.

---

Report written to `/home/user/l30/docs/audit-patron-analytics-2026-05-06.md`.
