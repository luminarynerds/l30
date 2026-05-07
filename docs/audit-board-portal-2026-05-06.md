<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# L30 Board Portal Audit

**Date:** 2026-05-06
**Scope:** Readiness assessment to replace BoardDocs / Diligent Community for public library board portal deployment
**Methodology:** Read-only codebase audit at `/opt/l30`. Every finding cites file paths and line numbers.
**Auditor note:** Absence of evidence is a finding, not a pass. "There's a function for this" is not the same as "this would survive a FOIA challenge."

---

## Summary

**Top three strengths:**

1. **Three-layer audit architecture.** L30 implements board-specific audit logging (`backend/app/models/board_audit_log.py`, 57 action types), a denormalized operations audit log with before/after state snapshots and correlation IDs (`backend/app/models/operations_audit_log.py`), and an HMAC-signed, hash-chained file-based immutable log at `/var/log/l30/audit.log` (`backend/app/core/audit_log.py`) with a standalone verification script (`backend/scripts/verify_audit_log.py`). This is architecturally stronger than what BoardDocs offers, where audit is a flat event table with no tamper evidence.

2. **Public comment system with real depth.** Three comment types (written, in-person, virtual), full moderation workflow (pending -> approved/rejected -> read into record), speaker registration with configurable time limits and start/stop tracking, IP-based rate limiting (5/hour), no-auth public submission, and privacy controls for contact info redaction (`backend/app/models/board/public_comment.py`, `backend/app/api/v1/board/public_comments.py`). BoardDocs public comment handling is comparatively primitive.

3. **Accessibility commitment backed by automation.** WCAG 2.1 AA conformance claimed (`docs/archive/accessibility-conformance-letter.md`, April 2026) with CI enforcement: axe-core 4.9 via jest-axe (29 component tests), Playwright keyboard navigation tests (21 E2E tests), 4 viewport sizes, run on every PR (`.github/workflows/accessibility.yml`). Extensive ARIA attributes across board components. Neither BoardDocs nor Diligent Community publishes equivalent automated accessibility testing.

**Top three gaps:**

1. **No executive session sealing.** CRITICAL. The `BoardMeeting` model has `has_executive_session` and `executive_session_reason` flags (`models/board/meeting.py:36-38`), but `BoardMinutes` has no `is_sealed` field, no encryption at rest, no sealed/public minutes distinction, and no access controls on confidential materials. A library attorney reviewing this would flag it immediately. BoardDocs and Diligent both provide sealed executive session storage with role-gated access.

2. **No records retention engine for board records.** CRITICAL. The `DataRetentionService` (`services/data_retention_service.py`) handles patron data retention only. Minutes, resolutions, and ordinances have no `is_permanent` flag, no retention schedule mapping, no disposition workflow, and no legal hold mechanism. The `DataRetentionPolicy` model exists for staff safety data (`models/staff_safety.py:95-115`) with `has_legal_hold_exception`, but it is not connected to board records. A state library records audit would find no evidence that permanent records are protected from accidental destruction.

3. **Voting integrity gaps.** HIGH. No recusal enforcement -- a trustee with a declared conflict of interest can vote without technical barrier (`api/v1/board/voting.py:53-81`). Quorum is checked at vote close, not open (`voting.py:150`), allowing voting to proceed without quorum. No tie-breaking or chair-only-on-tie logic. No roll call vs voice vote distinction. Abstention exists but recusal does not as a distinct `VoteChoice` (`models/board/vote.py:14-18`). A contested vote would have no technical defense.

**Overall readiness:** L30 has a substantial board portal -- ~5,400 lines of Python API code, ~3,700 lines of service logic, 39 React components, 15+ database tables, 100+ endpoints. The meeting management, public comments, document versioning, PDF exports, committee structure, and audit logging are genuine. It is **not ready** to claim "replaces BoardDocs/Diligent" without addressing executive session sealing, records retention, and voting integrity. These are the areas where library counsel will probe first, and the current implementation would not survive that scrutiny.

---

## Detailed Findings

### 1. Audit Log Architecture

| Item | Status | Evidence |
|------|--------|----------|
| Append-only storage model | PARTIAL | `BoardAuditLog` (`models/board_audit_log.py`) is a standard SQLAlchemy model with no database-level INSERT-only policy, trigger, or RLS constraint. Application code only performs INSERTs via `BoardAuditService.log_action()`, but this is convention, not enforcement. The file-based logger (`core/audit_log.py`) uses `os.fsync()` for atomic writes, which is append-only at the OS level. **Gap:** No PostgreSQL policy preventing UPDATE/DELETE on `board_audit_logs` table. |
| Tamper evidence | IMPLEMENTED, NOT VALIDATED | File-based logger (`core/audit_log.py:76-95`) implements HMAC-SHA256 signing per entry and SHA-256 hash chaining (`previous_hash` links each entry to its predecessor). Verification function at lines 112-162 validates chain integrity. **Gaps:** (a) Signing key defaults to `settings.secret_key` if `AUDIT_LOG_SIGNING_KEY` not set (`core/logging.py:94`), meaning a compromised app secret compromises audit integrity. (b) This protects only the file-based log, not the database `BoardAuditLog` table. (c) No evidence of regular automated verification runs. |
| Coverage of actions logged | IMPLEMENTED, NOT VALIDATED | 57 `BoardAuditAction` enum values defined (`board_audit_log.py:20-110`) covering meetings (8), agenda (3), minutes (6), voting (5), motions (10), documents (6), action items (4), members (4), committees (5), attendance (4), strategic planning (5), public comments (4). **Gap:** Integration tests (`tests/integration/test_board_audit_logging.py`) only verify 9 of 57 actions (DOCUMENT_VIEWED, DOCUMENT_PUBLISHED, DOCUMENT_ARCHIVED, ATTENDANCE_CHECKED_IN/OUT, ATTENDANCE_MARKED_ABSENT, MEETING_CANCELLED, MINUTES_VIEWED, MINUTES_APPROVED). The remaining 48 are defined but not verified as actually being logged. |
| Timestamp precision | IMPLEMENTED + TESTED | `created_at = Column(DateTime(timezone=True), server_default=func.now())` (`board_audit_log.py:154`). PostgreSQL TIMESTAMP WITH TIME ZONE, microsecond precision, server-side clock. No external NTP or signed timestamp. |
| User identity capture | IMPLEMENTED, NOT VALIDATED | `user_id` FK to `users` table (`board_audit_log.py:89`), plus `ip_address` (String 45) and `user_agent` (String 500) at lines 128-130. `user_id` set from `current_user.id` via FastAPI dependency. **Gap:** `user_id` is nullable -- public actions (document views) log `user_id=None` (`api/v1/board/documents.py:80`). No cryptographic proof of identity. |
| Export to standard formats | NOT IMPLEMENTED | No API endpoint retrieves or exports `BoardAuditLog` records. The table is write-only from the application. File-based log can be read via `verify_audit_log.py` script but only for chain verification, not structured export. |
| Retention configurability | NOT IMPLEMENTED | No TTL, cleanup, or archival for audit logs. `ondelete="SET NULL"` on FKs means entries persist when referenced entities are deleted. Permanent by default but not by design. |
| Access controls on log reads | NOT IMPLEMENTED | No GET endpoint for `BoardAuditLog`. Cannot be queried through the API by any role. Only accessible via direct database access. |
| Meta-logging of who reads the log | NOT IMPLEMENTED | No mechanism to log reads of the audit log table. No database trigger, RLS policy, or application middleware. |

### 2. Records Retention Engine

| Item | Status | Evidence |
|------|--------|----------|
| Configurable retention schedules per record type | PARTIAL | `DataRetentionService` (`services/data_retention_service.py:25-30`) has hardcoded constants for patron data only: 30-day refresh token cleanup, 5-password history, 3-year inactive account archival, 7-year checkout anonymization. `DataRetentionPolicy` model (`models/staff_safety.py:95-115`) has `retention_years`, `deletion_method`, `has_legal_hold_exception` fields but applies only to staff safety data. **No retention configuration for board records.** |
| Permanent retention for minutes, resolutions, ordinances | NOT IMPLEMENTED | `BoardMinutes` (`models/board/minutes.py`) has no `is_permanent`, `retention_years`, or `retention_schedule_id` field. `BoardResolution` (`models/board/motion.py:160-180`) has `expiration_date` for time-limited resolutions but no permanent retention flag. No `ORDINANCE` type exists in `DocumentType` enum (`models/board/document.py:15-25`). |
| Scheduled disposition workflow | NOT IMPLEMENTED | No disposition tracking for board records. No `disposed_at`, `disposed_by_id`, `disposition_method`, or `disposition_documentation` fields on any board model. `DataRetentionService.process_scheduled_deletions()` handles user accounts only. |
| Legal hold capability | PARTIAL | `has_legal_hold_exception` exists on `DataRetentionPolicy` for staff safety data (`models/staff_safety.py:112`). Not connected to board records. No `LegalHold` model for board minutes/resolutions. No suspension mechanism for board record disposition. |
| State library General Records Schedule mapping | NOT IMPLEMENTED | `StateCompliance` model (`models/state_compliance.py:50-80`) has `checkout_record_retention_years` and `financial_record_retention_years` but no board record retention fields. No mapping to any state's General Records Schedule. |

### 3. Voting Integrity

| Item | Status | Evidence |
|------|--------|----------|
| Identity verification before vote | IMPLEMENTED + TESTED | `cast_vote` endpoint (`api/v1/board/voting.py:53-67`) requires `get_current_user` dependency (JWT auth), then queries `BoardMember` table to verify `user_id == current_user.id` and `is_current == True`. Non-members get 403. |
| Timestamp on every vote | IMPLEMENTED + TESTED | `BoardVoteCast.cast_at = Column(DateTime(timezone=True), server_default=func.now())` (`models/board/vote.py:74`). Server-side, immutable. |
| Immutability of cast votes | IMPLEMENTED, NOT VALIDATED | No UPDATE or DELETE operations on `BoardVoteCast` in application code. Duplicate vote check at `voting.py:71-76` prevents re-voting. **Gap:** No database-level constraint preventing UPDATE/DELETE. Application-level only. |
| Roll call vs voice vote distinction | NOT IMPLEMENTED | `VoteType` enum (`models/board/vote.py:7-12`) defines only threshold types: `SIMPLE_MAJORITY`, `TWO_THIRDS`, `UNANIMOUS`. No `ROLL_CALL`, `VOICE_VOTE`, or `RECORDED_VOTE` types. System always records individual votes (functionally roll call), with no way to record a collective voice vote. |
| Abstention and recusal as distinct outcomes | PARTIAL | `VoteChoice` enum (`models/board/vote.py:14-18`) has `YES`, `NO`, `ABSTAIN`. No `RECUSAL` value. No `is_recused` flag on `BoardVoteCast` or `BoardMember`. Recusal is indistinguishable from non-participation. |
| Conflict-of-interest enforcement | NOT IMPLEMENTED | `cast_vote` (`voting.py:53-81`) checks: (1) authenticated, (2) current board member, (3) vote is open, (4) hasn't already voted. **No recusal check.** No query for conflict-of-interest declarations. No mechanism to prevent a recused trustee from voting. Purely honor system. |
| Tie-breaking and chair-only-on-tie | NOT IMPLEMENTED | Simple majority uses strict `>` (`voting.py:152`): `db_vote.passed = yes_count > no_count`. Tie = motion fails. No chair role, no special tie-breaking vote, no deferral to chair. |
| Quorum check before vote | PARTIAL | Quorum checked **at close** (`voting.py:150`): `if members_participating >= db_vote.quorum_required`. The `open_vote` endpoint (`voting.py:100-111`) does **not** check quorum before opening. Voting can proceed with zero members present, then fail at close for subquorum. |
| Vote tally computation | IMPLEMENTED, NOT VALIDATED | Abstentions count toward quorum but not toward pass/fail (`voting.py:142-144`): `members_participating = yes + no + abstain`, `voting_total = yes + no`. Correct for simple majority. **Design questions:** (a) Two-thirds threshold uses `voting_total` (yes+no) as denominator, not `members_participating` -- valid interpretation but may not match Robert's Rules. (b) Unanimous vote passes with abstentions (`no_count == 0 and yes_count > 0` at line 154) -- legally arguable. |

### 4. Public Comment Workflow

| Item | Status | Evidence |
|------|--------|----------|
| Sign-up: in-advance, walk-in, hybrid | IMPLEMENTED, NOT VALIDATED | Three `CommentType` values: `WRITTEN`, `IN_PERSON`, `VIRTUAL` (`models/board/public_comment.py:13-15`). Public submission form requires no auth (`api/v1/board/public_comments.py:68`). Staff can register speakers mid-meeting (`public_comments.py:242`). |
| Time limit configuration and enforcement | IMPLEMENTED, NOT VALIDATED | `time_per_speaker_seconds` on `PublicCommentPeriod` (`public_comment.py:125`, default 180s). Staff-triggered start/stop tracking (`public_comments.py:243,256`). Duration computed automatically (`board_public_comments_service.py:117-129`). Advisory/tracking only -- no automatic cutoff. |
| Identity capture configurable per jurisdiction | PARTIAL | `commenter_name` required, `commenter_email`/`commenter_phone`/`commenter_address` optional (`public_comment.py:12-14,50-52`). `is_resident` flag exists (`public_comment.py:52`). **Not configurable per jurisdiction** -- field requirements are hardcoded. Some jurisdictions require name+address; system doesn't enforce this. |
| Written comment submission | IMPLEMENTED, NOT VALIDATED | Public form accepts up to 5000 characters (`public_comments.py`). Auto-submitted as `status="pending"` for moderation. IP rate limited to 5/hour (`public_comments.py:95-102`). |
| Inclusion in minutes | PARTIAL | `include_in_minutes` boolean on `PublicComment` model (`public_comment.py:87`). **No implementation** of how comments are actually rendered into minutes. No relationship between `PublicComment` and `BoardMinutes` models. The flag exists but nothing reads it. |
| Moderation and decorum tools | IMPLEMENTED, NOT VALIDATED | Full workflow: pending -> approved/rejected -> read into record. Moderation endpoint with `moderation_notes`, `rejection_reason` (`public_comments.py:209`). Staff response capability (`public_comments.py:234`). IP visible to staff for abuse detection. **No automated content filtering** -- human moderation only. |

### 5. Open Meeting Law Support

| Item | Status | Evidence |
|------|--------|----------|
| Notice posting with configurable advance window | IMPLEMENTED, NOT VALIDATED | `notice_lead_days_required` on `BoardMeeting` model (`models/board/meeting.py:42`, default 2 days). Compliance checking in notices API (`api/v1/board/notices.py:150-200`) compares actual lead time against configured requirement. |
| Notice content requirements | PARTIAL | Notice generation (`notices.py:80-95`) includes meeting title, date/time, location, agenda summary, executive session notice. **Not configurable per state** -- one format for all jurisdictions. |
| Public access to agenda packet before meeting | IMPLEMENTED, NOT VALIDATED | Public meeting endpoint (`api/v1/board/meetings.py:336-340`), public document list, PDF packet export (`api/v1/board/pdf_exports.py`). **No configurable advance window** for packet availability distinct from the notice window. |
| Executive session entry/exit workflow | PARTIAL | `has_executive_session` and `executive_session_reason` fields on `BoardMeeting` (`meeting.py:36-38`). Notice generation includes executive session disclosure. **No entry/exit timestamps.** No sealed minutes. No distinction between public and executive session portions of minutes. No access controls. |
| Quorum tracking and display | IMPLEMENTED, NOT VALIDATED | Quorum check endpoint (`api/v1/board/meetings.py:542-582`) counts current members, present voting members, computes required majority as `(total_members // 2) + 1`. Returns detailed status. |
| Remote and hybrid meeting support | PARTIAL | `MeetingType` includes `REGULAR`, `SPECIAL`, `EMERGENCY`, `COMMITTEE`, `WORKSHOP`, `PUBLIC_HEARING` (`models/board/meeting.py`). `MeetingRecordingPlayer.tsx` component exists. **No explicit remote/hybrid type.** No awareness that state rules vary for remote participation. |
| Meeting recording and archival | PARTIAL | `recording_url` field on meetings. `MeetingRecordingPlayer.tsx` frontend component. **No recording management, storage, or archival workflow.** Just a URL field. |

### 6. Minutes Workflow

| Item | Status | Evidence |
|------|--------|----------|
| Draft, review, approval cycle | IMPLEMENTED + TESTED | `MinutesStatus` enum: `NOT_STARTED`, `DRAFT`, `UNDER_REVIEW`, `APPROVED` (`models/board/minutes.py:10-14`). Tested in `tests/integration/test_board_audit_logging.py`. |
| Recording of who approved and when | IMPLEMENTED + TESTED | `approved_by_id`, `approved_at`, `approval_vote_result` fields (`minutes.py:27-30`). Separation of duties enforced: approver cannot be creator (`api/v1/board/minutes.py:98-125`). Audit logged. |
| Amendments to prior approved minutes | STUB OR MOCK | Update endpoint rejects modifications to approved minutes with message "Cannot modify approved minutes. Create an amendment instead" (`api/v1/board/minutes.py:54-57`). **No amendment endpoint, model, or tracking exists.** The error message references functionality that doesn't exist. |
| Cross-references between minutes, motions, votes | PARTIAL | Minutes are linked to meetings via `meeting_id` FK. Motions and votes are also linked to meetings. **No direct FK between minutes and individual motions/votes.** Cross-reference is only through the shared meeting parent. |
| Lock or permanence flag once approved | PARTIAL | Application-level lock: update endpoint rejects changes to approved minutes (`minutes.py:54-57`). **No database constraint.** Minutes can be deleted via cascade: `minutes = relationship(..., cascade="all, delete-orphan")` on `BoardMeeting`. Deleting a meeting deletes its approved minutes. |

### 7. Accessibility

| Item | Status | Evidence |
|------|--------|----------|
| WCAG 2.1 AA conformance | IMPLEMENTED + TESTED | Formal conformance claim (`docs/archive/accessibility-conformance-letter.md`, April 2026). CI pipeline (`/.github/workflows/accessibility.yml`) runs axe-core via jest-axe (29 tests) and Playwright keyboard tests (21 E2E tests) on every PR. |
| Tagged PDF output | NOT IMPLEMENTED | PDF generation uses ReportLab (`services/board_pdf.py:16-21`), which does not produce tagged/accessible PDFs. `accessibility_service.py:137-181` validates PDFs post-generation and reports "critical" violation for missing `/MarkInfo`, but generation is not blocked. All board PDFs fail the tagged-PDF check. |
| Screen reader compatibility | IMPLEMENTED, NOT VALIDATED | Extensive ARIA: `role="dialog"`, `aria-modal`, `aria-labelledby`, `aria-required`, `aria-invalid`, `aria-describedby`, `role="alert"`, `aria-live="polite"`, `aria-hidden` on decorative icons across MotionForm.tsx, BoardMembersSection.tsx, VotingSection.tsx, MeetingForm.tsx, BoardMeetingsPage.tsx, BoardMotionsPage.tsx, PublicCommentsPage.tsx. |
| Keyboard navigation | IMPLEMENTED + TESTED | Focus indicators (`focus:ring-2 focus:ring-lsc-orange`), modal focus trapping, semantic HTML. CI runs `e2e/keyboard-navigation.spec.ts` on every PR. |
| Color contrast | IMPLEMENTED + TESTED | Primary text `#2C1810` on light backgrounds (11.2:1 contrast ratio). Dark theme with `dark:text-lsc-cream` on `dark:bg-earth-800`. Contrast verified in conformance letter and checked by axe-core in CI. |
| Caption/transcript integration | PARTIAL | `MeetingRecordingPlayer.tsx` component exists. No evidence of caption or transcript management, upload, or synchronization. |

### 8. Authentication and Authorization

| Item | Status | Evidence |
|------|--------|----------|
| MFA for trustees | IMPLEMENTED, NOT VALIDATED | TOTP via pyotp (`core/totp.py`): 6-digit codes, 30s interval, 1-period tolerance. Recovery codes (8x8 chars, bcrypt hashed). Device tracking. **Mandatory for:** `ADMIN`, `SUPER_ADMIN`, `DIRECTOR`, `LEGAL` (`api/v1/account_security.py:236`). Board members who are not in these roles can dismiss MFA setup prompt up to 3 times. |
| Role separation | IMPLEMENTED + TESTED | 9 roles: `SUPER_ADMIN`, `ADMIN`, `DIRECTOR`, `LEGAL`, `STAFF`, `PATRON`, `CHILD`, `BOOKMOBILE`, `HOMEBOUND` (`models/user.py:17-25`). RBAC via cached permission checks with stampede protection (`core/authorization.py:25-252`). **No dedicated `TRUSTEE` or `BOARD_MEMBER` role** -- board membership tracked separately via `BoardMember` model linked to `User`. |
| Attorney-only document access | PARTIAL | `LEGAL` role exists with elevated access for law enforcement requests (`api/v1/law_enforcement.py:77`), state compliance, and privacy consent. Board documents have `is_confidential` boolean (`models/board/document.py:40`) but **no role-based access control** on confidential board documents. Any authenticated user can access confidential documents. |
| Session timeout and re-authentication | PARTIAL | Access token TTL: 15 minutes. Refresh token: 7 days (`core/config.py:117-119`). **No step-up re-authentication** for sensitive board actions (voting, approving minutes, publishing notices). |
| Encryption at rest for sealed executive session materials | NOT IMPLEMENTED | PII encryption exists via Fernet for patron data (`core/config.py:256-332`). Board documents stored as file paths on disk, **not encrypted**. `is_confidential` flag exists but provides no encryption. Executive session materials have no special storage. |

### 9. Backup, Recovery, Data Portability

| Item | Status | Evidence |
|------|--------|----------|
| Backup strategy | IMPLEMENTED, NOT VALIDATED | `scripts/automated-backup.sh`: daily `pg_dump` at 2:00 AM UTC, compressed `.sql.gz`, 30-day rolling retention, disk space validation, gzip integrity check. 32 backups currently stored (~107MB total). |
| Restore tooling | IMPLEMENTED, NOT VALIDATED | `scripts/verify-backup-restore.sh`: spins up temporary PostgreSQL 16 container, restores backup, runs verification queries on critical tables, validates for SQL errors, cleans up. **Cron scheduling recommended but not confirmed as active.** |
| Geographic redundancy | PARTIAL | Optional S3 off-site replication via `BACKUP_S3_BUCKET` env var (`automated-backup.sh:68-75`). **Not mandatory.** Default deployment is local-only (`docker-compose.prod.yml:55`: `./backups:/backups:rw`). |
| Export of all board records | PARTIAL | PDF exports for agendas, minutes, notices, packets, vote records (`api/v1/board/pdf_exports.py`). PowerPoint export for reports. **No CSV/JSON export** for bulk board record extraction. No machine-readable export for programmatic migration. |
| Export portability | PARTIAL | A library leaving L30 could export individual documents as PDF and generate board packets. **No bulk export.** No way to extract all board governance records (minutes, motions, votes, audit logs) in a portable format. Database dump is the only complete export, and it requires L30 infrastructure to restore. |

### 10. Documents and Agenda Packets

| Item | Status | Evidence |
|------|--------|----------|
| Version control on documents | IMPLEMENTED, NOT VALIDATED | `BoardDocumentVersion` model (`models/board/document_version.py`) with `version_number`, `file_url`, `change_notes`, `created_by_id`, `created_at`. Auto-incrementing version on new upload. API at `api/v1/board/documents.py:306-376`. |
| Embargo and scheduled release | NOT IMPLEMENTED | No `scheduled_release_date` or `embargo_date` fields. Manual state transitions only: DRAFT -> PUBLISHED -> ARCHIVED. |
| Hyperlinks from agenda items to documents | NOT IMPLEMENTED | `AgendaItem` model (`models/board/agenda.py`) has no `document_id` or `document_link` FK. Agenda items and documents are not linked in the database. |
| PDF generation of full packet | IMPLEMENTED, NOT VALIDATED | `api/v1/board/pdf_exports.py` generates comprehensive board packets via ReportLab. Includes agenda, action items, briefs, previous minutes. |
| Print-friendly format | IMPLEMENTED, NOT VALIDATED | PDF exports designed for print. ReportLab generates standard PDF pages. |
| Redaction tooling | PARTIAL | `PublicRecordsRedaction` model exists (`models/public_records_request.py:348-390`) with page-level redaction tracking, exemption types, and auditing -- **for public records requests only**. No redaction capability for board documents. |

### 11. Calendar and Scheduling

| Item | Status | Evidence |
|------|--------|----------|
| Meeting scheduling with recurrence | PARTIAL | Single-instance meeting scheduling with `scheduled_date`, `start_time`, `end_time` (`models/board/meeting.py:25-27`). **No recurrence support.** No RRULE, no recurring meeting templates. Each meeting is manually created. |
| Cancellation workflow respecting notice | PARTIAL | Cancellation endpoint (`api/v1/board/meetings.py:404-446`) stores `is_cancelled`, `cancellation_reason`, audit logged. **No validation that cancellation meets notice requirements.** |
| iCal or RSS feeds | IMPLEMENTED, NOT VALIDATED | iCal: `/board/meetings/calendar.ics` (RFC-compliant VEVENT, next 6 months, `text/calendar` content type, `meetings.py:206-269`). RSS: `/board/meetings/feed.xml` (last 3 + next 3 months, `application/rss+xml`, `meetings.py:271-322`). Both public, no auth required. |
| Posting to public-facing portal | IMPLEMENTED, NOT VALIDATED | Public meeting list and detail endpoints serve unauthenticated requests. |

### 12. Committees

| Item | Status | Evidence |
|------|--------|----------|
| Standing vs ad-hoc distinction | IMPLEMENTED, NOT VALIDATED | `CommitteeType` enum: `STANDING`, `AD_HOC`, `ADVISORY`, `SUBCOMMITTEE` (`models/board/committee.py:11-15`). Parent-child relationships for subcommittees. |
| Membership tracking with terms | IMPLEMENTED, NOT VALIDATED | `CommitteeMember` model (`committee.py:91-131`) with `appointed_date`, `term_end_date`, `is_active`, `removed_date`, `removal_reason`, `removed_by_id`. Member roles: `CHAIR`, `VICE_CHAIR`, `SECRETARY`, `MEMBER`. |
| Committee charge documents | PARTIAL | Generic document association via `api/v1/board/committees.py:367-389`. No specific `CHARGE` document type. |
| Quorum at committee level | IMPLEMENTED, NOT VALIDATED | `quorum_requirement` field on `Committee` model (`committee.py:53`, default 2). Quorum check endpoint at `meetings.py:542-582`. |
| Reporting from committee to full board | NOT IMPLEMENTED | No formal "committee report to board" entity or workflow. Committees have meetings and documents but no upward reporting mechanism. |

### 13. Trustee Lifecycle

| Item | Status | Evidence |
|------|--------|----------|
| Onboarding flow | NOT IMPLEMENTED | General onboarding exists in the patron/community module. No board-member-specific onboarding workflow in the board module. |
| Term tracking with expiration and limits | PARTIAL | `BoardMember` model (`models/board/member.py:26-28`) has `term_start_date`, `term_end_date`, `is_current`. **No term limit enforcement.** No automatic expiration. `is_current` must be manually toggled. |
| Ethics training compliance tracking | NOT IMPLEMENTED | General training modules exist outside board module. No board-member ethics training requirement or completion tracking. |
| Annual COI disclosure forms with attestation | NOT IMPLEMENTED | No conflict-of-interest model, form, attestation, or annual requirement tracking in the codebase. |

### 14. Search and Discovery

| Item | Status | Evidence |
|------|--------|----------|
| Full-text search across historical records | PARTIAL | Meeting search endpoint (`api/v1/board/meetings.py:49-169`) searches across title, description, location, and agenda item titles/descriptions. Uses `ilike()` pattern matching (case-insensitive LIKE), **not PostgreSQL full-text search** (no tsvector/tsquery). Performance will degrade with volume. **Scope limited:** searches meetings only, not minutes content, motion text, vote records, or documents. |
| Filter by date, motion type, trustee, vote outcome | PARTIAL | Meeting search filters: `meeting_type`, `status`, `date_from`, `date_to`, `has_recording`, `committee_id`. **No motion-specific search**, no vote outcome filter, no trustee filter. |
| Public-facing search distinct from trustee-facing | NOT IMPLEMENTED | Single unified search. All endpoints public. No separate trustee-only search with additional fields/results. |

### 15. Public-Facing Portal

| Item | Status | Evidence |
|------|--------|----------|
| Separate view from trustee portal | NOT IMPLEMENTED | Board routes (`frontend/src/routes/BoardRoutes.tsx`) are a single set of React routes. All wrapped in `RequireFeature` guard for `board_features_enabled`. No separate `/public/board` routes. The same UI serves staff, trustees, and public (with varying data based on auth). |
| Live-streaming integration | NOT IMPLEMENTED | `recording_url` field stores post-meeting links. No live-streaming integration, embed, or workflow. |
| Past meeting archive with persistent URLs | IMPLEMENTED, NOT VALIDATED | REST-based URLs: `/board/meetings/{meeting_id}` with stable integer IDs. Meeting detail, documents, minutes accessible by meeting ID. |
| Subscription or notification options | PARTIAL | RSS feed (`/board/meetings/feed.xml`) and iCal feed (`/board/meetings/calendar.ics`) provide passive subscription. **No active notification system** -- no email alerts for new meetings, cancellations, or agenda changes. |

### 16. State-Specific Compliance

| Item | Status | Evidence |
|------|--------|----------|
| Open meeting law rules configurable vs hardcoded | PARTIAL | Notice lead time configurable per meeting (`meeting.py:42`, default 2 days). Notice content format is hardcoded, not state-configurable. |
| Test fixtures or compliance matrices for specific states | NOT IMPLEMENTED | No state-specific test fixtures. `JurisdictionType` enum in public records (`public_records_request.py:70-110`) covers FEDERAL, CA, NY, TX, FL, IL, PA, OH, GA, MI. **No Utah.** |
| GRAMA-specific handling for Utah | NOT IMPLEMENTED | Zero references to "GRAMA" or "Utah" in the codebase (outside `.venv`). No Utah Code 63G-2 mapping. No Utah open meeting law (52-4-202) defaults. No validation of executive session reasons against Utah Code 52-4-205 permitted purposes. |

---

## Comparison to BoardDocs and Diligent Community

### Where L30 matches or exceeds

| Area | L30 | BoardDocs | Diligent |
|------|-----|-----------|----------|
| **Audit logging** | Three-layer architecture with HMAC chain and hash verification. Architecturally stronger than either incumbent. | Flat event table, no tamper evidence. | Audit trail with SOC 2 attestation but no client-side verification tooling. |
| **Public comments** | Three types, moderation workflow, speaker timing, rate limiting, no-auth submission. More flexible than both. | Basic written-only submission. | Written and verbal registration. |
| **Accessibility** | WCAG 2.1 AA with CI enforcement (axe-core + Playwright). Automated testing on every PR. | Claims WCAG but no public CI evidence. | Claims conformance, provides VPAT. |
| **Committee structure** | Standing/ad-hoc/advisory/subcommittee with term tracking and quorum. More granular. | Basic committee support. | Committee support with meeting association. |
| **Open source** | Full source access, self-hosted, auditable. | Proprietary SaaS. | Proprietary SaaS. |

### Where L30 falls short

| Area | L30 Gap | BoardDocs | Diligent |
|------|---------|-----------|----------|
| **Executive session sealing** | No encryption, no sealed minutes, no access controls. | Sealed storage with role-gated access. | Encrypted at rest, role-gated, sealed minutes separate from public. |
| **Records retention** | No board-specific retention schedules, no legal hold, no disposition. | Fixed retention model (7-year default, permanent for minutes). | Configurable retention with legal hold and disposition logging. |
| **Voting** | No recusal enforcement, no tie-breaking, quorum-at-close. | Roll call with recusal tracking. | Roll call with conflict-of-interest integration. |
| **Recurring meetings** | Manual creation only. | Full recurrence with RRULE. | Calendar integration with recurrence. |
| **Search** | LIKE-based on meetings only. | Full-text across all record types. | Elasticsearch across full corpus. |
| **Data portability** | PDF-only export, no bulk JSON/CSV. | XML export of all records. | Data export in multiple formats. |
| **Tagged PDFs** | ReportLab, untagged. | Tagged PDF generation. | Tagged PDF generation. |
| **Public portal** | Same UI for all users. | Separate public-facing site. | Separate public portal with customization. |
| **State compliance** | Generic; no state-specific defaults. | Includes state law templates. | Governance compliance modules by jurisdiction. |
| **COI tracking** | Not implemented. | Annual disclosure forms. | Integrated COI with voting restriction. |

### Trade-offs to note

1. **Configurable retention vs fixed:** L30's gap here is worse than BoardDocs' fixed model. BoardDocs assumes 7 years default / permanent for minutes, which is legally adequate even if inflexible. L30 has no retention model at all for board records.

2. **Self-hosted vs SaaS:** L30's self-hosted model means the library controls its own data, backups, and security posture. This is a genuine advantage for libraries concerned about vendor lock-in or data sovereignty. The trade-off is that the library must also own operational reliability.

3. **Audit architecture:** L30's three-layer approach is genuinely more defensible than BoardDocs' flat audit table. The HMAC chain is a real differentiator. The gap is that this protection only covers the file-based log, not the database audit table.

---

## Legal-Defensibility Risk Inventory

### Scenario 1: FOIA / Public Records Request for Board Materials

**Current exposure:** HIGH. No public records export workflow specific to board materials. `PublicRecordsRequest` and `PublicRecordsRedaction` models handle patron data requests, not board governance records. No bulk export of minutes, motions, or votes. A requestor asking for "all board minutes from 2024-2026" would require manual PDF export of each meeting's minutes.

**Specific risk:** No redaction tooling for board documents. If a public records request requires redaction of attorney-client privileged content from board packet documents, there is no mechanism to produce redacted versions.

### Scenario 2: Open Meetings Lawsuit

**Current exposure:** HIGH for Utah deployment. Zero GRAMA or Utah open meeting law compliance. No validation that notice was posted within legally required window (system checks against configured window but doesn't know Utah's statutory requirement). No evidence that executive session was entered for a legally permitted purpose. Executive session minutes are indistinguishable from public minutes in the database.

**Specific risk:** If a citizen challenges that an executive session was improperly convened, the system cannot produce sealed executive session minutes separate from public minutes, nor demonstrate that the stated reason maps to a legally permitted purpose under Utah Code 52-4-205.

### Scenario 3: Contested Vote

**Current exposure:** HIGH. A trustee who should have been recused from a vote could have voted, and the system would show no indication. The vote record would show them as a normal participant. There is no way to retroactively determine whether any voter had a disclosed conflict at the time of the vote, because COI disclosures don't exist in the system.

**Specific risk:** If a trustee votes on a matter involving a vendor where they have a financial interest, and this is later discovered, the system provides no defense: no COI form on file, no recusal mechanism that would have blocked the vote, no audit entry showing a recusal was bypassed.

### Scenario 4: Trustee Removal Proceeding

**Current exposure:** MEDIUM. Term tracking exists (`term_start_date`, `term_end_date`, `is_current`) but no term limit enforcement, no ethics training compliance record, no COI attestation history. In a removal proceeding, the library would need to demonstrate the trustee's compliance history, and the system cannot provide it.

### Scenario 5: State Library Records Audit

**Current exposure:** CRITICAL. No retention schedules for board records. No permanent-retention marking on minutes or resolutions. No disposition documentation. If a state library auditor asks "show me your records retention schedule for board minutes" or "demonstrate that approved minutes cannot be accidentally deleted," the answer is: there is no schedule, and approved minutes can be deleted by deleting the parent meeting (cascade delete).

### Scenario 6: Discovery Request in Litigation

**Current exposure:** MEDIUM. The three-layer audit system is strong for demonstrating what actions were taken. The HMAC chain provides tamper evidence for the file-based log. **Gap:** No legal hold mechanism means there's no way to suspend normal data lifecycle during litigation. The database audit logs lack append-only enforcement, so opposing counsel could challenge their integrity.

---

## Recommended Disclosures

These items should be volunteered in the director conversation because they will surface during library counsel review or state library audit:

1. **Executive session handling is notification-only.** The system marks that a meeting includes an executive session and generates public notice. It does not seal, encrypt, or separately store executive session minutes. This is the single most likely item for counsel to flag.

2. **No records retention schedule for board records.** Minutes and resolutions are not marked as permanent records. There is no mechanism to prevent their accidental deletion. Approved minutes are cascade-deleted when their parent meeting is deleted.

3. **Voting has no conflict-of-interest enforcement.** Recusal is honor-system. No COI disclosure forms exist in the system. This means the system cannot demonstrate compliance with conflict-of-interest policies.

4. **No Utah-specific compliance.** The system is jurisdiction-generic. Utah GRAMA, Utah open meeting law notice requirements, and Utah permitted executive session purposes are not encoded. This will require configuration work before a Utah deployment.

5. **PDFs are not tagged/accessible.** Board packet PDFs generated by ReportLab fail accessibility validation. This is a Section 508 and ADA compliance issue for public-facing documents.

6. **No bulk data export.** A library choosing L30 cannot easily migrate away. There is no machine-readable export of all board governance records. This is a vendor lock-in concern that a savvy director will ask about.

---

## Recommended Next Steps

### Critical (fix before director pitch)

1. **Executive session sealing** -- Add `is_sealed`, `sealed_at`, `sealed_by_id` to `BoardMinutes`. Implement encryption at rest for sealed content. Add role-gated access (DIRECTOR + LEGAL only). Add unsealing workflow with audit trail. **Scope: 1-2 weeks code. Requires legal review of sealing requirements per target state.**

2. **Board records retention** -- Add `is_permanent` to `BoardMinutes` and `BoardResolution` (default True). Add `RetentionSchedule` model for configurable per-type retention. Prevent cascade deletion of approved minutes. Add legal hold flag. **Scope: 1 week code. Requires mapping to target state's General Records Schedule.**

3. **Voting recusal enforcement** -- Add `RECUSAL` to `VoteChoice` enum. Add COI check before vote: query for active recusals on the motion/topic. Move quorum check to vote-open time. **Scope: 3-5 days code.**

4. **Audit log append-only at DB level** -- Add PostgreSQL RLS policy or trigger to deny UPDATE/DELETE on `board_audit_logs` table. **Scope: 1 day.**

### High priority (fix before deployment)

5. **Utah GRAMA compliance** -- Add `UTAH` to jurisdiction types. Configure notice requirements per Utah Code 52-4-202 (24 hours). Map executive session reasons to Utah Code 52-4-205. **Scope: 1 week. Requires legal review.**

6. **Tagged PDFs** -- Migrate from ReportLab to WeasyPrint, or post-process with pikepdf to add tags. **Scope: 1-2 weeks (PDF generation is 1,130 lines).**

7. **COI disclosure forms** -- Add `ConflictOfInterestDisclosure` model with annual attestation requirement. Link to voting eligibility. **Scope: 1 week code. Requires legal review of form content.**

8. **Audit log export API** -- Add GET endpoint for `BoardAuditLog` with role-based access (DIRECTOR, ADMIN). Support CSV/JSON export. **Scope: 2-3 days.**

### Medium priority (fix before scale)

9. **Bulk data export** -- Add JSON/CSV export endpoints for all board record types (minutes, motions, votes, documents, audit logs). **Scope: 1 week.**

10. **Recurring meetings** -- Add RRULE support or recurring meeting templates. **Scope: 1 week.**

11. **Full-text search** -- Migrate from LIKE to PostgreSQL tsvector/tsquery. Extend to minutes content, motion text, document metadata. **Scope: 1 week.**

12. **Minutes amendments** -- Implement the amendment workflow that the error message already references. Add `BoardMinutesAmendment` model. **Scope: 3-5 days.**

13. **Public portal separation** -- Add `/public/board` routes with simplified UI. Separate from trustee/staff portal. **Scope: 2 weeks (frontend).**

### Lower priority

14. Committee-to-board reporting workflow.
15. Trustee onboarding flow.
16. Ethics training tracking.
17. Active notification system (email alerts for meeting changes).
18. Live-streaming integration.
19. Step-up re-authentication for sensitive actions.
20. Automated audit log verification cron.

---

## Honesty Check

### Things that surprised me (positive direction)

1. **The HMAC hash-chain audit logger is real.** Not a TODO or placeholder. `core/audit_log.py` implements genesis hashing, per-entry HMAC signing, chain linking, and a standalone verification script. This is more than most commercial products offer.

2. **The public comment system has genuine depth.** Speaker time tracking with start/stop, three comment types, IP rate limiting, moderation workflow with audit trail. This wasn't bolted on.

3. **Separation of duties on minutes approval.** The check that prevents the creator from approving their own minutes (`minutes.py:98-125`) is a governance best practice that neither BoardDocs nor Diligent enforces at the application level.

4. **Law enforcement and public records request handling.** The `LawEnforcementRequest` model with its 12-item mandatory checklist and `PublicRecordsRequest` with jurisdiction-specific deadlines is unusually thorough for library software. These models are for patron data, not board records, but the patterns could be extended.

### Things that surprised me (negative direction)

1. **Minutes amendment reference with no implementation.** The error message at `minutes.py:57` says "Create an amendment instead" but no amendment endpoint or model exists. This is the kind of thing that looks like a feature in a demo but isn't.

2. **48 of 57 audit actions untested.** The `BoardAuditAction` enum is comprehensive, but integration tests only verify 9 actions. The other 48 may or may not actually fire. This is a gap between the enum's promise and the codebase's proof.

3. **Cascade delete on approved minutes.** `BoardMeeting.minutes` uses `cascade="all, delete-orphan"`. Deleting a meeting silently destroys its approved minutes. For a system that should treat approved minutes as permanent records, this is an architectural contradiction.

4. **`is_confidential` flag with no access control.** `BoardDocument.is_confidential` exists (`document.py:40`) but no endpoint checks it for access restriction. It's a label, not a gate.

### Patterns that suggest the codebase claims more than it delivers

- The 57-action audit enum vs 9 tested actions.
- The "create an amendment instead" message with no amendment implementation.
- The `is_confidential` flag with no enforcement.
- The `include_in_minutes` flag on public comments with no rendering pipeline.
- The `redact_contact_info` flag on public comments with no redaction implementation.

These are all cases where the data model anticipates a feature that the application logic hasn't built yet. Individually, each is minor. Collectively, they suggest a pattern of forward-declaring capabilities in the schema without completing the implementation. A director who sees the database schema will think these features work. They don't yet.

### Patterns that suggest the codebase delivers more than it claims

- The three-layer audit architecture is not documented or marketed as a feature anywhere I could find.
- The accessibility CI pipeline is running but not mentioned in the board portal documentation.
- The iCal and RSS feeds exist and work but aren't advertised in the UI or documentation.
- The separation-of-duties check on minutes approval is a governance best practice implemented silently.

---

**Report path:** `/opt/l30/docs/audit-board-portal-2026-05-06.md`
